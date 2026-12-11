# Major Nations France 2027 — Firestore Security Specification

## 1. Data Invariants
1. **Admin-Only Global Grid Visibility**: Registered countries at `/teams/{countryCode}` MUST NEVER be publicly readable or listable. Only the verified race organizer (`isAdmin()`) may list all registered countries; captains may read/list ONLY their own registration (`ownerId == request.auth.uid`).
2. **Split Collection PII Isolation**: All driver PII (real names, WhatsApp numbers, Instagram handles, captain email) resides exclusively in `/teams/{countryCode}/private/roster` and is readable/writable solely by the team's `ownerId` or a verified race organizer (`isAdmin()`).
3. **Roster Bounds (4 to 6 Drivers)**: Both `/teams/{countryCode}` (`driverGamertags`, `driverCount`) and `/teams/{countryCode}/private/roster` (`drivers`) MUST enforce a minimum of 4 and a maximum of 6 drivers on both `create` and `update`.
4. **Atomic Dual-Document Creation**: Creating `/teams/{countryCode}` MUST atomically create `/teams/{countryCode}/private/roster` in the same batch (`existsAfter`), and vice versa (`getAfter` verifies matching `ownerId`).
5. **Immutable Ownership & Timestamps**: `ownerId`, `countryCode`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` MUST equal `request.time`.
6. **Verified Accounts & Anti-Escalation**: All reads and writes on `/teams` require `request.auth != null && request.auth.token.email_verified == true`. Captains cannot self-approve `status` (locked to `'em_analise'` on create; status moderation restricted to `isAdmin()`).

## 2. The "Dirty Dozen" Attack Payloads (All MUST Return PERMISSION_DENIED)
1. **Unauthenticated Grid Enumeration**: Anonymous visitor attempting `list` or `get` on `/teams`.
2. **Cross-Captain Grid Snooping**: Signed-in Captain B attempting `get` or `list` on Captain A's `/teams/BR`.
3. **Shadow Field Injection on Create**: `/teams/FR` with an extra ghost field `{ "isVerified": true }`.
4. **Self-Approval Status Escalation**: Non-admin captain creating `/teams/FR` with `{ "status": "confirmada" }`.
5. **Under-Minimum Roster (< 4 drivers)**: `/teams/FR` with `driverGamertags` of length 3 and `driverCount: 3`.
6. **Over-Maximum Roster (> 6 drivers)**: `/teams/FR` with `driverGamertags` of length 7 and `driverCount: 7`.
7. **Identity Spoofing on Create**: User A setting `ownerId: "user-B"` on `/teams/FR`.
8. **Client Timestamp Forgery**: Setting `createdAt` to a client-chosen past timestamp instead of `request.time`.
9. **ID Poisoning / Path Traversal**: Attempting to create `/teams/INVALID_1KB_COUNTRY_CODE_STRING`.
10. **Orphaned Public Write (Missing Private Roster)**: Creating `/teams/FR` without atomically creating `/teams/FR/private/roster`.
11. **PII Blanket Read by Non-Owner**: Authenticated User B attempting `get` or `list` on `/teams/FR/private/roster` owned by User A.
12. **Email Spoofing Admin Bypass**: Unverified token (`email_verified: false`) matching organizer email attempting to list `/teams` or update `status`.
