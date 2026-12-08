import React from 'react';
import { Check, Eye, EyeOff } from 'lucide-react';
import { BODY_SYSTEMS } from '../../data/anatomyRegistry';
import { useAnatomyStore } from '../../stores/anatomyStore';
import { useAssetHealthStore } from '../../stores/assetHealthStore';

export const SystemsSheet: React.FC = () => {
  const sex = useAnatomyStore((s) => s.sex);
  const visibleSystems = useAnatomyStore((s) => s.visibleSystems);
  const soloSystemId = useAnatomyStore((s) => s.soloSystemId);
  const toggleSystem = useAnatomyStore((s) => s.toggleSystem);
  const setSoloSystem = useAnatomyStore((s) => s.setSoloSystem);
  const showAllSystems = useAnatomyStore((s) => s.showAllSystems);
  const hideAllSystems = useAnatomyStore((s) => s.hideAllSystems);

  const records = useAssetHealthStore((s) => s.records);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-slate-400">
          12 מערכות אנטומיות ({sex === 'male' ? 'מודל זכר' : 'מודל נקבה'})
        </p>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={showAllSystems}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-slate-700"
          >
            <Eye className="h-3 w-3" />
            הצג הכל
          </button>
          <button
            type="button"
            onClick={hideAllSystems}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-slate-700"
          >
            <EyeOff className="h-3 w-3" />
            הסתר הכל
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {BODY_SYSTEMS.map((sys) => {
          const isVisible = visibleSystems.includes(sys.id);
          const isSolo = soloSystemId === sys.id;
          const modelPath =
            sex === 'male' ? sys.maleModelPath : sys.femaleModelPath;
          const asset = records[modelPath];

          return (
            <div
              key={sys.id}
              className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                isVisible
                  ? 'border-slate-700/80 bg-slate-900/90'
                  : 'border-slate-800/60 bg-slate-950/60 opacity-70'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleSystem(sys.id)}
                className="flex flex-1 items-center gap-2.5 text-start"
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                    isVisible
                      ? 'border-cyan-400 bg-cyan-500 text-slate-950'
                      : 'border-slate-600 bg-slate-900'
                  }`}
                >
                  {isVisible && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: sys.accentColor }}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-100">
                    {sys.hebrewName}
                  </p>
                  <p className="truncate text-[10px] text-slate-400">
                    {sys.englishName} •{' '}
                    {asset?.source === 'imported' ? 'GLB מותאם' : asset?.source === 'local' ? 'GLB מקומי' : 'מודל מובנה 3D'}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSoloSystem(isSolo ? null : sys.id)}
                className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold ${
                  isSolo
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {isSolo ? 'סולו פעיל' : 'סולו'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
