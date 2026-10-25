# Sage Model Chain Studio — Architectural Audit & First-Install Refactoring Workbench

An interactive engineering audit, code refactoring workbench, and automated first-install setup generator designed specifically for the `Sage222/SageModelChainStudio` PyQt6 desktop application. It provides side-by-side Python code diffs, interactive VRAM allocation modeling, and downloadable drop-in replacements plus a one-click Windows/CUDA bootstrapper so a fresh machine can be set up without manual DLL copying or patch scripts.

### User Review & Critical Decisions

> [!IMPORTANT]
> The plan below incorporates your confirmed priorities from our review of `Sage222/SageModelChainStudio`. Review the architectural changes and first-install automation strategy below and click **Proceed** to build the interactive workbench and downloadable Python refactoring bundle.

- **Confirmed Direction**: Interactive PyQt6 Repo Audit & Refactoring Workbench with side-by-side diffs and downloadable drop-in Python modules.
- **Confirmed Core Refactorings**:
  1. **Unified Cross-Modal VRAM Manager (`vram_manager.py`)**: Replaces fragmented `_GGUF_CACHE`, `_TRANSFORMERS_CACHE`, and `_DIFFUSERS_CACHE` dictionaries with a single thread-safe LRU/priority GPU memory coordinator across Chat (GGUF/Safetensors), Image (Diffusers), Audio (Kokoro/Parakeet/Whisper/Demucs), and Video (Real-ESRGAN/GFPGAN).
  2. **Declarative Tab & Plugin Registry (`tab_registry.py`)**: Eliminates manual `patch_*.py` file-mutation scripts (`patch_rea_tab.py`, `patch_auto_config.py`, `patch_gguf_alpaca_fallback_v2.py`) by introducing a clean plugin registration contract in `MainWindow` with automatic dependency probing and graceful fallback banners.
  3. **Hardened Persistence & Secret Storage (`persistence.py`)**: Upgrades `PersistenceManager` to store API keys via OS `keyring` (Windows Credential Manager) with a transparent fallback, atomic write-temp-and-rename (`os.replace`) to prevent corrupted `chats.json` on crash, and structured logging in place of silent `except Exception: pass` blocks.
- **Confirmed Primary Delivery Goal — Ease of First-Time Setup**: Includes an interactive **First-Install Bootstrapper & Setup Builder** that generates a turnkey `setup_sage_studio.py` + `pyproject.toml` + `launch_sage.bat` bundle. This automatically detects the user's NVIDIA driver CUDA version via `nvidia-smi`, installs matching `torch` and `llama-cpp-python` CUDA wheels, auto-links `cudart64_12.dll` / `cublas64_12.dll` next to `llama.dll` (eliminating manual DLL copying), and applies the `basicsr`/`torchvision` compatibility shim automatically.

---

### 1. Overview & Core Concept

- **What It Does**: Serves as both a comprehensive interactive code review of `Sage222/SageModelChainStudio` and a practical generator for drop-in refactored Python files and a zero-friction first-install setup script.
- **Target Audience / Persona**: The maintainer and end-users of `SageModelChainStudio` setting up or upgrading the PyQt6 studio on Windows/Linux machines with NVIDIA GPUs (such as the 12 GB RTX 4070 Ti target profile).
- **Key Value**: Turns a 10-step manual installation and brittle `patch_*.py` workflow into a single automated bootstrapper (`python setup_sage_studio.py`), while resolving the top stability risks in the codebase (cross-tab CUDA out-of-memory crashes, silent JSON corruption, and plaintext API keys).

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **First-Install Setup Configurator (Hero Workflow)**: Users select their hardware profile (e.g., NVIDIA RTX 12 GB / 16 GB / 24 GB or CPU-only), CUDA toolkit tier (`cu124`, `cu121`, `cu118`), and desired optional feature packs (Core Chat + GGUF, Image Diffusers, Video Real-ESRGAN/GFPGAN, Speech Parakeet/Whisper, Music Demucs, REA CLI). The workbench dynamically generates a customized, downloadable `setup_sage_studio.py` bootstrapper, `pyproject.toml`, and `launch_sage.bat` launcher, complete with an interactive dry-run terminal preview showing every step it performs (driver check, wheel index selection, automatic CUDA DLL bridging, and `basicsr` patching).
  2. **Interactive Repository Audit Matrix**: Users browse findings across the actual modules of `Sage222/SageModelChainStudio`, filtering by severity (`Critical`, `Architectural`, `Setup & DX`) or subsystem (`VRAM & Workers`, `Persistence & Security`, `Tab Registry`, `Packaging`). Clicking any finding opens the exact code location, root-cause explanation, and measurable reliability gain.
  3. **Side-by-Side Refactoring Diff Inspector & Exporter**: Users inspect before-and-after code comparisons for each core refactoring (`vram_manager.py`, `persistence.py`, `tab_registry.py`, `workers.py`, `main_window.py`) with syntax highlighting, explanations of every change, and one-click download of individual `.py` files or a complete drop-in bundle.
  4. **Cross-Modal VRAM Budget Simulator**: An interactive hardware simulator modeled on `auto_config.py` where users test switching between a loaded GGUF model (e.g., 8B Q4_K_M), SDXL/FLUX image pipeline, and Whisper/Kokoro workers on a 12 GB GPU—comparing the legacy fragmented cache behavior (which triggers CUDA OOM) against the new Unified VRAM Coordinator's automatic eviction and `target_free_mib` reservation.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: High-craft Developer & Hardware Engineering Console (`references/3_saas_dashboard.md`) with flat single-elevation surfaces, crisp 1px structural borders, and zero decorative clutter.
  - *Color Palette & Mood*: Deep slate neutral canvas (`#0F172A` background, `#1E293B` structural surfaces, `#334155` hairline dividers) representing 90% of the viewport, paired with high-contrast alabaster text (`#F8FAFC`), muted slate secondary copy (`#94A3B8`), and a disciplined 10% accent budget using emerald (`#16A34A` for verified fixes/nominal VRAM), amber (`#D97706` for warnings/VRAM pressure), and crisp indigo (`#6366F1` for primary actions).
  - *Typography & Hierarchy*: `Plus Jakarta Sans` for display headings and navigation structure, `Public Sans` for dense technical prose, and `JetBrains Mono` with `font-variant-numeric: tabular-nums` for all code diffs, memory offsets (MiB/GB), and audit metrics.
  - *Component Styling & Layout*: Full-viewport 1440px desktop layout following the strict 3-zone Top Bar Contract (single-line brand wordmark on the left, 4 single-line workspace navigation links in the center, and 1 primary `"Download Full Refactoring Bundle"` action button on the right). All metadata (file sizes, line counts, severity labels, VRAM figures) uses clean unboxed typography separated by `·` with zero static pills.
- **Interactive Feedback & Motion**: Instantaneous tab switching and diff toggling ($\le 150\text{ms}$ opacity/transform transitions), interactive copy-to-clipboard feedback with checkmarks, and live recalculation of VRAM bar allocations as model combinations are toggled.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Self-Contained Python Bootstrapper (`setup_sage_studio.py`) vs. Plain `requirements.txt`**
  - *Chosen Approach*: Generate both a clean `pyproject.toml` (with optional extras like `[gguf]`, `[vision]`, `[audio]`) AND a zero-dependency standard-library `setup_sage_studio.py` script.
  - *Why*: As noted in Section 4.2 and Section 13 of your README, standard `pip install -r requirements.txt` silently pulls CPU-only builds of `torch` and `llama-cpp-python` from PyPI, fails to copy `cudart64_12.dll` / `cublas64_12.dll` next to `llama.dll` on Windows, and breaks `basicsr` against modern `torchvision.transforms.functional_tensor`. A standard-library Python setup script automates all four steps reliably in one command.
  - *Alternatives Considered*: Batch-only `.bat` scripts (harder to parse `nvidia-smi` versions and locate `site-packages/nvidia/cublas/bin` paths reliably across venvs) or Docker (adds WSL2/container overhead on Windows desktop).

- **Decision 2: Unified `VRAMManager` Singleton vs. Separate Per-Tab Unload Functions**
  - *Chosen Approach*: Consolidate `_GGUF_CACHE`, `_TRANSFORMERS_CACHE`, and `_DIFFUSERS_CACHE` into a thread-safe `VRAMManager` with registered eviction hooks and automatic pre-load VRAM budgeting.
  - *Why*: Currently, `unload_all_local_models()` in `utils.py` only clears LLM caches while `unload_all_image_models()` in `workers.py` only clears Diffusers pipelines. When a user runs a chain in the Chat tab and then generates an image in the Image tab or upscales in the Video tab, both models compete for the 12 GB VRAM pool. A unified coordinator automatically evicts idle cross-modal pipelines when free VRAM drops below `target_free_mib()`.
  - *Alternatives Considered*: Forcing users to click manual "Unload" buttons in each tab (error-prone and interrupts multi-modal workflows).

- **Decision 3: Declarative Plugin Tab Registry vs. `patch_*.py` Scripts**
  - *Chosen Approach*: Replace regex/line-insertion patch scripts (`patch_rea_tab.py`, `patch_auto_config.py`, `patch_gguf_alpaca_fallback_v2.py`) with a declarative `TAB_SPECS` registry and feature flags in config.
  - *Why*: Line-insertion patch scripts break whenever `main_window.py` or `workers.py` is edited, creating backup file clutter and confusing new users during first install. Baking the Alpaca fallback, auto-config hooks, and modular tab loader directly into core with clean availability checks makes the repo work out of the box on `git clone`.
  - *Alternatives Considered*: Keeping external patch scripts with better documentation (still brittle and requires manual post-clone steps).

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

- **Architecture & Component Diagram**:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                     Top Navigation Bar (3-Zone Contract)                     │
│  Sage Studio Audit   —   [Setup Builder · Audit Matrix · Code Diffs · VRAM]  │
│                                              [Download Refactoring Bundle]   │
└──────────────────────────────────────┬───────────────────────────────────────┘
                                       │
       ┌───────────────────────────────┼───────────────────────────────┐
       ▼                               ▼                               ▼
┌─────────────────────┐   ┌─────────────────────────┐   ┌──────────────────────┐
│ First-Install Setup │   │ Audit & Diff Inspector  │   │ Cross-Modal VRAM     │
│ Configurator        │   │ Workbench               │   │ Budget Simulator     │
├─────────────────────┤   ├─────────────────────────┤   ├──────────────────────┤
│ • GPU/CUDA Selector │   │ • Subsystem Filter Bar  │   │ • 12GB / 16GB / 24GB │
│ • Feature Pack      │   │ • Issue Table (Tabular) │   │   Hardware Profiles  │
│   Toggles (GGUF,    │   │ • Side-by-Side Diff     │   │ • Legacy vs Unified  │
│   Vision, Audio)    │   │   Viewer (Before/After) │   │   VRAM Coordinator   │
│ • Live Dry-Run      │   │ • Single-File Copy &    │   │ • Auto-Eviction Log  │
│   Installer Preview │   │   .py Module Download   │   │   & Reserve Slider   │
└──────────┬──────────┘   └────────────┬────────────┘   └──────────┬───────────┘
           │                           │                           │
           └───────────────────────────┼───────────────────────────┘
                                       ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                Client-Side Code & Bundle Synthesizer Engine                  │
│  • Generates customized `setup_sage_studio.py` & `pyproject.toml`            │
│  • Packages drop-in `vram_manager.py`, `persistence.py`, `tab_registry.py`   │
│  • Produces unified `.patch` / multi-file archive for immediate repo use     │
└──────────────────────────────────────────────────────────────────────────────┘
```

- **Data Model & State**:
  - `AuditFinding`: `{ id, title, moduleName, lineRange, category, severity, currentBehavior, recommendedFix, impactSummary, diffId }`
  - `RefactoredModule`: `{ id, filename, targetPath, summary, legacyCode, refactoredCode, highlights[], dependencies[] }`
  - `SetupConfigState`: `{ osTarget: 'windows' | 'linux', cudaVersion: 'cu124' | 'cu121' | 'cpu', gpuVramGb: number, featurePacks: string[], autoDllBridge: boolean, applyBasicsrFix: boolean, createDesktopShortcut: boolean }`
  - `VramSimulationState`: `{ totalVramMib: number, targetFreeMib: number, mode: 'legacy_separate' | 'unified_manager', activeWorkloads: WorkloadItem[], evictionLog: string[] }`

- **Interactive Component & State Mapping**:
  - **Setup Builder Controls**: Toggling any feature pack (`GGUF CUDA`, `Diffusers Image`, `Real-ESRGAN/GFPGAN Video`, `Parakeet/Whisper Speech`, `Demucs Music`, `REA CLI`) or CUDA version immediately updates the generated `setup_sage_studio.py` script, `pyproject.toml` optional-dependencies table, estimated disk footprint, and dry-run step list. Clicking `"Download Setup Script"` or `"Copy Command"` exports the exact artifact.
  - **Audit Matrix & Diff Viewer**: Filtering by category or searching by keyword updates the audit table in real time. Selecting any row loads the corresponding module (`persistence.py`, `workers.py`, `auto_config.py`, `main_window.py`, `utils.py`) into the side-by-side or unified diff viewer with toggleable inline annotations and a `"Download .py File"` action.
  - **VRAM Coordinator Simulator**: Clicking to load workloads across tabs (e.g., loading a `7.6 GB` GGUF model in Chat, then triggering a `4.8 GB` SDXL pipeline in Image, then `1.4 GB` Whisper in SpeechText) visually demonstrates how the legacy separate caches exceed 12,288 MiB and fault, whereas switching to `Unified VRAMManager` automatically evicts the least-recently-used non-pinned pipeline, logs the eviction event, and keeps free VRAM above `target_free_mib` (1,536 MiB).
