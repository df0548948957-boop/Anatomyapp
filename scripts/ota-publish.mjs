import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        args[key] = next;
        i++;
      } else {
        args[key] = 'true';
      }
    }
  }
  return args;
}

function walkFiles(dir, baseDir = dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      results.push({ fullPath, rel });
    }
  }
  return results;
}

function sha256Hex(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function buildCanonicalPayload(manifestWithoutSig) {
  const orderedFiles = Object.keys(manifestWithoutSig.files)
    .sort()
    .reduce((acc, k) => {
      acc[k] = manifestWithoutSig.files[k];
      return acc;
    }, {});

  return JSON.stringify({
    version: manifestWithoutSig.version,
    nativeShellVersion: manifestWithoutSig.nativeShellVersion,
    minNativeVersion: manifestWithoutSig.minNativeVersion,
    releasedAt: manifestWithoutSig.releasedAt,
    changelogHe: manifestWithoutSig.changelogHe,
    bundleBaseUrl: manifestWithoutSig.bundleBaseUrl,
    totalBytes: manifestWithoutSig.totalBytes,
    files: orderedFiles,
  });
}

const args = parseArgs(process.argv.slice(2));
const rootDir = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));

const distDir = path.resolve(rootDir, args.dist || 'dist');
const outDir = path.resolve(rootDir, args.out || 'ota-dist');
const version = args.version || pkg.version;
const minNativeVersion = args.minNative || '1.0.0';
const nativeShellVersion = args.nativeShell || '1.0.0';
const changelogHe =
  args.changelog ||
  `עדכון גרסה ${version}: שיפורי יציבות, תוכן וביצועים.`;
const bundleBaseUrl = (args.baseUrl || `./bundles/${version}`).replace(/\/+$/, '');

const privateKeyPem =
  process.env.OTA_PRIVATE_KEY_PEM ||
  (fs.existsSync(path.join(rootDir, 'ota-keys', 'ota-private.pem'))
    ? fs.readFileSync(path.join(rootDir, 'ota-keys', 'ota-private.pem'), 'utf8')
    : null);

if (!privateKeyPem) {
  console.error('ERROR: Missing OTA private key. Run "npm run ota:keygen" or set OTA_PRIVATE_KEY_PEM.');
  process.exit(1);
}

if (!fs.existsSync(distDir)) {
  console.error(`ERROR: Build directory not found at ${distDir}. Run "npm run build" first.`);
  process.exit(1);
}

const bundleTargetDir = path.join(outDir, 'bundles', version);
fs.rmSync(bundleTargetDir, { recursive: true, force: true });
fs.mkdirSync(bundleTargetDir, { recursive: true });

const allFiles = walkFiles(distDir);
const filesMeta = {};
let totalBytes = 0;

for (const { fullPath, rel } of allFiles) {
  const buf = fs.readFileSync(fullPath);
  const dest = path.join(bundleTargetDir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);

  filesMeta[rel] = {
    sha256: sha256Hex(buf),
    size: buf.length,
  };
  totalBytes += buf.length;
}

const manifestBase = {
  version,
  nativeShellVersion,
  minNativeVersion,
  releasedAt: new Date().toISOString(),
  changelogHe,
  bundleBaseUrl,
  totalBytes,
  files: filesMeta,
};

const canonical = buildCanonicalPayload(manifestBase);
const signature = crypto
  .sign(null, Buffer.from(canonical, 'utf8'), privateKeyPem)
  .toString('base64');

const finalManifest = {
  ...manifestBase,
  signature,
};

const manifestPath = path.join(outDir, 'ota-manifest.json');
fs.writeFileSync(manifestPath, JSON.stringify(finalManifest, null, 2), 'utf8');

console.log(`OTA bundle ${version} built and signed successfully!`);
console.log(`- Files packaged: ${Object.keys(filesMeta).length} (${totalBytes} bytes)`);
console.log(`- Manifest:       ${manifestPath}`);
console.log(`- Signature:      ${signature.slice(0, 28)}...`);
