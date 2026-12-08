import React from 'react';
import {
  Activity,
  BookOpen,
  GraduationCap,
  Layers,
  Network,
} from 'lucide-react';
import { useViewportStore } from '../../stores/viewportStore';
import { BottomTabId } from '../../types/anatomy';

interface NavTab {
  id: Exclude<BottomTabId, null>;
  labelHe: string;
  icon: React.FC<{ className?: string }>;
}

const TABS: NavTab[] = [
  { id: 'systems', labelHe: 'מערכות הגוף', icon: Network },
  { id: 'layers', labelHe: 'שכבות הגוף', icon: Layers },
  { id: 'view', labelHe: 'תצוגה וחתכים', icon: Activity },
  { id: 'glossary', labelHe: 'מילון וחיפוש', icon: BookOpen },
  { id: 'study', labelHe: 'למידה ומבחנים', icon: GraduationCap },
];

export const BottomNavBar: React.FC = () => {
  const activeBottomTab = useViewportStore((s) => s.activeBottomTab);
  const setActiveBottomTab = useViewportStore((s) => s.setActiveBottomTab);

  return (
    <nav
      aria-label="ניווט ראשי"
      className="relative z-30 grid h-16 grid-cols-5 border-t border-slate-800/90 bg-[#090D16]/95 px-1 pb-safe backdrop-blur-md"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeBottomTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveBottomTab(tab.id)}
            className={`flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
              isActive
                ? 'text-cyan-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className={`h-4 w-4 ${isActive ? 'stroke-[2.5]' : ''}`} />
            <span className="text-[10px] font-medium leading-tight">
              {tab.labelHe}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
