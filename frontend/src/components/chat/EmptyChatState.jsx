// components/chat/EmptyChatState.jsx
import { Layers, Tag, Hash } from "lucide-react";

const SUGGESTED_BY_TYPE = {
  invoice: [
    "What is the total invoice amount?",
    "Who is the vendor and what are payment terms?",
    "List all line items and their costs.",
  ],
  contract: [
    "What clauses mention termination?",
    "Summarize the key obligations of each party.",
    "Are there any liability limitations?",
  ],
  resume: [
    "What are the candidate's top skills?",
    "Summarize work experience in brief.",
    "What is the highest level of education?",
  ],
  default: [
    "Summarize the key information in this document.",
    "What are the most important figures or dates?",
    "Extract any obligations or action items.",
  ],
};

export default function EmptyChatState({ document, chunkCount, onSuggest }) {
  const docType = document?.document_type?.toLowerCase() || "default";
  const prompts =
    SUGGESTED_BY_TYPE[docType] || SUGGESTED_BY_TYPE.default;

  return (
    <div className="flex flex-col gap-5 px-1 py-3">
      {/* Doc stats */}
      <div className="flex flex-col gap-2">
        <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
          Intelligence Session
        </p>
        <div className="flex flex-wrap gap-2">
          {chunkCount > 0 && (
            <span className="flex items-center gap-1.5 text-[10px] font-mono text-violet-400/80 bg-violet-500/10 border border-violet-500/20 rounded px-2 py-0.5">
              <Layers size={9} />
              {chunkCount} chunks indexed
            </span>
          )}
          {document?.document_type && (
            <span className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 bg-zinc-800/60 border border-zinc-700/40 rounded px-2 py-0.5">
              <Tag size={9} />
              {document.document_type}
            </span>
          )}
          <span className="flex items-center gap-1.5 text-[10px] font-mono text-emerald-400/70 bg-emerald-500/10 border border-emerald-500/20 rounded px-2 py-0.5">
            <Hash size={9} />
            Grounded Retrieval Active
          </span>
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-zinc-800" />

      {/* Suggested prompts */}
      <div className="flex flex-col gap-2">
        <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
          Try asking
        </p>
        <div className="flex flex-col gap-1.5">
          {prompts.map((p) => (
            <button
              key={p}
              onClick={() => onSuggest?.(p)}
              className="text-left text-[12px] text-zinc-400 hover:text-zinc-100 bg-zinc-900/40 hover:bg-zinc-800/60 border border-zinc-800/60 hover:border-zinc-700 rounded-md px-3 py-2 transition-all duration-150 leading-snug"
            >
              {p}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}