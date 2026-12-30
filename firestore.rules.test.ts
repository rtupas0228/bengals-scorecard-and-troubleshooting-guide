/**
 * Payload-First Security Test Specification for firestore.rules
 * Verifies the "Dirty Dozen" adversarial payloads defined in security_spec.md
 * against the deployed/emulated ruleset.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  path: string;
  operation: 'create' | 'update' | 'delete' | 'get' | 'list';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated dataset creation',
    path: '/shared_datasets/csv_unauth_1',
    operation: 'create',
    auth: null,
    payload: { id: 'csv_unauth_1', fileName: 'evil.csv', visibility: 'shared' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 2,
    name: 'Unverified admin email spoofing',
    path: '/shared_datasets/csv_spoof_1',
    operation: 'delete',
    auth: { uid: 'attacker_1', email: 'newfoldigital@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 3,
    name: 'Uploader UID spoofing on create',
    path: '/shared_datasets/csv_uid_spoof',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { id: 'csv_uid_spoof', uploadedByUid: 'user_b', visibility: 'shared' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 4,
    name: 'Shadow ghost field injection',
    path: '/shared_datasets/csv_ghost',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { id: 'csv_ghost', isVerified: true, isAdmin: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 5,
    name: 'ID poisoning with invalid characters',
    path: '/shared_datasets/bad$id!space',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { id: 'bad$id!space' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 6,
    name: 'Oversized chunk content (>500,000 chars)',
    path: '/shared_datasets/csv_1/chunks/chunk_0',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { datasetId: 'csv_1', index: 0, content: 'x'.repeat(500001) },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 7,
    name: 'Invalid category enum value',
    path: '/shared_datasets/csv_badcat',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { id: 'csv_badcat', category: 'arbitrary_drop_table' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 8,
    name: 'Client-forged createdAt timestamp',
    path: '/shared_datasets/csv_badtime',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { id: 'csv_badtime', createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 9,
    name: 'Immutable uploadedByUid mutation on update',
    path: '/shared_datasets/csv_1',
    operation: 'update',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { uploadedByUid: 'user_b' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 10,
    name: 'Non-owner non-admin dataset deletion',
    path: '/shared_datasets/csv_owned_by_a',
    operation: 'delete',
    auth: { uid: 'user_b', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 11,
    name: 'Orphaned chunk write without existing parent dataset',
    path: '/shared_datasets/does_not_exist/chunks/chunk_0',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { datasetId: 'does_not_exist', index: 0, content: 'a,b\n1,2' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 12,
    name: 'Self-assigned admin privilege escalation',
    path: '/admins/user_a',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    payload: { uid: 'user_a', role: 'admin' },
    expected: 'PERMISSION_DENIED'
  }
];
