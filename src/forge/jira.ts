import api, { route } from '@forge/api';
import type { Finding, Report } from '../core/types';

const icon = (s: Finding['status']) => (s === 'ok' ? '✅' : s === 'drift' ? '🔴' : '⚪');

/** Build an ADF comment describing the drift. */
export function driftComment(r: Report) {
  const bad = r.findings.filter((f) => f.status === 'drift');
  const lines = bad.map((f) => ({
    type: 'listItem',
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: `${icon(f.status)} ${f.title}. `, marks: [{ type: 'strong' }] },
          { type: 'text', text: f.detail },
        ],
      },
    ],
  }));
  return {
    type: 'doc',
    version: 1,
    content: [
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Zenette: onchain drift detected', marks: [{ type: 'strong' }] },
          {
            type: 'text',
            text: ` for ${r.approval.address} (chain ${r.approval.chainId}), checked ${r.checkedAt}. This no longer matches what was approved.`,
          },
        ],
      },
      { type: 'bulletList', content: lines },
    ],
  };
}

/** Post as the app so scheduled runs (which have no user) can comment too. */
export async function addComment(issueKey: string, body: unknown): Promise<void> {
  const res = await api.asApp().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ body }),
  });
  if (!res.ok) throw new Error(`Jira comment failed with HTTP ${res.status}`);
}
