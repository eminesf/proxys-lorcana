// Texto "rico" das cartas: **NOME DE HABILIDADE** (rotulo escuro),
// __Palavra-chave__ (negrito), {E}/{I}/{S}/{W}/{L} e lembretes entre
// parenteses (italico). Quebra de linha e desenho no canvas.
import { ICON_SCALE, drawIcon, type IconKind } from "./icons";

export const FONT_FAMILY = '"Barlow Semi Condensed", "Arial Narrow", sans-serif';

type Piece =
  | { kind: "word"; text: string; italic: boolean; bold: boolean; space: boolean }
  | { kind: "icon"; icon: IconKind; space: boolean }
  | { kind: "label"; text: string; space: boolean };

interface Paragraph {
  pieces: Piece[];
  italic: boolean; // paragrafo inteiro em italico (flavor)
}

interface PlacedPiece {
  piece: Piece;
  x: number;
  width: number;
}

interface Line {
  items: PlacedPiece[];
  paragraphStart: boolean;
}

const TOKEN = /\*\*(.+?)\*\*|(__)|\{(IW|E|I|S|W|L)\}|(\s+)|([^\s{*_]+|[{*_])/g;

export function parseMarkup(markup: string, italicAll = false): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  let depth = 0; // nivel de parenteses, que vira italico
  for (const raw of markup.replace(/\r/g, "").split("\n")) {
    if (!raw.trim()) continue;
    const pieces: Piece[] = [];
    let pendingSpace = false;
    let bold = false;
    for (const m of raw.matchAll(TOKEN)) {
      const [, label, boldMark, icon, ws, word] = m;
      if (boldMark) {
        bold = !bold;
        continue;
      }
      if (ws) {
        pendingSpace = true;
        continue;
      }
      if (label) {
        pieces.push({ kind: "label", text: label, space: pendingSpace });
      } else if (icon) {
        const k = (icon === "IW" ? "I" : icon) as IconKind;
        pieces.push({ kind: "icon", icon: k, space: pendingSpace });
      } else if (word) {
        const opens = (word.match(/\(/g) ?? []).length;
        const closes = (word.match(/\)/g) ?? []).length;
        const italic = !bold && (italicAll || depth > 0 || opens > 0);
        pieces.push({ kind: "word", text: word, italic, bold, space: pendingSpace });
        depth = Math.max(0, depth + opens - closes);
      }
      pendingSpace = false;
    }
    paragraphs.push({ pieces, italic: italicAll });
  }
  return paragraphs;
}

function font(size: number, italic: boolean, bold: boolean) {
  return `${italic ? "italic " : ""}${bold ? 700 : 500} ${size}px ${FONT_FAMILY}`;
}

const LABEL_PAD = 0.28; // em, padding horizontal do rotulo de habilidade

function measurePiece(ctx: CanvasRenderingContext2D, p: Piece, size: number): number {
  if (p.kind === "icon") return size * (0.95 + (ICON_SCALE[p.icon] - 1) * 0.6);
  if (p.kind === "label") {
    ctx.font = font(size, false, true);
    return ctx.measureText(p.text).width + size * LABEL_PAD * 2;
  }
  ctx.font = font(size, p.italic, p.bold);
  return ctx.measureText(p.text).width;
}

export function layout(
  ctx: CanvasRenderingContext2D,
  paragraphs: Paragraph[],
  size: number,
  maxWidth: number
): Line[] {
  ctx.font = font(size, false, false);
  const space = ctx.measureText(" ").width;
  const lines: Line[] = [];
  for (const para of paragraphs) {
    let line: Line = { items: [], paragraphStart: true };
    let x = 0;
    for (const piece of para.pieces) {
      const w = measurePiece(ctx, piece, size);
      const gap = line.items.length && piece.space ? space : 0;
      if (line.items.length && x + gap + w > maxWidth) {
        lines.push(line);
        line = { items: [], paragraphStart: false };
        x = 0;
      }
      const g = line.items.length && piece.space ? space : 0;
      line.items.push({ piece, x: x + g, width: w });
      x += g + w;
    }
    lines.push(line);
  }
  return lines;
}

export function measureHeight(lines: Line[], size: number, paragraphGap: number) {
  let h = 0;
  lines.forEach((l, i) => {
    if (i > 0 && l.paragraphStart) h += paragraphGap;
    h += size * LINE_HEIGHT;
  });
  return h;
}

export const LINE_HEIGHT = 1.12;

export interface TextColors {
  text: string;
  labelBg: string;
  labelText: string;
}

/** Desenha as linhas a partir de (x, y) no topo. Devolve o y final. */
export function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: Line[],
  size: number,
  x: number,
  y: number,
  paragraphGap: number,
  colors: TextColors
): number {
  let cy = y;
  lines.forEach((line, i) => {
    if (i > 0 && line.paragraphStart) cy += paragraphGap;
    const mid = cy + (size * LINE_HEIGHT) / 2;
    for (const { piece, x: px, width } of line.items) {
      if (piece.kind === "word") {
        ctx.font = font(size, piece.italic, piece.bold);
        ctx.fillStyle = colors.text;
        ctx.textBaseline = "middle";
        ctx.fillText(piece.text, x + px, mid + size * 0.04);
      } else if (piece.kind === "label") {
        const h = size * 1.05;
        ctx.fillStyle = colors.labelBg;
        roundRect(ctx, x + px, mid - h / 2, width, h, size * 0.12);
        ctx.fill();
        ctx.font = font(size, false, true);
        ctx.fillStyle = colors.labelText;
        ctx.textBaseline = "middle";
        ctx.fillText(piece.text, x + px + size * LABEL_PAD, mid + size * 0.04);
      } else {
        drawIcon(ctx, piece.icon, x + px + width / 2, mid, size * 0.8 * ICON_SCALE[piece.icon], colors.text, colors.labelText);
      }
    }
    cy += size * LINE_HEIGHT;
  });
  return cy;
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
