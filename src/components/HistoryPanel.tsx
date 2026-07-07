import type { HistoryEntry } from '../types';

interface HistoryItem extends HistoryEntry {
  isCurrent: boolean;
  isFuture: boolean;
}

interface HistoryPanelProps {
  items: HistoryItem[];
  currentIndex: number;
  onJumpTo: (index: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function HistoryPanel({
  items,
  currentIndex,
  onJumpTo,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: HistoryPanelProps) {
  return (
    <aside className="flex w-64 shrink-0 flex-col border-l bg-white">
      <div className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold text-gray-800">Historial</h2>
        <p className="text-xs text-gray-500">Deshacer o volver a un punto anterior</p>
      </div>

      <div className="flex gap-2 border-b px-4 py-3">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Deshacer (Ctrl+Z)"
          className="flex-1 rounded-lg border px-3 py-2 text-sm transition hover:bg-gray-50 disabled:opacity-40"
        >
          ↩ Deshacer
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Rehacer (Ctrl+Shift+Z)"
          className="flex-1 rounded-lg border px-3 py-2 text-sm transition hover:bg-gray-50 disabled:opacity-40"
        >
          ↪ Rehacer
        </button>
      </div>

      <ol className="flex-1 overflow-y-auto p-3">
        {items.map((item, index) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onJumpTo(index)}
              className={`mb-1 w-full rounded-lg px-3 py-2 text-left text-sm transition ${
                item.isCurrent
                  ? 'bg-blue-100 font-medium text-blue-800'
                  : item.isFuture
                    ? 'text-gray-400 hover:bg-gray-50'
                    : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span className="block truncate">{item.label}</span>
              <span className="text-xs opacity-70">{formatTime(item.timestamp)}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="border-t px-4 py-2 text-xs text-gray-400">
        Paso {currentIndex + 1} de {items.length}
      </div>
    </aside>
  );
}
