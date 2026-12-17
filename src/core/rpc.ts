import type { Fetch } from './types';

export class RpcError extends Error {}

export function normalizeAddress(a: string): string {
  const s = a.trim().toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(s)) throw new RpcError(`That is not a valid address. It should start with 0x followed by 40 characters (42 in total).`);
  return s;
}

async function call(fetchFn: Fetch, rpc: string, method: string, params: unknown[]): Promise<string> {
  const res = await fetchFn(rpc, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!res.ok) throw new RpcError(`RPC ${method} failed with HTTP ${res.status}`);
  const body = await res.json();
  if (body.error) throw new RpcError(`RPC ${method} error: ${body.error.message ?? 'unknown'}`);
  return String(body.result);
}

export const getCode = (f: Fetch, rpc: string, address: string) =>
  call(f, rpc, 'eth_getCode', [address, 'latest']);

export const getStorageAt = (f: Fetch, rpc: string, address: string, slot: string) =>
  call(f, rpc, 'eth_getStorageAt', [address, slot, 'latest']);

export const ethCall = (f: Fetch, rpc: string, to: string, data: string) =>
  call(f, rpc, 'eth_call', [{ to, data }, 'latest']);

/** Turn a 32-byte hex word into an address, or null when it is all zeros. */
export function wordToAddress(word: string): string | null {
  const hex = word.replace(/^0x/, '').padStart(64, '0');
  const addr = '0x' + hex.slice(24);
  return /^0x0{40}$/.test(addr) ? null : addr.toLowerCase();
}
