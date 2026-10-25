import {
  SetupConfig,
  generateSetupPythonScript,
  generatePyprojectToml,
  generateLauncherScript,
} from '../data/setupGenerator';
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

export function generateSelfExtractingBundle(cfg: SetupConfig): string {
  const setupPy = generateSetupPythonScript(cfg);
  const pyprojectToml = generatePyprojectToml(cfg);
  const launcher = generateLauncherScript(cfg);
  const launcherName = cfg.os === 'windows' ? 'launch_sage.bat' : 'launch_sage.sh';

  const vramMod = REFACTORED_MODULES.find((m) => m.id === 'mod-vram')?.refactoredCode || '';
  const persistenceMod = REFACTORED_MODULES.find((m) => m.id === 'mod-persistence')?.refactoredCode || '';
  const tabsMod = REFACTORED_MODULES.find((m) => m.id === 'mod-tabs')?.refactoredCode || '';

  const filesPayload: Record<string, string> = {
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
Sage Model Chain Studio — All-in-One Refactoring & First-Install Bundle Unpacker
Place this file in the root of your cloned SageModelChainStudio repository and run:
    python apply_sage_improvements.py

It will:
  1. Back up any existing files to *.pre_refactor.bak
  2. Write setup_sage_studio.py, pyproject.toml, and ${launcherName}
  3. Install sage_studio/vram_manager.py, sage_studio/persistence.py, and sage_studio/tab_registry.py
"""
import json
import shutil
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

    print("\\nAll refactored modules written! Next step for first-time setup:")
    print("  python setup_sage_studio.py")


if __name__ == "__main__":
    main()
`;
}
