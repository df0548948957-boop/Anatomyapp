import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const otaDistDir = path.resolve(rootDir, 'ota-dist');
const serverUrl = (process.env.OTA_SERVER_URL || '').replace(/\/+$/, '');
const uploadToken = process.env.OTA_UPLOAD_TOKEN || '';

if (!serverUrl) {
  console.error('ERROR: Set OTA_SERVER_URL (e.g. https://ota.yourdomain.com)');
  process.exit(1);
}
if (!serverUrl.startsWith('https://') && !serverUrl.startsWith('http://localhost')) {
  console.error('ERROR: OTA_SERVER_URL must use HTTPS.');
  process.exit(1);
}

const manifestPath = path.join(otaDistDir, 'ota-manifest.json');
if (!fs.existsSync(manifestPath)) {
  console.error('ERROR: ota-manifest.json not found. Run "npm run ota:package" first.');
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const bundleDir = path.join(otaDistDir, 'bundles', manifest.version);

const filesPayload = {};
for (const relPath of Object.keys(manifest.files)) {
  const buf = fs.readFileSync(path.join(bundleDir, relPath));
  filesPayload[relPath] = buf.toString('base64');
}

const res = await fetch(`${serverUrl}/api/ota/upload`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${uploadToken}`,
  },
  body: JSON.stringify({
    manifest,
    filesBase64: filesPayload,
  }),
});

if (!res.ok) {
  const errText = await res.text();
  console.error(`Upload failed (${res.status}): ${errText}`);
  process.exit(1);
}

const result = await res.json();
console.log('OTA release uploaded to server:', result);
