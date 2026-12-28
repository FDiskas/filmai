---
name: device-pairing
description: Why recovery QR codes and family invites use short server codes instead of a secret in the URL
keywords: [pairing, qr, recovery, restore, safe browsing, mnemonic, privacy, invite, family, short link]
source: user, 2026-12-28
updated: 2026-12-28
---

### Rule / Fact
- The recovery QR code holds only `/settings?pair=<code>`: 6 characters, 2 minutes, one read.
- A family invite is only `/family?invite=<code>`: 12 characters, 24 hours, deleted when the person joins.
- The server keeps both secrets unencrypted, in memory only. No database or disk storage.

### Why
- Chrome Safe Browsing on mobile flagged the long base64 `#restore=` URL as dangerous. Invites had the same kind of URL.
- The user chose 24 hours for invites, because people open a copied link hours later. The accepted cost: a deploy breaks open invites.
- Reading an invite does not delete it, because a person can answer "Not now" or must leave another family first.

### How to apply
- Run one instance of `app`. A second instance does not know the codes of the first.
- Never load these secrets through React Query: its cache is saved in IndexedDB.
- Keep reading the old `#restore=` and `#join=` links, because people can have saved ones.

Related: [[evolu-pitfalls]], [[user-data-safety]]
