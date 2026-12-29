import { jsPDF } from "jspdf";

import JSZip from "jszip";

import html2canvas from "html2canvas-pro";

const CARD_WIDTH_MM = 63;
const CARD_HEIGHT_MM = 88;
const GRID_COLS = 3;
const GRID_ROWS = 3;
const GRID_GAP_MM = 3;

export async function exportDeckToPdf(
  deckTitle: string,
  cardNodes: HTMLElement[],
) {
  if (cardNodes.length === 0) {
    throw new Error("Tidak ada kartu untuk diekspor.");
  }

  try {
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const gridWidth =
      GRID_COLS * CARD_WIDTH_MM + (GRID_COLS - 1) * GRID_GAP_MM;
    const gridHeight =
      GRID_ROWS * CARD_HEIGHT_MM + (GRID_ROWS - 1) * GRID_GAP_MM;

    const startX = (pageWidth - gridWidth) / 2;
    const startY = (pageHeight - gridHeight) / 2;

    const cardsPerPage = GRID_COLS * GRID_ROWS;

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

      const col = i % GRID_COLS;
      const row = Math.floor(i / GRID_COLS) % GRID_ROWS;

      if (i > 0 && i % cardsPerPage === 0) {
        pdf.addPage();
      }

      const x = startX + col * (CARD_WIDTH_MM + GRID_GAP_MM);
      const y = startY + row * (CARD_HEIGHT_MM + GRID_GAP_MM);

      pdf.addImage(
        canvas.toDataURL("image/png"),
        "PNG",
        x,
        y,
        CARD_WIDTH_MM,
        CARD_HEIGHT_MM,
      );

      // Garis potong halus di sekeliling kartu.
      pdf.setDrawColor(180, 180, 180);
      pdf.setLineWidth(0.2);
      pdf.setLineDashPattern([1.5, 1.5], 0);
      pdf.rect(x, y, CARD_WIDTH_MM, CARD_HEIGHT_MM);
      pdf.setLineDashPattern([], 0);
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
  if (cardNodes.length === 0) {
    throw new Error("Tidak ada kartu untuk diekspor.");
  }

  try {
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
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  } catch (error) {
    console.error("Gagal export ZIP:", error);

    throw error;
  }
}
