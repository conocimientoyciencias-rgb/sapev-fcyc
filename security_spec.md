# S.A.Pe.V. Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Verified Identity & Role Separation**: All access requires `request.auth != null`. C1 Admin (`/admins/{uid}`) and HR Staff (`/staff_uids/{uid}` with `active == true`) operate via isolated staff auth. Approved volunteers are allowlisted in `/volunteer_access/{uid}` with `active == true`.
2. **Zero Conflict with Legacy Data**: Merit points live in `/applications/{appId}/merit_points/{pointId}` so existing `/applications/{appId}` documents remain 100% compatible.
3. **PII Isolation (Split Collection)**: `/volunteer_profiles/{uid}` stores only non-PII public fields (name, category, C.U.P., roles, country code, city, study, bio, interests, public links, photo, `birthMonth`, `birthDay`, `showBirthday` locked to `true`). Never DNI, email, phone, street address, or birth year.
4. **Merit Points Authority**: Only `isStaff()` can award merit points under Reglamento Art. 14 (`-5000 <= points <= 5000`); only `isAdmin()` can delete entries. Volunteers can only read their own merit points.
5. **Organigrama Authority**: Only `isStaff()` can create, edit, or delete `/organigrama/{entryId}`. Approved volunteers have read-only access.
6. **Social & Calendar Integrity**: Only approved volunteers and staff (`canUseVolunteerChat()`) can read/create posts, comments, reactions, and calendar events. Authors/creators can only edit/delete their own content (C1 Admin can moderate/delete any).
7. **Direct Messaging Isolation**: `/direct_threads/{threadId}` strictly limits `participants` to size `2`. Only the two participants can read/list the thread or read/create its messages.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read on `/volunteer_profiles`, `/organigrama`, `/social_posts`, `/calendar_events`, or `/direct_threads`.
2. Pending (non-approved) applicant attempting to list `/social_posts` or `/organigrama`.
3. Approved volunteer attempting to create `/applications/{appId}/merit_points/{pointId}`.
4. Approved volunteer attempting to modify `cat`, `cup`, or `appCode` inside another user's `/volunteer_profiles/{otherUid}` or their own profile.
5. Approved volunteer attempting to create or edit `/organigrama/{entryId}`.
6. User attempting to create a `/social_posts/{postId}` with `authorUid` set to another UID or `isStaffAuthor: true`.
7. User attempting to inject a shadow field (`isAdmin: true`) into `/social_posts`, `/calendar_events`, or `/volunteer_profiles`.
8. User attempting to update someone else's `/social_posts/{postId}` text or delete another user's `/calendar_events/{eventId}`.
9. Third-party volunteer attempting to `get` or `list` a `/direct_threads/{threadId}` or its messages where they are not in `participants`.
10. User sending a `/direct_threads/{threadId}/messages/{msgId}` with `senderUid` spoofed to another participant.
11. Client injecting a fake timestamp (`createdAt: "2020-01-01"`) instead of `request.time`.
12. HR staff (non-admin) attempting to permanently delete a `merit_points` record or another user's `social_post`.
