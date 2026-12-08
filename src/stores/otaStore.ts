import { create } from 'zustand';
import { readPersisted, writePersisted } from '../utils/storage';
import {
  APP_WEB_VERSION,
  DEFAULT_OTA_MANIFEST_URL,
  OTA_STORAGE_KEYS,
} from '../ota/otaConfig';
import { OtaManifest } from '../ota/otaCrypto';
import {
  checkForOtaUpdate,
  confirmOtaBootHealthy,
  downloadVerifyAndApplyOta,
  getActiveAndBackupVersions,
  rollbackOtaUpdate,
} from '../ota/otaManager';

export type OtaStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'up_to_date'
  | 'downloading'
  | 'applied'
  | 'error';

interface PersistedOtaConfig {
  manifestUrl: string;
  autoCheckEnabled: boolean;
}

interface OtaState {
  status: OtaStatus;
  manifestUrl: string;
  autoCheckEnabled: boolean;
  activeVersion: string;
  backupVersion: string;
  availableManifest: OtaManifest | null;
  requiresNewApk: boolean;
  progressPercent: number;
  progressDetailHe: string;
  errorHe: string | null;
  lastCheckedAt: string | null;
  showUpdateModal: boolean;

  initOta: () => Promise<void>;
  setManifestUrl: (url: string) => void;
  setAutoCheckEnabled: (enabled: boolean) => void;
  setShowUpdateModal: (open: boolean) => void;
  checkNow: (silent?: boolean) => Promise<void>;
  installAvailableUpdate: () => Promise<void>;
  rollbackNow: () => Promise<void>;
}

export const useOtaStore = create<OtaState>((set, get) => ({
  status: 'idle',
  manifestUrl: DEFAULT_OTA_MANIFEST_URL,
  autoCheckEnabled: true,
  activeVersion: APP_WEB_VERSION,
  backupVersion: '',
  availableManifest: null,
  requiresNewApk: false,
  progressPercent: 0,
  progressDetailHe: '',
  errorHe: null,
  lastCheckedAt: null,
  showUpdateModal: false,

  initOta: async () => {
    await confirmOtaBootHealthy();
    const cfg = await readPersisted<PersistedOtaConfig>(OTA_STORAGE_KEYS.CONFIG, {
      manifestUrl: DEFAULT_OTA_MANIFEST_URL,
      autoCheckEnabled: true,
    });
    const versions = await getActiveAndBackupVersions();

    set({
      manifestUrl: cfg.manifestUrl || DEFAULT_OTA_MANIFEST_URL,
      autoCheckEnabled: cfg.autoCheckEnabled,
      activeVersion: versions.activeVersion,
      backupVersion: versions.backupVersion,
    });

    if (
      cfg.autoCheckEnabled &&
      !cfg.manifestUrl.includes('YOUR_GITHUB_USER')
    ) {
      void get().checkNow(true);
    }
  },

  setManifestUrl: (url) => {
    const trimmed = url.trim();
    set({ manifestUrl: trimmed });
    void writePersisted<PersistedOtaConfig>(OTA_STORAGE_KEYS.CONFIG, {
      manifestUrl: trimmed,
      autoCheckEnabled: get().autoCheckEnabled,
    });
  },

  setAutoCheckEnabled: (enabled) => {
    set({ autoCheckEnabled: enabled });
    void writePersisted<PersistedOtaConfig>(OTA_STORAGE_KEYS.CONFIG, {
      manifestUrl: get().manifestUrl,
      autoCheckEnabled: enabled,
    });
  },

  setShowUpdateModal: (open) => set({ showUpdateModal: open }),

  checkNow: async (silent = false) => {
    const url = get().manifestUrl;
    if (!silent) {
      set({ status: 'checking', errorHe: null });
    }
    try {
      const res = await checkForOtaUpdate(url);
      set({
        activeVersion: res.currentVersion,
        availableManifest: res.hasUpdate ? res.manifest : null,
        requiresNewApk: res.requiresNewApk,
        status: res.hasUpdate ? 'available' : 'up_to_date',
        lastCheckedAt: new Date().toLocaleTimeString('he-IL'),
        showUpdateModal: res.hasUpdate ? true : get().showUpdateModal,
        errorHe: null,
      });
    } catch (err) {
      if (silent) return;
      set({
        status: 'error',
        errorHe:
          err instanceof Error
            ? err.message
            : 'לא ניתן להתחבר לשרת העדכונים כרגע.',
      });
    }
  },

  installAvailableUpdate: async () => {
    const { availableManifest, manifestUrl } = get();
    if (!availableManifest) return;

    set({
      status: 'downloading',
      progressPercent: 2,
      progressDetailHe: 'מתחיל הורדת חבילת עדכון מאומתת...',
      errorHe: null,
    });

    try {
      await downloadVerifyAndApplyOta(
        manifestUrl,
        availableManifest,
        (pct, detail) => {
          set({ progressPercent: pct, progressDetailHe: detail });
        }
      );

      const versions = await getActiveAndBackupVersions();
      set({
        status: 'applied',
        progressPercent: 100,
        progressDetailHe: `גרסה ${availableManifest.version} הוחלה בהצלחה!`,
        activeVersion: versions.activeVersion,
        backupVersion: versions.backupVersion,
        availableManifest: null,
      });
    } catch (err) {
      set({
        status: 'error',
        errorHe:
          err instanceof Error
            ? err.message
            : 'התקנת העדכון נכשלה. הגרסה הקודמת נשמרה ללא שינוי.',
      });
    }
  },

  rollbackNow: async () => {
    set({
      status: 'downloading',
      progressPercent: 50,
      progressDetailHe: 'משחזר גרסה קודמת מגיבוי...',
      errorHe: null,
    });
    try {
      const restored = await rollbackOtaUpdate();
      const versions = await getActiveAndBackupVersions();
      set({
        status: 'up_to_date',
        activeVersion: restored,
        backupVersion: versions.backupVersion,
        progressPercent: 100,
        progressDetailHe: `שוחזרה גרסה ${restored} בהצלחה.`,
      });
    } catch (err) {
      set({
        status: 'error',
        errorHe:
          err instanceof Error ? err.message : 'שגיאה בשחזור הגרסה הקודמת.',
      });
    }
  },
}));
