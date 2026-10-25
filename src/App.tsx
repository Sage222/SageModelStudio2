/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Download, Check, Copy } from 'lucide-react';
import { SetupConfig } from './data/setupGenerator';
import { SetupBuilderSection } from './components/SetupBuilderSection';
import { AuditMatrixSection } from './components/AuditMatrixSection';
import { CodeDiffInspector } from './components/CodeDiffInspector';
import { VramSimulatorSection } from './components/VramSimulatorSection';
import {
  downloadTextFile,
  generateSelfExtractingBundle,
} from './utils/download';

export default function App() {
  const [setupConfig, setSetupConfig] = useState<SetupConfig>({
    os: 'windows',
    cudaTier: 'cu124',
    gpuVramGb: 12,
    selectedPacks: [
      'core_gguf',
      'security_keyring',
      'image_diffusers',
      'video_upscale',
      'speech_stt',
      'voice_tts',
    ],
    autoBridgeCudaDlls: true,
    applyBasicsrPatch: true,
    writeGpuConstraintsLock: true,
    createVenvAndLauncher: true,
  });

  const [selectedDiffModuleId, setSelectedDiffModuleId] = useState<string>('mod-setup');
  const [copiedQuickCmd, setCopiedQuickCmd] = useState(false);

  const handleSelectModuleFromAudit = (moduleId: string) => {
    setSelectedDiffModuleId(moduleId);
    const el = document.getElementById('code-diffs');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDownloadFullBundle = () => {
    const bundleContent = generateSelfExtractingBundle(setupConfig);
    downloadTextFile('apply_sage_improvements.py', bundleContent);
  };

  const quickInstallCommand =
    'python apply_sage_improvements.py && python setup_sage_studio.py';

  const handleCopyQuickCommand = () => {
    navigator.clipboard.writeText(quickInstallCommand);
    setCopiedQuickCmd(true);
    setTimeout(() => setCopiedQuickCmd(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-[#F8FAFC] flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-4 bg-[#0F172A]/95 backdrop-blur border-b border-slate-800">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          className="text-lg font-bold tracking-tight text-slate-50 font-display whitespace-nowrap shrink-0"
        >
          Sage Studio Audit
        </a>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
          <a
            href="#setup-builder"
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            Setup Builder
          </a>
          <a
            href="#audit-matrix"
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            Audit Matrix
          </a>
          <a
            href="#code-diffs"
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            Code Diffs
          </a>
          <a
            href="#vram-simulator"
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            VRAM Simulator
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleDownloadFullBundle}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Full Bundle</span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main
        id="top"
        className="flex-1 w-full max-w-[1380px] mx-auto px-6 py-8 space-y-14"
      >
        {/* Executive Context & One-Command First-Install Banner */}
        <section className="bg-[#1E293B] border border-slate-800 rounded-xl p-6 lg:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                Repository Review · github.com/Sage222/SageModelChainStudio · PyQt6 + CUDA 12
              </div>
              <h1
                className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-50 font-display"
                style={{ textWrap: 'balance' }}
              >
                Architectural Review & Turnkey First-Install Refactoring Suite
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                Designed specifically for your PyQt6 desktop architecture, this workbench packages a zero-friction first-install CUDA bootstrapper (<code className="text-slate-100">setup_sage_studio.py</code>), a cross-modal GPU memory coordinator (<code className="text-slate-100">vram_manager.py</code>), OS Keyring secret storage (<code className="text-slate-100">persistence.py</code>), and a declarative tab registry (<code className="text-slate-100">tab_registry.py</code>) that eliminates manual <code className="text-slate-100">patch_*.py</code> scripts.
              </p>
            </div>

            <div className="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">
                  Quick-Start: Apply All Fixes in 1 Command
                </span>
                <span className="font-mono text-emerald-400">Creates .bak backups</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Download <code className="text-slate-200">apply_sage_improvements.py</code> into your cloned <code className="text-slate-200">SageModelChainStudio</code> folder and run:
              </p>
              <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2.5">
                <code className="text-xs font-mono text-indigo-300 truncate">
                  {quickInstallCommand}
                </code>
                <button
                  type="button"
                  onClick={handleCopyQuickCommand}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedQuickCmd ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] font-mono text-slate-400">
                  Includes 6 files · Compatible with Python 3.11
                </span>
                <button
                  type="button"
                  onClick={handleDownloadFullBundle}
                  className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors whitespace-nowrap"
                >
                  Download apply_sage_improvements.py →
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: First-Install Setup Configurator */}
        <SetupBuilderSection
          config={setupConfig}
          onChangeConfig={setSetupConfig}
        />

        {/* Section 2: Interactive Repository Audit Matrix */}
        <AuditMatrixSection
          onSelectModuleForDiff={handleSelectModuleFromAudit}
        />

        {/* Section 3: Side-by-Side Refactoring Diff Inspector */}
        <CodeDiffInspector
          selectedModuleId={selectedDiffModuleId}
          onSelectModuleId={setSelectedDiffModuleId}
        />

        {/* Section 4: Cross-Modal VRAM Budget Simulator */}
        <VramSimulatorSection />
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-800 bg-[#0F172A] px-6 py-6 mt-12">
        <div className="max-w-[1380px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            Prepared for <span className="text-slate-200 font-medium">Sage222/SageModelChainStudio</span> · PyQt6 Local &amp; Cloud Model Chaining Workstation
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleDownloadFullBundle}
              className="text-slate-300 hover:text-white transition-colors whitespace-nowrap"
            >
              Download All-in-One Unpacker (apply_sage_improvements.py)
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
