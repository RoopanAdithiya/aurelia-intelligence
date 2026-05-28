// src/components/search/SearchFilters.jsx
import { useState } from 'react';

const DOC_TYPES = ['Invoice', 'Contract', 'Resume', 'Purchase Order', 'Report'];
const DATE_RANGES = [
  { label: 'All time', value: '' },
  { label: 'Last 7 days', value: '7d' },
  { label: 'Last 30 days', value: '30d' },
  { label: 'Last 3 months', value: '90d' },
];

export default function SearchFilters({ filters, onChange }) {
  const [expandedSections, setExpandedSections] = useState({
    docType: true,
    date: true,
    score: false,
  });

  const toggleSection = (key) =>
    setExpandedSections((s) => ({ ...s, [key]: !s[key] }));

  const toggleDocType = (type) => {
    const current = filters.document_types || [];
    const next = current.includes(type)
      ? current.filter((t) => t !== type)
      : [...current, type];
    onChange({ ...filters, document_types: next });
  };

  return (
    <aside className="h-full flex flex-col gap-0">
      <div className="px-4 py-3 border-b border-zinc-800">
        <p className="text-xs font-mono uppercase tracking-widest text-zinc-500">
          Filters
        </p>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        {/* Document Type */}
        <FilterSection
          label="Document Type"
          open={expandedSections.docType}
          onToggle={() => toggleSection('docType')}
        >
          <div className="space-y-1 pt-1">
            {/* All types */}
            <label className="flex items-center gap-2 px-2 py-1 rounded hover:bg-zinc-900 cursor-pointer group">
              <input
                type="checkbox"
                checked={!filters.document_types?.length}
                onChange={() => onChange({ ...filters, document_types: [] })}
                className="accent-violet-500"
              />
              <span className="text-sm text-zinc-300 group-hover:text-zinc-100">
                All types
              </span>
            </label>

            {DOC_TYPES.map((type) => (
              <label
                key={type}
                className="flex items-center gap-2 px-2 py-1 rounded hover:bg-zinc-900 cursor-pointer group"
              >
                <input
                  type="checkbox"
                  checked={(filters.document_types || []).includes(type)}
                  onChange={() => toggleDocType(type)}
                  className="accent-violet-500"
                />
                <span className="text-sm text-zinc-400 group-hover:text-zinc-200">
                  {type}
                </span>
              </label>
            ))}
          </div>
        </FilterSection>

        {/* Date Range */}
        <FilterSection
          label="Upload Date"
          open={expandedSections.date}
          onToggle={() => toggleSection('date')}
        >
          <div className="space-y-1 pt-1">
            {DATE_RANGES.map(({ label, value }) => (
              <label
                key={value}
                className="flex items-center gap-2 px-2 py-1 rounded hover:bg-zinc-900 cursor-pointer group"
              >
                <input
                  type="radio"
                  name="date_range"
                  value={value}
                  checked={(filters.date_range || '') === value}
                  onChange={() => onChange({ ...filters, date_range: value })}
                  className="accent-violet-500"
                />
                <span className="text-sm text-zinc-400 group-hover:text-zinc-200">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </FilterSection>

        {/* Score Threshold */}
        <FilterSection
          label="Min. Similarity"
          open={expandedSections.score}
          onToggle={() => toggleSection('score')}
        >
          <div className="pt-2 px-2">
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={Math.round((filters.min_score || 0) * 100)}
              onChange={(e) =>
                onChange({ ...filters, min_score: parseInt(e.target.value) / 100 })
              }
              className="w-full accent-violet-500"
            />
            <div className="flex justify-between mt-1">
              <span className="text-xs font-mono text-zinc-600">0.00</span>
              <span className="text-xs font-mono text-violet-400">
                {(filters.min_score || 0).toFixed(2)}
              </span>
              <span className="text-xs font-mono text-zinc-600">1.00</span>
            </div>
          </div>
        </FilterSection>
      </div>

      {/* Reset */}
      {(filters.document_types?.length || filters.date_range || filters.min_score) ? (
        <div className="p-3 border-t border-zinc-800">
          <button
            onClick={() => onChange({ document_types: [], date_range: '', min_score: 0 })}
            className="w-full text-xs text-zinc-500 hover:text-zinc-300 font-mono py-1 transition-colors"
          >
            ✕ clear filters
          </button>
        </div>
      ) : null}
    </aside>
  );
}

function FilterSection({ label, open, onToggle, children }) {
  return (
    <div className="border-b border-zinc-800/50">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-zinc-900/40 transition-colors"
      >
        <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
          {label}
        </span>
        <svg
          className={`w-3 h-3 text-zinc-600 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && <div className="px-2 pb-3">{children}</div>}
    </div>
  );
}
