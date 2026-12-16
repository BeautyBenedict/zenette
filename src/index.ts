import Resolver from '@forge/resolver';
import { CHAINS } from './core/chains';
import { getRecord } from './forge/store';
import { listAll, recheck, remove, saveApproval, sweepAll, type ApprovalInput } from './forge/service';

const resolver = new Resolver();

const issueKeyOf = (req: any): string => {
  const key = req.context?.extension?.issue?.key;
  if (!key) throw new Error('This panel must be opened from a Jira issue.');
  return key;
};

resolver.define('getState', async (req) => {
  return { chains: CHAINS.map(({ id, name }) => ({ id, name })), record: (await getRecord(issueKeyOf(req))) ?? null };
});

resolver.define('save', async (req) => saveApproval(issueKeyOf(req), req.payload as ApprovalInput));

resolver.define('recheck', async (req) => (await recheck(issueKeyOf(req), true)) ?? null);

resolver.define('remove', async (req) => {
  await remove(issueKeyOf(req));
  return null;
});

resolver.define('listAll', async () => listAll());

export const handler = resolver.getDefinitions();

/** Scheduled trigger: re-check every tracked contract. */
export const sweep = async () => {
  const result = await sweepAll();
  console.log(`Zenette sweep: ${result.checked} checked, ${result.failed} failed`);
};
