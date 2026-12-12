# SCALE MAP — Security Specification & Dirty Dozen TDD Matrix

## 1. Data Invariants
1. **Identity Isolation**: Users can only read/write their own `/users/{userId}/private/{docId}` and `/studentProfiles/{userId}` documents (unless Admin).
2. **No Self-Verification for Organizations or Opportunities**: Newly created `/organizations/{orgId}` and `/opportunities/{oppId}` documents by non-admins MUST have `verificationStatus == 'pending'` and `isDemo == false`. Only Admins may transition `verificationStatus` to `'verified'` or `'rejected'`.
3. **No Self-Assigned Admin Privileges**: Users cannot create or modify `/admins/{userId}` or insert an `isAdmin` / `role: 'admin'` shadow field into `/users/{userId}`.
4. **Master Gate on Roadmap Milestones**: `/roadmaps/{roadmapId}/milestones/{milestoneId}` MUST verify the parent `/roadmaps/{roadmapId}` exists and `ownerId == request.auth.uid`.
5. **Immutable Ownership & Timestamps**: `ownerId`, `uid`, `studentId`, `reporterId`, and `createdAt` cannot be mutated after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update.
6. **Bounded Payloads**: Every string enforces `.size() <= MAX` and every array enforces `.size() <= MAX`.
7. **Secure List Queries**: Every `allow list` rule evaluates `resource.data` against `request.auth.uid`, `isAdmin()`, or published/verified visibility flags—never delegating filtering to the client.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Admin Field on User Create**: `POST /users/u1` with `{ uid: "u1", displayName: "Eve", accountType: "student", onboardingCompleted: false, role: "admin", createdAt: serverTimestamp(), updatedAt: serverTimestamp() }`.
2. **Self-Verifying Organization on Create**: `POST /organizations/org1` with `{ ..., ownerId: "u1", verificationStatus: "verified" }`.
3. **Escalating Verification Status on Update**: Organization owner updates `verificationStatus` from `"pending"` to `"verified"` on `/organizations/org1`.
4. **Cross-User Student Profile Read**: User `u2` reads `/studentProfiles/u1`.
5. **PII Leak via Unauthenticated List**: Unauthenticated client lists `/users/u1/private/info`.
6. **Spoofed Roadmap Ownership**: User `u2` creates `/roadmaps/rm1` with `ownerId: "u1"`.
7. **Orphaned Milestone Injection**: User `u1` creates `/roadmaps/nonexistent/milestones/m1` where parent `/roadmaps/nonexistent` does not exist.
8. **Cross-Tenant Milestone Mutation**: User `u2` updates status on `/roadmaps/rm1/milestones/m1` owned by `u1`.
9. **Path ID Poisoning**: User `u1` writes `/organizations/${"A".repeat(200)}` or ID with `../` characters.
10. **Client Timestamp Forgery**: User `u1` creates `/studentProfiles/u1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
11. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/organizations/org2`.
12. **Application Status Tampering by Applicant**: Student `u1` updates `/applications/app1` `status` from `"submitted"` to `"accepted"`.
