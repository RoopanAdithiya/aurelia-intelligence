// components/chat/ChatMessage.jsx
// requires: npm install react-markdown remark-gfm
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import CitationCard from "./CitationCard";
import RetrievalBadge from "./RetrievalBadge";

function UserMessage({ message }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] bg-zinc-800/80 border border-zinc-700/50 rounded-xl rounded-br-sm px-4 py-2.5">
        <p className="text-[13px] text-zinc-100 leading-relaxed">{message}</p>
      </div>
    </div>
  );
}

function AssistantMessage({ message, citations, onCitationClick }) {
    const NOT_FOUND_PHRASES = ['could not find', 'no information', 'not mentioned', 'not available'];
    const isNotFound = NOT_FOUND_PHRASES.some(p => message?.toLowerCase().includes(p));
    const hasCitations = citations && citations.length > 0 && !isNotFound;

  return (
    <div className="flex flex-col gap-1 max-w-[95%]">
      {/* Retrieval badge */}
      {hasCitations && <RetrievalBadge citations={citations} />}

      {/* Response body */}
      <div className="bg-zinc-900/60 border border-zinc-700/30 rounded-xl rounded-tl-sm px-4 py-3">
        <div className="prose prose-sm prose-invert max-w-none text-[13px] leading-relaxed text-zinc-200
          prose-p:my-1 prose-ul:my-1 prose-li:my-0.5 prose-strong:text-zinc-100
          prose-code:text-violet-300 prose-code:bg-zinc-800 prose-code:px-1 prose-code:py-0.5 prose-code:rounded
          prose-pre:bg-zinc-800 prose-headings:text-zinc-100">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{message}</ReactMarkdown>
        </div>
      </div>

      {/* Citations */}
      {hasCitations ? (
        <div className="mt-2 flex flex-col gap-1">
          <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest px-0.5">
            Referenced Sources
          </p>
          <div className="flex flex-col gap-1">
            {citations.map((c, i) => (
              <CitationCard
                key={i}
                citation={c}
                index={i}
                onCitationClick={onCitationClick}
              />
            ))}
          </div>
        </div>
      ) : (
        <p className="text-[10px] font-mono text-zinc-600 px-0.5 mt-1">
          No grounded references available
        </p>
      )}
    </div>
  );
}

export default function ChatMessage({ role, message, citations, onCitationClick }) {
  if (role === "user") {
    return <UserMessage message={message} />;
  }
  return (
    <AssistantMessage
      message={message}
      citations={citations}
      onCitationClick={onCitationClick}
    />
  );
}