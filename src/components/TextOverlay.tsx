import { useEffect, useRef, useState } from 'react';
import type { TextBlock } from '../types';

interface TextOverlayProps {
  block: TextBlock;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onChange: (id: string, text: string) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
}

export function TextOverlay({
  block,
  isSelected,
  onSelect,
  onChange,
  onDelete,
  onMove,
}: TextOverlayProps) {
  const editRef = useRef<HTMLDivElement>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const displayX = block.x + dragOffset.x;
  const displayY = block.y + dragOffset.y;
  const isModified = block.isNew || block.text !== block.originalText;

  useEffect(() => {
    if (!isSelected || !editRef.current) return;
    editRef.current.textContent = block.text;
    editRef.current.focus();
  }, [isSelected, block.id]);

  const startDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;
    const originOffset = { ...dragOffset };
    setIsDragging(true);

    const onMouseMove = (moveEvent: MouseEvent) => {
      setDragOffset({
        x: originOffset.x + moveEvent.clientX - startX,
        y: originOffset.y + moveEvent.clientY - startY,
      });
    };

    const onMouseUp = (upEvent: MouseEvent) => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      setIsDragging(false);

      const finalX = block.x + originOffset.x + upEvent.clientX - startX;
      const finalY = block.y + originOffset.y + upEvent.clientY - startY;
      setDragOffset({ x: 0, y: 0 });

      if (finalX !== block.x || finalY !== block.y) {
        onMove(block.id, finalX, finalY);
      }
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const baseStyle = {
    left: displayX,
    top: displayY,
    minWidth: block.width,
    minHeight: block.height,
    fontSize: block.fontSize,
    lineHeight: 1.2,
    fontFamily: 'Helvetica, Arial, sans-serif',
    whiteSpace: 'pre' as const,
  };

  if (!isSelected) {
    return (
      <div
        data-text-block
        className={`absolute cursor-pointer transition-shadow hover:bg-blue-50/40 ${
          isModified ? 'bg-yellow-100/60' : block.isNew ? 'bg-white/90' : ''
        }`}
        style={baseStyle}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(block.id);
        }}
      >
        {block.text || '\u00A0'}
      </div>
    );
  }

  return (
    <div
      data-text-block
      className="group absolute"
      style={{ left: displayX, top: displayY, zIndex: 20 }}
    >
      <button
        type="button"
        title="Eliminar bloque"
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onDelete(block.id);
        }}
        className="absolute -right-3 -top-3 z-30 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white shadow hover:bg-red-600"
      >
        ×
      </button>

      <button
        type="button"
        title="Arrastrar para mover"
        onMouseDown={startDrag}
        className={`absolute -left-3 -top-3 z-30 flex h-6 w-6 cursor-grab items-center justify-center rounded-full bg-gray-600 text-[10px] text-white shadow hover:bg-gray-700 active:cursor-grabbing ${
          isDragging ? 'cursor-grabbing' : ''
        }`}
      >
        ✥
      </button>

      <div
        ref={editRef}
        contentEditable
        suppressContentEditableWarning
        className="cursor-text bg-white/80 ring-2 ring-blue-500 outline-none"
        style={baseStyle}
        onClick={(e) => e.stopPropagation()}
        onBlur={(e) => {
          const text = e.currentTarget.textContent ?? '';
          if (block.isNew && !text.trim()) {
            onDelete(block.id);
            return;
          }
          if (text !== block.text) {
            onChange(block.id, text);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.currentTarget.textContent = block.text;
            e.currentTarget.blur();
            return;
          }

          if (e.key === 'Delete' && e.altKey) {
            e.preventDefault();
            onDelete(block.id);
          }
        }}
      />
    </div>
  );
}
