---
name: evolu-pitfalls
description: Limits of Evolu 8.30 and its tooling that shaped the family workspace, the build, and bun dev
keywords: [evolu, SharedReadonlyOwner, relay, windows, bun, worker, wasm, revoke]
updated: 2026-12-28
---

### Rule / Fact
- A `SharedReadonlyOwner` never receives data (`TODO: Allow to sync SharedReadonlyOwner` in `Protocol.ts`). All members hold the full `SharedOwner`; roles are rows that the app enforces.
- A write key cannot be revoked or rotated. A removed member keeps the old secret.
- The Bun bundler does not emit Evolu's workers or SQLite WASM. `scripts/build-client.ts` puts them in `/assets/evolu-<content hash>/` and rewrites the worker URLs in `Evolu.js`.
- Never give the workers a fixed URL. Evolu tells builds apart by the URL of the SharedWorker ("Builds" in `Shared.ts`), so a new page could join a worker of an old build.
- `@evolu/relay` has no SQLite binary for Windows. `bun dev` runs the relay in Docker.

### Why
Measured with three browser users and a local relay: the writer synced, the read-only owner stayed empty.

### How to apply
- The skeleton without the header means that Evolu or the first family queries did not finish. Read "Database locks" and "Caches" in the error card.
- After an Evolu upgrade, check the `TODO` again before you change the rights model.
- `evolu.deleteOwner` drops changes that are not synced yet. Do not call it right after a member leaves.
- Never share the AppOwner id with other people. Use `createFamilyMemberId`.

Related: [[spec-conflict-decisions]]
