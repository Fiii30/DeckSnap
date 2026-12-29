import { jsPDF } from "jspdf";

import JSZip from "jszip";

import html2canvas from "html2canvas-pro";

export async function exportDeckToPdf(
  deckTitle: string,
  cardNodes: HTMLElement[],
) {
  try {
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const margin = 1;

    const cols = 3;
    const rows = 3;

    const usableWidth = pageWidth - margin * 1;
    const usableHeight = pageHeight - margin * 1;

    const cellWidth = usableWidth / cols;
    const cellHeight = usableHeight / rows;

    const cardWidth = cellWidth - 1;
    const cardHeight = cellHeight - 1;

    for (let i = 0; i < cardNodes.length; i++) {
      const node = cardNodes[i];

      const canvas = await html2canvas(node, {
        scale: 3,
        useCORS: true,
        backgroundColor: null,
        scrollX: 0,
        scrollY: 0,
        windowWidth: node.scrollWidth,
        windowHeight: node.scrollHeight,
      });

      const col = i % cols;
      const row = Math.floor(i / cols) % rows;

      if (i > 0 && i % 9 === 0) {
        pdf.addPage();
      }

      const x = margin + col * cellWidth + 1;
      const y = margin + row * cellHeight + 1;

      pdf.addImage(
        canvas.toDataURL("image/png"),
        "PNG",
        x,
        y,
        cardWidth,
        cardHeight,
      );
    }

    pdf.save(`${deckTitle || "deck"}.pdf`);
  } catch (error) {
    console.error("Gagal export PDF:", error);

    throw error;
  }
}

export async function exportDeckToZip(
  deckTitle: string,
  cardNodes: HTMLElement[],
) {
  const zip = new JSZip();

  for (let i = 0; i < cardNodes.length; i++) {
    const node = cardNodes[i];

    const canvas = await html2canvas(node, {
      scale: 3,
      useCORS: true,
      backgroundColor: null,
    });

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );

    if (!blob) continue;

    const fileName = `${String(i + 1).padStart(2, "0")}-kartu.png`;

    zip.file(fileName, blob);
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });

  const url = URL.createObjectURL(zipBlob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `${deckTitle || "deck"}.zip`;
  link.click();

  URL.revokeObjectURL(url);
}
