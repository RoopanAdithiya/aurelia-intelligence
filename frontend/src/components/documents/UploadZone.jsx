import { useState, useRef } from "react";
import { Upload, FileText, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useUploadDocument } from "../../hooks/useQueries";
import { cn, getErrorMessage } from "../../lib/utils";

const ACCEPTED = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];

const ACCEPTED_EXT = ".pdf, .docx, .txt";

export default function UploadZone() {
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const inputRef = useRef(null);

  const { mutateAsync: upload, isPending } = useUploadDocument();

  const handleFiles = async (files) => {
    const file = files[0];
    if (!file) return;

    if (!ACCEPTED.includes(file.type)) {
      setError(`Unsupported file type. Accepted: ${ACCEPTED_EXT}`);
      return;
    }

    setError("");
    setSuccess(false);
    setProgress(0);

    const formData = new FormData();
    formData.append("file", file);

    try {
      await upload({
        formData,
        onProgress: (pct) => setProgress(pct),
      });
      setSuccess(true);
      setProgress(null);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(getErrorMessage(err));
      setProgress(null);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const onDragOver = (e) => {
    e.preventDefault();
    setDragging(true);
  };

  const onDragLeave = () => setDragging(false);

  const onInputChange = (e) => handleFiles(e.target.files);

  return (
    <div className="w-full">
      {/* Drop zone */}
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => !isPending && inputRef.current?.click()}
        className={cn(
          "relative border border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all duration-200",
          dragging
            ? "border-amber-400 bg-amber-400/5"
            : "border-zinc-700 hover:border-zinc-500 bg-zinc-900/40 hover:bg-zinc-900/60",
          isPending && "cursor-not-allowed opacity-70"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_EXT}
          onChange={onInputChange}
          className="hidden"
        />

        <div
          className={cn(
            "w-10 h-10 rounded-lg flex items-center justify-center transition-colors",
            dragging ? "bg-amber-400/20" : "bg-zinc-800"
          )}
        >
          <Upload
            size={18}
            className={dragging ? "text-amber-400" : "text-zinc-400"}
          />
        </div>

        <div className="text-center">
          <p className="text-sm text-zinc-300">
            {dragging ? "Drop to upload" : "Drag & drop or click to upload"}
          </p>
          <p className="text-xs text-zinc-600 mt-0.5 font-mono">
            PDF · DOCX · TXT
          </p>
        </div>

        {/* Progress bar */}
        <AnimatePresence>
          {progress !== null && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="w-full max-w-xs"
            >
              <div className="flex justify-between items-center mb-1">
                <span className="font-mono text-[10px] text-zinc-500 uppercase tracking-wider">
                  Uploading
                </span>
                <span className="font-mono text-[10px] text-amber-400">
                  {progress}%
                </span>
              </div>
              <div className="h-0.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-amber-400 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ ease: "easeOut" }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success state */}
        <AnimatePresence>
          {success && (
            <motion.p
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="font-mono text-xs text-emerald-400 flex items-center gap-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
              Upload complete — processing started
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-2 flex items-center justify-between px-3 py-2 rounded-lg bg-red-400/10 border border-red-400/20"
          >
            <p className="font-mono text-xs text-red-400">{error}</p>
            <button onClick={() => setError("")}>
              <X size={13} className="text-red-400" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}