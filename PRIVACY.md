# Zenette privacy policy

Zenette is a read-only Jira app that compares a smart contract approved in a Jira issue with what is live onchain.

**What it stores.** For each tracked issue: the issue key, the chain, the contract address, an optional expected admin address, an optional approved implementation address, timestamps, and the latest check result. This is kept in Atlassian Forge hosted storage for your site.

**Personal data.** Zenette does not store names, emails, or Atlassian account IDs, and it does not copy Jira issue content. It does not use cookies or analytics.

**What it sends out.** Only public contract addresses are sent, to public blockchain RPC nodes (publicnode.com) and to the Sourcify verification service (sourcify.dev). No Jira data, user data, keys, or wallet connections are involved.

**Permissions.** It reads issues and posts a comment on an issue when drift is detected (`read:jira-work`, `write:jira-work`) and uses app storage (`storage:app`).

**Deletion.** "Stop tracking" in the issue panel deletes that issue's record. Uninstalling the app removes its stored data from your site.

**Contact.** beautybenedictm@gmail.com
