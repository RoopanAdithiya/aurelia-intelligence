// src/components/search/SearchResults.jsx
import { useMemo } from 'react';
import { motion } from 'framer-motion';
import SearchGroup from './SearchGroup';
import SearchSkeleton from './SearchSkeleton';

// Groups flat chunk array by document_id
function groupByDocument(results) {
  const map = {};
  for (const chunk of results) {
    const key = chunk.document_id;
    if (!map[key]) {
      map[key] = {
        document_id: chunk.document_id,
        document_title: chunk.document_title ?? chunk.document_id?.slice(0, 8) ?? 'Untitled',
        document_type: chunk.document_type || chunk.predicted_type,
        chunks: [],
      };
    }
    map[key].chunks.push(chunk);
  }
  // Sort groups by best similarity score descending
  return Object.values(map).sort((a, b) => {
    const aTop = Math.max(...a.chunks.map((c) => c.similarity_score ?? 0));
    const bTop = Math.max(...b.chunks.map((c) => c.similarity_score ?? 0));
    return bTop - aTop;
  });
}

export default function SearchResults({
  results,
  isLoading,
  query,
  selectedChunkId,
  onSelectChunk,
}) {
  const groups = useMemo(
    () => (results ? groupByDocument(results) : []),
    [results]
  );

  if (isLoading) return <SearchSkeleton />;

  if (!results) return null; // Pre-search — empty state handled by parent

  if (results.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col items-center justify-center py-24 text-center"
      >
        <p className="text-zinc-500 text-sm mb-1">No results found</p>
        <p className="text-zinc-600 text-xs font-mono">
          for "{query}"
        </p>
        <p className="text-zinc-700 text-xs mt-4 max-w-xs">
          Try rephrasing, lowering the similarity threshold, or switching to
          keyword mode.
        </p>
      </motion.div>
    );
  }

  const totalChunks = results.length;
  const totalDocs = groups.length;

  return (
    <div className="space-y-6">
      {/* Summary line */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex items-center gap-2 text-xs font-mono text-zinc-600"
      >
        <span>
          <span className="text-zinc-400">{totalChunks}</span>{' '}
          {totalChunks === 1 ? 'chunk' : 'chunks'} across{' '}
          <span className="text-zinc-400">{totalDocs}</span>{' '}
          {totalDocs === 1 ? 'document' : 'documents'}
        </span>
        <span className="text-zinc-700">·</span>
        <span className="italic">"{query}"</span>
      </motion.div>

      {/* Groups */}
      {groups.map((group, i) => (
        <motion.div
          key={group.document_id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.04 }}
        >
          <SearchGroup
            group={group}
            query={query}
            selectedChunkId={selectedChunkId}
            onSelectChunk={onSelectChunk}
          />
        </motion.div>
      ))}
    </div>
  );
}
