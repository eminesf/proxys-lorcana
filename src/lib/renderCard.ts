import type { Card } from "../types";
import {
  FONT_FAMILY,
  drawLines,
  layout,
  measureHeight,
  parseMarkup,
  type TextColors,
} from "./richtext";
import { canOverlay, resolveTranslation } from "./translate";

// Geometria medida nas imagens "large" da Lorcast (674 x 940).
const BASE_W = 674;
const BASE_H = 940;

const TEXT_BOX = { x: 27, y: 628, w: 620, h: 247 };
const LORE_COLUMN_X = 588; // personagens: losangos de lore a direita
// Local: carta deitada. Caixa de texto na faixa vertical da direita.
const LOCATION_BOX = { x: 461, y: 118, w: 147, h: 794 };

const COLORS: TextColors = {
  text: "#2a1e14",
  labelBg: "#3d3027",
  labelText: "#f6e7c8",
};

/** URL same-origin da imagem (rewrite na Vercel, proxy no Vite). */
export function proxiedImageUrl(card: Card, size: "small" | "normal" | "large" = "large") {
  return `/card-img/${size}/${card.image}`;
}

/** URL direta da Lorcast, pra <img> (nao precisa de CORS). */
export function directImageUrl(card: Card, size: "small" | "normal" | "large" = "normal") {
  return `https://cards.lorcast.io/card/digital/${size}/${card.image}`;
}

let fontsReady: Promise<unknown> | null = null;
function ensureFonts() {
  fontsReady ??= Promise.all([
    document.fonts.load(`500 20px ${FONT_FAMILY}`),
    document.fonts.load(`italic 500 20px ${FONT_FAMILY}`),
    document.fonts.load(`700 20px ${FONT_FAMILY}`),
  ]);
  return fontsReady;
}

const bitmapCache = new Map<string, Promise<ImageBitmap>>();
function loadBitmap(card: Card): Promise<ImageBitmap> {
  let p = bitmapCache.get(card.image);
  if (!p) {
    p = fetch(proxiedImageUrl(card))
      .then((r) => {
        if (!r.ok) throw new Error(`Imagem ${card.name}: HTTP ${r.status}`);
        return r.blob();
      })
      .then((b) => createImageBitmap(b));
    p.catch(() => bitmapCache.delete(card.image));
    bitmapCache.set(card.image, p);
  }
  return p;
}

function sample(ctx: CanvasRenderingContext2D, x: number, y: number): string {
  const d = ctx.getImageData(Math.round(x), Math.round(y), 3, 3).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    g += d[i + 1];
    b += d[i + 2];
  }
  const n = d.length / 4;
  return `rgb(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)})`;
}

/** Cor do pergaminho: o ponto mais claro entre varias amostras (evita bordas e texto). */
function sampleParchment(ctx: CanvasRenderingContext2D, pts: [number, number][]): string {
  let best = "rgb(236, 204, 140)";
  let bestLum = -1;
  for (const [x, y] of pts) {
    const c = sample(ctx, x, y);
    const [r, g, b] = c.match(/\d+/g)!.map(Number);
    const lum = r * 0.3 + g * 0.59 + b * 0.11;
    // descarta pixels que nao parecem pergaminho (escuros ou sem tom quente)
    if (lum > bestLum && lum > 120 && r >= b) {
      bestLum = lum;
      best = c;
    }
  }
  return best;
}

interface Box {
  w: number;
  h: number;
}

/**
 * Copia a caixa de texto original para um canvas no referencial local da
 * caixa (0,0,w,h). Para locais, a caixa e girada pra ficar "em pe".
 */
function snapshotBox(
  src: HTMLCanvasElement,
  w: number,
  h: number,
  transform: [number, number, number, number, number, number]
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const cx = c.getContext("2d", { willReadFrequently: true })!;
  cx.setTransform(...transform);
  cx.drawImage(src, 0, 0);
  return c;
}

/**
 * Acha o separador entre o texto e o flavor na carta original: uma linha
 * escura fina que cruza quase toda a caixa (texto comum nunca passa de ~70%).
 * Devolve o y central, ou null se a carta nao tiver separador.
 */
function findSeparator(orig: HTMLCanvasElement): number | null {
  const ctx = orig.getContext("2d")!;
  const { width: w, height: h } = orig;
  const x0 = Math.round(w * 0.1);
  const x1 = Math.round(w * 0.8);
  const data = ctx.getImageData(x0, 0, x1 - x0, h).data;
  const rowW = x1 - x0;
  let best: { y: number; r: number } | null = null;
  const hits: number[] = [];
  for (let y = 6; y < h - 6; y++) {
    let dark = 0;
    for (let x = 0; x < rowW; x++) {
      const i = (y * rowW + x) * 4;
      if ((data[i] + data[i + 1] + data[i + 2]) / 3 < 165) dark++;
    }
    const r = dark / rowW;
    if (r > 0.85) {
      hits.push(y);
      if (!best || r > best.r) best = { y, r };
    }
  }
  if (!best) return null;
  // centro do grupo de linhas vizinhas do melhor resultado
  const group = hits.filter((y) => Math.abs(y - best!.y) <= 3);
  return group.reduce((a, b) => a + b, 0) / group.length;
}

const SEPARATOR_HALF = 8; // meia altura da faixa copiada (inclui o ornamento)

/** Desenha o texto PT (e o flavor original em ingles) na caixa local. */
function fillTextBox(
  ctx: CanvasRenderingContext2D,
  box: Box,
  rulesMarkup: string,
  flavorText: string | null,
  orig: HTMLCanvasElement,
  topColor: string,
  bottomColor: string
) {
  const grad = ctx.createLinearGradient(0, 0, 0, box.h);
  grad.addColorStop(0, topColor);
  grad.addColorStop(1, bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, box.w, box.h);

  const padX = 18;
  const padY = 14;
  const maxW = box.w - padX * 2;
  const maxH = box.h - padY * 2;
  const rules = parseMarkup(rulesMarkup);
  const flavor = flavorText ? parseMarkup(flavorText, true) : [];
  const sepY = flavor.length ? findSeparator(orig) : null;

  // Diminui a fonte ate caber. Se nem no minimo couber com flavor, tira o flavor.
  const attempt = (withFlavor: boolean) => {
    for (let size = 28; size >= 13; size -= 0.5) {
      const gap = size * 0.3;
      const rl = layout(ctx, rules, size, maxW);
      const fl = withFlavor && flavor.length ? layout(ctx, flavor, size * 0.95, maxW) : [];
      const sep = fl.length ? Math.max(SEPARATOR_HALF * 2 + 4, size * 0.9) : 0;
      const h = measureHeight(rl, size, gap) + sep + (fl.length ? measureHeight(fl, size * 0.95, gap) : 0);
      if (h <= maxH) return { size, gap, rl, fl, sep, h };
    }
    return null;
  };
  const fit = attempt(true) ?? attempt(false);
  if (!fit) return;

  const { size, gap, rl, fl, sep, h } = fit;
  // Bloco de texto centralizado na vertical dentro da caixa.
  let y = padY + Math.max(0, (maxH - h) / 2);
  y = drawLines(ctx, rl, size, padX, y, gap, COLORS);
  if (fl.length) {
    const mid = y + sep / 2;
    if (sepY !== null) {
      // mesmo separador da carta original, copiado pixel a pixel
      ctx.drawImage(
        orig,
        0, sepY - SEPARATOR_HALF, box.w, SEPARATOR_HALF * 2,
        0, mid - SEPARATOR_HALF, box.w, SEPARATOR_HALF * 2
      );
    } else {
      ctx.strokeStyle = "rgba(90, 66, 40, 0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padX, mid);
      ctx.lineTo(padX + maxW * 0.9, mid);
      ctx.stroke();
    }
    drawLines(ctx, fl, size * 0.95, padX, y + sep, gap, COLORS);
  }
}

function drawProxyMark(ctx: CanvasRenderingContext2D, rotated: boolean) {
  ctx.save();
  ctx.font = `700 15px ${FONT_FAMILY}`;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (rotated) {
    ctx.translate(BASE_W - 13, BASE_H / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillText("PROXY", 0, 0);
  } else {
    ctx.fillText("PROXY", BASE_W / 2, 14);
  }
  ctx.restore();
}

export interface RenderOptions {
  translate: boolean;
  proxyMark: boolean;
}

/** Renderiza a carta (com ou sem traducao) num canvas 674x940. */
export async function renderCard(card: Card, opts: RenderOptions): Promise<HTMLCanvasElement> {
  const [bmp] = await Promise.all([loadBitmap(card), ensureFonts()]);
  const canvas = document.createElement("canvas");
  canvas.width = BASE_W;
  canvas.height = BASE_H;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D indisponível neste navegador");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, BASE_W, BASE_H);
  ctx.drawImage(bmp, 0, 0, BASE_W, BASE_H);

  const isLocation = card.type.includes("Location");
  const tr = resolveTranslation(card);

  // So cobre a caixa quando ha habilidade traduzida. Carta sem habilidade
  // (so flavor) fica como a original.
  if (opts.translate && canOverlay(card) && tr.source !== "none" && tr.text.trim()) {
    if (isLocation) {
      const b = LOCATION_BOX;
      const top = sampleParchment(ctx, [
        [b.x + 6, b.y + b.h - 10],
        [b.x + 6, b.y + b.h / 2],
        [b.x + 6, b.y + 20],
      ]);
      const bottom = sampleParchment(ctx, [
        [b.x + b.w - 8, b.y + b.h - 10],
        [b.x + b.w - 8, b.y + b.h / 2],
        [b.x + b.w - 8, b.y + 20],
      ]);
      // local (u, v) = imagem (b.x + v, b.y + b.h - u)
      const orig = snapshotBox(canvas, b.h, b.w, [0, 1, -1, 0, b.y + b.h, -b.x]);
      ctx.save();
      ctx.translate(b.x, b.y + b.h);
      ctx.rotate(-Math.PI / 2);
      fillTextBox(ctx, { w: b.h, h: b.w }, tr.text, card.flavor, orig, top, bottom);
      ctx.restore();
    } else {
      const right = card.type.includes("Character") ? LORE_COLUMN_X : TEXT_BOX.x + TEXT_BOX.w;
      const b = { ...TEXT_BOX, w: right - TEXT_BOX.x };
      const top = sampleParchment(ctx, [
        [b.x + 4, b.y + 10],
        [b.x + 4, b.y + 22],
        [b.x + b.w - 8, b.y + 10],
        [b.x + b.w - 8, b.y + 22],
      ]);
      const bottom = sampleParchment(ctx, [
        [b.x + 4, b.y + b.h - 10],
        [b.x + 4, b.y + b.h - 22],
        [b.x + b.w - 8, b.y + b.h - 10],
        [b.x + b.w - 8, b.y + b.h - 22],
      ]);
      const orig = snapshotBox(canvas, b.w, b.h, [1, 0, 0, 1, -b.x, -b.y]);
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.beginPath();
      ctx.rect(0, 0, b.w, b.h);
      ctx.clip();
      fillTextBox(ctx, b, tr.text, card.flavor, orig, top, bottom);
      ctx.restore();
    }
  }

  if (opts.proxyMark) drawProxyMark(ctx, isLocation);
  return canvas;
}

const urlCache = new Map<string, Promise<string>>();

/** Object URL (PNG) da carta renderizada, com cache por traducao. */
export function renderCardUrl(card: Card, opts: RenderOptions): Promise<string> {
  const tr = resolveTranslation(card);
  const key = [card.id, opts.translate, opts.proxyMark, tr.source, tr.text].join("|");
  let p = urlCache.get(key);
  if (!p) {
    p = renderCard(card, opts).then(
      (c) =>
        new Promise<string>((resolve, reject) =>
          c.toBlob((b) => (b ? resolve(URL.createObjectURL(b)) : reject(new Error("toBlob falhou"))), "image/png")
        )
    );
    p.catch(() => urlCache.delete(key));
    urlCache.set(key, p);
  }
  return p;
}
