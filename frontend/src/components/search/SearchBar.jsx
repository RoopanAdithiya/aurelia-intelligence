// src/components/search/SearchBar.jsx
import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';

export default function SearchBar({ onSearch, isLoading, defaultValue = '', onModeChange }) {
  const [query, setQuery] = useState(defaultValue);
  const [mode, setMode] = useState('semantic'); // 'semantic' | 'keyword'
  const inputRef = useRef(null);

  // Allow parent to pre-fill (suggested queries)
  useEffect(() => {
    if (defaultValue) {
      setQuery(defaultValue);
      inputRef.current?.focus();
    }
  }, [defaultValue]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    onSearch({ query: q, mode });
  };

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex items-center gap-2">
        {/* Mode toggle */}
        <div className="flex items-center border border-zinc-800 rounded-md overflow-hidden shrink-0">
          {['semantic', 'keyword'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {setMode(m); onModeChange?.(m);}}
              className={`px-3 py-2 text-xs font-mono uppercase tracking-wider transition-all duration-150
                ${
                  mode === m
                    ? 'bg-violet-900/40 text-violet-300 border-r border-zinc-800'
                    : 'text-zinc-500 hover:text-zinc-300 border-r border-zinc-800 last:border-r-0'
                }`}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Input */}
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              mode === 'semantic'? 'Ask a question or describe what you\'re looking for…': 'Search for exact text across documents…'
            }
            className="w-full bg-zinc-900 border border-zinc-800 rounded-md px-4 py-2.5
              text-zinc-100 placeholder-zinc-600 text-sm
              focus:outline-none focus:border-violet-700 focus:ring-1 focus:ring-violet-900
              transition-colors duration-150"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-10 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-400 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Submit */}
        <motion.button
          type="submit"
          disabled={!query.trim() || isLoading}
          whileTap={{ scale: 0.97 }}
          className="px-5 py-2.5 bg-violet-900 text-violet-100 text-sm rounded-md
            hover:bg-violet-800 disabled:opacity-40 disabled:cursor-not-allowed
            transition-colors duration-150 shrink-0"
        >
          {isLoading ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
          ) : (
            'Search'
          )}
        </motion.button>
      </div>

      {/* Mode descriptor */}
      <p className="mt-1.5 text-zinc-600 text-xs font-mono pl-1">
        {mode === 'semantic'
          ? '↗ vector similarity search across embedded document chunks'
          : '↗ exact text match via postgresql full-text search'}
      </p>
    </form>
  );
}
