import { cn, getStatusConfig } from "../../lib/utils";

export default function StatusBadge({ status }) {
  const config = getStatusConfig(status);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md font-mono text-[10px] uppercase tracking-wider",
        config.bg,
        config.color
      )}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full shrink-0",
          config.dot,
          config.pulse && "animate-pulse"
        )}
      />
      {config.label}
    </span>
  );
}