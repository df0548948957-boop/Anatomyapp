import React, { useMemo, useState } from 'react';
import { Box, Search } from 'lucide-react';
import { BODY_SYSTEMS, getOrganById } from '../../data/anatomyRegistry';
import { MEDICAL_GLOSSARY } from '../../data/medicalGlossary';
import { useAnatomyStore } from '../../stores/anatomyStore';
import { useViewportStore } from '../../stores/viewportStore';
import { BodySystemId } from '../../types/anatomy';

export const GlossarySheet: React.FC = () => {
  const [filterText, setFilterText] = useState('');
  const [systemFilter, setSystemFilter] = useState<BodySystemId | 'all'>('all');

  const selectOrgan = useAnatomyStore((s) => s.selectOrgan);
  const focusCamera = useViewportStore((s) => s.focusCamera);
  const setActiveBottomTab = useViewportStore((s) => s.setActiveBottomTab);

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return MEDICAL_GLOSSARY.filter((entry) => {
      if (systemFilter !== 'all' && entry.systemId !== systemFilter) return false;
      if (!q) return true;
      return (
        entry.hebrewTerm.toLowerCase().includes(q) ||
        entry.englishTerm.toLowerCase().includes(q) ||
        entry.phoneticNikud.toLowerCase().includes(q) ||
        entry.plainExplanation.toLowerCase().includes(q)
      );
    });
  }, [filterText, systemFilter]);

  const handleJumpTo3D = (organId?: string) => {
    if (!organId) return;
    const organ = getOrganById(organId);
    if (!organ) return;
    selectOrgan(organ.id);
    focusCamera(organ.focusPosition, organ.focusTarget);
    setActiveBottomTab(null);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        <div className="flex flex-1 items-center rounded-xl border border-slate-800 bg-slate-900 px-2.5 py-1.5">
          <Search className="h-3.5 w-3.5 text-slate-400 me-2" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="סנן מונח בעברית או באנגלית..."
            className="w-full bg-transparent text-xs text-white placeholder-slate-500 outline-none"
          />
        </div>
        <select
          value={systemFilter}
          onChange={(e) =>
            setSystemFilter(e.target.value as BodySystemId | 'all')
          }
          className="rounded-xl border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-slate-200 outline-none"
        >
          <option value="all">כל המערכות ({MEDICAL_GLOSSARY.length})</option>
          {BODY_SYSTEMS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.hebrewName}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        {filtered.map((entry) => (
          <div
            key={entry.id}
            className="rounded-xl border border-slate-800 bg-slate-900/90 p-3 text-xs"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="font-bold text-white">
                  {entry.hebrewTerm} | {entry.englishTerm}
                </h4>
                <p className="text-[11px] text-cyan-400">
                  הגייה: {entry.phoneticNikud}
                </p>
              </div>
              {entry.organId && (
                <button
                  type="button"
                  onClick={() => handleJumpTo3D(entry.organId)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-cyan-500/20 px-2.5 py-1 text-[11px] font-bold text-cyan-300 hover:bg-cyan-500/30"
                >
                  <Box className="h-3 w-3" />
                  הצג בתלת-ממד
                </button>
              )}
            </div>
            <p className="mt-1.5 text-slate-200">{entry.plainExplanation}</p>
            <p className="mt-1 rounded-lg bg-slate-950/80 p-2 text-[11px] text-slate-300">
              <span className="font-semibold text-emerald-400">קליניקה: </span>
              {entry.clinicalExplanation}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
