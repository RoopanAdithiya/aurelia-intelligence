/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        serif: ["Playfair Display", "serif"],
        mono: ["DM Mono", "monospace"],
        },
    },
  },
  plugins: [],
}

 theme: {
   extend: {
     colors: {
       'bg-primary';    'var(--bg-primary)',
       'bg-secondary';  'var(--bg-secondary)',
       'border-base';   'var(--border)',
       'text-primary';  'var(--text-primary)',
       'text-secondary';'var(--text-secondary)',
       'text-muted';    'var(--text-muted)',
       'accent';        'var(--accent)'
     }
   }
 }