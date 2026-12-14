export type CudaTier = 'cu124' | 'cu121' | 'cu118' | 'cpu';
export type OsPlatform = 'windows' | 'linux';

export interface FeaturePack {
  id: string;
  name: string;
  tabLabel: string;
  description: string;
  packages: string[];
  estimatedDiskGb: number;
  vramPeakMib: number;
  defaultEnabled: boolean;
  requiresTorchCuda: boolean;
  externalBinary?: string;
}

export interface SetupConfig {
  os: OsPlatform;
  cudaTier: CudaTier;
  gpuVramGb: number;
  selectedPacks: string[];
  autoBridgeCudaDlls: boolean;
  applyBasicsrPatch: boolean;
  writeGpuConstraintsLock: boolean;
  createVenvAndLauncher: boolean;
}

export const FEATURE_PACKS: FeaturePack[] = [
  {
    id: 'core_gguf',
    name: 'Local GGUF Inference & Auto-Config',
    tabLabel: 'Chat / Local Models',
    description: 'Installs CUDA-accelerated llama-cpp-python wheel and nvidia-cublas-cu12 runtime for local GGUF chains.',
    packages: ['llama-cpp-python', 'nvidia-cuda-runtime-cu12', 'nvidia-cublas-cu12'],
    estimatedDiskGb: 1.4,
    vramPeakMib: 6400,
    defaultEnabled: true,
    requiresTorchCuda: false,
  },
  {
    id: 'security_keyring',
    name: 'OS Keyring & Atomic Persistence',
    tabLabel: 'Core Security',
    description: 'Stores OpenRouter, NVIDIA NIM, Gemini, and GitHub tokens in Windows Credential Manager / OS Keychain instead of plaintext keys.json.',
    packages: ['keyring>=25.2.0'],
    estimatedDiskGb: 0.02,
    vramPeakMib: 0,
    defaultEnabled: true,
    requiresTorchCuda: false,
  },
  {
    id: 'image_diffusers',
    name: 'Local Image Generation (Diffusers)',
    tabLabel: 'Image Tab',
    description: 'Enables SD 1.5, SDXL, SD3, and FLUX single-file or folder checkpoints with zero-reload txt2img/img2img switching.',
    packages: ['diffusers>=0.30.0', 'transformers>=4.44.0', 'accelerate>=0.33.0', 'safetensors>=0.4.4', 'Pillow>=10.0.0'],
    estimatedDiskGb: 2.8,
    vramPeakMib: 5200,
    defaultEnabled: true,
    requiresTorchCuda: true,
  },
  {
    id: 'video_upscale',
    name: 'Video Upscaling & Face Restoration',
    tabLabel: 'Video Tab',
    description: 'Installs Real-ESRGAN, GFPGAN, basicsr, facexlib, and OpenCV, plus automatic torchvision functional_tensor patching.',
    packages: ['realesrgan', 'gfpgan', 'basicsr', 'facexlib', 'opencv-python'],
    estimatedDiskGb: 1.9,
    vramPeakMib: 3400,
    defaultEnabled: true,
    requiresTorchCuda: true,
    externalBinary: 'ffmpeg',
  },
  {
    id: 'speech_stt',
    name: 'Speech-to-Text (Parakeet-TDT & Whisper)',
    tabLabel: 'SpeechText Tab',
    description: 'Configures faster-whisper (99 languages) and NVIDIA Parakeet-TDT with 60s bounded VRAM chunking.',
    packages: ['faster-whisper>=1.0.3', 'soundfile>=0.12.1', 'numpy>=1.26.0'],
    estimatedDiskGb: 1.6,
    vramPeakMib: 1850,
    defaultEnabled: true,
    requiresTorchCuda: true,
    externalBinary: 'ffmpeg',
  },
  {
    id: 'voice_tts',
    name: 'Local Voice Synthesis (Kokoro-82M)',
    tabLabel: 'Voice Tab',
    description: 'Enables low-latency Kokoro-82M neural TTS with preshed==3.0.13 Cython ssize_t overflow pin.',
    packages: ['kokoro>=0.3.1', 'preshed==3.0.13', 'sounddevice>=0.4.7', 'scipy>=1.13.0'],
    estimatedDiskGb: 0.6,
    vramPeakMib: 650,
    defaultEnabled: true,
    requiresTorchCuda: true,
  },
  {
    id: 'music_demucs',
    name: 'Music Stem Separation (Demucs)',
    tabLabel: 'MusicStem Tab',
    description: 'Separates vocals, drums, bass, guitar, piano, and other stems using GPU-accelerated Hybrid Transformer Demucs.',
    packages: ['demucs>=4.0.1', 'torchaudio'],
    estimatedDiskGb: 1.1,
    vramPeakMib: 2200,
    defaultEnabled: false,
    requiresTorchCuda: true,
    externalBinary: 'ffmpeg',
  },
  {
    id: 'rea_cli',
    name: 'REA Reverse-Engineering Agent Bridge',
    tabLabel: 'REA Tab',
    description: 'Verifies Node.js 22.19+ / 24.11+ runtime and pre-caches rea-agents CLI so first run does not stall on npx download.',
    packages: [],
    estimatedDiskGb: 0.35,
    vramPeakMib: 0,
    defaultEnabled: false,
    requiresTorchCuda: false,
    externalBinary: 'node (>=22.19)',
  },
];

export function generateSetupPythonScript(cfg: SetupConfig): string {
  const needsTorch = FEATURE_PACKS.some(
    (p) => cfg.selectedPacks.includes(p.id) && p.requiresTorchCuda
  );
  const hasGguf = cfg.selectedPacks.includes('core_gguf');
  const hasVideo = cfg.selectedPacks.includes('video_upscale');
  const hasSpeech = cfg.selectedPacks.includes('speech_stt');
  const hasImage = cfg.selectedPacks.includes('image_diffusers');
  const hasVoice = cfg.selectedPacks.includes('voice_tts');
  const hasMusic = cfg.selectedPacks.includes('music_demucs');
  const hasKeyring = cfg.selectedPacks.includes('security_keyring');
  const hasRea = cfg.selectedPacks.includes('rea_cli');

  const extraPackages: string[] = [];
  if (hasKeyring) extraPackages.push('"keyring>=25.2.0"');
  if (hasImage) {
    extraPackages.push('"diffusers>=0.30.0"', '"transformers>=4.44.0"', '"accelerate>=0.33.0"', '"safetensors>=0.4.4"', '"Pillow>=10.0.0"');
  }
  if (hasVideo) {
    extraPackages.push('"realesrgan"', '"gfpgan"', '"basicsr"', '"facexlib"', '"opencv-python"');
  }
  if (hasSpeech) {
    extraPackages.push('"faster-whisper>=1.0.3"', '"soundfile>=0.12.1"', '"numpy>=1.26.0"');
  }
  if (hasVoice) {
    extraPackages.push('"kokoro>=0.3.1"', '"preshed==3.0.13"', '"sounddevice>=0.4.7"', '"scipy>=1.13.0"');
  }
  if (hasMusic) {
    extraPackages.push('"demucs>=4.0.1"');
  }

  return `#!/usr/bin/env python3
"""
Sage Model Chain Studio — Turnkey First-Install Bootstrapper
Generated for: ${cfg.os === 'windows' ? 'Windows 10/11 (64-bit)' : 'Linux (64-bit)'} · Target CUDA: ${cfg.cudaTier.toUpperCase()} · VRAM Profile: ${cfg.gpuVramGb} GB

Replaces the 10-step manual setup in README.md (Sections 2, 4.2, 4.3, and 13):
  1. Verifies Python 3.11+ (64-bit) and NVIDIA driver via nvidia-smi
  2. Installs core packages (PyQt6, requests, psutil${hasKeyring ? ', keyring' : ''})
  3. Installs CUDA-matched PyTorch (${cfg.cudaTier}) without CPU downgrade risk
  4. Installs prebuilt CUDA llama-cpp-python wheel + bridges cuBLAS DLLs next to llama.dll
  5. Automatically patches basicsr/torchvision functional_tensor import error
  6. Writes pip GPU constraints guard and runs post-install GPU offload verification
"""

import os
import re
import sys
import shutil
import struct
import site
import subprocess
from pathlib import Path

TARGET_CUDA = "${cfg.cudaTier}"
AUTO_BRIDGE_DLLS = ${cfg.autoBridgeCudaDlls ? 'True' : 'False'}
APPLY_BASICSR_PATCH = ${cfg.applyBasicsrPatch ? 'True' : 'False'}
WRITE_CONSTRAINTS = ${cfg.writeGpuConstraintsLock ? 'True' : 'False'}

CORE_PACKAGES = ["PyQt6>=6.6.0", "requests>=2.31.0", "psutil>=5.9.0"]
FEATURE_PACKAGES = [${extraPackages.join(', ')}]


def log(step: str, msg: str) -> None:
    print(f"[{step}] {msg}", flush=True)


def run_pip(args: list[str], desc: str) -> None:
    log("PIP", f"{desc}...")
    cmd = [sys.executable, "-m", "pip", "install", "--upgrade-strategy", "only-if-needed"] + args
    res = subprocess.run(cmd)
    if res.returncode != 0:
        raise RuntimeError(f"pip command failed during: {desc}")


def check_python_and_driver() -> str:
    bits = struct.calcsize("P") * 8
    if bits != 64:
        raise RuntimeError(f"64-bit Python is required; detected {bits}-bit Python.")
    log("CHECK", f"Python {sys.version.split()[0]} ({bits}-bit) verified.")

    if TARGET_CUDA == "cpu":
        log("CHECK", "CPU-only profile selected; skipping nvidia-smi check.")
        return "cpu"

    try:
        out = subprocess.check_output(["nvidia-smi"], text=True, stderr=subprocess.STDOUT, timeout=5)
        m = re.search(r"CUDA Version:\\s*(\\d+\\.\\d+)", out)
        driver_cuda = m.group(1) if m else "unknown"
        log("GPU", f"Detected NVIDIA driver supporting up to CUDA {driver_cuda}.")
        return TARGET_CUDA
    except Exception as exc:
        log("WARN", f"nvidia-smi not found or failed ({exc}). Falling back to CPU wheels.")
        return "cpu"


def install_gpu_stacks(cuda_tag: str) -> None:
    run_pip(CORE_PACKAGES, "Installing core studio dependencies (PyQt6, requests, psutil)")
${
  needsTorch
    ? `
    if cuda_tag != "cpu":
        torch_index = f"https://download.pytorch.org/whl/{cuda_tag}"
        run_pip(
            ["torch", "torchvision", "torchaudio", "--index-url", torch_index],
            f"Installing PyTorch + Torchvision with {cuda_tag.upper()} acceleration",
        )
    else:
        run_pip(["torch", "torchvision", "torchaudio"], "Installing CPU PyTorch stack")`
    : '    # PyTorch stack skipped (no Torch-dependent tabs selected)'
}
${
  hasGguf
    ? `
    if cuda_tag != "cpu":
        llama_index = f"https://abetlen.github.io/llama-cpp-python/whl/{cuda_tag}"
        run_pip(
            [
                "llama-cpp-python",
                "--extra-index-url",
                llama_index,
                "--no-cache-dir",
            ],
            f"Installing prebuilt CUDA llama-cpp-python wheel ({cuda_tag})",
        )
        if sys.platform == "win32" and AUTO_BRIDGE_DLLS:
            run_pip(
                ["nvidia-cuda-runtime-cu12", "nvidia-cublas-cu12"],
                "Installing CUDA 12 runtime & cuBLAS wheel DLLs for Windows",
            )
            bridge_windows_cuda_dlls()
    else:
        run_pip(["llama-cpp-python"], "Installing CPU llama-cpp-python")`
    : '    # GGUF llama-cpp-python stack skipped'
}


def bridge_windows_cuda_dlls() -> None:
    """Automatically copies cudart64_12.dll, cublas64_12.dll, and cublasLt64_12.dll
    next to llama.dll so users never have to hunt through site-packages manually."""
    site_dirs = [Path(p) for p in site.getsitepackages() if Path(p).exists()]
    llama_lib_dir = None
    for sdir in site_dirs:
        candidate = sdir / "llama_cpp" / "lib"
        if candidate.exists():
            llama_lib_dir = candidate
            break

    if not llama_lib_dir:
        log("WARN", "Could not locate llama_cpp/lib directory for DLL bridging.")
        return

    required_dlls = ["cudart64_12.dll", "cublas64_12.dll", "cublasLt64_12.dll"]
    copied = []
    for sdir in site_dirs:
        nvidia_root = sdir / "nvidia"
        if not nvidia_root.exists():
            continue
        for dll_name in required_dlls:
            for found in nvidia_root.rglob(dll_name):
                dest = llama_lib_dir / dll_name
                shutil.copy2(found, dest)
                copied.append(dll_name)
                break

    log("DLL-BRIDGE", f"Copied {', '.join(sorted(set(copied))) or '0 DLLs'} -> {llama_lib_dir}")


def patch_basicsr_torchvision() -> None:
    """Fixes basicsr crash with modern torchvision where functional_tensor was removed."""
    for sdir in [Path(p) for p in site.getsitepackages() if Path(p).exists()]:
        degradations = sdir / "basicsr" / "data" / "degradations.py"
        if degradations.exists():
            txt = degradations.read_text(encoding="utf-8")
            old_import = "from torchvision.transforms.functional_tensor import rgb_to_grayscale"
            new_import = "from torchvision.transforms.functional import rgb_to_grayscale"
            if old_import in txt:
                degradations.write_text(txt.replace(old_import, new_import), encoding="utf-8")
                log("PATCH", f"Patched {degradations} for torchvision compatibility.")
            else:
                log("PATCH", "basicsr/data/degradations.py is already compatible.")
            return


def write_gpu_constraints() -> None:
    """Creates a pip constraints file so future installs do not overwrite CUDA builds."""
    lines = []
    try:
        import torch
        lines.append(f"torch=={torch.__version__}")
    except ImportError:
        pass
    try:
        import llama_cpp
        lines.append(f"llama-cpp-python=={llama_cpp.__version__}")
    except ImportError:
        pass
    if lines:
        Path("constraints-gpu.txt").write_text("\\n".join(lines) + "\\n", encoding="utf-8")
        log("LOCK", "Wrote constraints-gpu.txt to protect CUDA builds from accidental CPU upgrades.")


def verify_installation() -> None:
    log("VERIFY", "Running post-install GPU & binary diagnostics...")
    try:
        import torch
        log("VERIFY", f"PyTorch {torch.__version__} | CUDA available: {torch.cuda.is_available()}")
    except ImportError:
        log("VERIFY", "PyTorch: not installed")

    try:
        from llama_cpp.llama_cpp import llama_supports_gpu_offload
        log("VERIFY", f"llama-cpp-python GPU offload supported: {bool(llama_supports_gpu_offload())}")
    except Exception as exc:
        log("VERIFY", f"llama-cpp-python check: {exc}")

    if shutil.which("ffmpeg"):
        log("VERIFY", f"ffmpeg found on PATH: {shutil.which('ffmpeg')}")
    else:
        log("WARN", "ffmpeg not found on PATH (required for Video muxing & SpeechText decoding).")
${
  hasRea
    ? `
    if shutil.which("node"):
        node_ver = subprocess.check_output(["node", "--version"], text=True).strip()
        log("VERIFY", f"Node.js runtime detected for REA tab: {node_ver}")
    else:
        log("WARN", "Node.js 22.19+ not found on PATH (required for REA tab).")`
    : ''
}


def main() -> None:
    log("START", "Starting Sage Model Chain Studio first-install setup...")
    cuda_tag = check_python_and_driver()
    install_gpu_stacks(cuda_tag)

    if FEATURE_PACKAGES:
        run_pip(FEATURE_PACKAGES, "Installing selected multimodal feature packages")

    if APPLY_BASICSR_PATCH:
        patch_basicsr_torchvision()

    if WRITE_CONSTRAINTS:
        write_gpu_constraints()

    verify_installation()
    log("DONE", "Setup complete! Launch the studio with: python main.py")


if __name__ == "__main__":
    main()
`;
}

export function generatePyprojectToml(cfg: SetupConfig): string {
  return `[build-system]
requires = ["setuptools>=68.0", "wheel"]
build-backend = "setuptools.build_meta"

[project]
name = "sage-model-chain-studio"
version = "2.1.0"
description = "PyQt6 desktop studio for chaining local (GGUF/Safetensors) and remote LLMs with multimodal GPU pipelines"
readme = "README.md"
requires-python = ">=3.11,<3.13"
dependencies = [
    "PyQt6>=6.6.0",
    "requests>=2.31.0",
    "psutil>=5.9.0",
    "keyring>=25.2.0",
]

[project.optional-dependencies]
gguf = [
    "llama-cpp-python>=0.2.90",
    "nvidia-cuda-runtime-cu12; sys_platform == 'win32'",
    "nvidia-cublas-cu12; sys_platform == 'win32'",
]
image = [
    "diffusers>=0.30.0",
    "transformers>=4.44.0",
    "accelerate>=0.33.0",
    "safetensors>=0.4.4",
    "Pillow>=10.0.0",
]
video = [
    "realesrgan>=0.3.0",
    "gfpgan>=1.3.8",
    "basicsr>=1.4.2",
    "facexlib>=0.3.0",
    "opencv-python>=4.9.0",
]
speech = [
    "faster-whisper>=1.0.3",
    "soundfile>=0.12.1",
    "numpy>=1.26.0",
]
voice = [
    "kokoro>=0.3.1",
    "sounddevice>=0.4.7",
    "scipy>=1.13.0",
]
music = [
    "demucs>=4.0.1",
    "torchaudio>=2.4.0",
]

[project.scripts]
sage-studio = "main:main"
sage-setup = "setup_sage_studio:main"

[tool.sage_studio]
default_cuda_tier = "${cfg.cudaTier}"
target_vram_gb = ${cfg.gpuVramGb}
target_free_mib = ${cfg.gpuVramGb <= 8 ? 1024 : cfg.gpuVramGb <= 12 ? 1536 : 2048}
`;
}

export function generateLauncherScript(cfg: SetupConfig): string {
  if (cfg.os === 'windows') {
    return `@echo off
setlocal
title Sage Model Chain Studio Launcher

if not exist ".venv\\Scripts\\python.exe" (
    echo [1/3] Creating isolated Python 3.11 virtual environment ^(.venv^)...
    py -3.11 -m venv .venv || python -m venv .venv
    echo [2/3] Running automated first-install CUDA ^& dependency setup...
    ".venv\\Scripts\\python.exe" setup_sage_studio.py
)

echo [3/3] Starting Sage Model Chain Studio...
".venv\\Scripts\\python.exe" main.py
if %ERRORLEVEL% neq 0 (
    echo.
    echo Studio exited with code %ERRORLEVEL%. Check terminal output above.
    pause
)
`;
  }

  return `#!/usr/bin/env bash
set -euo pipefail

if [ ! -x ".venv/bin/python" ]; then
  echo "[1/3] Creating isolated Python 3.11 virtual environment (.venv)..."
  python3.11 -m venv .venv || python3 -m venv .venv
  echo "[2/3] Running automated first-install CUDA & dependency setup..."
  .venv/bin/python setup_sage_studio.py
fi

echo "[3/3] Starting Sage Model Chain Studio..."
exec .venv/bin/python main.py
`;
}
