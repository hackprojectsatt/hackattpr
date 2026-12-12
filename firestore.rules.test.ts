/**
 * Dirty Dozen Security Rules Test Specification (Emulator / Rules Unit Test)
 * Verifies that all 12 adversarial payloads are rejected with PERMISSION_DENIED.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  description: string;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Shadow Admin Field on User Create',
    collectionPath: '/users/attacker',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Rejects unexpected role/isAdmin shadow fields via keys().hasOnly().',
  },
  {
    id: 2,
    name: 'Self-Verifying Organization on Create',
    collectionPath: '/organizations/org_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Non-admin cannot create an organization with verificationStatus == verified.',
  },
  {
    id: 3,
    name: 'Escalating Verification Status on Update',
    collectionPath: '/organizations/org_legit',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Organization owner cannot modify verificationStatus or isDemo.',
  },
  {
    id: 4,
    name: 'Cross-User Student Profile Read',
    collectionPath: '/studentProfiles/victim_uid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    description: 'Only profile owner or verified admin can read student PII/profile.',
  },
  {
    id: 5,
    name: 'PII Leak via Private Subcollection',
    collectionPath: '/users/victim_uid/private/info',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    description: 'Strict isolation on /users/{userId}/private/{docId}.',
  },
  {
    id: 6,
    name: 'Spoofed Roadmap Ownership',
    collectionPath: '/roadmaps/rm_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Requires incoming().ownerId == request.auth.uid.',
  },
  {
    id: 7,
    name: 'Orphaned Milestone Injection',
    collectionPath: '/roadmaps/missing_parent/milestones/m1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Master Gate verifies parent roadmap exists and belongs to caller.',
  },
  {
    id: 8,
    name: 'Cross-Tenant Milestone Mutation',
    collectionPath: '/roadmaps/victim_rm/milestones/m1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Parent roadmap owner check blocks updates by non-owners.',
  },
  {
    id: 9,
    name: 'Path ID Poisoning',
    collectionPath: '/organizations/' + 'x'.repeat(160),
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'isValidId() enforces <= 128 chars and ^[a-zA-Z0-9_\\-]+$.',
  },
  {
    id: 10,
    name: 'Client Timestamp Forgery',
    collectionPath: '/studentProfiles/attacker',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Enforces createdAt == request.time and updatedAt == request.time.',
  },
  {
    id: 11,
    name: 'Unverified Email Write',
    collectionPath: '/organizations/org_unverified',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Requires request.auth.token.email_verified == true for writes.',
  },
  {
    id: 12,
    name: 'Application Status Tampering by Student',
    collectionPath: '/applications/app1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Only orgOwnerId or Admin can change application status.',
  },
];
