# S.A.Pe.V. Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Verified Identity**: All reads/writes require `request.auth != null && request.auth.token.email_verified == true`.
2. **RBAC Hierarchy**:
   - **C1 Admin**: `conocimientoyciencias@gmail.com` (verified) or document in `/admins/{uid}`.
   - **HR Staff**: Admin, or verified email matching an active document in `/staff_emails/{email}`.
   - **Applicant / Volunteer**: Owner where `app.ownerUid == request.auth.uid` or (when imported by Admin) `app.ownerEmail == request.auth.token.email.lower()`.
3. **PII Isolation**: Applicants can only read/list their own `/applications/{appId}` documents and their own subcollections (`messages`, `history`, `sanctions`, `certifications`, `files`). `internal_notes`, `rh_chat`, `audit_logs`, and full `staff_emails` list are strictly `isStaff()` only.
4. **No Self-Approval / No Privilege Escalation**: Applicants creating an application must have `res == ""`, `cred == false`, `cat == ""`, `cup == ""`, and `et == ["P","P","P"]`. Only C1 Admin can set `res` (`"ap"` / `"re"`), delete applications, or manage `/admins` and `/staff_emails`.
5. **Terminal State Locking**: Once `res` is `"ap"` or `"re"`, non-admin users cannot modify `res` or `et`.
6. **Immutable Fields & Strict Timestamps**: `code`, `ownerUid`, `ownerEmail`, `createdAt` cannot change on update. `createdAt`/`updatedAt` must match `request.time`.
7. **File Size / Chunk Bounds**: Each file chunk base64 string is bounded to `<= 650000` chars; `size <= 2621440` bytes; `chunkCount <= 8`.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/applications/SAPEV-123456`.
2. Unverified email user attempting to create `/applications/SAPEV-123456`.
3. Applicant creating `/applications/SAPEV-123456` with `ownerUid` set to another user's UID.
4. Applicant creating `/applications/SAPEV-123456` with `res: "ap"` or `cred: true` (self-approval).
5. Applicant attempting to `list` all `/applications` without scoping to their own `ownerUid`/`ownerEmail`.
6. Applicant attempting to read `/applications/SAPEV-123456/internal_notes`.
7. Applicant attempting to read or write `/rh_chat` or `/audit_logs`.
8. Non-admin HR staff attempting to create or disable a `/staff_emails` entry.
9. Non-admin HR staff attempting to change `res` from `""` to `"ap"` (only C1 Admin approves/rejects).
10. Approved volunteer attempting to modify immutable identity fields (`f.nom`, `f.doc`, `ownerUid`, `code`) or add shadow field (`isAdmin: true`).
11. Any user injecting a client timestamp (`createdAt: "2020-01-01"`) instead of `request.time`.
12. Any user writing a junk/oversized document ID (e.g., 1500 chars) or a file chunk > 650,000 chars.
