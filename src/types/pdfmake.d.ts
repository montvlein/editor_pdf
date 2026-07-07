declare module 'pdfmake/build/pdfmake' {
  import type { TDocumentDefinitions } from 'pdfmake/interfaces';

  interface PdfMake {
    vfs: Record<string, string>;
    createPdf(docDefinition: TDocumentDefinitions): {
      download(fileName?: string): void;
      getBlob(callback: (blob: Blob) => void): void;
    };
  }

  const pdfMake: PdfMake;
  export default pdfMake;
}

declare module 'pdfmake/build/vfs_fonts' {
  const vfs: Record<string, string>;
  export default vfs;
}
