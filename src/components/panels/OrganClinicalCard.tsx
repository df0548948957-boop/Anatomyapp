import React from 'react';
import {
  Bookmark,
  Eye,
  Focus,
  Microscope,
  RotateCcw,
  X,
} from 'lucide-react';
import { getOrganById, getSystemById } from '../../data/anatomyRegistry';
import { useAnatomyStore } from '../../stores/anatomyStore';
import { useStudyStore } from '../../stores/studyStore';
import { useViewportStore } from '../../stores/viewportStore';

export const OrganClinicalCard: React.FC = () => {
  const selectedOrganId = useAnatomyStore((s) => s.selectedOrganId);
  const isolatedOrganId = useAnatomyStore((s) => s.isolatedOrganId);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const selectOrgan = useAnatomyStore((s) => s.selectOrgan);
  const toggleIsolateOrgan = useAnatomyStore((s) => s.toggleIsolateOrgan);
  const setXrayMode = useAnatomyStore((s) => s.setXrayMode);
  const openMicroSubScene = useAnatomyStore((s) => s.openMicroSubScene);
  const resetAnatomyView = useAnatomyStore((s) => s.resetAnatomyView);

  const resetCamera = useViewportStore((s) => s.resetCamera);

  const bookmarkedOrganIds = useStudyStore((s) => s.bookmarkedOrganIds);
  const toggleBookmarkOrgan = useStudyStore((s) => s.toggleBookmarkOrgan);

  if (!selectedOrganId) return null;
  const organ = getOrganById(selectedOrganId);
  if (!organ) return null;

  const isIsolated = isolatedOrganId === organ.id;
  const isBookmarked = bookmarkedOrganIds.includes(organ.id);

  return (
    <div className="pointer-events-auto absolute bottom-20 start-3 end-3 z-20 mx-auto max-w-lg rounded-2xl border border-slate-700/90 bg-slate-900/95 p-3.5 shadow-2xl backdrop-blur-md">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-white">
            {organ.hebrewName} | {organ.englishName}
          </h3>
          <p className="text-xs text-cyan-400">{organ.phoneticHebrew}</p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => toggleBookmarkOrgan(organ.id)}
            aria-label="שמור לסימניות"
            className={`rounded-lg p-1.5 ${
              isBookmarked
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Bookmark className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => selectOrgan(null)}
            aria-label="סגור כרטיס איבר"
            className="rounded-lg bg-slate-800 p-1.5 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Clinical Details */}
      <div className="mt-2.5 max-h-36 space-y-2 overflow-y-auto text-xs leading-relaxed">
        <div className="rounded-xl bg-rose-500/10 p-2 text-rose-100">
          <span className="font-bold text-rose-300">משמעות קלינית לחובש: </span>
          {organ.clinicalSignificance}
        </div>
        <p className="text-slate-200">
          <span className="font-semibold text-cyan-300">תפקוד פיזיולוגי: </span>
          {organ.physiologicalFunction}
        </p>
        <p className="text-slate-300">
          <span className="font-semibold text-slate-200">מיקום אנטומי: </span>
          {organ.anatomicalLocation}
        </p>
        <p className="text-[11px] text-slate-400">
          מערכות קשורות:{' '}
          {organ.connectedSystems
            .map((id) => getSystemById(id)?.hebrewName)
            .filter(Boolean)
            .join(' • ')}
        </p>
      </div>

      {/* Action Buttons */}
      <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => toggleIsolateOrgan(organ.id)}
          className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-semibold ${
            isIsolated
              ? 'bg-cyan-500 text-slate-950'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          <Focus className="h-3.5 w-3.5" />
          {isIsolated ? 'בטל בידוד' : 'בידוד איבר'}
        </button>

        <button
          type="button"
          onClick={() => setXrayMode(!xrayMode)}
          className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] font-semibold ${
            xrayMode
              ? 'bg-cyan-500 text-slate-950'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          שקיפות (X-Ray)
        </button>

        {organ.microSubSceneId && (
          <button
            type="button"
            onClick={() => openMicroSubScene(organ.microSubSceneId!)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 px-2.5 py-2 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/30"
          >
            <Microscope className="h-3.5 w-3.5" />
            חקירה פנימית
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            resetAnatomyView();
            resetCamera();
          }}
          className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-2.5 py-2 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          איפוס תצוגה
        </button>
      </div>
    </div>
  );
};
