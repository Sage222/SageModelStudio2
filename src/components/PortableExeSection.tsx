import React, { useState } from 'react';
import {
  Download,
  Copy,
  Check,
  FileText,
  Terminal,
  Wrench,
} from 'lucide-react';
import {
  PortableExeConfig,
  generateAddLogTabPy,
  generateFixMusicStemPy,
  generatePortableReadmeMd,
  generateFixSpeechTextPy,
  generatePortableLauncherPy,
  generateRebuildPortableExePy,
  generateBuildPortableExeBat,
  generateGithubActionExeWorkflow,
  generateFixFlashingTerminalsHotfixPy,
  generateFixKokoroTtsHotfixPy,
  generateRootLaunchSageBat,
} from '../data/portableExeGenerator';
import { downloadTextFile } from '../utils/download';

interface PortableExeSectionProps {
  exeConfig: PortableExeConfig;
  onChangeExeConfig: React.Dispatch<React.SetStateAction<PortableExeConfig>>;
}

type ExeArtifactTab =
  | 'log_tab_py'
  | 'music_py'
  | 'readme_md'
  | 'speech_py'
  | 'kokoro_py'
  | 'launch_bat'
  | 'rebuild_exe_py'
  | 'launcher_py'
  | 'hotfix_py'
  | 'build_bat'
  | 'github_workflow'
  | 'gui_preview';

export const PortableExeSection: React.FC<PortableExeSectionProps> = ({
  exeConfig,
  onChangeExeConfig,
}) => {
  const [activeTab, setActiveTab] = useState<ExeArtifactTab>('log_tab_py');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [simProgress, setSimProgress] = useState<number>(100);
  const [simRunning, setSimRunning] = useState<boolean>(false);

  const logTabPy = generateAddLogTabPy(exeConfig);
  const musicPy = generateFixMusicStemPy(exeConfig);
  const readmeMd = generatePortableReadmeMd(exeConfig);
  const speechPy = generateFixSpeechTextPy(exeConfig);
  const rebuildExePy = generateRebuildPortableExePy(exeConfig);
  const kokoroPy = generateFixKokoroTtsHotfixPy(exeConfig);
  const hotfixPy = generateFixFlashingTerminalsHotfixPy(exeConfig);
  const launchBat = generateRootLaunchSageBat(exeConfig);
  const launcherPy = generatePortableLauncherPy(exeConfig);
  const buildBat = generateBuildPortableExeBat(exeConfig);
  const githubWorkflow = generateGithubActionExeWorkflow(exeConfig);

  const currentCode =
    activeTab === 'log_tab_py'
      ? logTabPy
      : activeTab === 'music_py'
      ? musicPy
      : activeTab === 'readme_md'
      ? readmeMd
      : activeTab === 'speech_py'
      ? speechPy
      : activeTab === 'rebuild_exe_py'
      ? rebuildExePy
      : activeTab === 'kokoro_py'
      ? kokoroPy
      : activeTab === 'hotfix_py'
      ? hotfixPy
      : activeTab === 'launch_bat'
      ? launchBat
      : activeTab === 'launcher_py'
      ? launcherPy
      : activeTab === 'build_bat'
      ? buildBat
      : githubWorkflow;

  const currentFilename =
    activeTab === 'log_tab_py'
      ? 'add_log_tab.py'
      : activeTab === 'music_py'
      ? 'fix_music_stem.py'
      : activeTab === 'readme_md'
      ? 'README.md'
      : activeTab === 'speech_py'
      ? 'fix_speech_text.py'
      : activeTab === 'rebuild_exe_py'
      ? 'rebuild_portable_exe.py'
      : activeTab === 'kokoro_py'
      ? 'fix_kokoro_tts.py'
      : activeTab === 'hotfix_py'
      ? 'fix_flashing_terminals.py'
      : activeTab === 'launch_bat'
      ? 'Launch_Sage_Studio.bat'
      : activeTab === 'launcher_py'
      ? 'portable_launcher.py'
      : activeTab === 'build_bat'
      ? 'build_portable_exe.bat'
      : 'build-portable-exe.yml';

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const triggerSimulatedExeRun = () => {
    setActiveTab('gui_preview');
    setSimRunning(true);
    setSimProgress(12);
    const steps = [18, 32, 52, 68, 84, 94, 100];
    let i = 0;
    const interval = setInterval(() => {
      if (i >= steps.length) {
        setSimRunning(false);
        clearInterval(interval);
      } else {
        setSimProgress(steps[i]);
        i += 1;
      }
    }, 320);
  };

  return (
    <section id="portable-exe" className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-indigo-400 mb-1">
            01. Installed Portable Maintenance &amp; Hotfix Suite (<code className="text-emerald-300">{exeConfig.portableFolderName}\</code>)
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-50">
            <code className="text-emerald-300">📋 Log</code> Tab + Settings <code className="text-rose-300">🗑️ Delete All User Data</code> Installer
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Upgrades <code className="text-slate-200">{exeConfig.portableFolderName}</code> with the live <code className="text-slate-200">📋 Log</code> tab AND adds a <strong className="text-slate-100">Delete All User Data</strong> button inside <code className="text-slate-200">⚙️ Settings</code> that resets all chats, outputs, logs, and settings back to a fresh install while preserving all downloaded AI models and dependencies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadTextFile('add_log_tab.py', logTabPy)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Download add_log_tab.py (Log Tab + Reset Data)</span>
          </button>

          <button
            type="button"
            onClick={() => downloadTextFile('fix_music_stem.py', musicPy)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Download fix_music_stem.py</span>
          </button>

          <button
            type="button"
            onClick={() => downloadTextFile('README.md', readmeMd)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-400" />
            <span>Download README.md</span>
          </button>
        </div>
      </div>

      {/* Callout explaining how to add the Log tab and Settings Reset button on the installed portable folder */}
      <div className="bg-[#1E293B] border border-slate-700 rounded-xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-2">
          <div className="text-xs font-mono text-emerald-400 font-semibold">
            What &quot;Delete All User Data&quot; in ⚙️ Settings Cleans vs. Keeps
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Running <code className="text-emerald-300">python add_log_tab.py</code> adds <code className="text-slate-100">DataResetWidget</code> to the bottom of the <code className="text-slate-100">⚙️ Settings</code> tab. Clicking <strong className="text-rose-300">🗑️ Delete All User Data</strong> wipes all chat history (<code className="text-slate-100">chats.json</code>), favorites, templates, saved API keys, voice settings, runtime logs, temp files, and all generated media (<code className="text-slate-100">images</code>, <code className="text-slate-100">audio_tts</code>, <code className="text-slate-100">video_upscaled</code>, <code className="text-slate-100">music_stems</code>, <code className="text-slate-100">speech_recordings</code>, <code className="text-slate-100">rea_reports</code>)—while <strong className="text-emerald-300">never touching</strong> your downloaded models (<code className="text-slate-100">models_gguf</code>, <code className="text-slate-100">models_image</code>, <code className="text-slate-100">hf_hub</code>, <code className="text-slate-100">torch</code>, <code className="text-slate-100">realesrgan_weights</code>, <code className="text-slate-100">whisper_models</code>) or Python/FFmpeg dependencies.
          </p>
        </div>

        <div className="lg:col-span-4 bg-slate-950 border border-slate-800 rounded-lg p-3.5 space-y-2">
          <div className="text-[11px] font-mono text-slate-400">
            1. Update with Settings Reset + Log Tab:
          </div>
          <div className="text-xs font-mono text-emerald-400 bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5">
            python add_log_tab.py
          </div>
          <div className="text-[11px] font-mono text-slate-400 pt-1">
            2. Restart studio &amp; open ⚙️ Settings:
          </div>
          <div className="text-xs font-mono text-indigo-300 bg-slate-900 border border-slate-800 rounded px-2.5 py-1.5">
            Launch_Sage_Studio.bat
          </div>
        </div>
      </div>

      {/* Main 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Portable .EXE Configuration */}
        <div className="lg:col-span-5 bg-[#1E293B] border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-5">
          <div className="space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-100 mb-3">
                Executable &amp; Portable Folder Settings
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    Output Executable Name
                  </label>
                  <input
                    type="text"
                    value={exeConfig.exeName}
                    onChange={(e) =>
                      onChangeExeConfig((p) => ({ ...p, exeName: e.target.value }))
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">
                    Portable Directory Name
                  </label>
                  <input
                    type="text"
                    value={exeConfig.portableFolderName}
                    onChange={(e) =>
                      onChangeExeConfig((p) => ({
                        ...p,
                        portableFolderName: e.target.value,
                      }))
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  Embedded Python Build
                </label>
                <select
                  value={exeConfig.pythonVersion}
                  onChange={(e) =>
                    onChangeExeConfig((p) => ({
                      ...p,
                      pythonVersion: e.target.value as PortableExeConfig['pythonVersion'],
                    }))
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-slate-100"
                >
                  <option value="3.11.9">Standalone Python 3.11.9 (x64)</option>
                  <option value="3.11.10">Standalone Python 3.11.10 (x64)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">
                  CUDA Wheel Selection
                </label>
                <select
                  value={exeConfig.cudaTier}
                  onChange={(e) =>
                    onChangeExeConfig((p) => ({
                      ...p,
                      cudaTier: e.target.value as PortableExeConfig['cudaTier'],
                    }))
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-slate-100"
                >
                  <option value="auto_detect">Auto-Detect via nvidia-smi</option>
                  <option value="cu124">Force CUDA 12.4 (cu124)</option>
                  <option value="cu121">Force CUDA 12.1 (cu121)</option>
                </select>
              </div>
            </div>

            {/* Resulting Portable Directory Blueprint */}
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3.5 space-y-1.5">
              <div className="text-xs font-semibold text-slate-300">
                Unified <code className="text-emerald-400">{exeConfig.portableFolderName}\user\</code> Directory Layout
              </div>
              <pre className="text-[11px] font-mono text-slate-300 leading-relaxed overflow-x-auto">
{`${exeConfig.portableFolderName}\\
├── python\\                            <-- Standalone Python + CUDA + preshed==3.0.13
├── bin\\ffmpeg.exe                     <-- Portable FFmpeg & FFprobe
├── app\\main.py                        <-- Patched SageModelChainStudio
└── user\\                              <-- ALL USER DATA, INPUTS, OUTPUTS & CACHES
    ├── inputs\\                        <-- Default folder for all Open File dialogs
    │   ├── models_gguf\\               <-- Local GGUF models
    │   ├── models_image\\              <-- Checkpoints / Diffusers folders
    │   ├── video\\ & audio\\            <-- Source videos & audio files
    ├── outputs\\                       <-- All generated outputs
    │   ├── images\\                    <-- Generated Diffusers images
    │   ├── audio_tts\\                 <-- Kokoro TTS .wav files
    │   ├── video_upscaled\\            <-- Real-ESRGAN enhanced videos
    │   ├── music_stems\\               <-- Demucs separated stems
    │   └── speech_recordings\\         <-- Mic recordings & transcripts
    ├── settings\\                      <-- chats.json, favorites.json, api_keys.json
    └── cache\\                         <-- hf_hub, torch, realesrgan, whisper, temp`}
              </pre>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>User data isolation:</span>
            <span className="font-mono text-emerald-400">
              100% inside .\{exeConfig.portableFolderName}\user\
            </span>
          </div>
        </div>

        {/* Right: Code & GUI Tabs */}
        <div className="lg:col-span-7 bg-[#1E293B] border border-slate-800 rounded-xl flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-900/60">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-950/80 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('log_tab_py')}
                className={`px-2.5 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'log_tab_py'
                    ? 'bg-emerald-600 text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                add_log_tab.py (Add 📋 Log Tab)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('music_py')}
                className={`px-2.5 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'music_py'
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                fix_music_stem.py
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('readme_md')}
                className={`px-2.5 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'readme_md'
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                README.md
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('speech_py')}
                className={`px-2.5 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'speech_py'
                    ? 'bg-indigo-600 text-white font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                fix_speech_text.py
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('kokoro_py')}
                className={`px-2.5 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'kokoro_py'
                    ? 'bg-indigo-600 text-white font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                fix_kokoro_tts.py
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('launch_bat')}
                className={`px-2.5 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'launch_bat'
                    ? 'bg-indigo-600 text-white font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Launch_Sage_Studio.bat
              </button>
            </div>

            {activeTab !== 'gui_preview' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(currentCode, activeTab)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedId === activeTab ? (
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
                <button
                  type="button"
                  onClick={() => downloadTextFile(currentFilename, currentCode)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            )}
          </div>

          {activeTab === 'gui_preview' ? (
            <div className="p-6 flex-1 bg-slate-950/70 flex flex-col justify-between space-y-5">
              <div className="border border-slate-700 rounded-xl bg-[#0F172A] shadow-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300">
                  <span className="font-medium">
                    {exeConfig.exeName} — Silent Portable Launcher
                  </span>
                  <span className="font-mono text-emerald-400">
                    CREATE_NO_WINDOW Active
                  </span>
                </div>

                <div className="p-5 space-y-4">
                  <div>
                    <div className="text-base font-bold text-slate-50">
                      Sage Model Chain Studio — Portable Edition
                    </div>
                    <div className="text-xs font-mono text-slate-400 mt-0.5">
                      Target Portable Folder: .\{exeConfig.portableFolderName}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-indigo-300">
                        {simProgress < 100
                          ? 'Installing silent subprocess guard & portable runtime...'
                          : 'Portable setup complete — 0 console popups'}
                      </span>
                      <span className="text-slate-300">{simProgress}%</span>
                    </div>
                    <div className="h-3 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className="h-full bg-indigo-500 transition-all duration-300"
                        style={{ width: `${simProgress}%` }}
                      />
                    </div>
                  </div>

                  <div className="bg-[#090D16] border border-slate-800 rounded-lg p-3.5 font-mono text-xs text-slate-300 space-y-1 max-h-52 overflow-y-auto">
                    <div>
                      [1/6] Extracted Standalone Python {exeConfig.pythonVersion} -&gt; .\
                      {exeConfig.portableFolderName}\python\
                    </div>
                    <div className="text-emerald-400">
                      [2/6] Installed sitecustomize.py CREATE_NO_WINDOW (0x08000000) subprocess guard
                    </div>
                    <div>
                      [3/6] Patched sage_studio/utils.py &amp; auto_config.py nvidia-smi calls
                    </div>
                    <div>
                      [4/6] Installed CUDA PyTorch &amp; llama-cpp-python + bridged cuBLAS DLLs
                    </div>
                    <div className="text-emerald-400">
                      [5/6] Created root launcher: .\Launch_Sage_Studio.bat
                    </div>
                    <div className="text-sky-300">
                      [6/6] Launched main.py silently via pythonw.exe (logs -&gt; data\studio_runtime.log)
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-400 font-mono">
                      Root Launcher: Launch_Sage_Studio.bat
                    </span>
                    <button
                      type="button"
                      onClick={triggerSimulatedExeRun}
                      className="px-3.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors"
                    >
                      {simRunning ? 'Simulating...' : 'Replay Simulation'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-auto max-h-[540px] bg-slate-950 p-4">
              <pre className="text-xs font-mono leading-relaxed text-slate-200 overflow-x-auto">
                {currentCode.split('\n').map((line, idx) => (
                  <div key={idx} className="table-row hover:bg-slate-900/80">
                    <span className="table-cell pr-4 select-none text-right text-slate-600 tabular-nums w-9">
                      {idx + 1}
                    </span>
                    <span className="table-cell whitespace-pre">{line}</span>
                  </div>
                ))}
              </pre>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
