# Security Specification — THE BLOG JOURNAL

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unconfigured collection or path denies all reads and writes.
2. **Draft Confidentiality**: Articles with `status == 'draft'` may ONLY be read (`get` or `list`) by a verified admin (`isAdmin()`). Public visitors can read only `status == 'published'`.
3. **Admin Authorization Integrity**: Admin status requires `request.auth != null`, `request.auth.token.email_verified == true`, and either the bootstrapped owner email (`b63083408@gmail.com`) or an explicit document at `/admins/{request.auth.uid}`.
4. **PII Isolation**: `newsletter_subscribers` and `contact_messages` contain reader email addresses and names. They accept strictly validated public `create` submissions (for newsletter sign-up and contact forms) and strictly restrict `get`, `list`, `update`, and `delete` to verified admins only.
5. **Strict Temporal & Key Integrity**: Every created document enforces `hasAll` + `hasOnly` allowed keys and `createdAt == request.time`. Every update enforces `isValid[Entity](incoming())`, immutable `createdAt` / `ownerId`, `updatedAt == request.time`, and `affectedKeys().hasOnly(...)`.
6. **Path Hardening & Resource Bounds**: Every single-document operation enforces `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, `size <= 128`). Every string and list enforces explicit `.size()` bounds.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with `PERMISSION_DENIED`)
1. Unauthenticated read of draft article `/articles/draft-post`.
2. Unauthenticated list of `/articles` without `where('status', '==', 'published')`.
3. Unauthenticated or non-admin user creating an article with `ownerId: 'spoofed-uid'`.
4. Shadow field injection on `newsletter_subscribers`: `{ "email": "a@b.com", "source": "footer", "isAdmin": true, "createdAt": "<SERVER_TIME>" }`.
5. Email spoofing: user token with `email: 'b63083408@gmail.com'` and `email_verified: false` attempting admin write.
6. Non-admin `get` or `list` on `/contact_messages` or `/newsletter_subscribers`.
7. Contact message created with pre-escalated status `{ "name": "Eve", "email": "e@b.com", "subject": "Hi", "message": "Hello world test", "status": "reviewed" }`.
8. Client-forged timestamp on `categories` create (`createdAt` != `request.time`).
9. Oversized document ID injection (`150` chars) on `/articles/{badId}`.
10. Invalid type poisoning on `articles` update (`readingTimeMinutes: "ten"` or `tags` exceeding 12 items).
11. Cross-user bookmark access: User A attempting to read or write `/users/userB/bookmarks/art-1`.
12. Oversized image payload (> 450KB) or disallowed MIME type (`image/svg+xml`) on `/media/{mediaId}`.
