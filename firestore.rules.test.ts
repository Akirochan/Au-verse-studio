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
    name: '3. Identity spoofing on project create',
    path: 'projects/proj_1',
    operation: 'create',
    uid: 'user_a',
    emailVerified: true,
    payload: { id: 'proj_1', ownerId: 'user_b', name: 'Spoofed' },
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
    name: '6. Cross-user PII read',
    path: 'users/user_b',
    operation: 'get',
    uid: 'user_a',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. OwnerId mutation on update',
    path: 'projects/proj_1',
    operation: 'update',
    uid: 'user_a',
    emailVerified: true,
    payload: { ownerId: 'user_b' },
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
    name: '9. Orphaned panel creation',
    path: 'projects/missing_proj/panels/panel_1',
    operation: 'create',
    uid: 'user_a',
    emailVerified: true,
    payload: { id: 'panel_1', ownerId: 'user_a', projectId: 'missing_proj' },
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
    name: '12. Unscoped collection list query',
    path: 'projects',
    operation: 'list',
    uid: 'user_a',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
];
