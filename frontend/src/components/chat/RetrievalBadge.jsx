// components/chat/RetrievalBadge.jsx
import { Database, FileSearch } from "lucide-react";

export default function RetrievalBadge({ citations = [] }) {
  if (!citations || citations.length === 0) return null;

  const uniquePages = [...new Set(citations.map((c) => c.page_number).filter(Boolean))];
  const chunkCount = citations.length;

  return (
    <div className="flex items-center gap-3 mt-2 mb-1">
      <span className="flex items-center gap-1.5 text-[10px] font-mono text-violet-400/70 bg-violet-500/10 border border-violet-500/20 rounded px-2 py-0.5">
        <Database size={9} />
        {chunkCount} chunk{chunkCount !== 1 ? "s" : ""} retrieved
      </span>
      {uniquePages.length > 0 && (
        <span className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400/70 bg-zinc-800/50 border border-zinc-700/40 rounded px-2 py-0.5">
          <FileSearch size={9} />
          {uniquePages.length > 1
            ? `pp. ${uniquePages.sort((a, b) => a - b).join(", ")}`
            : `p. ${uniquePages[0]}`}
        </span>
      )}
    </div>
  );
}