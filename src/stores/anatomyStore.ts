import { create } from 'zustand';
import {
  ANATOMICAL_LAYERS,
  BODY_SYSTEMS,
  OPACITY_LAYERS,
  getOrganById,
} from '../data/anatomyRegistry';
import {
  AnatomicalLayerId,
  BiologicalSex,
  BodySystemId,
  OpacityLayerId,
} from '../types/anatomy';

const ALL_SYSTEM_IDS: BodySystemId[] = BODY_SYSTEMS.map((s) => s.id);
const ALL_LAYER_IDS: AnatomicalLayerId[] = ANATOMICAL_LAYERS.map((l) => l.id);

function buildDefaultOpacities(): Record<OpacityLayerId, number> {
  return OPACITY_LAYERS.reduce<Record<OpacityLayerId, number>>(
    (acc, layer) => {
      acc[layer.id] = layer.defaultOpacity;
      return acc;
    },
    {} as Record<OpacityLayerId, number>
  );
}

interface AnatomyState {
  sex: BiologicalSex;
  visibleSystems: BodySystemId[];
  soloSystemId: BodySystemId | null;
  activeLayers: AnatomicalLayerId[];
  layerDepth: number;
  layerOpacities: Record<OpacityLayerId, number>;
  selectedOrganId: string | null;
  isolatedOrganId: string | null;
  xrayMode: boolean;
  activeMicroSubSceneId: string | null;

  setSex: (sex: BiologicalSex) => void;
  toggleSystem: (id: BodySystemId) => void;
  setSoloSystem: (id: BodySystemId | null) => void;
  showAllSystems: () => void;
  hideAllSystems: () => void;
  toggleLayer: (layerId: AnatomicalLayerId) => void;
  setLayerDepth: (depth: number) => void;
  setLayerOpacity: (layerId: OpacityLayerId, value: number) => void;
  hideOpacityLayer: (layerId: OpacityLayerId) => void;
  showOpacityLayer: (layerId: OpacityLayerId) => void;
  resetOpacityLayer: (layerId: OpacityLayerId) => void;
  resetAllOpacityLayers: () => void;
  selectOrgan: (organId: string | null) => void;
  toggleIsolateOrgan: (organId: string) => void;
  setXrayMode: (enabled: boolean) => void;
  openMicroSubScene: (subSceneId: string | null) => void;
  resetAnatomyView: () => void;
}

export const useAnatomyStore = create<AnatomyState>((set, get) => ({
  sex: 'male',
  visibleSystems: ALL_SYSTEM_IDS,
  soloSystemId: null,
  activeLayers: ALL_LAYER_IDS,
  layerDepth: 1,
  layerOpacities: buildDefaultOpacities(),
  selectedOrganId: null,
  isolatedOrganId: null,
  xrayMode: false,
  activeMicroSubSceneId: null,

  setSex: (sex) => {
    const currentOrgan = get().selectedOrganId
      ? getOrganById(get().selectedOrganId!)
      : undefined;
    const shouldClearOrgan =
      currentOrgan?.sexSpecific &&
      currentOrgan.sexSpecific !== 'both' &&
      currentOrgan.sexSpecific !== sex;

    set({
      sex,
      selectedOrganId: shouldClearOrgan ? null : get().selectedOrganId,
      isolatedOrganId: shouldClearOrgan ? null : get().isolatedOrganId,
    });
  },

  toggleSystem: (id) =>
    set((state) => {
      const exists = state.visibleSystems.includes(id);
      const next = exists
        ? state.visibleSystems.filter((s) => s !== id)
        : [...state.visibleSystems, id];
      return { visibleSystems: next, soloSystemId: null };
    }),

  setSoloSystem: (id) =>
    set((state) => {
      if (!id || state.soloSystemId === id) {
        return { soloSystemId: null, visibleSystems: ALL_SYSTEM_IDS };
      }
      return { soloSystemId: id, visibleSystems: [id], isolatedOrganId: null };
    }),

  showAllSystems: () =>
    set({
      visibleSystems: ALL_SYSTEM_IDS,
      soloSystemId: null,
      activeLayers: ALL_LAYER_IDS,
      layerDepth: 1,
      isolatedOrganId: null,
    }),

  hideAllSystems: () =>
    set({
      visibleSystems: [],
      soloSystemId: null,
      isolatedOrganId: null,
    }),

  toggleLayer: (layerId) =>
    set((state) => {
      const layer = ANATOMICAL_LAYERS.find((l) => l.id === layerId);
      if (!layer) return state;
      const isActive = state.activeLayers.includes(layerId);
      const nextLayers = isActive
        ? state.activeLayers.filter((l) => l !== layerId)
        : [...state.activeLayers, layerId];

      const nextSystems = isActive
        ? state.visibleSystems.filter((s) => !layer.systemIds.includes(s))
        : Array.from(new Set([...state.visibleSystems, ...layer.systemIds]));

      return { activeLayers: nextLayers, visibleSystems: nextSystems, soloSystemId: null };
    }),

  setLayerDepth: (depth) =>
    set(() => {
      const clamped = Math.max(1, Math.min(ANATOMICAL_LAYERS.length, depth));
      const activeLayers = ANATOMICAL_LAYERS.filter((l) => l.order >= clamped).map(
        (l) => l.id
      );
      const visibleSystems = Array.from(
        new Set(
          ANATOMICAL_LAYERS.filter((l) => l.order >= clamped).flatMap(
            (l) => l.systemIds
          )
        )
      );

      return {
        layerDepth: clamped,
        activeLayers,
        visibleSystems,
        soloSystemId: null,
      };
    }),

  setLayerOpacity: (layerId, value) =>
    set((state) => ({
      layerOpacities: {
        ...state.layerOpacities,
        [layerId]: Math.max(0, Math.min(100, Math.round(value))),
      },
    })),

  hideOpacityLayer: (layerId) =>
    set((state) => ({
      layerOpacities: { ...state.layerOpacities, [layerId]: 0 },
    })),

  showOpacityLayer: (layerId) =>
    set((state) => ({
      layerOpacities: { ...state.layerOpacities, [layerId]: 100 },
    })),

  resetOpacityLayer: (layerId) =>
    set((state) => {
      const meta = OPACITY_LAYERS.find((l) => l.id === layerId);
      return {
        layerOpacities: {
          ...state.layerOpacities,
          [layerId]: meta ? meta.defaultOpacity : 100,
        },
      };
    }),

  resetAllOpacityLayers: () =>
    set({ layerOpacities: buildDefaultOpacities() }),

  selectOrgan: (organId) => set({ selectedOrganId: organId }),

  toggleIsolateOrgan: (organId) =>
    set((state) => {
      if (state.isolatedOrganId === organId) {
        return {
          isolatedOrganId: null,
          xrayMode: false,
          visibleSystems: ALL_SYSTEM_IDS,
        };
      }
      const organ = getOrganById(organId);
      return {
        isolatedOrganId: organId,
        selectedOrganId: organId,
        xrayMode: false,
        visibleSystems: organ ? [organ.systemId] : state.visibleSystems,
      };
    }),

  setXrayMode: (enabled) => set({ xrayMode: enabled }),
  openMicroSubScene: (subSceneId) => set({ activeMicroSubSceneId: subSceneId }),

  resetAnatomyView: () =>
    set({
      visibleSystems: ALL_SYSTEM_IDS,
      soloSystemId: null,
      activeLayers: ALL_LAYER_IDS,
      layerDepth: 1,
      layerOpacities: buildDefaultOpacities(),
      selectedOrganId: null,
      isolatedOrganId: null,
      xrayMode: false,
      activeMicroSubSceneId: null,
    }),
}));
