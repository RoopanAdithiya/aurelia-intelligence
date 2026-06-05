import { useParams, useNavigate } from 'react-router-dom'
import { useLocation } from 'react-router-dom';

import { useCallback, useRef, useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowLeft, FileText, Download, Clock, Cpu, Eye,
  Hash, Layers, CheckCircle2, XCircle, Loader2,
  AlertCircle, ChevronRight, BookOpen, Braces, ScanLine,
  MessageSquare,
} from 'lucide-react'
import {
  useDocument, useDocumentExtraction, useDocumentClassification,
  useDocumentContent, useDocumentChunks, useProcessingJobs, useExport,
} from '../hooks/useQueries'
import { cn, formatDate, formatFileSize } from '../lib/utils'
import StatusBadge from '../components/documents/StatusBadge'
import ChatPanel from '../components/chat/ChatPanel'

// ── Helpers ────────────────────────────────────────────────────────────────────

const MetaRow = ({ label, value, mono = false }) => (
  <div className="flex flex-col gap-0.5 py-2 border-b border-white/5 last:border-0">
    <span className="text-[10px] uppercase tracking-widest text-white/30 font-medium">{label}</span>
    <span className={cn('text-[13px] text-white/70 leading-snug break-all', mono && 'font-mono text-xs text-white/50')}>
      {value ?? <span className="text-white/20 italic">—</span>}
    </span>
  </div>
)

const SectionHeader = ({ icon: Icon, title, subtitle }) => (
  <div className="flex items-start gap-3 mb-4 w-full">
    <div className="mt-0.5 p-1.5 rounded-md bg-violet-500/10 border border-violet-500/20 shrink-0">
      <Icon size={14} className="text-violet-400" />
    </div>

    <div className="min-w-0 w-full">
      <h3 className="text-sm font-semibold text-white/85 tracking-tight">
        {title}
      </h3>

      {subtitle && (
        <p className="text-xs text-white/30 mt-0.5">
          {subtitle}
        </p>
      )}
    </div>
  </div>
)

const STEP_ORDER = ['upload', 'extraction', 'ocr', 'classification', 'ai_extraction', 'embedding']

const StepBadge = ({ step, status }) => {
  const icons = {
    completed: <CheckCircle2 size={12} className="text-emerald-400" />,
    processing: <Loader2 size={12} className="text-violet-400 animate-spin" />,
    failed: <XCircle size={12} className="text-red-400" />,
    pending: <Clock size={12} className="text-white/20" />,
  }
  return (
    <div className="flex items-center gap-2 py-2 px-3 rounded-lg bg-white/[0.03] border border-white/5">
      {icons[status] ?? icons.pending}
      <span className="text-xs font-mono text-white/50 uppercase tracking-wide">{step}</span>
    </div>
  )
}

// ── JSON Viewer ────────────────────────────────────────────────────────────────

const JsonValue = ({ value, depth = 0 }) => {
  if (value === null || value === undefined)
    return <span className="text-white/25 italic font-mono text-xs">null</span>
  if (typeof value === 'boolean')
    return <span className="text-violet-300 font-mono text-xs">{value.toString()}</span>
  if (typeof value === 'number')
    return <span className="text-sky-300 font-mono text-xs">{value}</span>
  if (typeof value === 'string')
    return <span className="text-emerald-300/80 font-mono text-xs">"{value}"</span>
  if (Array.isArray(value)) {
    if (value.length === 0)
      return <span className="text-white/25 font-mono text-xs">[]</span>
    return (
      <div className="ml-4 border-l border-white/[0.06] pl-3 mt-1 space-y-1">
        {value.map((item, i) => (
          <div key={i} className="flex gap-2 items-start">
            <span className="text-white/20 font-mono text-xs select-none shrink-0">{i}</span>
            <JsonValue value={item} depth={depth + 1} />
          </div>
        ))}
      </div>
    )
  }
  if (typeof value === 'object') {
    return (
      <div className={cn('space-y-1', depth > 0 && 'ml-4 border-l border-white/[0.06] pl-3 mt-1')}>
        {Object.entries(value).map(([k, v]) => (
          <div key={k} className="flex flex-wrap gap-x-2 gap-y-0.5 items-start">
            <span className="text-violet-300/60 font-mono text-xs shrink-0 w-fit">{k}:</span>
            <JsonValue value={v} depth={depth + 1} />
          </div>
        ))}
      </div>
    )
  }
  return <span className="text-white/50 font-mono text-xs">{String(value)}</span>
}

// ── Export Button ──────────────────────────────────────────────────────────────

const ExportButton = ({ docId, format, label }) => {
  const { exportJson, exportCsv, exportXlsx } = useExport(docId)
  const mutationMap = { json: exportJson, csv: exportCsv, xlsx: exportXlsx }
  const mutation = mutationMap[format]

  return (
    <button
      onClick={() => mutation.mutate()}
      disabled={mutation.isPending}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-violet-500/30 text-xs text-white/50 hover:text-white/80 transition-all disabled:opacity-40 w-full"
    >
      {mutation.isPending
        ? <Loader2 size={11} className="animate-spin" />
        : <Download size={11} />}
      {label}
    </button>
  )
}

// ── Left Panel ─────────────────────────────────────────────────────────────────

const LeftPanel = ({ doc, classification, chunks, jobs }) => {
  const jobMap = {}
  if (Array.isArray(jobs)) {
    jobs.forEach(j => { if (j.step) jobMap[j.step] = j.status })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-5 max-w-[85%]">
        <SectionHeader icon={FileText} title="File" />
        <MetaRow label="Name" value={doc?.file_name} />
        <MetaRow label="Size" value={doc?.file_size ? formatFileSize(doc.file_size) : null} />
        <MetaRow label="MIME" value={doc?.mime_type} mono />
        <MetaRow label="Version" value={doc?.version_number ? `v${doc.version_number}` : null} mono />
        <MetaRow label="Uploaded" value={doc?.created_at ? formatDate(doc.created_at) : null} />
        <MetaRow label="Hash" value={doc?.file_hash ? doc.file_hash.slice(0, 16) + '…' : null} mono />
      </div>

      <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
        <SectionHeader icon={Cpu} title="Classification" />
        {classification ? (
          <>
            <MetaRow label="Predicted Type" value={classification.predicted_type} />
            <MetaRow
              label="Confidence"
              value={classification.confidence_score != null
                ? `${(classification.confidence_score * 100).toFixed(1)}%`
                : null}
              mono
            />
            <MetaRow label="Model" value={classification.model_used} mono />
          </>
        ) : (
          <p className="text-xs text-white/20 italic">Not yet classified</p>
        )}
      </div>

      <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
  <SectionHeader icon={Layers} title="Embeddings" />
  {chunks?.length > 0 ? (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-emerald-500/[0.07] border border-emerald-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
        <span className="text-xs text-emerald-400 font-medium">Retrieval Ready</span>
      </div>
      <div className="flex flex-col gap-0 rounded-lg bg-white/[0.02] border border-white/[0.05] divide-y divide-white/[0.04]">
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-[10px] text-white/30 font-mono uppercase tracking-wider">Indexed</span>
          <span className="text-xs text-white/70 font-mono">
            {chunks.filter(c => c.embedding_status === 'embedded').length} / {chunks.length}
          </span>
        </div>
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-[10px] text-white/30 font-mono uppercase tracking-wider">Coverage</span>
          <span className="text-xs text-white/70 font-mono">
            {Math.round((chunks.filter(c => c.embedding_status === 'embedded').length / chunks.length) * 100)}%
          </span>
        </div>
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-[10px] text-white/30 font-mono uppercase tracking-wider">Provider</span>
          <span className="text-xs text-white/50 font-mono">Gemini</span>
        </div>
      </div>
    </div>
  ) : (
    <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
      <span className="w-1.5 h-1.5 rounded-full bg-white/20 shrink-0" />
      <span className="text-xs text-white/30">Not yet embedded</span>
    </div>
  )}
</div>

      <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
        <SectionHeader icon={Hash} title="Pipeline" subtitle="Processing lineage" />
        <div className="space-y-1.5">
          {STEP_ORDER.map(step => (
            <StepBadge key={step} step={step} status={jobMap[step] ?? 'pending'} />
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Center Panel ───────────────────────────────────────────────────────────────

const CenterPanel = ({ extraction, content, chunkRefs }) => {
  const data = extraction?.extracted_data
  const refs = extraction?.source_references
  const confidence = extraction?.extraction_confidence

  return (
      <div className="max-w-3xl w-full mx-auto flex flex-col gap-4 max-w-[1050px]">

    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-6">
        <div className="flex items-start justify-between mb-4 w-full">
          <SectionHeader icon={Braces} title="Structured Extraction" subtitle="AI-extracted intelligence" />
          {confidence != null && (
            <span className="text-[10px] font-mono text-white/30 border border-white/10 rounded px-2 py-0.5 shrink-0">
              {(confidence * 100).toFixed(0)}% confidence
            </span>
          )}
        </div>

        {data ? (
          <div className="rounded-lg bg-black/30 border border-white/[0.06] p-4 overflow-auto min-h-[460px] max-h-[65vh]">
            <JsonValue value={data} />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <AlertCircle size={20} className="text-white/15" />
            <p className="text-sm text-white/25 italic">No structured extraction yet</p>
            <p className="text-xs text-white/15">Document may still be processing</p>
          </div>
        )}
      </div>

      {refs && Object.keys(refs).length > 0 && (
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-6">
          <SectionHeader icon={BookOpen} title="Citations" subtitle="Source references from extraction" />
          <div className="space-y-2">
            {Object.entries(refs).map(([field, ref]) => (
              <div key={field} className="flex items-center gap-3 rounded-lg bg-white/[0.02] border border-white/[0.05] px-3 py-2.5">
                <ChevronRight size={12} className="text-violet-400 shrink-0" />
                <span className="text-xs font-mono text-violet-300/60 flex-1">{field}</span>
                {ref?.page_number && (
                  <span className="text-[10px] text-white/25 border border-white/10 rounded px-1.5 py-0.5 font-mono shrink-0">
                    pg. {ref.page_number}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {content?.extracted_text && (
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-6">
          <SectionHeader
            icon={ScanLine}
            title="Extracted Text"
            subtitle={
              content.is_scanned_document
                ? `OCR · ${content.ocr_provider ?? 'unknown'} · ${content.ocr_confidence ?? '?'}% confidence`
                : `Direct extraction · ${content.page_count ?? '?'} pages · ${content.language_detected ?? 'unknown'}`
            }
          />
          <div
            ref={el => { if (chunkRefs) chunkRefs.current['_text'] = el }}
            className="rounded-lg bg-black/30 border border-white/[0.06] p-4 max-h-68 overflow-y-auto transition-all duration-300"
          >
            <p className="text-xs leading-relaxed text-white/40 font-mono whitespace-pre-wrap">
              {content.extracted_text.slice(0, 2000)}
              {content.extracted_text.length > 2000 && (
                <span className="text-white/20"> …[{content.extracted_text.length - 2000} more chars]</span>
              )}
            </p>
          </div>
        </div>
      )}
    </div>
    </div>
  )
}

// ── Right Panel ────────────────────────────────────────────────────────────────

const RightPanel = ({ docId, chunks, doc, onCitationClick, prefillQuery, targetChunkIndex }) => {
  const embedded = chunks?.filter(c => c.embedding_status === 'embedded') ?? []
  const [showChunks, setShowChunks] = useState(false)
  const chunkItemRefs = useRef({})
useEffect(() => {
  if (targetChunkIndex == null) return
  setShowChunks(true)
  setTimeout(() => {
    const el = chunkItemRefs.current[targetChunkIndex]
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.classList.add('!border-violet-500/60', '!bg-violet-500/10')
    setTimeout(() => el.classList.remove('!border-violet-500/60', '!bg-violet-500/10'), 1800)
  }, 100)
}, [targetChunkIndex])

  return (
    <div className="flex flex-col gap-4">

      {/* Card 1 — Intelligence Tools */}
      <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
        <SectionHeader icon={Cpu} title="Intelligence Tools" subtitle="Export · Retrieval · Index" />

        <div className="mb-4">
          <p className="text-[10px] font-mono text-white/25 uppercase tracking-widest mb-2">Export</p>
          <div className="flex flex-col gap-1.5">
            <ExportButton docId={docId} format="json" label="JSON" />
            <ExportButton docId={docId} format="csv" label="CSV" />
            <ExportButton docId={docId} format="xlsx" label="Excel" />
          </div>
        </div>

        <div className="border-t border-white/[0.05] my-3" />

        <div>
          <p className="text-[10px] font-mono text-white/25 uppercase tracking-widest mb-2">Semantic Index</p>
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/[0.07] border border-emerald-500/20 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span className="text-xs text-emerald-400 font-medium">Retrieval Ready</span>
            <span className="ml-auto text-[10px] font-mono text-emerald-400/60">{embedded.length} chunks</span>
          </div>
          <button
            onClick={() => setShowChunks(prev => !prev)}
            className="w-full text-[10px] font-mono uppercase tracking-wider text-white/25 hover:text-white/60 border border-white/[0.06] hover:border-violet-500/30 rounded-md px-2 py-1.5 transition-all"
          >
            {showChunks ? 'Hide chunks' : 'Inspect chunks'}
          </button>
          {showChunks && embedded.length > 0 && (
            <div className="mt-2 space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {embedded.slice(0, 20).map(chunk => (
                <div 
  key={chunk.id}
  ref={el => { chunkItemRefs.current[chunk.chunk_index] = el }}
  className="rounded-md bg-white/[0.03] border border-white/[0.05] px-2.5 py-2 transition-all duration-300"
>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-mono text-white/25">#{chunk.chunk_index}</span>
                    {chunk.page_number && <span className="text-[10px] font-mono text-white/20">pg.{chunk.page_number}</span>}
                  </div>
                  <p className="text-[11px] text-white/35 leading-relaxed line-clamp-2">{chunk.content}</p>
                </div>
              ))}
              {embedded.length > 20 && (
                <p className="text-[10px] text-white/20 text-center pt-1">+{embedded.length - 20} more</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Card 2 — Intelligence Session */}
      <div className="rounded-xl border border-violet-500/15 bg-violet-500/[0.03] p-4 flex flex-col min-h-[620px]">
        <SectionHeader icon={MessageSquare} title="Intelligence Session" subtitle="Grounded retrieval active" />
        <div className="flex-1" style={{ minHeight: 0 }}>
          <ChatPanel
            document={doc}
            chunkCount={embedded.length}
            onCitationClick={onCitationClick}
            prefillQuery={prefillQuery}
          />
        </div>
      </div>

    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function DocumentPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  // line 373 — after useNavigate
const location = useLocation()
const prefillQuery = location.state?.prefillChat ? location.state.chatQuery : null
const targetChunkIndex = location.state?.targetChunkIndex ?? null

  const { data: doc, isLoading, isError } = useDocument(id)
  const { data: extraction } = useDocumentExtraction(id)
  const { data: classification } = useDocumentClassification(id)
  const { data: chunks } = useDocumentChunks(id)
  const { data: jobs } = useProcessingJobs(id)
  const { data: content } = useDocumentContent(id)

  const chunkRefs = useRef({})

  const handleCitationClick = useCallback((citation) => {
    const el = chunkRefs.current[citation.chunk_index]
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.classList.add('ring-1', 'ring-violet-500/60', '!bg-violet-500/10')
    setTimeout(() => {
      el.classList.remove('ring-1', 'ring-violet-500/60', '!bg-violet-500/10')
    }, 1800)
  }, [])

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={20} className="animate-spin text-violet-400" />
          <p className="text-sm text-white/30">Loading document…</p>
        </div>
      </div>
    )
  }

  if (isError || !doc) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <XCircle size={20} className="text-red-400" />
          <p className="text-sm text-white/50">Document not found</p>
          <button onClick={() => navigate('/dashboard')} className="text-xs text-violet-400 hover:underline mt-1">
            Back to dashboard
          </button>
        </div>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex-1 flex flex-col overflow-hidden"
    >
      {/* Top bar */}
      <div className="shrink-0 px-8 py-5 border-b border-white/[0.06] flex items-center gap-4">
        <button
          onClick={() => navigate('/dashboard')}
          className="p-1.5 rounded-lg hover:bg-white/[0.05] text-white/30 hover:text-white/60 transition-colors shrink-0"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-serif text-white/90 truncate leading-tight">{doc.title}</h1>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            <StatusBadge status={doc.status} />
            {doc.document_type && (
              <span className="text-xs font-mono text-white/30">{doc.document_type}</span>
            )}
            <span className="text-xs text-white/20">{formatDate(doc.created_at)}</span>
          </div>
        </div>
      </div>

      {/* 3-column workspace */}
      <div className="flex-1 overflow-y-auto">
        <div className="flex gap-5 p-6 items-start">
          <aside className="w-44 shrink-0 sticky top-6 self-start">
<LeftPanel doc={doc} classification={classification} chunks={chunks} jobs={jobs} />
          </aside>
          <main className="flex-1 min-w-0">
<CenterPanel extraction={extraction} content={content} chunkRefs={chunkRefs} />
          </main>
          <aside className="w-72 shrink-0 sticky top-6 self-start">
<RightPanel docId={id} chunks={chunks} doc={doc} onCitationClick={handleCitationClick} prefillQuery={prefillQuery} targetChunkIndex={targetChunkIndex} />
          </aside>
        </div>
      </div>
    </motion.div>
  )
}