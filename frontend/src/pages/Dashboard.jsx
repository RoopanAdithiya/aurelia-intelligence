import { useEffect } from "react";
import { FileText, CheckCircle, XCircle, Clock, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";
import { useDocuments } from "../hooks/useQueries";
import UploadZone from "../components/documents/UploadZone";
import DocumentRow from "../components/documents/Documentrow";
import useAuthStore from "../store/authStore";

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  const { data, isLoading, isError, refetch, isFetching } = useDocuments();

  const documents = data?.documents ?? data ?? [];

  // Auto-refetch if any doc is still processing
  useEffect(() => {
    const hasProcessing = documents.some(
      (d) => d.status === "processing" || d.status === "uploaded"
    );
    if (!hasProcessing) return;
    const interval = setInterval(() => refetch(), 4000);
    return () => clearInterval(interval);
  }, [documents, refetch]);

  // Stats
  const total = documents.length;
  const processed = documents.filter((d) => d.status === "processed").length;
  const failed = documents.filter((d) => d.status === "failed").length;
  const processing = documents.filter(
    (d) => d.status === "processing" || d.status === "uploaded"
  ).length;

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono text-xs text-zinc-500 uppercase tracking-widest mb-1">
            Workspace
          </p>
          <div className="space-y-2">
  <h1 className="text-3xl font-serif tracking-tight text-zinc-100">
    Your documents are ready for conversation
  </h1>

  <div className="flex items-center gap-2">
    <div className="h-1 w-1 rounded-full bg-violet-400/70" />

    <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
      semantic retrieval active · {user?.name?.split(" ")[0]}
    </p>
  </div>
</div>
        </div>

        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="p-2 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors"
          title="Refresh"
        >
          <RefreshCw size={15} className={isFetching ? "animate-spin" : ""} />
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total", value: total, icon: FileText, color: "text-zinc-400" },
          { label: "Processed", value: processed, icon: CheckCircle, color: "text-emerald-400" },
          { label: "Processing", value: processing, icon: Clock, color: "text-amber-400" },
          { label: "Failed", value: failed, icon: XCircle, color: "text-red-400" },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                {stat.label}
              </p>
              <stat.icon size={13} className={stat.color} />
            </div>
            <p className={`text-3xl font-serif tracking-tight ${stat.color}`}>
              {stat.value}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Upload zone */}
      <div>
        <p className="font-mono text-xs text-zinc-500 uppercase tracking-widest mb-3">
          Upload Document
        </p>
        <UploadZone />
      </div>

      {/* Document list */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="font-mono text-xs text-zinc-500 uppercase tracking-widest">
            Documents
          </p>
          {processing > 0 && (
            <span className="flex items-center gap-1.5 font-mono text-[10px] text-amber-400">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              {processing} processing
            </span>
          )}
        </div>

        <div className="border border-zinc-800 rounded-xl overflow-hidden">
          {isLoading ? (
            <LoadingSkeleton />
          ) : isError ? (
            <EmptyState
              message="Failed to load documents."
              sub="Check your connection and try again."
            />
          ) : documents.length === 0 ? (
            <EmptyState
              message="No documents yet."
              sub="Upload your first document above."
            />
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/60">
                  <th className="py-2.5 pl-4 pr-3 text-left font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                    Document
                  </th>
                  <th className="py-2.5 px-3 text-left font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                    Status
                  </th>
                  <th className="py-2.5 px-3 text-left font-mono text-[10px] uppercase tracking-widest text-zinc-500 hidden md:table-cell">
                    Uploaded
                  </th>
                  <th className="py-2.5 pl-3 pr-4" />
                </tr>
              </thead>
              <tbody>
                {documents.map((doc, i) => (
                  <DocumentRow key={doc.id} doc={doc} index={i} />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function EmptyState({ message, sub }) {
  return (
    <div className="py-16 flex flex-col items-center gap-2 text-center">
      <FileText size={28} className="text-zinc-700" />
      <p className="text-sm text-zinc-400 mt-2">{message}</p>
      <p className="text-xs text-zinc-600 font-mono">{sub}</p>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="divide-y divide-zinc-800">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3.5">
          <div className="w-8 h-8 rounded-lg bg-zinc-800 animate-pulse shrink-0" />
          <div className="flex-1 space-y-1.5">
            <div className="h-2.5 w-48 bg-zinc-800 rounded-full animate-pulse" />
            <div className="h-2 w-24 bg-zinc-800/60 rounded-full animate-pulse" />
          </div>
          <div className="h-5 w-20 bg-zinc-800 rounded-md animate-pulse" />
        </div>
      ))}
    </div>
  );
}