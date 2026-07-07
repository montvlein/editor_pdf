import { useCallback, useEffect, useState } from 'react';
import { PageViewer } from './PageViewer';
import { HistoryPanel } from './HistoryPanel';
import { useEditorHistory } from '../hooks/useEditorHistory';
import { exportModifiedPdf, downloadPdf } from '../utils/pdfExporter';
import type { PdfDocumentData } from '../types';

interface PdfEditorProps {
  document: PdfDocumentData;
  onReset: () => void;
}

function generateId(): string {
  return crypto.randomUUID();
}

function truncate(text: string, max = 28): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed || '(vacío)';
  return `${trimmed.slice(0, max)}…`;
}

export function PdfEditor({ document, onReset }: PdfEditorProps) {
  const initialBlocks = document.pages.flatMap((p) => p.textBlocks);
  const {
    currentBlocks,
    pushChange,
    undo,
    redo,
    jumpTo,
    canUndo,
    canRedo,
    historyItems,
    currentIndex,
    navigationRevision,
  } = useEditorHistory(initialBlocks);

  const [currentPage, setCurrentPage] = useState(0);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const modifiedCount = currentBlocks.filter(
    (b) => b.isNew || b.text !== b.originalText,
  ).length;

  const handleUpdateBlock = useCallback(
    (id: string, text: string) => {
      const block = currentBlocks.find((b) => b.id === id);
      if (!block || block.text === text) return;

      const next = currentBlocks.map((b) => (b.id === id ? { ...b, text } : b));
      pushChange(`Texto editado: "${truncate(text)}"`, next);
    },
    [currentBlocks, pushChange],
  );

  const handleDeleteBlock = useCallback(
    (id: string) => {
      const block = currentBlocks.find((b) => b.id === id);
      if (!block) return;

      const next = currentBlocks.filter((b) => b.id !== id);
      const label = block.isNew
        ? 'Texto agregado eliminado'
        : `Bloque eliminado: "${truncate(block.text)}"`;
      pushChange(label, next);
      setSelectedBlockId(null);
    },
    [currentBlocks, pushChange],
  );

  const handleAddBlock = useCallback(
    (pageIndex: number, x: number, y: number) => {
      const newBlock = {
        id: generateId(),
        pageIndex,
        text: 'Nuevo texto',
        originalText: '',
        x,
        y,
        width: 120,
        height: 18,
        fontSize: 14,
        fontName: 'Helvetica',
        isNew: true as const,
      };
      pushChange('Texto agregado', [...currentBlocks, newBlock]);
      setSelectedBlockId(newBlock.id);
    },
    [currentBlocks, pushChange],
  );

  const handleMoveBlock = useCallback(
    (id: string, x: number, y: number) => {
      const block = currentBlocks.find((b) => b.id === id);
      if (!block || (block.x === x && block.y === y)) return;

      const next = currentBlocks.map((b) =>
        b.id === id ? { ...b, x, y } : b,
      );
      pushChange('Bloque movido', next);
    },
    [currentBlocks, pushChange],
  );

  const handleUndo = useCallback(() => {
    undo();
    setSelectedBlockId(null);
  }, [undo]);

  const handleRedo = useCallback(() => {
    redo();
    setSelectedBlockId(null);
  }, [redo]);

  const handleJumpTo = useCallback(
    (index: number) => {
      jumpTo(index);
      setSelectedBlockId(null);
    },
    [jumpTo],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;

      if (e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((e.key === 'z' && e.shiftKey) || e.key === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const blob = await exportModifiedPdf(document, currentBlocks);
      downloadPdf(blob, document.fileName);
    } finally {
      setIsExporting(false);
    }
  };

  const page = document.pages[currentPage];

  return (
    <div className="flex h-screen flex-col bg-gray-100">
      <header className="flex items-center justify-between border-b bg-white px-6 py-3 shadow-sm">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onReset}
            className="rounded-lg px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-100"
          >
            ← Nuevo documento
          </button>
          <div>
            <h1 className="font-semibold text-gray-800">{document.fileName}</h1>
            <p className="text-xs text-gray-500">
              {document.pages.length} página{document.pages.length !== 1 ? 's' : ''}
              {modifiedCount > 0 && ` · ${modifiedCount} cambio${modifiedCount !== 1 ? 's' : ''}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {selectedBlockId && (
            <button
              type="button"
              onClick={() => handleDeleteBlock(selectedBlockId)}
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100"
            >
              Eliminar bloque
            </button>
          )}
          <button
            type="button"
            onClick={handleExport}
            disabled={isExporting || modifiedCount === 0}
            className="rounded-lg bg-green-600 px-5 py-2 font-medium text-white transition hover:bg-green-700 disabled:opacity-50"
          >
            {isExporting ? 'Exportando...' : 'Descargar PDF'}
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-48 shrink-0 overflow-y-auto border-r bg-white p-3">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
            Páginas
          </p>
          {document.pages.map((p, i) => (
            <button
              key={p.pageIndex}
              type="button"
              onClick={() => setCurrentPage(i)}
              className={`mb-1 w-full rounded-lg px-3 py-2 text-left text-sm transition ${
                currentPage === i
                  ? 'bg-blue-100 font-medium text-blue-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Página {i + 1}
            </button>
          ))}
        </aside>

        <main className="flex-1 overflow-auto p-8">
          <div className="mx-auto flex flex-col items-center gap-4">
            <PageViewer
              key={navigationRevision}
              page={page}
              originalBytes={document.originalBytes}
              renderScale={document.renderScale}
              textBlocks={currentBlocks}
              selectedBlockId={selectedBlockId}
              onSelectBlock={setSelectedBlockId}
              onUpdateBlock={handleUpdateBlock}
              onDeleteBlock={handleDeleteBlock}
              onAddBlock={handleAddBlock}
              onMoveBlock={handleMoveBlock}
            />

            <p className="text-xs text-gray-400">
              Clic para editar · Doble clic para agregar · Arrastra el botón ✥ para mover ·
              Ctrl+Z / Ctrl+Shift+Z para deshacer/rehacer
            </p>
          </div>
        </main>

        <HistoryPanel
          items={historyItems}
          currentIndex={currentIndex}
          onJumpTo={handleJumpTo}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={canUndo}
          canRedo={canRedo}
        />
      </div>
    </div>
  );
}
