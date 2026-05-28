// src/components/ThemeToggle.jsx
// Drop this into AppShell.jsx nav bar — recommended position: top-right of sidebar or header
import { useEffect } from 'react';
import { useThemeStore, applyTheme } from '../store/themeStore';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useThemeStore();

  // Sync theme on mount (in case localStorage had a preference)
  useEffect(() => {
    applyTheme(theme);
  }, []);

  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className="w-8 h-8 flex items-center justify-center rounded border border-zinc-800
        text-zinc-500 hover:text-zinc-300 hover:border-zinc-600
        transition-all duration-150"
    >
      {isDark ? (
        // Sun icon
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="5" strokeWidth="1.5" />
          <path strokeLinecap="round" strokeWidth="1.5"
            d="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
        </svg>
      ) : (
        // Moon icon
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"
            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
      )}
    </button>
  );
}


// ─────────────────────────────────────────────────────────────
// LIGHT MODE CSS — add to src/index.css
// ─────────────────────────────────────────────────────────────
//
// The project is dark-first. Light mode is a deliberate,
// restrained inversion — warm off-white, not blinding white.
//
// :root {
//   --bg-primary: #0a0a0a;       /* zinc-950 */
//   --bg-secondary: #18181b;     /* zinc-900 */
//   --border: #27272a;           /* zinc-800 */
//   --text-primary: #f4f4f5;     /* zinc-100 */
//   --text-secondary: #a1a1aa;   /* zinc-400 */
//   --text-muted: #52525b;       /* zinc-600 */
//   --accent: #7c3aed;           /* violet-700 */
// }
//
// .light {
//   --bg-primary: #fafaf9;       /* stone-50 */
//   --bg-secondary: #f5f5f4;     /* stone-100 */
//   --border: #e7e5e4;           /* stone-200 */
//   --text-primary: #1c1917;     /* stone-900 */
//   --text-secondary: #57534e;   /* stone-500 */
//   --text-muted: #a8a29e;       /* stone-400 */
//   --accent: #6d28d9;           /* violet-700 */
// }
//
// Then in tailwind.config.js, map these as semantic tokens:
//
// theme: {
//   extend: {
//     colors: {
//       'bg-primary':    'var(--bg-primary)',
//       'bg-secondary':  'var(--bg-secondary)',
//       'border-base':   'var(--border)',
//       'text-primary':  'var(--text-primary)',
//       'text-secondary':'var(--text-secondary)',
//       'text-muted':    'var(--text-muted)',
//       'accent':        'var(--accent)',
//     }
//   }
// }
//
// NOTE: Do this LAST, as noted in the Phase 6 plan.
// Migrating existing hardcoded zinc classes to semantic tokens
// is a meaningful refactor — tackle it after Search + Audit are solid.
