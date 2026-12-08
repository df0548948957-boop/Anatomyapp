export const APP_WEB_VERSION = '1.1.0';
export const APP_NATIVE_SHELL_VERSION = '1.0.0';

export const DEFAULT_OTA_MANIFEST_URL =
  import.meta.env.VITE_OTA_MANIFEST_URL ||
  'https://raw.githubusercontent.com/YOUR_GITHUB_USER/human-body-anatomy-lab-3d/ota-releases/ota-manifest.json';

export const OTA_STORAGE_KEYS = {
  CONFIG: 'anatomy_ota_config_v1',
  WEB_ACTIVE: 'anatomy_ota_web_active_v1',
  WEB_BACKUP: 'anatomy_ota_web_backup_v1',
} as const;
