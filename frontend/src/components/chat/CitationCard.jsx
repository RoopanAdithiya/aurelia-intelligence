// components/chat/CitationCard.jsx
import { BookOpen } from "lucide-react";

export default function CitationCard({ citation, index, onCitationClick }) {
  const { page_number, chunk_index, snippet } = citation;

  return (
    <button
      onClick={() => onCitationClick?.(citation)}
      className="group w-full text-left bg-zinc-900/60 hover:bg-zinc-800/80 border border-zinc-700/40 hover:border-violet-500/40 rounded-md px-3 py-2 transition-all duration-150"
    >
      <div className="flex items-center gap-2 mb-1">
        <BookOpen size={10} className="text-violet-400/60 shrink-0" />
        <span className="text-[10px] font-mono text-violet-400/80 tracking-wider">
          {page_number ? `Page ${page_number}` : "—"}
          {chunk_index !== undefined && (
            <span className="text-zinc-500 ml-1">· Chunk {chunk_index}</span>
          )}
        </span>
      </div>
      {snippet && (
        <p className="text-[11px] text-zinc-400 leading-relaxed line-clamp-2 group-hover:text-zinc-300 transition-colors">
          "{snippet}"
        </p>
      )}
    </button>
  );
}