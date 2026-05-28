// components/chat/SessionSidebar.jsx
import { MessageSquare, Plus, Clock } from "lucide-react";
import { useState } from "react";
import { ChevronDown } from "lucide-react";

function formatRelativeTime(dateStr) {
  if (!dateStr) return "";
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export default function SessionSidebar({
  sessions = [],
  activeSessionId,
  onSelect,
  onNew,
}) {
  const [open, setOpen] = useState(false);

return (
  <div className="flex flex-col gap-1">
    <div
      onClick={() => setOpen(o => !o)}
      className="flex items-center justify-between w-full mb-1"
    >
      <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
        Sessions {sessions.length > 0 && `(${sessions.length})`}
      </p>
      <div className="flex items-center gap-2">
        <button onClick={e => { e.stopPropagation(); onNew(); }} className="text-[10px] font-mono text-violet-400/70 hover:text-violet-400 transition-colors">
          <Plus size={10} />
        </button>
        <ChevronDown size={10} className={`text-zinc-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </div>
    </div>

    {open && (
      sessions.length === 0 ? (
        <p className="text-[11px] text-zinc-600 font-mono">No sessions yet</p>
      ) : (
        <div className="flex flex-col gap-0.5 max-h-40 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-700">
          {sessions.map((s) => (
            <button
              key={s.id}
              onClick={() => onSelect(s)}
              className={`group flex items-start gap-2 text-left px-2 py-1.5 rounded-md transition-all duration-100 ${
                activeSessionId === s.id
                  ? "bg-violet-500/15 border border-violet-500/30"
                  : "hover:bg-zinc-800/60 border border-transparent"
              }`}
            >
              <MessageSquare size={11} className={`shrink-0 mt-0.5 ${activeSessionId === s.id ? "text-violet-400" : "text-zinc-600"}`} />
              <div className="flex-1 min-w-0">
                <p className={`text-[11px] truncate leading-snug ${activeSessionId === s.id ? "text-zinc-200" : "text-zinc-400"}`}>
                  {s.title || "Untitled session"}
                </p>
                <span className="flex items-center gap-1 text-[9px] font-mono text-zinc-600 mt-0.5">
                  <Clock size={8} />
                  {formatRelativeTime(s.created_at)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )
    )}
  </div>
);
}