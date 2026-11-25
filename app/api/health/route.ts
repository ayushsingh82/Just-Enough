import { mode } from '@/lib/telegraph';
export async function GET() {
  return Response.json({ ok: true, mode: mode(), hasApiKey: Boolean(process.env.ANJOMAN_API_KEY), node: process.env.TELEGRAPH_NODE ?? 'https://devnode.telegraphprotocol.com' });
}
