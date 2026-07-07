import { useCallback, useMemo, useReducer } from 'react';
import type { HistoryEntry, TextBlock } from '../types';

function cloneBlocks(blocks: TextBlock[]): TextBlock[] {
  return blocks.map((b) => ({ ...b }));
}

function createEntry(label: string, blocks: TextBlock[]): HistoryEntry {
  return {
    id: crypto.randomUUID(),
    label,
    timestamp: Date.now(),
    blocks: cloneBlocks(blocks),
  };
}

interface HistoryState {
  entries: HistoryEntry[];
  currentIndex: number;
  navigationRevision: number;
}

type HistoryAction =
  | { type: 'push'; label: string; blocks: TextBlock[] }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'jump'; index: number };

function historyReducer(state: HistoryState, action: HistoryAction): HistoryState {
  switch (action.type) {
    case 'push': {
      const base = state.entries.slice(0, state.currentIndex + 1);
      return {
        ...state,
        entries: [...base, createEntry(action.label, action.blocks)],
        currentIndex: base.length,
      };
    }
    case 'undo':
      return {
        ...state,
        currentIndex: Math.max(0, state.currentIndex - 1),
        navigationRevision: state.navigationRevision + 1,
      };
    case 'redo':
      return {
        ...state,
        currentIndex: Math.min(state.entries.length - 1, state.currentIndex + 1),
        navigationRevision: state.navigationRevision + 1,
      };
    case 'jump':
      return {
        ...state,
        currentIndex: Math.max(0, Math.min(state.entries.length - 1, action.index)),
        navigationRevision: state.navigationRevision + 1,
      };
    default:
      return state;
  }
}

export function useEditorHistory(initialBlocks: TextBlock[]) {
  const [state, dispatch] = useReducer(historyReducer, {
    entries: [createEntry('Documento cargado', initialBlocks)],
    currentIndex: 0,
    navigationRevision: 0,
  });

  const { entries, currentIndex, navigationRevision } = state;
  const currentBlocks = entries[currentIndex]?.blocks ?? initialBlocks;

  const pushChange = useCallback((label: string, nextBlocks: TextBlock[]) => {
    dispatch({ type: 'push', label, blocks: nextBlocks });
  }, []);

  const undo = useCallback(() => {
    dispatch({ type: 'undo' });
  }, []);

  const redo = useCallback(() => {
    dispatch({ type: 'redo' });
  }, []);

  const jumpTo = useCallback((index: number) => {
    dispatch({ type: 'jump', index });
  }, []);

  const canUndo = currentIndex > 0;
  const canRedo = currentIndex < entries.length - 1;

  const historyItems = useMemo(
    () =>
      entries.map((entry, index) => ({
        ...entry,
        isCurrent: index === currentIndex,
        isFuture: index > currentIndex,
      })),
    [entries, currentIndex],
  );

  return {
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
  };
}
