import * as nifti from 'nifti-reader-js';

export type Volume = {
  name: string;
  dims: [number, number, number];
  spacing: [number, number, number];
  spatialUnit: 'mm' | 'm' | 'µm' | 'unknown';
  data: Float32Array;
  affine: number[][];
  affineSource: 'sform' | 'qform' | 'fallback';
  header: any;
};

function getAffine(h: any): { matrix: number[][]; source: Volume['affineSource'] } {
  if (h.sform_code > 0 && h.srow_x && h.srow_y && h.srow_z) {
    return { matrix: [Array.from(h.srow_x), Array.from(h.srow_y), Array.from(h.srow_z), [0, 0, 0, 1]], source: 'sform' };
  }
  if (h.qform_code > 0 && typeof h.getQformMat === 'function') {
    const q = h.getQformMat();
    if (Array.isArray(q) && q.length === 4 && Array.isArray(q[0])) return { matrix: q.map((r: number[]) => Array.from(r)), source: 'qform' };
    if ((Array.isArray(q) || ArrayBuffer.isView(q)) && q.length === 16) return { matrix: Array.from({ length: 4 }, (_, r) => Array.from(q).slice(r * 4, r * 4 + 4)), source: 'qform' };
    if (q && typeof q.getElement === 'function') return { matrix: Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 }, (_, c) => q.getElement(r, c))), source: 'qform' };
  }
  const [sx, sy, sz] = h.pixDims.slice(1, 4).map((v: number) => Math.abs(v));
  return { matrix: [[sx, 0, 0, 0], [0, sy, 0, 0], [0, 0, sz, 0], [0, 0, 0, 1]], source: 'fallback' };
}

export async function readNifti(file: File): Promise<Volume> {
  let buffer = await file.arrayBuffer();
  if (nifti.isCompressed(buffer)) {
    if (typeof DecompressionStream === 'undefined') throw new Error('This browser does not support safe streaming gzip decompression. Try a current version of Chrome, Edge, or Safari.');
    const reader = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const chunks: Uint8Array[] = []; let total = 0;
    while (true) { const { done, value } = await reader.read(); if (done) break; total += value.byteLength; if (total > 256 * 1024 * 1024) { await reader.cancel(); throw new Error('The uncompressed NIfTI file exceeds the 256 MB browser processing limit.'); } chunks.push(value); }
    const expanded = new Uint8Array(total); let offset = 0; for (const chunk of chunks) { expanded.set(chunk, offset); offset += chunk.byteLength; } buffer = expanded.buffer;
  } else if (buffer.byteLength > 256 * 1024 * 1024) throw new Error('The NIfTI file exceeds the 256 MB browser processing limit.');
  if (!nifti.isNIFTI(buffer)) throw new Error('This is not a valid NIfTI file (.nii or .nii.gz).');
  const header = nifti.readHeader(buffer);
  if (header.dims[4] > 1) throw new Error('4D NIfTI volumes are not supported yet. Export or select a single 3D volume.');
  const raw = nifti.readImage(header, buffer);
  const types: Record<number, { bytes: number; read: (v: DataView, p: number, le: boolean) => number }> = {
    2: { bytes: 1, read: (v, p) => v.getUint8(p) }, 4: { bytes: 2, read: (v, p, le) => v.getInt16(p, le) },
    8: { bytes: 4, read: (v, p, le) => v.getInt32(p, le) }, 16: { bytes: 4, read: (v, p, le) => v.getFloat32(p, le) },
    64: { bytes: 8, read: (v, p, le) => v.getFloat64(p, le) }, 256: { bytes: 1, read: (v, p) => v.getInt8(p) },
    512: { bytes: 2, read: (v, p, le) => v.getUint16(p, le) }, 768: { bytes: 4, read: (v, p, le) => v.getUint32(p, le) },
  };
  const type = types[header.datatypeCode];
  if (!type) throw new Error(`Unsupported NIfTI data type (${header.datatypeCode}).`);
  const count = header.dims[1] * header.dims[2] * header.dims[3];
  if (count > 50_000_000) throw new Error('This volume contains more than 50 million voxels and exceeds the current browser memory limit.');
  if (raw.byteLength < count * type.bytes) throw new Error('The NIfTI image data is truncated.');
  const view = new DataView(raw);
  const slope = header.scl_slope && header.scl_slope !== 0 ? header.scl_slope : 1;
  const intercept = header.scl_slope && header.scl_slope !== 0 ? (header.scl_inter || 0) : 0;
  const data = new Float32Array(count);
  for (let i = 0; i < count; i++) data[i] = type.read(view, i * type.bytes, header.littleEndian) * slope + intercept;
  const dims = header.dims.slice(1, 4) as [number, number, number];
  const unitCode = header.xyzt_units & 7; const spatialUnit: Volume['spatialUnit'] = unitCode === 1 ? 'm' : unitCode === 2 ? 'mm' : unitCode === 3 ? 'µm' : 'unknown';
  const factor = unitCode === 1 ? 1000 : unitCode === 3 ? 0.001 : 1;
  const spacing = header.pixDims.slice(1, 4).map((n: number) => Math.abs(n) * factor) as [number, number, number];
  if (dims.some((n: number) => !Number.isInteger(n) || n < 1) || spacing.some((n: number) => !Number.isFinite(n) || n <= 0)) throw new Error('The NIfTI dimensions or voxel spacing are invalid.');
  const { matrix, source } = getAffine(header); const affine = matrix.map((row, r) => row.map((value, col) => r < 3 && col < 4 ? value * factor : value));
  return { name: file.name, dims, spacing, spatialUnit, data, affine, affineSource: source, header };
}

export function validatePair(volume: Volume, mask: Volume): string[] {
  const errors: string[] = [];
  for (const [label, v] of [['CT', volume], ['mask', mask]] as const) {
    if (v.affine.length !== 4 || v.affine.some(row => row.length !== 4 || row.some(n => !Number.isFinite(n)))) errors.push(`${label} affine contains invalid values.`);
    else { const a=v.affine; const det=a[0][0]*(a[1][1]*a[2][2]-a[1][2]*a[2][1])-a[0][1]*(a[1][0]*a[2][2]-a[1][2]*a[2][0])+a[0][2]*(a[1][0]*a[2][1]-a[1][1]*a[2][0]); if(Math.abs(det)<1e-9)errors.push(`${label} affine is singular and cannot map voxel coordinates to physical space.`); }
  }
  if (volume.spatialUnit === 'unknown' || mask.spatialUnit === 'unknown') errors.push('At least one file has unknown spatial units. Physical alignment and mesh scale cannot be verified.');
  if (volume.spatialUnit !== mask.spatialUnit) errors.push(`Spatial units differ (${volume.spatialUnit} vs ${mask.spatialUnit}); convert both files to the same known unit first.`);
  if (!volume.dims.every((n, i) => n === mask.dims[i])) errors.push(`Dimensions differ: CT ${volume.dims.join(' × ')} vs mask ${mask.dims.join(' × ')}.`);
  const unitLabel=(v:Volume)=>v.spatialUnit==='unknown'?'unknown native units':'mm';
  if (!volume.spacing.every((n, i) => Math.abs(n - mask.spacing[i]) <= 1e-4)) errors.push(`Voxel spacing differs: CT ${volume.spacing.map(v=>v.toFixed(4)).join(' × ')} ${unitLabel(volume)} vs mask ${mask.spacing.map(v=>v.toFixed(4)).join(' × ')} ${unitLabel(mask)}.`);
  if (volume.affineSource === 'fallback' || mask.affineSource === 'fallback') errors.push('At least one file has no coded qform or sform. Origin and orientation cannot be verified, so the mask is not overlaid.');
  else {
    const mismatches: string[] = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const tolerance = c === 3 ? 0.1 : 1e-4;
      if (Math.abs(volume.affine[r][c] - mask.affine[r][c]) > tolerance) mismatches.push(c === 3 ? 'origin' : 'orientation/scale');
    }
    if (mismatches.includes('origin')) errors.push('Physical origins differ by more than 0.1 mm.');
    if (mismatches.includes('orientation/scale')) errors.push('Affine orientation or physical scale differs.');
  }
  return errors;
}
