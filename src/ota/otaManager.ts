import { del, get, set } from 'idb-keyval';
import {
  APP_NATIVE_SHELL_VERSION,
  APP_WEB_VERSION,
  OTA_STORAGE_KEYS,
} from './otaConfig';
import {
  OtaManifest,
  assertHttpsUrl,
  compareSemver,
  sha256Hex,
  verifyManifestSignature,
} from './otaCrypto';
import { OtaNative, isCapacitorAndroidNative } from './otaNativeBridge';

export interface OtaCheckResult {
  hasUpdate: boolean;
  requiresNewApk: boolean;
  manifest: OtaManifest;
  currentVersion: string;
}

interface WebStoredBundle {
  version: string;
  releasedAt: string;
  changelogHe: string;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function resolveBundleFileUrl(
  manifestUrl: string,
  bundleBaseUrl: string,
  relativePath: string
): string {
  const cleanRel = relativePath.replace(/^\/+/, '');
  if (bundleBaseUrl.startsWith('https://') || bundleBaseUrl.startsWith('http://')) {
    assertHttpsUrl(bundleBaseUrl);
    return `${bundleBaseUrl.replace(/\/+$/, '')}/${cleanRel}`;
  }
  const base = new URL(bundleBaseUrl.replace(/\/+$/, '') + '/', manifestUrl);
  assertHttpsUrl(base.toString());
  return new URL(cleanRel, base).toString();
}

export async function getActiveAndBackupVersions(): Promise<{
  activeVersion: string;
  backupVersion: string;
}> {
  if (isCapacitorAndroidNative()) {
    try {
      const status = await OtaNative.getStatus();
      return {
        activeVersion: status.activeVersion || APP_WEB_VERSION,
        backupVersion: status.backupVersion || '',
      };
    } catch {
      return { activeVersion: APP_WEB_VERSION, backupVersion: '' };
    }
  }

  const active = await get<WebStoredBundle>(OTA_STORAGE_KEYS.WEB_ACTIVE);
  const backup = await get<WebStoredBundle>(OTA_STORAGE_KEYS.WEB_BACKUP);
  return {
    activeVersion: active?.version || APP_WEB_VERSION,
    backupVersion: backup?.version || '',
  };
}

export async function confirmOtaBootHealthy(): Promise<void> {
  if (isCapacitorAndroidNative()) {
    try {
      await OtaNative.confirmBootHealthy();
    } catch {
      // Ignore if plugin unavailable
    }
  }
}

export async function checkForOtaUpdate(
  manifestUrl: string
): Promise<OtaCheckResult> {
  assertHttpsUrl(manifestUrl);

  const response = await fetch(manifestUrl, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`שרת העדכונים החזיר שגיאה (${response.status}).`);
  }

  const manifest = (await response.json()) as OtaManifest;
  const isSignatureValid = await verifyManifestSignature(manifest);
  if (!isSignatureValid) {
    throw new Error(
      'אימות החתימה הדיגיטלית (Ed25519) נכשל! העדכון נדחה מטעמי אבטחה.'
    );
  }

  const { activeVersion } = await getActiveAndBackupVersions();
  const hasNewerWeb = compareSemver(manifest.version, activeVersion) > 0;
  const requiresNewApk =
    compareSemver(manifest.minNativeVersion, APP_NATIVE_SHELL_VERSION) > 0;

  return {
    hasUpdate: hasNewerWeb,
    requiresNewApk,
    manifest,
    currentVersion: activeVersion,
  };
}

export async function downloadVerifyAndApplyOta(
  manifestUrl: string,
  manifest: OtaManifest,
  onProgress: (percent: number, detailHe: string) => void
): Promise<void> {
  assertHttpsUrl(manifestUrl);

  const isSignatureValid = await verifyManifestSignature(manifest);
  if (!isSignatureValid) {
    throw new Error('חתימה דיגיטלית אינה תקינה — ההתקנה בוטלה.');
  }

  if (compareSemver(manifest.minNativeVersion, APP_NATIVE_SHELL_VERSION) > 0) {
    throw new Error(
      `גרסה ${manifest.version} דורשת תשתית Android חדשה (${manifest.minNativeVersion}). יש להתקין APK מעודכן.`
    );
  }

  const entries = Object.entries(manifest.files);
  if (entries.length === 0) {
    throw new Error('מניפסט העדכון ריק ואינו תקין.');
  }

  let downloadedBytes = 0;
  const totalBytes = Math.max(1, manifest.totalBytes);
  const verifiedBuffers: { relPath: string; buffer: ArrayBuffer }[] = [];

  for (const [relPath, fileMeta] of entries) {
    if (relPath.includes('..')) {
      throw new Error(`נתיב קובץ לא חוקי בחבילה: ${relPath}`);
    }

    const fileUrl = resolveBundleFileUrl(
      manifestUrl,
      manifest.bundleBaseUrl,
      relPath
    );
    const res = await fetch(fileUrl, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`כשל בהורדת קובץ עדכון: ${relPath} (${res.status})`);
    }

    const buf = await res.arrayBuffer();
    const actualSha256 = await sha256Hex(buf);
    if (actualSha256 !== fileMeta.sha256) {
      throw new Error(
        `בדיקת שלמות (SHA-256) נכשלה עבור ${relPath}. העדכון בוטל להגנת המכשיר.`
      );
    }

    verifiedBuffers.push({ relPath, buffer: buf });
    downloadedBytes += buf.byteLength;
    const pct = Math.min(85, Math.round((downloadedBytes / totalBytes) * 85));
    onProgress(pct, `מאמת קבצים (${verifiedBuffers.length}/${entries.length})...`);
  }

  onProgress(90, 'שומר גיבוי של הגרסה הקודמת...');

  if (isCapacitorAndroidNative()) {
    for (let i = 0; i < verifiedBuffers.length; i++) {
      const { relPath, buffer } = verifiedBuffers[i];
      await OtaNative.writeBundleFile({
        version: manifest.version,
        relativePath: relPath,
        base64Data: arrayBufferToBase64(buffer),
      });
    }
    onProgress(98, 'מחיל גרסה חדשה ומבצע טעינה...');
    await OtaNative.activateVersion({ version: manifest.version });
    return;
  }

  // Web / PWA fallback: backup previous metadata, cache verified files, never touch user data
  const prevActive = await get<WebStoredBundle>(OTA_STORAGE_KEYS.WEB_ACTIVE);
  await set(
    OTA_STORAGE_KEYS.WEB_BACKUP,
    prevActive ?? {
      version: APP_WEB_VERSION,
      releasedAt: new Date().toISOString(),
      changelogHe: 'גרסת בסיס מקורית',
    }
  );

  if ('caches' in window) {
    const cache = await caches.open(`ota-bundle-${manifest.version}`);
    for (const { relPath, buffer } of verifiedBuffers) {
      const url = new URL(`/${relPath}`, window.location.origin).toString();
      await cache.put(url, new Response(buffer));
    }
  }

  await set(OTA_STORAGE_KEYS.WEB_ACTIVE, {
    version: manifest.version,
    releasedAt: manifest.releasedAt,
    changelogHe: manifest.changelogHe,
  } satisfies WebStoredBundle);

  onProgress(100, 'העדכון הותקן בהצלחה!');
}

export async function rollbackOtaUpdate(): Promise<string> {
  if (isCapacitorAndroidNative()) {
    const res = await OtaNative.rollback();
    return res.restoredVersion || APP_WEB_VERSION;
  }

  const backup = await get<WebStoredBundle>(OTA_STORAGE_KEYS.WEB_BACKUP);
  if (backup) {
    await set(OTA_STORAGE_KEYS.WEB_ACTIVE, backup);
    await del(OTA_STORAGE_KEYS.WEB_BACKUP);
    return backup.version;
  }

  await del(OTA_STORAGE_KEYS.WEB_ACTIVE);
  return APP_WEB_VERSION;
}
