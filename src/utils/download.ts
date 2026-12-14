import {
  SetupConfig,
  generateSetupPythonScript,
  generatePyprojectToml,
  generateLauncherScript,
} from '../data/setupGenerator';
import {
  PortableExeConfig,
  generatePortableLauncherPy,
  generateBuildPortableExeBat,
  generateGithubActionExeWorkflow,
  generateFixFlashingTerminalsHotfixPy,
  generateRootLaunchSageBat,
} from '../data/portableExeGenerator';
import { REFACTORED_MODULES } from '../data/auditAndDiffs';

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function generateSelfExtractingBundle(
  cfg: SetupConfig,
  exeCfg?: PortableExeConfig
): string {
  const setupPy = generateSetupPythonScript(cfg);
  const pyprojectToml = generatePyprojectToml(cfg);
  const launcher = generateLauncherScript(cfg);
  const launcherName = cfg.os === 'windows' ? 'launch_sage.bat' : 'launch_sage.sh';

  const vramMod = REFACTORED_MODULES.find((m) => m.id === 'mod-vram')?.refactoredCode || '';
  const persistenceMod = REFACTORED_MODULES.find((m) => m.id === 'mod-persistence')?.refactoredCode || '';
  const tabsMod = REFACTORED_MODULES.find((m) => m.id === 'mod-tabs')?.refactoredCode || '';

  const effectiveExeCfg: PortableExeConfig = exeCfg || {
    exeName: 'SageStudioPortable.exe',
    portableFolderName: 'SageStudio_Portable',
    pythonVersion: '3.11.9',
    cudaTier: 'auto_detect',
    bundlePortableFfmpeg: true,
    bundlePortableNodeForRea: false,
    embedRepoSnapshot: 'github_zip',
    portableDataDir: true,
    includeFeaturePacks: cfg.selectedPacks,
  };

  const hotfixPy = generateFixFlashingTerminalsHotfixPy(effectiveExeCfg);
  const rootLaunchBat = generateRootLaunchSageBat(effectiveExeCfg);
  const portableLauncherPy = generatePortableLauncherPy(effectiveExeCfg);
  const buildExeBat = generateBuildPortableExeBat(effectiveExeCfg);
  const githubExeWorkflow = generateGithubActionExeWorkflow(effectiveExeCfg);

  const filesPayload: Record<string, string> = {
    'fix_flashing_terminals.py': hotfixPy,
    'Launch_Sage_Studio.bat': rootLaunchBat,
    'portable_launcher.py': portableLauncherPy,
    'build_portable_exe.bat': buildExeBat,
    '.github/workflows/build-portable-exe.yml': githubExeWorkflow,
    'setup_sage_studio.py': setupPy,
    'pyproject.toml': pyprojectToml,
    [launcherName]: launcher,
    'sage_studio/vram_manager.py': vramMod,
    'sage_studio/persistence.py': persistenceMod,
    'sage_studio/tab_registry.py': tabsMod,
  };

  const jsonPayload = JSON.stringify(filesPayload, null, 2);

  return `#!/usr/bin/env python3
"""
Sage Model Chain Studio — All-in-One Refactoring, Silent Hotfix & Portable .EXE Unpacker
Place this file in the root of your repository (or next to your SageStudio_Portable folder) and run:
    python apply_sage_improvements.py

It will:
  1. Unpack fix_flashing_terminals.py and Launch_Sage_Studio.bat
  2. Automatically run fix_flashing_terminals.py if a "${effectiveExeCfg.portableFolderName}" folder is found!
  3. Write portable_launcher.py (with CREATE_NO_WINDOW guard) and build_portable_exe.bat
  4. Install sage_studio/vram_manager.py, sage_studio/persistence.py, and sage_studio/tab_registry.py
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

BUNDLE_FILES = json.loads(r'''${jsonPayload}''')


def main() -> None:
    root = Path.cwd()
    print(f"Applying Sage Model Chain Studio improvements in: {root}")
    for rel_path, content in BUNDLE_FILES.items():
        target = root / rel_path
        target.parent.mkdir(parents=True, exist_ok=True)
        if target.exists():
            backup = target.with_suffix(target.suffix + ".pre_refactor.bak")
            shutil.copy2(target, backup)
            print(f"  [BACKUP] {rel_path} -> {backup.name}")
        target.write_text(content, encoding="utf-8")
        print(f"  [WRITE]  {rel_path} ({len(content)} bytes)")

    print("\\nRunning fix_flashing_terminals.py to patch any existing portable installation...")
    subprocess.run([sys.executable, str(root / "fix_flashing_terminals.py")])

    print("\\nAll files unpacked!")
    print("  • To launch your existing portable install silently, double-click:  Launch_Sage_Studio.bat")
    print("  • To rebuild dist\\\\${effectiveExeCfg.exeName} with the silent fix, run:    build_portable_exe.bat")


if __name__ == "__main__":
    main()
`;
}
