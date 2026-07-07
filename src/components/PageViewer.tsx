import { useEffect, useRef, useState } from 'react';
import { renderPageForEditor } from '../utils/pdfLoader';
import { TextOverlay } from './TextOverlay';
import type { PdfPageData, TextBlock } from '../types';

interface PageViewerProps {
  page: PdfPageData;
  originalBytes: Uint8Array;
  renderScale: number;
  textBlocks: TextBlock[];
  selectedBlockId: string | null;
  onSelectBlock: (id: string | null) => void;
  onUpdateBlock: (id: string, text: string) => void;
  onDeleteBlock: (id: string) => void;
  onAddBlock: (pageIndex: number, x: number, y: number) => void;
  onMoveBlock: (id: string, x: number, y: number) => void;
}

export function PageViewer({
  page,
  originalBytes,
  renderScale,
  textBlocks,
  selectedBlockId,
  onSelectBlock,
  onUpdateBlock,
  onDeleteBlock,
  onAddBlock,
  onMoveBlock,
}: PageViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);

  const pageBlocks = textBlocks.filter((b) => b.pageIndex === page.pageIndex);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      setLoading(true);
      try {
        const canvas = await renderPageForEditor(
          originalBytes,
          page.pageIndex,
          renderScale,
          pageBlocks,
        );
        if (cancelled) return;

        const target = canvasRef.current;
        if (target) {
          const ctx = target.getContext('2d');
          if (ctx) {
            target.width = canvas.width;
            target.height = canvas.height;
            ctx.drawImage(canvas, 0, 0);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    render();
    return () => {
      cancelled = true;
    };
  }, [originalBytes, page.pageIndex, renderScale, textBlocks]);

  return (
    <div
      className="relative shadow-lg bg-white"
      style={{ width: page.width, height: page.height }}
      onClick={(e) => {
        if (e.target === e.currentTarget || (e.target as HTMLElement).tagName === 'CANVAS') {
          onSelectBlock(null);
        }
      }}
      onDoubleClick={(e) => {
        if ((e.target as HTMLElement).closest('[data-text-block]')) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        onAddBlock(page.pageIndex, x, y);
      }}
    >
      <canvas
        ref={canvasRef}
        width={page.width}
        height={page.height}
        className={`absolute inset-0 ${loading ? 'opacity-30' : ''}`}
      />

      {pageBlocks.map((block) => (
        <TextOverlay
          key={block.id}
          block={block}
          isSelected={selectedBlockId === block.id}
          onSelect={onSelectBlock}
          onChange={onUpdateBlock}
          onDelete={onDeleteBlock}
          onMove={onMoveBlock}
        />
      ))}

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/50">
          <span className="text-sm text-gray-500">Cargando página...</span>
        </div>
      )}
    </div>
  );
}
