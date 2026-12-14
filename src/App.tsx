/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Download, Check, Copy, Wrench, FileText, Terminal } from 'lucide-react';
import { SetupConfig } from './data/setupGenerator';
import {
  PortableExeConfig,
  generateAddLogTabPy,
  generateFixMusicStemPy,
  generatePortableReadmeMd,
  generateFixSpeechTextPy,
  generateFixKokoroTtsHotfixPy,
  generateRootLaunchSageBat,
} from './data/portableExeGenerator';
import { PortableExeSection } from './components/PortableExeSection';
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
      'music_demucs',
    ],
    autoBridgeCudaDlls: true,
    applyBasicsrPatch: true,
    writeGpuConstraintsLock: true,
    createVenvAndLauncher: true,
  });

  const [exeConfig, setExeConfig] = useState<PortableExeConfig>({
    exeName: 'SageStudioPortable.exe',
    portableFolderName: 'SageStudio_Portable',
    pythonVersion: '3.11.9',
    cudaTier: 'auto_detect',
    bundlePortableFfmpeg: true,
    bundlePortableNodeForRea: false,
    embedRepoSnapshot: 'github_zip',
    portableDataDir: true,
    includeFeaturePacks: [
      'core_gguf',
      'security_keyring',
      'image_diffusers',
      'video_upscale',
      'speech_stt',
      'voice_tts',
      'music_demucs',
    ],
  });

  const [selectedDiffModuleId, setSelectedDiffModuleId] = useState<string>('mod-subprocess-guard');
  const [copiedLogPy, setCopiedLogPy] = useState(false);
  const [copiedMusicPy, setCopiedMusicPy] = useState(false);

  const handleSelectModuleFromAudit = (moduleId: string) => {
    setSelectedDiffModuleId(moduleId);
    const el = document.getElementById('code-diffs');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDownloadFullBundle = () => {
    const bundleContent = generateSelfExtractingBundle(setupConfig, exeConfig);
    downloadTextFile('apply_sage_improvements.py', bundleContent);
  };

  const handleDownloadLogTabPy = () => {
    const script = generateAddLogTabPy(exeConfig);
    downloadTextFile('add_log_tab.py', script);
  };

  const handleCopyLogTabPy = () => {
    const script = generateAddLogTabPy(exeConfig);
    navigator.clipboard.writeText(script);
    setCopiedLogPy(true);
    setTimeout(() => setCopiedLogPy(false), 2000);
  };

  const handleDownloadMusicFixPy = () => {
    const script = generateFixMusicStemPy(exeConfig);
    downloadTextFile('fix_music_stem.py', script);
  };

  const handleCopyMusicFixPy = () => {
    const script = generateFixMusicStemPy(exeConfig);
    navigator.clipboard.writeText(script);
    setCopiedMusicPy(true);
    setTimeout(() => setCopiedMusicPy(false), 2000);
  };

  const handleDownloadReadmeMd = () => {
    const readme = generatePortableReadmeMd(exeConfig);
    downloadTextFile('README.md', readme);
  };

  const handleDownloadSpeechFixPy = () => {
    const script = generateFixSpeechTextPy(exeConfig);
    downloadTextFile('fix_speech_text.py', script);
  };

  const handleDownloadKokoroFix = () => {
    const fix = generateFixKokoroTtsHotfixPy(exeConfig);
    downloadTextFile('fix_kokoro_tts.py', fix);
  };

  const handleDownloadLaunchBat = () => {
    const bat = generateRootLaunchSageBat(exeConfig);
    downloadTextFile('Launch_Sage_Studio.bat', bat);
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

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
          <a
            href="#portable-exe"
            className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            Portable Maintenance
          </a>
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
            onClick={handleDownloadLogTabPy}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Download add_log_tab.py</span>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main
        id="top"
        className="flex-1 w-full max-w-[1380px] mx-auto px-6 py-8 space-y-14"
      >
        {/* Executive Context & Live Debug Log Tab Installer Banner */}
        <section className="bg-[#1E293B] border border-slate-800 rounded-xl p-6 lg:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                Portable Installation Refinement · &quot;📋 Log&quot; Tab + ⚙️ Settings &quot;Delete All User Data&quot;
              </div>
              <h1
                className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-slate-50 font-display"
                style={{ textWrap: 'balance' }}
              >
                <code className="text-emerald-300">📋 Log</code> Tab + Settings <code className="text-rose-300">🗑️ Delete All User Data</code> (<code className="text-indigo-300">add_log_tab.py</code>)
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                Upgrades your installed <code className="text-emerald-300">{exeConfig.portableFolderName}\</code> app with a <strong className="text-white">🗑️ Delete All User Data</strong> button at the bottom of the <code className="text-slate-100">⚙️ Settings</code> tab (wiping logs, generated images, TTS audio, upscaled videos, music stems, recordings, temp files, chats, favorites, templates, and saved API keys back to a fresh install while <strong className="text-emerald-300">preserving all downloaded AI models &amp; dependencies</strong>) alongside the live <strong className="text-white"><code className="text-emerald-300">📋 Log</code></strong> tab.
              </p>
            </div>

            <div className="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">
                  1-Click Log Tab + Settings Reset Installer
                </span>
                <span className="font-mono text-emerald-400">In-Place Portable Update</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadLogTabPy}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>add_log_tab.py</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyLogTabPy}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 transition-colors whitespace-nowrap"
                >
                  {copiedLogPy ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied add_log_tab.py!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy add_log_tab.py</span>
                    </>
                  )}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadMusicFixPy}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>fix_music_stem.py</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyMusicFixPy}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
                >
                  {copiedMusicPy ? 'Copied Music Fix!' : 'Copy Music Fix .py'}
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80 text-xs">
                <button
                  type="button"
                  onClick={handleDownloadReadmeMd}
                  className="font-medium text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  README.md
                </button>
                <span className="text-slate-600">·</span>
                <button
                  type="button"
                  onClick={handleDownloadSpeechFixPy}
                  className="font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  fix_speech_text.py
                </button>
                <span className="text-slate-600">·</span>
                <button
                  type="button"
                  onClick={handleDownloadKokoroFix}
                  className="font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  fix_kokoro_tts.py
                </button>
                <span className="text-slate-600">·</span>
                <button
                  type="button"
                  onClick={handleDownloadLaunchBat}
                  className="font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Launch_Sage_Studio.bat
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Single-File Portable .EXE Installer & Launcher Builder */}
        <PortableExeSection
          exeConfig={exeConfig}
          onChangeExeConfig={setExeConfig}
        />

        {/* Section 2: First-Install Python Bootstrapper Configurator */}
        <SetupBuilderSection
          config={setupConfig}
          onChangeConfig={setSetupConfig}
        />

        {/* Section 3: Interactive Repository Audit Matrix */}
        <AuditMatrixSection
          onSelectModuleForDiff={handleSelectModuleFromAudit}
        />

        {/* Section 4: Side-by-Side Refactoring Diff Inspector */}
        <CodeDiffInspector
          selectedModuleId={selectedDiffModuleId}
          onSelectModuleId={setSelectedDiffModuleId}
        />

        {/* Section 5: Cross-Modal VRAM Budget Simulator */}
        <VramSimulatorSection />
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-800 bg-[#0F172A] px-6 py-6 mt-12">
        <div className="max-w-[1380px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            Prepared for <span className="text-slate-200 font-medium">Sage222/SageModelChainStudio</span> · Silent Portable .EXE &amp; PyQt6 Refactoring Suite
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleDownloadSpeechFixPy}
              className="text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap"
            >
              Download SpeechText Fix (fix_speech_text.py)
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleDownloadKokoroFix}
              className="text-indigo-400 hover:text-indigo-300 transition-colors whitespace-nowrap"
            >
              Download user\ + Kokoro Upgrader (fix_kokoro_tts.py)
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleDownloadFullBundle}
              className="text-slate-300 hover:text-white transition-colors whitespace-nowrap"
            >
              Download Full Bundle (apply_sage_improvements.py)
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
