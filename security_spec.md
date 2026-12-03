# AUVERSE Studio Security Specification (Phase 0)

## 1. Data Invariants
1. **User Profile Isolation**: `/users/{userId}` contains PII (`email`) and may only be read or written by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **Project Ownership**: Every `/projects/{projectId}` document must have `ownerId == request.auth.uid`, which is immutable after creation.
3. **Subcollection Master Gate**: Every `/projects/{projectId}/panels/{panelId}`, `/characters/{characterId}`, and `/versions/{versionId}` document requires parent `/projects/{projectId}` to exist with `ownerId == request.auth.uid` on single-document operations (`get`, `create`, `update`, `delete`), and validates `resource.data.ownerId == request.auth.uid && resource.data.projectId == projectId` on `list`.
4. **Strict Field Allowlisting & Size Bounds**: Every collection uses a standalone `isValid[Entity]` helper checking `keys().hasAll(...)`, `keys().hasOnly(...)`, type checks, string `.size()` limits, bounded arrays (`<= 10` tags, `<= 30` relationships), and `isValidId()` regex validation on document IDs.
5. **Temporal Integrity**: `createdAt == request.time` on create (immutable thereafter) and `updatedAt == request.time` on create and update.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Project Create**: `{ id: "p1", ownerId: "attacker", name: "Steal", ... }` with `auth == null`.
2. **Unverified Email Write**: Same valid payload with `auth.token.email_verified == false`.
3. **Identity Spoofing on Project Create**: Signed in as `userA`, payload has `ownerId: "userB"`.
4. **Shadow Field Injection**: Project create includes undocumented ghost field `isVerified: true` or `role: "admin"`.
5. **ID Poisoning**: Document ID `projectId` is 200 characters or contains `../evil`.
6. **PII Cross-User Read**: `userA` attempts `get` on `/users/userB`.
7. **Owner Mutation on Update**: `userA` updates `/projects/p1` trying to change `ownerId` to `userB`.
8. **Timestamp Spoofing**: Client sends `createdAt: Timestamp(2020-01-01)` instead of `request.time`.
9. **Orphaned Panel Write**: `userA` creates `/projects/nonexistent/panels/pan1`.
10. **Cross-Owner Panel Hijack**: `userA` creates `/projects/userB_project/panels/pan1` with `ownerId: "userA"`.
11. **Array Exhaustion**: `tags` array contains 11+ items or non-string element `[123]`.
12. **Blanket List Query**: `userA` runs unconstrained `collection(db, "projects")` query without `where("ownerId", "==", "userA")`.
