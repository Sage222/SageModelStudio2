import React, { useState } from 'react';
import { Search, ArrowUpRight, ChevronDown, ChevronUp } from 'lucide-react';
import { AUDIT_FINDINGS, AuditFinding } from '../data/auditAndDiffs';

interface AuditMatrixSectionProps {
  onSelectModuleForDiff: (moduleId: string) => void;
}

const CATEGORIES = [
  'All Findings',
  'First-Install & Setup',
  'VRAM & Workers',
  'Persistence & Security',
  'Tab Registry & Architecture',
] as const;

export const AuditMatrixSection: React.FC<AuditMatrixSectionProps> = ({
  onSelectModuleForDiff,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All Findings');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string>('FIND-01');

  const filteredFindings = AUDIT_FINDINGS.filter((item) => {
    const matchesCategory =
      selectedCategory === 'All Findings' || item.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.modulePath.toLowerCase().includes(q) ||
      item.problemSummary.toLowerCase().includes(q) ||
      item.recommendedFix.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  const getSeverityTextStyle = (severity: AuditFinding['severity']) => {
    if (severity === 'Critical') return 'text-red-400 font-semibold';
    if (severity === 'High') return 'text-amber-400 font-semibold';
    return 'text-indigo-400 font-medium';
  };

  return (
    <section id="audit-matrix" className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-indigo-400 mb-1">
            02. Repository Codebase Review & Root-Cause Matrix
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-50">
            Architectural & Setup Findings in Sage222/SageModelChainStudio
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Each finding below is grounded in the actual Python files of your repository (<code className="text-slate-200">persistence.py</code>, <code className="text-slate-200">workers.py</code>, <code className="text-slate-200">utils.py</code>, <code className="text-slate-200">main_window.py</code>, and <code className="text-slate-200">README.md</code>). Click any row to inspect its root cause and jump directly to the drop-in Python replacement.
          </p>
        </div>

        {/* Search input */}
        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by file, cache, or issue..."
            className="w-full bg-[#1E293B] border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Interactive Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#1E293B] border border-slate-800 rounded-lg">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === category
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-400 font-mono tabular-nums">
          <span>Showing {filteredFindings.length} of {AUDIT_FINDINGS.length} findings</span>
          <span aria-hidden="true"> · </span>
          <span>2 Critical</span>
          <span aria-hidden="true"> · </span>
          <span>2 High</span>
          <span aria-hidden="true"> · </span>
          <span>2 Medium</span>
        </div>
      </div>

      {/* High-density audit table */}
      <div className="bg-[#1E293B] border border-slate-800 rounded-xl overflow-hidden">
        {filteredFindings.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-slate-300">
              No repository findings match "{searchQuery}" in {selectedCategory}.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All Findings');
              }}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {filteredFindings.map((finding) => {
              const isExpanded = expandedId === finding.id;
              return (
                <div key={finding.id} className="transition-colors">
                  <div
                    onClick={() => setExpandedId(isExpanded ? '' : finding.id)}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-5 py-4 cursor-pointer hover:bg-slate-800/50"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
                        <span className="text-slate-300 font-semibold">{finding.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className={getSeverityTextStyle(finding.severity)}>
                          {finding.severity} Priority
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{finding.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-300">{finding.modulePath}</span>
                        <span aria-hidden="true">·</span>
                        <span>{finding.lineRange}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-100">
                        {finding.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectModuleForDiff(finding.relatedModuleId);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-indigo-300 hover:text-indigo-200 transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Inspect Python Fix</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-5 pb-5 pt-2 bg-slate-900/60 border-t border-slate-800/80 grid grid-cols-1 lg:grid-cols-3 gap-5">
                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-slate-300">
                          Current Behavior & Root Cause
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {finding.problemSummary}
                        </p>
                        <p className="text-xs text-slate-400 leading-relaxed pt-1">
                          {finding.rootCauseDetail}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-emerald-400">
                          Recommended Architectural Fix
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {finding.recommendedFix}
                        </p>
                      </div>

                      <div className="space-y-2 flex flex-col justify-between bg-slate-950/70 border border-slate-800 rounded-lg p-3.5">
                        <div>
                          <div className="text-xs font-semibold text-slate-300">
                            Measurable Engineering Outcome
                          </div>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                            {finding.measurableOutcome}
                          </p>
                        </div>
                        <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                          <span className="text-[11px] font-mono text-slate-400">
                            Target: {finding.modulePath.split('·')[0].trim()}
                          </span>
                          <button
                            type="button"
                            onClick={() => onSelectModuleForDiff(finding.relatedModuleId)}
                            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors whitespace-nowrap"
                          >
                            Open in Diff Workbench →
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
