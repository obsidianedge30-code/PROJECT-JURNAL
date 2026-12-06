# Security Specification & Payload-First TDD

## 1. Data Invariants

1. **Identity Isolation**: Every document across `teachers`, `classes`, `students`, `schedules`, `attendanceSessions`, `attendanceEntries`, `assessments`, `grades`, and `journals` is strictly owned by a single verified teacher (`ownerId == request.auth.uid && request.auth.token.email_verified == true`). No user can read, list, create, update, or delete another user's records.
2. **Referential Integrity (Master Gate)**:
   - A `Student`, `TeachingSchedule`, `AttendanceSession`, `Assessment`, or `TeachingJournal` cannot be created unless its referenced `classId` exists in `/classes/{classId}` and belongs to `request.auth.uid`.
   - An `AttendanceEntry` cannot be created unless both `/classes/{classId}` and `/attendanceSessions/{sessionId}` exist and belong to `request.auth.uid`.
   - A `StudentGrade` cannot be created unless `/classes/{classId}`, `/assessments/{assessmentId}`, and `/students/{studentId}` exist and belong to `request.auth.uid`.
3. **Immutable Ownership & Creation Timestamps**: `ownerId`, `createdAt`, and relational parent IDs (`classId`, `sessionId`, `assessmentId`, `studentId`) cannot be reassigned during updates. `createdAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on both creation and updates.
4. **Strict Schema & Bounds**: Every string field is bounded by `.size()` matching `firebase-blueprint.json`. Extra/ghost fields are rejected via `.keys().hasAll(...)` and `.keys().hasOnly(...)` on creation and `.diff(...).affectedKeys().hasOnly(...)` on updates.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Unauthenticated Read/Write**: Unauthenticated user attempts `get` on `/classes/class-7a`. -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/teachers/{uid}`. -> `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: User A attempts to create `/classes/c1` with `ownerId: "user-b"`. -> `PERMISSION_DENIED`.
4. **Cross-Tenant List Scraping**: User A queries `/students` without or with another user's `ownerId`. -> `PERMISSION_DENIED`.
5. **Orphaned Student Record**: User A attempts to create `/students/s1` referencing a non-existent `classId: "nonexistent-class"`. -> `PERMISSION_DENIED`.
6. **Cross-Tenant Parent Hijack**: User A attempts to create `/students/s1` referencing `classId` owned by User B. -> `PERMISSION_DENIED`.
7. **Shadow / Ghost Field Injection**: User A attempts to create `/journals/j1` with an extra undocumented field `isApprovedByPrincipal: true`. -> `PERMISSION_DENIED`.
8. **Path ID Poisoning**: User A attempts to write `/classes/invalid$id!with*spaces` or an ID exceeding 128 characters. -> `PERMISSION_DENIED`.
9. **Resource Exhaustion (1MB String)**: User A attempts to update `/journals/j1` with `activities` of 5,000 characters (limit is 1,000). -> `PERMISSION_DENIED`.
10. **Client Timestamp Tampering**: User A attempts to create `/assessments/a1` with a backdated `createdAt` instead of `request.time`. -> `PERMISSION_DENIED`.
11. **Immutable Owner Reassignment**: User A attempts to update `/classes/c1` changing `ownerId` to User B. -> `PERMISSION_DENIED`.
12. **Out-of-Range Score / Invalid Enum**: User A attempts to create `/grades/g1` with `score: 150` (above 100) or `/attendanceEntries/e1` with `status: "X"`. -> `PERMISSION_DENIED`.
