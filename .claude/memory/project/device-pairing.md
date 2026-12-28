---
name: device-pairing
description: Why the QR code for a new device uses a one-time server code instead of the secret in the URL
keywords: [pairing, qr, recovery, restore, safe browsing, mnemonic, privacy, invite]
source: user, 2026-12-28
updated: 2026-12-28
---

### Rule / Fact
- The recovery QR code holds only `/settings?pair=<code>`. The server keeps the plain recovery phrases in memory, for one read or 2 minutes.
- No database or disk storage for pairings.

### Why
Chrome Safe Browsing on mobile flagged the long base64 `#restore=` URL as dangerous.

### How to apply
- Run one instance of `app`. A second instance does not know the codes of the first.
- Never load a pairing through React Query: its cache is saved in IndexedDB.
- The app still reads old `#restore=` links, because people can have a saved QR code.
- Family invites still use a base64 `#join=` link.

Related: [[evolu-pitfalls]]
