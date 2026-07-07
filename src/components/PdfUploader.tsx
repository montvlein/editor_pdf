import { useCallback, useRef, useState } from 'react';

interface PdfUploaderProps {
  onFileSelect: (file: File) => void;
  isLoading: boolean;
}

export function PdfUploader({ onFileSelect, isLoading }: PdfUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = useCallback(
    (file: File) => {
      if (file.type === 'application/pdf') {
        onFileSelect(file);
      }
    },
    [onFileSelect],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-16 transition-colors ${
        isDragging
          ? 'border-blue-500 bg-blue-50'
          : 'border-gray-300 bg-white hover:border-gray-400'
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-red-50">
        <svg
          className="h-10 w-10 text-red-500"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6zm-1 2l5 5h-5V4zM8 13h2v5H8v-5zm4 0h2v5h-2v-5zm4 0h2v5h-2v-5z" />
        </svg>
      </div>

      <h2 className="mb-2 text-xl font-semibold text-gray-800">
        Sube tu documento PDF
      </h2>
      <p className="mb-6 max-w-md text-center text-gray-500">
        Arrastra un archivo aquí o haz clic para seleccionarlo. Podrás editar el
        texto conservando el formato original.
      </p>

      <button
        type="button"
        disabled={isLoading}
        onClick={() => inputRef.current?.click()}
        className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
      >
        {isLoading ? 'Procesando...' : 'Seleccionar PDF'}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
    </div>
  );
}
