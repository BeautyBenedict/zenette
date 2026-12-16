import React from 'react';
import { Inline, Lozenge, Stack, Text, Code } from '@forge/react';
import type { Finding, Status } from '../core/types';

export const appearance = (s: Status) => (s === 'ok' ? 'success' : s === 'drift' ? 'removed' : 'default');
export const label = (s: Status) => (s === 'ok' ? 'MATCHES' : s === 'drift' ? 'DRIFT' : 'UNKNOWN');

export const StatusLozenge = ({ status }: { status: Status }) => (
  <Lozenge appearance={appearance(status)} isBold>
    {label(status)}
  </Lozenge>
);

export const FindingRow = ({ f }: { f: Finding }) => (
  <Stack space="space.050">
    <Inline space="space.100" alignBlock="center">
      <StatusLozenge status={f.status} />
      <Text weight="bold">{f.title}</Text>
    </Inline>
    <Text>{f.detail}</Text>
    {Object.entries(f.evidence).map(([k, v]) => (
      <Inline key={k} space="space.100">
        <Text>{k}:</Text>
        <Code>{v}</Code>
      </Inline>
    ))}
  </Stack>
);

export const when = (iso?: string) => (iso ? new Date(iso).toLocaleString() : '—');
