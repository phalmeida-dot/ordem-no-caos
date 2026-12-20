import jsPDF from "jspdf";
import { type ModuleSummary, ONC_GLOBAL_METRICS } from "./module-summaries";

// Paleta semântica (RGB)
const C = {
  primary: [59, 130, 246] as [number, number, number],     // azul ONC
  primaryDark: [29, 78, 216] as [number, number, number],
  accent: [14, 165, 233] as [number, number, number],
  text: [15, 23, 42] as [number, number, number],          // slate-900
  textSoft: [51, 65, 85] as [number, number, number],      // slate-700
  muted: [100, 116, 139] as [number, number, number],      // slate-500
  divider: [226, 232, 240] as [number, number, number],    // slate-200
  bgSoft: [248, 250, 252] as [number, number, number],     // slate-50
  bgCard: [241, 245, 249] as [number, number, number],     // slate-100
  success: [34, 197, 94] as [number, number, number],
  warning: [245, 158, 11] as [number, number, number],
  danger: [239, 68, 68] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};

const FONT = "helvetica";

export function downloadModuleSummaryPDF(summary: ModuleSummary) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const M = 42;
  const W = pageW - M * 2;
  let y = 0;

  const ensure = (need: number) => {
    if (y + need > pageH - 60) {
      addFooter();
      doc.addPage();
      y = M;
    }
  };

  const addFooter = () => {
    const n = doc.getCurrentPageInfo().pageNumber;
    doc.setDrawColor(...C.divider);
    doc.setLineWidth(0.5);
    doc.line(M, pageH - 38, pageW - M, pageH - 38);
    doc.setFont(FONT, "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.muted);
    doc.text("Ordem No Caos — Life Operating System", M, pageH - 22);
    doc.text(summary.title, pageW / 2, pageH - 22, { align: "center" });
    doc.text(
      `${new Date().toLocaleDateString("pt-BR")} • Página ${n}`,
      pageW - M,
      pageH - 22,
      { align: "right" }
    );
  };

  // ============================================================
  // CAPA / HEADER
  // ============================================================
  // Faixa superior colorida
  doc.setFillColor(...C.primary);
  doc.rect(0, 0, pageW, 110, "F");
  // Acento secundário
  doc.setFillColor(...C.primaryDark);
  doc.rect(0, 100, pageW, 10, "F");

  // Selo "RESUMO EXECUTIVO"
  doc.setFont(FONT, "bold");
  doc.setFontSize(9);
  doc.setTextColor(...C.white);
  doc.text("RESUMO EXECUTIVO  •  LIFE OS", M, 36);

  // Título grande
  doc.setFont(FONT, "bold");
  doc.setFontSize(26);
  const titleLines = doc.splitTextToSize(summary.title, W);
  doc.text(titleLines, M, 64);

  // Tagline
  doc.setFont(FONT, "normal");
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(summary.tagline, M, 64 + titleLines.length * 22);

  y = 130;

  // ============================================================
  // BADGE DE COMPLEXIDADE (canto superior direito)
  // ============================================================
  const score = summary.complexityScore;
  const badgeColor: [number, number, number] =
    score >= 9 ? C.danger : score >= 7 ? C.warning : C.success;
  // posicionado dentro da faixa azul, à direita
  doc.setFillColor(...C.white);
  doc.roundedRect(pageW - M - 90, 20, 90, 60, 6, 6, "F");
  doc.setFont(FONT, "bold");
  doc.setFontSize(8);
  doc.setTextColor(...C.muted);
  doc.text("COMPLEXIDADE", pageW - M - 45, 36, { align: "center" });
  doc.setFontSize(28);
  doc.setTextColor(...badgeColor);
  doc.text(`${score}`, pageW - M - 55, 65, { align: "center" });
  doc.setFontSize(14);
  doc.setTextColor(...C.muted);
  doc.text("/10", pageW - M - 35, 65);

  // ============================================================
  // POSICIONAMENTO
  // ============================================================
  doc.setFont(FONT, "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(...C.textSoft);
  const posLines = doc.splitTextToSize(summary.positioning, W);
  doc.text(posLines, M, y);
  y += posLines.length * 14 + 16;

  // ============================================================
  // CARDS DE MÉTRICAS (3 por linha)
  // ============================================================
  ensure(80);
  drawSectionTitle(doc, "Métricas do Módulo", M, y, C);
  y += 22;

  const cardsPerRow = 3;
  const cardGap = 10;
  const cardW = (W - cardGap * (cardsPerRow - 1)) / cardsPerRow;
  const cardH = 56;

  summary.metrics.forEach((m, i) => {
    const col = i % cardsPerRow;
    const row = Math.floor(i / cardsPerRow);
    if (col === 0 && row > 0) y += cardH + cardGap;
    if (col === 0) ensure(cardH + cardGap);
    const x = M + col * (cardW + cardGap);

    // Card background
    doc.setFillColor(...C.bgCard);
    doc.roundedRect(x, y, cardW, cardH, 4, 4, "F");
    // Barra lateral colorida
    doc.setFillColor(...C.primary);
    doc.roundedRect(x, y, 3, cardH, 1.5, 1.5, "F");

    // Label
    doc.setFont(FONT, "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.muted);
    doc.text(m.label.toUpperCase(), x + 10, y + 14);
    // Value
    doc.setFont(FONT, "bold");
    doc.setFontSize(15);
    doc.setTextColor(...C.text);
    doc.text(m.value, x + 10, y + 33);
    // Sub
    if (m.sub) {
      doc.setFont(FONT, "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...C.muted);
      doc.text(m.sub, x + 10, y + 47);
    }
  });
  y += cardH + 24;

  // ============================================================
  // TABELA COMPARATIVA
  // ============================================================
  if (summary.comparison) {
    ensure(60);
    drawSectionTitle(doc, "Comparativo vs. Concorrentes", M, y, C);
    y += 22;

    const headers = summary.comparison.headers;
    const rows = summary.comparison.rows;
    const cols = headers.length;
    const colW = W / cols;
    const rowH = 22;

    // Header row
    ensure(rowH);
    doc.setFillColor(...C.primary);
    doc.roundedRect(M, y, W, rowH, 3, 3, "F");
    doc.setFont(FONT, "bold");
    doc.setFontSize(9);
    doc.setTextColor(...C.white);
    headers.forEach((h, i) => {
      doc.text(h, M + i * colW + 8, y + 14, { maxWidth: colW - 12 });
    });
    y += rowH;

    // Body rows
    rows.forEach((r, idx) => {
      ensure(rowH);
      // zebra
      if (idx % 2 === 0) {
        doc.setFillColor(...C.bgSoft);
        doc.rect(M, y, W, rowH, "F");
      }
      r.forEach((cell, i) => {
        doc.setFont(FONT, i === 0 ? "bold" : "normal");
        doc.setFontSize(8.5);
        // Colorir células de valor (✓, —, Parcial)
        if (i > 0) {
          if (cell === "✓") doc.setTextColor(...C.success);
          else if (cell === "—") doc.setTextColor(...C.muted);
          else if (cell.toLowerCase().includes("parcial")) doc.setTextColor(...C.warning);
          else doc.setTextColor(...C.text);
        } else {
          doc.setTextColor(...C.text);
        }
        doc.text(cell, M + i * colW + 8, y + 14, { maxWidth: colW - 12 });
      });
      // separador inferior
      doc.setDrawColor(...C.divider);
      doc.setLineWidth(0.3);
      doc.line(M, y + rowH, M + W, y + rowH);
      y += rowH;
    });
    y += 18;
  }

  // ============================================================
  // CONCORRENTES (chips)
  // ============================================================
  ensure(50);
  drawSectionTitle(doc, "Concorrentes Diretos no Mercado", M, y, C);
  y += 18;

  let chipX = M;
  const chipH = 18;
  const chipPad = 8;
  doc.setFont(FONT, "normal");
  doc.setFontSize(9);
  summary.competitors.forEach((c) => {
    const w = doc.getTextWidth(c) + chipPad * 2;
    if (chipX + w > pageW - M) {
      chipX = M;
      y += chipH + 6;
      ensure(chipH + 6);
    }
    doc.setFillColor(...C.bgCard);
    doc.setDrawColor(...C.divider);
    doc.roundedRect(chipX, y, w, chipH, 9, 9, "FD");
    doc.setTextColor(...C.textSoft);
    doc.text(c, chipX + chipPad, y + 12);
    chipX += w + 6;
  });
  y += chipH + 22;

  // ============================================================
  // FUNCIONALIDADES (em colunas duplas quando possível)
  // ============================================================
  ensure(40);
  drawSectionTitle(doc, "Funcionalidades", M, y, C);
  y += 22;

  for (const group of summary.features) {
    ensure(40);
    // Cabeçalho do grupo com fundo
    doc.setFillColor(...C.bgSoft);
    doc.roundedRect(M, y - 4, W, 20, 3, 3, "F");
    doc.setFillColor(...C.primary);
    doc.rect(M, y - 4, 3, 20, "F");
    doc.setFont(FONT, "bold");
    doc.setFontSize(10);
    doc.setTextColor(...C.primaryDark);
    doc.text(group.group, M + 10, y + 9);
    y += 24;

    doc.setFont(FONT, "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...C.textSoft);
    for (const item of group.items) {
      const lines = doc.splitTextToSize(item, W - 20);
      ensure(lines.length * 12 + 4);
      // bullet point estilizado
      doc.setFillColor(...C.primary);
      doc.circle(M + 6, y - 3, 1.5, "F");
      doc.text(lines, M + 14, y);
      y += lines.length * 12 + 4;
    }
    y += 8;
  }

  // ============================================================
  // STACK TÉCNICO (definition list)
  // ============================================================
  y += 4;
  ensure(40);
  drawSectionTitle(doc, "Stack Técnico", M, y, C);
  y += 22;

  for (const t of summary.technical) {
    const valueLines = doc.splitTextToSize(t.value, W - 150);
    const rowH = Math.max(valueLines.length * 12 + 4, 18);
    ensure(rowH);
    // Label box
    doc.setFillColor(...C.bgSoft);
    doc.rect(M, y - 12, 140, rowH, "F");
    doc.setFont(FONT, "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...C.muted);
    doc.text(t.label.toUpperCase(), M + 8, y);
    // Value
    doc.setFont(FONT, "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...C.text);
    doc.text(valueLines, M + 150, y);
    y += rowH + 2;
  }

  // ============================================================
  // INTEGRAÇÕES
  // ============================================================
  if (summary.integrations.length > 0) {
    y += 12;
    ensure(40);
    drawSectionTitle(doc, "Integrações Externas", M, y, C);
    y += 18;

    let iX = M;
    doc.setFont(FONT, "normal");
    doc.setFontSize(9);
    summary.integrations.forEach((it) => {
      const w = doc.getTextWidth(it) + chipPad * 2;
      if (iX + w > pageW - M) {
        iX = M;
        y += chipH + 6;
        ensure(chipH + 6);
      }
      doc.setFillColor(220, 235, 252);
      doc.setDrawColor(...C.primary);
      doc.roundedRect(iX, y, w, chipH, 9, 9, "FD");
      doc.setTextColor(...C.primaryDark);
      doc.text(it, iX + chipPad, y + 12);
      iX += w + 6;
    });
    y += chipH + 18;
  }

  // ============================================================
  // DIFERENCIAIS (cards)
  // ============================================================
  y += 4;
  ensure(40);
  drawSectionTitle(doc, "Diferenciais Competitivos", M, y, C);
  y += 22;

  doc.setFont(FONT, "normal");
  doc.setFontSize(10);
  summary.highlights.forEach((h) => {
    const lines = doc.splitTextToSize(h, W - 32);
    const blockH = lines.length * 13 + 14;
    ensure(blockH + 4);
    // Card amarelo claro
    doc.setFillColor(254, 249, 195);
    doc.roundedRect(M, y - 12, W, blockH, 4, 4, "F");
    doc.setFillColor(...C.warning);
    doc.roundedRect(M, y - 12, 3, blockH, 1.5, 1.5, "F");
    // Estrela
    doc.setFont(FONT, "bold");
    doc.setFontSize(11);
    doc.setTextColor(...C.warning);
    doc.text("★", M + 10, y);
    // Texto
    doc.setFont(FONT, "normal");
    doc.setFontSize(10);
    doc.setTextColor(...C.text);
    doc.text(lines, M + 22, y);
    y += blockH + 6;
  });

  // ============================================================
  // CONTEXTO GLOBAL DO ONC (rodapé do documento)
  // ============================================================
  y += 14;
  ensure(110);
  drawSectionTitle(doc, "Contexto: ONC como sistema completo", M, y, C);
  y += 22;

  doc.setFillColor(...C.bgSoft);
  doc.roundedRect(M, y - 12, W, 100, 4, 4, "F");

  const globalMetrics = [
    { l: "Linhas totais", v: ONC_GLOBAL_METRICS.totalLines },
    { l: "Frontend", v: ONC_GLOBAL_METRICS.frontendLines },
    { l: "Edge Functions", v: ONC_GLOBAL_METRICS.edgeFunctionLines + " linhas" },
    { l: "Arquivos TS/TSX", v: ONC_GLOBAL_METRICS.totalFiles },
    { l: "Migrations SQL", v: ONC_GLOBAL_METRICS.sqlMigrations },
    { l: "Tabelas SQL", v: ONC_GLOBAL_METRICS.sqlTables },
    { l: "Edge Functions", v: ONC_GLOBAL_METRICS.edgeFunctions },
    { l: "Módulos", v: ONC_GLOBAL_METRICS.modules },
    { l: "Idiomas", v: ONC_GLOBAL_METRICS.languages },
  ];
  const colW2 = W / 3;
  globalMetrics.forEach((g, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const gx = M + col * colW2 + 12;
    const gy = y + row * 26;
    doc.setFont(FONT, "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.muted);
    doc.text(g.l.toUpperCase(), gx, gy);
    doc.setFont(FONT, "bold");
    doc.setFontSize(11);
    doc.setTextColor(...C.text);
    doc.text(g.v, gx, gy + 12);
  });
  y += 100;

  // Footer final
  addFooter();

  doc.save(`ONC-${summary.id}-resumo.pdf`);
}

function drawSectionTitle(
  doc: jsPDF,
  title: string,
  x: number,
  y: number,
  C: typeof import("./module-summaries") extends never ? never : any
) {
  doc.setFont(FONT, "bold");
  doc.setFontSize(13);
  doc.setTextColor(59, 130, 246);
  doc.text(title, x, y);
  // sublinhado decorativo
  const w = doc.getTextWidth(title);
  doc.setDrawColor(59, 130, 246);
  doc.setLineWidth(1.2);
  doc.line(x, y + 3, x + w, y + 3);
  // sublinhado fino estendido
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(x + w + 6, y + 3, doc.internal.pageSize.getWidth() - 42, y + 3);
}
