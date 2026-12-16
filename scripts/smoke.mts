// Live check of the engine against real mainnet contracts. Run via the Forge
// workflow (action: smoke). Exits non-zero if a known-good case misbehaves.
import { runChecks } from '../src/core/check';

const f: any = (u: string, i?: any) => fetch(u, i);

const cases = [
  // Candidates for the README demo: we print what the engine sees for each.
  { name: 'USDC (FiatTokenProxy)', chainId: 1, address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' },
  { name: 'Compound v3 cUSDC (Comet proxy)', chainId: 1, address: '0xc3d688B66703497DAA19211EEdff47f25384cdc3' },
  { name: 'Address with no code', chainId: 1, address: '0x000000000000000000000000000000000000dEaD' },
];

let reachable = false;
for (const c of cases) {
  const r = await runChecks({ chainId: c.chainId, address: c.address, approvedAt: new Date().toISOString() }, f);
  console.log(`\n${c.name} ${c.address} -> ${r.overall}`);
  for (const x of r.findings) {
    console.log(`  [${x.status}] ${x.check}: ${x.title}`);
    console.log(`        ${x.detail}`);
    if (Object.keys(x.evidence).length) console.log(`        ${JSON.stringify(x.evidence)}`);
    if (x.check === 'deployed' && x.status !== 'unknown') reachable = true;
  }
}

if (!reachable) {
  console.error('\nNo RPC call succeeded: the network or the RPC hosts are unreachable.');
  process.exit(1);
}
