import { kvs, WhereConditions } from '@forge/kvs';
import type { Approval, Report, Status } from '../core/types';

export interface Record {
  issueKey: string;
  approval: Approval;
  /** Overall status the last time we commented, to avoid repeating the same alert. */
  lastNotified?: Status;
  report?: Report;
}

const PREFIX = 'approval:';
const keyFor = (issueKey: string) => `${PREFIX}${issueKey.toUpperCase()}`;

export async function getRecord(issueKey: string): Promise<Record | undefined> {
  return (await kvs.get<Record>(keyFor(issueKey))) ?? undefined;
}

export async function putRecord(rec: Record): Promise<void> {
  await kvs.set(keyFor(rec.issueKey), rec);
}

export async function deleteRecord(issueKey: string): Promise<void> {
  await kvs.delete(keyFor(issueKey));
}

/** Every tracked issue. Pages through the cursor. */
export async function listRecords(max = 500): Promise<Record[]> {
  const out: Record[] = [];
  let cursor: string | undefined;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith(PREFIX)).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany<Record>();
    for (const r of page.results) out.push(r.value);
    cursor = page.nextCursor;
  } while (cursor && out.length < max);
  return out;
}
