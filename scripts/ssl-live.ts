import { checkCert } from '../lib/ssl.ts';
for (const h of ['google.com', 'github.com', 'expired.badssl.com', 'self-signed.badssl.com', 'wrong.host.badssl.com', 'no-such-host-xyz123.example.com', 'localhost', '127.0.0.1'])
  console.log(h.padEnd(34), await checkCert(h).then((r) => JSON.stringify(r), (e) => 'UNREACHABLE ' + e.message));
