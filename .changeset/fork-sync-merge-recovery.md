---
"@rnx-kit/fork-sync": patch
---

Report `ai-merge` validation, fallback and staging failures instead of signaling
success to Git. Stop syncs on Git errors, retain paused merges for retry, and
remember the target of `--branch` when continuing a sync.
