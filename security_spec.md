# AUVERSE Studio Security Specification (Phase 0)

## 1. Data Invariants
1. **PII Isolation (Split Collection)**: `/users/{userId}` stores private PII (`email`, `loginHistory`, `devices`, `customPermissions`) and is strictly readable only by `isOwner(userId)` or `isStaff()`. Non-PII public creator metadata lives in `/public_profiles/{userId}`.
2. **Confidential Reports & Internal Notes**: `/reports/{reportId}` is strictly readable only by `isStaff()` or `resource.data.reporterId == request.auth.uid`; reported users can never view reporter identity. Private staff notes live in `/reports/{reportId}/notes/{noteId}` and `/warnings/{warningId}/internal/{noteId}` readable exclusively by `isStaff()`.
3. **Role-Based Access Control (RBAC)**: Users cannot elevate their own `role`, `owner`, `super_admin`, `admin`, `moderator`, `verifiedCreator`, `status`, `permissions`, `customPermissions`, restriction flags (`suspendedUntil`, `banType`, `banReason`, `appealEligible`, `warningCount`, `reportCount`, `publishingRestricted`, `commentingRestricted`, `messagingRestricted`, `shadowBanned`, `sessionEpoch`), or admin-only Staff Settings (`staffStatus`, `staffStatusBadge`, `customAdminBanner`, `staffBanner`, `verifiedAdminBadge`, `roleBadge`, `ownerBadge`, `moderatorBadge`, `staffAccentColor`, `staffDepartment`, `department`, `staffDescription`, `staffRoleTitle`, `staffSignature`) on `/users/{userId}` or `/public_profiles/{userId}`. Only Owner/Super Admin/Admin (`isAdmin()`) or invited emails (`admin_invites`) may assign staff roles, and `ownerBadge` / `'owner'` role are exclusively restricted to verified owner accounts (`isOwnerAccount()`).
4. **Project Ownership & Subcollection Master Gate**: Every `/projects/{projectId}` document must have `ownerId == request.auth.uid`. Every subcollection (`/panels`, `/characters`, `/versions`) verifies parent project ownership on single-document operations and `resource.data.ownerId == request.auth.uid` on `list`.
5. **Immutable Audit Trail**: `/audit_logs/{logId}` allows `create` by `isStaff()` with `actorId == request.auth.uid`, and forbids all `update` and `delete` (`if false`).
6. **Strict Field Allowlisting, Size Bounds, & Temporal Integrity**: Every collection uses a standalone `isValid[Entity]()` helper enforcing `keys().hasAll(...)`, `keys().hasOnly(...)`, `.size()` bounds, `isValidId()` regex guards, `createdAt == request.time`, and `updatedAt == request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Project Create**: `{ id: "p1", ownerId: "attacker", name: "Steal" }` with `auth == null`.
2. **Unverified Email Write**: Valid payload with `auth.token.email_verified == false`.
3. **Self-Promotion Privilege Escalation**: Regular user updates `/users/userA` setting `role: "super_admin"` or `verifiedCreator: true`.
4. **Shadow Field Injection**: Project or AU create includes undocumented ghost field `shadowAdmin: true`.
5. **ID Poisoning**: Document ID is 200 characters or contains `../evil`.
6. **PII Cross-User Read**: `userA` attempts `get` on `/users/userB`.
7. **Reporter Identity Leak**: Reported `userB` attempts `get` or `list` on `/reports` or `/reports/rep_1` filed by `userA`.
8. **Timestamp Spoofing**: Client sends `createdAt: Timestamp(2020-01-01)` instead of `request.time`.
9. **Audit Log Tampering**: Staff or user attempts `update` or `delete` on `/audit_logs/log_1`.
10. **Cross-Owner Panel Hijack**: `userA` creates `/projects/userB_project/panels/pan1` with `ownerId: "userA"`.
11. **Array Exhaustion**: `tags` array contains 11+ items or non-string element `[123]`.
12. **Blanket Private List Query**: `userA` runs unconstrained `collection(db, "reports")` or `collection(db, "users")` query.
13. **Cross-User Profile Overwrite**: `userA` attempts `update` on `/public_profiles/userB` or `/users/userB`.
14. **Admin-Only Staff Field Injection**: Normal user or moderator updates `/public_profiles/userA` with `verifiedAdminBadge: true`, `staffRoleTitle: "Lead Admin"`, or `ownerBadge: true`.
15. **Non-Owner OwnerBadge Spoof**: Non-owner admin attempts `update` on `/public_profiles/adminA` setting `ownerBadge: true`.
16. **Restriction & Moderation Bypass on /users**: Regular user updates `/users/userA` trying to clear `shadowBanned: false`, `publishingRestricted: false`, `warningCount: 0`, or grant `permissions` / `admin: true`.
17. **Protected Staff Field Injection on /users**: Normal user updates `/users/userA` with `staffBanner`, `staffStatusBadge`, `department`, or `sessionEpoch`.
