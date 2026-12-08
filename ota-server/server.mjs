import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const PORT = Number(process.env.PORT || 8787);
const STORAGE_DIR = path.resolve(process.env.OTA_STORAGE_DIR || './ota-storage');
const UPLOAD_TOKEN = process.env.OTA_UPLOAD_TOKEN || '';
const PUBLIC_KEY_PEM = process.env.OTA_PUBLIC_KEY_PEM || '';

fs.mkdirSync(path.join(STORAGE_DIR, 'bundles'), { recursive: true });

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
};

function buildCanonicalPayload(manifest) {
  const orderedFiles = Object.keys(manifest.files)
    .sort()
    .reduce((acc, k) => {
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

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    });
    res.end();
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(reqUrl.pathname);

  if (req.method === 'GET' && pathname === '/health') {
    sendJson(res, 200, { ok: true, service: 'anatomy-lab-ota-server' });
    return;
  }

  if (req.method === 'GET' && pathname === '/ota-manifest.json') {
    const manifestPath = path.join(STORAGE_DIR, 'ota-manifest.json');
    if (!fs.existsSync(manifestPath)) {
      sendJson(res, 404, { error: 'No OTA release published yet.' });
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
    });
    fs.createReadStream(manifestPath).pipe(res);
    return;
  }

  if (req.method === 'GET' && pathname.startsWith('/bundles/')) {
    const rel = pathname.slice(1);
    if (rel.includes('..')) {
      sendJson(res, 400, { error: 'Invalid path' });
      return;
    }
    const target = path.join(STORAGE_DIR, rel);
    if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      sendJson(res, 404, { error: 'File not found' });
      return;
    }
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Access-Control-Allow-Origin': '*',
    });
    fs.createReadStream(target).pipe(res);
    return;
  }

  if (req.method === 'POST' && pathname === '/api/ota/upload') {
    if (!UPLOAD_TOKEN || req.headers.authorization !== `Bearer ${UPLOAD_TOKEN}`) {
      sendJson(res, 401, { error: 'Unauthorized upload token' });
      return;
    }

    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 100 * 1024 * 1024) {
        sendJson(res, 413, { error: 'Payload too large' });
        return;
      }
    }

    try {
      const { manifest, filesBase64 } = JSON.parse(body);
      if (!manifest?.version || !manifest?.files || !manifest?.signature) {
        sendJson(res, 400, { error: 'Invalid manifest payload' });
        return;
      }

      if (PUBLIC_KEY_PEM) {
        const canonical = buildCanonicalPayload(manifest);
        const validSig = crypto.verify(
          null,
          Buffer.from(canonical, 'utf8'),
          PUBLIC_KEY_PEM,
          Buffer.from(manifest.signature, 'base64')
        );
        if (!validSig) {
          sendJson(res, 403, { error: 'Ed25519 signature verification failed' });
          return;
        }
      }

      const versionDir = path.join(STORAGE_DIR, 'bundles', manifest.version);
      fs.rmSync(versionDir, { recursive: true, force: true });
      fs.mkdirSync(versionDir, { recursive: true });

      for (const [relPath, fileMeta] of Object.entries(manifest.files)) {
        if (relPath.includes('..')) {
          sendJson(res, 400, { error: `Invalid file path: ${relPath}` });
          return;
        }
        const b64 = filesBase64[relPath];
        if (!b64) {
          sendJson(res, 400, { error: `Missing file data: ${relPath}` });
          return;
        }
        const buf = Buffer.from(b64, 'base64');
        const actualSha = crypto.createHash('sha256').update(buf).digest('hex');
        if (actualSha !== fileMeta.sha256) {
          sendJson(res, 400, { error: `SHA-256 mismatch for ${relPath}` });
          return;
        }
        const dest = path.join(versionDir, relPath);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, buf);
      }

      fs.writeFileSync(
        path.join(STORAGE_DIR, 'ota-manifest.json'),
        JSON.stringify(manifest, null, 2),
        'utf8'
      );

      sendJson(res, 200, {
        ok: true,
        version: manifest.version,
        filesStored: Object.keys(manifest.files).length,
      });
    } catch (err) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : 'Server error' });
    }
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`OTA Update Server listening on port ${PORT} (storage: ${STORAGE_DIR})`);
});
