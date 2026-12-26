import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const STANDALONE_SRC = path.join(ROOT, '.next', 'standalone');
const STANDALONE_NODE_MODULES = path.join(STANDALONE_SRC, 'node_modules');
const STATIC_SRC = path.join(ROOT, '.next', 'static');
const PUBLIC_SRC = path.join(ROOT, 'public');
const DEST = path.join(ROOT, 'desktop-dist');

function assertExists(target, label) {
  if (!fs.existsSync(target)) {
    throw new Error(`${label} not found at ${target}. Run "npm run build" first.`);
  }
}

function copyDir(src, dst) {
  fs.cpSync(src, dst, { recursive: true, force: true });
}

function dirSizeBytes(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += dirSizeBytes(full);
    else total += fs.statSync(full).size;
  }
  return total;
}

assertExists(STANDALONE_SRC, 'Next.js standalone output (.next/standalone)');
assertExists(path.join(STANDALONE_SRC, 'server.js'), 'Standalone server.js');
assertExists(
  path.join(STANDALONE_NODE_MODULES, 'next', 'package.json'),
  'Next.js runtime in standalone node_modules'
);
assertExists(STATIC_SRC, 'Next.js static assets (.next/static)');
assertExists(PUBLIC_SRC, 'Public assets folder (including anatomy GLBs)');

fs.rmSync(DEST, { recursive: true, force: true });
fs.mkdirSync(DEST, { recursive: true });

console.log('1/3 Copying Next.js standalone server...');
copyDir(STANDALONE_SRC, DEST);
console.log('Copying traced runtime dependencies into desktop-dist/node_modules...');
copyDir(STANDALONE_NODE_MODULES, path.join(DEST, 'node_modules'));
assertExists(
  path.join(DEST, 'node_modules', 'next', 'package.json'),
  'Next.js runtime in desktop-dist/node_modules'
);

console.log('2/3 Copying .next/static assets...');
copyDir(STATIC_SRC, path.join(DEST, '.next', 'static'));

console.log('3/3 Copying public/ assets (including 19 anatomy GLB models)...');
copyDir(PUBLIC_SRC, path.join(DEST, 'public'));

// Verify critical bundled assets exist in desktop-dist
const anatomyManifestPath = path.join(DEST, 'public', 'anatomy', 'manifest.json');
assertExists(anatomyManifestPath, 'Anatomy manifest in desktop-dist');
const manifest = JSON.parse(fs.readFileSync(anatomyManifestPath, 'utf8'));
const assetList = Array.isArray(manifest.assets) ? manifest.assets : [];
if (!assetList.length) {
  throw new Error('Anatomy manifest contains no assets.');
}
for (const asset of assetList) {
  const glbPath = path.join(DEST, 'public', asset.modelPath.replace(/^\//, ''));
  assertExists(glbPath, `Bundled anatomy GLB (${asset.id})`);
}

// Security sanity check: ensure no .env files or local secrets slip into desktop bundle
for (const envName of ['.env', '.env.local', '.env.production.local']) {
  const maybeEnv = path.join(DEST, envName);
  if (fs.existsSync(maybeEnv)) {
    fs.rmSync(maybeEnv, { force: true });
    console.log(`Removed ${envName} from desktop bundle.`);
  }
}

const sizeMb = (dirSizeBytes(DEST) / (1024 * 1024)).toFixed(2);
console.log(`Desktop bundle prepared at ${DEST} (${sizeMb} MB, ${assetList.length} anatomy GLBs verified).`);
