import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PdfDocumentData, PdfPageData, TextBlock } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

const RENDER_SCALE = 1.5;
const EXPORT_SCALE = 2;

interface RawTextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
  fontName: string;
}

function generateId(): string {
  return crypto.randomUUID();
}

function mergeTextItems(items: RawTextItem[], pageIndex: number): TextBlock[] {
  if (items.length === 0) return [];

  const sorted = [...items].sort((a, b) => {
    const yDiff = b.transform[5] - a.transform[5];
    if (Math.abs(yDiff) > 2) return yDiff;
    return a.transform[4] - b.transform[4];
  });

  const merged: TextBlock[] = [];
  let current: RawTextItem | null = null;
  let currentWidth = 0;

  for (const item of sorted) {
    if (!item.str.trim()) continue;

    if (!current) {
      current = item;
      currentWidth = item.width;
      continue;
    }

    const sameLine = Math.abs(current.transform[5] - item.transform[5]) < 3;
    const gap = item.transform[4] - (current.transform[4] + currentWidth);
    const closeEnough = gap < item.height * 0.8;

    if (sameLine && closeEnough) {
      current = {
        ...current,
        str: current.str + item.str,
        width: item.transform[4] + item.width - current.transform[4],
      };
      currentWidth = current.width;
    } else {
      merged.push(rawToBlock(current, pageIndex));
      current = item;
      currentWidth = item.width;
    }
  }

  if (current) {
    merged.push(rawToBlock(current, pageIndex));
  }

  return merged;
}

function rawToBlock(item: RawTextItem, pageIndex: number): TextBlock {
  const fontSize = Math.abs(item.transform[3]) || Math.abs(item.transform[0]) || 12;
  const x = item.transform[4];
  const y = item.transform[5] - fontSize;

  return {
    id: generateId(),
    pageIndex,
    text: item.str,
    originalText: item.str,
    x,
    y,
    width: Math.max(item.width, item.str.length * fontSize * 0.5),
    height: fontSize * 1.2,
    fontSize,
    fontName: item.fontName,
  };
}

function drawTextMasks(ctx: CanvasRenderingContext2D, blocks: TextBlock[]): void {
  for (const block of blocks) {
    const pad = 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(
      block.x - pad,
      block.y - pad,
      block.width + pad * 2,
      block.height + pad * 2,
    );
  }
}

function drawBlockText(ctx: CanvasRenderingContext2D, block: TextBlock): void {
  if (!block.text) return;

  const textWidth = block.text.length * block.fontSize * 0.55;
  const drawWidth = Math.max(block.width, textWidth);

  if (block.isNew) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(block.x - 2, block.y - 2, drawWidth + 4, block.height + 4);
  }

  ctx.fillStyle = '#000000';
  ctx.font = `${block.fontSize}px Helvetica, Arial, sans-serif`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(block.text, block.x, block.y + block.fontSize * 0.85);
}

export async function loadPdfDocument(file: File): Promise<PdfDocumentData> {
  const arrayBuffer = await file.arrayBuffer();
  const originalBytes = new Uint8Array(arrayBuffer);
  const loadingTask = pdfjsLib.getDocument({ data: originalBytes.slice() });
  const pdf = await loadingTask.promise;

  const pages: PdfPageData[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: RENDER_SCALE });
    const textContent = await page.getTextContent();

    const rawItems: RawTextItem[] = [];
    for (const item of textContent.items) {
      if (!('str' in item)) continue;
      rawItems.push({
        str: item.str,
        transform: item.transform,
        width: item.width,
        height: item.height,
        fontName: item.fontName,
      });
    }

    const textBlocks = mergeTextItems(rawItems, i - 1).map((block) => {
      const pdfY = block.y;
      const viewportY = viewport.height / RENDER_SCALE - pdfY - block.height;

      return {
        ...block,
        x: block.x * RENDER_SCALE,
        y: viewportY * RENDER_SCALE,
        width: block.width * RENDER_SCALE,
        height: block.height * RENDER_SCALE,
        fontSize: block.fontSize * RENDER_SCALE,
      };
    });

    pages.push({
      pageIndex: i - 1,
      width: viewport.width,
      height: viewport.height,
      textBlocks,
    });
  }

  return {
    fileName: file.name,
    originalBytes,
    pages,
    renderScale: RENDER_SCALE,
  };
}

export async function renderPageToCanvas(
  originalBytes: Uint8Array,
  pageIndex: number,
  scale: number,
): Promise<HTMLCanvasElement> {
  const loadingTask = pdfjsLib.getDocument({ data: originalBytes.slice() });
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(pageIndex + 1);
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not get canvas context');

  await page.render({ canvasContext: context, viewport, canvas }).promise;
  return canvas;
}

export async function renderPageForEditor(
  originalBytes: Uint8Array,
  pageIndex: number,
  scale: number,
  blocks: TextBlock[],
): Promise<HTMLCanvasElement> {
  const canvas = await renderPageToCanvas(originalBytes, pageIndex, scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  const pageBlocks = blocks.filter((b) => b.pageIndex === pageIndex);
  drawTextMasks(ctx, pageBlocks.filter((b) => !b.isNew));
  return canvas;
}

export async function renderPageForExport(
  originalBytes: Uint8Array,
  pageIndex: number,
  blocks: TextBlock[],
): Promise<HTMLCanvasElement> {
  const scaleRatio = EXPORT_SCALE / RENDER_SCALE;
  const canvas = await renderPageToCanvas(originalBytes, pageIndex, EXPORT_SCALE);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  const pageBlocks = blocks
    .filter((b) => b.pageIndex === pageIndex)
    .map((b) => ({
      ...b,
      x: b.x * scaleRatio,
      y: b.y * scaleRatio,
      width: b.width * scaleRatio,
      height: b.height * scaleRatio,
      fontSize: b.fontSize * scaleRatio,
    }));

  drawTextMasks(ctx, pageBlocks.filter((b) => !b.isNew));
  for (const block of pageBlocks) {
    drawBlockText(ctx, block);
  }

  return canvas;
}

export async function getPageSizePoints(
  originalBytes: Uint8Array,
  pageIndex: number,
): Promise<{ width: number; height: number }> {
  const loadingTask = pdfjsLib.getDocument({ data: originalBytes.slice() });
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(pageIndex + 1);
  const viewport = page.getViewport({ scale: 1 });
  return { width: viewport.width, height: viewport.height };
}
