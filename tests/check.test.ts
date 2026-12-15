import { describe, expect, it } from 'vitest';
import { ADMIN_SLOT, IMPLEMENTATION_SLOT, runChecks } from '../src/core/check';
import type { Approval, Fetch } from '../src/core/types';

const PROXY = '0x1111111111111111111111111111111111111111';
const IMPL_A = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const IMPL_B = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const ADMIN = '0xcccccccccccccccccccccccccccccccccccccccc';
const OTHER = '0xdddddddddddddddddddddddddddddddddddddddd';
const word = (a: string) => '0x' + '0'.repeat(24) + a.slice(2);
const ZERO = '0x' + '0'.repeat(64);

interface World {
  code?: string;
  verified?: 'exact_match' | 'match' | null;
  impl?: string | null;
  admin?: string | null;
  owner?: string | null;
}

function fakeFetch(w: World): Fetch {
  return async (url, init) => {
    if (url.includes('sourcify')) {
      if (!w.verified) return { ok: false, status: 404, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => ({ match: w.verified, compilation: { name: 'Vault' } }) };
    }
    const { method, params } = JSON.parse(init!.body!);
    let result: string = ZERO;
    if (method === 'eth_getCode') result = w.code ?? '0x6080';
    if (method === 'eth_getStorageAt') {
      const slot = params[1];
      if (slot === IMPLEMENTATION_SLOT) result = w.impl ? word(w.impl) : ZERO;
      if (slot === ADMIN_SLOT) result = w.admin ? word(w.admin) : ZERO;
    }
    if (method === 'eth_call') result = w.owner ? word(w.owner) : ZERO;
    return { ok: true, status: 200, json: async () => ({ result }) };
  };
}

const base: Approval = {
  chainId: 1,
  address: PROXY,
  expectedAdmin: ADMIN,
  approvedImplementation: IMPL_A,
  approvedAt: '2026-12-01T00:00:00Z',
};

describe('runChecks', () => {
  it('reports ok when everything still matches', async () => {
    const r = await runChecks(base, fakeFetch({ verified: 'exact_match', impl: IMPL_A, admin: ADMIN }));
    expect(r.overall).toBe('ok');
    expect(r.findings.map((f) => f.status)).toEqual(['ok', 'ok', 'ok', 'ok']);
  });

  it('flags an upgraded implementation', async () => {
    const r = await runChecks(base, fakeFetch({ verified: 'exact_match', impl: IMPL_B, admin: ADMIN }));
    expect(r.overall).toBe('drift');
    const f = r.findings.find((x) => x.check === 'implementation')!;
    expect(f.status).toBe('drift');
    expect(f.evidence).toEqual({ approved: IMPL_A, live: IMPL_B });
  });

  it('flags a changed admin and falls back to owner()', async () => {
    const r = await runChecks(base, fakeFetch({ verified: 'match', impl: IMPL_A, owner: OTHER }));
    const f = r.findings.find((x) => x.check === 'admin')!;
    expect(f.status).toBe('drift');
    expect(f.evidence.source).toBe('owner()');
  });

  it('flags unverified source', async () => {
    const r = await runChecks(base, fakeFetch({ verified: null, impl: IMPL_A, admin: ADMIN }));
    expect(r.findings.find((x) => x.check === 'verified')!.status).toBe('drift');
  });

  it('flags a missing contract and skips proxy checks', async () => {
    const r = await runChecks(base, fakeFetch({ code: '0x', verified: null }));
    expect(r.overall).toBe('drift');
    expect(r.findings.map((f) => f.check)).toEqual(['deployed', 'verified']);
  });

  it('treats a non-proxy as fine for the implementation check', async () => {
    const r = await runChecks({ ...base, expectedAdmin: undefined }, fakeFetch({ verified: 'exact_match' }));
    expect(r.findings.find((x) => x.check === 'implementation')!.status).toBe('ok');
  });

  it('asks to record the implementation when none was approved', async () => {
    const r = await runChecks(
      { ...base, approvedImplementation: undefined },
      fakeFetch({ verified: 'exact_match', impl: IMPL_A, admin: ADMIN }),
    );
    expect(r.findings.find((x) => x.check === 'implementation')!.status).toBe('unknown');
  });

  it('turns an RPC failure into unknown instead of throwing', async () => {
    const boom: Fetch = async (url) => {
      if (url.includes('sourcify')) return { ok: true, status: 200, json: async () => ({ match: 'match' }) };
      return { ok: false, status: 500, json: async () => ({}) };
    };
    const r = await runChecks(base, boom);
    expect(r.overall).toBe('unknown');
    expect(r.findings.find((x) => x.check === 'verified')!.status).toBe('ok');
  });

  it('rejects bad addresses and unsupported chains without calling out', async () => {
    const never: Fetch = async () => {
      throw new Error('should not be called');
    };
    expect((await runChecks({ ...base, address: '0x123' }, never)).overall).toBe('unknown');
    expect((await runChecks({ ...base, chainId: 999999 }, never)).overall).toBe('unknown');
  });
});
