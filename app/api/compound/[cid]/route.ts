import { NextResponse } from 'next/server';
import { DRUGS } from '@/lib/biolab';

export const runtime = 'nodejs';
export async function GET(_request: Request, { params }: { params: Promise<{ cid: string }> }) {
  const { cid: raw } = await params;
  const cid = Number(raw);
  if (!Number.isInteger(cid) || !DRUGS.some((drug) => drug.cid === cid)) return NextResponse.json({ error: 'This educational compound is not in the curated list.' }, { status: 404 });
  const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/SDF?record_type=3d`, { signal: controller.signal, headers: { Accept: 'chemical/x-mdl-sdfile' }, next: { revalidate: 86400 } });
    if (!response.ok) return NextResponse.json({ error: response.status === 404 ? 'PubChem has no 3D conformer for this compound.' : `PubChem structure request returned HTTP ${response.status}.` }, { status: response.status === 404 ? 404 : 502 });
    const sdf = await response.text();
    if (sdf.length > 2_000_000) return NextResponse.json({ error: 'PubChem structure exceeded the local display size limit.' }, { status: 502 });
    return new Response(sdf, { headers: { 'content-type': 'chemical/x-mdl-sdfile; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error && error.name === 'AbortError' ? 'PubChem structure request timed out. Try again later.' : 'PubChem could not be reached. Compound facts remain available.' }, { status: 502 });
  } finally { clearTimeout(timer); }
}
