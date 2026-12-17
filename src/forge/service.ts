import { fetch as forgeFetch } from '@forge/api';
import { normalizeAddress } from '../core/rpc';
import { runChecks } from '../core/check';
import { chainById } from '../core/chains';
import type { Approval, Fetch, Report } from '../core/types';
import { addComment, driftComment } from './jira';
import { deleteRecord, getRecord, listRecords, putRecord, type Record } from './store';

const fetchFn = forgeFetch as unknown as Fetch;

export interface ApprovalInput {
  chainId: number;
  address: string;
  expectedAdmin?: string;
  approvedImplementation?: string;
  /** Snapshot the live implementation as the approved one. */
  captureCurrent?: boolean;
}

export async function saveApproval(issueKey: string, input: ApprovalInput): Promise<Record> {
  if (!chainById(input.chainId)) throw new Error(`Chain ${input.chainId} is not supported.`);
  const approval: Approval = {
    chainId: input.chainId,
    address: normalizeAddress(input.address),
    expectedAdmin: input.expectedAdmin?.trim() ? normalizeAddress(input.expectedAdmin) : undefined,
    approvedImplementation: input.approvedImplementation?.trim()
      ? normalizeAddress(input.approvedImplementation)
      : undefined,
    approvedAt: new Date().toISOString(),
  };

  if (input.captureCurrent) {
    const probe = await runChecks(approval, fetchFn);
    const live = probe.findings.find((f) => f.check === 'implementation')?.evidence.live;
    if (live) approval.approvedImplementation = live;
  }

  const rec: Record = { issueKey: issueKey.toUpperCase(), approval };
  rec.report = await runChecks(approval, fetchFn);
  // Leave lastNotified unset: if this approval is already drifting, the next
  // re-check or hourly sweep posts the Jira comment once.
  await putRecord(rec);
  return rec;
}

/** Re-run checks for one issue. Comments once when it first turns to drift. */
export async function recheck(issueKey: string, notify: boolean): Promise<Record | undefined> {
  const rec = await getRecord(issueKey);
  if (!rec) return undefined;
  const report: Report = await runChecks(rec.approval, fetchFn);
  rec.report = report;
  if (notify && report.overall === 'drift' && rec.lastNotified !== 'drift') {
    await addComment(rec.issueKey, driftComment(report));
  }
  rec.lastNotified = report.overall;
  await putRecord(rec);
  return rec;
}

export async function remove(issueKey: string): Promise<void> {
  await deleteRecord(issueKey);
}

/** Scheduled sweep. Isolates failures so one bad contract cannot stop the rest. */
export async function sweepAll(): Promise<{ checked: number; failed: number }> {
  const all = await listRecords();
  let failed = 0;
  for (const r of all) {
    try {
      await recheck(r.issueKey, true);
    } catch (e) {
      failed++;
      console.error(`Sweep failed for ${r.issueKey}: ${(e as Error).message}`);
    }
  }
  return { checked: all.length, failed };
}

export async function listAll(): Promise<Record[]> {
  return listRecords();
}
