export interface Chain {
  id: number;
  name: string;
  rpc: string;
}

/**
 * Public read-only RPC endpoints. Every host here must also be listed under
 * permissions.external.fetch.backend in manifest.yml.
 */
export const CHAINS: Chain[] = [
  { id: 1, name: 'Ethereum', rpc: 'https://ethereum-rpc.publicnode.com' },
  { id: 56, name: 'BNB Smart Chain', rpc: 'https://bsc-rpc.publicnode.com' },
  { id: 42161, name: 'Arbitrum One', rpc: 'https://arbitrum-one-rpc.publicnode.com' },
  { id: 8453, name: 'Base', rpc: 'https://base-rpc.publicnode.com' },
  { id: 10, name: 'Optimism', rpc: 'https://optimism-rpc.publicnode.com' },
  { id: 137, name: 'Polygon', rpc: 'https://polygon-bor-rpc.publicnode.com' },
];

export function chainById(id: number): Chain | undefined {
  return CHAINS.find((c) => c.id === id);
}

export const SOURCIFY_BASE = 'https://sourcify.dev/server';
