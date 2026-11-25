import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
const { escrowPost, escrowBalance } = await import('../lib/escrow.ts');
const pk = generatePrivateKey(); const a = privateKeyToAccount(pk);   // throwaway, unfunded, never stored
console.log('throwaway wallet', a.address);
console.log('balance', JSON.stringify(await escrowBalance(a.address)).slice(0, 300));
const r = await escrowPost('/engine/v1/ask/31001', { intent: 'FX_NOW_EUR', params: { currency: 'EUR' } }, pk);
console.log('status', r.status, 'paid', r.paid, 'refusal:', r.refusal);
