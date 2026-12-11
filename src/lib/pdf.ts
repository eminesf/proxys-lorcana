import type { jsPDF } from "jspdf";
import type { Card, CartLine } from "../types";
import { renderCard, type RenderOptions } from "./renderCard";

// Carta de Lorcana: 63,5 x 88,9 mm (2,5" x 3,5"), igual a Magic/Pokemon.
const REAL_W = 63.5;
const REAL_H = 88.9;

// Espaco entre cartas: so pra linha de corte nao passar em cima da arte.
const GUTTER_MM = 1;
const CROP_MARK_OVERHANG_MM = 4;

export type PageSize = "a4" | "letter";

export interface ExportOptions extends RenderOptions {
  pageSize: PageSize;
  cropMarks: boolean;
  /** 1 = tamanho real; 0.97 = 3% menor, pra caber no sleeve junto da original */
  scale: number;
}

export interface ExportProgress {
  done: number;
  total: number;
}

function computeGrid(pageW: number, pageH: number, cardW: number, cardH: number) {
  const cols = Math.max(1, Math.floor((pageW + GUTTER_MM) / (cardW + GUTTER_MM)));
  const rows = Math.max(1, Math.floor((pageH + GUTTER_MM) / (cardH + GUTTER_MM)));
  const gridW = cols * cardW + (cols - 1) * GUTTER_MM;
  const gridH = rows * cardH + (rows - 1) * GUTTER_MM;
  return {
    cols,
    rows,
    gridW,
    gridH,
    offsetX: (pageW - gridW) / 2,
    offsetY: (pageH - gridH) / 2,
    cardW,
    cardH,
  };
}

type Grid = ReturnType<typeof computeGrid>;

function drawCropMarks(doc: jsPDF, g: Grid) {
  doc.setDrawColor(140);
  doc.setLineWidth(0.1);
  const y0 = g.offsetY - CROP_MARK_OVERHANG_MM;
  const y1 = g.offsetY + g.gridH + CROP_MARK_OVERHANG_MM;
  for (let c = 0; c <= g.cols; c++) {
    const x =
      c === 0
        ? g.offsetX
        : c === g.cols
          ? g.offsetX + g.gridW
          : g.offsetX + c * g.cardW + (c - 1) * GUTTER_MM + GUTTER_MM / 2;
    doc.line(x, y0, x, y1);
  }
  const x0 = g.offsetX - CROP_MARK_OVERHANG_MM;
  const x1 = g.offsetX + g.gridW + CROP_MARK_OVERHANG_MM;
  for (let r = 0; r <= g.rows; r++) {
    const y =
      r === 0
        ? g.offsetY
        : r === g.rows
          ? g.offsetY + g.gridH
          : g.offsetY + r * g.cardH + (r - 1) * GUTTER_MM + GUTTER_MM / 2;
    doc.line(x0, y, x1, y);
  }
}

function pageDims(pageSize: PageSize) {
  return pageSize === "a4" ? { w: 210, h: 297 } : { w: 215.9, h: 279.4 };
}

export function cardsPerPage(pageSize: PageSize, scale: number): number {
  const { w, h } = pageDims(pageSize);
  const g = computeGrid(w, h, REAL_W * scale, REAL_H * scale);
  return g.cols * g.rows;
}

export async function exportCartToPdf(
  lines: CartLine[],
  options: ExportOptions,
  onProgress?: (p: ExportProgress) => void
): Promise<void> {
  const queue: Card[] = [];
  for (const line of lines) for (let i = 0; i < line.qty; i++) queue.push(line.card);
  if (!queue.length) return;

  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: options.pageSize, orientation: "portrait" });
  const g = computeGrid(
    doc.internal.pageSize.getWidth(),
    doc.internal.pageSize.getHeight(),
    REAL_W * options.scale,
    REAL_H * options.scale
  );
  const perPage = g.cols * g.rows;

  // Cada carta distinta e renderizada uma vez; jsPDF reaproveita a imagem
  // pelo alias, entao copias repetidas nao aumentam o PDF.
  const rendered = new Map<string, string>();
  let done = 0;
  for (let i = 0; i < queue.length; i++) {
    const slot = i % perPage;
    if (i > 0 && slot === 0) {
      if (options.cropMarks) drawCropMarks(doc, g);
      doc.addPage();
    }
    const card = queue[i];
    let data = rendered.get(card.id);
    if (!data) {
      const canvas = await renderCard(card, options);
      data = canvas.toDataURL("image/jpeg", 0.92);
      rendered.set(card.id, data);
    }
    const col = slot % g.cols;
    const row = Math.floor(slot / g.cols);
    doc.addImage(
      data,
      "JPEG",
      g.offsetX + col * (g.cardW + GUTTER_MM),
      g.offsetY + row * (g.cardH + GUTTER_MM),
      g.cardW,
      g.cardH,
      card.id
    );
    onProgress?.({ done: ++done, total: queue.length });
  }
  if (options.cropMarks) drawCropMarks(doc, g);

  doc.save(`proxies-lorcana-${new Date().toISOString().slice(0, 10)}.pdf`);
}
