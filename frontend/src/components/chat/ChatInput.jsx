// components/chat/ChatInput.jsx
import { useState, useRef } from "react";
import { Send, Loader2 } from "lucide-react";

export default function ChatInput({ onSend, isLoading, placeholder, defaultValue }) {
  const [value, setValue] = useState(defaultValue || "");
  const textareaRef = useRef(null);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e) => {
    setValue(e.target.value);
    // Auto-grow textarea
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 120) + "px";
    }
  };

  return (
    <div className="flex items-end gap-2 bg-zinc-900/80 border border-zinc-700/50 rounded-xl px-3 py-2 focus-within:border-violet-500/50 transition-colors duration-150">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        placeholder={placeholder || "Ask a question about this document..."}
        disabled={isLoading}
        rows={1}
        className="flex-1 bg-transparent text-[13px] text-zinc-200 placeholder-zinc-600 resize-none outline-none leading-relaxed py-0.5 disabled:opacity-50"
        style={{ minHeight: "24px", maxHeight: "120px" }}
      />
      <button
        onClick={handleSend}
        disabled={isLoading || !value.trim()}
        className="shrink-0 p-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150 text-white"
        aria-label="Send"
      >
        {isLoading ? (
          <Loader2 size={13} className="animate-spin" />
        ) : (
          <Send size={13} />
        )}
      </button>
    </div>
  );
}