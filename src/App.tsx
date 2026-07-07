import { useState } from 'react';
import { PdfUploader } from './components/PdfUploader';
import { PdfEditor } from './components/PdfEditor';
import { loadPdfDocument } from './utils/pdfLoader';
import type { PdfDocumentData } from './types';

function App() {
  const [document, setDocument] = useState<PdfDocumentData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = async (file: File) => {
    setIsLoading(true);
    setError(null);
    try {
      const doc = await loadPdfDocument(file);
      setDocument(doc);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al procesar el PDF',
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (document) {
    return <PdfEditor document={document} onReset={() => setDocument(null)} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <header className="border-b bg-white/80 px-6 py-4 backdrop-blur">
        <h1 className="text-2xl font-bold text-gray-800">PDF Editor</h1>
        <p className="text-sm text-gray-500">
          Edita documentos PDF conservando su formato original
        </p>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-16">
        <PdfUploader onFileSelect={handleFileSelect} isLoading={isLoading} />

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        <section className="mt-12 grid gap-4 sm:grid-cols-3">
          {[
            {
              title: 'Sube tu PDF',
              desc: 'Carga cualquier documento PDF desde tu dispositivo',
            },
            {
              title: 'Edita el texto',
              desc: 'Modifica el contenido directamente sobre el documento',
            },
            {
              title: 'Descarga',
              desc: 'Obtén tu PDF editado listo para usar',
            },
          ].map((step, i) => (
            <div
              key={step.title}
              className="rounded-xl bg-white p-5 shadow-sm"
            >
              <span className="mb-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-600">
                {i + 1}
              </span>
              <h3 className="font-medium text-gray-800">{step.title}</h3>
              <p className="mt-1 text-sm text-gray-500">{step.desc}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}

export default App;
