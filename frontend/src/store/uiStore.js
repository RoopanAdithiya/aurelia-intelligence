import { create } from "zustand";

const useUIStore = create((set) => ({
  // ── Sidebar ────────────────────────────────────────────────────────────────
  sidebarOpen: false,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (val) => set({ sidebarOpen: val }),

  // ── Upload Modal ───────────────────────────────────────────────────────────
  uploadModalOpen: false,
  openUploadModal: () => set({ uploadModalOpen: true }),
  closeUploadModal: () => set({ uploadModalOpen: false }),

  // ── Active document (used across chat + extraction views) ─────────────────
  activeDocumentId: null,
  setActiveDocumentId: (id) => set({ activeDocumentId: id }),

  // ── Active chat session ────────────────────────────────────────────────────
  activeChatSessionId: null,
  setActiveChatSessionId: (id) => set({ activeChatSessionId: id }),

  // ── Search ─────────────────────────────────────────────────────────────────
  searchQuery: "",
  setSearchQuery: (q) => set({ searchQuery: q }),
  clearSearch: () => set({ searchQuery: "" }),

  // ── Notifications (toast-like, for global feedback) ───────────────────────
  notifications: [],
  addNotification: (notification) =>
    set((s) => ({
      notifications: [
        ...s.notifications,
        { id: Date.now(), ...notification },
      ],
    })),
  removeNotification: (id) =>
    set((s) => ({
      notifications: s.notifications.filter((n) => n.id !== id),
    })),
}));

export default useUIStore;
