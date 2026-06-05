// src/components/search/SearchGroup.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import SearchResultCard from './SearchResultCard';

const TYPE_COLORS = {
  invoice: 'text-blue-400 border-blue-900 bg-blue-950/30',
  contract: 'text-amber-400 border-amber-900 bg-amber-950/30',
  resume: 'text-emerald-400 border-emerald-900 bg-emerald-950/30',
  'purchase order': 'text-purple-400 border-purple-900 bg-purple-950/30',
  report: 'text-zinc-400 border-zinc-700 bg-zinc-900/30',
};

function typeColor(type) {
  return TYPE_COLORS[type?.toLowerCase()] || TYPE_COLORS.report;
}

export default function SearchGroup({ group, query, selectedChunkId, onSelectChunk }) {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const { document_id, document_title, document_type, chunks } = group;
  const topScore = Math.max(...chunks.map((c) => c.similarity_score ?? 0));

  return (
    <div className="space-y-2">
      {/* Group Header */}
      <div className="flex items-center gap-3 pb-2">
        <button
          onClick={() => setCollapsed((v) => !v)}
          className="text-zinc-600 hover:text-zinc-400 transition-colors shrink-0"
          aria-label={collapsed ? 'Expand' : 'Collapse'}
        >
          <svg
            className={`w-3.5 h-3.5 transition-transform duration-150 ${collapsed ? '-rotate-90' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Doc title */}
        <button
          onClick={() => navigate(`/documents/${document_id}`)}
          className="text-zinc-200 text-sm font-medium hover:text-violet-300 transition-colors truncate"
        >
          {document_title}
        </button>

        {/* Type badge */}
        {document_type && (
          <span
            className={`shrink-0 text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border ${typeColor(document_type)}`}
          >
            {document_type}
          </span>
        )}

        {/* Count */}
        <span className="shrink-0 text-xs font-mono text-zinc-600 ml-auto">
          {chunks.length} {chunks.length === 1 ? 'match' : 'matches'}
        </span>

        <div className="shrink-0 w-px h-3 bg-zinc-800" />

        {/* Top score */}
        <span className="shrink-0 text-[11px] font-mono text-zinc-600">
          best{' '}
          <span className="text-zinc-400">{topScore.toFixed(2)}</span>
        </span>
      </div>

      {/* Chunks */}
      <AnimatePresence>
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="space-y-2 overflow-hidden pl-5 border-l border-zinc-800/60"
          >
            {chunks.map((chunk) => (
              <SearchResultCard
                key={chunk.chunk_id ?? chunk.chunk_index}
                chunk={chunk}
                query={query}
                isSelected={selectedChunkId === (chunk.chunk_id ?? chunk.chunk_index)}
                onSelect={onSelectChunk}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
