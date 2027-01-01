# Security Specification — FTTH & ISP Intern Training Hub Scoreboard

## 1. Data Invariants
1. **Owner-keyed documents**: Every document at `/leaderboard/{userId}` MUST have `uid == request.auth.uid` and `userId == request.auth.uid` on create, update, and delete.
2. **No PII stored publicly**: `/leaderboard/{userId}` stores only `displayName`, optional HTTPS `photoURL`, numeric quiz scores, and server timestamps. Email addresses, phone numbers, and tokens are strictly excluded.
3. **Verified identity writes**: All writes (`create`, `update`, `delete`) require `request.auth != null` and `request.auth.token.email_verified == true`.
4. **Strict schema & size bounds**: Unknown/shadow fields are rejected on create (`hasAll` + `hasOnly`) and update (`affectedKeys().hasOnly`). All strings have strict `.size()` limits and `uid`/`userId` match `^[a-zA-Z0-9_\-]+$`.
5. **Score integrity & immutability**: `totalCorrect` cannot exceed `totalSlots` (`<= 100`), `accuracyPct` is `0..100`, `completedModules` is `0..25`, `bestRoundScore` is `>= totalCorrect` and `<= 100`. `uid` and `createdAt` are immutable after creation.
6. **Server timestamps only**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
7. **Rule-side query enforcement**: `allow list` enforces `resource.data.bestRoundScore is int && resource.data.bestRoundScore >= 0 && resource.data.bestRoundScore <= 100`, matching the client's bounded single-field query (`where('bestRoundScore', '>=', 0)`, `where('bestRoundScore', '<=', 100)`, `orderBy('bestRoundScore', 'desc')`, `limit(50)`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated write**: Create `/leaderboard/user1` with `auth == null`.
2. **Unverified email write**: Create `/leaderboard/user1` with `email_verified: false`.
3. **Identity spoofing (path mismatch)**: User `alice` writes `/leaderboard/bob`.
4. **Identity spoofing (payload UID mismatch)**: User `alice` writes `/leaderboard/alice` with `uid: "bob"`.
5. **Shadow field injection**: Create with extra field `{ isAdmin: true }`.
6. **PII injection**: Create with extra field `{ email: "a@b.com" }`.
7. **Oversized displayName**: Create with 200-char `displayName` (`> 60`).
8. **Malicious photoURL protocol**: Create with `photoURL: "javascript:alert(1)"`.
9. **Score tampering (correct > slots)**: Create with `totalCorrect: 80, totalSlots: 64`.
10. **Score tampering (bestRoundScore > 100)**: Create with `bestRoundScore: 9999`.
11. **Client timestamp spoofing**: Create with `createdAt` set to a fake past timestamp instead of `request.time`.
12. **Immutable field mutation / oversized doc ID**: Update changing `uid` or `createdAt`, or create at a 200-char invalid ID containing `$` or spaces.


## 3. Private Learning Progress
1. Learning state is stored at `/users/{uid}/progress/state`.
2. Only the verified authenticated owner may read, create, update, or delete that user's progress document.
3. The document stores the owner UID, quiz state, router-lab score map, best quiz score, and a server timestamp. It does not store an email address or authentication token.
4. Unknown top-level fields are rejected. `updatedAt` must equal `request.time`.
