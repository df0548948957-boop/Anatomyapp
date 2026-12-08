import React from 'react';
import { Eye, EyeOff, RotateCcw, Sliders } from 'lucide-react';
import { OPACITY_LAYERS } from '../../data/anatomyRegistry';
import { useAnatomyStore } from '../../stores/anatomyStore';

function getOpacityLabelHe(val: number): string {
  if (val === 0) return 'מוסתרת';
  if (val <= 25) return 'שקיפות גבוהה';
  if (val <= 55) return 'שקיפות בינונית';
  if (val < 100) return 'כמעט אטומה';
  return 'אטומה לחלוטין';
}

export const LayersSheet: React.FC = () => {
  const layerOpacities = useAnatomyStore((s) => s.layerOpacities);
  const setLayerOpacity = useAnatomyStore((s) => s.setLayerOpacity);
  const hideOpacityLayer = useAnatomyStore((s) => s.hideOpacityLayer);
  const showOpacityLayer = useAnatomyStore((s) => s.showOpacityLayer);
  const resetOpacityLayer = useAnatomyStore((s) => s.resetOpacityLayer);
  const resetAllOpacityLayers = useAnatomyStore((s) => s.resetAllOpacityLayers);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-white">
          <Sliders className="h-4 w-4 text-cyan-400" />
          שליטת שקיפות עצמאית לכל שכבה (0%–100%)
        </div>
        <button
          type="button"
          onClick={resetAllOpacityLayers}
          className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 hover:bg-slate-700"
        >
          <RotateCcw className="h-3 w-3" />
          אפס הכל
        </button>
      </div>

      <div className="space-y-2">
        {OPACITY_LAYERS.map((layer) => {
          const val = layerOpacities[layer.id] ?? 100;
          return (
            <div
              key={layer.id}
              className="rounded-xl border border-slate-800/90 bg-slate-900/85 p-2.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: layer.accentColor }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-100">
                      {layer.hebrewName}
                    </p>
                    <p className="truncate text-[10px] text-slate-400">
                      {layer.englishName} • {getOpacityLabelHe(val)}
                    </p>
                  </div>
                </div>

                <span className="shrink-0 rounded-md bg-slate-950 px-2 py-0.5 font-mono text-[11px] font-bold text-cyan-300">
                  {val}%
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={val}
                onChange={(e) => setLayerOpacity(layer.id, Number(e.target.value))}
                aria-label={`שקיפות ${layer.hebrewName}`}
                className="clinical-slider w-full"
              />

              <div className="flex items-center justify-between gap-1.5 text-[10px]">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => showOpacityLayer(layer.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold ${
                      val === 100
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <Eye className="h-3 w-3" />
                    הצג (100%)
                  </button>
                  <button
                    type="button"
                    onClick={() => hideOpacityLayer(layer.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold ${
                      val === 0
                        ? 'bg-rose-500 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <EyeOff className="h-3 w-3" />
                    הסתר (0%)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => resetOpacityLayer(layer.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 font-semibold text-slate-300 hover:bg-slate-700"
                >
                  <RotateCcw className="h-3 w-3" />
                  איפוס
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
