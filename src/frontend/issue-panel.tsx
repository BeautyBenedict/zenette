import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Button, Checkbox, Heading, Inline, SectionMessage, Select, Spinner, Stack, Text, Textfield,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import type { Report } from '../core/types';
import { FindingRow, StatusLozenge, when } from './shared';

interface State {
  chains: { id: number; name: string }[];
  record: { approval: { chainId: number; address: string; expectedAdmin?: string; approvedImplementation?: string; approvedAt: string }; report?: Report } | null;
}

const App = () => {
  const [state, setState] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const [chainId, setChainId] = useState<number | null>(null);
  const [address, setAddress] = useState('');
  const [admin, setAdmin] = useState('');
  const [capture, setCapture] = useState(true);

  const load = async () => {
    try {
      setState((await invoke('getState')) as unknown as State);
    } catch (e) {
      setError((e as Error).message);
    }
  };
  useEffect(() => { void load(); }, []);

  const run = async (fn: string, payload?: object) => {
    setBusy(true);
    setError(null);
    try {
      await invoke(fn, payload);
      setEditing(false);
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!state) return error ? <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage> : <Spinner />;

  const rec = state.record;
  const options = state.chains.map((c) => ({ label: c.name, value: c.id }));

  if (rec && !editing) {
    const r = rec.report;
    const chain = state.chains.find((c) => c.id === rec.approval.chainId)?.name ?? `Chain ${rec.approval.chainId}`;
    return (
      <Stack space="space.150">
        {error && <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>}
        <Inline space="space.100" alignBlock="center">
          {r && <StatusLozenge status={r.overall} />}
          <Text>{chain} · {rec.approval.address}</Text>
        </Inline>
        <Text>Approved {when(rec.approval.approvedAt)} · last checked {when(r?.checkedAt)}</Text>
        {r?.overall === 'drift' && (
          <SectionMessage appearance="warning" title="What is live no longer matches what was approved">
            <Text>Review the red items below before this release is relied on.</Text>
          </SectionMessage>
        )}
        {r?.findings.map((f, i) => <FindingRow key={i} f={f} />)}
        <Inline space="space.100">
          <Button appearance="primary" isDisabled={busy} onClick={() => run('recheck')}>Re-check now</Button>
          <Button isDisabled={busy} onClick={() => setEditing(true)}>Edit approval</Button>
          <Button appearance="subtle" isDisabled={busy} onClick={() => run('remove')}>Stop tracking</Button>
        </Inline>
      </Stack>
    );
  }

  return (
    <Stack space="space.150">
      <Heading size="small">Record the approved contract</Heading>
      <Text>Zenette will keep checking this contract against public onchain data. Read-only: no wallet needed.</Text>
      {error && <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>}
      <Select
        placeholder="Chain"
        options={options}
        defaultValue={rec ? options.find((o) => o.value === rec.approval.chainId) : undefined}
        onChange={(o: any) => setChainId(o.value)}
      />
      <Textfield placeholder="Contract address (the proxy, if upgradeable) 0x…" defaultValue={rec?.approval.address} onChange={(e: any) => setAddress(e.target.value)} />
      <Textfield placeholder="Expected admin / owner wallet 0x… (optional)" defaultValue={rec?.approval.expectedAdmin} onChange={(e: any) => setAdmin(e.target.value)} />
      <Checkbox label="Record the live implementation as the approved one" isChecked={capture} onChange={(e: any) => setCapture(e.target.checked)} />
      <Inline space="space.100">
        <Button
          appearance="primary"
          isDisabled={busy || !(chainId ?? rec?.approval.chainId) || !(address || rec?.approval.address)}
          onClick={() =>
            run('save', {
              chainId: chainId ?? rec?.approval.chainId,
              address: address || rec?.approval.address,
              expectedAdmin: admin || rec?.approval.expectedAdmin,
              captureCurrent: capture,
            })
          }
        >
          {busy ? 'Checking…' : 'Save and check'}
        </Button>
        {rec && <Button onClick={() => setEditing(false)}>Cancel</Button>}
      </Inline>
    </Stack>
  );
};

ForgeReconciler.render(<App />);
