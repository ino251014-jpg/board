# Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Verified Auth Write Gate**: Unauthenticated or unverified users (`email_verified != true`) cannot create, update, or delete any document.
2. **Author Ownership**: Posts, post images, and comments can only be created with `authorId == request.auth.uid`, and content edits/deletes are strictly restricted to the original `authorId`.
3. **Immutable Identity & Temporal Fields**: `authorId`, `createdAt`, `number`, and `visibility` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
4. **Atomic Like & Comment Sync**: Toggling a post/comment like requires atomically creating/deleting the user's own `/likes/{request.auth.uid}` document alongside a `±1` delta on `likesCount`. Adding or deleting a comment requires atomically updating `commentsCount` on the parent post via `lastCommentId` verification.
5. **Bounded Payloads & No PII**: Every string and integer has strict size/range bounds, no PII (`email`, `phone`, `address`) is stored in public collections, and every `allow list` rule explicitly evaluates `resource.data.visibility == 'public'`.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Post Create**: Unauthenticated user attempts `create` on `/posts/p1` -> `PERMISSION_DENIED`.
2. **Author Spoofing**: Signed-in user `uid_a` attempts `create` on `/posts/p1` with `authorId: 'uid_b'` -> `PERMISSION_DENIED`.
3. **Shadow Ghost Field**: Author sends `create` or `update` on `/posts/p1` with extra key `isVerified: true` -> `PERMISSION_DENIED`.
4. **Client Timestamp Forgery**: Author sends `createdAt` set to a past date instead of `request.time` -> `PERMISSION_DENIED`.
5. **ID Poisoning**: Attacker targets `/posts/..invalid..` or 500-char ID -> `PERMISSION_DENIED`.
6. **Non-Author Post Edit**: `uid_b` attempts to update `title` or `content` on `uid_a`'s post -> `PERMISSION_DENIED`.
7. **Likes Count Spoofing**: User sets `likesCount: existing + 99` or updates `likesCount` without creating `/likes/{uid}` -> `PERMISSION_DENIED`.
8. **Duplicate Like / Other-User Like**: User attempts to write `/posts/p1/likes/uid_other` -> `PERMISSION_DENIED`.
9. **Comment Count Spoofing**: User updates `commentsCount` on `/posts/p1` without an atomic comment write matching `lastCommentId` -> `PERMISSION_DENIED`.
10. **Orphan Comment / Reply**: User creates a comment under non-existent `/posts/nonexistent` or with invalid `parentId` -> `PERMISSION_DENIED`.
11. **Soft-Deleted Comment Tamper**: Author attempts to edit `content` or un-delete a comment already marked `isDeleted: true` -> `PERMISSION_DENIED`.
12. **Blanket List Without Public Visibility**: Querying `/posts` where `visibility != 'public'` or listing `/likes` subcollection -> `PERMISSION_DENIED`.
