// src/components/search/PDFViewerModal.jsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Document, Page, pdfjs } from 'react-pdf';
import { documentsApi } from '../../lib/api';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

export default function PDFViewerModal({ documentId, documentTitle, initialPage = 1, onClose }) {
  const [fileUrl, setFileUrl] = useState(null);
  const [numPages, setNumPages] = useState(null);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch file as blob (preserves JWT auth)
  useEffect(() => {
    let objectUrl;
    documentsApi.getFile(documentId)
      .then(blob => {
        objectUrl = URL.createObjectURL(blob);
        setFileUrl(objectUrl);
        setIsLoading(false);
      })
      .catch(() => {
        setError('Failed to load document');
        setIsLoading(false);
      });
    return () => { if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [documentId]);

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
    setCurrentPage(Math.min(initialPage, numPages));
  };

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          onClick={e => e.stopPropagation()}
          className="relative flex flex-col bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden"
          style={{ width: '780px', maxWidth: '95vw', height: '88vh' }}
        >
          {/* Header */}
          <div className="shrink-0 flex items-center justify-between px-5 py-3 border-b border-zinc-800">
            <div className="flex items-center gap-3 min-w-0">
              <p className="text-xs font-mono uppercase tracking-widest text-zinc-500 shrink-0">Source</p>
              <p className="text-sm text-zinc-300 truncate">{documentTitle}</p>
              {numPages && (
                <span className="shrink-0 text-[11px] font-mono text-zinc-600 border border-zinc-800 rounded px-1.5 py-0.5">
                  pg. {currentPage} / {numPages}
                </span>
              )}
            </div>
            <button
              onClick={onClose}
              className="text-zinc-600 hover:text-zinc-300 transition-colors ml-4 shrink-0"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* PDF area */}
          <div className="flex-1 overflow-y-auto flex flex-col items-center py-6 px-4 bg-zinc-900/50">
            {isLoading && (
              <div className="flex-1 flex items-center justify-center w-full">
                <p className="text-xs font-mono text-zinc-500 animate-pulse">Loading document…</p>
              </div>
            )}
            {error && (
              <div className="flex-1 flex items-center justify-center w-full">
                <p className="text-xs font-mono text-red-400">{error}</p>
              </div>
            )}
            {fileUrl && (
              <Document
                file={fileUrl}
                onLoadSuccess={onDocumentLoadSuccess}
                onLoadError={() => setError('Failed to render PDF')}
                loading={null}
              >
                <Page
                  pageNumber={currentPage}
                  width={680}
                  renderAnnotationLayer={true}
                  renderTextLayer={true}
                />
              </Document>
            )}
          </div>

          {/* Page navigation */}
          {numPages && (
            <div className="shrink-0 flex items-center justify-center gap-4 px-5 py-3 border-t border-zinc-800">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="p-1.5 rounded border border-zinc-800 text-zinc-400 hover:text-zinc-200
                  hover:border-zinc-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <span className="text-xs font-mono text-zinc-400">
                <span className="text-zinc-200">{currentPage}</span>
                <span className="text-zinc-600"> / {numPages}</span>
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(numPages, p + 1))}
                disabled={currentPage >= numPages}
                className="p-1.5 rounded border border-zinc-800 text-zinc-400 hover:text-zinc-200
                  hover:border-zinc-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}