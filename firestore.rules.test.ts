/**
 * Phase 0 Dirty Dozen security rules verification specification.
 * Intended for verification against the Firebase Firestore Rules Emulator.
 */
export interface DirtyDozenCase {
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  uid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const dirtyDozenCases: DirtyDozenCase[] = [
  {
    name: '1. Unauthenticated project create',
    path: 'projects/proj_1',
    operation: 'create',
    uid: null,
    emailVerified: false,
    payload: { id: 'proj_1', ownerId: 'attacker', name: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified email write',
    path: 'projects/proj_1',
    operation: 'create',
    uid: 'user_a',
    emailVerified: false,
    payload: { id: 'proj_1', ownerId: 'user_a', name: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Self-promotion privilege escalation on user profile',
    path: 'users/user_a',
    operation: 'update',
    uid: 'user_a',
    emailVerified: true,
    payload: { role: 'super_admin', verifiedCreator: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow field injection',
    path: 'projects/proj_1',
    operation: 'create',
    uid: 'user_a',
    emailVerified: true,
    payload: { id: 'proj_1', ownerId: 'user_a', name: 'Test', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. ID poisoning with invalid characters',
    path: 'projects/bad..id$1',
    operation: 'create',
    uid: 'user_a',
    emailVerified: true,
    payload: { id: 'bad..id$1', ownerId: 'user_a', name: 'Test' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Cross-user PII read on /users',
    path: 'users/user_b',
    operation: 'get',
    uid: 'user_a',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Reported user attempting to read confidential report',
    path: 'reports/rep_1',
    operation: 'get',
    uid: 'reported_user_b',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Client-forged timestamp',
    path: 'projects/proj_1',
    operation: 'create',
    uid: 'user_a',
    emailVerified: true,
    payload: { id: 'proj_1', ownerId: 'user_a', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Immutable audit log tampering',
    path: 'audit_logs/log_1',
    operation: 'delete',
    uid: 'admin_a',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Cross-owner panel injection',
    path: 'projects/user_b_proj/panels/panel_1',
    operation: 'create',
    uid: 'user_a',
    emailVerified: true,
    payload: { id: 'panel_1', ownerId: 'user_a', projectId: 'user_b_proj' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Tag array exhaustion / wrong element type',
    path: 'projects/proj_1',
    operation: 'create',
    uid: 'user_a',
    emailVerified: true,
    payload: { id: 'proj_1', ownerId: 'user_a', tags: [12345] },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unscoped private collection list query',
    path: 'reports',
    operation: 'list',
    uid: 'user_a',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
];
