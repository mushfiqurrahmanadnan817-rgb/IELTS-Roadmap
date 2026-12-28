# Security Specification — IELTS Roadmap

## 1. Data Invariants
1. **PII Isolation**: User mobile numbers, Gmail addresses, and educational institutions live solely under `/users/{userId}`, readable only by `isOwner(userId)` or `isAdmin()`. Public leaderboard documents at `/leaderboard/{userId}` expose only `displayName`, `initials`, `overallBand`, `xp`, and `streakDays`.
2. **Admin RBAC**: Only verified email `mushfiqurrahmanadnan817@gmail.com` (`email_verified == true`) or entries in `/admins/{uid}` possess admin rights. Users can never create or alter admin role records or elevate privileges via their profile.
3. **Hidden Answer Keys**: Official mock exam answer keys live in `/mockAnswerKeys/{testId}`, strictly separated from `/mockTests/{testId}`. Learners may `get` a key only after submitting the test (proven by `/users/{uid}/submittedTests/{testId}`).
4. **Owner-Scoped Subcollections**: All attempts, saved vocabulary, highlights, bookmarks, reading progress, mistakes, submissions, homework, and targeted notifications are scoped under `/users/{userId}/...`.
5. **Global Settings**: `/appSettings/typography` (Bornomala font URL) is publicly readable so the Bengali font loads before login, and writable only by admins.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Deny)
1. Unauthenticated read on `/users/{uid}` -> DENY
2. User A reading User B's `/users/{userB}` (PII leak) -> DENY
3. User A listing `/users` collection without admin role -> DENY
4. User A reading `/mockAnswerKeys/{testId}` before submitting `/users/{userA}/submittedTests/{testId}` -> DENY
5. User A spoofing admin email with `email_verified: false` -> DENY
6. User A creating `/admins/{userA}` -> DENY
7. User A creating a mock test in `/mockTests/{id}` -> DENY
8. User A deleting a published book in `/books/{id}` -> DENY
9. User A creating a global broadcast in `/announcements/{id}` -> DENY
10. User A updating `/appSettings/typography` -> DENY
11. User A injecting a 20KB string into `fullName` -> DENY
12. User A creating a `mockAttempt` with `userId` set to User B -> DENY
