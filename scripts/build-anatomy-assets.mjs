#!/usr/bin/env node
/**
 * Downloads verified CC BY 4.0 anatomical GLB source models into /tmp,
 * extracts isolated cardiovascular/digestive/skeletal sub-models cleanly,
 * verifies GLB v2 binary integrity, geometry, normals, bounds, and zero
 * external references, and writes self-contained GLBs into public/anatomy/.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const CACHE_DIR = path.join(os.tmpdir(), 'vasculab-anatomy-src');
const OUT_DIR = path.join(ROOT, 'public', 'anatomy');

const GLB_MAGIC = 0x46546c67;
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;

const COMPONENT_SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const TYPE_COMPONENTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };

const SOURCES = {
  hraHeart: 'https://cdn.humanatlas.io/digital-objects/ref-organ/heart-male/v1.3/assets/3d-vh-m-heart.glb',
  hraSpinalCord: 'https://cdn.humanatlas.io/digital-objects/ref-organ/spinal-cord-male/v1.1/assets/3d-vh-m-spinal-cord.glb',
  hraTrachea: 'https://cdn.humanatlas.io/digital-objects/ref-organ/trachea-male/v1.1/assets/3d-vh-m-trachea.glb',
  hraKidneyR: 'https://cdn.humanatlas.io/digital-objects/ref-organ/kidney-male-right/v1.3/assets/3d-vh-m-kidney-r.glb',
  hraKidneyL: 'https://cdn.humanatlas.io/digital-objects/ref-organ/kidney-male-left/v1.3/assets/3d-vh-m-kidney-l.glb',
  hraBladder: 'https://cdn.humanatlas.io/digital-objects/ref-organ/urinary-bladder-male/v1.2/assets/3d-vh-m-urinary-bladder.glb',
  hraLiver: 'https://cdn.humanatlas.io/digital-objects/ref-organ/liver-male/v1.2/assets/3d-vh-m-liver.glb',
  hraPancreas: 'https://cdn.humanatlas.io/digital-objects/ref-organ/pancreas-male/v1.3/assets/3d-vh-m-pancreas.glb',
  ctHeart: 'https://huggingface.co/datasets/codepawl/ct-anatomy-glb/resolve/main/engine/s1045_heart.glb',
  ctAortaVeins: 'https://huggingface.co/datasets/codepawl/ct-anatomy-glb/resolve/main/engine/s1045_aorta_and_veins.glb',
  ctBrain: 'https://huggingface.co/datasets/codepawl/ct-anatomy-glb/resolve/main/engine/s1045_brain.glb',
  ctLungs: 'https://huggingface.co/datasets/codepawl/ct-anatomy-glb/resolve/main/engine/s1045_lungs.glb',
  ctDigestive: 'https://huggingface.co/datasets/codepawl/ct-anatomy-glb/resolve/main/engine/s1045_digestive_tract.glb',
  ctSpine: 'https://huggingface.co/datasets/codepawl/ct-anatomy-glb/resolve/main/engine/s1045_spine.glb',
  ctFullBody: 'https://huggingface.co/datasets/codepawl/ct-anatomy-glb/resolve/main/engine/s1045.glb',
};

const ARTERIAL_NODES = [
  'aorta',
  'brachiocephalic_trunk',
  'common_carotid_artery_left',
  'common_carotid_artery_right',
  'subclavian_artery_left',
  'subclavian_artery_right',
  'iliac_artery_left',
  'iliac_artery_right',
];

const VENOUS_NODES = [
  'superior_vena_cava',
  'inferior_vena_cava',
  'brachiocephalic_vein_left',
  'brachiocephalic_vein_right',
  'iliac_vena_left',
  'iliac_vena_right',
];

async function downloadFile(key, url) {
  const dest = path.join(CACHE_DIR, `${key}.glb`);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) {
    return dest;
  }
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`Failed to download ${key} (${res.status}): ${url}`);
  const arr = await res.arrayBuffer();
  fs.writeFileSync(dest, Buffer.from(arr));
  return dest;
}

function parseGlb(buffer) {
  if (buffer.length < 20) throw new Error('GLB too short');
  const magic = buffer.readUInt32LE(0);
  const version = buffer.readUInt32LE(4);
  const totalLength = buffer.readUInt32LE(8);
  if (magic !== GLB_MAGIC) throw new Error('Invalid GLB magic');
  if (version !== 2) throw new Error(`Unsupported GLB version: ${version}`);
  if (totalLength > buffer.length) throw new Error('Truncated GLB');

  let offset = 12;
  let gltf = null;
  let bin = Buffer.alloc(0);
  while (offset + 8 <= totalLength) {
    const chunkLen = buffer.readUInt32LE(offset);
    const chunkType = buffer.readUInt32LE(offset + 4);
    const chunkData = buffer.subarray(offset + 8, offset + 8 + chunkLen);
    if (chunkType === CHUNK_JSON) {
      gltf = JSON.parse(chunkData.toString('utf8'));
    } else if (chunkType === CHUNK_BIN) {
      bin = chunkData;
    }
    offset += 8 + chunkLen;
  }
  if (!gltf) throw new Error('GLB missing JSON chunk');
  return { gltf, bin };
}

function pad4(buf, fillByte = 0x00) {
  const pad = (4 - (buf.length % 4)) % 4;
  if (pad === 0) return buf;
  return Buffer.concat([buf, Buffer.alloc(pad, fillByte)]);
}

function encodeGlb(gltf, bin) {
  const jsonBuf = pad4(Buffer.from(JSON.stringify(gltf), 'utf8'), 0x20);
  const binBuf = pad4(bin, 0x00);
  const hasBin = binBuf.length > 0;
  const totalLength = 12 + 8 + jsonBuf.length + (hasBin ? 8 + binBuf.length : 0);
  const out = Buffer.alloc(totalLength);
  out.writeUInt32LE(GLB_MAGIC, 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(totalLength, 8);

  let offset = 12;
  out.writeUInt32LE(jsonBuf.length, offset);
  out.writeUInt32LE(CHUNK_JSON, offset + 4);
  jsonBuf.copy(out, offset + 8);
  offset += 8 + jsonBuf.length;

  if (hasBin) {
    out.writeUInt32LE(binBuf.length, offset);
    out.writeUInt32LE(CHUNK_BIN, offset + 4);
    binBuf.copy(out, offset + 8);
  }
  return out;
}

/**
 * Extracts a clean, self-contained GLB v2 containing only the specified mesh node names
 * and their referenced meshes, materials, accessors, bufferViews, and sliced binary bytes.
 */
function extractNodesGlb(sourceBuf, targetNames, rootName) {
  const { gltf, bin } = parseGlb(sourceBuf);
  const srcNodes = gltf.nodes || [];
  const srcMeshes = gltf.meshes || [];
  const srcMats = gltf.materials || [];
  const srcAccessors = gltf.accessors || [];
  const srcBufferViews = gltf.bufferViews || [];

  const wantedSet = new Set(targetNames);
  const matchedNodes = srcNodes.filter((n) => wantedSet.has(n.name) && typeof n.mesh === 'number');
  if (matchedNodes.length === 0) {
    throw new Error(`No matching mesh nodes found for: ${targetNames.join(', ')}`);
  }

  const newMeshes = [];
  const meshMap = new Map();
  const newMaterials = [];
  const matMap = new Map();
  const newAccessors = [];
  const accMap = new Map();
  const newBufferViews = [];
  const bvMap = new Map();
  const binChunks = [];
  let binOffset = 0;

  function writeSliceToBin(slice, target, byteStride) {
    const alignedPad = (4 - (binOffset % 4)) % 4;
    if (alignedPad > 0) {
      binChunks.push(Buffer.alloc(alignedPad, 0));
      binOffset += alignedPad;
    }
    const newBv = {
      buffer: 0,
      byteOffset: binOffset,
      byteLength: slice.byteLength,
    };
    if (typeof byteStride === 'number') newBv.byteStride = byteStride;
    if (typeof target === 'number') newBv.target = target;
    binChunks.push(Buffer.from(slice));
    binOffset += slice.byteLength;
    return newBufferViews.push(newBv) - 1;
  }

  function copyBufferView(bvIdx) {
    if (bvMap.has(bvIdx)) return bvMap.get(bvIdx);
    const bv = srcBufferViews[bvIdx];
    const start = bv.byteOffset || 0;
    const rawSlice = bin.subarray(start, start + bv.byteLength);
    const idx = writeSliceToBin(rawSlice, bv.target, bv.byteStride);
    bvMap.set(bvIdx, idx);
    return idx;
  }

  function copyAccessor(accIdx) {
    if (accMap.has(accIdx)) return accMap.get(accIdx);
    const acc = srcAccessors[accIdx];
    const next = structuredClone(acc);
    if (typeof acc.bufferView === 'number' && !acc.sparse) {
      const bv = srcBufferViews[acc.bufferView];
      const compSize = COMPONENT_SIZE[acc.componentType] || 0;
      const numComps = TYPE_COMPONENTS[acc.type] || 0;
      const elemBytes = compSize * numComps;
      const stride = bv.byteStride || elemBytes;
      const start = (bv.byteOffset || 0) + (acc.byteOffset || 0);
      if (elemBytes > 0 && stride === elemBytes) {
        // Tightly slice only this accessor's exact bytes out of shared bufferViews.
        const sliceLen = acc.count * elemBytes;
        const rawSlice = bin.subarray(start, start + sliceLen);
        next.bufferView = writeSliceToBin(rawSlice, bv.target, undefined);
        delete next.byteOffset;
      } else {
        next.bufferView = copyBufferView(acc.bufferView);
      }
    } else if (typeof acc.bufferView === 'number') {
      next.bufferView = copyBufferView(acc.bufferView);
    }
    if (acc.sparse) {
      if (acc.sparse.indices && typeof acc.sparse.indices.bufferView === 'number') {
        next.sparse.indices.bufferView = copyBufferView(acc.sparse.indices.bufferView);
      }
      if (acc.sparse.values && typeof acc.sparse.values.bufferView === 'number') {
        next.sparse.values.bufferView = copyBufferView(acc.sparse.values.bufferView);
      }
    }
    const idx = newAccessors.push(next) - 1;
    accMap.set(accIdx, idx);
    return idx;
  }

  function copyMaterial(matIdx) {
    if (matMap.has(matIdx)) return matMap.get(matIdx);
    const mat = structuredClone(srcMats[matIdx]);
    // Source engine CT GLBs have solid PBR materials with no external textures.
    const idx = newMaterials.push(mat) - 1;
    matMap.set(matIdx, idx);
    return idx;
  }

  function copyMesh(meshIdx) {
    if (meshMap.has(meshIdx)) return meshMap.get(meshIdx);
    const mesh = structuredClone(srcMeshes[meshIdx]);
    mesh.primitives = (mesh.primitives || []).map((prim) => {
      const next = structuredClone(prim);
      if (next.attributes) {
        const nextAttrs = {};
        for (const [k, v] of Object.entries(next.attributes)) {
          nextAttrs[k] = copyAccessor(v);
        }
        next.attributes = nextAttrs;
      }
      if (typeof next.indices === 'number') next.indices = copyAccessor(next.indices);
      if (typeof next.material === 'number') next.material = copyMaterial(next.material);
      if (Array.isArray(next.targets)) {
        next.targets = next.targets.map((t) => {
          const nt = {};
          for (const [k, v] of Object.entries(t)) nt[k] = copyAccessor(v);
          return nt;
        });
      }
      return next;
    });
    const idx = newMeshes.push(mesh) - 1;
    meshMap.set(meshIdx, idx);
    return idx;
  }

  const newNodes = matchedNodes.map((n) => {
    const next = {
      name: n.name,
      mesh: copyMesh(n.mesh),
    };
    if (n.translation) next.translation = n.translation;
    if (n.rotation) next.rotation = n.rotation;
    if (n.scale) next.scale = n.scale;
    if (n.matrix) next.matrix = n.matrix;
    if (n.extras) next.extras = n.extras;
    return next;
  });

  let sceneNodes = newNodes.map((_, i) => i);
  if (rootName && newNodes.length > 1) {
    const rootIdx = newNodes.push({ name: rootName, children: sceneNodes }) - 1;
    sceneNodes = [rootIdx];
  }

  const newBin = binChunks.length ? Buffer.concat(binChunks) : Buffer.alloc(0);
  const newGltf = {
    asset: {
      version: '2.0',
      generator: 'VASCULAB build-anatomy-assets.mjs (extracted from CC BY 4.0 TotalSegmentator/CodePawl GLB)',
      copyright: gltf.asset?.copyright || 'CC BY 4.0 — TotalSegmentator dataset, Wasserthal et al., University Hospital Basel; packaged by CodePawl',
    },
    scene: 0,
    scenes: [{ name: rootName || 'Anatomy', nodes: sceneNodes }],
    nodes: newNodes,
    meshes: newMeshes,
    ...(newMaterials.length ? { materials: newMaterials } : {}),
    accessors: newAccessors,
    bufferViews: newBufferViews,
    buffers: [{ byteLength: newBin.length }],
  };

  return encodeGlb(newGltf, newBin);
}

/**
 * Inspects a GLB v2 buffer for integrity, bounds, normals, external URIs, and counts.
 */
function inspectGlb(buffer) {
  const { gltf, bin } = parseGlb(buffer);
  const meshes = gltf.meshes || [];
  const accessors = gltf.accessors || [];
  const bufferViews = gltf.bufferViews || [];
  const nodes = gltf.nodes || [];

  const externalUris = [];
  for (const b of gltf.buffers || []) {
    if (b.uri && !String(b.uri).startsWith('data:')) externalUris.push(b.uri);
  }
  for (const img of gltf.images || []) {
    if (img.uri && !String(img.uri).startsWith('data:')) externalUris.push(img.uri);
  }

  let vertexCount = 0;
  let triangleCount = 0;
  let hasNormals = true;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const componentNames = new Set();

  for (const n of nodes) {
    if (typeof n.mesh === 'number') {
      const m = meshes[n.mesh];
      componentNames.add(n.name || m?.name || `mesh_${n.mesh}`);
    }
  }

  for (const mesh of meshes) {
    for (const prim of mesh.primitives || []) {
      const posIdx = prim.attributes?.POSITION;
      if (typeof posIdx !== 'number') continue;
      const posAcc = accessors[posIdx];
      vertexCount += posAcc.count || 0;
      if (typeof prim.attributes?.NORMAL !== 'number') hasNormals = false;

      if (Array.isArray(posAcc.min) && Array.isArray(posAcc.max) && posAcc.min.length === 3 && posAcc.max.length === 3) {
        for (let i = 0; i < 3; i++) {
          min[i] = Math.min(min[i], posAcc.min[i]);
          max[i] = Math.max(max[i], posAcc.max[i]);
        }
      } else if (typeof posAcc.bufferView === 'number') {
        const bv = bufferViews[posAcc.bufferView];
        const stride = bv.byteStride || 12;
        const base = (bv.byteOffset || 0) + (posAcc.byteOffset || 0);
        for (let v = 0; v < posAcc.count; v++) {
          const off = base + v * stride;
          if (off + 12 > bin.length) break;
          for (let i = 0; i < 3; i++) {
            const val = bin.readFloatLE(off + i * 4);
            if (Number.isFinite(val)) {
              min[i] = Math.min(min[i], val);
              max[i] = Math.max(max[i], val);
            }
          }
        }
      }

      if (typeof prim.indices === 'number') {
        triangleCount += Math.floor((accessors[prim.indices].count || 0) / 3);
      } else {
        triangleCount += Math.floor((posAcc.count || 0) / 3);
      }
    }
  }

  const bounds = Number.isFinite(min[0])
    ? [
        Number((max[0] - min[0]).toFixed(4)),
        Number((max[1] - min[1]).toFixed(4)),
        Number((max[2] - min[2]).toFixed(4)),
      ]
    : [0, 0, 0];

  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  return {
    byteLength: buffer.length,
    meshCount: meshes.length,
    vertexCount,
    triangleCount,
    bounds,
    hasNormals,
    hasTextures: Boolean((gltf.textures || []).length),
    extensionsUsed: gltf.extensionsUsed || [],
    externalUris,
    components: [...componentNames].sort(),
    sha256,
  };
}

const PLAN = [
  // Cardiovascular
  { id: 'heart-hra', rel: 'cardiovascular/heart-hra.glb', src: 'hraHeart', mode: 'copy' },
  { id: 'heart-ct', rel: 'cardiovascular/heart-ct.glb', src: 'ctHeart', mode: 'copy' },
  { id: 'aorta-and-great-vessels', rel: 'cardiovascular/aorta-and-great-vessels.glb', src: 'ctAortaVeins', mode: 'copy' },
  { id: 'aorta', rel: 'cardiovascular/aorta.glb', src: 'ctAortaVeins', mode: 'extract', nodes: ['aorta'], rootName: 'aorta' },
  { id: 'major-arterial-branches', rel: 'cardiovascular/major-arterial-branches.glb', src: 'ctAortaVeins', mode: 'extract', nodes: ARTERIAL_NODES, rootName: 'major_arterial_branches' },
  { id: 'major-venous-structures', rel: 'cardiovascular/major-venous-structures.glb', src: 'ctAortaVeins', mode: 'extract', nodes: VENOUS_NODES, rootName: 'major_venous_structures' },
  // Nervous
  { id: 'brain', rel: 'nervous/brain.glb', src: 'ctBrain', mode: 'copy' },
  { id: 'spinal-cord', rel: 'nervous/spinal-cord.glb', src: 'hraSpinalCord', mode: 'copy' },
  // Respiratory
  { id: 'lungs', rel: 'respiratory/lungs.glb', src: 'ctLungs', mode: 'copy' },
  { id: 'trachea', rel: 'respiratory/trachea.glb', src: 'hraTrachea', mode: 'copy' },
  // Urinary
  { id: 'right-kidney', rel: 'urinary/right-kidney.glb', src: 'hraKidneyR', mode: 'copy' },
  { id: 'left-kidney', rel: 'urinary/left-kidney.glb', src: 'hraKidneyL', mode: 'copy' },
  { id: 'urinary-bladder', rel: 'urinary/urinary-bladder.glb', src: 'hraBladder', mode: 'copy' },
  // Digestive
  { id: 'liver', rel: 'digestive/liver.glb', src: 'hraLiver', mode: 'copy' },
  { id: 'stomach', rel: 'digestive/stomach.glb', src: 'ctDigestive', mode: 'extract', nodes: ['stomach'], rootName: 'stomach' },
  { id: 'pancreas', rel: 'digestive/pancreas.glb', src: 'hraPancreas', mode: 'copy' },
  { id: 'digestive-tract', rel: 'digestive/digestive-tract.glb', src: 'ctDigestive', mode: 'copy' },
  // Skeletal
  { id: 'skull', rel: 'skeletal/skull.glb', src: 'ctFullBody', mode: 'extract', nodes: ['skull'], rootName: 'skull' },
  { id: 'vertebral-column', rel: 'skeletal/vertebral-column.glb', src: 'ctSpine', mode: 'copy' },
];

async function main() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const srcPaths = {};
  for (const [key, url] of Object.entries(SOURCES)) {
    process.stdout.write(`Downloading ${key}... `);
    srcPaths[key] = await downloadFile(key, url);
    console.log(`${Math.round(fs.statSync(srcPaths[key]).size / 1024)} KB`);
  }

  const report = [];
  let totalBytes = 0;

  for (const item of PLAN) {
    const srcBuf = fs.readFileSync(srcPaths[item.src]);
    const originalFileSize = srcBuf.length;
    const outBuf =
      item.mode === 'copy'
        ? srcBuf
        : extractNodesGlb(srcBuf, item.nodes, item.rootName);

    const info = inspectGlb(outBuf);
    if (info.externalUris.length > 0) {
      throw new Error(`${item.id} has external URIs: ${info.externalUris.join(', ')}`);
    }
    if (info.extensionsUsed.length > 0) {
      throw new Error(`${item.id} requires extensions: ${info.extensionsUsed.join(', ')}`);
    }

    const outPath = path.join(OUT_DIR, item.rel);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, outBuf);
    totalBytes += outBuf.length;

    report.push({
      id: item.id,
      modelPath: `/anatomy/${item.rel}`,
      mode: item.mode,
      sourceUrl: SOURCES[item.src],
      originalFileSize,
      optimizedFileSize: info.byteLength,
      ...info,
    });
    console.log(
      `✓ ${item.id.padEnd(26)} ${String(Math.round(info.byteLength / 1024)).padStart(5)} KB | meshes=${String(info.meshCount).padStart(2)} | tris=${String(info.triangleCount).padStart(6)} | normals=${info.hasNormals} | bounds=${info.bounds.join('x')}`
    );
  }

  fs.writeFileSync(path.join(os.tmpdir(), 'vasculab-anatomy-report.json'), JSON.stringify(report, null, 2));
  console.log(`\nDone! ${report.length} self-contained GLB models written to public/anatomy/ (${(totalBytes / 1024 / 1024).toFixed(2)} MB total).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
