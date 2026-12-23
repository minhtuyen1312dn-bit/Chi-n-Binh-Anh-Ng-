# Security Specification — Chiến Binh Anh Ngữ

## 1. Data Invariants
1. **Strict Authentication & Email Verification**: All Firestore operations require an authenticated Firebase user (`request.auth != null`) with a verified email (`request.auth.token.email_verified == true`).
2. **PII Isolation**: `/users/{userId}` stores the user's Gmail address (`email`) and profile metadata. Only the exact owner (`request.auth.uid == userId`) can read, create, or update their own document. Listing `/users` is completely forbidden.
3. **Master Gate Parent Existence**: Subcollection documents under `/users/{userId}/customQuestions/{questionId}` and `/users/{userId}/matchHistory/{matchId}` cannot be created, read, or deleted unless the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
4. **Immutable Ownership & Timestamps**: `uid`/`ownerId` and `createdAt` are immutable after creation. All `createdAt` and `updatedAt` timestamps must equal `request.time` (server timestamps).
5. **Bounded Payload & Strict Keys**: Every create enforces `hasAll` + `hasOnly` (blocking shadow fields), every string enforces `.size()` bounds, every array enforces `.size() <= MAX` plus first-element type checks, and every document ID matches `^[a-zA-Z0-9_\-]+$`.
6. **Secure List Queries**: `allow list` on subcollections explicitly validates `request.auth.uid == userId && resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Anonymous user attempts `get` on `/users/userA`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create `/users/userA`.
3. **Cross-User PII Read**: `userB` attempts `get` on `/users/userA` (PII leak test).
4. **Blanket User Enumeration**: `userA` attempts `list` on `/users`.
5. **Identity Spoofing on Create**: `userA` creates `/users/userA/customQuestions/q1` with `ownerId: "userB"`.
6. **Shadow Field Injection**: `userA` creates `/users/userA` with extra ghost field `isAdmin: true`.
7. **Client Timestamp Forgery**: `userA` creates `/users/userA/matchHistory/m1` with a forged past `createdAt` instead of `request.time`.
8. **ID Poisoning**: `userA` attempts to create `/users/userA/customQuestions/bad$id!with/symbols` (or >128 chars).
9. **Orphaned Subcollection Write**: `userA` attempts to create `/users/userA/customQuestions/q1` when `/users/userA` parent doc does not exist.
10. **Immutable Field Tampering**: `userA` updates `/users/userA` attempting to change `createdAt` or `uid`.
11. **Value Poisoning on Update**: `userA` updates `/users/userA` setting `disabledQuestionIds` to a non-list (`"invalid"`) or oversized array (>250 items).
12. **Cross-User Subcollection List**: `userB` attempts `list` on `/users/userA/matchHistory`.
