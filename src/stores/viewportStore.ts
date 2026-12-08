import { create } from 'zustand';
import { BottomTabId, ClippingAxis, PhysiologySimulation } from '../types/anatomy';

export const DEFAULT_CAMERA_POSITION: [number, number, number] = [0, 1.05, 2.55];
export const DEFAULT_CAMERA_TARGET: [number, number, number] = [0, 0.92, 0];

export type PhysiologyPreset = 'rest' | 'exercise' | 'tachycardia';
export type AtlasSourceState = 'loading' | 'cdn' | 'cached' | 'procedural';

interface ViewportState {
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  focusToken: number;

  clippingAxis: ClippingAxis;
  clippingPercent: number;

  activeBottomTab: BottomTabId;
  isSheetCollapsed: boolean;
  isDrawerOpen: boolean;
  searchQuery: string;

  webglContextLost: boolean;

  // Live Physiology Animation (Heart & Lungs)
  livePhysiologyEnabled: boolean;
  heartRateBpm: number;
  respiratoryRateRpm: number;
  physiologyPreset: PhysiologyPreset;

  // Step-by-step Educational Physiology Player
  activePhysiologyId: PhysiologySimulation['id'] | null;
  physiologyPlaying: boolean;
  physiologySpeed: 0.5 | 1 | 1.5;
  physiologyProgress: number;

  // Photorealistic Rendering & NIH Atlas Download Progress
  ssaoEnabled: boolean;
  atlasSourceState: AtlasSourceState;
  atlasDownloadPercent: number;
  atlasStatusMessage: string;

  focusCamera: (position: [number, number, number], target: [number, number, number]) => void;
  resetCamera: () => void;
  setClippingAxis: (axis: ClippingAxis) => void;
  setClippingPercent: (percent: number) => void;
  setActiveBottomTab: (tab: BottomTabId) => void;
  setSheetCollapsed: (collapsed: boolean) => void;
  setDrawerOpen: (open: boolean) => void;
  setSearchQuery: (query: string) => void;
  setWebglContextLost: (lost: boolean) => void;

  setLivePhysiologyEnabled: (enabled: boolean) => void;
  setHeartRateBpm: (bpm: number) => void;
  setRespiratoryRateRpm: (rpm: number) => void;
  applyPhysiologyPreset: (preset: PhysiologyPreset) => void;

  startPhysiology: (id: PhysiologySimulation['id'] | null) => void;
  setPhysiologyPlaying: (playing: boolean) => void;
  setPhysiologySpeed: (speed: 0.5 | 1 | 1.5) => void;
  setPhysiologyProgress: (progress: number) => void;
  resetPhysiology: () => void;

  setSsaoEnabled: (enabled: boolean) => void;
  setAtlasProgress: (
    state: AtlasSourceState,
    percent: number,
    message: string
  ) => void;
}

export const useViewportStore = create<ViewportState>((set) => ({
  cameraPosition: DEFAULT_CAMERA_POSITION,
  cameraTarget: DEFAULT_CAMERA_TARGET,
  focusToken: 0,

  clippingAxis: 'none',
  clippingPercent: 50,

  activeBottomTab: null,
  isSheetCollapsed: false,
  isDrawerOpen: false,
  searchQuery: '',

  webglContextLost: false,

  livePhysiologyEnabled: true,
  heartRateBpm: 70,
  respiratoryRateRpm: 15,
  physiologyPreset: 'rest',

  activePhysiologyId: null,
  physiologyPlaying: false,
  physiologySpeed: 1,
  physiologyProgress: 0,

  ssaoEnabled: true,
  atlasSourceState: 'loading',
  atlasDownloadPercent: 0,
  atlasStatusMessage: 'מתחבר למאגר NIH Human Reference Atlas...',

  focusCamera: (position, target) =>
    set((state) => ({
      cameraPosition: position,
      cameraTarget: target,
      focusToken: state.focusToken + 1,
    })),

  resetCamera: () =>
    set((state) => ({
      cameraPosition: DEFAULT_CAMERA_POSITION,
      cameraTarget: DEFAULT_CAMERA_TARGET,
      focusToken: state.focusToken + 1,
      clippingAxis: 'none',
      clippingPercent: 50,
    })),

  setClippingAxis: (axis) => set({ clippingAxis: axis }),
  setClippingPercent: (percent) =>
    set({ clippingPercent: Math.max(0, Math.min(100, percent)) }),

  setActiveBottomTab: (tab) =>
    set((state) => ({
      activeBottomTab: state.activeBottomTab === tab ? null : tab,
      isSheetCollapsed: false,
    })),

  setSheetCollapsed: (collapsed) => set({ isSheetCollapsed: collapsed }),
  setDrawerOpen: (open) => set({ isDrawerOpen: open }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setWebglContextLost: (lost) => set({ webglContextLost: lost }),

  setLivePhysiologyEnabled: (enabled) => set({ livePhysiologyEnabled: enabled }),
  setHeartRateBpm: (bpm) =>
    set({ heartRateBpm: Math.max(45, Math.min(190, bpm)) }),
  setRespiratoryRateRpm: (rpm) =>
    set({ respiratoryRateRpm: Math.max(8, Math.min(35, rpm)) }),

  applyPhysiologyPreset: (preset) => {
    if (preset === 'rest') {
      set({
        physiologyPreset: preset,
        heartRateBpm: 70,
        respiratoryRateRpm: 15,
        livePhysiologyEnabled: true,
      });
    } else if (preset === 'exercise') {
      set({
        physiologyPreset: preset,
        heartRateBpm: 120,
        respiratoryRateRpm: 22,
        livePhysiologyEnabled: true,
      });
    } else {
      set({
        physiologyPreset: preset,
        heartRateBpm: 160,
        respiratoryRateRpm: 28,
        livePhysiologyEnabled: true,
      });
    }
  },

  startPhysiology: (id) =>
    set({
      activePhysiologyId: id,
      physiologyPlaying: id !== null,
      physiologyProgress: 0,
    }),

  setPhysiologyPlaying: (playing) => set({ physiologyPlaying: playing }),
  setPhysiologySpeed: (speed) => set({ physiologySpeed: speed }),
  setPhysiologyProgress: (progress) =>
    set({ physiologyProgress: progress >= 1 ? progress % 1 : progress }),
  resetPhysiology: () =>
    set({ physiologyPlaying: false, physiologyProgress: 0 }),

  setSsaoEnabled: (enabled) => set({ ssaoEnabled: enabled }),
  setAtlasProgress: (atlasSourceState, atlasDownloadPercent, atlasStatusMessage) =>
    set({ atlasSourceState, atlasDownloadPercent, atlasStatusMessage }),
}));
