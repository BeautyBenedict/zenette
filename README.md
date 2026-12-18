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

Demo video (1:10): https://youtu.be/Nm4iubhZvMc

1. [Install Zenette on your Jira site](https://developer.atlassian.com/console/install/24e238fc-c763-4562-a439-114bcb9d40a4?signature=AYABePtCavt%2F6MyVsOyMxiNIzlMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBcxyQXB9AbrA3%2B2uvgG1qfQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDIaxNcQ7lENBqW5guwIBEIA7hqq9yxS6Tdz9CHWFi2ZL51jXZZCA1lVoukinRWpnRykKJUksh8vfqD8JxNOdr2fIlWv47%2FTvxTLKZa0AB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgEfMTVQJVqFwrLSsv8%2FxXMPAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMDLr5kpt5Azaue0VGAgEQgDtAuNQV8zp2Dqk5uzp9qKOsCeOam3IWVM1ak56xS94MiDK8WZzH8%2BfJvc3V5%2FBrvKnsao4zsGM4fmnmPgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAQOu%2BIFu1LXoofAEOz%2BJsaYAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy8GmaEivQoInIj2U8CARCAOzPnwaFDchlCHTVJeYoUOcKWmEx%2BoSOojsnNdVjLWS8gbnBVwO06Dfhj1WUSlF6ARgyxuriBhE9G288GAgAAAAAMAAAQAAAAAAAAAAAAAAAAAIwTdz3vg0F%2Fb0nr2Rjmql7%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJOMyQy%2BRvXS%2Fw9YUeePUgEi6g%2B1V0XunHiwED%2BiZWxJbNelgeua23B%2BfjOlVFYCNU%2FqvkClhvZcTumCIOe6eQX5dM%3D&product=jira) (you need to be a site admin; free Jira works).
2. Open any Jira issue. In the right column, under **Apps**, open **Zenette: onchain status**.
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
