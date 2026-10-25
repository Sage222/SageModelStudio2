import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Terminal,
  Play,
  RotateCcw,
  FileCode,
  HardDrive,
  Cpu,
} from 'lucide-react';
import {
  CudaTier,
  OsPlatform,
  SetupConfig,
  FEATURE_PACKS,
  generateSetupPythonScript,
  generatePyprojectToml,
  generateLauncherScript,
} from '../data/setupGenerator';
import { downloadTextFile } from '../utils/download';

interface SetupBuilderSectionProps {
  config: SetupConfig;
  onChangeConfig: React.Dispatch<React.SetStateAction<SetupConfig>>;
}

type PreviewArtifactTab = 'setup_py' | 'pyproject' | 'launcher' | 'dry_run';

export const SetupBuilderSection: React.FC<SetupBuilderSectionProps> = ({
  config,
  onChangeConfig,
}) => {
  const [activePreview, setActivePreview] = useState<PreviewArtifactTab>('setup_py');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [dryRunStep, setDryRunStep] = useState<number>(6);
  const [isSimulatingInstall, setIsSimulatingInstall] = useState(false);

  const togglePack = (packId: string) => {
    onChangeConfig((prev) => {
      const exists = prev.selectedPacks.includes(packId);
      return {
        ...prev,
        selectedPacks: exists
          ? prev.selectedPacks.filter((id) => id !== packId)
          : [...prev.selectedPacks, packId],
      };
    });
  };

  const selectPresetProfile = (preset: 'rtx_12gb_full' | 'minimal_gguf' | 'cpu_portable') => {
    if (preset === 'rtx_12gb_full') {
      onChangeConfig({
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
    } else if (preset === 'minimal_gguf') {
      onChangeConfig({
        os: 'windows',
        cudaTier: 'cu124',
        gpuVramGb: 12,
        selectedPacks: ['core_gguf', 'security_keyring'],
        autoBridgeCudaDlls: true,
        applyBasicsrPatch: false,
        writeGpuConstraintsLock: true,
        createVenvAndLauncher: true,
      });
    } else {
      onChangeConfig({
        os: 'windows',
        cudaTier: 'cpu',
        gpuVramGb: 0,
        selectedPacks: ['core_gguf', 'security_keyring'],
        autoBridgeCudaDlls: false,
        applyBasicsrPatch: false,
        writeGpuConstraintsLock: false,
        createVenvAndLauncher: true,
      });
    }
  };

  const setupScript = generateSetupPythonScript(config);
  const pyprojectToml = generatePyprojectToml(config);
  const launcherScript = generateLauncherScript(config);
  const launcherFilename = config.os === 'windows' ? 'launch_sage.bat' : 'launch_sage.sh';

  const currentCode =
    activePreview === 'setup_py'
      ? setupScript
      : activePreview === 'pyproject'
      ? pyprojectToml
      : launcherScript;

  const currentFilename =
    activePreview === 'setup_py'
      ? 'setup_sage_studio.py'
      : activePreview === 'pyproject'
      ? 'pyproject.toml'
      : launcherFilename;

  const totalEstimatedDiskGb = FEATURE_PACKS.filter((p) =>
    config.selectedPacks.includes(p.id)
  ).reduce((sum, p) => sum + p.estimatedDiskGb, 0.35);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const runDryRunAnimation = () => {
    setActivePreview('dry_run');
    setIsSimulatingInstall(true);
    setDryRunStep(1);
    let step = 1;
    const timer = setInterval(() => {
      step += 1;
      if (step >= 6) {
        setDryRunStep(6);
        setIsSimulatingInstall(false);
        clearInterval(timer);
      } else {
        setDryRunStep(step);
      }
    }, 350);
  };

  const dryRunLogs = [
    {
      step: 1,
      stage: 'CHECK',
      title: 'Verify Python 3.11 (64-bit) & NVIDIA Driver',
      detail:
        config.cudaTier === 'cpu'
          ? 'Python 3.11.9 (64-bit) verified · CPU-only wheel profile selected'
          : `Python 3.11.9 (64-bit) verified · nvidia-smi reports CUDA 12.6 capability -> using ${config.cudaTier} wheel index`,
    },
    {
      step: 2,
      stage: 'PIP-CORE',
      title: 'Install Core Studio & OS Keyring Packages',
      detail: `pip install PyQt6>=6.6.0 requests>=2.31.0 psutil>=5.9.0 ${
        config.selectedPacks.includes('security_keyring') ? 'keyring>=25.2.0' : ''
      }`,
    },
    {
      step: 3,
      stage: 'GPU-WHEELS',
      title: 'Install CUDA-Matched PyTorch & llama-cpp-python Wheels',
      detail:
        config.cudaTier === 'cpu'
          ? 'Installing standard PyPI wheels for torch & llama-cpp-python'
          : `Installing torch from download.pytorch.org/whl/${config.cudaTier} and llama-cpp-python from abetlen.github.io/llama-cpp-python/whl/${config.cudaTier}`,
    },
    {
      step: 4,
      stage: 'DLL-BRIDGE',
      title: 'Automated Windows CUDA 12 DLL Bridging (Replaces Manual Copy)',
      detail:
        config.os === 'windows' && config.autoBridgeCudaDlls && config.cudaTier !== 'cpu'
          ? 'Auto-copied cudart64_12.dll, cublas64_12.dll, cublasLt64_12.dll -> .venv/Lib/site-packages/llama_cpp/lib/'
          : 'Skipped (Linux RPATH or CPU-only mode)',
    },
    {
      step: 5,
      stage: 'COMPAT-PATCH',
      title: 'In-Place basicsr / torchvision Shim & GPU Constraint Lock',
      detail: `${
        config.applyBasicsrPatch
          ? 'Updated basicsr/data/degradations.py functional_tensor import · '
          : ''
      }${
        config.writeGpuConstraintsLock
          ? 'Wrote constraints-gpu.txt so future pip installs never downgrade CUDA builds to CPU'
          : 'Constraint lock disabled'
      }`,
    },
    {
      step: 6,
      stage: 'VERIFY',
      title: 'Post-Install GPU Offload & Binary Verification',
      detail:
        config.cudaTier === 'cpu'
          ? 'Verified main.py imports cleanly in CPU fallback mode'
          : `torch.cuda.is_available() == True · llama_supports_gpu_offload() == True · target_free_mib = ${
              config.gpuVramGb <= 8 ? 1024 : config.gpuVramGb <= 12 ? 1536 : 2048
            } MiB`,
    },
  ];

  return (
    <section id="setup-builder" className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-indigo-400 mb-1">
            01. First-Install Experience & Automated CUDA Bootstrapper
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-50">
            Turnkey Setup Configurator for Fresh PCs
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Eliminates the 10 manual installation steps in <code className="text-slate-200">README.md</code> (manual wheel index URLs, hunting for <code className="text-slate-200">cublas64_12.dll</code> in File Explorer, and running <code className="text-slate-200">fix_basicsr_torchvision.py</code>). Configure your target hardware below to generate a drop-in <code className="text-slate-200">setup_sage_studio.py</code> bootstrapper.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => selectPresetProfile('rtx_12gb_full')}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            Preset: RTX 4070 Ti (12 GB)
          </button>
          <button
            type="button"
            onClick={() => selectPresetProfile('minimal_gguf')}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            Preset: Chat + GGUF Only
          </button>
          <button
            type="button"
            onClick={() => selectPresetProfile('cpu_portable')}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            Preset: CPU Only
          </button>
        </div>
      </div>

      {/* Main 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left column: Hardware & Feature Packs selector */}
        <div className="lg:col-span-5 bg-[#1E293B] border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-6">
          <div className="space-y-5">
            {/* Hardware Profile Controls */}
            <div>
              <h3 className="text-sm font-semibold text-slate-100 mb-3">
                Target System & GPU Stack
              </h3>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">Operating System</label>
                  <select
                    value={config.os}
                    onChange={(e) =>
                      onChangeConfig((p) => ({ ...p, os: e.target.value as OsPlatform }))
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="windows">Windows 10/11 (x64)</option>
                    <option value="linux">Linux (Ubuntu/Debian)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">CUDA Wheel Index</label>
                  <select
                    value={config.cudaTier}
                    onChange={(e) =>
                      onChangeConfig((p) => ({ ...p, cudaTier: e.target.value as CudaTier }))
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="cu124">cu124 (CUDA 12.4+)</option>
                    <option value="cu121">cu121 (CUDA 12.1)</option>
                    <option value="cu118">cu118 (CUDA 11.8)</option>
                    <option value="cpu">cpu (No NVIDIA GPU)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1.5">GPU VRAM Pool</label>
                  <select
                    value={config.gpuVramGb}
                    onChange={(e) =>
                      onChangeConfig((p) => ({ ...p, gpuVramGb: Number(e.target.value) }))
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono tabular-nums text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value={8}>8 GB VRAM</option>
                    <option value={12}>12 GB (RTX 4070 Ti)</option>
                    <option value={16}>16 GB VRAM</option>
                    <option value={24}>24 GB (RTX 3090/4090)</option>
                    <option value={0}>0 GB (System RAM)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Optional Feature Packs */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-sm font-semibold text-slate-100">
                  Studio Feature Packs to Pre-Install
                </h3>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {config.selectedPacks.length} of {FEATURE_PACKS.length} selected · ~
                  {totalEstimatedDiskGb.toFixed(1)} GB wheels
                </span>
              </div>

              <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg bg-slate-900/50">
                {FEATURE_PACKS.map((pack) => {
                  const checked = config.selectedPacks.includes(pack.id);
                  return (
                    <label
                      key={pack.id}
                      className="flex items-start gap-3 p-3 cursor-pointer hover:bg-slate-800/40 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePack(pack.id)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-500 focus:ring-indigo-500"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-100">
                            {pack.name}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                            {pack.tabLabel} · {pack.estimatedDiskGb} GB
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                          {pack.description}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Automated First-Install Safeguards */}
            <div>
              <h3 className="text-sm font-semibold text-slate-100 mb-2.5">
                Automated First-Install Safeguards
              </h3>
              <div className="space-y-2 text-xs text-slate-300">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.autoBridgeCudaDlls}
                    onChange={(e) =>
                      onChangeConfig((p) => ({ ...p, autoBridgeCudaDlls: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-500"
                  />
                  <span>
                    Auto-copy <code className="text-slate-200">cudart64_12.dll</code> &amp;{' '}
                    <code className="text-slate-200">cublas64_12.dll</code> next to{' '}
                    <code className="text-slate-200">llama.dll</code>
                  </span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.applyBasicsrPatch}
                    onChange={(e) =>
                      onChangeConfig((p) => ({ ...p, applyBasicsrPatch: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-500"
                  />
                  <span>
                    Auto-patch <code className="text-slate-200">basicsr/data/degradations.py</code> for modern{' '}
                    <code className="text-slate-200">torchvision</code>
                  </span>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.writeGpuConstraintsLock}
                    onChange={(e) =>
                      onChangeConfig((p) => ({ ...p, writeGpuConstraintsLock: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-500"
                  />
                  <span>
                    Write <code className="text-slate-200">constraints-gpu.txt</code> to block accidental CPU wheel downgrades
                  </span>
                </label>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={runDryRunAnimation}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 text-emerald-400" />
              <span>Simulate First-Install Run</span>
            </button>

            <button
              type="button"
              onClick={() => downloadTextFile('setup_sage_studio.py', setupScript)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download setup_sage_studio.py</span>
            </button>
          </div>
        </div>

        {/* Right column: Live Generated Script / Dry-run Preview */}
        <div className="lg:col-span-7 bg-[#1E293B] border border-slate-800 rounded-xl flex flex-col overflow-hidden">
          {/* Artifact selector bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-slate-900/60">
            <div className="flex items-center gap-1 p-1 bg-slate-950/80 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setActivePreview('setup_py')}
                className={`px-3 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activePreview === 'setup_py'
                    ? 'bg-indigo-600 text-white font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                setup_sage_studio.py
              </button>
              <button
                type="button"
                onClick={() => setActivePreview('pyproject')}
                className={`px-3 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activePreview === 'pyproject'
                    ? 'bg-indigo-600 text-white font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                pyproject.toml
              </button>
              <button
                type="button"
                onClick={() => setActivePreview('launcher')}
                className={`px-3 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activePreview === 'launcher'
                    ? 'bg-indigo-600 text-white font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {launcherFilename}
              </button>
              <button
                type="button"
                onClick={() => setActivePreview('dry_run')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activePreview === 'dry_run'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Dry-Run Execution Trace
              </button>
            </div>

            {activePreview !== 'dry_run' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(currentCode, activePreview)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedId === activePreview ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile(currentFilename, currentCode)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download {currentFilename}</span>
                </button>
              </div>
            )}
          </div>

          {/* Code or Dry-Run Viewport */}
          {activePreview === 'dry_run' ? (
            <div className="p-5 space-y-4 flex-1 bg-slate-950/70">
              <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-3">
                <span>
                  Command: <code className="text-slate-100">python setup_sage_studio.py</code>
                </span>
                <span className="font-mono tabular-nums">
                  {isSimulatingInstall
                    ? `Executing step ${dryRunStep} of 6...`
                    : 'All 6 automated bootstrapper stages verified'}
                </span>
              </div>

              <div className="space-y-3">
                {dryRunLogs.map((item) => {
                  const completed = dryRunStep >= item.step;
                  return (
                    <div
                      key={item.step}
                      className={`p-3.5 rounded-lg border transition-opacity ${
                        completed
                          ? 'border-slate-800 bg-slate-900/90 opacity-100'
                          : 'border-slate-900 bg-slate-900/30 opacity-40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-mono tabular-nums text-emerald-400 font-semibold">
                            0{item.step}. [{item.stage}]
                          </span>
                          <span className="text-xs font-semibold text-slate-100">
                            {item.title}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">
                          {completed ? 'Verified' : 'Pending'}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-slate-300 mt-1.5 pl-6">
                        {item.detail}
                      </p>
                    </div>
                  );
                })}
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

      {/* Full-width 4-column summary strip below the 2-column split */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Manual Setup Reduction</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-50 mt-1">
            10 Steps → 1 Command
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Replaces manual wheel URLs · DLL copying · patch scripts
          </div>
        </div>

        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Windows cuBLAS DLL Bridge</div>
          <div className="text-xl font-bold font-mono tabular-nums text-emerald-400 mt-1">
            3 DLLs Auto-Linked
          </div>
          <div className="text-xs text-slate-400 mt-1">
            cudart64_12 · cublas64_12 · cublasLt64_12 next to llama.dll
          </div>
        </div>

        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Auto-Config VRAM Reserve</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-50 mt-1">
            {config.gpuVramGb <= 8 ? 1024 : config.gpuVramGb <= 12 ? 1536 : 2048} MiB Free Target
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Prevents WDDM shared-RAM spill on {config.gpuVramGb || 12} GB GPUs
          </div>
        </div>

        <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Upgrade Protection</div>
          <div className="text-xl font-bold font-mono tabular-nums text-indigo-400 mt-1">
            constraints-gpu.txt
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Blocks pip from overwriting CUDA torch or llama-cpp-python
          </div>
        </div>
      </div>
    </section>
  );
};
