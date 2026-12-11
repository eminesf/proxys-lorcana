// Icones de Lorcana em SVG (viewBox 0 0 24 24), usados tanto no canvas
// (Path2D) quanto no HTML. Desenhados a partir dos simbolos das cartas.

export type IconKind = "E" | "I" | "S" | "W" | "L";

export interface IconLayer {
  d: string;
  /** "ink" = cor do texto, "paper" = cor do fundo (vazado) */
  color: "ink" | "paper";
  /** contorno em vez de preenchimento */
  stroke?: number;
  evenOdd?: boolean;
}

function circle(cx: number, cy: number, r: number) {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
}

function polygon(points: [number, number][]) {
  return `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`;
}

// Forca: anel com 8 pontas e miolo vazado (o "sol" das cartas).
function strengthPath() {
  const pts: [number, number][] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const r = i % 2 ? 8.2 : 11.5;
    pts.push([12 + r * Math.cos(a), 12 + r * Math.sin(a)]);
  }
  return polygon(pts) + circle(12, 12, 5.6);
}

// Tinta: hexagono vazado.
function inkPath() {
  const hex = (r: number) =>
    polygon(
      Array.from({ length: 6 }, (_, i) => {
        const a = Math.PI / 6 + (i * Math.PI) / 3;
        return [12 + r * Math.cos(a), 12 + r * Math.sin(a)] as [number, number];
      })
    );
  return hex(11) + hex(7.6);
}

export const ICONS: Record<IconKind, IconLayer[]> = {
  // Exaurir: disco cheio com seta circular vazada.
  E: [
    { d: circle(12, 12, 11.5), color: "ink" },
    { d: "M16.6 9.2A5.6 5.6 0 1 0 17.4 14", color: "paper", stroke: 2.3 },
    { d: "M14.4 7.4L19.4 7.6L17.6 12.2Z", color: "paper" },
  ],
  I: [{ d: inkPath(), color: "ink", evenOdd: true }],
  S: [{ d: strengthPath(), color: "ink", evenOdd: true }],
  // Vontade: escudo.
  W: [
    {
      d:
        "M3.2 1.5H20.8V10.6C20.8 16.4 16.8 20.3 12 22.5C7.2 20.3 3.2 16.4 3.2 10.6Z" +
        "M6.9 5.1H17.1V10.7C17.1 14.2 15 16.7 12 18.6C9 16.7 6.9 14.2 6.9 10.7Z",
      color: "ink",
      evenOdd: true,
    },
  ],
  // Lore: losango de lados curvos, com miolo vazado.
  L: [
    {
      d:
        "M12 .5Q14 10 20.8 12Q14 14 12 23.5Q10 14 3.2 12Q10 10 12 .5Z" +
        "M12 8.2L14.3 12L12 15.8L9.7 12Z",
      color: "ink",
      evenOdd: true,
    },
  ],
};

/** Escala extra por icone: lore, forca e vontade pareciam pequenos ao lado do texto. */
export const ICON_SCALE: Record<IconKind, number> = { E: 1, I: 1, S: 1.3, W: 1.3, L: 1.6 };

const pathCache = new Map<string, Path2D>();
function toPath2D(d: string) {
  let p = pathCache.get(d);
  if (!p) {
    p = new Path2D(d);
    pathCache.set(d, p);
  }
  return p;
}

/** Desenha um icone centrado em (cx, cy) com o tamanho dado. */
export function drawIcon(
  ctx: CanvasRenderingContext2D,
  kind: IconKind,
  cx: number,
  cy: number,
  size: number,
  ink: string,
  paper: string
) {
  const s = size / 24;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(s, s);
  for (const layer of ICONS[kind]) {
    const color = layer.color === "ink" ? ink : paper;
    const p = toPath2D(layer.d);
    if (layer.stroke) {
      ctx.strokeStyle = color;
      ctx.lineWidth = layer.stroke;
      ctx.lineCap = "round";
      ctx.stroke(p);
    } else {
      ctx.fillStyle = color;
      ctx.fill(p, layer.evenOdd ? "evenodd" : "nonzero");
    }
  }
  ctx.restore();
}
