import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// ─── Tailwind className merge ─────────────────────────────────────────────────

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// ─── Date / Time ──────────────────────────────────────────────────────────────

export function formatDate(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function timeAgo(dateStr) {
  if (!dateStr) return "—";
  const seconds = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// ─── File Size ────────────────────────────────────────────────────────────────

export function formatFileSize(bytes) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ─── Document Status ──────────────────────────────────────────────────────────

export const STATUS_CONFIG = {
  uploaded: {
    label: "Uploaded",
    color: "text-sky-400",
    bg: "bg-sky-400/10",
    dot: "bg-sky-400",
  },
  processing: {
    label: "Processing",
    color: "text-amber-400",
    bg: "bg-amber-400/10",
    dot: "bg-amber-400",
    pulse: true,
  },
  processed: {
    label: "Processed",
    color: "text-emerald-400",
    bg: "bg-emerald-400/10",
    dot: "bg-emerald-400",
  },
  failed: {
    label: "Failed",
    color: "text-red-400",
    bg: "bg-red-400/10",
    dot: "bg-red-400",
  },
  archived: {
    label: "Archived",
    color: "text-zinc-400",
    bg: "bg-zinc-400/10",
    dot: "bg-zinc-400",
  },
};

export function getStatusConfig(status) {
  return STATUS_CONFIG[status?.toLowerCase()] ?? STATUS_CONFIG.uploaded;
}

// ─── Document Type Icons (emoji fallbacks, replace with lucide if preferred) ──

export const DOC_TYPE_LABELS = {
  invoice: "Invoice",
  resume: "Resume",
  contract: "Contract",
  purchase_order: "Purchase Order",
  report: "Report",
  other: "Document",
};

export function getDocTypeLabel(type) {
  return DOC_TYPE_LABELS[type?.toLowerCase()] ?? type ?? "Document";
}

// ─── File MIME → friendly label ───────────────────────────────────────────────

export function getMimeLabel(mime) {
  const map = {
    "application/pdf": "PDF",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
    "text/plain": "TXT",
    "image/png": "PNG",
    "image/jpeg": "JPEG",
  };
  return map[mime] ?? mime?.split("/")[1]?.toUpperCase() ?? "File";
}

// ─── Truncate text ────────────────────────────────────────────────────────────

export function truncate(str, n = 60) {
  if (!str) return "";
  return str.length > n ? str.slice(0, n) + "…" : str;
}

// ─── Extract error message from Axios error ───────────────────────────────────

export function getErrorMessage(error) {
  return (
    error?.response?.data?.detail ??
    error?.response?.data?.message ??
    error?.message ??
    "Something went wrong."
  );
}

// ─── Flatten nested JSONB extraction for table display ───────────────────────

export function flattenObject(obj, prefix = "") {
  return Object.entries(obj ?? {}).reduce((acc, [key, val]) => {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (val !== null && typeof val === "object" && !Array.isArray(val)) {
      Object.assign(acc, flattenObject(val, fullKey));
    } else {
      acc[fullKey] = Array.isArray(val) ? val.join(", ") : val;
    }
    return acc;
  }, {});
}
