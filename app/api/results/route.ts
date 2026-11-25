import { loadJson } from '@/lib/store';
export async function GET() {
  const r = await loadJson<unknown>('results.json');
  return r ? Response.json(r) : Response.json({ error: 'no results yet; POST /api/benchmark' }, { status: 404 });
}
