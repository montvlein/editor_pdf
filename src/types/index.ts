export interface TextBlock {
  id: string;
  pageIndex: number;
  text: string;
  originalText: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontName: string;
  isNew?: boolean;
}

export interface PdfPageData {
  pageIndex: number;
  width: number;
  height: number;
  textBlocks: TextBlock[];
}

export interface PdfDocumentData {
  fileName: string;
  originalBytes: Uint8Array;
  pages: PdfPageData[];
  renderScale: number;
}

export interface HistoryEntry {
  id: string;
  label: string;
  timestamp: number;
  blocks: TextBlock[];
}
