import React, { useState } from 'react';
import { Check, Copy, Download, Columns, FileCheck } from 'lucide-react';
import { REFACTORED_MODULES, RefactoredModule } from '../data/auditAndDiffs';
import { downloadTextFile } from '../utils/download';

interface CodeDiffInspectorProps {
  selectedModuleId: string;
  onSelectModuleId: (id: string) => void;
}

type DiffViewMode = 'side_by_side' | 'refactored_only';

export const CodeDiffInspector: React.FC<CodeDiffInspectorProps> = ({
  selectedModuleId,
  onSelectModuleId,
}) => {
  const [viewMode, setViewMode] = useState<DiffViewMode>('side_by_side');
  const [copiedModuleId, setCopiedModuleId] = useState<string | null>(null);

  const activeModule: RefactoredModule =
    REFACTORED_MODULES.find((m) => m.id === selectedModuleId) || REFACTORED_MODULES[0];

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedModuleId(id);
    setTimeout(() => setCopiedModuleId(null), 1800);
  };

  const legacyLines = activeModule.legacyCode.split('\n');
  const refactoredLines = activeModule.refactoredCode.split('\n');

  return (
    <section id="code-diffs" className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-indigo-400 mb-1">
            03. Drop-In Python Refactoring Workbench
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-50">
            Side-by-Side Code Diffs & Downloadable Python Modules
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Inspect the legacy implementation alongside the refactored drop-in Python modules for <code className="text-slate-200">SageModelChainStudio</code>. Every refactored module is backward-compatible with your existing PyQt6 signals and <code className="text-slate-200">sage_data/</code> directory.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#1E293B] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('side_by_side')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'side_by_side'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span>Side-by-Side Comparison</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('refactored_only')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'refactored_only'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileCheck className="w-3.5 h-3.5" />
              <span>Refactored Module Only</span>
            </button>
          </div>
        </div>
      </div>

      {/* Module Selector Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#1E293B] border border-slate-800 rounded-lg">
          {REFACTORED_MODULES.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => onSelectModuleId(mod.id)}
              className={`px-3.5 py-2 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                mod.id === activeModule.id
                  ? 'bg-indigo-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {mod.filename}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleCopy(activeModule.refactoredCode, activeModule.id)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#1E293B] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            {copiedModuleId === activeModule.id ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Copied {activeModule.filename}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy {activeModule.filename}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              downloadTextFile(activeModule.filename, activeModule.refactoredCode)
            }
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download {activeModule.filename}</span>
          </button>
        </div>
      </div>

      {/* Module Summary & Improvements Header */}
      <div className="bg-[#1E293B] border border-slate-800 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 font-mono tabular-nums">
            <span>{activeModule.targetPath}</span>
            <span>
              {activeModule.category} · {legacyLines.length} legacy lines →{' '}
              {refactoredLines.length} refactored lines
            </span>
          </div>
          <p className="text-sm text-slate-200">{activeModule.summary}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
            {activeModule.keyImprovements.map((imp, idx) => (
              <div key={idx} className="text-xs text-slate-300 flex items-baseline gap-2">
                <span className="font-mono tabular-nums text-emerald-400 font-semibold shrink-0">
                  0{idx + 1}.
                </span>
                <span>{imp}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Code Comparison Panes */}
        {viewMode === 'side_by_side' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
            {/* Left: Legacy Code */}
            <div className="bg-slate-950/90 flex flex-col">
              <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-900/70 flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-400">
                  Current Repository Implementation
                </span>
                <span className="font-mono tabular-nums text-slate-400">
                  {legacyLines.length} lines
                </span>
              </div>
              <div className="p-4 overflow-auto max-h-[560px]">
                <pre className="text-xs font-mono leading-relaxed text-slate-300">
                  {legacyLines.map((line, i) => (
                    <div key={i} className="table-row hover:bg-slate-900/70">
                      <span className="table-cell pr-4 select-none text-right text-slate-600 tabular-nums w-8">
                        {i + 1}
                      </span>
                      <span className="table-cell whitespace-pre">{line}</span>
                    </div>
                  ))}
                </pre>
              </div>
            </div>

            {/* Right: Refactored Drop-In Code */}
            <div className="bg-slate-950 flex flex-col">
              <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-900/70 flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-400">
                  Refactored Drop-In Module ({activeModule.filename})
                </span>
                <span className="font-mono tabular-nums text-slate-400">
                  {refactoredLines.length} lines
                </span>
              </div>
              <div className="p-4 overflow-auto max-h-[560px]">
                <pre className="text-xs font-mono leading-relaxed text-slate-100">
                  {refactoredLines.map((line, i) => (
                    <div key={i} className="table-row hover:bg-slate-900/70">
                      <span className="table-cell pr-4 select-none text-right text-slate-600 tabular-nums w-8">
                        {i + 1}
                      </span>
                      <span className="table-cell whitespace-pre">{line}</span>
                    </div>
                  ))}
                </pre>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-slate-950 p-4 overflow-auto max-h-[600px]">
            <pre className="text-xs font-mono leading-relaxed text-slate-100">
              {refactoredLines.map((line, i) => (
                <div key={i} className="table-row hover:bg-slate-900/70">
                  <span className="table-cell pr-4 select-none text-right text-slate-600 tabular-nums w-9">
                    {i + 1}
                  </span>
                  <span className="table-cell whitespace-pre">{line}</span>
                </div>
              ))}
            </pre>
          </div>
        )}
      </div>
    </section>
  );
};
