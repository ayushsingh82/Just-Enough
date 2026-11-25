import { listMiners } from '@/lib/telegraph';
export async function GET(req: Request) {
  const intent = new URL(req.url).searchParams.get('intent') ?? 'FX_NOW_EUR';
  try { const miners = await listMiners(intent); return Response.json({ intent, count: miners.length, miners }); }
  catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 502 }); }
}
