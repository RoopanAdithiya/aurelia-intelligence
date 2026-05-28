import { useNavigate } from "react-router-dom";
import { FileText, FileType, Trash2, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import StatusBadge from "./StatusBadge";
import { useDeleteDocument } from "../../hooks/useQueries";
import {
  formatDate,
  formatFileSize,
  getMimeLabel,
  getDocTypeLabel,
  truncate,
} from "../../lib/utils";

export default function DocumentRow({ doc, index }) {
  const navigate = useNavigate();
  const { mutate: deleteDoc, isPending: deleting } = useDeleteDocument();

  const handleDelete = (e) => {
    e.stopPropagation();
    if (confirm(`Delete "${doc.title}"?`)) {
      console.log("Deleting:", doc.id);

deleteDoc(doc.id, {
  onSuccess: () => {
    console.log("DELETE SUCCESS");
  },
  onError: (err) => {
    console.error("DELETE ERROR:", err);
  },
});
    }
  };

  const handleClick = () => {
    if (doc.status === "processed") {
      navigate(`/documents/${doc.id}`);
    }
  };

  return (
    <motion.tr
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      onClick={handleClick}
      className={`
        group border-b border-zinc-800/60 transition-colors
        ${doc.status === "processed"
          ? "cursor-pointer hover:bg-zinc-800/40"
          : "cursor-default"
        }
      `}
    >
      {/* Icon + Title */}
      <td className="py-3.5 pl-4 pr-3">
        <div className="flex items-center gap-3">
          <div
  className="
    w-9
    h-9
    rounded-xl
    border
    border-zinc-800
    bg-zinc-900
    flex
    items-center
    justify-center
    shrink-0
  "
>
            <FileText size={14} className="text-zinc-400" />
          </div>
          <div>
            <p className="text-sm text-zinc-100 font-medium leading-tight">
              {truncate(doc.title, 50)}
            </p>
            {doc.document_type && (
              <p className="text-xs text-zinc-500 font-mono mt-0.5">
                {getDocTypeLabel(doc.document_type)}
              </p>
            )}
          </div>
        </div>
      </td>

      {/* Status */}
      <td className="py-3.5 px-3">
        <StatusBadge status={doc.status} />
      </td>

      {/* Date */}
      <td className="py-3.5 px-3 hidden md:table-cell">
        <span className="text-xs text-zinc-500 font-mono">
          {formatDate(doc.created_at)}
        </span>
      </td>

      {/* Actions */}
      <td className="py-5 pl-3 pr-4">
        <div className="flex items-center justify-end gap-2">
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="opacity-0 group-hover:opacity-100 p-1.5 rounded text-zinc-600 hover:text-red-400 hover:bg-red-400/10 transition-all"
          >
            <Trash2 size={13} />
          </button>
          {doc.status === "processed" && (
            <ChevronRight
              size={14}
              className="text-violet-600 group-hover:text-violet-400 transition-colors"
            />
          )}
        </div>
      </td>
    </motion.tr>
  );
}