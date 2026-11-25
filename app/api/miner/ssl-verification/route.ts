import { Unreachable, checkCert, validHost } from '@/lib/ssl';

/** Track 2 provider for SSL_VERIFICATION_CERT: GET ?host=example.com -> { certificate_valid }.
 *  Network failures return 502 (we do not claim "invalid" when we simply could not connect). */
export async function GET(req: Request) {
  const host = new URL(req.url).searchParams.get('host')?.trim().toLowerCase();
  if (!host || !validHost(host)) return Response.json({ error: 'host must be a public hostname' }, { status: 400 });
  try { return Response.json(await checkCert(host)); }
  catch (e) { return Response.json({ error: `unreachable: ${(e as Error).message}` }, { status: e instanceof Unreachable ? 502 : 500 }); }
}
