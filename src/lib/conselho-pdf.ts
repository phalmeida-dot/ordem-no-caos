import jsPDF from "jspdf";

type Msg = { role: string; content: string };

const MASTER_COLORS: Record<string, [number, number, number]> = {
  "Aristócles": [59, 130, 246],
  "Tomás": [251, 191, 36],
  "Petersonius": [52, 211, 153],
  "Georgius": [251, 113, 133],
  "Olavus": [167, 139, 250],
  "Rytenbandius": [34, 211, 238],
  "Raphaelio": [165, 180, 252],
};

const BG_LIGHT: Record<string, [number, number, number]> = {
  "Aristócles": [235, 243, 254],
  "Tomás": [254, 249, 235],
  "Petersonius": [236, 253, 245],
  "Georgius": [254, 242, 242],
  "Olavus": [245, 240, 255],
  "Rytenbandius": [224, 247, 250],
  "Raphaelio": [238, 242, 255],
};

const USER_BG: [number, number, number] = [220, 248, 198];
const USER_ACCENT: [number, number, number] = [37, 99, 54];

function parseMasterName(text: string): string | null {
  const m = text.match(/\*\*(Aristócles|Tomás|Petersonius|Georgius|Olavus|Rytenbandius|Raphaelio)(?:[^:]*)?:\*\*/);
  return m ? m[1] : null;
}

function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/#{1,6}\s*/g, "")
    .replace(/---/g, "")
    .trim();
}

export function generateConselhoPDF(title: string, messages: Msg[], dateStr: string) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 15;
  const bubbleMaxW = pageW - margin * 2 - 20;
  let y = margin;

  // ---- Header ----
  doc.setFillColor(30, 30, 40);
  doc.rect(0, 0, pageW, 28, "F");

  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text("Conselho de Mestres", margin, 12);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(180, 180, 190);
  const safeTitleLine = doc.splitTextToSize(title, pageW - margin * 2);
  doc.text(safeTitleLine[0] || title, margin, 19);
  doc.text(dateStr, margin, 24);

  y = 35;

  const checkPage = (needed: number) => {
    if (y + needed > pageH - 12) {
      doc.addPage();
      y = margin;
    }
  };

  // ---- Messages ----
  for (const msg of messages) {
    if (msg.role === "system") continue;

    const isUser = msg.role === "user";
    const masterName = !isUser ? parseMasterName(msg.content) : null;
    const cleanText = stripMarkdown(msg.content);

    // Split into segments per master (for assistant messages)
    const segments: { name: string | null; text: string }[] = [];
    if (!isUser) {
      const regex = /\*\*(Aristócles|Tomás|Petersonius|Georgius|Olavus|Rytenbandius|Raphaelio)(?:[^:]*)?:\*\*\s*/g;
      let lastIdx = 0;
      let match: RegExpExecArray | null;
      const positions: { name: string; start: number; headerEnd: number }[] = [];
      while ((match = regex.exec(msg.content)) !== null) {
        positions.push({ name: match[1], start: match.index, headerEnd: match.index + match[0].length });
      }
      if (positions.length === 0) {
        segments.push({ name: null, text: cleanText });
      } else {
        for (let i = 0; i < positions.length; i++) {
          const end = i + 1 < positions.length ? positions[i + 1].start : msg.content.length;
          const raw = msg.content.slice(positions[i].headerEnd, end).trim();
          segments.push({ name: positions[i].name, text: stripMarkdown(raw) });
        }
      }
    } else {
      segments.push({ name: null, text: cleanText });
    }

    for (const seg of segments) {
      const name = isUser ? "Você" : (seg.name || "Mestre");
      const bgColor = isUser
        ? USER_BG
        : (seg.name && BG_LIGHT[seg.name]) || [240, 240, 240];
      const accentColor = isUser
        ? USER_ACCENT
        : (seg.name && MASTER_COLORS[seg.name]) || [100, 100, 100];

      const alignRight = isUser;
      const bubbleW = bubbleMaxW;

      // Wrap text
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      const lines = doc.splitTextToSize(seg.text, bubbleW - 10);
      const lineH = 4.2;
      const nameH = 5;
      const padY = 4;
      const bubbleH = nameH + lines.length * lineH + padY * 2;

      checkPage(bubbleH + 6);

      const bx = alignRight ? pageW - margin - bubbleW : margin;

      // Bubble background
      doc.setFillColor(...bgColor);
      doc.roundedRect(bx, y, bubbleW, bubbleH, 3, 3, "F");

      // Left accent bar
      doc.setFillColor(...accentColor);
      doc.rect(bx, y + 2, 1.5, bubbleH - 4, "F");

      // Name
      doc.setFontSize(8.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...accentColor);
      doc.text(name, bx + 6, y + padY + 3.5);

      // Text
      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(40, 40, 40);

      let textY = y + padY + nameH + 1;
      for (const line of lines) {
        doc.text(line, bx + 6, textY);
        textY += lineH;
      }

      y += bubbleH + 4;
    }
  }

  // Footer on last page
  doc.setFontSize(7);
  doc.setTextColor(150, 150, 150);
  doc.text("Gerado pelo ONC · Conselho de Mestres", pageW / 2, pageH - 6, { align: "center" });

  doc.save(`conselho-${title.slice(0, 30).replace(/[^a-zA-Z0-9À-ú]/g, "_")}.pdf`);
}
