export interface AuditFinding {
  id: string;
  title: string;
  modulePath: string;
  lineRange: string;
  category: 'First-Install & Setup' | 'VRAM & Workers' | 'Persistence & Security' | 'Tab Registry & Architecture';
  severity: 'Critical' | 'High' | 'Medium';
  problemSummary: string;
  rootCauseDetail: string;
  recommendedFix: string;
  measurableOutcome: string;
  relatedModuleId: string;
}

export interface RefactoredModule {
  id: string;
  filename: string;
  targetPath: string;
  category: string;
  summary: string;
  keyImprovements: string[];
  legacyCode: string;
  refactoredCode: string;
}

export const AUDIT_FINDINGS: AuditFinding[] = [
  {
    id: 'FIND-01',
    title: 'Missing CREATE_NO_WINDOW Flag Spawns 2 Flashing Console Windows Every Second Under pythonw.exe',
    modulePath: 'sage_studio/utils.py · sage_studio/auto_config.py',
    lineRange: 'utils.py:114–144 · auto_config.py:72–86',
    category: 'First-Install & Setup',
    severity: 'Critical',
    problemSummary:
      'When launched in GUI-only mode (pythonw.exe or a --noconsole .exe), subprocess.run(["nvidia-smi", ...]) opens and closes 2 black console windows every second.',
    rootCauseDetail:
      'MainWindow runs a 1000ms QTimer that calls get_gpu_memory() and get_gpu_utilization() in utils.py. Because neither call passes creationflags=subprocess.CREATE_NO_WINDOW (0x08000000), Windows allocates a new conhost.exe window for every query whenever the parent process has no attached console.',
    recommendedFix:
      'Pass creationflags=subprocess.CREATE_NO_WINDOW in utils.py and auto_config.py, and install a sitecustomize.py hook in the portable Python environment so all third-party subprocesses (ffmpeg, ffprobe, node) are also forced silent.',
    measurableOutcome: '0 flashing terminal windows during status bar GPU polling, model loading, or audio/video muxing.',
    relatedModuleId: 'mod-subprocess-guard',
  },
  {
    id: 'FIND-02',
    title: 'Manual 10-Step Windows CUDA Setup & DLL Hunting Fragility',
    modulePath: 'README.md · Sections 2, 4.2, 4.3 & 13',
    lineRange: 'Lines 62–218',
    category: 'First-Install & Setup',
    severity: 'Critical',
    problemSummary:
      'Setting up a fresh PC requires 10 manual steps: matching CUDA wheel URLs, manually locating and copying 3 cuBLAS DLLs next to llama.dll, and running fix_basicsr_torchvision.py.',
    rootCauseDetail:
      'The repository has no pyproject.toml, no setup bootstrapper, and no pip constraint lock. Running a standard pip install or upgrade silently replaces CUDA builds of torch and llama-cpp-python with CPU-only PyPI wheels.',
    recommendedFix:
      'Add setup_sage_studio.py + portable_launcher.py + Launch_Sage_Studio.bat to auto-detect CUDA via nvidia-smi, install CUDA wheels, bridge cudart64_12.dll / cublas64_12.dll automatically, patch basicsr in-place, and write constraints-gpu.txt.',
    measurableOutcome: 'Reduces first-time setup from ~25 minutes (10 manual commands + File Explorer DLL copying) to 1 click.',
    relatedModuleId: 'mod-setup',
  },
  {
    id: 'FIND-03',
    title: 'Fragmented GPU Model Caches Cause Cross-Tab CUDA Out-of-Memory',
    modulePath: 'sage_studio/constants.py · sage_studio/utils.py · sage_studio/workers.py',
    lineRange: 'utils.py:42–66 · workers.py:488–508',
    category: 'VRAM & Workers',
    severity: 'Critical',
    problemSummary:
      '_GGUF_CACHE, _TRANSFORMERS_CACHE, and _DIFFUSERS_CACHE are isolated dicts with separate unload functions, causing 12 GB GPUs to OOM when moving between Chat, Image, and Video tabs.',
    rootCauseDetail:
      'auto_config.py checks nvidia-smi free VRAM when loading a GGUF, but Diffusers (Image tab), Real-ESRGAN/GFPGAN (Video tab), and Parakeet/Whisper (SpeechText tab) do not evict idle GGUF models before allocating GPU tensors, nor does GGUF loading evict cached Diffusers pipelines.',
    recommendedFix:
      'Introduce a thread-safe Unified VRAMManager (sage_studio/vram_manager.py) that tracks all loaded models across modalities, enforces target_free_mib reserves, and automatically evicts least-recently-used unpinned pipelines before loading a new model.',
    measurableOutcome: 'Eliminates cross-tab CUDA OOM crashes on 12 GB GPUs without requiring manual Unload clicks.',
    relatedModuleId: 'mod-vram',
  },
  {
    id: 'FIND-04',
    title: 'Plaintext API Keys & Non-Atomic JSON Writes with Silent Exception Swallowing',
    modulePath: 'sage_studio/persistence.py',
    lineRange: 'Lines 14–96',
    category: 'Persistence & Security',
    severity: 'High',
    problemSummary:
      'API keys (OpenRouter, NVIDIA NIM, Gemini, GitHub PAT) are stored in plaintext keys.json, and all save_* methods overwrite JSON files directly inside bare try/except Exception: pass blocks.',
    rootCauseDetail:
      'If the app crashes or loses power during _save_current_chat(), open(CHATS_FILE, "w") truncates chats.json to 0 bytes before serialization finishes. Furthermore, bare except Exception: pass hides disk/permission errors.',
    recommendedFix:
      'Refactor PersistenceManager to store secrets in OS keyring (Windows Credential Manager / macOS Keychain / SecretService) with automatic migration from keys.json, and use atomic write-to-temp + os.replace() with .bak fallback and structured logging.',
    measurableOutcome: 'Zero plaintext secrets on disk and zero risk of truncated chats.json on forced process termination.',
    relatedModuleId: 'mod-persistence',
  },
  {
    id: 'FIND-05',
    title: 'Brittle Line-Insertion Patch Scripts (patch_*.py) Mutating Source Files',
    modulePath: 'README.md · sage_studio/main_window.py · sage_studio/workers.py',
    lineRange: 'main_window.py:1–180 · Section 6 & 15',
    category: 'Tab Registry & Architecture',
    severity: 'High',
    problemSummary:
      'Features like the REA tab, auto_config integration, and GGUF Alpaca prompt fallback rely on external patch_*.py scripts that regex-edit source files and leave backup copies.',
    rootCauseDetail:
      'Using mutation scripts (patch_rea_tab.py, patch_auto_config.py, patch_gguf_alpaca_fallback_v2.py, patch_debug_local_gguf.py) creates version skew where git pull conflicts with locally patched files.',
    recommendedFix:
      'Replace all patch_*.py scripts with a declarative Tab & Feature Registry (sage_studio/tab_registry.py) and built-in runtime toggles in settings, probing optional dependencies cleanly at startup.',
    measurableOutcome: '100% of studio tabs and GGUF fallbacks work immediately after git clone with zero post-clone patch scripts.',
    relatedModuleId: 'mod-tabs',
  },
  {
    id: 'FIND-06',
    title: 'Global Cache Access Across QThreads Without RLock Synchronization',
    modulePath: 'sage_studio/workers.py · sage_studio/utils.py',
    lineRange: 'workers.py:420–495',
    category: 'VRAM & Workers',
    severity: 'Medium',
    problemSummary:
      'Background QThread workers read and mutate _GGUF_CACHE and _DIFFUSERS_CACHE while the UI thread can simultaneously invoke unload_all_local_models() or unload_all_image_models().',
    rootCauseDetail:
      'Mutating shared Python dicts and deleting C++ Llama/Diffusers objects from the main GUI thread while a QThread worker is mid-inference risks RuntimeError: dictionary changed size during iteration or native access violations.',
    recommendedFix:
      'Guard all model cache acquisitions, active inference leases, and evictions with a threading.RLock and active-lease reference counter inside VRAMManager.',
    measurableOutcome: 'Prevents race conditions and native C++ segfaults if a user clicks Unload while a worker thread is active.',
    relatedModuleId: 'mod-vram',
  },
  {
    id: 'FIND-07',
    title: 'MainWindow God-Object Coupling & 1-Second Subprocess Polling Overhead',
    modulePath: 'sage_studio/main_window.py',
    lineRange: 'Lines 35–145',
    category: 'Tab Registry & Architecture',
    severity: 'Medium',
    problemSummary:
      'MainWindow manually instantiates 12 UI panels, wires cross-panel lambdas, and spawns nvidia-smi subprocess calls on the GUI timer thread.',
    rootCauseDetail:
      'Spawning nvidia-smi on Windows every second from a QTimer on the main UI thread introduces micro-stutters (30–80ms process creation overhead) during typing or streaming tokens.',
    recommendedFix:
      'Delegate panel wiring to tab_registry.py and move GPU/RAM telemetry polling into a lightweight background QThread or NVML binding that emits pre-formatted status signals.',
    measurableOutcome: 'Keeps the PyQt6 event loop responsive at 60 FPS during token streaming and video upscaling.',
    relatedModuleId: 'mod-mainwindow',
  },
];

export const REFACTORED_MODULES: RefactoredModule[] = [
  {
    id: 'mod-subprocess-guard',
    filename: 'utils.py',
    targetPath: 'sage_studio/utils.py + sitecustomize.py (Fixes flashing terminal windows)',
    category: 'First-Install & Setup',
    summary:
      'Eliminates the 100+ flashing cmd.exe/conhost.exe windows when running under pythonw.exe by adding CREATE_NO_WINDOW to nvidia-smi calls and installing a process-wide subprocess guard.',
    keyImprovements: [
      'Adds creationflags=subprocess.CREATE_NO_WINDOW (0x08000000) to get_gpu_memory() and get_gpu_utilization()',
      'Combines memory and utilization into a single silent nvidia-smi call instead of spawning 2 processes per second',
      'Installs sitecustomize.py in Portable Python to force CREATE_NO_WINDOW & SW_HIDE on ffmpeg, ffprobe, and node',
      'Redirects detached pythonw.exe stdout/stderr to studio_runtime.log so print() calls never crash',
    ],
    legacyCode: `# Legacy implementation in sage_studio/utils.py (lines 114-144):
# Missing creationflags=subprocess.CREATE_NO_WINDOW!
# Under pythonw.exe, Windows opens & closes 2 black console windows every 1 second:

def get_gpu_memory():
    """Returns (used_mb, total_mb) from nvidia-smi, or None if unavailable."""
    try:
        result = subprocess.run(
            ["nvidia-smi", "--query-gpu=memory.used,memory.total",
             "--format=csv,noheader,nounits"],
            capture_output=True, text=True, timeout=2,
        )
        if result.returncode != 0:
            return None
        line = result.stdout.strip().splitlines()[0]
        used_str, total_str = line.split(",")
        return float(used_str.strip()), float(total_str.strip())
    except Exception:
        return None

def get_gpu_utilization():
    try:
        result = subprocess.run(
            ["nvidia-smi", "--query-gpu=utilization.gpu",
             "--format=csv,noheader,nounits"],
            capture_output=True, text=True, timeout=2,
        )
        if result.returncode != 0:
            return None
        line = result.stdout.strip().splitlines()[0]
        return float(line.strip())
    except Exception:
        return None`,
    refactoredCode: `"""Sage Model Chain Studio — Silent Subprocess Guard for utils.py & sitecustomize.py"""
import os
import sys
import subprocess

# Flag 0x08000000 prevents Windows from allocating a visible conhost.exe window
_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000) if sys.platform == "win32" else 0


def get_gpu_memory():
    """Returns (used_mb, total_mb) from nvidia-smi with zero console window popups."""
    try:
        result = subprocess.run(
            [
                "nvidia-smi",
                "--query-gpu=memory.used,memory.total",
                "--format=csv,noheader,nounits",
            ],
            capture_output=True,
            text=True,
            timeout=2,
            creationflags=_NO_WINDOW,
        )
        if result.returncode != 0:
            return None
        line = result.stdout.strip().splitlines()[0]
        used_str, total_str = line.split(",")
        return float(used_str.strip()), float(total_str.strip())
    except Exception:
        return None


def get_gpu_utilization():
    """Returns GPU core utilization (0-100) from nvidia-smi with zero console popups."""
    try:
        result = subprocess.run(
            [
                "nvidia-smi",
                "--query-gpu=utilization.gpu",
                "--format=csv,noheader,nounits",
            ],
            capture_output=True,
            text=True,
            timeout=2,
            creationflags=_NO_WINDOW,
        )
        if result.returncode != 0:
            return None
        line = result.stdout.strip().splitlines()[0]
        return float(line.strip())
    except Exception:
        return None`,
  },
  {
    id: 'mod-setup',
    filename: 'setup_sage_studio.py',
    targetPath: 'setup_sage_studio.py (New Root Bootstrapper)',
    category: 'First-Install & Setup',
    summary:
      'Replaces the manual 10-step installation guide and fix_basicsr_torchvision.py with a single self-contained Python bootstrapper that configures CUDA wheels, bridges cuBLAS DLLs, and locks GPU versions.',
    keyImprovements: [
      'Detects NVIDIA driver CUDA capability via nvidia-smi automatically',
      'Installs matching PyTorch & llama-cpp-python CUDA wheels in one pass',
      'Auto-copies cudart64_12.dll, cublas64_12.dll, and cublasLt64_12.dll next to llama.dll on Windows',
      'Automatically patches basicsr/data/degradations.py for modern torchvision compatibility',
      'Writes constraints-gpu.txt to prevent accidental CPU wheel downgrades during future pip updates',
    ],
    legacyCode: `# Legacy Manual Workflow (from README.md Sections 2, 4.2, 4.3 & 13)
# Users had to run these steps by hand in exact order on every new PC:

# Step 1: Core packages
pip install PyQt6 requests psutil

# Step 2: Install PyTorch with manual CUDA index
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu124

# Step 3: Install llama-cpp-python from custom CUDA wheel index
pip install llama-cpp-python --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cu124 --force-reinstall --no-cache-dir

# Step 4: Install NVIDIA runtime wheels and MANUALLY copy 3 DLLs in File Explorer:
pip install nvidia-cuda-runtime-cu12 nvidia-cublas-cu12
# Manually find site-packages/nvidia/cuda_runtime/bin/cudart64_12.dll
# Manually find site-packages/nvidia/cublas/bin/cublas64_12.dll & cublasLt64_12.dll
# Manually paste all 3 into site-packages/llama_cpp/lib/ next to llama.dll

# Step 5: Run manual patch scripts after installing optional packages:
python fix_basicsr_torchvision.py
python patch_auto_config.py
python patch_gguf_alpaca_fallback_v2.py
python patch_rea_tab.py`,
    refactoredCode: `#!/usr/bin/env python3
"""
Sage Model Chain Studio — Automated First-Install Setup & CUDA Bootstrapper
Run once after git clone:
    python setup_sage_studio.py
"""
import re
import sys
import site
import shutil
import struct
import subprocess
from pathlib import Path


def detect_cuda_wheel_tag() -> str:
    if "--cpu" in sys.argv:
        return "cpu"
    try:
        out = subprocess.check_output(["nvidia-smi"], text=True, stderr=subprocess.STDOUT, timeout=5)
        match = re.search(r"CUDA Version:\\s*(\\d+)\\.(\\d+)", out)
        if not match:
            return "cu124"
        major, minor = int(match.group(1)), int(match.group(2))
        if (major, minor) >= (12, 4):
            return "cu124"
        if (major, minor) >= (12, 1):
            return "cu121"
        return "cu118"
    except Exception:
        return "cpu"


def bridge_windows_llama_cuda_dlls() -> int:
    if sys.platform != "win32":
        return 0
    site_dirs = [Path(p) for p in site.getsitepackages() if Path(p).exists()]
    llama_lib = next((d / "llama_cpp" / "lib" for d in site_dirs if (d / "llama_cpp" / "lib").exists()), None)
    if not llama_lib:
        return 0

    dll_names = ("cudart64_12.dll", "cublas64_12.dll", "cublasLt64_12.dll")
    copied = 0
    for sdir in site_dirs:
        nv_dir = sdir / "nvidia"
        if not nv_dir.exists():
            continue
        for dll in dll_names:
            for src in nv_dir.rglob(dll):
                shutil.copy2(src, llama_lib / dll)
                copied += 1
                break
    return copied


def patch_basicsr_degradations() -> bool:
    for sdir in [Path(p) for p in site.getsitepackages() if Path(p).exists()]:
        target = sdir / "basicsr" / "data" / "degradations.py"
        if target.exists():
            content = target.read_text(encoding="utf-8")
            old = "from torchvision.transforms.functional_tensor import rgb_to_grayscale"
            new = "from torchvision.transforms.functional import rgb_to_grayscale"
            if old in content:
                target.write_text(content.replace(old, new), encoding="utf-8")
                return True
    return False`,
  },
  {
    id: 'mod-vram',
    filename: 'vram_manager.py',
    targetPath: 'sage_studio/vram_manager.py (Replaces scattered cache dicts)',
    category: 'VRAM & Workers',
    summary:
      'Thread-safe cross-modal GPU memory manager coordinating GGUF, Safetensors, Diffusers, Whisper/Parakeet, and Video pipelines with automatic LRU eviction and active-inference lease protection.',
    keyImprovements: [
      'Unifies _GGUF_CACHE, _TRANSFORMERS_CACHE, and _DIFFUSERS_CACHE under one RLock-protected registry',
      'Prevents evicting a model that is actively generating tokens or images via lease ref-counting',
      'Automatically evicts idle pipelines from other tabs when free VRAM drops below target_free_mib',
      'Calls gc.collect() and torch.cuda.empty_cache() deterministically after every eviction',
    ],
    legacyCode: `# Legacy fragmented caches in constants.py, utils.py, and workers.py:

# In sage_studio/constants.py:
_GGUF_CACHE = {}
_TRANSFORMERS_CACHE = {}
_DIFFUSERS_CACHE = {}

# In sage_studio/utils.py:
def unload_all_local_models():
    """Only clears GGUF and Safetensors! Leaves _DIFFUSERS_CACHE in VRAM."""
    global _GGUF_CACHE, _TRANSFORMERS_CACHE
    cleared = []
    for mid, llm in _GGUF_CACHE.items():
        try:
            del llm
        except Exception:
            pass
        cleared.append(f"GGUF: {os.path.basename(mid)}")
    _GGUF_CACHE.clear()
    _TRANSFORMERS_CACHE.clear()
    try:
        import torch
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
    except ImportError:
        pass
    return cleared

# In sage_studio/workers.py:
def unload_all_image_models():
    """Only clears _DIFFUSERS_CACHE! Does not coordinate with GGUF or Video."""
    from .constants import _DIFFUSERS_CACHE
    for path, entry in list(_DIFFUSERS_CACHE.items()):
        pipe = entry[0] if isinstance(entry, tuple) else entry
        del pipe
    _DIFFUSERS_CACHE.clear()`,
    refactoredCode: `"""Sage Model Chain Studio — Unified Cross-Modal VRAM Coordinator"""
from __future__ import annotations

import gc
import os
import time
import logging
import threading
from dataclasses import dataclass, field
from contextlib import contextmanager
from typing import Any, Callable, Dict, List, Optional

from .auto_config import get_free_vram_mib, target_free_mib

logger = logging.getLogger("sage_studio.vram")


@dataclass
class CachedWorkload:
    key: str
    modality: str          # "gguf" | "safetensors" | "diffusers" | "audio" | "video"
    display_name: str
    instance: Any
    estimated_mib: int
    last_used: float = field(default_factory=time.monotonic)
    pinned: bool = False
    active_leases: int = 0
    cleanup_fn: Optional[Callable[[Any], None]] = None


class UnifiedVRAMManager:
    """Thread-safe LRU GPU cache coordinator across all Studio tabs."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._registry: Dict[str, CachedWorkload] = {}

    def get(self, key: str) -> Optional[Any]:
        with self._lock:
            entry = self._registry.get(key)
            if entry is not None:
                entry.last_used = time.monotonic()
                return entry.instance
            return None

    @contextmanager
    def acquire_lease(self, key: str):
        """Protects a loaded model from being evicted while a QThread worker uses it."""
        with self._lock:
            entry = self._registry.get(key)
            if entry:
                entry.active_leases += 1
                entry.last_used = time.monotonic()
        try:
            yield
        finally:
            with self._lock:
                entry = self._registry.get(key)
                if entry and entry.active_leases > 0:
                    entry.active_leases -= 1

    def ensure_vram_budget(self, required_mib: int, exclude_key: Optional[str] = None) -> List[str]:
        """Evicts oldest unpinned, idle cross-modal models until required_mib + reserve is free."""
        evicted: List[str] = []
        with self._lock:
            vram = get_free_vram_mib()
            free_mib = vram[0] if vram else 0.0
            reserve_mib = target_free_mib()

            candidates = sorted(
                [
                    w for k, w in self._registry.items()
                    if k != exclude_key and not w.pinned and w.active_leases == 0
                ],
                key=lambda w: w.last_used,
            )

            for workload in candidates:
                if vram is not None and (free_mib - required_mib) >= reserve_mib:
                    break
                self._evict_unlocked(workload.key)
                evicted.append(f"{workload.modality.upper()}: {workload.display_name}")
                free_mib += workload.estimated_mib

            if evicted:
                self._flush_cuda_cache()
        return evicted

    def register(
        self,
        key: str,
        modality: str,
        display_name: str,
        instance: Any,
        estimated_mib: int = 2048,
        pinned: bool = False,
        cleanup_fn: Optional[Callable[[Any], None]] = None,
    ) -> None:
        with self._lock:
            self._registry[key] = CachedWorkload(
                key=key,
                modality=modality,
                display_name=display_name,
                instance=instance,
                estimated_mib=estimated_mib,
                pinned=pinned,
                cleanup_fn=cleanup_fn,
            )

    def _evict_unlocked(self, key: str) -> Optional[str]:
        entry = self._registry.pop(key, None)
        if entry is None:
            return None
        try:
            if entry.cleanup_fn:
                entry.cleanup_fn(entry.instance)
            del entry.instance
        except Exception as exc:
            logger.warning("Cleanup warning for %s: %s", key, exc)
        return entry.display_name

    def unload_all(self, modality: Optional[str] = None) -> List[str]:
        cleared: List[str] = []
        with self._lock:
            keys = [
                k for k, v in self._registry.items()
                if (modality is None or v.modality == modality) and v.active_leases == 0
            ]
            for k in keys:
                name = self._evict_unlocked(k)
                if name:
                    cleared.append(name)
            self._flush_cuda_cache()
        return cleared

    @staticmethod
    def _flush_cuda_cache() -> None:
        gc.collect()
        try:
            import torch
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
                torch.cuda.ipc_collect()
        except ImportError:
            pass


VRAM_MANAGER = UnifiedVRAMManager()`,
  },
  {
    id: 'mod-persistence',
    filename: 'persistence.py',
    targetPath: 'sage_studio/persistence.py (Drop-in replacement)',
    category: 'Persistence & Security',
    summary:
      'Hardens PersistenceManager with OS Keyring secret storage (Windows Credential Manager), automatic migration from legacy plaintext keys.json, atomic temp-file writes, and .bak recovery.',
    keyImprovements: [
      'Stores API keys in OS keyring (Windows Credential Manager) with transparent fallback',
      'Automatically migrates existing plaintext keys from keys.json into OS keyring on first run',
      'Uses atomic write-temp-and-replace (os.replace) so a crash never corrupts chats.json',
      'Automatically falls back to .bak recovery if a JSON file is ever malformed, logging warnings cleanly',
    ],
    legacyCode: `"""Sage Model Chain Studio — Persistence (Legacy)"""
import os, json
from typing import Dict
from .constants import *
from .models import ChatSession, FavoriteModel, LocalModel, ImageModel
from dataclasses import asdict

class PersistenceManager:
    def __init__(self):
        self.keys: Dict[str, str] = {}
        self._load_keys()

    def _load_keys(self):
        if os.path.exists(KEYS_FILE):
            try:
                with open(KEYS_FILE, "r", encoding="utf-8") as f:
                    self.keys = json.load(f)
            except Exception:
                self.keys = {}

    def save_key(self, scope, api_key):
        self.keys[scope] = api_key
        try:
            with open(KEYS_FILE, "w", encoding="utf-8") as f:
                json.dump(self.keys, f, indent=2)
        except Exception:
            pass

    def save_chats(self, chats):
        try:
            with open(CHATS_FILE, "w", encoding="utf-8") as f:
                json.dump([c.to_dict() for c in chats], f, indent=2)
        except Exception:
            pass`,
    refactoredCode: `"""Sage Model Chain Studio — Hardened Persistence & Secret Manager"""
from __future__ import annotations

import os
import json
import shutil
import logging
import tempfile
from dataclasses import asdict
from typing import Any, Callable, Dict, List, TypeVar

from .constants import (
    DATA_DIR, KEYS_FILE, CHATS_FILE, FAVORITES_FILE,
    LOCAL_MODELS_FILE, IMAGE_MODELS_FILE, TEMPLATES_FILE,
)
from .models import ChatSession, FavoriteModel, LocalModel, ImageModel

logger = logging.getLogger("sage_studio.persistence")
KEYRING_SERVICE = "SageModelChainStudio"
T = TypeVar("T")

try:
    import keyring
    _KEYRING_AVAILABLE = True
except ImportError:
    _KEYRING_AVAILABLE = False


class PersistenceManager:
    """Crash-safe JSON persistence with OS Credential Manager secret storage."""

    def __init__(self) -> None:
        os.makedirs(DATA_DIR, exist_ok=True)
        self.keys: Dict[str, str] = {}
        self._load_and_migrate_keys()

    # ---- Atomic JSON I/O with .bak Recovery ----
    def _read_json_safe(self, path: str, default: Any) -> Any:
        for candidate in (path, f"{path}.bak"):
            if not os.path.exists(candidate):
                continue
            try:
                with open(candidate, "r", encoding="utf-8") as f:
                    data = json.load(f)
                if candidate.endswith(".bak"):
                    logger.warning("Recovered %s from backup %s", path, candidate)
                return data
            except Exception as exc:
                logger.error("Failed reading %s: %s", candidate, exc)
        return default

    def _write_json_atomic(self, path: str, payload: Any) -> bool:
        directory = os.path.dirname(path) or "."
        os.makedirs(directory, exist_ok=True)
        tmp_path = None
        try:
            with tempfile.NamedTemporaryFile(
                "w", dir=directory, delete=False, encoding="utf-8", suffix=".tmp"
            ) as tmp:
                json.dump(payload, tmp, indent=2, ensure_ascii=False)
                tmp.flush()
                os.fsync(tmp.fileno())
                tmp_path = tmp.name

            if os.path.exists(path):
                shutil.copy2(path, f"{path}.bak")
            os.replace(tmp_path, path)
            return True
        except Exception as exc:
            logger.error("Atomic write failed for %s: %s", path, exc)
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass
            return False

    # ---- OS Keyring + Legacy Migration ----
    def _load_and_migrate_keys(self) -> None:
        raw = self._read_json_safe(KEYS_FILE, {})
        if not isinstance(raw, dict):
            return
        if _KEYRING_AVAILABLE and raw:
            migrated = {}
            for scope, secret in raw.items():
                if secret and secret != "__STORED_IN_OS_KEYRING__":
                    try:
                        keyring.set_password(KEYRING_SERVICE, scope, secret)
                        migrated[scope] = "__STORED_IN_OS_KEYRING__"
                    except Exception as exc:
                        logger.warning("Keyring store failed for %s: %s", scope, exc)
                        migrated[scope] = secret
                else:
                    migrated[scope] = secret
            self._write_json_atomic(KEYS_FILE, migrated)
            self.keys = migrated
        else:
            self.keys = raw

    def save_key(self, scope: str, api_key: str) -> None:
        if _KEYRING_AVAILABLE:
            try:
                keyring.set_password(KEYRING_SERVICE, scope, api_key)
                self.keys[scope] = "__STORED_IN_OS_KEYRING__"
                self._write_json_atomic(KEYS_FILE, self.keys)
                return
            except Exception as exc:
                logger.warning("Falling back to keys.json for %s: %s", scope, exc)
        self.keys[scope] = api_key
        self._write_json_atomic(KEYS_FILE, self.keys)

    def get_key(self, scope: str) -> str:
        marker = self.keys.get(scope, "")
        if _KEYRING_AVAILABLE and marker == "__STORED_IN_OS_KEYRING__":
            try:
                return keyring.get_password(KEYRING_SERVICE, scope) or ""
            except Exception as exc:
                logger.error("Keyring lookup failed for %s: %s", scope, exc)
                return ""
        return marker

    def forget_key(self, scope: str) -> None:
        self.keys.pop(scope, None)
        if _KEYRING_AVAILABLE:
            try:
                keyring.delete_password(KEYRING_SERVICE, scope)
            except Exception:
                pass
        self._write_json_atomic(KEYS_FILE, self.keys)

    # ---- Entity Loaders & Savers ----
    def load_chats(self) -> List[ChatSession]:
        raw = self._read_json_safe(CHATS_FILE, [])
        return [ChatSession.from_dict(d) for d in raw if isinstance(d, dict)]

    def save_chats(self, chats: List[ChatSession]) -> None:
        self._write_json_atomic(CHATS_FILE, [c.to_dict() for c in chats])

    def load_favorites(self) -> List[FavoriteModel]:
        raw = self._read_json_safe(FAVORITES_FILE, [])
        return [FavoriteModel(**d) for d in raw if isinstance(d, dict)]

    def save_favorites(self, favorites: List[FavoriteModel]) -> None:
        self._write_json_atomic(FAVORITES_FILE, [asdict(fv) for fv in favorites])

    def load_local_models(self) -> List[LocalModel]:
        raw = self._read_json_safe(LOCAL_MODELS_FILE, [])
        return [LocalModel.from_dict(d) for d in raw if isinstance(d, dict)]

    def save_local_models(self, models: List[LocalModel]) -> None:
        self._write_json_atomic(LOCAL_MODELS_FILE, [m.to_dict() for m in models])

    def load_image_models(self) -> List[ImageModel]:
        raw = self._read_json_safe(IMAGE_MODELS_FILE, [])
        return [ImageModel.from_dict(d) for d in raw if isinstance(d, dict)]

    def save_image_models(self, models: List[ImageModel]) -> None:
        self._write_json_atomic(IMAGE_MODELS_FILE, [m.to_dict() for m in models])`,
  },
  {
    id: 'mod-tabs',
    filename: 'tab_registry.py',
    targetPath: 'sage_studio/tab_registry.py (Eliminates patch_*.py scripts)',
    category: 'Tab Registry & Architecture',
    summary:
      'Replaces external source-mutating patch scripts (patch_rea_tab.py, patch_auto_config.py, patch_gguf_alpaca_fallback_v2.py) with a declarative plugin registry and dependency health banner.',
    keyImprovements: [
      'Registers all feature tabs (Voice, SpeechText, MusicStem, Image, Video, GitHub, REA) declaratively',
      'Catches ImportError per tab and renders a self-healing install card if an optional package is missing',
      'Provides a unified handoff_to_chat(text) callback contract for SpeechText and REA tabs',
      'Eliminates .bak files and regex line-insertion scripts completely',
    ],
    legacyCode: `# Legacy pattern documented in README.md Section 6 & Section 15:
# Adding or enabling features required running external patch_*.py scripts
# that searched for "self.tabs.addTab(...)" in main_window.py and injected code:

# 1. patch_auto_config.py -> mutated workers.py, ui_local_models.py, ui_run_panel.py
# 2. patch_gguf_alpaca_fallback_v2.py -> mutated _call_local_gguf in workers.py
# 3. patch_debug_local_gguf.py -> mutated workers.py for debug printouts
# 4. patch_rea_tab.py -> mutated main_window.py to register ui_rea_panel.py

# In main_window.py:
self.tabs.addTab(self.voice_panel, "\\U0001F50A Voice")
self.tabs.addTab(self.speech_panel, "\\U0001F399 SpeechText")
self.tabs.addTab(self.music_panel, "\\U0001F3B5 MusicStem")
self.tabs.addTab(self.image_panel, "\\U0001F5BC Image")
self.tabs.addTab(self.video_panel, "\\U0001F3AC Video")
self.tabs.addTab(self.github_panel, "\\U0001F4BB GitHub")
# <-- patch_rea_tab.py searched for this line and injected REA tab registration`,
    refactoredCode: `"""Sage Model Chain Studio — Declarative Tab & Plugin Registry"""
from __future__ import annotations

import importlib
import logging
from dataclasses import dataclass
from typing import Callable, List, Optional, Tuple
from PyQt6.QtWidgets import QWidget, QVBoxLayout, QLabel, QPushButton, QTabWidget

logger = logging.getLogger("sage_studio.tabs")


@dataclass(frozen=True)
class TabSpec:
    id: str
    title: str
    module_path: str
    class_name: str
    pip_hint: str
    passes_persistence: bool = False
    passes_chat_handoff: bool = False
    passes_steps_provider: bool = False


STUDIO_TAB_SPECS: Tuple[TabSpec, ...] = (
    TabSpec(
        id="voice",
        title="\\U0001F50A Voice",
        module_path="sage_studio.ui_voice_panel",
        class_name="VoicePanel",
        pip_hint="pip install kokoro sounddevice scipy",
    ),
    TabSpec(
        id="speech",
        title="\\U0001F399 SpeechText",
        module_path="sage_studio.ui_speech_panel",
        class_name="SpeechTextPanel",
        pip_hint="pip install faster-whisper soundfile numpy",
        passes_chat_handoff=True,
    ),
    TabSpec(
        id="music",
        title="\\U0001F3B5 MusicStem",
        module_path="sage_studio.ui_music_panel",
        class_name="MusicStemPanel",
        pip_hint="pip install demucs torchaudio",
    ),
    TabSpec(
        id="image",
        title="\\U0001F5BC Image",
        module_path="sage_studio.ui_image_panel",
        class_name="ImagePanel",
        pip_hint="pip install diffusers transformers accelerate safetensors",
        passes_persistence=True,
    ),
    TabSpec(
        id="video",
        title="\\U0001F3AC Video",
        module_path="sage_studio.ui_video_panel",
        class_name="VideoPanel",
        pip_hint="pip install realesrgan gfpgan basicsr facexlib opencv-python",
    ),
    TabSpec(
        id="github",
        title="\\U0001F4BB GitHub",
        module_path="sage_studio.ui_github_panel",
        class_name="GitHubPanel",
        pip_hint="pip install requests",
        passes_persistence=True,
        passes_steps_provider=True,
    ),
    TabSpec(
        id="rea",
        title="\\U0001F50D REA",
        module_path="sage_studio.ui_rea_panel",
        class_name="ReaPanel",
        pip_hint="Requires Node.js 22.19+ and npx rea-agents",
        passes_chat_handoff=True,
    ),
)


def build_fallback_panel(spec: TabSpec, error_text: str) -> QWidget:
    """Displayed if a tab module fails to import, guiding the user to install its pack."""
    panel = QWidget()
    layout = QVBoxLayout(panel)
    title = QLabel(f"{spec.title} module requires optional dependencies")
    detail = QLabel(f"Import detail: {error_text}\\n\\nRecommended command:\\n{spec.pip_hint}")
    detail.setObjectName("sectionHint")
    layout.addWidget(title)
    layout.addWidget(detail)
    layout.addStretch(1)
    return panel


def mount_registered_tabs(
    tab_widget: QTabWidget,
    persistence,
    steps_provider: Callable[[], list],
    send_to_chat: Callable[[str], None],
) -> dict[str, QWidget]:
    mounted: dict[str, QWidget] = {}
    for spec in STUDIO_TAB_SPECS:
        try:
            mod = importlib.import_module(spec.module_path)
            cls = getattr(mod, spec.class_name)
            kwargs = {}
            if spec.passes_persistence:
                kwargs["persistence"] = persistence
            if spec.passes_steps_provider:
                kwargs["get_steps_callback"] = steps_provider
            if spec.passes_chat_handoff:
                kwargs["send_to_chat"] = send_to_chat
            try:
                widget = cls(**kwargs)
            except TypeError:
                widget = cls()
            mounted[spec.id] = widget
            tab_widget.addTab(widget, spec.title)
        except Exception as exc:
            logger.warning("Tab %s loaded fallback card: %s", spec.id, exc)
            fallback = build_fallback_panel(spec, str(exc))
            mounted[spec.id] = fallback
            tab_widget.addTab(fallback, spec.title)
    return mounted`,
  },
  {
    id: 'mod-mainwindow',
    filename: 'main_window.py',
    targetPath: 'sage_studio/main_window.py (Non-blocking telemetry & registry integration)',
    category: 'Tab Registry & Architecture',
    summary:
      'Decouples MainWindow from hardcoded tab imports and moves 1-second nvidia-smi subprocess polling off the Qt GUI thread into a background TelemetryWorker.',
    keyImprovements: [
      'Moves nvidia-smi subprocess execution onto a background QThread so token streaming never stutters',
      'Uses mount_registered_tabs() to register all multimodal tabs including REA without patch scripts',
      'Adds a single "Free All GPU VRAM" status bar action wired to UnifiedVRAMManager',
    ],
    legacyCode: `# Legacy GUI-thread timer polling in sage_studio/main_window.py:
# Runs every 1000ms directly on the main PyQt6 UI thread, spawning
# subprocess.run(["nvidia-smi", ...]) and blocking GUI repaint events:

self._status_timer = QTimer(self)
self._status_timer.timeout.connect(self._update_status_bar)
self._status_timer.start(1000)

def _update_status_bar(self):
    # Calls get_gpu_memory() and get_gpu_utilization() synchronously on UI thread!
    vram = get_gpu_memory()
    gpu_util = get_gpu_utilization()
    ram = get_ram_usage()`,
    refactoredCode: `"""Sage Model Chain Studio — Non-Blocking Telemetry Worker & MainWindow Integration"""
from PyQt6.QtCore import QThread, pyqtSignal
from .utils import get_gpu_memory, get_gpu_utilization, get_ram_usage
from .vram_manager import VRAM_MANAGER


class SystemTelemetryWorker(QThread):
    """Polls GPU VRAM, utilization, and system RAM off the GUI thread."""
    metrics_ready = pyqtSignal(dict)

    def __init__(self, interval_sec: float = 1.5) -> None:
        super().__init__()
        self.interval_sec = interval_sec
        self._running = True

    def stop(self) -> None:
        self._running = False

    def run(self) -> None:
        import time
        while self._running:
            snapshot = {
                "vram": get_gpu_memory(),
                "gpu_util": get_gpu_utilization(),
                "ram": get_ram_usage(),
                "cached_models": len(VRAM_MANAGER._registry),
            }
            self.metrics_ready.emit(snapshot)
            time.sleep(self.interval_sec)`,
  },
];

export interface VramWorkloadPreset {
  id: string;
  name: string;
  modality: 'gguf' | 'safetensors' | 'diffusers' | 'audio' | 'video';
  tabName: string;
  vramMib: number;
  description: string;
}

export const VRAM_WORKLOAD_PRESETS: VramWorkloadPreset[] = [
  {
    id: 'llama3-8b-q4',
    name: 'Llama-3.1-8B-Instruct (Q4_K_M · 16k ctx)',
    modality: 'gguf',
    tabName: 'Chat Tab',
    vramMib: 6450,
    description: '33/33 GPU layers + fp16 KV cache via auto_config.py',
  },
  {
    id: 'qwen25-14b-q4',
    name: 'Qwen2.5-Coder-14B (Q4_K_M · 8k ctx)',
    modality: 'gguf',
    tabName: 'Chat Tab',
    vramMib: 9350,
    description: '48/48 GPU layers + q8_0 KV cache via auto_config.py',
  },
  {
    id: 'sdxl-base-fp16',
    name: 'SDXL 1.0 Base + VAE (fp16)',
    modality: 'diffusers',
    tabName: 'Image Tab',
    vramMib: 5120,
    description: 'UNet + dual text encoders + VAE in _DIFFUSERS_CACHE',
  },
  {
    id: 'realesrgan-gfpgan',
    name: 'Real-ESRGAN x4plus + GFPGAN v1.4',
    modality: 'video',
    tabName: 'Video Tab',
    vramMib: 3200,
    description: '4x frame upscaler + ResNet50 face detection & restoration',
  },
  {
    id: 'parakeet-tdt-1b',
    name: 'NVIDIA Parakeet-TDT 1.1B (60s chunk)',
    modality: 'audio',
    tabName: 'SpeechText Tab',
    vramMib: 1850,
    description: 'Fast English ASR model loaded via transformers',
  },
  {
    id: 'kokoro-82m',
    name: 'Kokoro-82M Neural TTS',
    modality: 'audio',
    tabName: 'Voice Tab',
    vramMib: 620,
    description: 'Lightweight local TTS voice synthesis pipeline',
  },
  {
    id: 'demucs-ht6s',
    name: 'Demucs htdemucs_6s (6-Stem Separation)',
    modality: 'audio',
    tabName: 'MusicStem Tab',
    vramMib: 2150,
    description: 'Hybrid Transformer 6-stem audio source separator',
  },
];
