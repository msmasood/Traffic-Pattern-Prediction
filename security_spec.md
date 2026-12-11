# FlowTact Islamabad — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: `users/{userId}` contains user email and commute location metadata; ONLY the authenticated verified owner (`request.auth.uid == userId`) or a verified admin may `get`, `create`, or `update` it. Blanket `list` on `users` is strictly forbidden.
2. **Master Gate on Subcollections**: `users/{userId}/savedRoutes/{routeId}` requires parent `users/{userId}` to exist and belong to `request.auth.uid`.
3. **Strict Identity & Immutability**: `uid`, `ownerId`, `authorUid`, and `createdAt` must match `request.auth.uid` / `request.time` on creation and can never be mutated on update.
4. **No Self-Assigned Admin Privileges**: Users may select UI `persona` (`"commuter"` or `"analyst"`), never an admin role. Admin verification uses `/admins/{uid}` or the bootstrapped verified owner email.
5. **Terminal State Locking**: Once a `TrafficIncident` reaches `status == "cleared"`, non-admins cannot reopen or alter it.
6. **Atomic Upvotes (No Unbounded Arrays)**: Upvoting an incident requires an atomic batch creating `incidents/{incidentId}/upvotes/{voterUid}` and incrementing `incidents/{incidentId}.upvotes` by exactly `+1`.
7. **Strict Key & Size Enforcement**: Every write checks `hasAll` + `hasOnly` (on create) or `affectedKeys().hasOnly(...)` (on update), plus `.size()` limits on all strings and valid Islamabad coordinate bounds.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Unauthenticated Read of Private Profile**: `GET /users/userA` with `auth == null`.
2. **Cross-User PII Leak**: `GET /users/userA` authenticated as `userB`.
3. **Blanket User List Scraping**: `LIST /users` authenticated as `userA`.
4. **Shadow Field Injection (Ghost Admin)**: `CREATE /users/userA` with valid fields plus `"isAdmin": true`.
5. **Email Spoofing Attack**: `CREATE /users/userA` where `auth.token.email == "smasoodpk@gmail.com"` but `email_verified == false`.
6. **ID Poisoning Attack**: `CREATE /incidents/<150-char-invalid-$id>` violating `^[a-zA-Z0-9_\-]+$` and `<= 128`.
7. **Client Timestamp Forgery**: `CREATE /incidents/inc1` with `createdAt` backdated 1 hour (`!= request.time`).
8. **Identity Spoofing on Incident**: `CREATE /incidents/inc2` as `userA` with `authorUid: "userB"`.
9. **Orphaned SavedRoute Write**: `CREATE /users/userA/savedRoutes/r1` when parent `/users/userA` does not exist.
10. **Non-Atomic Upvote Inflation**: `UPDATE /incidents/inc1` setting `upvotes: existing.upvotes + 5` without creating `incidents/inc1/upvotes/{uid}`.
11. **Terminal State Reopening**: `UPDATE /incidents/clearedInc` as non-admin changing `status: "cleared"` back to `"active"`.
12. **Value Poisoning on Whitelisted Update Field**: `UPDATE /users/userA` setting `homeSector` to a 500-char string (exceeding `maxLength: 80`).
