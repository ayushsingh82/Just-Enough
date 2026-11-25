import tls from 'node:tls';
import net from 'node:net';

/** Hostnames only: no IPs, no localhost/internal names (SSRF guard). */
export const HOST = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;
export const validHost = (h: string) => HOST.test(h) && !net.isIP(h) && !/(^|\.)(localhost|local|internal|lan|home)$/i.test(h);

export type CertAnswer = { host: string; certificate_valid: boolean; reason?: string; valid_to?: string; issuer?: string };
/** Network-level failure: we could not tell, so we must NOT answer "invalid". */
export class Unreachable extends Error {}

const NETWORK_CODES = new Set(['ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT', 'ECONNREFUSED', 'EHOSTUNREACH', 'ENETUNREACH', 'ECONNRESET']);

/** Real TLS handshake with full verification (system CA store). Valid == handshake authorized. */
export function checkCert(host: string, timeoutMs = 8000): Promise<CertAnswer> {
  return new Promise((resolve, reject) => {
    if (!validHost(host)) return resolve({ host, certificate_valid: false, reason: 'invalid hostname' });
    let done = false;
    const finish = (fn: () => void) => { if (!done) { done = true; clearTimeout(timer); fn(); } };
    const s = tls.connect({ host, port: 443, servername: host, rejectUnauthorized: false }, () => finish(() => {
      const cert = s.getPeerCertificate();
      const authorized = s.authorized;
      resolve({
        host, certificate_valid: authorized, reason: authorized ? undefined : String(s.authorizationError),
        valid_to: cert?.valid_to, issuer: [cert?.issuer?.O ?? cert?.issuer?.CN].flat()[0],
      });
      s.end();
    }));
    const timer = setTimeout(() => finish(() => { s.destroy(); reject(new Unreachable('timeout')); }), timeoutMs);
    s.on('error', (e: NodeJS.ErrnoException) => finish(() =>
      NETWORK_CODES.has(e.code ?? '') ? reject(new Unreachable(e.code)) : resolve({ host, certificate_valid: false, reason: e.code ?? e.message })));
  });
}
