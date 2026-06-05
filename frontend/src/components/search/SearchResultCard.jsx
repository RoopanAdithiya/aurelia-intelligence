// src/components/search/SearchResultCard.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import RetrievalScoreBadge from './RetrievalScoreBadge';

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

export default function SearchResultCard({ chunk, query, onSelect, isSelected }) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(chunk.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleOpenWorkspace = (e) => {
    navigate(`/documents/${chunk.document_id}`, {
      state: { targetChunkIndex: chunk.chunk_index }
  })
  };

  const handleAskAI = (e) => {
    e.stopPropagation();
    // Navigate to document workspace and prefill chat
    navigate(`/documents/${chunk.document_id}`, {
      state: {
        prefillChat: true,
        chatQuery: `[Page ${chunk.page_number ?? '?'} · Chunk ${chunk.chunk_index}]\n"${chunk.content.slice(0, 200)}…"\n\nQuestion: `,
      },
    });
  };

  // Truncate content for preview
  const preview =
    chunk.content.length > 240
      ? chunk.content.slice(0, 240) + '…'
      : chunk.content;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={() => onSelect(chunk)}
      className={`group relative rounded-lg border cursor-pointer transition-all duration-150
        ${
          isSelected
            ? 'border-violet-700 bg-violet-950/20'
            : 'border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/40'
        }`}
    >
      {/* Selected indicator */}
      {isSelected && (
        <div className="absolute left-0 top-0 bottom-0 w-0.5 rounded-l-lg bg-violet-500" />
      )}

      <div className="p-4">
        {/* Metadata row */}
        <div className="flex items-center gap-2 mb-2.5 flex-wrap">
          {chunk.page_number != null && (
            <span className="text-[11px] font-mono text-zinc-500">
              Page {chunk.page_number}
            </span>
          )}
          {chunk.chunk_index != null && (
            <>
              <span className="text-zinc-700 text-[10px]">·</span>
              <span className="text-[11px] font-mono text-zinc-600">
                Chunk {chunk.chunk_index}
              </span>
            </>
          )}
          {chunk.section_title && (
            <>
              <span className="text-zinc-700 text-[10px]">·</span>
              <span className="text-[11px] text-zinc-500 italic truncate max-w-[180px]">
                {chunk.section_title}
              </span>
            </>
          )}
          <div className="ml-auto">
            <RetrievalScoreBadge score={chunk.similarity_score} />
          </div>
        </div>

        {/* Chunk preview */}
        <p className="text-sm text-zinc-300 leading-relaxed">
          {highlightText(preview, query)}
        </p>

        {/* Actions — reveal on hover */}
        <div className="mt-3 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
          <ActionButton onClick={handleOpenWorkspace} label="Open workspace" />
          <ActionButton onClick={handleAskAI} label="Ask AI about this" accent />
          <ActionButton onClick={handleCopy} label={copied ? 'Copied!' : 'Copy chunk'} />
        </div>
      </div>
    </motion.div>
  );
}

function ActionButton({ onClick, label, accent = false }) {
  return (
    <button
      onClick={onClick}
      className={`text-[11px] font-mono px-2.5 py-1 rounded border transition-all duration-100
        ${
          accent
            ? 'border-violet-800 text-violet-400 hover:bg-violet-900/30 hover:border-violet-600'
            : 'border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-600'
        }`}
    >
      {label}
    </button>
  );
}