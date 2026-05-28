// components/chat/ChatSkeleton.jsx
const steps = [
  "Searching indexed chunks...",
  "Retrieving relevant context...",
  "Generating grounded response...",
];

export default function ChatSkeleton() {
  return (
    <div className="flex flex-col gap-2 px-1 py-2 animate-pulse">
      {/* Label */}
      <div className="flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-ping" />
        <span className="text-[11px] font-mono text-violet-400/70 tracking-wider">
          Retrieving...
        </span>
      </div>

      {/* Steps */}
      <div className="flex flex-col gap-1 ml-3.5">
        {steps.map((step, i) => (
          <span
            key={step}
            className="text-[11px] font-mono text-zinc-500"
            style={{ animationDelay: `${i * 0.4}s` }}
          >
            {step}
          </span>
        ))}
      </div>

      {/* Skeleton lines */}
      <div className="mt-2 flex flex-col gap-2">
        <div className="h-3 bg-zinc-800 rounded w-full" />
        <div className="h-3 bg-zinc-800 rounded w-5/6" />
        <div className="h-3 bg-zinc-800 rounded w-4/6" />
      </div>
    </div>
  );
}