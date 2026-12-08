import React, { useMemo, useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { BODY_SYSTEMS, ORGANS_REGISTRY } from '../../data/anatomyRegistry';
import { MEDICAL_GLOSSARY } from '../../data/medicalGlossary';
import { PHYSIOLOGY_SIMULATIONS } from '../../data/physiologyData';
import { useAnatomyStore } from '../../stores/anatomyStore';
import { useViewportStore } from '../../stores/viewportStore';

export const TopHeader: React.FC = () => {
  const sex = useAnatomyStore((s) => s.sex);
  const setSex = useAnatomyStore((s) => s.setSex);
  const selectOrgan = useAnatomyStore((s) => s.selectOrgan);
  const setSoloSystem = useAnatomyStore((s) => s.setSoloSystem);

  const searchQuery = useViewportStore((s) => s.searchQuery);
  const setSearchQuery = useViewportStore((s) => s.setSearchQuery);
  const setDrawerOpen = useViewportStore((s) => s.setDrawerOpen);
  const focusCamera = useViewportStore((s) => s.focusCamera);
  const startPhysiology = useViewportStore((s) => s.startPhysiology);
  const setActiveBottomTab = useViewportStore((s) => s.setActiveBottomTab);

  const [isSearchFocused, setIsSearchFocused] = useState(false);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 1) return [];

    const organHits = ORGANS_REGISTRY.filter(
      (o) =>
        (!o.sexSpecific || o.sexSpecific === 'both' || o.sexSpecific === sex) &&
        (o.hebrewName.toLowerCase().includes(q) ||
          o.englishName.toLowerCase().includes(q) ||
          o.phoneticHebrew.toLowerCase().includes(q))
    ).map((o) => ({
      id: `org-${o.id}`,
      title: `${o.hebrewName} | ${o.englishName}`,
      subtitle: `איבר • ${o.phoneticHebrew}`,
      onSelect: () => {
        selectOrgan(o.id);
        focusCamera(o.focusPosition, o.focusTarget);
      },
    }));

    const sysHits = BODY_SYSTEMS.filter(
      (s) =>
        s.hebrewName.toLowerCase().includes(q) ||
        s.englishName.toLowerCase().includes(q)
    ).map((s) => ({
      id: `sys-${s.id}`,
      title: `${s.hebrewName} | ${s.englishName}`,
      subtitle: 'מערכת גוף (תצוגת סולו)',
      onSelect: () => {
        setSoloSystem(s.id);
      },
    }));

    const glossaryHits = MEDICAL_GLOSSARY.filter(
      (g) =>
        g.hebrewTerm.toLowerCase().includes(q) ||
        g.englishTerm.toLowerCase().includes(q)
    )
      .slice(0, 5)
      .map((g) => ({
        id: `gl-${g.id}`,
        title: `${g.hebrewTerm} | ${g.englishTerm}`,
        subtitle: `מילון רפואי • ${g.phoneticNikud}`,
        onSelect: () => {
          setActiveBottomTab('glossary');
        },
      }));

    const physHits = PHYSIOLOGY_SIMULATIONS.filter(
      (p) =>
        p.hebrewTitle.toLowerCase().includes(q) ||
        p.englishTitle.toLowerCase().includes(q)
    ).map((p) => ({
      id: `phys-${p.id}`,
      title: p.hebrewTitle,
      subtitle: 'סימולציית פיזיולוגיה',
      onSelect: () => {
        startPhysiology(p.id);
        setActiveBottomTab('view');
      },
    }));

    return [...organHits, ...sysHits, ...physHits, ...glossaryHits].slice(0, 10);
  }, [searchQuery, sex, selectOrgan, focusCamera, setSoloSystem, setActiveBottomTab, startPhysiology]);

  return (
    <header className="relative z-30 flex h-[52px] items-center justify-between gap-2 border-b border-slate-800/90 bg-[#090D16]/95 px-2.5 backdrop-blur-md">
      {/* Hamburger / Resource & APK Drawer */}
      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        aria-label="תפריט וניהול משאבים"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/90 text-slate-200 hover:border-cyan-500/40 hover:text-cyan-300"
      >
        <Menu className="h-4 w-4" />
      </button>

      {/* Bilingual Search Bar */}
      <div className="relative flex-1">
        <div className="flex h-9 items-center rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 focus-within:border-cyan-500/60">
          <Search className="h-3.5 w-3.5 shrink-0 text-slate-400 me-2" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setTimeout(() => setIsSearchFocused(false), 180)}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="חיפוש איבר, שריר, עצם או מונח..."
            className="w-full bg-transparent text-xs text-slate-100 placeholder-slate-500 outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-slate-400 hover:text-white ms-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Instant Bilingual Search Dropdown */}
        {isSearchFocused && searchResults.length > 0 && (
          <div className="absolute top-10 start-0 end-0 z-50 max-h-64 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900/95 p-1.5 shadow-2xl backdrop-blur-lg">
            {searchResults.map((item) => (
              <button
                key={item.id}
                type="button"
                onMouseDown={() => {
                  item.onSelect();
                  setIsSearchFocused(false);
                }}
                className="flex w-full flex-col rounded-lg px-3 py-2 text-start hover:bg-slate-800"
              >
                <span className="text-xs font-semibold text-slate-100">
                  {item.title}
                </span>
                <span className="text-[11px] text-cyan-400">{item.subtitle}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Segmented Sex Toggle Pill */}
      <div
        role="group"
        aria-label="בחירת מודל אנטומי זכר או נקבה"
        className="flex h-9 shrink-0 items-center rounded-xl border border-slate-800 bg-slate-900/90 p-0.5"
      >
        <button
          type="button"
          onClick={() => setSex('male')}
          className={`h-7 rounded-lg px-2.5 text-xs font-bold transition-colors ${
            sex === 'male'
              ? 'bg-cyan-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          זכר
        </button>
        <button
          type="button"
          onClick={() => setSex('female')}
          className={`h-7 rounded-lg px-2.5 text-xs font-bold transition-colors ${
            sex === 'female'
              ? 'bg-pink-500 text-slate-950 shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          נקבה
        </button>
      </div>
    </header>
  );
};
