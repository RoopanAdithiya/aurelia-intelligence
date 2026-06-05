// components/chat/ChatPanel.jsx
import { useState, useRef, useEffect, useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { chatApi } from "../../lib/api";

import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";
import ChatSkeleton from "./ChatSkeleton";
import EmptyChatState from "./EmptyChatState";
import SessionSidebar from "./SessionSidebar";

// ── API helpers ──────────────────────────────────────────────────────────────

const askQuestion = ({ documentId, question, sessionId }) =>
  chatApi.ask(documentId, { question, ...(sessionId && { session_id: sessionId }) });

const fetchSessions = (documentId) =>
  chatApi.listSessions(documentId);

const fetchSessionMessages = (sessionId) =>
  chatApi.getSession(sessionId);

// ── Component ────────────────────────────────────────────────────────────────

export default function ChatPanel({ document, chunkCount, onCitationClick, prefillQuery }) {
  const documentId = document?.id;
  const queryClient = useQueryClient();

  const [activeSessionId, setActiveSessionId] = useState(null);
  const [optimisticMessages, setOptimisticMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);

  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  // ── Sessions ──
  const { data: sessions = [] } = useQuery({
    queryKey: ["chat-sessions", documentId],
    queryFn: () => fetchSessions(documentId),
    enabled: !!documentId,
  });

  // ── Session messages ──
  const { data: sessionData } = useQuery({
    queryKey: ["chat-messages", activeSessionId],
    queryFn: () => fetchSessionMessages(activeSessionId),
    enabled: !!activeSessionId,
  });

  const persistedMessages = Array.isArray(sessionData) ? sessionData : [];

  // Combine persisted + optimistic
  const allMessages = activeSessionId
    ? [...persistedMessages, ...optimisticMessages]
    : optimisticMessages;

  // ── Ask mutation ──
  const askMutation = useMutation({
    mutationFn: askQuestion,
    onSuccess: (data) => {
      setIsStreaming(false);

      if (data.session_id && !activeSessionId) {
        setActiveSessionId(data.session_id);
        queryClient.invalidateQueries({ queryKey: ["chat-sessions", documentId] });
      }

      setOptimisticMessages([]);
      queryClient.invalidateQueries({
        queryKey: ["chat-messages", data.session_id || activeSessionId],
      });
    },
    onError: () => {
      setIsStreaming(false);
      setOptimisticMessages((prev) => prev.filter((m) => m.role === "user"));
    },
  });

  // ── Send handler ──
  const handleSend = useCallback(
    (question) => {
      if (!question.trim() || isStreaming) return;

      setOptimisticMessages((prev) => [
        ...prev,
        { role: "user", message: question, id: `opt-${Date.now()}` },
      ]);
      setIsStreaming(true);

      askMutation.mutate({ documentId, question, sessionId: activeSessionId });
    },
    [documentId, activeSessionId, isStreaming, askMutation]
  );

  // ── New session ──
  const handleNewSession = () => {
    setActiveSessionId(null);
    setOptimisticMessages([]);
  };

  // ── Select session ──
  const handleSelectSession = (session) => {
    setActiveSessionId(session.id);
    setOptimisticMessages([]);
  };

  // ── Auto-scroll (only when near bottom) ──
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const isNearBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight < 120;
    if (isNearBottom || isStreaming) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [allMessages, isStreaming]);

  const isEmpty = allMessages.length === 0 && !isStreaming;

  return (
    <div className="flex flex-col h-full gap-3">
      {/* Session sidebar */}
      {sessions.length > 0 && (
        <>
          <SessionSidebar
            sessions={sessions}
            activeSessionId={activeSessionId}
            onSelect={handleSelectSession}
            onNew={handleNewSession}
          />
          <div className="border-t border-zinc-800" />
        </>
      )}

      {/* Messages area */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto flex flex-col gap-4 pr-1 scrollbar-thin scrollbar-thumb-zinc-800"
        style={{ minHeight: 0 }}
      >
        {isEmpty ? (
          <EmptyChatState
            document={document}
            chunkCount={chunkCount}
            onSuggest={handleSend}
          />
        ) : (
          <>
            {allMessages.map((msg, i) => (
              <ChatMessage
                key={msg.id || i}
                role={msg.role}
                message={msg.message ?? msg.answer}
                citations={msg.citations || []}
                onCitationClick={onCitationClick}
              />
            ))}
            {isStreaming && <ChatSkeleton />}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input */}
      <ChatInput
        onSend={handleSend}
        key={prefillQuery ?? 'default'}
        isLoading={isStreaming}
        defaultValue={prefillQuery ?? ''}

        placeholder={
          document?.document_type
            ? `Ask about this ${document.document_type.toLowerCase()}...`
            : `Ready for conversation...`
        }
      />
    </div>
  );
}