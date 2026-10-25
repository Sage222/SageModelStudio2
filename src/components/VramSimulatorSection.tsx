import React, { useState } from 'react';
import { Lock, Unlock, Trash2, RotateCcw, Plus } from 'lucide-react';
import { VRAM_WORKLOAD_PRESETS, VramWorkloadPreset } from '../data/auditAndDiffs';

interface LoadedWorkload extends VramWorkloadPreset {
  loadedAtOrder: number;
  pinned: boolean;
}

export const VramSimulatorSection: React.FC = () => {
  const [totalVramMib, setTotalVramMib] = useState<number>(12288); // 12 GB RTX 4070 Ti default
  const [targetFreeMib, setTargetFreeMib] = useState<number>(1536); // auto_config.py reserve
  const [managerMode, setManagerMode] = useState<'unified' | 'legacy'>('unified');
  const [loadedWorkloads, setLoadedWorkloads] = useState<LoadedWorkload[]>([
    {
      ...VRAM_WORKLOAD_PRESETS[0], // Llama-3.1-8B (6450 MiB)
      loadedAtOrder: 1,
      pinned: false,
    },
  ]);
  const [orderCounter, setOrderCounter] = useState<number>(2);
  const [activityLog, setActivityLog] = useState<string[]>([
    '[auto_config] Loaded Llama-3.1-8B-Instruct (6,450 MiB) into Chat Tab · 5,838 MiB free',
  ]);

  const usedVramMib = loadedWorkloads.reduce((acc, w) => acc + w.vramMib, 0);
  const freeVramMib = totalVramMib - usedVramMib;
  const isOomFault = usedVramMib > totalVramMib;
  const isWddmSpillWarning = !isOomFault && freeVramMib < targetFreeMib;

  const handleLoadPreset = (preset: VramWorkloadPreset) => {
    // If already loaded, bump its LRU order
    if (loadedWorkloads.some((w) => w.id === preset.id)) {
      const nextOrder = orderCounter + 1;
      setOrderCounter(nextOrder);
      setLoadedWorkloads((prev) =>
        prev.map((w) => (w.id === preset.id ? { ...w, loadedAtOrder: nextOrder } : w))
      );
      setActivityLog((prev) => [
        `[VRAMManager] Reused cached ${preset.name} (${preset.tabName}) — updated LRU timestamp`,
        ...prev.slice(0, 7),
      ]);
      return;
    }

    if (managerMode === 'legacy') {
      const nextOrder = orderCounter + 1;
      setOrderCounter(nextOrder);
      const nextList = [
        ...loadedWorkloads,
        { ...preset, loadedAtOrder: nextOrder, pinned: false },
      ];
      const nextUsed = nextList.reduce((s, w) => s + w.vramMib, 0);
      setLoadedWorkloads(nextList);

      if (nextUsed > totalVramMib) {
        setActivityLog((prev) => [
          `[CUDA OOM FAULT] Legacy cache loaded ${preset.name} (${preset.vramMib} MiB) without evicting other tabs! Total requested: ${nextUsed} MiB > ${totalVramMib} MiB`,
          ...prev.slice(0, 7),
        ]);
      } else {
        setActivityLog((prev) => [
          `[Legacy Cache] Added ${preset.name} (${preset.vramMib} MiB) to separate cache dict`,
          ...prev.slice(0, 7),
        ]);
      }
      return;
    }

    // Unified VRAMManager mode: ensure (freeVram - preset.vramMib) >= targetFreeMib by evicting oldest unpinned
    let currentList = [...loadedWorkloads];
    let currentUsed = currentList.reduce((s, w) => s + w.vramMib, 0);
    let currentFree = totalVramMib - currentUsed;
    const evictedNames: string[] = [];

    const candidates = [...currentList]
      .filter((w) => !w.pinned)
      .sort((a, b) => a.loadedAtOrder - b.loadedAtOrder);

    for (const candidate of candidates) {
      if (currentFree - preset.vramMib >= targetFreeMib) {
        break;
      }
      currentList = currentList.filter((w) => w.id !== candidate.id);
      currentUsed -= candidate.vramMib;
      currentFree = totalVramMib - currentUsed;
      evictedNames.push(`${candidate.tabName}: ${candidate.name} (${candidate.vramMib} MiB)`);
    }

    const nextOrder = orderCounter + 1;
    setOrderCounter(nextOrder);
    const updatedList = [
      ...currentList,
      { ...preset, loadedAtOrder: nextOrder, pinned: false },
    ];
    setLoadedWorkloads(updatedList);

    const newLogs: string[] = [];
    newLogs.push(
      `[VRAMManager] Loaded ${preset.name} (${preset.vramMib} MiB) in ${preset.tabName}`
    );
    if (evictedNames.length > 0) {
      newLogs.push(
        `[VRAMManager] Auto-evicted ${evictedNames.join(', ')} to preserve ${targetFreeMib} MiB reserve`
      );
    }
    setActivityLog((prev) => [...newLogs, ...prev].slice(0, 8));
  };

  const togglePin = (id: string) => {
    setLoadedWorkloads((prev) =>
      prev.map((w) => (w.id === id ? { ...w, pinned: !w.pinned } : w))
    );
  };

  const unloadSingle = (id: string) => {
    const target = loadedWorkloads.find((w) => w.id === id);
    setLoadedWorkloads((prev) => prev.filter((w) => w.id !== id));
    if (target) {
      setActivityLog((prev) => [
        `[Unload] Freed ${target.name} (${target.vramMib} MiB) + torch.cuda.empty_cache()`,
        ...prev.slice(0, 7),
      ]);
    }
  };

  const resetSimulation = () => {
    setLoadedWorkloads([
      {
        ...VRAM_WORKLOAD_PRESETS[0],
        loadedAtOrder: 1,
        pinned: false,
      },
    ]);
    setActivityLog([
      '[auto_config] Reset simulation to baseline RTX 4070 Ti (12,288 MiB) with Llama-3.1-8B loaded',
    ]);
  };

  const getModalityBarColor = (modality: VramWorkloadPreset['modality']) => {
    switch (modality) {
      case 'gguf':
        return 'bg-indigo-500';
      case 'diffusers':
        return 'bg-emerald-500';
      case 'video':
        return 'bg-amber-500';
      case 'audio':
        return 'bg-sky-500';
      default:
        return 'bg-slate-500';
    }
  };

  return (
    <section id="vram-simulator" className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-indigo-400 mb-1">
            04. Interactive Cross-Modal GPU Memory Coordinator
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-50">
            VRAM Budget Simulator (Unified Manager vs. Legacy Separate Caches)
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Test switching between Chat (<code className="text-slate-200">_GGUF_CACHE</code>), Image (<code className="text-slate-200">_DIFFUSERS_CACHE</code>), Video (<code className="text-slate-200">Real-ESRGAN/GFPGAN</code>), and Audio (<code className="text-slate-200">Parakeet/Kokoro/Demucs</code>) on a 12 GB RTX 4070 Ti. Compare how the refactored <code className="text-slate-200">UnifiedVRAMManager</code> prevents OOM crashes automatically.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-[#1E293B] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setManagerMode('unified')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                managerMode === 'unified'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Unified VRAMManager (Refactored)
            </button>
            <button
              type="button"
              onClick={() => setManagerMode('legacy')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                managerMode === 'legacy'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Legacy Isolated Caches (Current Repo)
            </button>
          </div>

          <button
            type="button"
            onClick={resetSimulation}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-[#1E293B] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* VRAM Allocation Bar & Hardware Controls */}
      <div className="bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="text-xs text-slate-400">
              Active GPU Memory Pool ({managerMode === 'unified' ? 'Auto-Eviction Active' : 'No Cross-Tab Eviction'})
            </div>
            <div className="text-lg font-bold font-mono tabular-nums text-slate-100">
              {usedVramMib.toLocaleString()} MiB Allocated / {totalVramMib.toLocaleString()} MiB Total
              <span className="text-sm font-normal text-slate-400 ml-3">
                ({freeVramMib >= 0 ? `${freeVramMib.toLocaleString()} MiB Free` : `${Math.abs(freeVramMib).toLocaleString()} MiB Overflow`})
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400">GPU Total:</label>
              <select
                value={totalVramMib}
                onChange={(e) => setTotalVramMib(Number(e.target.value))}
                className="bg-slate-900 border border-slate-700 rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-100"
              >
                <option value={8192}>8,192 MiB (8 GB)</option>
                <option value={12288}>12,288 MiB (12 GB RTX 4070 Ti)</option>
                <option value={16384}>16,384 MiB (16 GB)</option>
                <option value={24576}>24,576 MiB (24 GB RTX 4090)</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-400">
                target_free_mib Reserve:
              </label>
              <input
                type="range"
                min={512}
                max={3072}
                step={256}
                value={targetFreeMib}
                onChange={(e) => setTargetFreeMib(Number(e.target.value))}
                className="w-28 accent-indigo-500"
              />
              <span className="text-xs font-mono tabular-nums text-slate-200 w-16">
                {targetFreeMib} MiB
              </span>
            </div>
          </div>
        </div>

        {/* Segmented Progress Bar */}
        <div className="relative h-7 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 flex">
          {loadedWorkloads.map((w) => {
            const widthPct = Math.min(100, (w.vramMib / totalVramMib) * 100);
            return (
              <div
                key={w.id}
                style={{ width: `${widthPct}%` }}
                className={`${getModalityBarColor(
                  w.modality
                )} h-full border-r border-slate-950/60 flex items-center justify-center overflow-hidden px-1.5 transition-all`}
                title={`${w.name}: ${w.vramMib} MiB`}
              >
                <span className="text-[11px] font-mono font-semibold text-white truncate">
                  {w.name.split(' ')[0]} ({w.vramMib}m)
                </span>
              </div>
            );
          })}
        </div>

        {/* Status Feedback Line */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
          <div>
            {isOomFault ? (
              <span className="text-red-400 font-semibold">
                State: CRITICAL CUDA OUT-OF-MEMORY — Requested {usedVramMib.toLocaleString()} MiB exceeds physical {totalVramMib.toLocaleString()} MiB!
              </span>
            ) : isWddmSpillWarning ? (
              <span className="text-amber-400 font-semibold">
                State: WARNING — Free VRAM ({freeVramMib} MiB) is below target_free_mib ({targetFreeMib} MiB); Windows WDDM may spill to shared system RAM.
              </span>
            ) : (
              <span className="text-emerald-400 font-medium">
                State: NOMINAL — {freeVramMib.toLocaleString()} MiB free (satisfies {targetFreeMib.toLocaleString()} MiB safety reserve).
              </span>
            )}
          </div>
          <div className="text-slate-400">
            GGUF (Indigo) · Diffusers (Emerald) · Video (Amber) · Audio (Sky)
          </div>
        </div>
      </div>

      {/* 2-Column Split: Left = Available Tab Workloads to Trigger, Right = Currently Resident Models + Eviction Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Trigger Tab Workloads */}
        <div className="lg:col-span-6 bg-[#1E293B] border border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">
              Click a Studio Tab Workload to Load Into VRAM
            </h3>
            <span className="text-xs text-slate-400">Simulates tab switching</span>
          </div>

          <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg bg-slate-900/50">
            {VRAM_WORKLOAD_PRESETS.map((preset) => {
              const isLoaded = loadedWorkloads.some((w) => w.id === preset.id);
              return (
                <div
                  key={preset.id}
                  className="p-3 flex items-center justify-between gap-3 hover:bg-slate-800/40 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-100 truncate">
                        {preset.name}
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="font-mono tabular-nums text-indigo-300 shrink-0">
                        {preset.vramMib.toLocaleString()} MiB
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {preset.tabName} · {preset.description}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLoadPreset(preset)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isLoaded
                        ? 'border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isLoaded ? 'Touch LRU' : 'Load in Tab'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Resident Models & Coordinator Log */}
        <div className="lg:col-span-6 bg-[#1E293B] border border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100">
                Resident Models in GPU Memory ({loadedWorkloads.length})
              </h3>
              {loadedWorkloads.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setLoadedWorkloads([]);
                    setActivityLog((prev) => [
                      '[VRAMManager] unload_all() -> Cleared all caches + torch.cuda.empty_cache()',
                      ...prev.slice(0, 7),
                    ]);
                  }}
                  className="text-xs text-red-400 hover:text-red-300 font-medium transition-colors"
                >
                  Unload All Models
                </button>
              )}
            </div>

            {loadedWorkloads.length === 0 ? (
              <div className="p-6 border border-slate-800 rounded-lg bg-slate-900/40 text-center text-xs text-slate-400">
                0 models currently cached in VRAM. Click any workload on the left to simulate loading.
              </div>
            ) : (
              <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg bg-slate-900/50">
                {loadedWorkloads.map((w) => (
                  <div
                    key={w.id}
                    className="p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {w.name}
                      </div>
                      <div className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
                        {w.tabName} · {w.vramMib.toLocaleString()} MiB · LRU #{w.loadedAtOrder}{' '}
                        {w.pinned ? '· Pinned in VRAM' : '· Auto-Evictable'}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => togglePin(w.id)}
                        title={w.pinned ? 'Unpin model' : 'Pin model against auto-eviction'}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded border text-xs transition-colors ${
                          w.pinned
                            ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                            : 'border-slate-700 bg-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {w.pinned ? (
                          <>
                            <Lock className="w-3 h-3" />
                            <span>Pinned</span>
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3 h-3" />
                            <span>Pin</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => unloadSingle(w.id)}
                        className="p-1.5 rounded border border-slate-700 bg-slate-800 text-slate-400 hover:text-red-400 transition-colors"
                        title="Unload from VRAM"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Coordinator Event Log */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <div className="text-xs font-semibold text-slate-300">
              VRAM Coordinator Event Trace
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 space-y-1.5 max-h-40 overflow-y-auto font-mono text-xs">
              {activityLog.map((entry, idx) => (
                <div
                  key={idx}
                  className={
                    entry.includes('OOM FAULT')
                      ? 'text-red-400'
                      : entry.includes('Auto-evicted')
                      ? 'text-amber-300'
                      : 'text-slate-300'
                  }
                >
                  {entry}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
