import { SOURCIFY_BASE } from './chains';
import type { Fetch } from './types';

export interface Verification {
  verified: boolean;
  /** 'exact_match' | 'match' | null */
  match: string | null;
  contractName?: string;
}

/** Sourcify v2: GET /v2/contract/{chainId}/{address}. 404 means not verified. */
export async function getVerification(fetchFn: Fetch, chainId: number, address: string): Promise<Verification> {
  const res = await fetchFn(`${SOURCIFY_BASE}/v2/contract/${chainId}/${address}`);
  if (res.status === 404) return { verified: false, match: null };
  if (!res.ok) throw new Error(`Sourcify returned HTTP ${res.status}`);
  const body = await res.json();
  const match: string | null = body?.match ?? null;
  return {
    verified: match === 'match' || match === 'exact_match',
    match,
    contractName: body?.compilation?.name,
  };
}
