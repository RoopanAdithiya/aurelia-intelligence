// src/components/search/EmptySearchState.jsx
import { motion } from 'framer-motion';

const SUGGESTED = [
  'Find contracts mentioning payment penalties',
  'Invoices with amounts over 50,000',
  'Resumes with Python and machine learning experience',
  'Clauses related to termination or breach',
  'POs referencing supplier delivery timelines',
];

export default function EmptySearchState({ onSuggest, mode = 'semantic' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center h-full px-8 py-24 text-center"
    >
      {/* Icon */}
      <div className="mb-6 w-12 h-12 rounded-full border border-zinc-800 flex items-center justify-center">
        <svg
          className="w-5 h-5 text-zinc-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
          />
        </svg>
      </div>

      <p className="text-zinc-500 text-sm mb-1 font-mono tracking-wider uppercase text-xs">
        {mode === 'keyword' ? 'KEYWORD SEARCH' : 'SEMANTIC RETRIEVAL'}
      </p>
      <p className="text-zinc-300 text-base mb-8 max-w-sm">
        {mode === 'keyword'
  ? 'Exact term or phrase match across all extracted document text.'
  : 'Ask a question or describe what you\'re looking for. Results are retrieved by meaning, not just keywords.'}
      </p>

      {/* Suggested queries */}
      <div className="w-full max-w-lg space-y-2">
        <p className="text-zinc-600 text-xs font-mono uppercase tracking-wider mb-3">
          Suggested queries
        </p>
        {SUGGESTED.map((q) => (
          <button
            key={q}
            onClick={() => onSuggest(q)}
            className="w-full text-left px-4 py-2.5 rounded border border-zinc-800 text-zinc-400 text-sm
              hover:border-violet-800 hover:text-zinc-200 hover:bg-violet-950/20
              transition-all duration-150 group"
          >
            <span className="text-violet-600 font-mono text-xs mr-2 group-hover:text-violet-400">
              →
            </span>
            {q}
          </button>
        ))}
      </div>
    </motion.div>
  );
}
