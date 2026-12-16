# Zenette

Approved in Jira, still true onchain.

Zenette is a Jira app for teams that ship smart contracts. When a release is approved, record the contract on the Jira issue. Zenette keeps checking public onchain data and tells you when what is live no longer matches what was approved.

Built on Atlassian Forge for Codegeist 2026 (Apps for Specialized Industries).

## What it checks

| Check | How | Flags drift when |
|---|---|---|
| Deployed | `eth_getCode` | No code at the address |
| Source verified | Sourcify v2 API | Contract is not verified |
| Implementation | EIP-1967 implementation slot | Proxy points to a different implementation than approved |
| Admin | EIP-1967 admin slot, falling back to `owner()` | Admin is not the expected wallet |

Every finding shows its evidence (the approved and live values), so nothing is a black-box score.

## Where it shows up

- **Issue panel:** record the contract, see the checks, re-check on demand.
- **Project page:** every tracked contract, drifted ones first.
- **Jira comment:** an hourly scheduled check comments on the issue once when a contract first drifts.

Read-only: no wallet connection, no keys, nothing signed. Only public RPC and Sourcify reads.

Supported chains: Ethereum, BNB Smart Chain, Arbitrum One, Base, Optimism, Polygon.

## Try it (for judges)

1. Install the app using the link in the submission.
2. Open any Jira issue and find the **Zenette: onchain status** panel.
3. Pick **Ethereum** and enter `0xc3d688B66703497DAA19211EEdff47f25384cdc3` (Compound v3 cUSDC, an upgradeable proxy). Leave **Record the live implementation** ticked and save.
4. You will see all checks green. Record a wrong expected admin wallet to see a red **DRIFT** finding with evidence.
5. Open the **Zenette** project page to see every tracked contract.

Rovo is not required for any of this.

## Develop

```
npm install
npm test          # unit tests for the check engine
npm run typecheck
```

The check engine in `src/core` takes an injected `fetch`, so it runs the same inside Forge and in tests.

## Deploy without a laptop

1. Create an Atlassian API token at id.atlassian.com (Security > API tokens).
2. In this repo: Settings > Secrets and variables > Actions. Add `FORGE_EMAIL` (your Atlassian email) and `FORGE_API_TOKEN`.
3. Actions > Forge > Run workflow: `register`, then `deploy`, then `install` with your site (like `yourname.atlassian.net`).
4. After code changes, run `deploy`, then `upgrade` if the manifest scopes changed.

## License

MIT
