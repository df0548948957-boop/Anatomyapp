import { create } from 'zustand';
import { BODY_SYSTEMS, MICRO_SUB_SCENES } from '../data/anatomyRegistry';
import { AssetHealthRecord, AssetStatus, BiologicalSex } from '../types/anatomy';

function buildInitialRecords(): Record<string, AssetHealthRecord> {
  const records: Record<string, AssetHealthRecord> = {};
  for (const sys of BODY_SYSTEMS) {
    records[sys.maleModelPath] = {
      path: sys.maleModelPath,
      labelHe: `${sys.hebrewName} (זכר)`,
      sex: 'male',
      systemId: sys.id,
      status: 'idle',
      progress: 0,
    };
    records[sys.femaleModelPath] = {
      path: sys.femaleModelPath,
      labelHe: `${sys.hebrewName} (נקבה)`,
      sex: 'female',
      systemId: sys.id,
      status: 'idle',
      progress: 0,
    };
  }
  for (const sub of MICRO_SUB_SCENES) {
    records[sub.modelPath] = {
      path: sub.modelPath,
      labelHe: sub.hebrewName,
      sex: 'micro',
      status: 'idle',
      progress: 0,
    };
  }
  return records;
}

interface AssetHealthState {
  records: Record<string, AssetHealthRecord>;
  reloadTokens: Record<string, number>;
  updateAssetStatus: (
    path: string,
    status: AssetStatus,
    progress?: number,
    errorMessage?: string,
    triangleCount?: number,
    source?: 'local' | 'imported' | 'procedural'
  ) => void;
  triggerAssetReload: (path: string) => void;
  getSexProgress: (sex: BiologicalSex) => {
    loadedCount: number;
    missingCount: number;
    totalCount: number;
    percent: number;
  };
}

export const useAssetHealthStore = create<AssetHealthState>((set, get) => ({
  records: buildInitialRecords(),
  reloadTokens: {},

  updateAssetStatus: (
    path,
    status,
    progress = 0,
    errorMessage,
    triangleCount,
    source
  ) =>
    set((state) => {
      const existing = state.records[path];
      if (!existing) return state;
      return {
        records: {
          ...state.records,
          [path]: {
            ...existing,
            status,
            progress,
            errorMessage,
            triangleCount: triangleCount ?? existing.triangleCount,
            source: source ?? existing.source,
          },
        },
      };
    }),

  triggerAssetReload: (path) =>
    set((state) => ({
      reloadTokens: {
        ...state.reloadTokens,
        [path]: (state.reloadTokens[path] ?? 0) + 1,
      },
    })),

  getSexProgress: (sex) => {
    const list = Object.values(get().records).filter((r) => r.sex === sex);
    const totalCount = list.length;
    const loadedCount = list.filter((r) => r.status === 'loaded').length;
    const missingCount = list.filter(
      (r) => r.status === 'missing' || r.status === 'error'
    ).length;
    const settled = list.filter(
      (r) => r.status === 'loaded' || r.status === 'missing' || r.status === 'error'
    ).length;
    const percent = totalCount > 0 ? Math.round((settled / totalCount) * 100) : 0;
    return { loadedCount, missingCount, totalCount, percent };
  },
}));
