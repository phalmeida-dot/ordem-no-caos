/**
 * Shared PDF styling utility for ONC (Ordem no Caos) reports.
 * Consistent branding, colors, headers, footers, and table helpers.
 */
import jsPDF from "jspdf";

type RGB = [number, number, number];

const BRAND = {
  gold:     [200, 160, 50] as RGB,
  dark:     [15, 15, 25] as RGB,
  text:     [40, 40, 50] as RGB,
  muted:    [120, 120, 130] as RGB,
  white:    [255, 255, 255] as RGB,
  accent:   [59, 130, 246] as RGB,
  success:  [34, 197, 94] as RGB,
  danger:   [239, 68, 68] as RGB,
  rowEven:  [245, 245, 248] as RGB,
  rowOdd:   [255, 255, 255] as RGB,
  headerBg: [30, 30, 45] as RGB,
  highlight:[255, 248, 230] as RGB,
  footerBg: [248, 248, 250] as RGB,
  gridLine: [220, 220, 225] as RGB,
  dateMuted:[180, 180, 190] as RGB,
};

// Helpers to avoid TS spread issues with jsPDF overloads
function fill(doc: jsPDF, c: RGB) { doc.setFillColor(c[0], c[1], c[2]); }
function textC(doc: jsPDF, c: RGB) { doc.setTextColor(c[0], c[1], c[2]); }
function drawC(doc: jsPDF, c: RGB) { doc.setDrawColor(c[0], c[1], c[2]); }

export interface PDFContext {
  doc: jsPDF;
  y: number;
  margin: number;
  usable: number;
  pageH: number;
  pageW: number;
}

/** Create a new styled PDF with consistent header. */
export function createStyledPDF(opts: {
  title: string;
  subtitle?: string;
  module: string;
  orientation?: "portrait" | "landscape";
}): PDFContext {
  const doc = new jsPDF({ orientation: opts.orientation || "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;
  const usable = pageW - margin * 2;

  // Header bar
  fill(doc, BRAND.headerBg);
  doc.rect(0, 0, pageW, 28, "F");
  fill(doc, BRAND.gold);
  doc.rect(0, 28, pageW, 1.5, "F");

  // Title
  textC(doc, BRAND.white);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(opts.title, margin, 13);

  // Module badge
  doc.setFontSize(8);
  textC(doc, BRAND.gold);
  doc.text(`ONC · ${opts.module}`, margin, 21);

  // Date
  textC(doc, BRAND.dateMuted);
  doc.setFontSize(7);
  const dateStr = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  doc.text(dateStr, pageW - margin, 21, { align: "right" });

  let y = 35;

  if (opts.subtitle) {
    textC(doc, BRAND.text);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const subLines = doc.splitTextToSize(opts.subtitle, usable);
    doc.text(subLines, margin, y);
    y += subLines.length * 5 + 4;
  }

  return { doc, y, margin, usable, pageH, pageW };
}

/** Check page break, add page if needed. */
export function checkPageBreak(ctx: PDFContext, needed = 12): PDFContext {
  if (ctx.y + needed > ctx.pageH - 20) {
    ctx.doc.addPage();
    ctx.y = 15;
  }
  return ctx;
}

/** Section heading with gold accent bar. */
export function addSection(ctx: PDFContext, title: string): PDFContext {
  checkPageBreak(ctx, 16);
  fill(ctx.doc, BRAND.gold);
  ctx.doc.rect(ctx.margin, ctx.y - 1, 3, 6, "F");
  textC(ctx.doc, BRAND.text);
  ctx.doc.setFont("helvetica", "bold");
  ctx.doc.setFontSize(12);
  ctx.doc.text(title, ctx.margin + 6, ctx.y + 4);
  ctx.y += 10;
  return ctx;
}

/** Body text with auto-wrap and pagination. */
export function addText(ctx: PDFContext, text: string, size = 9.5, bold = false): PDFContext {
  ctx.doc.setFont("helvetica", bold ? "bold" : "normal");
  ctx.doc.setFontSize(size);
  textC(ctx.doc, BRAND.text);
  const lines = ctx.doc.splitTextToSize(text, ctx.usable);
  for (const line of lines) {
    checkPageBreak(ctx, size * 0.5);
    ctx.doc.text(line, ctx.margin, ctx.y);
    ctx.y += size * 0.45;
  }
  ctx.y += 2;
  return ctx;
}

/** Render markdown text with basic formatting. */
export function addMarkdownText(ctx: PDFContext, markdown: string): PDFContext {
  const clean = markdown.replace(/\n{3,}/g, "\n\n");
  const paragraphs = clean.split("\n");

  for (const p of paragraphs) {
    const trimmed = p.trim();
    if (!trimmed) { ctx.y += 3; continue; }
    if (trimmed.startsWith("| ") || trimmed.startsWith("|---")) continue;

    if (trimmed.startsWith("### ")) {
      addText(ctx, trimmed.replace(/^###\s*/, "").replace(/\*\*/g, ""), 10, true);
    } else if (trimmed.startsWith("## ")) {
      ctx.y += 2;
      addSection(ctx, trimmed.replace(/^##\s*/, "").replace(/\*\*/g, ""));
    } else if (trimmed.startsWith("# ")) {
      ctx.y += 2;
      addText(ctx, trimmed.replace(/^#\s*/, "").replace(/\*\*/g, ""), 13, true);
    } else if (trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
      addText(ctx, `  •  ${trimmed.replace(/^[-•]\s*/, "").replace(/\*\*/g, "")}`, 9.5);
    } else {
      addText(ctx, trimmed.replace(/\*\*/g, ""), 9.5);
    }
  }
  return ctx;
}

/** Styled table with alternating rows. */
export function addTable(ctx: PDFContext, opts: {
  headers: string[];
  rows: string[][];
  colWidths?: number[];
}): PDFContext {
  const { headers, rows } = opts;
  const defaultW = ctx.usable / headers.length;
  const colWidths = opts.colWidths || headers.map(() => defaultW);
  const rowH = 7;
  const headerH = 8;

  checkPageBreak(ctx, headerH + rowH * Math.min(rows.length, 3));

  // Header
  let x = ctx.margin;
  fill(ctx.doc, BRAND.headerBg);
  ctx.doc.rect(ctx.margin, ctx.y - 1, ctx.usable, headerH, "F");
  textC(ctx.doc, BRAND.white);
  ctx.doc.setFont("helvetica", "bold");
  ctx.doc.setFontSize(8);
  headers.forEach((h, i) => { ctx.doc.text(h, x + 2, ctx.y + 4); x += colWidths[i]; });
  ctx.y += headerH + 1;

  // Rows
  ctx.doc.setFont("helvetica", "normal");
  ctx.doc.setFontSize(8.5);

  rows.forEach((row, rowIdx) => {
    checkPageBreak(ctx, rowH);
    fill(ctx.doc, rowIdx % 2 === 0 ? BRAND.rowEven : BRAND.rowOdd);
    ctx.doc.rect(ctx.margin, ctx.y - 1, ctx.usable, rowH, "F");
    drawC(ctx.doc, BRAND.gridLine);
    ctx.doc.setLineWidth(0.2);
    ctx.doc.line(ctx.margin, ctx.y + rowH - 1, ctx.margin + ctx.usable, ctx.y + rowH - 1);

    textC(ctx.doc, BRAND.text);
    x = ctx.margin;
    row.forEach((cell, i) => {
      const maxChars = Math.floor(colWidths[i] / 2);
      const truncated = cell.length > maxChars ? cell.substring(0, maxChars) + "…" : cell;
      ctx.doc.text(truncated, x + 2, ctx.y + 4);
      x += colWidths[i];
    });
    ctx.y += rowH;
  });
  ctx.y += 4;
  return ctx;
}

/** Key-value line (label left, value right). */
export function addKeyValue(ctx: PDFContext, label: string, value: string, highlight = false): PDFContext {
  checkPageBreak(ctx, 7);
  if (highlight) {
    fill(ctx.doc, BRAND.highlight);
    ctx.doc.rect(ctx.margin, ctx.y - 2, ctx.usable, 7, "F");
  }
  ctx.doc.setFont("helvetica", "normal");
  ctx.doc.setFontSize(9);
  textC(ctx.doc, BRAND.muted);
  ctx.doc.text(label, ctx.margin + 2, ctx.y + 3);
  ctx.doc.setFont("helvetica", "bold");
  textC(ctx.doc, highlight ? BRAND.gold : BRAND.text);
  ctx.doc.text(value, ctx.pageW - ctx.margin - 2, ctx.y + 3, { align: "right" });
  ctx.y += 7;
  return ctx;
}

/** Gold divider line. */
export function addDivider(ctx: PDFContext): PDFContext {
  drawC(ctx.doc, BRAND.gold);
  ctx.doc.setLineWidth(0.4);
  ctx.doc.line(ctx.margin, ctx.y, ctx.margin + ctx.usable, ctx.y);
  ctx.y += 4;
  return ctx;
}

/** Spacer. */
export function addSpacer(ctx: PDFContext, h = 6): PDFContext {
  ctx.y += h;
  return ctx;
}

/** Add footer to all pages and save. */
export function finalizePDF(ctx: PDFContext, filename: string): void {
  const pages = (ctx.doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    ctx.doc.setPage(i);
    fill(ctx.doc, BRAND.footerBg);
    ctx.doc.rect(0, ctx.pageH - 12, ctx.pageW, 12, "F");
    drawC(ctx.doc, BRAND.gold);
    ctx.doc.setLineWidth(0.3);
    ctx.doc.line(0, ctx.pageH - 12, ctx.pageW, ctx.pageH - 12);
    ctx.doc.setFontSize(7);
    textC(ctx.doc, BRAND.muted);
    ctx.doc.text("Relatório gerado por ONC (Ordem no Caos) · ordem-no-caos (local)", ctx.margin, ctx.pageH - 5);
    ctx.doc.text(`Página ${i}/${pages}`, ctx.pageW - ctx.margin, ctx.pageH - 5, { align: "right" });
  }
  ctx.doc.save(filename);
}
