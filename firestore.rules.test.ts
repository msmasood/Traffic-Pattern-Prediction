/**
 * FlowTact Islamabad — Firestore Rules Security Test Specification
 * Verifies all "Dirty Dozen" adversarial payloads documented in security_spec.md
 * against firestore.rules when run under the Firebase Rules Unit Testing Emulator.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  operation: "get" | "list" | "create" | "update" | "delete";
  path: string;
  expected: "PERMISSION_DENIED";
  rationale: string;
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: "Unauthenticated profile read",
    operation: "get",
    path: "/users/userA",
    expected: "PERMISSION_DENIED",
    rationale: "Blocked by isVerified() gate on users/{userId}.",
  },
  {
    id: 2,
    name: "Cross-user PII leak",
    operation: "get",
    path: "/users/userA",
    expected: "PERMISSION_DENIED",
    rationale: "Blocked by isOwner(userId) || isAdmin() PII isolation.",
  },
  {
    id: 3,
    name: "Blanket user collection scraping",
    operation: "list",
    path: "/users",
    expected: "PERMISSION_DENIED",
    rationale: "users allow list is explicitly set to false.",
  },
  {
    id: 4,
    name: "Shadow field injection (isAdmin: true)",
    operation: "create",
    path: "/users/userA",
    expected: "PERMISSION_DENIED",
    rationale: "Blocked by data.keys().hasOnly(...) in isValidUserProfile.",
  },
  {
    id: 5,
    name: "Unverified email spoofing as admin",
    operation: "create",
    path: "/users/userA",
    expected: "PERMISSION_DENIED",
    rationale: "Blocked by request.auth.token.email_verified == true in isVerified().",
  },
  {
    id: 6,
    name: "ID poisoning with >128 chars or illegal characters",
    operation: "create",
    path: "/incidents/bad$id_poisoning",
    expected: "PERMISSION_DENIED",
    rationale: "Blocked by isValidId(incidentId) regex and size check.",
  },
  {
    id: 7,
    name: "Client timestamp forgery",
    operation: "create",
    path: "/incidents/inc_forged_time",
    expected: "PERMISSION_DENIED",
    rationale: "Blocked by incoming().createdAt == request.time.",
  },
  {
    id: 8,
    name: "Identity spoofing on incident creation",
    operation: "create",
    path: "/incidents/inc_spoof",
    expected: "PERMISSION_DENIED",
    rationale: "Blocked by incoming().authorUid == request.auth.uid.",
  },
  {
    id: 9,
    name: "Orphaned savedRoute without parent user doc",
    operation: "create",
    path: "/users/userA/savedRoutes/route1",
    expected: "PERMISSION_DENIED",
    rationale: "Blocked by Master Gate exists(/databases/.../users/$(userId)).",
  },
  {
    id: 10,
    name: "Non-atomic upvote inflation (+5 without voter doc)",
    operation: "update",
    path: "/incidents/inc1",
    expected: "PERMISSION_DENIED",
    rationale: "Blocked by upvotes == existing.upvotes + 1 && existsAfter(.../upvotes/{uid}).",
  },
  {
    id: 11,
    name: "Terminal state reopening by non-admin",
    operation: "update",
    path: "/incidents/cleared_inc",
    expected: "PERMISSION_DENIED",
    rationale: "Blocked by existing().status != 'cleared'.",
  },
  {
    id: 12,
    name: "Value poisoning oversized homeSector (>80 chars)",
    operation: "update",
    path: "/users/userA",
    expected: "PERMISSION_DENIED",
    rationale: "Blocked by isValidUserProfile(incoming(), userId) size boundary.",
  },
];
