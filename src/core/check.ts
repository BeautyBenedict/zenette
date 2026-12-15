import { chainById } from './chains';
import { ethCall, getCode, getStorageAt, normalizeAddress, wordToAddress } from './rpc';
import { getVerification } from './sourcify';
import type { Approval, Fetch, Finding, Report, Status } from './types';

/** EIP-1967 storage slots. */
export const IMPLEMENTATION_SLOT = '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc';
export const ADMIN_SLOT = '0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103';
/** owner() selector. */
const OWNER_SELECTOR = '0x8da5cb5b';

const short = (a: string) => `${a.slice(0, 8)}…${a.slice(-6)}`;

function overall(findings: Finding[]): Status {
  if (findings.some((f) => f.status === 'drift')) return 'drift';
  if (findings.some((f) => f.status === 'unknown')) return 'unknown';
  return 'ok';
}

/**
 * Run every check for one approval. Never throws: a failed lookup becomes an
 * 'unknown' finding so one bad RPC call cannot hide the other results.
 */
export async function runChecks(approval: Approval, fetchFn: Fetch, now = new Date()): Promise<Report> {
  const findings: Finding[] = [];
  const chain = chainById(approval.chainId);
  let address: string;
  try {
    address = normalizeAddress(approval.address);
  } catch (e) {
    return unknownReport(approval, now, (e as Error).message);
  }
  if (!chain) return unknownReport(approval, now, `Chain ${approval.chainId} is not supported.`);

  // 1. Is there contract code at the address at all?
  let hasCode = false;
  try {
    const code = await getCode(fetchFn, chain.rpc, address);
    hasCode = code !== '0x' && code.length > 2;
    findings.push({
      check: 'deployed',
      status: hasCode ? 'ok' : 'drift',
      title: hasCode ? 'Contract is deployed' : 'No contract code at this address',
      detail: hasCode
        ? `Code found on ${chain.name}.`
        : `Nothing is deployed at this address on ${chain.name}. It may be wrong, self-destructed, or on another chain.`,
      evidence: { chain: chain.name, address },
    });
  } catch (e) {
    findings.push(failed('deployed', 'Could not check deployment', e));
  }

  // 2. Is the source verified on Sourcify?
  try {
    const v = await getVerification(fetchFn, chain.id, address);
    findings.push({
      check: 'verified',
      status: v.verified ? 'ok' : 'drift',
      title: v.verified ? 'Source verified on Sourcify' : 'Source is not verified on Sourcify',
      detail: v.verified
        ? `Sourcify reports a ${v.match === 'exact_match' ? 'full' : 'partial'} match${v.contractName ? ` for ${v.contractName}` : ''}.`
        : 'Reviewers cannot confirm the live bytecode matches any published source.',
      evidence: { sourcify: v.match ?? 'not found' },
    });
  } catch (e) {
    findings.push(failed('verified', 'Could not check Sourcify', e));
  }

  // 3. Proxy implementation and admin (only meaningful when code exists).
  if (hasCode) {
    let impl: string | null = null;
    try {
      impl = wordToAddress(await getStorageAt(fetchFn, chain.rpc, address, IMPLEMENTATION_SLOT));
      findings.push(implementationFinding(approval, impl));
    } catch (e) {
      findings.push(failed('implementation', 'Could not read implementation', e));
    }

    if (approval.expectedAdmin) {
      try {
        findings.push(await adminFinding(approval.expectedAdmin, fetchFn, chain.rpc, address));
      } catch (e) {
        findings.push(failed('admin', 'Could not read admin', e));
      }
    }
  }

  return { approval, checkedAt: now.toISOString(), overall: overall(findings), findings };
}

function implementationFinding(approval: Approval, impl: string | null): Finding {
  if (!impl) {
    return {
      check: 'implementation',
      status: 'ok',
      title: 'Not an EIP-1967 proxy',
      detail: 'No implementation address is stored in the standard slot, so there is no upgrade to track.',
      evidence: {},
    };
  }
  const approved = approval.approvedImplementation?.toLowerCase();
  if (!approved) {
    return {
      check: 'implementation',
      status: 'unknown',
      title: 'No approved implementation recorded',
      detail: `The live implementation is ${impl}. Record it on the issue to start tracking upgrades.`,
      evidence: { live: impl },
    };
  }
  const same = approved === impl;
  return {
    check: 'implementation',
    status: same ? 'ok' : 'drift',
    title: same ? 'Implementation unchanged since approval' : 'Implementation changed since approval',
    detail: same
      ? `Still ${short(impl)}.`
      : `Approved ${short(approved)} but the proxy now points to ${short(impl)}. The code behind this contract has been upgraded.`,
    evidence: { approved, live: impl },
  };
}

async function adminFinding(expected: string, fetchFn: Fetch, rpc: string, address: string): Promise<Finding> {
  const want = normalizeAddress(expected);
  let live = wordToAddress(await getStorageAt(fetchFn, rpc, address, ADMIN_SLOT));
  let source = 'proxy admin slot';
  if (!live) {
    // Fall back to Ownable.owner().
    try {
      live = wordToAddress(await ethCall(fetchFn, rpc, address, OWNER_SELECTOR));
      source = 'owner()';
    } catch {
      live = null;
    }
  }
  if (!live) {
    return {
      check: 'admin',
      status: 'unknown',
      title: 'No admin or owner found',
      detail: 'Neither the EIP-1967 admin slot nor owner() returned an address, so control cannot be compared.',
      evidence: { expected: want },
    };
  }
  const same = live === want;
  return {
    check: 'admin',
    status: same ? 'ok' : 'drift',
    title: same ? 'Admin is the expected wallet' : 'Admin is not the expected wallet',
    detail: same
      ? `${source} is ${short(live)}, as approved.`
      : `Expected ${short(want)} but ${source} is ${short(live)}. Control of the contract has moved.`,
    evidence: { expected: want, live, source },
  };
}

function failed(check: Finding['check'], title: string, e: unknown): Finding {
  return { check, status: 'unknown', title, detail: (e as Error).message, evidence: {} };
}

function unknownReport(approval: Approval, now: Date, reason: string): Report {
  return {
    approval,
    checkedAt: now.toISOString(),
    overall: 'unknown',
    findings: [{ check: 'deployed', status: 'unknown', title: 'Cannot run checks', detail: reason, evidence: {} }],
  };
}
