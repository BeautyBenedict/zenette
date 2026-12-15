export type Status = 'ok' | 'drift' | 'unknown';

/** What the team approved, recorded on a Jira issue. */
export interface Approval {
  chainId: number;
  /** Address the team calls "the contract" (the proxy, for upgradeable contracts). */
  address: string;
  /** Wallet expected to control the contract (proxy admin or owner). Optional. */
  expectedAdmin?: string;
  /** Implementation address at approval time. Filled in on first check if omitted. */
  approvedImplementation?: string;
  /** ISO timestamp of approval. */
  approvedAt: string;
}

export interface Finding {
  check: 'deployed' | 'verified' | 'implementation' | 'admin';
  status: Status;
  title: string;
  /** Plain-language explanation of what was compared. */
  detail: string;
  /** Raw values shown as evidence. */
  evidence: Record<string, string>;
}

export interface Report {
  approval: Approval;
  checkedAt: string;
  overall: Status;
  findings: Finding[];
}

export type Fetch = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<any>;
}>;
