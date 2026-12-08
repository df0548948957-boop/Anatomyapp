import { del, get, keys, set } from 'idb-keyval';

const GLB_PREFIX = 'imported_glb::';
const REMOTE_CACHE_PREFIX = 'remote_glb_cache::';

export async function saveImportedGlb(
  modelPath: string,
  file: File
): Promise<ArrayBuffer> {
  const buffer = await file.arrayBuffer();
  await set(`${GLB_PREFIX}${modelPath}`, buffer);
  return buffer;
}

export async function getImportedGlb(
  modelPath: string
): Promise<ArrayBuffer | undefined> {
  try {
    return await get<ArrayBuffer>(`${GLB_PREFIX}${modelPath}`);
  } catch {
    return undefined;
  }
}

export async function removeImportedGlb(modelPath: string): Promise<void> {
  try {
    await del(`${GLB_PREFIX}${modelPath}`);
  } catch {
    // Ignore
  }
}

export async function listImportedGlbPaths(): Promise<string[]> {
  try {
    const allKeys = await keys();
    return allKeys
      .filter((k): k is string => typeof k === 'string' && k.startsWith(GLB_PREFIX))
      .map((k) => k.slice(GLB_PREFIX.length));
  } catch {
    return [];
  }
}

export async function getCachedRemoteGlb(
  url: string
): Promise<ArrayBuffer | undefined> {
  try {
    return await get<ArrayBuffer>(`${REMOTE_CACHE_PREFIX}${url}`);
  } catch {
    return undefined;
  }
}

export async function saveCachedRemoteGlb(
  url: string,
  buffer: ArrayBuffer
): Promise<void> {
  try {
    await set(`${REMOTE_CACHE_PREFIX}${url}`, buffer);
  } catch {
    // Ignore IndexedDB quota errors
  }
}

export async function clearRemoteGlbCache(): Promise<void> {
  try {
    const allKeys = await keys();
    for (const k of allKeys) {
      if (typeof k === 'string' && k.startsWith(REMOTE_CACHE_PREFIX)) {
        await del(k);
      }
    }
  } catch {
    // Ignore
  }
}

export async function fetchGlbWithProgress(
  url: string,
  onProgress: (percent: number) => void
): Promise<ArrayBuffer> {
  const cached = await getCachedRemoteGlb(url);
  if (cached) {
    onProgress(100);
    return cached;
  }

  const response = await fetch(url, { mode: 'cors' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const contentLength = Number(response.headers.get('content-length') || 0);
  if (!response.body || !contentLength) {
    onProgress(50);
    const buf = await response.arrayBuffer();
    await saveCachedRemoteGlb(url, buf);
    onProgress(100);
    return buf;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.length;
      const pct = Math.min(99, Math.round((received / contentLength) * 100));
      onProgress(pct);
    }
  }

  const combined = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.length;
  }

  const buffer = combined.buffer;
  await saveCachedRemoteGlb(url, buffer);
  onProgress(100);
  return buffer;
}
