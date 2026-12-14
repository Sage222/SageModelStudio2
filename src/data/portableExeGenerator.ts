export interface PortableExeConfig {
  exeName: string;
  portableFolderName: string;
  pythonVersion: '3.11.9' | '3.11.10';
  cudaTier: 'cu124' | 'cu121' | 'auto_detect';
  bundlePortableFfmpeg: boolean;
  bundlePortableNodeForRea: boolean;
  embedRepoSnapshot: 'github_zip' | 'local_payload';
  portableDataDir: boolean;
  includeFeaturePacks: string[];
}

export function generateAddLogTabPy(cfg: PortableExeConfig): string {
  const dir = cfg.portableFolderName;
  return `#!/usr/bin/env python3
"""
Sage Model Chain Studio — "📋 Log" Tab + Settings "Delete All User Data" Installer (add_log_tab.py)
Upgrades your installed "${dir}" studio with:
  1. Dedicated "📋 Log" tab capturing live stdout/stderr, worker logs, Python logging,
     uncaught thread/GUI exceptions, QMessageBox popups, and 1-click System Diagnostics.
  2. "🧹 Data Management & Factory Reset" section inside the "⚙️ Settings" tab with a
     "🗑️ Delete All User Data" button that resets the studio back to its first-installed
     state (deleting logs, generated images, TTS audio, upscaled videos, music stems,
     speech recordings, REA reports, temp files, chat history, favorites, templates,
     and API keys) while strictly PRESERVING all downloaded AI models (GGUF, Diffusers,
     Kokoro, Parakeet, Whisper, Demucs, Real-ESRGAN) and portable Python/FFmpeg dependencies.

Run from the folder containing "${dir}":
    python add_log_tab.py
"""

import os
import sys
from pathlib import Path

PORTABLE_FOLDER_NAME = "${dir}"

UI_LOG_PANEL_LINES = [
    '"""Sage Model Chain Studio -- Live Debug Log Tab & Settings User Data Reset"""',
    "import datetime",
    "import io",
    "import json",
    "import logging",
    "import os",
    "import platform",
    "import shutil",
    "import subprocess",
    "import sys",
    "import threading",
    "import traceback",
    "import warnings",
    "from pathlib import Path",
    "",
    "from PyQt6.QtCore import QObject, Qt, QTimer, pyqtSignal",
    "from PyQt6.QtGui import QFont, QTextCursor",
    "from PyQt6.QtWidgets import (",
    "    QApplication,",
    "    QCheckBox,",
    "    QComboBox,",
    "    QGroupBox,",
    "    QHBoxLayout,",
    "    QLabel,",
    "    QLineEdit,",
    "    QMessageBox,",
    "    QPlainTextEdit,",
    "    QPushButton,",
    "    QVBoxLayout,",
    "    QWidget,",
    ")",
    "",
    "_NL = chr(10)",
    "_CR = chr(13)",
    "",
    "",
    "def _resolve_portable_user_dir() -> Path:",
    "    portable_root = Path(sys.executable).resolve().parent.parent",
    "    return Path(os.environ.get('SAGE_USER_DIR', str(portable_root / 'user')))",
    "",
    "",
    "def _format_bytes(num_bytes: int) -> str:",
    "    val = float(max(0, num_bytes))",
    "    for unit in ('B', 'KB', 'MB', 'GB'):",
    "        if val < 1024.0 or unit == 'GB':",
    "            return f'{val:.1f} {unit}' if unit != 'B' else f'{int(val)} B'",
    "        val /= 1024.0",
    "    return f'{val:.1f} GB'",
    "",
    "",
    "class _LogBridge(QObject):",
    "    line_emitted = pyqtSignal(str, str)  # level, message",
    "",
    "",
    "class _TeeStream(io.TextIOBase):",
    '    """Tees stdout/stderr writes to both the original stream/log file and the Qt Log tab."""',
    "",
    "    def __init__(self, orig_stream, bridge: _LogBridge, level: str, log_file_path: str):",
    "        super().__init__()",
    "        self._orig = orig_stream",
    "        self._bridge = bridge",
    "        self._level = level",
    "        self._log_file_path = log_file_path",
    "        self._buf = ''",
    "        self._lock = threading.Lock()",
    "",
    "    def write(self, s: str) -> int:",
    "        if not isinstance(s, str):",
    "            s = str(s)",
    "        if not s:",
    "            return 0",
    "        try:",
    "            if self._orig is not None and hasattr(self._orig, 'write'):",
    "                self._orig.write(s)",
    "                if hasattr(self._orig, 'flush'):",
    "                    self._orig.flush()",
    "        except Exception:",
    "            pass",
    "        with self._lock:",
    "            self._buf += s",
    "            while _NL in self._buf:",
    "                line, self._buf = self._buf.split(_NL, 1)",
    "                clean = line.rstrip(_CR)",
    "                if clean.strip():",
    "                    try:",
    "                        self._bridge.line_emitted.emit(self._level, clean)",
    "                    except Exception:",
    "                        pass",
    "        return len(s)",
    "",
    "    def flush(self) -> None:",
    "        try:",
    "            if self._orig is not None and hasattr(self._orig, 'flush'):",
    "                self._orig.flush()",
    "        except Exception:",
    "            pass",
    "",
    "    @property",
    "    def encoding(self) -> str:",
    "        return getattr(self._orig, 'encoding', 'utf-8') or 'utf-8'",
    "",
    "    def isatty(self) -> bool:",
    "        return False",
    "",
    "",
    "class _QtLoggingHandler(logging.Handler):",
    "    def __init__(self, bridge: _LogBridge):",
    "        super().__init__()",
    "        self._bridge = bridge",
    "        self.setFormatter(logging.Formatter('[%(name)s] %(message)s'))",
    "",
    "    def emit(self, record: logging.LogRecord) -> None:",
    "        try:",
    "            msg = self.format(record)",
    "            lvl = record.levelname.upper()",
    "            self._bridge.line_emitted.emit(lvl, msg)",
    "        except Exception:",
    "            pass",
    "",
    "",
    "class DataResetWidget(QGroupBox):",
    '    """Settings tab widget that deletes all user data while preserving downloaded models & dependencies."""',
    "",
    "    def __init__(self, main_window=None):",
    "        super().__init__('🧹 Data Management & Factory Reset (Preserves Downloaded Models & Dependencies)')",
    "        self.main_window = main_window",
    "        self._build_ui()",
    "        self.refresh_usage_summary()",
    "",
    "    def _build_ui(self) -> None:",
    "        layout = QVBoxLayout(self)",
    "        desc = QLabel(_NL.join([",
    "            'Reset Sage Studio back to its first-installed state by deleting all user data: '",
    "            'Chat history, Favorites, Prompt Templates, Saved API Keys, Voice settings, Runtime Logs, '",
    "            'Temp files, and all generated outputs (Images, TTS Audio, Upscaled Videos, Music Stems, '",
    "            'Speech Recordings, REA Reports).',",
    "            '✔ Downloaded AI models (GGUF, Safetensors/Diffusers, Kokoro, Parakeet, Whisper, Demucs, '",
    "            'Real-ESRGAN) and portable Python/FFmpeg dependencies are NEVER deleted.',",
    "        ]))",
    '        desc.setObjectName("sectionHint")',
    "        desc.setWordWrap(True)",
    "        layout.addWidget(desc)",
    "",
    "        btn_row = QHBoxLayout()",
    "        self.delete_btn = QPushButton('🗑️ Delete All User Data')",
    '        self.delete_btn.setObjectName("danger")',
    "        self.delete_btn.setToolTip(",
    "            'Deletes all chats, generated media, settings, and logs while keeping all downloaded models.'",
    "        )",
    "        self.delete_btn.clicked.connect(self.confirm_and_delete_user_data)",
    "        btn_row.addWidget(self.delete_btn)",
    "",
    "        self.open_user_btn = QPushButton('📂 Open User Data Folder')",
    "        self.open_user_btn.clicked.connect(self._open_user_folder)",
    "        btn_row.addWidget(self.open_user_btn)",
    "",
    "        self.refresh_btn = QPushButton('🔄 Refresh Size')",
    "        self.refresh_btn.clicked.connect(self.refresh_usage_summary)",
    "        btn_row.addWidget(self.refresh_btn)",
    "",
    "        self.status_lbl = QLabel('')",
    '        self.status_lbl.setObjectName("sectionHint")',
    "        btn_row.addWidget(self.status_lbl, 1)",
    "        layout.addLayout(btn_row)",
    "",
    "    def _get_target_paths(self):",
    "        user_dir = _resolve_portable_user_dir()",
    "        outputs_dir = user_dir / 'outputs'",
    "        settings_dir = user_dir / 'settings'",
    "        cache_dir = user_dir / 'cache'",
    "        temp_dir = cache_dir / 'temp'",
    "        log_file = cache_dir / 'studio_runtime.log'",
    "",
    "        output_subdirs = [",
    "            outputs_dir / 'images',",
    "            outputs_dir / 'audio_tts',",
    "            outputs_dir / 'video_upscaled',",
    "            outputs_dir / 'music_stems',",
    "            outputs_dir / 'speech_recordings',",
    "            outputs_dir / 'rea_reports',",
    "        ]",
    "        settings_files = [",
    "            settings_dir / 'chats.json',",
    "            settings_dir / 'favorites.json',",
    "            settings_dir / 'api_keys.json',",
    "            settings_dir / 'voice_settings.json',",
    "            settings_dir / 'prompt_templates.json',",
    "            settings_dir / 'window_state.json',",
    "        ]",
    "        return user_dir, outputs_dir, output_subdirs, settings_dir, settings_files, temp_dir, log_file",
    "",
    "    def refresh_usage_summary(self) -> None:",
    "        try:",
    "            user_dir, outputs_dir, _, _, settings_files, temp_dir, log_file = self._get_target_paths()",
    "            total_bytes = 0",
    "            file_count = 0",
    "            for folder in (outputs_dir, temp_dir):",
    "                if folder.exists():",
    "                    for root, _, files in os.walk(folder):",
    "                        for fn in files:",
    "                            fp = Path(root) / fn",
    "                            try:",
    "                                total_bytes += fp.stat().st_size",
    "                                file_count += 1",
    "                            except OSError:",
    "                                pass",
    "            for sf in settings_files:",
    "                if sf.exists():",
    "                    try:",
    "                        total_bytes += sf.stat().st_size",
    "                        file_count += 1",
    "                    except OSError:",
    "                        pass",
    "            if log_file.exists():",
    "                try:",
    "                    total_bytes += log_file.stat().st_size",
    "                    file_count += 1",
    "                except OSError:",
    "                    pass",
    "            self.status_lbl.setText(",
    "                f'Current user data (outputs, chats, logs, temp): {file_count} files ({_format_bytes(total_bytes)})'",
    "            )",
    "        except Exception:",
    "            self.status_lbl.setText('')",
    "",
    "    def _open_user_folder(self) -> None:",
    "        user_dir = _resolve_portable_user_dir()",
    "        user_dir.mkdir(parents=True, exist_ok=True)",
    "        try:",
    "            if sys.platform == 'win32':",
    "                os.startfile(str(user_dir))",
    "            else:",
    "                subprocess.Popen(['xdg-open', str(user_dir)])",
    "        except Exception as e:",
    "            QMessageBox.warning(self, 'Open Folder', f'Could not open {user_dir}: {e}')",
    "",
    "    def confirm_and_delete_user_data(self) -> None:",
    "        user_dir = _resolve_portable_user_dir()",
    "        msg = _NL.join([",
    "            'Are you sure you want to delete all user data and reset Sage Studio to its first-installed state?',",
    "            '',",
    "            'WILL BE DELETED:',",
    "            '  • All Chat History & Sessions (chats.json)',",
    "            '  • Favorites, Prompt Templates, Saved API Keys & Voice Settings',",
    "            '  • Generated Images (user/outputs/images)',",
    "            '  • Synthesized TTS Audio (user/outputs/audio_tts)',",
    "            '  • Upscaled Videos (user/outputs/video_upscaled)',",
    "            '  • Separated Music Stems (user/outputs/music_stems)',",
    "            '  • Speech Recordings & REA Reports',",
    "            '  • Runtime Logs (studio_runtime.log) & Temp files',",
    "            '',",
    "            'WILL BE KEPT (NEVER DELETED):',",
    "            '  • Local GGUF & Diffusers Image Models (user/inputs/models_gguf & models_image)',",
    "            '  • All Downloaded AI Weights (hf_hub, torch, realesrgan_weights, whisper_models)',",
    "            '  • Portable Python, CUDA libraries & FFmpeg binaries',",
    "        ])",
    "        reply = QMessageBox.question(",
    "            self,",
    "            'Delete All User Data — Confirm Factory Reset',",
    "            msg,",
    "            QMessageBox.StandardButton.Yes | QMessageBox.StandardButton.No,",
    "            QMessageBox.StandardButton.No,",
    "        )",
    "        if reply != QMessageBox.StandardButton.Yes:",
    "            return",
    "",
    "        deleted_files, freed_bytes = self._execute_reset()",
    "        self.refresh_usage_summary()",
    "        self.status_lbl.setText(",
    "            f'Reset complete: removed {deleted_files} files ({_format_bytes(freed_bytes)} freed). Models preserved.'",
    "        )",
    "        QMessageBox.information(",
    "            self,",
    "            'User Data Deleted',",
    "            _NL.join([",
    "                'Sage Studio has been reset to its first-installed state.',",
    "                '',",
    "                f'• Removed {deleted_files} user files ({_format_bytes(freed_bytes)} freed)',",
    "                f'• All downloaded AI models and dependencies in {user_dir.parent.name} were preserved.',",
    "            ]),",
    "        )",
    "",
    "    def _execute_reset(self) -> tuple[int, int]:",
    "        user_dir, outputs_dir, output_subdirs, settings_dir, settings_files, temp_dir, log_file = (",
    "            self._get_target_paths()",
    "        )",
    "        deleted_files = 0",
    "        freed_bytes = 0",
    "",
    "        def _wipe_directory_contents(target_dir: Path) -> None:",
    "            nonlocal deleted_files, freed_bytes",
    "            if not target_dir.exists():",
    "                return",
    "            for item in list(target_dir.iterdir()):",
    "                try:",
    "                    if item.is_file() or item.is_symlink():",
    "                        sz = item.stat().st_size if item.exists() else 0",
    "                        item.unlink()",
    "                        deleted_files += 1",
    "                        freed_bytes += sz",
    "                    elif item.is_dir():",
    "                        for root, _, files in os.walk(item):",
    "                            for fn in files:",
    "                                fp = Path(root) / fn",
    "                                try:",
    "                                    freed_bytes += fp.stat().st_size",
    "                                    deleted_files += 1",
    "                                except OSError:",
    "                                    pass",
    "                        shutil.rmtree(item, ignore_errors=True)",
    "                except OSError:",
    "                    pass",
    "",
    "        # 1. Clear all generated outputs in user/outputs/ and recreate standard subfolders",
    "        _wipe_directory_contents(outputs_dir)",
    "        for sd in output_subdirs:",
    "            sd.mkdir(parents=True, exist_ok=True)",
    "",
    "        # 2. Clear user/cache/temp/ (leaving hf_hub, torch, realesrgan_weights, whisper_models, pip_cache untouched!)",
    "        _wipe_directory_contents(temp_dir)",
    "        temp_dir.mkdir(parents=True, exist_ok=True)",
    "",
    "        # 3. Also clean any legacy app/sage_studio/sage_data outputs if present",
    "        app_sage_data = Path(__file__).resolve().parent / 'sage_data'",
    "        if app_sage_data.exists():",
    "            for legacy_sub in ('audio', 'generated_images', 'recordings'):",
    "                _wipe_directory_contents(app_sage_data / legacy_sub)",
    "            for legacy_json in ('chats.json', 'favorites.json', 'api_keys.json', 'voice_settings.json', 'prompt_templates.json', 'window_state.json'):",
    "                lj = app_sage_data / legacy_json",
    "                if lj.exists():",
    "                    try:",
    "                        freed_bytes += lj.stat().st_size",
    "                        lj.unlink()",
    "                        deleted_files += 1",
    "                    except OSError:",
    "                        pass",
    "",
    "        # 4. Delete user settings JSON files (preserving local_models.json & image_models.json)",
    "        for sf in settings_files:",
    "            if sf.exists():",
    "                try:",
    "                    freed_bytes += sf.stat().st_size",
    "                    sf.unlink()",
    "                    deleted_files += 1",
    "                except OSError:",
    "                    pass",
    "",
    "        # Prune any missing-file entries from local_models.json & image_models.json while keeping existing models",
    "        for model_json in (settings_dir / 'local_models.json', settings_dir / 'image_models.json'):",
    "            if model_json.exists():",
    "                try:",
    "                    entries = json.loads(model_json.read_text(encoding='utf-8'))",
    "                    if isinstance(entries, list):",
    "                        valid = [e for e in entries if isinstance(e, dict) and e.get('path') and os.path.exists(e['path'])]",
    "                        model_json.write_text(json.dumps(valid, indent=2), encoding='utf-8')",
    "                except Exception:",
    "                    pass",
    "",
    "        # 5. Truncate runtime log file",
    "        if log_file.exists():",
    "            try:",
    "                freed_bytes += log_file.stat().st_size",
    "                deleted_files += 1",
    "                with open(log_file, 'w', encoding='utf-8') as f:",
    "                    f.truncate(0)",
    "            except OSError:",
    "                pass",
    "",
    "        # 6. Reset live in-memory MainWindow & all child panels back to fresh install state",
    "        self._reset_live_ui_state()",
    "        return deleted_files, freed_bytes",
    "",
    "    def _reset_live_ui_state(self) -> None:",
    "        mw = self.main_window",
    "        if mw is None:",
    "            return",
    "",
    "        # Reset PersistenceManager keys",
    "        try:",
    "            if hasattr(mw, 'persistence'):",
    "                mw.persistence.keys = {}",
    "        except Exception:",
    "            pass",
    "",
    "        # Reset ModelBrowserPanel API key field",
    "        try:",
    "            if hasattr(mw, 'browser_panel') and hasattr(mw.browser_panel, 'key_edit'):",
    "                mw.browser_panel.key_edit.clear()",
    "        except Exception:",
    "            pass",
    "",
    "        # Reset Favorites",
    "        try:",
    "            if hasattr(mw, 'favorites_panel'):",
    "                mw.favorites_panel.favorites = []",
    "                if hasattr(mw.favorites_panel, '_refresh_list'):",
    "                    mw.favorites_panel._refresh_list()",
    "                elif hasattr(mw.favorites_panel, 'list_widget'):",
    "                    mw.favorites_panel.list_widget.clear()",
    "        except Exception:",
    "            pass",
    "",
    "        # Reset Chats & ChainBuilder & RunPanel to fresh 'Chat 1'",
    "        try:",
    "            if hasattr(mw, 'chain_panel'):",
    "                mw.chain_panel.set_steps([])",
    "            if hasattr(mw, 'run_panel'):",
    "                if hasattr(mw.run_panel, 'input_edit'):",
    "                    mw.run_panel.input_edit.clear()",
    "                if hasattr(mw.run_panel, 'auto_tts_check'):",
    "                    mw.run_panel.auto_tts_check.setChecked(False)",
    "            mw.chats = []",
    "            mw.current_chat = None",
    "            if hasattr(mw, '_new_chat'):",
    "                mw._new_chat()",
    "        except Exception:",
    "            pass",
    "",
    "        # Reload LocalModelsPanel (keeping valid downloaded models)",
    "        try:",
    "            if hasattr(mw, 'local_models_panel'):",
    "                mw.local_models_panel.local_models = mw.persistence.load_local_models()",
    "                if hasattr(mw.local_models_panel, '_refresh_list'):",
    "                    mw.local_models_panel._refresh_list()",
    "        except Exception:",
    "            pass",
    "",
    "        # Reset PromptTemplatesPanel",
    "        try:",
    "            if hasattr(mw, 'templates_panel'):",
    "                tp = mw.templates_panel",
    "                tp.templates = {}",
    "                tp._current_name = None",
    "                if hasattr(tp, 'name_edit'):",
    "                    tp.name_edit.clear()",
    "                if hasattr(tp, 'text_edit'):",
    "                    tp.text_edit.clear()",
    "                if hasattr(tp, '_refresh_list'):",
    "                    tp._refresh_list()",
    "                if hasattr(tp, 'status'):",
    "                    tp.status.setText('All templates cleared.')",
    "        except Exception:",
    "            pass",
    "",
    "        # Reset VoicePanel",
    "        try:",
    "            if hasattr(mw, 'voice_panel'):",
    "                vp = mw.voice_panel",
    "                vp.settings = mw.persistence.load_voice_settings()",
    "                if hasattr(vp, 'enabled_check'):",
    "                    vp.enabled_check.setChecked(False)",
    "                for attr in ('text_edit', 'custom_text', 'input_edit'):",
    "                    if hasattr(vp, attr) and hasattr(getattr(vp, attr), 'clear'):",
    "                        getattr(vp, attr).clear()",
    "        except Exception:",
    "            pass",
    "",
    "        # Reset Image, Video, MusicStem, SpeechText panels' transient inputs/logs",
    "        for panel_attr in ('image_panel', 'video_panel', 'music_panel', 'speech_panel', 'github_panel'):",
    "            try:",
    "                panel = getattr(mw, panel_attr, None)",
    "                if panel is None:",
    "                    continue",
    "                for field in ('prompt_edit', 'neg_prompt_edit', 'input_edit', 'input_path_edit', 'log_edit', 'log_view', 'output_edit', 'transcript_edit', 'text_output'):",
    "                    w = getattr(panel, field, None)",
    "                    if w is not None and hasattr(w, 'clear'):",
    "                        w.clear()",
    "                if panel_attr == ' image_panel'.strip() and hasattr(panel, 'preview_label'):",
    "                    panel.preview_label.clear()",
    "                    panel.preview_label.setText('No image generated yet.')",
    "            except Exception:",
    "                pass",
    "",
    "        # Clear LogPanel view & record factory reset event",
    "        try:",
    "            if hasattr(mw, 'log_panel') and mw.log_panel is not None:",
    "                mw.log_panel._clear_logs()",
    "                mw.log_panel._append_log_entry(",
    "                    'INFO',",
    "                    'Factory Reset completed: All user chats, outputs, settings, and logs deleted. Downloaded AI models preserved.',",
    "                )",
    "        except Exception:",
    "            pass",
    "",
    "",
    "class LogPanel(QWidget):",
    "    def __init__(self, main_window=None):",
    "        super().__init__()",
    "        self.main_window = main_window",
    "        self._entries = []  # list of (timestamp, level, text)",
    "        self._bridge = _LogBridge()",
    "        self._bridge.line_emitted.connect(self._append_log_entry)",
    "",
    "        user_dir = _resolve_portable_user_dir()",
    "        cache_dir = user_dir / 'cache'",
    "        cache_dir.mkdir(parents=True, exist_ok=True)",
    "        self.log_file_path = cache_dir / 'studio_runtime.log'",
    "        self._last_file_pos = 0",
    "        if self.log_file_path.exists():",
    "            try:",
    "                self._last_file_pos = max(0, self.log_file_path.stat().st_size - 16384)",
    "            except Exception:",
    "                self._last_file_pos = 0",
    "",
    "        self._build_ui()",
    "        self._install_hooks()",
    "        self._load_existing_log_tail()",
    "        self.run_diagnostics()",
    "",
    "        self._tail_timer = QTimer(self)",
    "        self._tail_timer.timeout.connect(self._poll_log_file)",
    "        self._tail_timer.start(1500)",
    "",
    "    def _build_ui(self) -> None:",
    "        layout = QVBoxLayout(self)",
    "",
    "        header_row = QHBoxLayout()",
    '        title = QLabel("📋 Debug & Runtime Log -- Live Stdout, Stderr, Worker Traces & Package Diagnostics")',
    '        title.setObjectName("sectionHint")',
    "        header_row.addWidget(title, 1)",
    "",
    "        self.file_lbl = QLabel(f'Log file: {self.log_file_path}')",
    '        self.file_lbl.setObjectName("sectionHint")',
    "        header_row.addWidget(self.file_lbl)",
    "        layout.addLayout(header_row)",
    "",
    "        ctrl_row = QHBoxLayout()",
    "        self.filter_edit = QLineEdit()",
    "        self.filter_edit.setPlaceholderText('Filter log lines (e.g. error, demucs, kokoro, parakeet, cuda)...')",
    "        self.filter_edit.textChanged.connect(self._refresh_filtered_view)",
    "        ctrl_row.addWidget(self.filter_edit, 1)",
    "",
    "        ctrl_row.addWidget(QLabel('Show:'))",
    "        self.level_filter = QComboBox()",
    "        self.level_filter.addItems(['All Levels', 'Errors & Warnings Only', 'Errors Only', 'Diagnostics Only'])",
    "        self.level_filter.currentIndexChanged.connect(self._refresh_filtered_view)",
    "        ctrl_row.addWidget(self.level_filter)",
    "",
    "        ctrl_row.addWidget(QLabel('Python Log Level:'))",
    "        self.py_level_combo = QComboBox()",
    "        self.py_level_combo.addItems(['INFO', 'DEBUG', 'WARNING'])",
    "        self.py_level_combo.currentTextChanged.connect(self._on_py_level_changed)",
    "        ctrl_row.addWidget(self.py_level_combo)",
    "",
    "        self.autoscroll_check = QCheckBox('Auto-scroll')",
    "        self.autoscroll_check.setChecked(True)",
    "        ctrl_row.addWidget(self.autoscroll_check)",
    "        layout.addLayout(ctrl_row)",
    "",
    "        btn_row = QHBoxLayout()",
    "        self.diag_btn = QPushButton('🔍 Run System & Package Diagnostics')",
    '        self.diag_btn.setObjectName("accent")',
    "        self.diag_btn.clicked.connect(self.run_diagnostics)",
    "        btn_row.addWidget(self.diag_btn)",
    "",
    "        self.copy_btn = QPushButton('📋 Copy All Logs')",
    "        self.copy_btn.clicked.connect(self._copy_all)",
    "        btn_row.addWidget(self.copy_btn)",
    "",
    "        self.open_dir_btn = QPushButton('📂 Open Log Folder')",
    "        self.open_dir_btn.clicked.connect(self._open_log_folder)",
    "        btn_row.addWidget(self.open_dir_btn)",
    "",
    "        self.clear_btn = QPushButton('🗑️ Clear View')",
    "        self.clear_btn.clicked.connect(self._clear_logs)",
    "        btn_row.addWidget(self.clear_btn)",
    "        btn_row.addStretch(1)",
    "",
    "        self.count_lbl = QLabel('0 lines')",
    '        self.count_lbl.setObjectName("sectionHint")',
    "        btn_row.addWidget(self.count_lbl)",
    "        layout.addLayout(btn_row)",
    "",
    "        self.log_view = QPlainTextEdit()",
    "        self.log_view.setReadOnly(True)",
    "        self.log_view.setMaximumBlockCount(5000)",
    "        font = QFont('Consolas', 10)",
    "        font.setStyleHint(QFont.StyleHint.Monospace)",
    "        self.log_view.setFont(font)",
    "        layout.addWidget(self.log_view, 1)",
    "",
    "    def _install_hooks(self) -> None:",
    "        # 1. Tee sys.stdout and sys.stderr",
    "        if not isinstance(sys.stdout, _TeeStream):",
    "            sys.stdout = _TeeStream(sys.stdout, self._bridge, 'STDOUT', str(self.log_file_path))",
    "        if not isinstance(sys.stderr, _TeeStream):",
    "            sys.stderr = _TeeStream(sys.stderr, self._bridge, 'STDERR', str(self.log_file_path))",
    "",
    "        # 2. Attach root Python logging handler",
    "        root_logger = logging.getLogger()",
    "        self._qt_handler = _QtLoggingHandler(self._bridge)",
    "        root_logger.addHandler(self._qt_handler)",
    "        if root_logger.level == logging.NOTSET or root_logger.level > logging.INFO:",
    "            root_logger.setLevel(logging.INFO)",
    "",
    "        # 3. Hook warnings.showwarning",
    "        _orig_warn = warnings.showwarning",
    "        def _hooked_warn(message, category, filename, lineno, file=None, line=None):",
    "            try:",
    "                self._bridge.line_emitted.emit('WARN', f'{category.__name__} ({os.path.basename(filename)}:{lineno}): {message}')",
    "            except Exception:",
    "                pass",
    "            return _orig_warn(message, category, filename, lineno, file=file, line=line)",
    "        warnings.showwarning = _hooked_warn",
    "",
    "        # 4. Hook sys.excepthook & threading.excepthook",
    "        _orig_excepthook = sys.excepthook",
    "        def _hooked_excepthook(exc_type, exc_value, exc_tb):",
    "            tb_str = ''.join(traceback.format_exception(exc_type, exc_value, exc_tb))",
    "            for line in tb_str.splitlines():",
    "                self._bridge.line_emitted.emit('ERROR', line)",
    "            _orig_excepthook(exc_type, exc_value, exc_tb)",
    "        sys.excepthook = _hooked_excepthook",
    "",
    "        if hasattr(threading, 'excepthook'):",
    "            _orig_thread_hook = threading.excepthook",
    "            def _hooked_thread_excepthook(args):",
    "                tb_str = ''.join(traceback.format_exception(args.exc_type, args.exc_value, args.exc_traceback))",
    "                tname = getattr(args.thread, 'name', '?')",
    "                for line in tb_str.splitlines():",
    "                    self._bridge.line_emitted.emit('ERROR', f'[Thread {tname}] {line}')",
    "                _orig_thread_hook(args)",
    "            threading.excepthook = _hooked_thread_excepthook",
    "",
    "        # 5. Hook QMessageBox.critical & QMessageBox.warning so all UI error popups are logged",
    "        if not getattr(QMessageBox, '_sage_log_hooked', False):",
    "            _orig_crit = QMessageBox.critical",
    "            _orig_warn_box = QMessageBox.warning",
    "            def _logged_critical(parent, title, text, *args, **kwargs):",
    "                self._bridge.line_emitted.emit('ERROR', f'[Dialog: {title}] {text}')",
    "                return _orig_crit(parent, title, text, *args, **kwargs)",
    "            def _logged_warning(parent, title, text, *args, **kwargs):",
    "                self._bridge.line_emitted.emit('WARN', f'[Dialog: {title}] {text}')",
    "                return _orig_warn_box(parent, title, text, *args, **kwargs)",
    "            QMessageBox.critical = staticmethod(_logged_critical)",
    "            QMessageBox.warning = staticmethod(_logged_warning)",
    "            QMessageBox._sage_log_hooked = True",
    "",
    "        # 6. Mirror panel _on_log and _on_finished_err methods on MainWindow panels",
    "        if self.main_window is not None:",
    "            panel_map = [",
    "                ('Voice', getattr(self.main_window, 'voice_panel', None)),",
    "                ('SpeechText', getattr(self.main_window, 'speech_panel', None)),",
    "                ('MusicStem', getattr(self.main_window, 'music_panel', None)),",
    "                ('Video', getattr(self.main_window, 'video_panel', None)),",
    "                ('Image', getattr(self.main_window, 'image_panel', None)),",
    "            ]",
    "            for label, panel in panel_map:",
    "                if panel is None:",
    "                    continue",
    "                if hasattr(panel, '_on_log'):",
    "                    orig_log = panel._on_log",
    "                    def _make_log_wrapper(lbl, fn):",
    "                        def _wrapped(msg, *a, **kw):",
    "                            self._bridge.line_emitted.emit('INFO', f'[{lbl}] {msg}')",
    "                            return fn(msg, *a, **kw)",
    "                        return _wrapped",
    "                    panel._on_log = _make_log_wrapper(label, orig_log)",
    "                if hasattr(panel, '_on_finished_err'):",
    "                    orig_err = panel._on_finished_err",
    "                    def _make_err_wrapper(lbl, fn):",
    "                        def _wrapped(err, *a, **kw):",
    "                            self._bridge.line_emitted.emit('ERROR', f'[{lbl} ERROR] {err}')",
    "                            return fn(err, *a, **kw)",
    "                        return _wrapped",
    "                    panel._on_finished_err = _make_err_wrapper(label, orig_err)",
    "",
    "    def _on_py_level_changed(self, text: str) -> None:",
    "        lvl = getattr(logging, text.upper(), logging.INFO)",
    "        logging.getLogger().setLevel(lvl)",
    "        self._append_log_entry('INFO', f'Python root logger level set to {text.upper()}')",
    "",
    "    def _load_existing_log_tail(self) -> None:",
    "        if not self.log_file_path.exists():",
    "            return",
    "        try:",
    "            with open(self.log_file_path, 'r', encoding='utf-8', errors='replace') as f:",
    "                f.seek(self._last_file_pos)",
    "                data = f.read()",
    "                self._last_file_pos = f.tell()",
    "            for line in data.splitlines()[-150:]:",
    "                if line.strip():",
    "                    self._append_log_entry('FILE', line.strip(), write_to_disk=False)",
    "        except Exception:",
    "            pass",
    "",
    "    def _poll_log_file(self) -> None:",
    "        if not self.log_file_path.exists():",
    "            return",
    "        try:",
    "            size = self.log_file_path.stat().st_size",
    "            if size < self._last_file_pos:",
    "                self._last_file_pos = 0",
    "            if size > self._last_file_pos:",
    "                with open(self.log_file_path, 'r', encoding='utf-8', errors='replace') as f:",
    "                    f.seek(self._last_file_pos)",
    "                    new_text = f.read()",
    "                    self._last_file_pos = f.tell()",
    "                for line in new_text.splitlines():",
    "                    clean = line.strip()",
    "                    if clean:",
    "                        self._append_log_entry('FILE', clean, write_to_disk=False)",
    "        except Exception:",
    "            pass",
    "",
    "    def _matches_filter(self, level: str, text: str, query: str, mode: int) -> bool:",
    "        if mode == 1 and level not in ('ERROR', 'STDERR', 'WARN', 'WARNING', 'CRITICAL'):",
    "            return False",
    "        if mode == 2 and level not in ('ERROR', 'STDERR', 'CRITICAL'):",
    "            return False",
    "        if mode == 3 and level != 'DIAG':",
    "            return False",
    "        if query and query not in text.lower() and query not in level.lower():",
    "            return False",
    "        return True",
    "",
    "    def _append_log_entry(self, level: str, text: str, write_to_disk: bool = True) -> None:",
    "        ts = datetime.datetime.now().strftime('%H:%M:%S.%f')[:-3]",
    "        entry = (ts, level, text)",
    "        self._entries.append(entry)",
    "        if len(self._entries) > 5000:",
    "            self._entries = self._entries[-4000:]",
    "",
    "        if write_to_disk:",
    "            try:",
    "                with open(self.log_file_path, 'a', encoding='utf-8', errors='replace') as f:",
    "                    f.write(f'[{ts}] [{level}] {text}' + _NL)",
    "                self._last_file_pos = self.log_file_path.stat().st_size",
    "            except Exception:",
    "                pass",
    "",
    "        query = self.filter_edit.text().strip().lower()",
    "        mode = self.level_filter.currentIndex()",
    "        if self._matches_filter(level, text, query, mode):",
    "            self.log_view.appendPlainText(f'[{ts}] [{level:<6}] {text}')",
    "            if self.autoscroll_check.isChecked():",
    "                self.log_view.moveCursor(QTextCursor.MoveOperation.End)",
    "        self.count_lbl.setText(f'{len(self._entries)} lines')",
    "",
    "    def _refresh_filtered_view(self) -> None:",
    "        query = self.filter_edit.text().strip().lower()",
    "        mode = self.level_filter.currentIndex()",
    "        lines = [",
    "            f'[{ts}] [{lvl:<6}] {txt}'",
    "            for ts, lvl, txt in self._entries",
    "            if self._matches_filter(lvl, txt, query, mode)",
    "        ]",
    "        self.log_view.setPlainText(_NL.join(lines))",
    "        if self.autoscroll_check.isChecked():",
    "            self.log_view.moveCursor(QTextCursor.MoveOperation.End)",
    "",
    "    def run_diagnostics(self) -> None:",
    "        self._append_log_entry('DIAG', '=' * 76)",
    "        self._append_log_entry('DIAG', f'SAGE STUDIO PORTABLE DIAGNOSTICS ({platform.platform()})')",
    "        self._append_log_entry('DIAG', f'Python Executable : {sys.executable} (v{platform.python_version()})')",
    "        for env_key in ('SAGE_USER_DIR', 'SAGE_DATA_DIR', 'HF_HOME', 'TORCH_HOME', 'TEMP'):",
    "            val = os.environ.get(env_key, '<not set>')",
    "            self._append_log_entry('DIAG', f'Env {env_key:<14}: {val}')",
    "        ffmpeg_path = shutil.which('ffmpeg') or 'NOT FOUND ON PATH'",
    "        ffprobe_path = shutil.which('ffprobe') or 'NOT FOUND ON PATH'",
    "        self._append_log_entry('DIAG', f'FFmpeg Binary     : {ffmpeg_path}')",
    "        self._append_log_entry('DIAG', f'FFprobe Binary    : {ffprobe_path}')",
    "",
    "        try:",
    "            import torch",
    "            cuda_ok = torch.cuda.is_available()",
    "            gpu_name = torch.cuda.get_device_name(0) if cuda_ok else 'None (CPU mode)'",
    "            self._append_log_entry('DIAG', f'PyTorch & CUDA    : torch={torch.__version__} | CUDA={cuda_ok} | GPU={gpu_name}')",
    "        except Exception as e:",
    "            self._append_log_entry('ERROR', f'PyTorch Check     : FAILED ({e})')",
    "",
    "        checks = [",
    "            ('Chat (llama_cpp)', 'llama_cpp'),",
    "            ('Image (diffusers)', 'diffusers'),",
    "            ('Image (transformers)', 'transformers'),",
    "            ('Video (realesrgan)', 'realesrgan'),",
    "            ('Video (basicsr)', 'basicsr'),",
    "            ('Voice (kokoro)', 'kokoro'),",
    "            ('Voice (preshed)', 'preshed'),",
    "            ('Voice (spacy)', 'spacy'),",
    "            ('SpeechText (librosa)', 'librosa'),",
    "            ('SpeechText (faster_whisper)', 'faster_whisper'),",
    "            ('SpeechText (soundfile)', 'soundfile'),",
    "            ('MusicStem (demucs)', 'demucs'),",
    "            ('MusicStem (sphn)', 'sphn'),",
    "            ('MusicStem (lameenc)', 'lameenc'),",
    "            ('MusicStem (julius)', 'julius'),",
    "        ]",
    "        for label, mod_name in checks:",
    "            try:",
    "                mod = __import__(mod_name)",
    "                ver = getattr(mod, '__version__', 'installed')",
    "                self._append_log_entry('DIAG', f'Module {label:<28}: OK ({ver})')",
    "            except Exception as e:",
    "                self._append_log_entry('WARN', f'Module {label:<28}: MISSING ({type(e).__name__}: {e})')",
    "        self._append_log_entry('DIAG', '=' * 76)",
    "",
    "    def _copy_all(self) -> None:",
    "        QApplication.clipboard().setText(self.log_view.toPlainText())",
    "        self._append_log_entry('INFO', 'Copied current log view to clipboard.')",
    "",
    "    def _open_log_folder(self) -> None:",
    "        folder = str(self.log_file_path.parent)",
    "        try:",
    "            if sys.platform == 'win32':",
    "                os.startfile(folder)",
    "            else:",
    "                subprocess.Popen(['xdg-open', folder])",
    "        except Exception as e:",
    "            self._append_log_entry('ERROR', f'Could not open folder {folder}: {e}')",
    "",
    "    def _clear_logs(self) -> None:",
    "        self._entries.clear()",
    "        self.log_view.clear()",
    "        self.count_lbl.setText('0 lines')",
    "",
]


def locate_portable_root() -> Path | None:
    cwd = Path.cwd()
    script_dir = Path(__file__).resolve().parent
    candidates = [
        cwd / PORTABLE_FOLDER_NAME,
        cwd / "dist" / PORTABLE_FOLDER_NAME,
        cwd.parent / PORTABLE_FOLDER_NAME,
        script_dir / PORTABLE_FOLDER_NAME,
        script_dir / "dist" / PORTABLE_FOLDER_NAME,
    ]
    if cwd.name == PORTABLE_FOLDER_NAME:
        candidates.insert(0, cwd)
    for c in candidates:
        if (c / "python" / "python.exe").exists() or (c / "app").exists():
            return c.resolve()
    return None


def install_log_tab_and_reset_button(app_root: Path) -> None:
    sage_pkg = app_root / "sage_studio"
    if not sage_pkg.exists():
        raise FileNotFoundError(f"Could not find {sage_pkg}")

    # 1. Write sage_studio/ui_log_panel.py (contains both LogPanel and DataResetWidget)
    log_panel_path = sage_pkg / "ui_log_panel.py"
    log_panel_path.write_text("\\n".join(UI_LOG_PANEL_LINES) + "\\n", encoding="utf-8")
    print(f"  [OK] Updated {log_panel_path} (LogPanel + DataResetWidget)")

    # 2. Patch sage_studio/main_window.py to add both:
    #    - "🗑️ Delete All User Data" group in the ⚙️ Settings tab (# [SAGE-RESET-DATA])
    #    - "📋 Log" tab (# [SAGE-LOG-TAB])
    mw_path = sage_pkg / "main_window.py"
    if not mw_path.exists():
        raise FileNotFoundError(f"Could not find {mw_path}")

    mw_txt = mw_path.read_text(encoding="utf-8")
    modified = False

    reset_block = (
        "        models_layout.addWidget(self.chain_panel)\\n"
        "        # [SAGE-RESET-DATA]\\n"
        "        from .ui_log_panel import DataResetWidget\\n"
        "        self.data_reset_panel = DataResetWidget(self)\\n"
        "        models_layout.addWidget(self.data_reset_panel)"
    )
    if "# [SAGE-RESET-DATA]" not in mw_txt:
        chain_anchor = "        models_layout.addWidget(self.chain_panel)"
        if chain_anchor in mw_txt:
            mw_txt = mw_txt.replace(chain_anchor, reset_block, 1)
            modified = True
            print(f"  [PATCHED] {mw_path} (added '🗑️ Delete All User Data' section to ⚙️ Settings tab)")
        else:
            print(f"  [WARN] Could not find models_layout.addWidget(self.chain_panel) in {mw_path}")
    else:
        print(f"  [OK] {mw_path} already has the [SAGE-RESET-DATA] hook in ⚙️ Settings.")

    log_tab_block = (
        "        # [SAGE-LOG-TAB]\\n"
        "        from .ui_log_panel import LogPanel\\n"
        "        self.log_panel = LogPanel(self)\\n"
        '        self.tabs.addTab(self.log_panel, "📋 Log")\\n'
    )
    if "# [SAGE-LOG-TAB]" not in mw_txt:
        fallback_anchor = "        self._sync_local_params()"
        if fallback_anchor in mw_txt:
            mw_txt = mw_txt.replace(fallback_anchor, log_tab_block + fallback_anchor, 1)
            modified = True
            print(f"  [PATCHED] {mw_path} (added '📋 Log' tab to MainWindow)")
        else:
            raise RuntimeError(f"Could not find tab insertion anchor in {mw_path}")
    else:
        print(f"  [OK] {mw_path} already has the [SAGE-LOG-TAB] hook.")

    if modified:
        mw_path.write_text(mw_txt, encoding="utf-8")

    # 3. Ensure all worker except blocks also print full stack traces to the Log tab
    target_old = '        except Exception as e:\\n            self.finished_err.emit(f"{type(e).__name__}: {e}")'
    target_new = (
        "        except Exception as e:\\n"
        "            import traceback\\n"
        "            traceback.print_exc()\\n"
        '            self.finished_err.emit(f"{type(e).__name__}: {e}")'
    )
    for worker_file in (
        "workers.py",
        "ui_speech_panel.py",
        "ui_music_panel.py",
        "ui_video_panel.py",
        "ui_image_panel.py",
    ):
        wf_path = sage_pkg / worker_file
        if wf_path.exists():
            wtxt = wf_path.read_text(encoding="utf-8")
            if target_old in wtxt:
                wf_path.write_text(wtxt.replace(target_old, target_new), encoding="utf-8")
                print(f"  [PATCHED] {wf_path} (enabled full stack trace output to 📋 Log tab)")


def main() -> None:
    print("=== Sage Studio Portable — '📋 Log' Tab + Settings 'Delete All User Data' Installer ===")
    portable_root = locate_portable_root()
    if portable_root is None:
        print(f"[ERROR] Could not find '{PORTABLE_FOLDER_NAME}' next to this script.")
        return

    print(f"Found portable installation at: {portable_root}\\n")
    app_dir = portable_root / "app"
    install_log_tab_and_reset_button(app_dir)

    print(
        "\\nSUCCESS! Restart Sage Studio via Launch_Sage_Studio.bat to see:\\n"
        "  • The '🗑️ Delete All User Data' section at the bottom of the ⚙️ Settings tab\\n"
        "  • The live '📋 Log' tab"
    )


if __name__ == "__main__":
    main()
`;
}

export function generateFixMusicStemPy(cfg: PortableExeConfig): string {
  const dir = cfg.portableFolderName;
  return `#!/usr/bin/env python3
"""
Sage Model Chain Studio — MusicStem (Demucs 4.1.0) Portable Fixer
Fixes:
  1. "RuntimeError: demucs is not installed" in the MusicStem tab by installing
     demucs>=4.1.0 (plus sphn, lameenc, julius, einops, safetensors) into
     "${dir}/python" using --upgrade-strategy only-if-needed so your existing
     CUDA PyTorch build is NEVER overwritten.
  2. Why demucs>=4.1.0:
     - Loads htdemucs / htdemucs_ft / htdemucs_6s weights via safetensors from
       HuggingFace Hub (cached inside "${dir}/user/cache/hf_hub") and passes
       weights_only=False on fallback torch.load (preventing PyTorch 2.6+ errors).
     - Uses prebuilt Windows wheels (sphn, lameenc, julius) + portable ffmpeg.
  3. Patches "${dir}/app/sage_studio/ui_music_panel.py":
     - Automatically adds "${dir}/bin" (ffmpeg.exe & ffprobe.exe) to PATH.
     - Caches loaded Demucs Separator models in _DEMUCS_SEPARATOR_CACHE so repeat
       stem separations run immediately without reloading weights from disk.
     - Sets the default Output Folder to "${dir}/user/outputs/music_stems/".

Run from the folder containing "${dir}":
    python fix_music_stem.py
"""

import os
import subprocess
import sys
from pathlib import Path

PORTABLE_FOLDER_NAME = "${dir}"
CREATE_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)

PATCHED_MUSIC_WORKER_LINES = [
    "_DEMUCS_SEPARATOR_CACHE = {}",
    "",
    "",
    "def _ensure_portable_audio_env():",
    "    try:",
    "        portable_root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))",
    "        bin_dir = os.path.join(portable_root, 'bin')",
    "        path_env = os.environ.get('PATH', '')",
    "        if os.path.isdir(bin_dir) and bin_dir not in path_env:",
    "            os.environ['PATH'] = bin_dir + os.pathsep + path_env",
    "        user_dir = os.environ.get('SAGE_USER_DIR', os.path.join(portable_root, 'user'))",
    "        hf_dir = os.path.join(user_dir, 'cache', 'hf_hub')",
    "        torch_dir = os.path.join(user_dir, 'cache', 'torch')",
    "        os.makedirs(hf_dir, exist_ok=True)",
    "        os.makedirs(torch_dir, exist_ok=True)",
    "        os.environ.setdefault('HF_HOME', hf_dir)",
    "        os.environ.setdefault('HF_HUB_CACHE', hf_dir)",
    "        os.environ.setdefault('TORCH_HOME', torch_dir)",
    "    except Exception:",
    "        pass",
    "",
    "",
    "class StemSeparationWorker(QThread):",
    "    progress = pyqtSignal(float, str)   # percent (0-100), eta_str",
    "    log = pyqtSignal(str)",
    "    finished_ok = pyqtSignal(list)       # list of saved file paths",
    "    finished_err = pyqtSignal(str)",
    "",
    "    def __init__(self, input_path, output_dir, model_name, stems_to_save, two_stem_vocals_only):",
    "        super().__init__()",
    "        self.input_path = input_path",
    "        self.output_dir = output_dir",
    "        self.model_name = model_name",
    "        self.stems_to_save = stems_to_save",
    "        self.two_stem_vocals_only = two_stem_vocals_only",
    "        self._stop_requested = False",
    "        self._start_time = None",
    "",
    "    def request_stop(self):",
    "        self._stop_requested = True",
    "",
    "    def run(self):",
    "        try:",
    "            self._run()",
    "        except _CancelledError:",
    '            self.log.emit("Cancelled -- stopping after the current chunk.")',
    '            self.finished_err.emit("Cancelled by user.")',
    "        except Exception as e:",
    '            self.finished_err.emit(f"{type(e).__name__}: {e}")',
    "",
    "    def _progress_callback(self, info):",
    "        if self._stop_requested:",
    "            raise _CancelledError()",
    '        models = max(1, info.get("models", 1))',
    '        model_idx = info.get("model_idx_in_bag", 0)',
    '        offset = info.get("audio_length", 0) and info.get("segment_offset", 0)',
    '        audio_length = info.get("audio_length", 0)',
    "        frac = (model_idx + (offset / audio_length if audio_length else 0.0)) / models",
    "        percent = max(0.0, min(100.0, frac * 100.0))",
    "",
    "        elapsed = time.time() - self._start_time if self._start_time else 0.0",
    '        eta_str = "--:--:--"',
    "        if percent > 0.5 and elapsed > 0:",
    "            total_est = elapsed / (percent / 100.0)",
    "            eta_str = _format_eta(total_est - elapsed)",
    "        self.progress.emit(percent, eta_str)",
    "",
    "    def _run(self):",
    "        _ensure_portable_audio_env()",
    "        try:",
    "            import demucs.api",
    "        except ImportError:",
    '            raise RuntimeError("demucs is not installed. " + DEMUCS_PIP_HINT)',
    "",
    '        device = "cuda" if _cuda_available() else "cpu"',
    "        cache_key = (self.model_name, device)",
    "        separator = _DEMUCS_SEPARATOR_CACHE.get(cache_key)",
    "        if separator is not None:",
    '            self.log.emit(f"Using cached Demucs model ({self.model_name}) on {device.upper()}...")',
    "            separator.update_parameter(",
    "                device=device,",
    "                progress=False,",
    "                callback=self._progress_callback,",
    "            )",
    "        else:",
    '            self.log.emit(f"Loading Demucs model ({self.model_name}) on device: {device}...")',
    '            self.log.emit("(first run downloads model weights into user/cache/hf_hub, be patient)")',
    "            try:",
    "                separator = demucs.api.Separator(",
    "                    model=self.model_name,",
    "                    device=device,",
    "                    progress=False,",
    "                    callback=self._progress_callback,",
    "                )",
    "                _DEMUCS_SEPARATOR_CACHE[cache_key] = separator",
    "            except Exception as e:",
    '                raise RuntimeError(f"Could not load Demucs model ({self.model_name}): {e}")',
    "",
    "        os.makedirs(self.output_dir, exist_ok=True)",
    "        base_name = os.path.splitext(os.path.basename(self.input_path))[0]",
    "",
    "        self._start_time = time.time()",
    '        self.log.emit(f"Separating {os.path.basename(self.input_path)}...")',
    "        try:",
    "            _origin, separated = separator.separate_audio_file(self.input_path)",
    "        except _CancelledError:",
    "            raise",
    "        except Exception as e:",
    '            raise RuntimeError(f"Separation failed: {e}")',
    "",
    "        if self._stop_requested:",
    "            raise _CancelledError()",
    "",
    "        saved_paths = []",
    "        stems_to_write = separated.items()",
    "        if self.two_stem_vocals_only:",
    '            stems_to_write = [(k, v) for k, v in separated.items() if k == "vocals"]',
    "        elif self.stems_to_save:",
    "            stems_to_write = [(k, v) for k, v in separated.items() if k in self.stems_to_save]",
    "",
    "        for stem_name, source in stems_to_write:",
    '            out_path = os.path.join(self.output_dir, f"{base_name}_{stem_name}.wav")',
    "            demucs.api.save_audio(source, out_path, samplerate=separator.samplerate)",
    "            saved_paths.append(out_path)",
    '            self.log.emit(f"Saved: {out_path}")',
    "",
    "        if not saved_paths:",
    '            raise RuntimeError("No stems were saved (check your stem selection).")',
    "",
    '        self.progress.emit(100.0, "00:00:00")',
    "        self.finished_ok.emit(saved_paths)",
    "",
    "",
]


def locate_portable_root() -> Path | None:
    cwd = Path.cwd()
    script_dir = Path(__file__).resolve().parent
    candidates = [
        cwd / PORTABLE_FOLDER_NAME,
        cwd / "dist" / PORTABLE_FOLDER_NAME,
        cwd.parent / PORTABLE_FOLDER_NAME,
        script_dir / PORTABLE_FOLDER_NAME,
        script_dir / "dist" / PORTABLE_FOLDER_NAME,
    ]
    if cwd.name == PORTABLE_FOLDER_NAME:
        candidates.insert(0, cwd)
    for c in candidates:
        if (c / "python" / "python.exe").exists() or (c / "app").exists():
            return c.resolve()
    return None


def install_demucs_dependencies(py_exe: Path) -> None:
    print(f"=== [1/3] Installing demucs>=4.1.0 & audio codecs in {py_exe} ===")
    print("  (Using --upgrade-strategy only-if-needed so your CUDA PyTorch build is untouched)")
    pkgs = [
        "demucs>=4.1.0",
        "sphn>=0.1.12",
        "lameenc>=1.2",
        "julius>=0.2.3",
        "einops",
        "safetensors>=0.4.4",
        "huggingface-hub",
        "soundfile>=0.12.1",
    ]
    subprocess.check_call(
        [
            str(py_exe),
            "-m",
            "pip",
            "install",
            "--upgrade-strategy",
            "only-if-needed",
            "--no-warn-script-location",
        ]
        + pkgs,
    )


def patch_music_panel(app_root: Path) -> None:
    print("\\n=== [2/3] Patching sage_studio/ui_music_panel.py ===")
    music_panel = app_root / "sage_studio" / "ui_music_panel.py"
    if not music_panel.exists():
        print(f"  [WARN] Could not find {music_panel}")
        return

    mtxt = music_panel.read_text(encoding="utf-8")

    # 1. Replace StemSeparationWorker with cached & portable-PATH-aware version
    start_idx = mtxt.find("_DEMUCS_SEPARATOR_CACHE = {}")
    if start_idx == -1:
        start_idx = mtxt.find("class StemSeparationWorker(QThread):")
    end_idx = mtxt.find("class MusicStemPanel(QWidget):", start_idx) if start_idx != -1 else -1
    if start_idx != -1 and end_idx != -1:
        mtxt = mtxt[:start_idx] + "\\n".join(PATCHED_MUSIC_WORKER_LINES) + mtxt[end_idx:]

    # 2. Pre-fill output_dir_edit with MUSIC_OUTPUT_DIR (user/outputs/music_stems)
    init_target = "        self.output_dir_edit = QLineEdit()"
    init_replacement = (
        "        self.output_dir_edit = QLineEdit()\\n"
        "        try:\\n"
        "            from .constants import MUSIC_OUTPUT_DIR\\n"
        "            os.makedirs(MUSIC_OUTPUT_DIR, exist_ok=True)\\n"
        "            self.output_dir_edit.setText(MUSIC_OUTPUT_DIR)\\n"
        "        except Exception:\\n"
        "            pass"
    )
    if init_target in mtxt and "self.output_dir_edit.setText(MUSIC_OUTPUT_DIR)" not in mtxt.split("def _pick_input")[0]:
        mtxt = mtxt.replace(init_target, init_replacement, 1)

    # 3. Also ensure _pick_input defaults to MUSIC_OUTPUT_DIR if output_dir_edit was cleared
    old_pick = "        if not self.output_dir_edit.text():\\n            self.output_dir_edit.setText(os.path.dirname(path))"
    new_pick = (
        "        from .constants import MUSIC_OUTPUT_DIR\\n"
        "        if not self.output_dir_edit.text():\\n"
        "            self.output_dir_edit.setText(MUSIC_OUTPUT_DIR)"
    )
    if old_pick in mtxt:
        mtxt = mtxt.replace(old_pick, new_pick)

    music_panel.write_text(mtxt, encoding="utf-8")
    print(f"  [PATCHED] {music_panel} (Demucs cache + portable ffmpeg PATH + user/outputs/music_stems)")


def verify_demucs_install(py_exe: Path) -> None:
    print("\\n=== [3/3] Verifying demucs.api & CUDA PyTorch ===")
    cmd = [
        str(py_exe),
        "-c",
        (
            "import torch, demucs.api, sphn, lameenc, julius; "
            "print(f'  [OK] demucs.api loaded! PyTorch={torch.__version__}, CUDA available={torch.cuda.is_available()}')"
        ),
    ]
    subprocess.check_call(cmd)


def main() -> None:
    print("=== Sage Studio Portable — MusicStem (Demucs) Fixer ===")
    portable_root = locate_portable_root()
    if portable_root is None:
        print(f"[ERROR] Could not find '{PORTABLE_FOLDER_NAME}' next to this script.")
        return

    print(f"Found portable installation at: {portable_root}\\n")
    py_exe = portable_root / "python" / "python.exe"
    app_dir = portable_root / "app"

    if py_exe.exists():
        install_demucs_dependencies(py_exe)
    if app_dir.exists():
        patch_music_panel(app_dir)
    if py_exe.exists():
        verify_demucs_install(py_exe)

    print("\\nSUCCESS! MusicStem (Demucs) is now installed and ready in your portable studio!")


if __name__ == "__main__":
    main()
`;
}

export function generatePortableReadmeMd(cfg: PortableExeConfig): string {
  const dir = cfg.portableFolderName;
  return `# Sage Model Chain Studio — Portable Edition (\`${dir}\\\`)

A self-contained, zero-registry Windows 10/11 portable distribution of **Sage Model Chain Studio** (\`Sage222/SageModelChainStudio\`). Everything—including **Standalone Python ${cfg.pythonVersion} (64-bit)**, **CUDA PyTorch**, **CUDA \`llama-cpp-python\`**, **Portable FFmpeg**, **all AI model caches**, and **all user inputs/outputs/settings**—lives inside a single folder that can be backed up or copied to another PC without reinstalling or recompiling an \`.exe\`.

---

## 1. Quick Start & Launching

Always launch the studio using **\`Launch_Sage_Studio.bat\`** in the root directory (next to \`${dir}\\\`):

\`\`\`bat
Launch_Sage_Studio.bat
\`\`\`

What \`Launch_Sage_Studio.bat\` does on every launch:
1. Prepends \`${dir}\\bin\` (\`ffmpeg.exe\`, \`ffprobe.exe\`), \`${dir}\\python\`, and \`${dir}\\python\\Scripts\` to \`PATH\`.
2. Sets \`PYTHONNOUSERSITE=1\` so global \`C:\\Users\\<You>\\AppData\\Roaming\\Python\` packages never leak into or conflict with the portable environment.
3. Redirects **all** environment variables (\`SAGE_USER_DIR\`, \`SAGE_DATA_DIR\`, \`HF_HOME\`, \`HF_HUB_CACHE\`, \`TORCH_HOME\`, \`PIP_CACHE_DIR\`, \`TEMP\`, \`TMP\`) into \`${dir}\\user\\\`.
4. Starts \`${dir}\\app\\main.py\` silently via \`pythonw.exe\` with zero console windows.

---

## 2. Portable Directory Architecture (\`${dir}\\user\\\`)

All user data, chats, models, generated media, settings, and multi-gigabyte model caches are strictly isolated inside \`${dir}\\user\\\`:

\`\`\`text
SageModelStudio2\\
├── Launch_Sage_Studio.bat              <-- Primary silent launcher (double-click to start)
├── fix_kokoro_tts.py                   <-- Unified user\\ folder + Kokoro TTS + silent subprocess patcher
├── fix_speech_text.py                  <-- SpeechText (Parakeet / librosa / faster-whisper) fixer
├── fix_music_stem.py                   <-- MusicStem (Demucs 4.1.0 / sphn / lameenc) fixer
├── add_log_tab.py                      <-- Installs 📋 Log tab + ⚙️ Settings "Delete All User Data" reset
├── README.md                           <-- Complete setup & troubleshooting documentation
└── ${dir}\\
    ├── python\\                         <-- Standalone Python ${cfg.pythonVersion} (64-bit) + CUDA wheels
    │   └── Lib\\site-packages\\
    │       └── sitecustomize.py        <-- Auto-loaded hook: CREATE_NO_WINDOW + user\\ env vars
    ├── bin\\                            <-- Portable FFmpeg binaries
    │   ├── ffmpeg.exe
    │   └── ffprobe.exe
    ├── app\\                            <-- Patched SageModelChainStudio source code
    │   ├── main.py
    │   └── sage_studio\\
    │       ├── constants.py            <-- Routes all paths + QFileDialog defaults to user\\
    │       ├── main_window.py          <-- Hooks 📋 Log tab + ⚙️ Settings "Delete All User Data"
    │       ├── ui_log_panel.py         <-- Live Debug Log tab + DataResetWidget (preserves models)
    │       ├── workers.py              <-- Patched VoiceWorker (Kokoro Tensor->NumPy + cache)
    │       ├── ui_speech_panel.py      <-- Patched SpeechToTextWorker (CUDA DLLs + cache)
    │       ├── ui_music_panel.py       <-- Patched StemSeparationWorker (Demucs cache + ffmpeg PATH)
    │       └── ui_video_panel.py       <-- Routes enhanced videos to user\\outputs\\video_upscaled
    └── user\\                           <-- 100% OF YOUR DATA, MODELS, INPUTS, OUTPUTS & CACHES
        ├── inputs\\                     <-- Default starting folder for all "Open File" dialogs
        │   ├── models_gguf\\            <-- Put local .gguf LLM files here
        │   ├── models_image\\           <-- Put local .safetensors / Diffusers checkpoints here
        │   ├── video\\                  <-- Source videos for upscaling
        │   ├── audio\\                  <-- Source audio/songs for SpeechText & MusicStem
        │   └── rea\\                    <-- REA project files
        ├── outputs\\                    <-- Default folder for all generated outputs
        │   ├── images\\                 <-- Diffusers generated images
        │   ├── audio_tts\\              <-- Kokoro-82M synthesized speech (.wav)
        │   ├── video_upscaled\\         <-- Real-ESRGAN / GFPGAN enhanced videos (.mp4)
        │   ├── music_stems\\            <-- Demucs separated audio stems (.wav)
        │   ├── speech_recordings\\      <-- Microphone recordings (.wav)
        │   └── rea_reports\\            <-- Exported REA reports
        ├── settings\\                   <-- App state & JSON configuration
        │   ├── chats.json
        │   ├── favorites.json
        │   ├── local_models.json
        │   ├── image_models.json
        │   ├── voice_settings.json
        │   ├── prompt_templates.json
        │   └── api_keys.json
        └── cache\\                      <-- Downloaded AI weights & runtime logs
            ├── hf_hub\\                 <-- HuggingFace cache (Kokoro-82M, Parakeet, Demucs 4.1)
            ├── torch\\                  <-- Torch Hub cache
            ├── realesrgan_weights\\     <-- Real-ESRGAN & GFPGAN weights
            ├── whisper_models\\         <-- faster-whisper CTranslate2 models
            ├── pip_cache\\              <-- Portable pip wheel cache
            ├── temp\\                   <-- Temporary audio/video working files (TEMP/TMP)
            └── studio_runtime.log      <-- Runtime stdout/stderr log when running under pythonw.exe
\`\`\`

---

## 3. How to Run Commands Inside Portable Python

Because \`${dir}\` uses its own isolated Python runtime (\`${dir}\\python\\python.exe\`), **never** run bare \`pip install ...\` using system Python if you want to install a package into Sage Studio. Instead, invoke the portable Python executable directly:

\`\`\`bat
"${dir}\\python\\python.exe" -m pip install --upgrade-strategy only-if-needed <package_name>
\`\`\`

> **Why \`--upgrade-strategy only-if-needed\` is critical:**
> Your portable environment has a CUDA-enabled build of \`torch\` (\`+cu124\` / \`+cu121\`) installed. Passing \`--upgrade-strategy only-if-needed\` prevents \`pip\` from replacing your GPU PyTorch build with a CPU-only PyTorch wheel from PyPI when installing packages that depend on \`torch\` (such as \`demucs\`, \`kokoro\`, or \`realesrgan\`).

---

## 4. Complete Engineering Log: Issues Discovered & How We Fixed Them

Below is the technical breakdown of every issue encountered while hardening \`${dir}\` on Windows 10/11 and the exact fix applied.

### 4.1 Flashing Console Windows (\`nvidia-smi.exe\` & \`ffmpeg.exe\`)
* **Symptom:** When running via \`pythonw.exe\`, black CMD windows flashed every few seconds whenever the app polled GPU VRAM via \`nvidia-smi\` or decoded media via \`ffmpeg\`, and detached \`sys.stdout\`/\`sys.stderr\` (\`None\` under \`pythonw.exe\`) caused crashes in libraries that print progress bars.
* **Root Cause:** On Windows, GUI processes spawned without a console allocate a transient console window for every child \`subprocess.Popen\` / \`subprocess.run\` call unless \`CREATE_NO_WINDOW (0x08000000)\` is passed.
* **Fix Applied:**
  1. Created \`${dir}\\python\\Lib\\site-packages\\sitecustomize.py\`, which Python automatically loads at interpreter startup before any application code runs.
  2. Monkey-patched \`subprocess.Popen.__init__\` to automatically bitwise-OR \`creationflags |= 0x08000000\` (\`CREATE_NO_WINDOW\`) and set \`STARTUPINFO.wShowWindow = SW_HIDE\`.
  3. Redirected \`sys.stdout\` and \`sys.stderr\` under \`pythonw.exe\` to \`${dir}\\user\\cache\\studio_runtime.log\`.

---

### 4.2 Local GGUF Models (\`llama-cpp-python\` CUDA DLLs)
* **Symptom:** Installing \`llama-cpp-python\` from standard PyPI compiles CPU-only C++ code (or fails without Visual Studio Build Tools), and even with prebuilt CUDA wheels, importing \`llama_cpp\` fails on systems without the global NVIDIA CUDA Toolkit installed.
* **Fix Applied:**
  1. Installed prebuilt CUDA wheels from \`https://abetlen.github.io/llama-cpp-python/whl/cu124\`.
  2. Installed \`nvidia-cuda-runtime-cu12\` and \`nvidia-cublas-cu12\` via \`pip\`.
  3. Bridged \`cudart64_12.dll\`, \`cublas64_12.dll\`, and \`cublasLt64_12.dll\` from \`site-packages/nvidia/*/bin/\` directly into \`site-packages/llama_cpp/lib/\`.

---

### 4.3 Video Enhance Tab (\`basicsr\` & \`torchvision\` Compatibility)
* **Symptom:** Starting a Real-ESRGAN / GFPGAN job failed with:
  \`ModuleNotFoundError: No module named 'torchvision.transforms.functional_tensor'\`
* **Root Cause:** \`basicsr 1.4.2\` imports \`rgb_to_grayscale\` from \`torchvision.transforms.functional_tensor\`, a module removed in \`torchvision >= 0.18\`.
* **Fix Applied:** Patched line 8 of \`${dir}\\python\\Lib\\site-packages\\basicsr\\data\\degradations.py\`:
  \`\`\`python
  # Before:
  from torchvision.transforms.functional_tensor import rgb_to_grayscale
  # After:
  from torchvision.transforms.functional import rgb_to_grayscale
  \`\`\`

---

### 4.4 Voice Tab (\`Kokoro-82M\` Text-to-Speech)
We encountered and fixed **three** separate issues in the Voice tab (\`fix_kokoro_tts.py\`):

1. **\`OverflowError: Python int too large to convert to C ssize_t\` in \`preshed\`**:
   * **Root Cause:** \`kokoro\` uses \`misaki[en]\` $\\rightarrow$ \`spacy\` $\\rightarrow$ \`en_core_web_sm\` $\\rightarrow$ \`preshed\`. Version \`preshed 3.0.14\` introduced a Cython \`ssize_t\` overflow bug on 64-bit Windows when initializing \`PreshCounter\`.
   * **Fix:** Pinned \`preshed==3.0.13\` and pre-downloaded the \`en_core_web_sm\` spaCy model into portable Python.
2. **\`NameError: name 're' is not defined\`**:
   * **Root Cause:** \`VoiceWorker.run()\` in \`sage_studio/workers.py\` called \`re.sub(...)\` without importing \`re\`.
   * **Fix:** Added \`import re\` inside \`VoiceWorker.run()\`.
3. **\`TypeError: can't convert np.ndarray of type numpy.object_\` (or \`can't convert cuda:0 device type tensor to numpy\`)**:
   * **Root Cause:** In \`kokoro >= 0.3.1\`, \`KPipeline.__call__\` yields PyTorch \`torch.FloatTensor\` audio chunks instead of NumPy arrays. Passing a list of tensors to \`np.concatenate(chunks)\` or \`sf.write()\` fails.
   * **Fix:** Updated \`VoiceWorker\` in \`sage_studio/workers.py\` to detach and convert each tensor chunk safely (\`audio.detach().cpu().numpy()\` $\\rightarrow$ \`np.asarray(audio, dtype=np.float32).reshape(-1)\`) and cached \`KPipeline\` in \`_KOKORO_PIPELINE_CACHE\`.

---

### 4.5 SpeechText Tab (\`Parakeet\` & \`faster-whisper\` ASR)
* **Symptom:** Running Speech-to-Text with NVIDIA Parakeet failed with:
  \`ImportError: ParakeetFeatureExtractor requires the librosa library. But that was not found in your environment.\`
* **Root Cause:**
  1. \`transformers.models.parakeet.feature_extraction_parakeet.ParakeetFeatureExtractor\` calls \`librosa.filters.mel()\` at initialization time, and \`librosa\` was not installed.
  2. Furthermore, \`librosa 1.0.0\` requires \`numpy >= 2.1.0\`, which conflicts with \`basicsr\`/\`spacy\` on Python 3.11.
  3. For the \`faster-whisper\` engine, \`ctranslate2\` on Windows needs CUDA/cuDNN 9 DLL paths registered via \`os.add_dll_directory()\`.
* **Fix Applied (\`fix_speech_text.py\`):**
  1. Installed \`librosa>=0.10.2,<1.0.0\` (specifically \`librosa 0.11.0\`), \`soxr>=0.3.7\`, \`soundfile>=0.12.1\`, \`faster-whisper>=1.0.3\`, and \`nvidia-cudnn-cu12\`.
  2. Patched \`sage_studio/ui_speech_panel.py\` to register \`site-packages/torch/lib\` and \`site-packages/nvidia/*/bin\` DLL directories, auto-resolve \`${dir}\\bin\\ffmpeg.exe\`, and cache loaded Parakeet/Whisper models in \`_SPEECH_ENGINE_CACHE\`.

---

### 4.6 MusicStem Tab (\`Demucs\` Audio Stem Separation)
* **Symptom:** Running MusicStem failed with:
  \`Separation failed — RuntimeError: demucs is not installed. pip install demucs\`
* **Root Cause:**
  1. \`demucs\` was not installed in the initial portable environment.
  2. Older \`demucs 4.0.1\` fails on PyTorch 2.6+ because \`torch.load\` changed \`weights_only=True\` by default, raising \`WeightsUnpickler error\` on legacy Demucs checkpoints.
* **Fix Applied (\`fix_music_stem.py\`):**
  1. Installed \`demucs>=4.1.0\` (along with \`sphn>=0.1.12\`, \`lameenc>=1.2\`, \`julius>=0.2.3\`, \`einops\`, \`safetensors\`, and \`huggingface-hub\`) using \`--upgrade-strategy only-if-needed\` so the existing CUDA \`torch\` installation is automatically reused on GPU.
  2. \`demucs 4.1.0\` downloads \`htdemucs\`, \`htdemucs_ft\`, and \`htdemucs_6s\` in \`safetensors\` format from HuggingFace Hub (caching them inside \`${dir}\\user\\cache\\hf_hub\`) and uses \`weights_only=False\` for legacy checkpoints.
  3. Patched \`sage_studio/ui_music_panel.py\` to:
     - Ensure \`${dir}\\bin\` (\`ffmpeg.exe\` & \`ffprobe.exe\`) is always on \`PATH\`.
     - Cache loaded \`demucs.api.Separator\` instances in \`_DEMUCS_SEPARATOR_CACHE\` so separating multiple songs does not reload model weights from disk.
     - Pre-fill the default output folder to \`${dir}\\user\\outputs\\music_stems\\\`.

---

### 4.7 Live Debug \`📋 Log\` Tab & \`⚙️ Settings\` "Delete All User Data" Reset (\`add_log_tab.py\`)
* **\`📋 Log\` Tab:** Tees live \`sys.stdout\`/\`sys.stderr\`, Python \`logging\`, \`warnings\`, uncaught exceptions, \`QMessageBox\` popups, and panel worker events into an in-app viewer with keyword/severity filtering and 1-click System Diagnostics.
* **\`🗑️ Delete All User Data\` (in \`⚙️ Settings\`):** Resets the program back to its first-installed state by deleting all user-generated data (\`chats.json\`, \`favorites.json\`, \`prompt_templates.json\`, \`api_keys.json\`, \`voice_settings.json\`, \`window_state.json\`, \`studio_runtime.log\`, \`user/cache/temp\`, and all generated outputs in \`user/outputs/\`) while **strictly preserving** all downloaded AI models (\`models_gguf\`, \`models_image\`, \`hf_hub\`, \`torch\`, \`realesrgan_weights\`, \`whisper_models\`, \`local_models.json\`, \`image_models.json\`) and portable Python/FFmpeg dependencies.

---

## 5. Pinned Dependency Reference Matrix

If you ever manually install or upgrade packages inside \`${dir}\\python\\python.exe\`, keep these tested version constraints in mind:

| Feature / Tab | Key Packages | Critical Version / Constraint Note |
| :--- | :--- | :--- |
| **Core & GPU** | \`torch\`, \`torchvision\`, \`torchaudio\` | Installed from \`https://download.pytorch.org/whl/cu124\` (always pass \`--upgrade-strategy only-if-needed\` to \`pip\`) |
| **Local GGUF Chat** | \`llama-cpp-python\`, \`nvidia-cublas-cu12\` | Installed from \`https://abetlen.github.io/llama-cpp-python/whl/cu124\` + cuBLAS DLLs in \`llama_cpp/lib/\` |
| **Voice (Kokoro TTS)** | \`kokoro>=0.3.1\`, \`preshed==3.0.13\`, \`spacy\` | **Must pin \`preshed==3.0.13\`** (3.0.14 has a Cython \`ssize_t\` OverflowError on 64-bit Windows) |
| **SpeechText (ASR)** | \`librosa>=0.10.2,<1.0.0\`, \`soxr\`, \`faster-whisper\`, \`nvidia-cudnn-cu12\` | **Must keep \`librosa<1.0.0\`** (\`0.11.0\`) so \`numpy 1.26.x\` remains intact |
| **MusicStem (Demucs)** | \`demucs>=4.1.0\`, \`sphn>=0.1.12\`, \`lameenc>=1.2\`, \`julius>=0.2.3\` | **Use \`demucs>=4.1.0\`** for PyTorch 2.6+ \`safetensors\` & \`weights_only=False\` support |
| **Video Enhance** | \`realesrgan\`, \`gfpgan\`, \`basicsr\`, \`opencv-python\` | Requires 1-line \`torchvision.transforms.functional\` import patch in \`basicsr/data/degradations.py\` |

---

## 6. Moving or Backing Up Your Portable Studio

Because we eliminated hardcoded absolute paths and consolidated all data into \`${dir}\\user\\\`:
1. Close Sage Studio.
2. Copy the entire folder (\`Launch_Sage_Studio.bat\` + \`${dir}\\\`) to any new drive, folder, or Windows 10/11 PC.
3. Double-click \`Launch_Sage_Studio.bat\` on the new machine—all your chats, models, cached weights, and patches work immediately!
`;
}

export function generateRootLaunchSageBat(cfg: PortableExeConfig): string {
  const dir = cfg.portableFolderName;
  return `@echo off
setlocal
REM ============================================================================
REM Sage Model Chain Studio — Silent Portable Launcher
REM All user data, chats, images, audio, video, stems, inputs, outputs & caches
REM reside inside: %~dp0${dir}\\user\\
REM ============================================================================

set "PORTABLE_ROOT=%~dp0${dir}"
if not exist "%PORTABLE_ROOT%\\python\\pythonw.exe" (
    if exist "%~dp0dist\\${dir}\\python\\pythonw.exe" (
        set "PORTABLE_ROOT=%~dp0dist\\${dir}"
    ) else (
        echo [ERROR] Could not find "%PORTABLE_ROOT%\\python\\pythonw.exe".
        echo Make sure this .bat file is in the same folder as "${dir}".
        pause
        exit /b 1
    )
)

set "USER_DIR=%PORTABLE_ROOT%\\user"
if not exist "%USER_DIR%\\inputs" mkdir "%USER_DIR%\\inputs"
if not exist "%USER_DIR%\\outputs" mkdir "%USER_DIR%\\outputs"
if not exist "%USER_DIR%\\settings" mkdir "%USER_DIR%\\settings"
if not exist "%USER_DIR%\\cache\\temp" mkdir "%USER_DIR%\\cache\\temp"

set "PATH=%PORTABLE_ROOT%\\bin;%PORTABLE_ROOT%\\python;%PORTABLE_ROOT%\\python\\Scripts;%PATH%"
set "PYTHONNOUSERSITE=1"
set "SAGE_USER_DIR=%USER_DIR%"
set "SAGE_DATA_DIR=%USER_DIR%\\settings"
set "HF_HOME=%USER_DIR%\\cache\\hf_hub"
set "HF_HUB_CACHE=%USER_DIR%\\cache\\hf_hub"
set "TORCH_HOME=%USER_DIR%\\cache\\torch"
set "PIP_CACHE_DIR=%USER_DIR%\\cache\\pip_cache"
set "TEMP=%USER_DIR%\\cache\\temp"
set "TMP=%USER_DIR%\\cache\\temp"

cd /d "%PORTABLE_ROOT%\\app"
start "" /B "%PORTABLE_ROOT%\\python\\pythonw.exe" "%PORTABLE_ROOT%\\app\\main.py"
exit /b 0
`;
}

export function generateFixSpeechTextPy(cfg: PortableExeConfig): string {
  const dir = cfg.portableFolderName;
  return `#!/usr/bin/env python3
"""
Sage Model Chain Studio — SpeechText (Parakeet & faster-whisper) Portable Fixer
Fixes:
  1. "ImportError: ParakeetFeatureExtractor requires the librosa library"
     by installing librosa (pinned <1.0.0 so numpy/basicsr/spacy stay 100% compatible),
     soxr, soundfile, faster-whisper, and nvidia-cudnn-cu12 inside "${dir}/python".
  2. Patches "${dir}/app/sage_studio/ui_speech_panel.py":
     - Caches loaded Parakeet & faster-whisper models in _SPEECH_ENGINE_CACHE
       so subsequent transcriptions and mic recordings run immediately.
     - Automatically locates portable "${dir}/bin/ffmpeg.exe" and runs it silently
       with CREATE_NO_WINDOW (0x08000000).
     - Registers PyTorch & NVIDIA CUDA/cuDNN DLL folders so faster-whisper (ctranslate2)
       runs on GPU without missing DLL errors (with automatic CPU int8 fallback).
     - Routes microphone recordings to "${dir}/user/outputs/speech_recordings/".

Run from the folder containing "${dir}":
    python fix_speech_text.py
"""

import os
import subprocess
import sys
from pathlib import Path

PORTABLE_FOLDER_NAME = "${dir}"
CREATE_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)

PATCHED_SPEECH_WORKER_LINES = [
    "_SPEECH_ENGINE_CACHE = {}",
    "",
    "",
    "def _register_portable_cuda_dlls():",
    '    if sys.platform != "win32":',
    "        return",
    "    try:",
    "        site_pkg = os.path.join(os.path.dirname(sys.executable), 'Lib', 'site-packages')",
    "        dll_dirs = [os.path.join(site_pkg, 'torch', 'lib')]",
    "        nv_root = os.path.join(site_pkg, 'nvidia')",
    "        if os.path.isdir(nv_root):",
    "            for sub in os.listdir(nv_root):",
    "                cand = os.path.join(nv_root, sub, 'bin')",
    "                if os.path.isdir(cand):",
    "                    dll_dirs.append(cand)",
    "        path_env = os.environ.get('PATH', '')",
    "        for d in dll_dirs:",
    "            if os.path.isdir(d):",
    "                if d not in path_env:",
    "                    path_env = d + os.pathsep + path_env",
    "                if hasattr(os, 'add_dll_directory'):",
    "                    try:",
    "                        os.add_dll_directory(d)",
    "                    except Exception:",
    "                        pass",
    "        os.environ['PATH'] = path_env",
    "    except Exception:",
    "        pass",
    "",
    "",
    "class SpeechToTextWorker(QThread):",
    "    progress = pyqtSignal(int, int, str)  # chunks_done, total_chunks, eta_str",
    "    log = pyqtSignal(str)",
    "    finished_ok = pyqtSignal(str)",
    "    finished_err = pyqtSignal(str)",
    "",
    "    def __init__(self, input_path, engine, model_ref, chunk_seconds):",
    "        super().__init__()",
    "        self.input_path = input_path",
    "        self.engine = engine          # 'parakeet' or 'whisper'",
    "        self.model_ref = model_ref    # HF model id, or whisper model size",
    "        self.chunk_seconds = chunk_seconds",
    "        self._stop_requested = False",
    "        self._tmp_wav = None",
    "",
    "    def request_stop(self):",
    "        self._stop_requested = True",
    "",
    "    def run(self):",
    "        try:",
    "            self._run()",
    "        except _CancelledError:",
    '            self.log.emit("Cancelled by user.")',
    '            self.finished_err.emit("Cancelled by user.")',
    "        except Exception as e:",
    '            self.finished_err.emit(f"{type(e).__name__}: {e}")',
    "        finally:",
    "            if self._tmp_wav and os.path.exists(self._tmp_wav):",
    "                try:",
    "                    os.remove(self._tmp_wav)",
    "                except OSError:",
    "                    pass",
    "",
    "    def _check_cancel(self):",
    "        if self._stop_requested:",
    "            raise _CancelledError()",
    "",
    "    def _normalize_to_wav(self):",
    '        ffmpeg = shutil.which("ffmpeg")',
    "        if not ffmpeg:",
    "            cand = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'bin', 'ffmpeg.exe'))",
    "            if os.path.exists(cand):",
    "                ffmpeg = cand",
    "        if not ffmpeg:",
    "            raise RuntimeError(",
    '                "ffmpeg is not on your PATH or in SageStudio_Portable/bin/ffmpeg.exe."',
    "            )",
    '        fd, tmp_path = tempfile.mkstemp(suffix=".wav")',
    "        os.close(fd)",
    "        self._tmp_wav = tmp_path",
    "        cmd = [",
    '            ffmpeg, "-y", "-i", self.input_path,',
    '            "-ac", "1", "-ar", "16000", "-vn", tmp_path,',
    "        ]",
    "        result = subprocess.run(",
    "            cmd,",
    "            capture_output=True,",
    "            text=True,",
    "            creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0x08000000),",
    "        )",
    "        if result.returncode != 0:",
    '            raise RuntimeError(f"ffmpeg failed to decode input file: {result.stderr[-800:]}")',
    "        return tmp_path",
    "",
    "    def _build_engine(self):",
    "        _register_portable_cuda_dlls()",
    "        cache_key = (self.engine, self.model_ref)",
    "        cached = _SPEECH_ENGINE_CACHE.get(cache_key)",
    "        if cached is not None:",
    '            self.log.emit(f"Using cached {self.engine} model ({self.model_ref})...")',
    "            return cached",
    "",
    '        if self.engine == "parakeet":',
    "            try:",
    "                import librosa  # noqa: F401",
    "                from transformers import pipeline",
    "            except ImportError as exc:",
    '                raise RuntimeError(f"Missing dependency for Parakeet ({exc}). Run: pip install librosa<1.0.0")',
    "            device = 0 if _cuda_available() else -1",
    '            self.log.emit(f"Loading Parakeet model ({self.model_ref}) (first run downloads weights)...")',
    '            pipe = pipeline("automatic-speech-recognition", model=self.model_ref, device=device)',
    '            res = ("parakeet", pipe)',
    "            _SPEECH_ENGINE_CACHE[cache_key] = res",
    "            return res",
    "        else:",
    "            try:",
    "                from faster_whisper import WhisperModel",
    "            except ImportError:",
    '                raise RuntimeError("faster-whisper is not installed. " + SPEECH_PIP_HINT)',
    '            device = "cuda" if _cuda_available() else "cpu"',
    '            compute_type = "float16" if _cuda_available() else "int8"',
    '            self.log.emit(f"Loading faster-whisper model ({self.model_ref}) on {device.upper()}...")',
    "            try:",
    "                model = WhisperModel(",
    "                    self.model_ref, device=device, compute_type=compute_type,",
    "                    download_root=WHISPER_MODEL_DIR,",
    "                )",
    "            except Exception as cuda_err:",
    '                if device == "cuda":',
    '                    self.log.emit(f"CUDA Whisper init note ({cuda_err}); falling back to CPU int8...")',
    "                    model = WhisperModel(",
    '                        self.model_ref, device="cpu", compute_type="int8",',
    "                        download_root=WHISPER_MODEL_DIR,",
    "                    )",
    "                else:",
    "                    raise",
    '            res = ("whisper", model)',
    "            _SPEECH_ENGINE_CACHE[cache_key] = res",
    "            return res",
    "",
    "    def _transcribe_chunk(self, kind, engine_obj, chunk_array, sample_rate):",
    "        import numpy as np",
    "        chunk_array = np.ascontiguousarray(chunk_array, dtype=np.float32).reshape(-1)",
    '        if kind == "parakeet":',
    '            result = engine_obj({"array": chunk_array, "sampling_rate": sample_rate})',
    "            if isinstance(result, list):",
    "                result = result[0] if result else {}",
    '            return (result.get("text") or "").strip()',
    "        else:",
    '            segments, _info = engine_obj.transcribe(chunk_array, language="en")',
    '            return " ".join(seg.text.strip() for seg in segments).strip()',
    "",
    "    def _run(self):",
    "        try:",
    "            import soundfile as sf",
    "            import numpy as np",
    "        except ImportError:",
    '            raise RuntimeError("soundfile/numpy are not installed. " + SPEECH_PIP_HINT)',
    "",
    "        if _cuda_available():",
    '            self.log.emit("Device: GPU (CUDA detected).")',
    "        else:",
    '            self.log.emit("Device: CPU (no CUDA detected -- this will be slow).")',
    "",
    '        self.log.emit("Decoding input audio to 16kHz mono WAV...")',
    "        wav_path = self._normalize_to_wav()",
    "        self._check_cancel()",
    "",
    '        audio, sample_rate = sf.read(wav_path, dtype="float32", always_2d=False)',
    "        if audio.ndim > 1:",
    "            audio = audio.mean(axis=1)",
    "        total_samples = len(audio)",
    "        if total_samples == 0:",
    '            raise RuntimeError("No audio data found (empty or unreadable file).")',
    "",
    "        chunk_samples = max(1, int(self.chunk_seconds * sample_rate))",
    "        total_chunks = max(1, (total_samples + chunk_samples - 1) // chunk_samples)",
    "",
    "        kind, engine_obj = self._build_engine()",
    "        self._check_cancel()",
    "",
    "        import time",
    "        start_time = time.time()",
    "        pieces = []",
    "        for i in range(total_chunks):",
    "            self._check_cancel()",
    "            start = i * chunk_samples",
    "            end = min(total_samples, start + chunk_samples)",
    "            chunk = audio[start:end]",
    "",
    "            text = self._transcribe_chunk(kind, engine_obj, chunk, sample_rate)",
    "            if text:",
    "                pieces.append(text)",
    "",
    "            done = i + 1",
    "            elapsed = time.time() - start_time",
    "            rate = elapsed / done if done else 0.0",
    "            remaining = (total_chunks - done) * rate",
    '            eta_str = _format_eta(remaining) if done < total_chunks else "00:00:00"',
    "            self.progress.emit(done, total_chunks, eta_str)",
    '            self.log.emit(f"Transcribed chunk {done}/{total_chunks}.")',
    "",
    '        transcript = " ".join(pieces).strip()',
    "        if not transcript:",
    '            raise RuntimeError("Transcription produced no text (silent or unreadable audio?).")',
    "",
    "        self.finished_ok.emit(transcript)",
    "",
    "",
]


def locate_portable_root() -> Path | None:
    cwd = Path.cwd()
    script_dir = Path(__file__).resolve().parent
    candidates = [
        cwd / PORTABLE_FOLDER_NAME,
        cwd / "dist" / PORTABLE_FOLDER_NAME,
        cwd.parent / PORTABLE_FOLDER_NAME,
        script_dir / PORTABLE_FOLDER_NAME,
        script_dir / "dist" / PORTABLE_FOLDER_NAME,
    ]
    if cwd.name == PORTABLE_FOLDER_NAME:
        candidates.insert(0, cwd)
    for c in candidates:
        if (c / "python" / "python.exe").exists() or (c / "app").exists():
            return c.resolve()
    return None


def install_speech_dependencies(py_exe: Path) -> None:
    print(f"=== [1/3] Installing librosa (<1.0.0), soxr, soundfile & faster-whisper in {py_exe} ===")
    pkgs = [
        "librosa>=0.10.2,<1.0.0",
        "soxr>=0.3.7",
        "soundfile>=0.12.1",
        "faster-whisper>=1.0.3",
    ]
    subprocess.check_call(
        [
            str(py_exe),
            "-m",
            "pip",
            "install",
            "--upgrade-strategy",
            "only-if-needed",
            "--no-warn-script-location",
        ]
        + pkgs,
    )
    # Also install nvidia-cudnn-cu12 on Windows if CUDA is present so faster-whisper GPU has cuDNN 9 DLLs
    if sys.platform == "win32":
        subprocess.run(
            [
                str(py_exe),
                "-m",
                "pip",
                "install",
                "--upgrade-strategy",
                "only-if-needed",
                "--no-warn-script-location",
                "nvidia-cudnn-cu12",
            ],
            check=False,
        )


def patch_speech_panel(app_root: Path) -> None:
    print("\\n=== [2/3] Patching sage_studio/ui_speech_panel.py ===")
    speech_panel = app_root / "sage_studio" / "ui_speech_panel.py"
    if not speech_panel.exists():
        print(f"  [WARN] Could not find {speech_panel}")
        return

    stxt = speech_panel.read_text(encoding="utf-8")
    if "import sys" not in stxt:
        stxt = "import sys\\n" + stxt

    start_idx = stxt.find("_SPEECH_ENGINE_CACHE = {}")
    if start_idx == -1:
        start_idx = stxt.find("class SpeechToTextWorker(QThread):")
    end_idx = stxt.find("class MicrophoneRecorder(QThread):", start_idx) if start_idx != -1 else -1

    if start_idx != -1 and end_idx != -1:
        stxt = stxt[:start_idx] + "\\n".join(PATCHED_SPEECH_WORKER_LINES) + stxt[end_idx:]

    old_s = "            from .constants import DATA_DIR\\n            recordings_dir = os.path.join(DATA_DIR, 'recordings')"
    new_s = "            from .constants import RECORDINGS_DIR\\n            recordings_dir = RECORDINGS_DIR"
    if old_s in stxt:
        stxt = stxt.replace(old_s, new_s)

    speech_panel.write_text(stxt, encoding="utf-8")
    print(f"  [PATCHED] {speech_panel}")


def verify_parakeet_extractor(py_exe: Path) -> None:
    print("\\n=== [3/3] Verifying librosa & ParakeetFeatureExtractor ===")
    cmd = [
        str(py_exe),
        "-c",
        (
            "import librosa; "
            "from transformers.models.parakeet.feature_extraction_parakeet import ParakeetFeatureExtractor; "
            "fe = ParakeetFeatureExtractor(); "
            "print('  [OK] librosa', librosa.__version__, '+ ParakeetFeatureExtractor initialized successfully!')"
        ),
    ]
    subprocess.check_call(cmd)


def main() -> None:
    print("=== Sage Studio Portable — SpeechText (Parakeet & faster-whisper) Fixer ===")
    portable_root = locate_portable_root()
    if portable_root is None:
        print(f"[ERROR] Could not find '{PORTABLE_FOLDER_NAME}' next to this script.")
        return

    print(f"Found portable installation at: {portable_root}\\n")
    py_exe = portable_root / "python" / "python.exe"
    app_dir = portable_root / "app"

    if py_exe.exists():
        install_speech_dependencies(py_exe)
    if app_dir.exists():
        patch_speech_panel(app_dir)
    if py_exe.exists():
        verify_parakeet_extractor(py_exe)

    print("\\nSUCCESS! Restart Sage Studio (or re-run your transcription) — SpeechText is ready!")


if __name__ == "__main__":
    main()
`;
}

export function generateFixKokoroTtsHotfixPy(cfg: PortableExeConfig): string {
  const dir = cfg.portableFolderName;
  return `#!/usr/bin/env python3
"""
Sage Model Chain Studio — All-in-One Portable Upgrader:
  1. Redirects ALL user data, chats, images, audio, video, stems, inputs, outputs,
     temp files, and model caches into "${dir}/user/" (and migrates existing data).
  2. Fixes Kokoro TTS ("OverflowError: Python int too large to convert to C ssize_t"
     and VoiceWorker Tensor->NumPy conversion with 'import re').
  3. Fixes SpeechText Parakeet & faster-whisper ("ImportError: ParakeetFeatureExtractor
     requires the librosa library" + CUDA DLL paths + model caching).
  4. Installs silent subprocess guard (CREATE_NO_WINDOW) + QFileDialog default-folder hook.
  5. Updates Launch_Sage_Studio.bat in your root folder.

Run from the folder containing "${dir}":
    python fix_kokoro_tts.py
"""

import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

PORTABLE_FOLDER_NAME = "${dir}"
CREATE_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)

SITECUSTOMIZE_LINES = [
    '"""Auto-loaded by Portable Python: silent subprocesses + unified user/ folder hooks."""',
    "import os",
    "import sys",
    "import subprocess",
    "from pathlib import Path",
    "",
    'if sys.platform == "win32":',
    '    _CREATE_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)',
    "    _OrigPopenInit = subprocess.Popen.__init__",
    "",
    "    def _silent_popen_init(self, *args, **kwargs):",
    '        if kwargs.get("creationflags") is None:',
    '            kwargs["creationflags"] = _CREATE_NO_WINDOW',
    "        else:",
    '            kwargs["creationflags"] |= _CREATE_NO_WINDOW',
    "",
    '        if kwargs.get("startupinfo") is None:',
    "            si = subprocess.STARTUPINFO()",
    "            si.dwFlags |= subprocess.STARTF_USESHOWWINDOW",
    "            si.wShowWindow = subprocess.SW_HIDE",
    '            kwargs["startupinfo"] = si',
    "        _OrigPopenInit(self, *args, **kwargs)",
    "",
    "    subprocess.Popen.__init__ = _silent_popen_init",
    "",
    "# Ensure SAGE_USER_DIR and all cache/temp env vars point inside SageStudio_Portable/user",
    "_portable_root = Path(sys.executable).resolve().parent.parent",
    '_user_dir = Path(os.environ.setdefault("SAGE_USER_DIR", str(_portable_root / "user")))',
    'os.environ.setdefault("SAGE_DATA_DIR", str(_user_dir / "settings"))',
    'os.environ.setdefault("HF_HOME", str(_user_dir / "cache" / "hf_hub"))',
    'os.environ.setdefault("HF_HUB_CACHE", str(_user_dir / "cache" / "hf_hub"))',
    'os.environ.setdefault("TORCH_HOME", str(_user_dir / "cache" / "torch"))',
    'os.environ.setdefault("PIP_CACHE_DIR", str(_user_dir / "cache" / "pip_cache"))',
    "_temp_dir = _user_dir / 'cache' / 'temp'",
    "try:",
    "    _temp_dir.mkdir(parents=True, exist_ok=True)",
    '    os.environ["TEMP"] = str(_temp_dir)',
    '    os.environ["TMP"] = str(_temp_dir)',
    "except Exception:",
    "    pass",
    "",
    "# Redirect detached pythonw.exe stdout/stderr to user/cache/studio_runtime.log",
    "exe_name = Path(sys.executable).name.lower()",
    'if "pythonw" in exe_name or sys.stdout is None or sys.stderr is None:',
    "    try:",
    '        _log_dir = _user_dir / "cache"',
    "        _log_dir.mkdir(parents=True, exist_ok=True)",
    '        _log_file = open(_log_dir / "studio_runtime.log", "a", encoding="utf-8", buffering=1)',
    "        sys.stdout = _log_file",
    "        sys.stderr = _log_file",
    "    except Exception:",
    '        sys.stdout = open(os.devnull, "w")',
    '        sys.stderr = open(os.devnull, "w")',
]

CONSTANTS_USER_BLOCK_LINES = [
    "APP_ROOT = os.path.dirname(os.path.abspath(__file__))",
    "",
    "# Unified Portable User Directory: all user data, inputs, outputs, settings & caches live in user/",
    "USER_ROOT = os.environ.get(",
    '    "SAGE_USER_DIR",',
    '    os.path.abspath(os.path.join(APP_ROOT, "..", "..", "user")),',
    ")",
    'INPUTS_DIR = os.path.join(USER_ROOT, "inputs")',
    'OUTPUTS_DIR = os.path.join(USER_ROOT, "outputs")',
    'DATA_DIR = os.path.join(USER_ROOT, "settings")',
    'CACHE_DIR = os.path.join(USER_ROOT, "cache")',
    "",
    'AUDIO_DIR = os.path.join(OUTPUTS_DIR, "audio_tts")',
    'IMAGE_OUTPUT_DIR = os.path.join(OUTPUTS_DIR, "images")',
    'VIDEO_OUTPUT_DIR = os.path.join(OUTPUTS_DIR, "video_upscaled")',
    'MUSIC_OUTPUT_DIR = os.path.join(OUTPUTS_DIR, "music_stems")',
    'RECORDINGS_DIR = os.path.join(OUTPUTS_DIR, "speech_recordings")',
    'REA_OUTPUT_DIR = os.path.join(OUTPUTS_DIR, "rea_reports")',
    "",
    'KOKORO_MODEL_DIR = os.path.join(CACHE_DIR, "hf_hub")',
    "",
    'CHATS_FILE = os.path.join(DATA_DIR, "chats.json")',
    'KEYS_FILE = os.path.join(DATA_DIR, "api_keys.json")',
    'FAVORITES_FILE = os.path.join(DATA_DIR, "favorites.json")',
    'LOCAL_MODELS_FILE = os.path.join(DATA_DIR, "local_models.json")',
    'IMAGE_MODELS_FILE = os.path.join(DATA_DIR, "image_models.json")',
    'VOICE_FILE = os.path.join(DATA_DIR, "voice_settings.json")',
    'PROMPT_TEMPLATES_FILE = os.path.join(DATA_DIR, "prompt_templates.json")',
    "",
    "for _d in (",
    "    INPUTS_DIR, OUTPUTS_DIR, DATA_DIR, CACHE_DIR,",
    "    AUDIO_DIR, IMAGE_OUTPUT_DIR, VIDEO_OUTPUT_DIR,",
    "    MUSIC_OUTPUT_DIR, RECORDINGS_DIR, REA_OUTPUT_DIR, KOKORO_MODEL_DIR,",
    "):",
    "    os.makedirs(_d, exist_ok=True)",
    "",
    'os.environ["HF_HUB_CACHE"] = KOKORO_MODEL_DIR',
    'os.environ["HF_HOME"] = KOKORO_MODEL_DIR',
    'os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS", "1")',
    "",
    "# Default all QFileDialog file/folder pickers to user/inputs and user/outputs",
    "try:",
    "    from PyQt6.QtWidgets import QFileDialog as _QFD",
    "    _orig_open_file = _QFD.getOpenFileName",
    "    _orig_open_files = _QFD.getOpenFileNames",
    "    _orig_open_dir = _QFD.getExistingDirectory",
    "    _orig_save_file = _QFD.getSaveFileName",
    "",
    '    def _patched_open_file(parent=None, caption="", directory="", *args, **kwargs):',
    "        return _orig_open_file(parent, caption, directory or INPUTS_DIR, *args, **kwargs)",
    "",
    '    def _patched_open_files(parent=None, caption="", directory="", *args, **kwargs):',
    "        return _orig_open_files(parent, caption, directory or INPUTS_DIR, *args, **kwargs)",
    "",
    '    def _patched_open_dir(parent=None, caption="", directory="", *args, **kwargs):',
    "        return _orig_open_dir(parent, caption, directory or INPUTS_DIR, *args, **kwargs)",
    "",
    '    def _patched_save_file(parent=None, caption="", directory="", *args, **kwargs):',
    "        if not directory:",
    "            directory = OUTPUTS_DIR",
    "        elif not os.path.isabs(directory):",
    "            directory = os.path.join(OUTPUTS_DIR, directory)",
    "        return _orig_save_file(parent, caption, directory, *args, **kwargs)",
    "",
    "    _QFD.getOpenFileName = staticmethod(_patched_open_file)",
    "    _QFD.getOpenFileNames = staticmethod(_patched_open_files)",
    "    _QFD.getExistingDirectory = staticmethod(_patched_open_dir)",
    "    _QFD.getSaveFileName = staticmethod(_patched_save_file)",
    "except Exception:",
    "    pass",
    "",
]

PATCHED_VOICE_WORKER_LINES = [
    "_KOKORO_PIPELINE_CACHE = {}",
    "",
    "",
    "class VoiceWorker(QThread):",
    "    finished_ok = pyqtSignal(str)",
    "    finished_err = pyqtSignal(str)",
    "",
    "    def __init__(self, text, voice, speed, output_path, use_gpu, clean_text):",
    "        super().__init__()",
    "        self.text = text",
    "        self.voice = voice",
    "        self.speed = speed",
    "        self.output_path = output_path",
    "        self.use_gpu = use_gpu",
    "        self.clean_text = clean_text",
    "",
    "    def run(self):",
    "        try:",
    "            try:",
    "                import re",
    "                import numpy as np",
    "                import soundfile as sf",
    "                with warnings.catch_warnings():",
    '                    warnings.simplefilter("ignore", category=FutureWarning)',
    '                    warnings.simplefilter("ignore", category=UserWarning)',
    "                    from kokoro import KPipeline",
    "            except ImportError:",
    "                raise RuntimeError(",
    '                    "Kokoro not installed. Run: pip install kokoro soundfile numpy preshed==3.0.13"',
    "                )",
    "            text = self.text",
    "            if self.clean_text:",
    "                text = clean_text_for_speech(text)",
    '            text = re.sub("[0-9]{15,}", lambda m: " ".join(m.group(0)), text)',
    "            if not text.strip():",
    '                raise RuntimeError("After cleaning, there is no text left to synthesize.")',
    "",
    '            device = "cuda" if (self.use_gpu and _cuda_available()) else "cpu"',
    '            lang = "a" if self.voice.startswith("a") else "b"',
    "            cache_key = (lang, device)",
    "",
    "            with warnings.catch_warnings():",
    '                warnings.simplefilter("ignore", category=FutureWarning)',
    '                warnings.simplefilter("ignore", category=UserWarning)',
    "                pipeline = _KOKORO_PIPELINE_CACHE.get(cache_key)",
    "                if pipeline is None:",
    '                    pipeline = KPipeline(lang_code=lang, device=device, repo_id="hexgrad/Kokoro-82M")',
    "                    _KOKORO_PIPELINE_CACHE[cache_key] = pipeline",
    "",
    "                chunks = []",
    "                for _, _, audio in pipeline(text, voice=self.voice, speed=self.speed):",
    "                    if audio is None:",
    "                        continue",
    '                    if hasattr(audio, "detach"):',
    "                        audio = audio.detach().cpu().numpy()",
    "                    arr = np.asarray(audio, dtype=np.float32).reshape(-1)",
    "                    if arr.size > 0:",
    "                        chunks.append(arr)",
    "",
    "            if not chunks:",
    '                raise RuntimeError("Kokoro returned no audio chunks.")',
    "            os.makedirs(os.path.dirname(self.output_path), exist_ok=True)",
    "            sf.write(self.output_path, np.concatenate(chunks), 24000)",
    "            self.finished_ok.emit(self.output_path)",
    "        except Exception as e:",
    '            self.finished_err.emit(f"{type(e).__name__}: {e}")',
    "",
    "",
]

LAUNCH_BAT_LINES = [
    "@echo off",
    "setlocal",
    f'set "PORTABLE_ROOT=%~dp0{PORTABLE_FOLDER_NAME}"',
    'set "USER_DIR=%PORTABLE_ROOT%\\\\user"',
    'if not exist "%USER_DIR%\\\\inputs" mkdir "%USER_DIR%\\\\inputs"',
    'if not exist "%USER_DIR%\\\\outputs" mkdir "%USER_DIR%\\\\outputs"',
    'if not exist "%USER_DIR%\\\\settings" mkdir "%USER_DIR%\\\\settings"',
    'if not exist "%USER_DIR%\\\\cache\\\\temp" mkdir "%USER_DIR%\\\\cache\\\\temp"',
    'set "PATH=%PORTABLE_ROOT%\\\\bin;%PORTABLE_ROOT%\\\\python;%PORTABLE_ROOT%\\\\python\\\\Scripts;%PATH%"',
    'set "PYTHONNOUSERSITE=1"',
    'set "SAGE_USER_DIR=%USER_DIR%"',
    'set "SAGE_DATA_DIR=%USER_DIR%\\\\settings"',
    'set "HF_HOME=%USER_DIR%\\\\cache\\\\hf_hub"',
    'set "HF_HUB_CACHE=%USER_DIR%\\\\cache\\\\hf_hub"',
    'set "TORCH_HOME=%USER_DIR%\\\\cache\\\\torch"',
    'set "PIP_CACHE_DIR=%USER_DIR%\\\\cache\\\\pip_cache"',
    'set "TEMP=%USER_DIR%\\\\cache\\\\temp"',
    'set "TMP=%USER_DIR%\\\\cache\\\\temp"',
    'cd /d "%PORTABLE_ROOT%\\\\app"',
    'start "" /B "%PORTABLE_ROOT%\\\\python\\\\pythonw.exe" "%PORTABLE_ROOT%\\\\app\\\\main.py"',
    "exit /b 0",
]


def locate_portable_root() -> Path | None:
    cwd = Path.cwd()
    script_dir = Path(__file__).resolve().parent
    candidates = [
        cwd / PORTABLE_FOLDER_NAME,
        cwd / "dist" / PORTABLE_FOLDER_NAME,
        cwd.parent / PORTABLE_FOLDER_NAME,
        script_dir / PORTABLE_FOLDER_NAME,
        script_dir / "dist" / PORTABLE_FOLDER_NAME,
    ]
    if cwd.name == PORTABLE_FOLDER_NAME:
        candidates.insert(0, cwd)
    for c in candidates:
        if (c / "python" / "python.exe").exists() or (c / "app").exists():
            return c.resolve()
    return None


def create_and_migrate_user_folder(portable_root: Path) -> Path:
    user_dir = portable_root / "user"
    subdirs = [
        user_dir / "inputs" / "models_gguf",
        user_dir / "inputs" / "models_image",
        user_dir / "inputs" / "video",
        user_dir / "inputs" / "audio",
        user_dir / "inputs" / "rea",
        user_dir / "outputs" / "images",
        user_dir / "outputs" / "audio_tts",
        user_dir / "outputs" / "video_upscaled",
        user_dir / "outputs" / "music_stems",
        user_dir / "outputs" / "speech_recordings",
        user_dir / "outputs" / "rea_reports",
        user_dir / "settings",
        user_dir / "cache" / "hf_hub",
        user_dir / "cache" / "torch",
        user_dir / "cache" / "realesrgan_weights",
        user_dir / "cache" / "whisper_models",
        user_dir / "cache" / "pip_cache",
        user_dir / "cache" / "temp",
    ]
    for d in subdirs:
        d.mkdir(parents=True, exist_ok=True)

    # Migrate any existing files from old app/sage_studio/sage_data or old data/
    old_locations = [
        portable_root / "app" / "sage_studio" / "sage_data",
        portable_root / "data" / "sage_data",
    ]
    for old_data in old_locations:
        if not old_data.exists():
            continue
        for item in old_data.iterdir():
            if item.is_file() and item.suffix == ".json":
                dest = user_dir / "settings" / item.name
                if not dest.exists():
                    shutil.copy2(item, dest)
            elif item.is_dir() and item.name == "audio":
                for f in item.iterdir():
                    dest = user_dir / "outputs" / "audio_tts" / f.name
                    if not dest.exists() and f.is_file():
                        shutil.copy2(f, dest)
            elif item.is_dir() and item.name == "generated_images":
                for f in item.iterdir():
                    dest = user_dir / "outputs" / "images" / f.name
                    if not dest.exists() and f.is_file():
                        shutil.copy2(f, dest)

    # Migrate old data/hf_cache or app/sage_studio/sage_data/kokoro_model if present
    old_hf = portable_root / "app" / "sage_studio" / "sage_data" / "kokoro_model"
    if old_hf.exists():
        for item in old_hf.iterdir():
            dest = user_dir / "cache" / "hf_hub" / item.name
            if not dest.exists():
                if item.is_dir():
                    shutil.copytree(item, dest, dirs_exist_ok=True)
                else:
                    shutil.copy2(item, dest)

    print(f"  [OK] Configured unified user folder -> {user_dir}")
    return user_dir


def patch_app_for_user_folder_and_kokoro(app_root: Path) -> None:
    # 1. Patch sage_studio/constants.py to route all paths into SageStudio_Portable/user/
    constants_path = app_root / "sage_studio" / "constants.py"
    if constants_path.exists():
        txt = constants_path.read_text(encoding="utf-8")
        s_idx = txt.find("APP_ROOT = os.path.dirname(os.path.abspath(__file__))")
        e_idx = txt.find("__all__ =", s_idx) if s_idx != -1 else -1
        if s_idx != -1 and e_idx != -1:
            txt = txt[:s_idx] + "\\n".join(CONSTANTS_USER_BLOCK_LINES) + txt[e_idx:]
        txt = txt.replace(
            'REALESRGAN_MODEL_DIR = os.path.join(DATA_DIR, "realesrgan_weights")',
            'REALESRGAN_MODEL_DIR = os.path.join(CACHE_DIR, "realesrgan_weights")',
        )
        txt = txt.replace(
            'DEMUCS_MODEL_DIR = os.path.join(DATA_DIR, "demucs_models")',
            'DEMUCS_MODEL_DIR = os.path.join(CACHE_DIR, "torch")',
        )
        txt = txt.replace(
            'WHISPER_MODEL_DIR = os.path.join(DATA_DIR, "whisper_models")',
            'WHISPER_MODEL_DIR = os.path.join(CACHE_DIR, "whisper_models")',
        )
        constants_path.write_text(txt, encoding="utf-8")
        print(f"  [PATCHED] {constants_path} (all paths -> user/)")

    # 2. Patch sage_studio/ui_video_panel.py so upscaled videos save to user/outputs/video_upscaled/
    video_panel = app_root / "sage_studio" / "ui_video_panel.py"
    if video_panel.exists():
        vtxt = video_panel.read_text(encoding="utf-8")
        old_v = '        base, ext = os.path.splitext(path)\\n        output_path = f"{base}_enhanced{ext or \\\'.mp4\\\'}"'
        new_v = (
            '        from .constants import VIDEO_OUTPUT_DIR\\n'
            '        os.makedirs(VIDEO_OUTPUT_DIR, exist_ok=True)\\n'
            '        base, ext = os.path.splitext(os.path.basename(path))\\n'
            '        output_path = os.path.join(VIDEO_OUTPUT_DIR, f"{base}_enhanced{ext or \\\'.mp4\\\'}")'
        )
        if old_v in vtxt:
            vtxt = vtxt.replace(old_v, new_v)
            video_panel.write_text(vtxt, encoding="utf-8")
            print(f"  [PATCHED] {video_panel} (outputs -> user/outputs/video_upscaled)")

    # 3. Patch sage_studio/ui_music_panel.py so Demucs stems save to user/outputs/music_stems/
    music_panel = app_root / "sage_studio" / "ui_music_panel.py"
    if music_panel.exists():
        mtxt = music_panel.read_text(encoding="utf-8")
        old_m = "        if not self.output_dir_edit.text():\\n            self.output_dir_edit.setText(os.path.dirname(path))"
        new_m = (
            "        from .constants import MUSIC_OUTPUT_DIR\\n"
            "        if not self.output_dir_edit.text():\\n"
            "            self.output_dir_edit.setText(MUSIC_OUTPUT_DIR)"
        )
        if old_m in mtxt:
            mtxt = mtxt.replace(old_m, new_m)
            music_panel.write_text(mtxt, encoding="utf-8")
            print(f"  [PATCHED] {music_panel} (outputs -> user/outputs/music_stems)")

    # 4. Patch sage_studio/ui_speech_panel.py so mic recordings save to user/outputs/speech_recordings/
    speech_panel = app_root / "sage_studio" / "ui_speech_panel.py"
    if speech_panel.exists():
        stxt = speech_panel.read_text(encoding="utf-8")
        old_s = "            from .constants import DATA_DIR\\n            recordings_dir = os.path.join(DATA_DIR, 'recordings')"
        new_s = "            from .constants import RECORDINGS_DIR\\n            recordings_dir = RECORDINGS_DIR"
        if old_s in stxt:
            stxt = stxt.replace(old_s, new_s)
            speech_panel.write_text(stxt, encoding="utf-8")
            print(f"  [PATCHED] {speech_panel} (outputs -> user/outputs/speech_recordings)")

    # 5. Patch sage_studio/utils.py & auto_config.py for CREATE_NO_WINDOW
    for rel in ("sage_studio/utils.py", "sage_studio/auto_config.py"):
        fpath = app_root / rel
        if fpath.exists():
            utxt = fpath.read_text(encoding="utf-8")
            if "CREATE_NO_WINDOW" not in utxt and "subprocess.run(" in utxt:
                utxt = utxt.replace(
                    "capture_output=True, text=True,",
                    "capture_output=True, text=True, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0x08000000),",
                )
                fpath.write_text(utxt, encoding="utf-8")

    # 6. Patch sage_studio/workers.py (VoiceWorker with import re + safe Tensor->NumPy)
    workers_path = app_root / "sage_studio" / "workers.py"
    if workers_path.exists():
        wtxt = workers_path.read_text(encoding="utf-8")
        start_idx = wtxt.find("_KOKORO_PIPELINE_CACHE = {}")
        if start_idx == -1:
            start_idx = wtxt.find("class VoiceWorker(QThread):")
        end_idx = wtxt.find("# ---- Image generation", start_idx) if start_idx != -1 else -1
        if end_idx == -1 and start_idx != -1:
            end_idx = wtxt.find("FAMILY_SINGLE_FILE_CLASS", start_idx)
        if start_idx != -1 and end_idx != -1:
            replacement = "\\n".join(PATCHED_VOICE_WORKER_LINES)
            wtxt = wtxt[:start_idx] + replacement + wtxt[end_idx:]
            workers_path.write_text(wtxt, encoding="utf-8")
            print(f"  [PATCHED] {workers_path} (VoiceWorker with 'import re' & Tensor conversion)")


def fix_preshed_spacy_and_librosa(py_exe: Path) -> None:
    print(f"  [OK] Ensuring preshed==3.0.13 & librosa<1.0.0 in {py_exe}...")
    subprocess.check_call(
        [
            str(py_exe),
            "-m",
            "pip",
            "install",
            "--upgrade-strategy",
            "only-if-needed",
            "preshed==3.0.13",
            "librosa>=0.10.2,<1.0.0",
            "soxr>=0.3.7",
            "soundfile>=0.12.1",
            "--no-warn-script-location",
        ],
        creationflags=CREATE_NO_WINDOW if sys.platform == "win32" else 0,
    )
    check_cmd = [
        str(py_exe),
        "-c",
        "import spacy; nlp = spacy.load('en_core_web_sm'); print('  [OK] spacy.load(en_core_web_sm) verified!')",
    ]
    res = subprocess.run(check_cmd, creationflags=CREATE_NO_WINDOW if sys.platform == "win32" else 0)
    if res.returncode != 0:
        subprocess.check_call(
            [str(py_exe), "-m", "spacy", "download", "en_core_web_sm"],
            creationflags=CREATE_NO_WINDOW if sys.platform == "win32" else 0,
        )


def main() -> None:
    print("=== Sage Studio Portable — Unified 'user/' Folder, SpeechText & Kokoro Upgrader ===")
    portable_root = locate_portable_root()

    if portable_root is None:
        print(f"Could not find '{PORTABLE_FOLDER_NAME}' next to this script.")
        return

    print(f"Found portable installation at: {portable_root}")
    create_and_migrate_user_folder(portable_root)

    site_pkg = portable_root / "python" / "Lib" / "site-packages"
    if site_pkg.exists():
        (site_pkg / "sitecustomize.py").write_text("\\n".join(SITECUSTOMIZE_LINES), encoding="utf-8")
        print(f"  [OK] Updated sitecustomize.py -> {site_pkg / 'sitecustomize.py'}")

    py_exe = portable_root / "python" / "python.exe"
    if py_exe.exists():
        fix_preshed_spacy_and_librosa(py_exe)

    app_dir = portable_root / "app"
    if app_dir.exists():
        patch_app_for_user_folder_and_kokoro(app_dir)

    bat_path = portable_root.parent / "Launch_Sage_Studio.bat"
    bat_path.write_text("\\n".join(LAUNCH_BAT_LINES) + "\\n", encoding="utf-8")
    print(f"  [OK] Updated root launcher -> {bat_path}")

    print(f"\\nSUCCESS! All inputs, outputs, chats, models, and caches now live in:\\n    {portable_root / 'user'}")


if __name__ == "__main__":
    main()
`;
}

export function generateFixFlashingTerminalsHotfixPy(cfg: PortableExeConfig): string {
  return generateFixKokoroTtsHotfixPy(cfg);
}

export function generatePortableLauncherPy(cfg: PortableExeConfig): string {
  const packsList = JSON.stringify(cfg.includeFeaturePacks);

  return `#!/usr/bin/env python3
"""
SageStudioPortable.exe — Single-File Portable Installer & Silent GUI Launcher
Compile into a single standalone Windows executable with:
    pyinstaller --onefile --noconsole --name "${cfg.exeName.replace(/\.exe$/i, '')}" portable_launcher.py

What this single .exe does on ANY fresh Windows 10/11 PC:
  1. Creates "./${cfg.portableFolderName}/" and "./${cfg.portableFolderName}/user/"
     with dedicated subfolders for ALL user data:
       - user/inputs/          (models_gguf, models_image, video, audio, rea)
       - user/outputs/         (images, audio_tts, video_upscaled, music_stems, speech_recordings, rea_reports)
       - user/settings/        (chats.json, favorites.json, local_models.json, voice_settings.json, api_keys.json)
       - user/cache/           (hf_hub, torch, realesrgan_weights, whisper_models, pip_cache, temp, studio_runtime.log)
  2. Downloads & unpacks Standalone Python ${cfg.pythonVersion} (64-bit) into python/
  3. Installs sitecustomize.py so subprocesses (nvidia-smi, ffmpeg, node) NEVER flash terminal windows
     and all temp/cache paths stay strictly inside "./${cfg.portableFolderName}/user/".
  4. Downloads & unpacks Portable FFmpeg (ffmpeg.exe / ffprobe.exe) into bin/
  5. Unpacks Sage222/SageModelChainStudio and automatically patches:
       - constants.py, ui_video_panel.py, ui_music_panel.py, ui_speech_panel.py (all paths -> user/)
       - utils.py & auto_config.py (CREATE_NO_WINDOW)
       - workers.py (VoiceWorker with 'import re', _KOKORO_PIPELINE_CACHE, and Tensor->NumPy conversion)
  6. Installs CUDA PyTorch, CUDA llama-cpp-python, bridges cuBLAS DLLs, pins preshed==3.0.13,
     and pre-downloads spaCy en_core_web_sm so Kokoro TTS works out-of-the-box with zero OverflowError!
  7. Creates "Launch_Sage_Studio.bat" in the root folder AND launches the Studio silently.
"""

import os
import re
import sys
import json
import shutil
import zipfile
import tarfile
import urllib.request
import subprocess
import threading
import tkinter as tk
from tkinter import ttk
from pathlib import Path

APP_TITLE = "Sage Model Chain Studio — Portable Installer & Launcher"
PORTABLE_DIR_NAME = "${cfg.portableFolderName}"
REPO_ZIP_URL = "https://github.com/Sage222/SageModelChainStudio/archive/refs/heads/main.zip"

PYTHON_STANDALONE_URL = (
    "https://github.com/indygreg/python-build-standalone/releases/download/20240814/"
    "cpython-${cfg.pythonVersion}+20240814-x86_64-pc-windows-msvc-install_only.tar.gz"
)
FFMPEG_PORTABLE_URL = (
    "https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/"
    "ffmpeg-master-latest-win64-gpl.zip"
)
NODE_PORTABLE_URL = "https://nodejs.org/dist/v22.19.0/node-v22.19.0-win-x64.zip"

DEFAULT_CUDA_MODE = "${cfg.cudaTier}"
BUNDLE_FFMPEG = ${cfg.bundlePortableFfmpeg ? 'True' : 'False'}
BUNDLE_NODE = ${cfg.bundlePortableNodeForRea ? 'True' : 'False'}
ENABLED_PACKS = ${packsList}

CREATE_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)

SITECUSTOMIZE_LINES = [
    '"""Auto-loaded by Portable Python: silent subprocesses + unified user/ folder hooks."""',
    "import os",
    "import sys",
    "import subprocess",
    "from pathlib import Path",
    "",
    'if sys.platform == "win32":',
    '    _CREATE_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)',
    "    _OrigPopenInit = subprocess.Popen.__init__",
    "",
    "    def _silent_popen_init(self, *args, **kwargs):",
    '        if kwargs.get("creationflags") is None:',
    '            kwargs["creationflags"] = _CREATE_NO_WINDOW',
    "        else:",
    '            kwargs["creationflags"] |= _CREATE_NO_WINDOW',
    "",
    '        if kwargs.get("startupinfo") is None:',
    "            si = subprocess.STARTUPINFO()",
    "            si.dwFlags |= subprocess.STARTF_USESHOWWINDOW",
    "            si.wShowWindow = subprocess.SW_HIDE",
    '            kwargs["startupinfo"] = si',
    "        _OrigPopenInit(self, *args, **kwargs)",
    "",
    "    subprocess.Popen.__init__ = _silent_popen_init",
    "",
    "_portable_root = Path(sys.executable).resolve().parent.parent",
    '_user_dir = Path(os.environ.setdefault("SAGE_USER_DIR", str(_portable_root / "user")))',
    'os.environ.setdefault("SAGE_DATA_DIR", str(_user_dir / "settings"))',
    'os.environ.setdefault("HF_HOME", str(_user_dir / "cache" / "hf_hub"))',
    'os.environ.setdefault("HF_HUB_CACHE", str(_user_dir / "cache" / "hf_hub"))',
    'os.environ.setdefault("TORCH_HOME", str(_user_dir / "cache" / "torch"))',
    'os.environ.setdefault("PIP_CACHE_DIR", str(_user_dir / "cache" / "pip_cache"))',
    "_temp_dir = _user_dir / 'cache' / 'temp'",
    "try:",
    "    _temp_dir.mkdir(parents=True, exist_ok=True)",
    '    os.environ["TEMP"] = str(_temp_dir)',
    '    os.environ["TMP"] = str(_temp_dir)',
    "except Exception:",
    "    pass",
    "",
    "exe_name = Path(sys.executable).name.lower()",
    'if "pythonw" in exe_name or sys.stdout is None or sys.stderr is None:',
    "    try:",
    '        _log_dir = _user_dir / "cache"',
    "        _log_dir.mkdir(parents=True, exist_ok=True)",
    '        _log_file = open(_log_dir / "studio_runtime.log", "a", encoding="utf-8", buffering=1)',
    "        sys.stdout = _log_file",
    "        sys.stderr = _log_file",
    "    except Exception:",
    '        sys.stdout = open(os.devnull, "w")',
    '        sys.stderr = open(os.devnull, "w")',
]

CONSTANTS_USER_BLOCK_LINES = [
    "APP_ROOT = os.path.dirname(os.path.abspath(__file__))",
    "",
    "# Unified Portable User Directory: all user data, inputs, outputs, settings & caches live in user/",
    "USER_ROOT = os.environ.get(",
    '    "SAGE_USER_DIR",',
    '    os.path.abspath(os.path.join(APP_ROOT, "..", "..", "user")),',
    ")",
    'INPUTS_DIR = os.path.join(USER_ROOT, "inputs")',
    'OUTPUTS_DIR = os.path.join(USER_ROOT, "outputs")',
    'DATA_DIR = os.path.join(USER_ROOT, "settings")',
    'CACHE_DIR = os.path.join(USER_ROOT, "cache")',
    "",
    'AUDIO_DIR = os.path.join(OUTPUTS_DIR, "audio_tts")',
    'IMAGE_OUTPUT_DIR = os.path.join(OUTPUTS_DIR, "images")',
    'VIDEO_OUTPUT_DIR = os.path.join(OUTPUTS_DIR, "video_upscaled")',
    'MUSIC_OUTPUT_DIR = os.path.join(OUTPUTS_DIR, "music_stems")',
    'RECORDINGS_DIR = os.path.join(OUTPUTS_DIR, "speech_recordings")',
    'REA_OUTPUT_DIR = os.path.join(OUTPUTS_DIR, "rea_reports")',
    "",
    'KOKORO_MODEL_DIR = os.path.join(CACHE_DIR, "hf_hub")',
    "",
    'CHATS_FILE = os.path.join(DATA_DIR, "chats.json")',
    'KEYS_FILE = os.path.join(DATA_DIR, "api_keys.json")',
    'FAVORITES_FILE = os.path.join(DATA_DIR, "favorites.json")',
    'LOCAL_MODELS_FILE = os.path.join(DATA_DIR, "local_models.json")',
    'IMAGE_MODELS_FILE = os.path.join(DATA_DIR, "image_models.json")',
    'VOICE_FILE = os.path.join(DATA_DIR, "voice_settings.json")',
    'PROMPT_TEMPLATES_FILE = os.path.join(DATA_DIR, "prompt_templates.json")',
    "",
    "for _d in (",
    "    INPUTS_DIR, OUTPUTS_DIR, DATA_DIR, CACHE_DIR,",
    "    AUDIO_DIR, IMAGE_OUTPUT_DIR, VIDEO_OUTPUT_DIR,",
    "    MUSIC_OUTPUT_DIR, RECORDINGS_DIR, REA_OUTPUT_DIR, KOKORO_MODEL_DIR,",
    "):",
    "    os.makedirs(_d, exist_ok=True)",
    "",
    'os.environ["HF_HUB_CACHE"] = KOKORO_MODEL_DIR',
    'os.environ["HF_HOME"] = KOKORO_MODEL_DIR',
    'os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS", "1")',
    "",
    "# Default all QFileDialog file/folder pickers to user/inputs and user/outputs",
    "try:",
    "    from PyQt6.QtWidgets import QFileDialog as _QFD",
    "    _orig_open_file = _QFD.getOpenFileName",
    "    _orig_open_files = _QFD.getOpenFileNames",
    "    _orig_open_dir = _QFD.getExistingDirectory",
    "    _orig_save_file = _QFD.getSaveFileName",
    "",
    '    def _patched_open_file(parent=None, caption="", directory="", *args, **kwargs):',
    "        return _orig_open_file(parent, caption, directory or INPUTS_DIR, *args, **kwargs)",
    "",
    '    def _patched_open_files(parent=None, caption="", directory="", *args, **kwargs):',
    "        return _orig_open_files(parent, caption, directory or INPUTS_DIR, *args, **kwargs)",
    "",
    '    def _patched_open_dir(parent=None, caption="", directory="", *args, **kwargs):',
    "        return _orig_open_dir(parent, caption, directory or INPUTS_DIR, *args, **kwargs)",
    "",
    '    def _patched_save_file(parent=None, caption="", directory="", *args, **kwargs):',
    "        if not directory:",
    "            directory = OUTPUTS_DIR",
    "        elif not os.path.isabs(directory):",
    "            directory = os.path.join(OUTPUTS_DIR, directory)",
    "        return _orig_save_file(parent, caption, directory, *args, **kwargs)",
    "",
    "    _QFD.getOpenFileName = staticmethod(_patched_open_file)",
    "    _QFD.getOpenFileNames = staticmethod(_patched_open_files)",
    "    _QFD.getExistingDirectory = staticmethod(_patched_open_dir)",
    "    _QFD.getSaveFileName = staticmethod(_patched_save_file)",
    "except Exception:",
    "    pass",
    "",
]

PATCHED_VOICE_WORKER_LINES = [
    "_KOKORO_PIPELINE_CACHE = {}",
    "",
    "",
    "class VoiceWorker(QThread):",
    "    finished_ok = pyqtSignal(str)",
    "    finished_err = pyqtSignal(str)",
    "",
    "    def __init__(self, text, voice, speed, output_path, use_gpu, clean_text):",
    "        super().__init__()",
    "        self.text = text",
    "        self.voice = voice",
    "        self.speed = speed",
    "        self.output_path = output_path",
    "        self.use_gpu = use_gpu",
    "        self.clean_text = clean_text",
    "",
    "    def run(self):",
    "        try:",
    "            try:",
    "                import re",
    "                import numpy as np",
    "                import soundfile as sf",
    "                with warnings.catch_warnings():",
    '                    warnings.simplefilter("ignore", category=FutureWarning)',
    '                    warnings.simplefilter("ignore", category=UserWarning)',
    "                    from kokoro import KPipeline",
    "            except ImportError:",
    "                raise RuntimeError(",
    '                    "Kokoro not installed. Run: pip install kokoro soundfile numpy preshed==3.0.13"',
    "                )",
    "            text = self.text",
    "            if self.clean_text:",
    "                text = clean_text_for_speech(text)",
    '            text = re.sub("[0-9]{15,}", lambda m: " ".join(m.group(0)), text)',
    "            if not text.strip():",
    '                raise RuntimeError("After cleaning, there is no text left to synthesize.")',
    "",
    '            device = "cuda" if (self.use_gpu and _cuda_available()) else "cpu"',
    '            lang = "a" if self.voice.startswith("a") else "b"',
    "            cache_key = (lang, device)",
    "",
    "            with warnings.catch_warnings():",
    '                warnings.simplefilter("ignore", category=FutureWarning)',
    '                warnings.simplefilter("ignore", category=UserWarning)',
    "                pipeline = _KOKORO_PIPELINE_CACHE.get(cache_key)",
    "                if pipeline is None:",
    '                    pipeline = KPipeline(lang_code=lang, device=device, repo_id="hexgrad/Kokoro-82M")',
    "                    _KOKORO_PIPELINE_CACHE[cache_key] = pipeline",
    "",
    "                chunks = []",
    "                for _, _, audio in pipeline(text, voice=self.voice, speed=self.speed):",
    "                    if audio is None:",
    "                        continue",
    '                    if hasattr(audio, "detach"):',
    "                        audio = audio.detach().cpu().numpy()",
    "                    arr = np.asarray(audio, dtype=np.float32).reshape(-1)",
    "                    if arr.size > 0:",
    "                        chunks.append(arr)",
    "",
    "            if not chunks:",
    '                raise RuntimeError("Kokoro returned no audio chunks.")',
    "            os.makedirs(os.path.dirname(self.output_path), exist_ok=True)",
    "            sf.write(self.output_path, np.concatenate(chunks), 24000)",
    "            self.finished_ok.emit(self.output_path)",
    "        except Exception as e:",
    '            self.finished_err.emit(f"{type(e).__name__}: {e}")',
    "",
    "",
]


def get_base_dir() -> Path:
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parent


BASE_DIR = get_base_dir()
PORTABLE_ROOT = BASE_DIR / PORTABLE_DIR_NAME
PY_DIR = PORTABLE_ROOT / "python"
PY_EXE = PY_DIR / "python.exe"
BIN_DIR = PORTABLE_ROOT / "bin"
APP_DIR = PORTABLE_ROOT / "app"
USER_DIR = PORTABLE_ROOT / "user"
STATE_MARKER = PORTABLE_ROOT / ".portable_installed.json"
ROOT_LAUNCH_BAT = BASE_DIR / "Launch_Sage_Studio.bat"


def ensure_user_directories() -> None:
    for sub in (
        USER_DIR / "inputs" / "models_gguf",
        USER_DIR / "inputs" / "models_image",
        USER_DIR / "inputs" / "video",
        USER_DIR / "inputs" / "audio",
        USER_DIR / "inputs" / "rea",
        USER_DIR / "outputs" / "images",
        USER_DIR / "outputs" / "audio_tts",
        USER_DIR / "outputs" / "video_upscaled",
        USER_DIR / "outputs" / "music_stems",
        USER_DIR / "outputs" / "speech_recordings",
        USER_DIR / "outputs" / "rea_reports",
        USER_DIR / "settings",
        USER_DIR / "cache" / "hf_hub",
        USER_DIR / "cache" / "torch",
        USER_DIR / "cache" / "realesrgan_weights",
        USER_DIR / "cache" / "whisper_models",
        USER_DIR / "cache" / "pip_cache",
        USER_DIR / "cache" / "temp",
    ):
        sub.mkdir(parents=True, exist_ok=True)


def build_portable_env() -> dict[str, str]:
    ensure_user_directories()
    env = os.environ.copy()
    path_parts = [
        str(BIN_DIR),
        str(PY_DIR),
        str(PY_DIR / "Scripts"),
        env.get("PATH", ""),
    ]
    env["PATH"] = os.pathsep.join(p for p in path_parts if p)
    env["PYTHONNOUSERSITE"] = "1"
    env["SAGE_USER_DIR"] = str(USER_DIR)
    env["SAGE_DATA_DIR"] = str(USER_DIR / "settings")
    env["HF_HOME"] = str(USER_DIR / "cache" / "hf_hub")
    env["HF_HUB_CACHE"] = str(USER_DIR / "cache" / "hf_hub")
    env["TORCH_HOME"] = str(USER_DIR / "cache" / "torch")
    env["PIP_CACHE_DIR"] = str(USER_DIR / "cache" / "pip_cache")
    env["TEMP"] = str(USER_DIR / "cache" / "temp")
    env["TMP"] = str(USER_DIR / "cache" / "temp")
    return env


def ensure_all_portable_patches() -> None:
    """Applies sitecustomize.py, user/ folder routing, silent nvidia-smi, and Kokoro VoiceWorker patch."""
    ensure_user_directories()
    site_pkg = PY_DIR / "Lib" / "site-packages"
    if site_pkg.exists():
        (site_pkg / "sitecustomize.py").write_text("\\n".join(SITECUSTOMIZE_LINES), encoding="utf-8")

    # 1. Patch constants.py to route all data/outputs/caches into user/
    constants_path = APP_DIR / "sage_studio" / "constants.py"
    if constants_path.exists():
        txt = constants_path.read_text(encoding="utf-8")
        s_idx = txt.find("APP_ROOT = os.path.dirname(os.path.abspath(__file__))")
        e_idx = txt.find("__all__ =", s_idx) if s_idx != -1 else -1
        if s_idx != -1 and e_idx != -1:
            txt = txt[:s_idx] + "\\n".join(CONSTANTS_USER_BLOCK_LINES) + txt[e_idx:]
        txt = txt.replace(
            'REALESRGAN_MODEL_DIR = os.path.join(DATA_DIR, "realesrgan_weights")',
            'REALESRGAN_MODEL_DIR = os.path.join(CACHE_DIR, "realesrgan_weights")',
        )
        txt = txt.replace(
            'DEMUCS_MODEL_DIR = os.path.join(DATA_DIR, "demucs_models")',
            'DEMUCS_MODEL_DIR = os.path.join(CACHE_DIR, "torch")',
        )
        txt = txt.replace(
            'WHISPER_MODEL_DIR = os.path.join(DATA_DIR, "whisper_models")',
            'WHISPER_MODEL_DIR = os.path.join(CACHE_DIR, "whisper_models")',
        )
        constants_path.write_text(txt, encoding="utf-8")

    # 2. Patch ui_video_panel.py, ui_music_panel.py, ui_speech_panel.py outputs -> user/outputs/
    video_panel = APP_DIR / "sage_studio" / "ui_video_panel.py"
    if video_panel.exists():
        vtxt = video_panel.read_text(encoding="utf-8")
        old_v = '        base, ext = os.path.splitext(path)\\n        output_path = f"{base}_enhanced{ext or \\\'.mp4\\\'}"'
        new_v = (
            '        from .constants import VIDEO_OUTPUT_DIR\\n'
            '        os.makedirs(VIDEO_OUTPUT_DIR, exist_ok=True)\\n'
            '        base, ext = os.path.splitext(os.path.basename(path))\\n'
            '        output_path = os.path.join(VIDEO_OUTPUT_DIR, f"{base}_enhanced{ext or \\\'.mp4\\\'}")'
        )
        if old_v in vtxt:
            video_panel.write_text(vtxt.replace(old_v, new_v), encoding="utf-8")

    music_panel = APP_DIR / "sage_studio" / "ui_music_panel.py"
    if music_panel.exists():
        mtxt = music_panel.read_text(encoding="utf-8")
        old_m = "        if not self.output_dir_edit.text():\\n            self.output_dir_edit.setText(os.path.dirname(path))"
        new_m = (
            "        from .constants import MUSIC_OUTPUT_DIR\\n"
            "        if not self.output_dir_edit.text():\\n"
            "            self.output_dir_edit.setText(MUSIC_OUTPUT_DIR)"
        )
        if old_m in mtxt:
            music_panel.write_text(mtxt.replace(old_m, new_m), encoding="utf-8")

    speech_panel = APP_DIR / "sage_studio" / "ui_speech_panel.py"
    if speech_panel.exists():
        stxt = speech_panel.read_text(encoding="utf-8")
        old_s = "            from .constants import DATA_DIR\\n            recordings_dir = os.path.join(DATA_DIR, 'recordings')"
        new_s = "            from .constants import RECORDINGS_DIR\\n            recordings_dir = RECORDINGS_DIR"
        if old_s in stxt:
            speech_panel.write_text(stxt.replace(old_s, new_s), encoding="utf-8")

    # 3. Patch utils.py & auto_config.py for silent nvidia-smi
    for rel in ("sage_studio/utils.py", "sage_studio/auto_config.py"):
        fpath = APP_DIR / rel
        if fpath.exists():
            txt = fpath.read_text(encoding="utf-8")
            if "CREATE_NO_WINDOW" not in txt and "subprocess.run(" in txt:
                fpath.write_text(
                    txt.replace(
                        "capture_output=True, text=True,",
                        "capture_output=True, text=True, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0x08000000),",
                    ),
                    encoding="utf-8",
                )

    # 4. Patch workers.py (VoiceWorker with import re & Tensor->NumPy conversion)
    workers_path = APP_DIR / "sage_studio" / "workers.py"
    if workers_path.exists():
        wtxt = workers_path.read_text(encoding="utf-8")
        start_idx = wtxt.find("_KOKORO_PIPELINE_CACHE = {}")
        if start_idx == -1:
            start_idx = wtxt.find("class VoiceWorker(QThread):")
        end_idx = wtxt.find("# ---- Image generation", start_idx) if start_idx != -1 else -1
        if end_idx == -1 and start_idx != -1:
            end_idx = wtxt.find("FAMILY_SINGLE_FILE_CLASS", start_idx)
        if start_idx != -1 and end_idx != -1:
            replacement = "\\n".join(PATCHED_VOICE_WORKER_LINES)
            workers_path.write_text(wtxt[:start_idx] + replacement + wtxt[end_idx:], encoding="utf-8")

    # 5. Write Launch_Sage_Studio.bat in the root folder
    bat_lines = [
        "@echo off",
        "setlocal",
        f'set "PORTABLE_ROOT=%~dp0{PORTABLE_DIR_NAME}"',
        'set "USER_DIR=%PORTABLE_ROOT%\\\\user"',
        'if not exist "%USER_DIR%\\\\inputs" mkdir "%USER_DIR%\\\\inputs"',
        'if not exist "%USER_DIR%\\\\outputs" mkdir "%USER_DIR%\\\\outputs"',
        'if not exist "%USER_DIR%\\\\settings" mkdir "%USER_DIR%\\\\settings"',
        'if not exist "%USER_DIR%\\\\cache\\\\temp" mkdir "%USER_DIR%\\\\cache\\\\temp"',
        'set "PATH=%PORTABLE_ROOT%\\\\bin;%PORTABLE_ROOT%\\\\python;%PORTABLE_ROOT%\\\\python\\\\Scripts;%PATH%"',
        'set "PYTHONNOUSERSITE=1"',
        'set "SAGE_USER_DIR=%USER_DIR%"',
        'set "SAGE_DATA_DIR=%USER_DIR%\\\\settings"',
        'set "HF_HOME=%USER_DIR%\\\\cache\\\\hf_hub"',
        'set "HF_HUB_CACHE=%USER_DIR%\\\\cache\\\\hf_hub"',
        'set "TORCH_HOME=%USER_DIR%\\\\cache\\\\torch"',
        'set "PIP_CACHE_DIR=%USER_DIR%\\\\cache\\\\pip_cache"',
        'set "TEMP=%USER_DIR%\\\\cache\\\\temp"',
        'set "TMP=%USER_DIR%\\\\cache\\\\temp"',
        'cd /d "%PORTABLE_ROOT%\\\\app"',
        'start "" /B "%PORTABLE_ROOT%\\\\python\\\\pythonw.exe" "%PORTABLE_ROOT%\\\\app\\\\main.py"',
        "exit /b 0",
    ]
    ROOT_LAUNCH_BAT.write_text("\\n".join(bat_lines) + "\\n", encoding="utf-8")


def detect_cuda_tag() -> str:
    if DEFAULT_CUDA_MODE in ("cu124", "cu121"):
        return DEFAULT_CUDA_MODE
    try:
        out = subprocess.check_output(
            ["nvidia-smi"],
            text=True,
            stderr=subprocess.STDOUT,
            timeout=5,
            creationflags=CREATE_NO_WINDOW,
        )
        m = re.search(r"CUDA Version:\\s*(\\d+)\\.(\\d+)", out)
        if not m:
            return "cu124"
        major, minor = int(m.group(1)), int(m.group(2))
        if (major, minor) >= (12, 4):
            return "cu124"
        if (major, minor) >= (12, 1):
            return "cu121"
        return "cu118"
    except Exception:
        return "cpu"


def launch_studio_directly() -> None:
    """Starts main.py silently with CREATE_NO_WINDOW guard and unified user/ folder active."""
    ensure_all_portable_patches()
    env = build_portable_env()
    main_py = APP_DIR / "main.py"
    pythonw = PY_DIR / "pythonw.exe"
    runner = pythonw if pythonw.exists() else PY_EXE
    subprocess.Popen(
        [str(runner), str(main_py)],
        cwd=str(APP_DIR),
        env=env,
        creationflags=CREATE_NO_WINDOW,
    )


class PortableBootstrapWindow:
    def __init__(self) -> None:
        self.root = tk.Tk()
        self.root.title(APP_TITLE)
        self.root.geometry("680x440")
        self.root.configure(bg="#0F172A")
        self.root.resizable(False, False)

        tk.Label(
            self.root,
            text="Sage Model Chain Studio — Portable Edition",
            font=("Segoe UI", 14, "bold"),
            fg="#F8FAFC",
            bg="#0F172A",
        ).pack(anchor="w", padx=24, pady=(20, 4))

        self.subtitle_lbl = tk.Label(
            self.root,
            text=f"Portable Root: {PORTABLE_ROOT}  |  User Data: {USER_DIR}",
            font=("Consolas", 9),
            fg="#94A3B8",
            bg="#0F172A",
        )
        self.subtitle_lbl.pack(anchor="w", padx=24, pady=(0, 12))

        style = ttk.Style()
        style.theme_use("default")
        style.configure(
            "Portable.Horizontal.TProgressbar",
            troughcolor="#1E293B",
            background="#6366F1",
            thickness=14,
        )
        self.progress = ttk.Progressbar(
            self.root,
            style="Portable.Horizontal.TProgressbar",
            orient="horizontal",
            length=632,
            mode="determinate",
            maximum=100,
        )
        self.progress.pack(padx=24, pady=(0, 12))

        self.log_box = tk.Text(
            self.root,
            height=14,
            bg="#090D16",
            fg="#E2E8F0",
            font=("Consolas", 9),
            bd=1,
            relief="flat",
            padx=10,
            pady=8,
        )
        self.log_box.pack(fill="both", expand=True, padx=24, pady=(0, 14))

        btn_frame = tk.Frame(self.root, bg="#0F172A")
        btn_frame.pack(fill="x", padx=24, pady=(0, 18))

        self.status_lbl = tk.Label(
            btn_frame,
            text="Initializing silent portable installation...",
            font=("Segoe UI", 9),
            fg="#38BDF8",
            bg="#0F172A",
        )
        self.status_lbl.pack(side="left")

        self.launch_btn = tk.Button(
            btn_frame,
            text="Install & Launch Portable Studio",
            font=("Segoe UI", 9, "bold"),
            bg="#4F46E5",
            fg="#FFFFFF",
            activebackground="#4338CA",
            activeforeground="#FFFFFF",
            bd=0,
            padx=16,
            pady=6,
            command=self.start_install_thread,
        )
        self.launch_btn.pack(side="right")

        self.root.after(400, self.start_install_thread)

    def log(self, msg: str, pct: int | None = None) -> None:
        def _append():
            self.log_box.insert("end", msg + "\\n")
            self.log_box.see("end")
            self.status_lbl.config(text=msg[:72])
            if pct is not None:
                self.progress["value"] = pct
        self.root.after(0, _append)

    def download_file(self, url: str, dest: Path, label: str) -> None:
        dest.parent.mkdir(parents=True, exist_ok=True)
        self.log(f"Downloading {label}...")
        urllib.request.urlretrieve(url, str(dest))

    def start_install_thread(self) -> None:
        self.launch_btn.config(state="disabled", text="Installing...")
        t = threading.Thread(target=self._run_bootstrap, daemon=True)
        t.start()

    def _run_bootstrap(self) -> None:
        try:
            for d in (PORTABLE_ROOT, PY_DIR, BIN_DIR, APP_DIR):
                d.mkdir(parents=True, exist_ok=True)
            ensure_user_directories()
            self.log(f"Created unified user/ directory at: {USER_DIR}", 8)

            # Step 1: Standalone Python 3.11
            if not PY_EXE.exists():
                archive = PORTABLE_ROOT / "python_standalone.tar.gz"
                self.download_file(PYTHON_STANDALONE_URL, archive, "Standalone Python ${cfg.pythonVersion} (64-bit)")
                self.log("Extracting Standalone Python runtime...", 18)
                with tarfile.open(archive, "r:gz") as tar:
                    tar.extractall(path=PORTABLE_ROOT)
                archive.unlink(missing_ok=True)

            # Step 2: Install sitecustomize.py CREATE_NO_WINDOW + user/ folder hook immediately
            site_pkg = PY_DIR / "Lib" / "site-packages"
            site_pkg.mkdir(parents=True, exist_ok=True)
            (site_pkg / "sitecustomize.py").write_text("\\n".join(SITECUSTOMIZE_LINES), encoding="utf-8")
            self.log("Installed silent CREATE_NO_WINDOW & user/ folder guard.", 24)

            # Step 3: Portable FFmpeg
            if BUNDLE_FFMPEG and not (BIN_DIR / "ffmpeg.exe").exists():
                ff_zip = PORTABLE_ROOT / "ffmpeg.zip"
                self.download_file(FFMPEG_PORTABLE_URL, ff_zip, "Portable FFmpeg (win64-gpl)")
                self.log("Extracting ffmpeg.exe & ffprobe.exe...", 34)
                with zipfile.ZipFile(ff_zip, "r") as zf:
                    for member in zf.namelist():
                        if member.endswith(("bin/ffmpeg.exe", "bin/ffprobe.exe")):
                            target = BIN_DIR / Path(member).name
                            with zf.open(member) as src, open(target, "wb") as dst:
                                shutil.copyfileobj(src, dst)
                ff_zip.unlink(missing_ok=True)

            # Step 4: Download & Extract SageModelChainStudio Repository
            if not (APP_DIR / "main.py").exists():
                repo_zip = PORTABLE_ROOT / "repo.zip"
                self.download_file(REPO_ZIP_URL, repo_zip, "Sage222/SageModelChainStudio repository")
                self.log("Unpacking SageModelChainStudio source...", 50)
                with zipfile.ZipFile(repo_zip, "r") as zf:
                    zf.extractall(PORTABLE_ROOT / "repo_tmp")
                extracted_root = next((PORTABLE_ROOT / "repo_tmp").glob("SageModelChainStudio-*"))
                for item in extracted_root.iterdir():
                    shutil.move(str(item), str(APP_DIR / item.name))
                shutil.rmtree(PORTABLE_ROOT / "repo_tmp", ignore_errors=True)
                repo_zip.unlink(missing_ok=True)

            # Step 5: Patch constants.py (user/ folder), utils.py, auto_config.py, workers.py + Launch_Sage_Studio.bat
            ensure_all_portable_patches()
            self.log("Patched app paths -> user/ and VoiceWorker Tensor/regex handler.", 56)

            # Step 6: Install Core + CUDA Wheels inside Portable Python
            env = build_portable_env()
            cuda_tag = detect_cuda_tag()
            self.log(f"Detected GPU CUDA wheel profile: {cuda_tag.upper()}", 62)

            self._run_pip(["PyQt6>=6.6.0", "requests>=2.31.0", "psutil>=5.9.0", "keyring>=25.2.0"], env)
            self.log("Installing PyTorch & Torchvision...", 72)
            if cuda_tag != "cpu":
                self._run_pip(
                    ["torch", "torchvision", "torchaudio", "--index-url", f"https://download.pytorch.org/whl/{cuda_tag}"],
                    env,
                )
                self.log("Installing CUDA llama-cpp-python & cuBLAS runtime...", 84)
                self._run_pip(
                    [
                        "llama-cpp-python",
                        "--extra-index-url",
                        f"https://abetlen.github.io/llama-cpp-python/whl/{cuda_tag}",
                        "--no-cache-dir",
                    ],
                    env,
                )
                self._run_pip(["nvidia-cuda-runtime-cu12", "nvidia-cublas-cu12"], env)
                self._bridge_cuda_dlls()
            else:
                self._run_pip(["torch", "torchvision", "torchaudio", "llama-cpp-python"], env)

            extra_pkgs = []
            if "image_diffusers" in ENABLED_PACKS:
                extra_pkgs += ["diffusers>=0.30.0", "transformers>=4.44.0", "accelerate>=0.33.0", "safetensors>=0.4.4", "Pillow>=10.0.0"]
            if "video_upscale" in ENABLED_PACKS:
                extra_pkgs += ["realesrgan", "gfpgan", "basicsr", "facexlib", "opencv-python"]
            if "speech_stt" in ENABLED_PACKS:
                extra_pkgs += ["faster-whisper>=1.0.3", "soundfile>=0.12.1", "numpy>=1.26.0"]
            if "voice_tts" in ENABLED_PACKS:
                extra_pkgs += ["kokoro>=0.3.1", "preshed==3.0.13", "sounddevice>=0.4.7", "scipy>=1.13.0"]
            if "music_demucs" in ENABLED_PACKS:
                extra_pkgs += ["demucs>=4.0.1"]

            if extra_pkgs:
                self.log("Installing multimodal studio packs...", 92)
                self._run_pip(extra_pkgs, env)

            if "voice_tts" in ENABLED_PACKS:
                # Re-enforce preshed==3.0.13 & pre-download en_core_web_sm so Kokoro TTS never fails on first run
                self.log("Configuring Kokoro TTS (preshed==3.0.13 & en_core_web_sm)...", 96)
                self._run_pip(["preshed==3.0.13"], env)
                subprocess.run(
                    [str(PY_EXE), "-m", "spacy", "download", "en_core_web_sm"],
                    env=env,
                    creationflags=CREATE_NO_WINDOW,
                )

            self._patch_basicsr()

            STATE_MARKER.write_text(
                json.dumps({
                    "installed": True,
                    "cuda": cuda_tag,
                    "python": "${cfg.pythonVersion}",
                    "user_dir": str(USER_DIR),
                }),
                encoding="utf-8",
            )
            self.log("Created Launch_Sage_Studio.bat & launching Studio...", 100)
            launch_studio_directly()
            self.root.after(1200, self.root.destroy)

        except Exception as exc:
            self.log(f"ERROR: {exc}")
            self.root.after(0, lambda: self.launch_btn.config(state="normal", text="Retry Setup"))

    def _run_pip(self, args: list[str], env: dict[str, str]) -> None:
        cmd = [str(PY_EXE), "-m", "pip", "install", "--upgrade-strategy", "only-if-needed", "--no-warn-script-location"] + args
        si = subprocess.STARTUPINFO()
        si.dwFlags |= subprocess.STARTF_USESHOWWINDOW
        si.wShowWindow = subprocess.SW_HIDE
        proc = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            env=env,
            creationflags=CREATE_NO_WINDOW,
            startupinfo=si,
        )
        assert proc.stdout is not None
        for line in proc.stdout:
            clean = line.strip()
            if clean and any(k in clean for k in ("Collecting", "Downloading", "Installing", "Successfully")):
                self.log(f"  {clean[:85]}")
        if proc.wait() != 0:
            raise RuntimeError(f"pip failed for: {' '.join(args[:3])}")

    def _bridge_cuda_dlls(self) -> None:
        site_pkg = PY_DIR / "Lib" / "site-packages"
        llama_lib = site_pkg / "llama_cpp" / "lib"
        nv_root = site_pkg / "nvidia"
        if not llama_lib.exists() or not nv_root.exists():
            return
        for dll in ("cudart64_12.dll", "cublas64_12.dll", "cublasLt64_12.dll"):
            for found in nv_root.rglob(dll):
                shutil.copy2(found, llama_lib / dll)
                break
        self.log("Bridged cudart64_12.dll & cublas64_12.dll -> llama_cpp/lib/")

    def _patch_basicsr(self) -> None:
        degradations = PY_DIR / "Lib" / "site-packages" / "basicsr" / "data" / "degradations.py"
        if degradations.exists():
            txt = degradations.read_text(encoding="utf-8")
            old = "from torchvision.transforms.functional_tensor import rgb_to_grayscale"
            new = "from torchvision.transforms.functional import rgb_to_grayscale"
            if old in txt:
                degradations.write_text(txt.replace(old, new), encoding="utf-8")
                self.log("Patched basicsr/data/degradations.py for torchvision compatibility.")


def main() -> None:
    if STATE_MARKER.exists() and (APP_DIR / "main.py").exists() and "--reinstall" not in sys.argv:
        launch_studio_directly()
        return

    gui = PortableBootstrapWindow()
    gui.root.mainloop()


if __name__ == "__main__":
    main()
`;
}

export function generateRebuildPortableExePy(cfg: PortableExeConfig): string {
  const exeBase = cfg.exeName.replace(/\.exe$/i, '');
  const launcherCodeJson = JSON.stringify(generatePortableLauncherPy(cfg));
  return `#!/usr/bin/env python3
"""
Sage Model Chain Studio — 1-Click Clean .EXE Rebuilder (rebuild_portable_exe.py)
Writes the updated portable_launcher.py with ALL fixes baked in:
  - 100% Unified "${cfg.portableFolderName}/user/" directory (inputs, outputs, settings, caches, temp)
  - QFileDialog default-directory hooks -> user/inputs & user/outputs
  - Silent subprocess guard (CREATE_NO_WINDOW = 0x08000000 + SW_HIDE) via sitecustomize.py
  - Root Launch_Sage_Studio.bat auto-creation
  - Kokoro TTS fix (preshed==3.0.13 + en_core_web_sm + VoiceWorker Tensor/regex patch)
And immediately compiles a fresh standalone dist/${exeBase}.exe via PyInstaller.

Run with:
    python rebuild_portable_exe.py
"""

import json
import shutil
import subprocess
import sys
from pathlib import Path

EXE_BASE_NAME = "${exeBase}"
PORTABLE_LAUNCHER_SOURCE = json.loads(${JSON.stringify(launcherCodeJson)})


def main() -> None:
    cwd = Path.cwd()
    launcher_path = cwd / "portable_launcher.py"

    print("=== [1/4] Writing updated portable_launcher.py ===")
    launcher_path.write_text(PORTABLE_LAUNCHER_SOURCE, encoding="utf-8")
    print(f"  [OK] Wrote {launcher_path} ({launcher_path.stat().st_size:,} bytes)")

    print("\\n=== [2/4] Cleaning stale PyInstaller build artifacts ===")
    for stale in (cwd / "build", cwd / f"{EXE_BASE_NAME}.spec"):
        if stale.is_dir():
            shutil.rmtree(stale, ignore_errors=True)
            print(f"  [CLEANED] {stale}")
        elif stale.is_file():
            stale.unlink(missing_ok=True)
            print(f"  [CLEANED] {stale}")

    print("\\n=== [3/4] Ensuring PyInstaller is installed ===")
    subprocess.check_call([sys.executable, "-m", "pip", "install", "--upgrade", "pyinstaller"])

    print(f"\\n=== [4/4] Compiling standalone dist/{EXE_BASE_NAME}.exe ===")
    subprocess.check_call([
        sys.executable,
        "-m",
        "PyInstaller",
        "--onefile",
        "--noconsole",
        "--clean",
        "--name",
        EXE_BASE_NAME,
        str(launcher_path),
    ])

    dist_exe = cwd / "dist" / f"{EXE_BASE_NAME}.exe"
    root_exe = cwd / f"{EXE_BASE_NAME}.exe"
    if dist_exe.exists():
        try:
            shutil.copy2(dist_exe, root_exe)
            print(f"\\n  [OK] Synced fresh executable to root -> {root_exe}")
        except Exception as e:
            print(f"\\n  [NOTE] Could not overwrite root {root_exe} ({e}); use {dist_exe}")

        size_mb = dist_exe.stat().st_size / (1024 * 1024)
        print("\\n" + "=" * 72)
        print(f"SUCCESS! Fresh {EXE_BASE_NAME}.exe compiled ({size_mb:.2f} MB):")
        print(f"  -> {dist_exe}")
        if root_exe.exists():
            print(f"  -> {root_exe}")
        print("Copy this .exe to any empty folder or new PC to install from scratch!")
        print("=" * 72)
    else:
        raise RuntimeError(f"Expected output {dist_exe} was not created.")


if __name__ == "__main__":
    main()
`;
}

export function generateBuildPortableExeBat(cfg: PortableExeConfig): string {
  const exeBase = cfg.exeName.replace(/\.exe$/i, '');
  return `@echo off
setlocal
title Build ${exeBase}.exe — Single-File Portable Launcher

echo [1/4] Cleaning stale PyInstaller build cache...
if exist "build" rmdir /s /q "build"
if exist "${exeBase}.spec" del /f /q "${exeBase}.spec"

echo [2/4] Installing PyInstaller in build environment...
python -m pip install --upgrade pyinstaller

echo [3/4] Compiling portable_launcher.py into single-file ${exeBase}.exe...
python -m PyInstaller ^
    --onefile ^
    --noconsole ^
    --clean ^
    --name "${exeBase}" ^
    portable_launcher.py

if exist "dist\\${exeBase}.exe" (
    copy /Y "dist\\${exeBase}.exe" ".\\${exeBase}.exe" >nul 2>&1
)

echo.
echo [4/4] Done! Your single-file portable installer/launcher is ready at:
echo       dist\\${exeBase}.exe  (and copied to .\\${exeBase}.exe)
echo.
echo Copy dist\\${exeBase}.exe to any Windows PC or empty folder and double-click it!
pause
`;
}

export function generateGithubActionExeWorkflow(cfg: PortableExeConfig): string {
  const exeBase = cfg.exeName.replace(/\.exe$/i, '');
  return `name: Build Portable Windows .EXE

on:
  workflow_dispatch:
  push:
    tags:
      - 'v*'
    branches:
      - main

jobs:
  build-windows-exe:
    runs-on: windows-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Python 3.11
        uses: actions/setup-python@v5
        with:
          python-version: '3.11'

      - name: Install PyInstaller
        run: python -m pip install --upgrade pip pyinstaller

      - name: Compile Single-File ${exeBase}.exe
        run: |
          pyinstaller --onefile --noconsole --clean --name "${exeBase}" portable_launcher.py

      - name: Upload ${exeBase}.exe Artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${exeBase}-Windows-x64
          path: dist/${exeBase}.exe
`;
}
