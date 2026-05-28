// src/pages/AuditLogs.jsx
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { auditApi } from '../lib/api';
import useAuthStore from '../store/authStore';

// ── ISSUE 4 FIX: Action pill styles — muted colored pills, not just text ─────
const ACTION_STYLES = {
  // uploads / document lifecycle
  upload:               'text-zinc-300 bg-zinc-800/60 border-zinc-700',
  document_uploaded:    'text-zinc-300 bg-zinc-800/60 border-zinc-700',
  document_processed:   'text-emerald-400 bg-emerald-950/40 border-emerald-900',
  document_deleted:     'text-red-400 bg-red-950/40 border-red-900',
  document_archived:    'text-zinc-500 bg-zinc-800/40 border-zinc-700',
  // exports
  export_csv:           'text-blue-400 bg-blue-950/40 border-blue-900',
  export_json:          'text-blue-400 bg-blue-950/40 border-blue-900',
  export_xlsx:          'text-blue-400 bg-blue-950/40 border-blue-900',
  export_generated:     'text-blue-400 bg-blue-950/40 border-blue-900',
  // AI pipeline
  extraction_complete:  'text-violet-400 bg-violet-950/40 border-violet-900',
  ai_extraction:        'text-violet-400 bg-violet-950/40 border-violet-900',
  classification_done:  'text-amber-400 bg-amber-950/40 border-amber-900',
  // embeddings
  embedding_complete:   'text-emerald-400 bg-emerald-950/40 border-emerald-900',
  embedding:            'text-emerald-400 bg-emerald-950/40 border-emerald-900',
  // chat
  chat_session_created: 'text-zinc-400 bg-zinc-800/40 border-zinc-700',
  // auth
  user_login:           'text-zinc-500 bg-zinc-800/30 border-zinc-800',
  user_registered:      'text-zinc-500 bg-zinc-800/30 border-zinc-800',
};

function actionStyle(action) {
  return ACTION_STYLES[action?.toLowerCase()] || 'text-zinc-400 bg-zinc-800/40 border-zinc-700';
}

// ── ISSUE 2 FIX: Entity display — stacked, readable, not UUID soup ────────────
function EntityCell({ entityType, entityId, metadata }) {
  // Try to surface a human-readable name from metadata
  const label =
    metadata?.filename ||
    metadata?.file_name ||
    metadata?.document_title ||
    metadata?.title ||
    metadata?.name ||
    null;

  return (
    <div className="flex flex-col gap-0.5 min-w-0">
      <span className="text-[11px] font-mono text-zinc-400 capitalize leading-tight">
        {entityType ?? '—'}
      </span>
      {label ? (
        <span className="text-[10px] font-mono text-zinc-600 truncate" title={label}>
          {label.length > 22 ? label.slice(0, 22) + '…' : label}
        </span>
      ) : (
        <span className="text-[10px] font-mono text-zinc-700 tracking-wider">
          {entityId?.slice(0, 8)}
        </span>
      )}
    </div>
  );
}

// ── ISSUE 1 FIX: Detail preview — always show something meaningful ─────────────
// Priority order for surfacing metadata fields:
// 1. Human-readable fields (filename, title, status, format, size)
// 2. Reference IDs (document_id, entity_id) as short hex
// 3. Any remaining non-null fields
// 4. Never blank — always show at least one piece of context
const PRIORITY_KEYS = [
  'filename', 'file_name', 'document_title', 'title', 'name',
  'status', 'format', 'file_format', 'mime_type',
  'file_size', 'size', 'page_count', 'chunks',
  'model_used', 'confidence', 'predicted_type',
];
const ALWAYS_SKIP = ['user_id', 'created_at', 'updated_at', 'id'];

function extractPreviewFields(metadata) {
  if (!metadata) return [];
  const entries = Object.entries(metadata).filter(
    ([k, v]) => !ALWAYS_SKIP.includes(k) && v != null && v !== ''
  );

  // Try priority keys first
  const priority = entries.filter(([k]) => PRIORITY_KEYS.includes(k));
  if (priority.length > 0) return priority.slice(0, 2);

  // Fall back to any field, including document_id (show as short ref)
  return entries.slice(0, 2);
}



function formatFieldKey(key) {
  // Make keys readable: document_id → doc id, file_name → filename
  return key
    .replace(/document_/g, 'doc ')
    .replace(/_/g, ' ')
    .replace(/\bid\b/, 'id');
}

const ACTION_TYPES = Object.keys(ACTION_STYLES);
const ENTITY_TYPES = ['document', 'user', 'chat_session', 'export'];
const PAGE_SIZE = 25;

// ── Helpers ──────────────────────────────────────────────────
function formatTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatRelative(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60)    return `${diff}s ago`;
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return formatDate(ts);
}

// ── Main Page ────────────────────────────────────────────────
export default function AuditLogs() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ action_type: '', entity_type: '' });
  const [expandedLog, setExpandedLog] = useState(null);
  const { user } = useAuthStore();
  console.log('user:', user);

  const queryParams = {
    page,
    limit: PAGE_SIZE,
    ...(filters.action_type && { action_type: filters.action_type }),
    ...(filters.entity_type && { entity_type: filters.entity_type }),
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ['audit-logs', queryParams],
    queryFn: () => auditApi.list(queryParams),
    keepPreviousData: true,
    staleTime: 15_000,
  });

  const logs  = data?.data ?? [];
  const total = data?.total ?? logs.length;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const handleFilterChange = (key, val) => {
    setFilters((f) => ({ ...f, [key]: val }));
    setPage(1);
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* ── Header ──────────────────────────────────────────── */}
      <div className="px-6 py-4 border-b border-zinc-800 shrink-0 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-zinc-100 text-base font-medium">Audit Log</h1>
          <p className="text-zinc-600 text-xs font-mono mt-0.5">
            Operational history · {total.toLocaleString()} entries
          </p>
        </div>

        <div className="flex items-center gap-2">
          <FilterSelect
            value={filters.action_type}
            onChange={(v) => handleFilterChange('action_type', v)}
            placeholder="All actions"
            options={ACTION_TYPES}
          />
          <FilterSelect
            value={filters.entity_type}
            onChange={(v) => handleFilterChange('entity_type', v)}
            placeholder="All entities"
            options={ENTITY_TYPES}
          />
          {(filters.action_type || filters.entity_type) && (
            <button
              onClick={() => setFilters({ action_type: '', entity_type: '' })}
              className="text-xs font-mono text-zinc-600 hover:text-zinc-300 transition-colors px-2 py-1"
            >
              ✕ clear
            </button>
          )}
        </div>
      </div>

      {/* ── Table ───────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl px-0 mx-auto">

        {isLoading ? (
          <AuditSkeleton />
        ) : isError ? (
          <div className="flex items-center justify-center py-24">
            <p className="text-red-400 text-sm">Failed to load audit logs</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24">
            <p className="text-zinc-600 text-sm font-mono">No entries found</p>
          </div>
        ) : (
          <>
            {/* Column headers */}
            <div className="grid grid-cols-[110px_180px_160px_1fr] gap-4 px-6 py-2
              border-b border-zinc-800 text-[10px] font-mono uppercase tracking-widest
              text-zinc-600 sticky top-0 bg-zinc-950 z-10">
              <span>Time</span>
              <span>Action</span>
              <span>Entity</span>
              <span>User</span>
            </div>

            <div>
              {logs.map((log, i) => (
                <AuditRow
                  key={log.id}
                  log={log}
                  isExpanded={expandedLog === log.id}
                  onToggle={() => setExpandedLog((id) => (id === log.id ? null : log.id))}
                  index={i}
                  user={user}
                />
              ))}
            </div>
          </>
        )}
        </div>
      </div>

      {/* ── Pagination ──────────────────────────────────────── */}
      {totalPages > 1 && (
        <div className="shrink-0 px-6 py-3 border-t border-zinc-800 flex items-center justify-between">
          <p className="text-xs font-mono text-zinc-600">
            Page {page} of {totalPages}
          </p>
          <div className="flex items-center gap-1">
            <PaginationBtn onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} label="←" />
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const start = Math.max(1, Math.min(page - 2, totalPages - 4));
              const num = start + i;
              return (
                <PaginationBtn key={num} onClick={() => setPage(num)} active={num === page} label={num} />
              );
            })}
            <PaginationBtn onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} label="→" />
          </div>
        </div>
      )}
    </div>
  );
}

// ── Audit Row ────────────────────────────────────────────────
function AuditRow({ log, isExpanded, onToggle, index, user }) {
  const hasMetadata = log.log_metadata && Object.keys(log.log_metadata).length > 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: index * 0.015 }}
    >
      {/* ISSUE 3 FIX: universal hover on every row, not just rows with metadata */}
      <div
        onClick={hasMetadata ? onToggle : undefined}
        className={`grid grid-cols-[110px_180px_160px_1fr] gap-4 px-6 py-3
          border-b border-zinc-800/50 text-sm
          hover:bg-white/[0.02]
          ${hasMetadata ? 'cursor-pointer' : ''}
          ${isExpanded ? 'bg-zinc-900/20' : ''}
          transition-colors duration-100`}
      >
        {/* Time */}
        <div className="font-mono text-[11px] text-zinc-500 flex flex-col gap-0.5">
          <span>{formatTime(log.created_at)}</span>
          <span className="text-zinc-700 text-[10px]">{formatRelative(log.created_at)}</span>
        </div>

        {/* ISSUE 4 FIX: Action as muted colored pill */}
        <div className="flex items-center">
          <span className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-mono truncate max-w-full ${actionStyle(log.action)}`}>
            {log.action}
          </span>
        </div>

        {/* ISSUE 2 FIX: Entity — stacked type + label/short-uuid */}
        <EntityCell
          entityType={log.entity_type}
          entityId={log.entity_id}
          metadata={log.log_metadata}
        />

        {/* User */}
        <div className="font-mono text-[11px] text-zinc-600 flex items-center">
          {user?.name ?? '—'}
        </div>

        {/* ISSUE 1 FIX: Detail — real metadata preview or chevron */}
        
      </div>

      {/* Metadata drawer */}
      <AnimatePresence>
        {isExpanded && hasMetadata && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            <div className="px-6 py-3 bg-zinc-900/30 border-b border-zinc-800/50">
              <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-600 mb-2">
                Metadata
              </p>
              <pre className="text-[11px] font-mono text-zinc-400 overflow-x-auto
                rounded border border-zinc-800 bg-zinc-950/60 p-3 leading-relaxed">
                {JSON.stringify(log.log_metadata, null, 2)}
              </pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ── Sub-components ───────────────────────────────────────────
function FilterSelect({ value, onChange, placeholder, options }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5
        text-xs font-mono text-zinc-400 focus:outline-none focus:border-zinc-600
        transition-colors"
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  );
}

function PaginationBtn({ onClick, disabled, active, label }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-7 h-7 rounded text-xs font-mono transition-all
        ${active
          ? 'bg-violet-900 text-violet-200 border border-violet-700'
          : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900 disabled:opacity-30 disabled:cursor-not-allowed'
        }`}
    >
      {label}
    </button>
  );
}

function AuditSkeleton() {
  return (
    <div className="px-6 space-y-0">
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="grid grid-cols-[110px_180px_160px_1fr] gap-4 py-3 border-b border-zinc-800/50 animate-pulse"
        >
          <div className="h-3 bg-zinc-800 rounded w-3/4" />
          <div className="h-5 bg-zinc-800 rounded w-2/3" />
          <div className="flex flex-col gap-1">
            <div className="h-3 bg-zinc-800 rounded w-16" />
            <div className="h-2 bg-zinc-800/60 rounded w-20" />
          </div>
          <div className="h-3 bg-zinc-800 rounded w-3/4" />
          <div className="flex flex-col gap-1 items-end">
            <div className="h-2 bg-zinc-800 rounded w-24" />
            <div className="h-2 bg-zinc-800/60 rounded w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}