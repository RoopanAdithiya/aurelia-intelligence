import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useChatStore = create(
  persist(
    (set) => ({
      // Active session per document: { [documentId]: sessionId }
      activeSessions: {},

      // Pending (optimistic) message per session
      pendingMessages: {},

      setActiveSession: (documentId, sessionId) =>
        set((state) => ({
          activeSessions: {
            ...state.activeSessions,
            [documentId]: sessionId,
          },
        })),

      clearActiveSession: (documentId) =>
        set((state) => {
          const next = { ...state.activeSessions };
          delete next[documentId];
          return { activeSessions: next };
        }),

      setPendingMessage: (sessionId, message) =>
        set((state) => ({
          pendingMessages: {
            ...state.pendingMessages,
            [sessionId]: message,
          },
        })),

      clearPendingMessage: (sessionId) =>
        set((state) => {
          const next = { ...state.pendingMessages };
          delete next[sessionId];
          return { pendingMessages: next };
        }),
    }),
    {
      name: "aurelia-chat",
      partialize: (state) => ({ activeSessions: state.activeSessions }),
    }
  )
);