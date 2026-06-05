// src/components/search/SearchPreview.jsx
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import RetrievalScoreBadge from './RetrievalScoreBadge';
import PDFViewerModal from './PDFViewerModal';

function highlightText(text, query) {
  if (!query || !query.trim()) return <>{text}</>;
  const terms = query.trim().split(/\s+/).filter(Boolean);
  const escaped = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const splitRegex = new RegExp(`(${escaped})`, 'gi');
  const matchRegex = new RegExp(`^(${escaped})$`, 'i');
  const parts = text.split(splitRegex);
  return (
    <>
      {parts.map((part, i) =>
        matchRegex.test(part) ? (
          <mark key={i} className="bg-violet-500/20 text-violet-300 rounded-sm px-0.5 not-italic">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  );
}

export default function SearchPreview({ chunk, query, onClose }) {
  const navigate = useNavigate();
  const [showPDF, setShowPDF] = useState(false);

  return (
    <>
      {showPDF && (
        <PDFViewerModal
          documentId={chunk.document_id}
          documentTitle={chunk.document_title}
          initialPage={chunk.page_number ?? 1}
          onClose={() => setShowPDF(false)}
        />
      )}
    <AnimatePresence mode="wait">
      {chunk ? (
        <motion.div
          key={chunk.chunk_id ?? chunk.chunk_index}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 16 }}
          transition={{ duration: 0.2 }}
          className="h-full flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 shrink-0">
            <p className="text-xs font-mono uppercase tracking-widest text-zinc-500">
              Chunk Detail
            </p>
            <button
              onClick={onClose}
              className="text-zinc-600 hover:text-zinc-300 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {/* Retrieval metadata */}
            <div className="px-4 py-3 border-b border-zinc-800/60 space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <RetrievalScoreBadge score={chunk.similarity_score} />
                {chunk.page_number != null && (
                  <MetaPill label="page" value={chunk.page_number} />
                )}
                {chunk.chunk_index != null && (
                  <MetaPill label="chunk" value={chunk.chunk_index} />
                )}
              </div>

              {/* Document */}
              <button
                onClick={() => navigate(`/documents/${chunk.document_id}`)}
                className="block text-sm text-violet-400 hover:text-violet-300 transition-colors truncate text-left"
              >
                {chunk.document_title}
              </button>

              {chunk.section_title && (
                <p className="text-xs text-zinc-500 italic">{chunk.section_title}</p>
              )}
            </div>

            {/* Full chunk content */}
            <div className="px-4 py-4">
              <p className="text-xs font-mono uppercase tracking-wider text-zinc-600 mb-3">
                Content
              </p>
              <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
                {highlightText(chunk.content, query)}
              </p>
            </div>

            {/* Embedding metadata */}
            {chunk.embedding_id && (
              <div className="px-4 py-3 border-t border-zinc-800/60">
                <p className="text-xs font-mono uppercase tracking-wider text-zinc-600 mb-2">
                  Vector Index
                </p>
                <p className="text-[11px] font-mono text-zinc-600 truncate">
                  {chunk.embedding_id}
                </p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="shrink-0 px-4 py-3 border-t border-zinc-800 space-y-2">
            <button
              onClick={() => setShowPDF(true)}
              className="w-full py-2 rounded border border-zinc-700 text-sm text-zinc-200
                hover:bg-zinc-800 hover:border-zinc-500 transition-all"
            >
              Open Source  ↗  pg. {chunk.page_number ?? '?'}
            </button>
            <button
              onClick={() => navigate(`/documents/${chunk.document_id}`, {
                state: { targetChunkIndex: chunk.chunk_index }
              })}
              className="w-full py-2 rounded border border-zinc-800 text-sm text-zinc-300
                hover:bg-zinc-900 hover:border-zinc-700 transition-all"
            >
              Open workspace
            </button>
            <button
              onClick={() => navigate(`/documents/${chunk.document_id}`, {
                state: { targetChunkIndex: chunk.chunk_index }
              })}
              className="w-full py-2 rounded border border-violet-800 text-sm text-violet-300
                hover:bg-violet-900/20 hover:border-violet-600 transition-all"
            >
              Ask AI about this
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="h-full flex flex-col items-center justify-center text-center px-6"
        >
          <div className="w-10 h-10 rounded-full border border-zinc-800 flex items-center justify-center mb-4">
            <svg className="w-4 h-4 text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-xs font-mono uppercase tracking-wider text-zinc-600">
            Select a result
          </p>
          <p className="text-zinc-600 text-xs mt-1">
            to inspect chunk details
          </p>
        </motion.div>
      )}
    </AnimatePresence>
    </>
  );
}

function MetaPill({ label, value }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-800 bg-zinc-900">
      <span className="text-[10px] font-mono text-zinc-600">{label}</span>
      <span className="text-[10px] font-mono text-zinc-400">{value}</span>
    </span>
  );
}