import React from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { useViewportStore } from '../../stores/viewportStore';
import { GlossarySheet } from './GlossarySheet';
import { LayersSheet } from './LayersSheet';
import { StudySheet } from './StudySheet';
import { SystemsSheet } from './SystemsSheet';
import { ViewPhysiologySheet } from './ViewPhysiologySheet';

const TITLES: Record<string, string> = {
  systems: 'מערכות הגוף (12 מערכות)',
  layers: 'שכבות הגוף וקילוף אנטומי',
  view: 'תצוגה, חתכים ופיזיולוגיה 3D',
  glossary: 'מילון רפואי לחובשים ופרמדיקים',
  study: 'מרכז למידה ומבחנים',
};

export const BottomSheetContainer: React.FC = () => {
  const activeBottomTab = useViewportStore((s) => s.activeBottomTab);
  const isSheetCollapsed = useViewportStore((s) => s.isSheetCollapsed);
  const setActiveBottomTab = useViewportStore((s) => s.setActiveBottomTab);
  const setSheetCollapsed = useViewportStore((s) => s.setSheetCollapsed);

  if (!activeBottomTab) return null;

  return (
    <section
      aria-label={TITLES[activeBottomTab]}
      className={`pointer-events-auto absolute bottom-16 start-0 end-0 z-20 mx-auto max-w-2xl rounded-t-3xl border-t border-slate-700/90 bg-[#0D1322]/95 shadow-2xl backdrop-blur-lg transition-all duration-200 ${
        isSheetCollapsed ? 'max-h-12 overflow-hidden' : 'max-h-[44vh]'
      } flex flex-col`}
    >
      {/* Drag / Collapse Handle Bar */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-800/80 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setSheetCollapsed(!isSheetCollapsed)}
          className="flex flex-1 items-center gap-2 text-start"
        >
          <span className="h-1 w-8 rounded-full bg-slate-600" />
          <h2 className="text-xs font-bold text-white">
            {TITLES[activeBottomTab]}
          </h2>
          {isSheetCollapsed ? (
            <ChevronUp className="h-4 w-4 text-cyan-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveBottomTab(null)}
          aria-label="סגור חלונית"
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Sheet Content */}
      {!isSheetCollapsed && (
        <div className="flex-1 overflow-y-auto p-3.5">
          {activeBottomTab === 'systems' && <SystemsSheet />}
          {activeBottomTab === 'layers' && <LayersSheet />}
          {activeBottomTab === 'view' && <ViewPhysiologySheet />}
          {activeBottomTab === 'glossary' && <GlossarySheet />}
          {activeBottomTab === 'study' && <StudySheet />}
        </div>
      )}
    </section>
  );
};
