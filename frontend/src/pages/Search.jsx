// src/pages/Search.jsx
import { useState, useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import { searchApi } from '../lib/api';

import SearchBar from '../components/search/SearchBar';
import SearchFilters from '../components/search/SearchFilters';
import SearchResults from '../components/search/SearchResults';
import SearchPreview from '../components/search/SearchPreview';
import EmptySearchState from '../components/search/EmptySearchState';

export default function Search() {
  const [query, setQuery] = useState('');
  const [suggestedQuery, setSuggestedQuery] = useState('');
  const [mode, setMode] = useState('semantic');
  const [filters, setFilters] = useState({
    document_types: [],
    date_range: '',
    min_score: 0,
  });
  const [selectedChunk, setSelectedChunk] = useState(null);
  const [lastQuery, setLastQuery] = useState('');

  const searchMutation = useMutation({
    mutationFn: (payload) =>
    payload.mode === 'keyword'
      ? searchApi.keyword(payload)
      : searchApi.semantic(payload),
  });

  const handleSearch = useCallback(
    ({ query: q, mode }) => {
      setQuery(q);
      setLastQuery(q);
      setSelectedChunk(null);
      setMode(mode);

      const payload = {
        query: q,
        limit: 20,
        mode,
      };

      // Attach active filters
      if (filters.document_types?.length) {
        payload.document_types = filters.document_types;
      }
      if (filters.min_score > 0) {
        payload.min_score = filters.min_score;
      }
      if (filters.date_range) {
        payload.date_range = filters.date_range;
      }

      searchMutation.mutate(payload);
      console.log('mode received:', mode);
    },
    [filters, searchMutation]
  );

  const handleSuggest = (q) => {
    setSuggestedQuery(q);
  };

  const results = searchMutation.data?.results ?? searchMutation.data ?? null;
  console.log('mutation data:', searchMutation.data);

  return (
    <div className="h-full flex overflow-hidden">
      {/* ── Left: Filters ─────────────────────────────────── */}
      <div className="w-52 shrink-0 border-r border-zinc-800 overflow-y-auto">
        <SearchFilters filters={filters} onChange={setFilters} />
      </div>

      {/* ── Center: Search + Results ───────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Search bar */}
        <div className="px-6 py-4 border-b border-zinc-800 shrink-0">
          <SearchBar
            onSearch={handleSearch}
            isLoading={searchMutation.isPending}
            defaultValue={suggestedQuery}
            onModeChange={setMode}
          />
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {searchMutation.isError ? (
  <SearchError error={searchMutation.error} />
) : !searchMutation.data && !searchMutation.isPending ? (
  <EmptySearchState onSuggest={handleSuggest} mode={mode} />
) : (
            <SearchResults
              results={results}
              isLoading={searchMutation.isPending}
              query={lastQuery}
              selectedChunkId={selectedChunk?.chunk_id ?? selectedChunk?.chunk_index}
              onSelectChunk={setSelectedChunk}
            />
          )}
        </div>
      </div>

      {/* ── Right: Preview ─────────────────────────────────── */}
      <div
        className={`border-l border-zinc-800 overflow-hidden transition-all duration-200 shrink-0
          ${selectedChunk ? 'w-72' : 'w-[52px]'}`}
      >
        {selectedChunk ? (
          <SearchPreview
            chunk={selectedChunk}
            query={lastQuery}
            onClose={() => setSelectedChunk(null)}
          />
        ) : (
          // Collapsed preview rail
          <div className="h-full flex flex-col items-center justify-center">
            <div className="rotate-90">
              <p className="text-[10px] font-mono uppercase tracking-widest text-zinc-700 whitespace-nowrap">
                Select result
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SearchError({ error }) {
  return (
    <div className="flex flex-col items-center justify-center py-24">
      <p className="text-red-400 text-sm mb-1">Search failed</p>
      <p className="text-zinc-600 text-xs font-mono">
        {error?.message || 'Unknown error'}
      </p>
    </div>
  );
}
