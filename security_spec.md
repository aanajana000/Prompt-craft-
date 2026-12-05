# PromptCraft Firestore Security Specification

## 1. Data Invariants

1. **Identity Isolation**: Every user profile (`/users/{uid}`) and every user-owned subcollection (`saved_prompts`, `history`, `favorites`, `folders`) is strictly scoped to `request.auth.uid == uid`, with verified email (`request.auth.token.email_verified == true`) required for writes.
2. **Privilege Escalation Prevention**: Users can never set `role != 'user'` or `status != 'active'` when creating `/users/{uid}`, and can never modify `role` or `status` on update. Admin access is determined strictly by server-trusted bootstrapped admin email (`email_verified == true`) or membership in `/admin_roles/{uid}`.
3. **Master Gate Parent Check**: Subcollection creates and updates under `/users/{uid}/*` require the parent user document `/users/{uid}` to exist.
4. **Immutable Temporal & Ownership Fields**: `createdAt`, `uid`, `ownerId`, and `reporterUid` are immutable after document creation. All `createdAt` / `updatedAt` timestamps on write must strictly equal `request.time`.
5. **Strict Key & Size Boundaries**: Every write validates required and allowed keys via `hasAll` / `hasOnly` (create) and `affectedKeys().hasOnly(...)` (update). Every string and array enforces explicit maximum lengths to prevent resource exhaustion.
6. **Public vs Draft Separation**: Unpublished templates (`published == false`) are unreadable by non-admin users. Private site settings and audit logs are strictly admin-only.
7. **Immutable Audit Trail**: Documents in `/audit_logs/{logId}` can only be created by verified admins and can never be updated or deleted.
8. **Terminal Report State Locking**: Once a report reaches `status == 'resolved'`, further status mutations are blocked unless overridden by admin deletion/recreation policy.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Self-Admin Registration**: Creating `/users/{uid}` with `role: "admin"` as a regular user -> `PERMISSION_DENIED`.
2. **Role Elevation Update**: Updating `/users/{uid}` with `{ role: "admin" }` as the document owner -> `PERMISSION_DENIED`.
3. **Cross-User PII Read**: Reading `/users/{otherUid}` as a signed-in non-admin user -> `PERMISSION_DENIED`.
4. **Shadow Ghost Field Injection**: Creating `/users/{uid}/saved_prompts/{id}` with an unlisted key `isVerified: true` -> `PERMISSION_DENIED`.
5. **Owner Spoofing**: Creating `/users/{uid}/saved_prompts/{id}` with `ownerId: "victim-uid"` -> `PERMISSION_DENIED`.
6. **Timestamp Forgery**: Creating a saved prompt with client-supplied `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Attempting to write `/users/{uid}/folders/invalid$id..with..dots` or a 300-character ID -> `PERMISSION_DENIED`.
8. **Unverified Admin Email Spoof**: Accessing `/admin_roles/{uid}` with matching email when `email_verified` is `false` -> `PERMISSION_DENIED`.
9. **Draft Template Leakage**: Reading `/templates/{draftId}` where `published == false` as a guest or standard user -> `PERMISSION_DENIED`.
10. **Audit Log Tampering**: Updating or deleting `/audit_logs/{logId}` even as an admin -> `PERMISSION_DENIED`.
11. **Oversized Array / String Exhaustion**: Writing a saved prompt with 25 tags (limit is 15) or a 100KB `promptText` (limit is 25,000 chars) -> `PERMISSION_DENIED`.
12. **Unscoped List Scraping**: Querying `/generated_prompts` without filtering `ownerId == request.auth.uid` as a non-admin -> `PERMISSION_DENIED`.
