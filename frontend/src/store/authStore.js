import { create } from "zustand";
import { persist } from "zustand/middleware";
import { authApi } from "../lib/api";

const useAuthStore = create(
  persist(
    (set, get) => ({
      // ── State ──────────────────────────────────────────────────────────────
      token: null,
      user: null,
      isAuthenticated: false,

      // ── Actions ────────────────────────────────────────────────────────────

      login: async (credentials) => {
        const data = await authApi.login(credentials);
        // Backend returns { access_token, token_type, user? }
        const token = data.access_token;
        localStorage.setItem("token", token);
        set({
          token,
          user: data.user ?? null,
          isAuthenticated: true,
        });
        return data;
      },

      register: async (credentials) => {
        const data = await authApi.register(credentials);
        return data;
      },

      logout: () => {
        localStorage.removeItem("token");
        set({ token: null, user: null, isAuthenticated: false });
        window.location.href = "/login";
      },

      setUser: (user) => set({ user }),

      // Rehydrate check — token exists in localStorage but store reset
      hydrate: () => {
        const token = localStorage.getItem("token");
        if (token && !get().isAuthenticated) {
          set({ token, isAuthenticated: true });
        }
      },
    }),
    {
      name: "auth-storage",
      // Only persist token and user — no actions
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export default useAuthStore;
