---
name: user-data-safety
description: Which changes can make user data unreachable or lost, and the rules for schema changes
keywords: [schema, migration, data loss, append-only, evolu, opfs, eviction, domain, appName, relay, backup, recovery]
updated: 2026-12-28
---

### Rule / Fact
- After release, `src/client/evolu/schema.ts` is append-only: add tables and columns, never rename, remove, or change a type.
- A rename or removal does not delete data. Evolu keeps the old column, and the app stops reading it.
- `catalog.sqlite` holds no user data. The server can build it again from the film sources.
- User data exists in two places: the browser (OPFS) and the `evolu-relay-data` volume. The recovery phrase is the only key to the relay copy.

### Why
- Evolu 8.30 `ensureSqliteSchema` only creates tables and columns. It drops only indexes. Data for unknown columns waits in `evolu_message_quarantine`.
- The Evolu docs forbid renames, removals, and type changes: https://www.evolu.dev/docs/migrations
- Browsers can evict all data of an origin. Then `createFirstAppOwner` opens a new empty profile without a warning.

### How to apply
- Never change these: `appName` "Filmai", the site domain, the fixed row ids and the `create*Id` formulas, the `filmai-recovery` type, and version 1 parsing.
- To replace a column, add a new one, and read the old one as a fallback.
- A new domain is a new origin. Users need the recovery phrase there.

Related: [[evolu-pitfalls]], [[device-pairing]]
