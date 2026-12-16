import React, { useEffect, useState } from 'react';
import ForgeReconciler, { DynamicTable, Heading, SectionMessage, Spinner, Stack, Text } from '@forge/react';
import { invoke } from '@forge/bridge';
import type { Report } from '../core/types';
import { StatusLozenge, when } from './shared';

interface Row { issueKey: string; approval: { chainId: number; address: string }; report?: Report }

const head = {
  cells: ['Issue', 'Chain', 'Contract', 'Status', 'Problems', 'Last checked'].map((content, i) => ({ key: `h${i}`, content })),
};

const App = () => {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    invoke('listAll')
      .then((r) => setRows(r as unknown as Row[]))
      .catch((e) => setError((e as Error).message));
  }, []);

  if (error) return <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!rows) return <Spinner />;

  // Worst first, so drift is the first thing anyone sees.
  const rank = { drift: 0, unknown: 1, ok: 2 } as const;
  const sorted = [...rows].sort((a, b) => rank[a.report?.overall ?? 'unknown'] - rank[b.report?.overall ?? 'unknown']);
  const drifted = rows.filter((r) => r.report?.overall === 'drift').length;

  return (
    <Stack space="space.200">
      <Heading size="large">Onchain release status</Heading>
      <Text>
        {rows.length === 0
          ? 'No contracts tracked yet. Open a release issue and record its contract in the Zenette panel.'
          : `${rows.length} tracked · ${drifted} drifted`}
      </Text>
      {rows.length > 0 && (
        <DynamicTable
          head={head}
          rows={sorted.map((r) => ({
            key: r.issueKey,
            cells: [
              { key: 'k', content: r.issueKey },
              { key: 'c', content: String(r.approval.chainId) },
              { key: 'a', content: `${r.approval.address.slice(0, 10)}…${r.approval.address.slice(-6)}` },
              { key: 's', content: <StatusLozenge status={r.report?.overall ?? 'unknown'} /> },
              { key: 'p', content: String(r.report?.findings.filter((f) => f.status === 'drift').length ?? 0) },
              { key: 't', content: when(r.report?.checkedAt) },
            ],
          }))}
        />
      )}
    </Stack>
  );
};

ForgeReconciler.render(<App />);
