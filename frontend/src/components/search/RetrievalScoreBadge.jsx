// src/components/search/RetrievalScoreBadge.jsx
export default function RetrievalScoreBadge({ score }) {
  if (score == null) return null;

  const pct = Math.round(score * 100);

  const color =
    pct >= 88
      ? 'text-emerald-400 border-emerald-800 bg-emerald-950/40'
      : pct >= 72
      ? 'text-amber-400 border-amber-800 bg-amber-950/40'
      : 'text-zinc-400 border-zinc-700 bg-zinc-900/40';

  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-mono text-[10px] tracking-wider ${color}`}
    >
      <span className="opacity-60">sim</span>
      {(score).toFixed(2)}
    </span>
  );
}
