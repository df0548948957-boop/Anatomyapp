import { OTA_ED25519_PUBLIC_KEY_SPKI_BASE64 } from './otaPublicKey';

export interface OtaFileEntry {
  sha256: string;
  size: number;
}

export interface OtaManifest {
  version: string;
  nativeShellVersion: string;
  minNativeVersion: string;
  releasedAt: string;
  changelogHe: string;
  bundleBaseUrl: string;
  totalBytes: number;
  files: Record<string, OtaFileEntry>;
  signature: string;
}

export function assertHttpsUrl(rawUrl: string): void {
  const trimmed = rawUrl.trim();
  const isLocalDev =
    trimmed.startsWith('http://localhost') ||
    trimmed.startsWith('http://127.0.0.1');
  if (!trimmed.startsWith('https://') && !isLocalDev) {
    throw new Error('תקשורת עדכונים חייבת להיות מוצפנת ב-HTTPS בלבד.');
  }
}

export function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number(n) || 0);
  const pb = b.split('.').map((n) => Number(n) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function buildCanonicalPayload(
  manifest: Omit<OtaManifest, 'signature'>
): string {
  const orderedFiles = Object.keys(manifest.files)
    .sort()
    .reduce<Record<string, OtaFileEntry>>((acc, k) => {
      acc[k] = manifest.files[k];
      return acc;
    }, {});

  return JSON.stringify({
    version: manifest.version,
    nativeShellVersion: manifest.nativeShellVersion,
    minNativeVersion: manifest.minNativeVersion,
    releasedAt: manifest.releasedAt,
    changelogHe: manifest.changelogHe,
    bundleBaseUrl: manifest.bundleBaseUrl,
    totalBytes: manifest.totalBytes,
    files: orderedFiles,
  });
}

function base64ToUint8Array(base64: string): Uint8Array {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(hashBuffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyManifestSignature(
  manifest: OtaManifest
): Promise<boolean> {
  if (!manifest.signature || !manifest.files || !manifest.version) {
    return false;
  }
  if (!crypto?.subtle) {
    throw new Error('Web Crypto API אינו זמין לאימות חתימה דיגיטלית.');
  }

  const spkiBytes = base64ToUint8Array(OTA_ED25519_PUBLIC_KEY_SPKI_BASE64);
  const publicKey = await crypto.subtle.importKey(
    'spki',
    spkiBytes.buffer as ArrayBuffer,
    { name: 'Ed25519' },
    false,
    ['verify']
  );

  const canonical = buildCanonicalPayload({
    version: manifest.version,
    nativeShellVersion: manifest.nativeShellVersion,
    minNativeVersion: manifest.minNativeVersion,
    releasedAt: manifest.releasedAt,
    changelogHe: manifest.changelogHe,
    bundleBaseUrl: manifest.bundleBaseUrl,
    totalBytes: manifest.totalBytes,
    files: manifest.files,
  });

  const payloadBytes = new TextEncoder().encode(canonical);
  const sigBytes = base64ToUint8Array(manifest.signature);

  return crypto.subtle.verify(
    { name: 'Ed25519' },
    publicKey,
    sigBytes.buffer as ArrayBuffer,
    payloadBytes.buffer as ArrayBuffer
  );
}
