import React, { useState } from 'react';
import {
  Eye,
  Microscope,
  Pause,
  Play,
  RotateCcw,
  Scissors,
} from 'lucide-react';
import { MICRO_SUB_SCENES, getOrganById } from '../../data/anatomyRegistry';
import { PHYSIOLOGY_SIMULATIONS } from '../../data/physiologyData';
import { useAnatomyStore } from '../../stores/anatomyStore';
import { useViewportStore } from '../../stores/viewportStore';
import { ClippingAxis } from '../../types/anatomy';

const CLIPPING_AXES: { id: ClippingAxis; labelHe: string }[] = [
  { id: 'none', labelHe: 'ללא חתך' },
  { id: 'axial', labelHe: 'חתך רוחבי (Axial)' },
  { id: 'sagittal', labelHe: 'חתך חיצי (Sagittal)' },
  { id: 'coronal', labelHe: 'חתך חזיתי (Coronal)' },
];

export const ViewPhysiologySheet: React.FC = () => {
  const [subTab, setSubTab] = useState<'sections' | 'physiology' | 'micro'>(
    'sections'
  );

  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const setXrayMode = useAnatomyStore((s) => s.setXrayMode);
  const openMicroSubScene = useAnatomyStore((s) => s.openMicroSubScene);
  const selectOrgan = useAnatomyStore((s) => s.selectOrgan);
  const resetAnatomyView = useAnatomyStore((s) => s.resetAnatomyView);

  const clippingAxis = useViewportStore((s) => s.clippingAxis);
  const clippingPercent = useViewportStore((s) => s.clippingPercent);
  const setClippingAxis = useViewportStore((s) => s.setClippingAxis);
  const setClippingPercent = useViewportStore((s) => s.setClippingPercent);
  const resetCamera = useViewportStore((s) => s.resetCamera);
  const focusCamera = useViewportStore((s) => s.focusCamera);

  const activePhysiologyId = useViewportStore((s) => s.activePhysiologyId);
  const physiologyPlaying = useViewportStore((s) => s.physiologyPlaying);
  const physiologySpeed = useViewportStore((s) => s.physiologySpeed);
  const physiologyProgress = useViewportStore((s) => s.physiologyProgress);
  const startPhysiology = useViewportStore((s) => s.startPhysiology);
  const setPhysiologyPlaying = useViewportStore((s) => s.setPhysiologyPlaying);
  const setPhysiologySpeed = useViewportStore((s) => s.setPhysiologySpeed);
  const resetPhysiology = useViewportStore((s) => s.resetPhysiology);

  const activeSim = PHYSIOLOGY_SIMULATIONS.find(
    (p) => p.id === activePhysiologyId
  );
  const activeStep = activeSim?.steps.find(
    (st) =>
      physiologyProgress >= st.timeRange[0] &&
      physiologyProgress <= st.timeRange[1]
  );

  return (
    <div className="space-y-3">
      {/* Sub-tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-900 p-1">
        <button
          type="button"
          onClick={() => setSubTab('sections')}
          className={`rounded-lg py-1.5 text-xs font-bold ${
            subTab === 'sections'
              ? 'bg-cyan-500 text-slate-950'
              : 'text-slate-400'
          }`}
        >
          חתכים ושקיפות
        </button>
        <button
          type="button"
          onClick={() => setSubTab('physiology')}
          className={`rounded-lg py-1.5 text-xs font-bold ${
            subTab === 'physiology'
              ? 'bg-cyan-500 text-slate-950'
              : 'text-slate-400'
          }`}
        >
          פיזיולוגיה 3D
        </button>
        <button
          type="button"
          onClick={() => setSubTab('micro')}
          className={`rounded-lg py-1.5 text-xs font-bold ${
            subTab === 'micro'
              ? 'bg-cyan-500 text-slate-950'
              : 'text-slate-400'
          }`}
        >
          זום מיקרוסקופי
        </button>
      </div>

      {/* 3D Cross-Sections & X-Ray */}
      {subTab === 'sections' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-white">
              <Scissors className="h-4 w-4 text-cyan-400" />
              חיתוך מישורי תלת-ממדי (Clipping Planes)
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {CLIPPING_AXES.map((ax) => (
                <button
                  key={ax.id}
                  type="button"
                  onClick={() => setClippingAxis(ax.id)}
                  className={`rounded-xl px-2.5 py-2 text-xs font-semibold ${
                    clippingAxis === ax.id
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {ax.labelHe}
                </button>
              ))}
            </div>

            {clippingAxis !== 'none' && (
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-[11px] text-slate-300">
                  <span>מיקום מישור החיתוך</span>
                  <span className="font-mono text-cyan-300">
                    {clippingPercent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={clippingPercent}
                  onChange={(e) => setClippingPercent(Number(e.target.value))}
                  className="clinical-slider w-full"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setXrayMode(!xrayMode)}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold ${
                xrayMode
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                  : 'border-slate-800 bg-slate-900 text-slate-200'
              }`}
            >
              <Eye className="h-4 w-4" />
              מצב X-Ray ({xrayMode ? 'פעיל' : 'כבוי'})
            </button>

            <button
              type="button"
              onClick={() => {
                resetAnatomyView();
                resetCamera();
              }}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 py-2.5 text-xs font-bold text-slate-200"
            >
              <RotateCcw className="h-4 w-4" />
              איפוס מצלמה ותצוגה
            </button>
          </div>
        </div>
      )}

      {/* Interactive 3D Physiology Player */}
      {subTab === 'physiology' && (
        <div className="space-y-2.5">
          {/* Live Heart Rate (BPM) & Respiratory Rate (RPM) Sliders */}
          <div className="rounded-xl border border-rose-500/30 bg-slate-900/90 p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span>פיזיולוגיה חיה בזמן אמת (לב ונשימה)</span>
              <button
                type="button"
                onClick={() => useViewportStore.getState().setLivePhysiologyEnabled(!useViewportStore.getState().livePhysiologyEnabled)}
                className="rounded-lg bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-300"
              >
                {useViewportStore.getState().livePhysiologyEnabled ? 'פעיל' : 'מושהה'}
              </button>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11px] text-slate-300">
                <span>קצב לב (Cardiac Cycle)</span>
                <span className="font-mono text-rose-400">{useViewportStore.getState().heartRateBpm} BPM</span>
              </div>
              <input
                type="range"
                min={45}
                max={190}
                value={useViewportStore.getState().heartRateBpm}
                onChange={(e) => useViewportStore.getState().setHeartRateBpm(Number(e.target.value))}
                className="clinical-slider w-full"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[11px] text-slate-300">
                <span>קצב נשימה (Respiratory Cycle)</span>
                <span className="font-mono text-sky-400">{useViewportStore.getState().respiratoryRateRpm} נשימות/דקה</span>
              </div>
              <input
                type="range"
                min={8}
                max={35}
                value={useViewportStore.getState().respiratoryRateRpm}
                onChange={(e) => useViewportStore.getState().setRespiratoryRateRpm(Number(e.target.value))}
                className="clinical-slider w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            {PHYSIOLOGY_SIMULATIONS.map((sim) => {
              const isSelected = activePhysiologyId === sim.id;
              return (
                <button
                  key={sim.id}
                  type="button"
                  onClick={() => {
                    startPhysiology(sim.id);
                    const organ = getOrganById(sim.focusOrganId);
                    if (organ) {
                      selectOrgan(organ.id);
                      focusCamera(organ.focusPosition, organ.focusTarget);
                    }
                  }}
                  className={`flex items-center justify-between rounded-xl border p-2.5 text-start ${
                    isSelected
                      ? 'border-cyan-400 bg-cyan-500/15'
                      : 'border-slate-800 bg-slate-900/90'
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-white">
                      {sim.hebrewTitle}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {sim.englishTitle} • {sim.phoneticHebrew}
                    </p>
                  </div>
                  <span className="rounded-lg bg-slate-800 px-2 py-1 text-[10px] font-semibold text-cyan-300">
                    {isSelected ? 'פעיל' : 'הפעל'}
                  </span>
                </button>
              );
            })}
          </div>

          {activeSim && (
            <div className="rounded-xl border border-cyan-500/40 bg-slate-900 p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPhysiologyPlaying(!physiologyPlaying)}
                    className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                  >
                    {physiologyPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" /> עצור
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" /> הפעל
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={resetPhysiology}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> איפוס
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  {([0.5, 1, 1.5] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setPhysiologySpeed(spd)}
                      className={`rounded-md px-2 py-1 text-[11px] font-bold ${
                        physiologySpeed === spd
                          ? 'bg-cyan-500/30 text-cyan-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {spd}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-cyan-400 transition-all duration-75"
                  style={{ width: `${Math.round(physiologyProgress * 100)}%` }}
                />
              </div>

              {activeStep && (
                <div className="rounded-lg bg-slate-950/90 p-2.5 text-xs">
                  <p className="font-bold text-cyan-300">{activeStep.titleHe}</p>
                  <p className="mt-1 leading-relaxed text-slate-200">
                    {activeStep.descriptionHe}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Multi-Scale Micro-Zoom Sub-Scenes */}
      {subTab === 'micro' && (
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {MICRO_SUB_SCENES.map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => openMicroSubScene(sub.id)}
              className="flex flex-col rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 text-start hover:border-emerald-500/50"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                <Microscope className="h-3.5 w-3.5" />
                {sub.hebrewName}
              </div>
              <p className="mt-0.5 text-[10px] text-slate-400">
                {sub.englishName} • {sub.phoneticHebrew}
              </p>
              <p className="mt-1 text-[10px] text-slate-300">
                {sub.keyStructures.join(' • ')}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
