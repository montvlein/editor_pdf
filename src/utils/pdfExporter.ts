import { getPageSizePoints, renderPageForExport } from './pdfLoader';
import type { PdfDocumentData, TextBlock } from '../types';

async function getPdfMake() {
  const pdfMakeModule = await import('pdfmake/build/pdfmake');
  const pdfFontsModule = await import('pdfmake/build/vfs_fonts');

  const pdfMake = pdfMakeModule.default;
  const vfs = pdfFontsModule.default ?? pdfFontsModule;

  if (!pdfMake.vfs) {
    pdfMake.vfs = vfs;
  }

  return pdfMake;
}

export async function exportModifiedPdf(
  doc: PdfDocumentData,
  allBlocks: TextBlock[],
): Promise<Blob> {
  const pdfMake = await getPdfMake();
  const pageContents: object[] = [];

  for (const page of doc.pages) {
    const canvas = await renderPageForExport(
      doc.originalBytes,
      page.pageIndex,
      allBlocks,
    );
    const { width, height } = await getPageSizePoints(
      doc.originalBytes,
      page.pageIndex,
    );

    pageContents.push({
      image: canvas.toDataURL('image/jpeg', 0.92),
      width,
      height,
      pageBreak: page.pageIndex < doc.pages.length - 1 ? ('after' as const) : undefined,
    });
  }

  const firstPage = await getPageSizePoints(doc.originalBytes, 0);

  return new Promise((resolve, reject) => {
    const pdf = pdfMake.createPdf({
      pageSize: { width: firstPage.width, height: firstPage.height },
      pageMargins: [0, 0, 0, 0],
      content: pageContents,
      info: {
        title: doc.fileName.replace(/\.pdf$/i, '') + '_edited',
      },
    });

    pdf.getBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('No se pudo generar el PDF'));
    });
  });
}

export function downloadPdf(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName.replace(/\.pdf$/i, '') + '_edited.pdf';
  link.click();
  URL.revokeObjectURL(url);
}
