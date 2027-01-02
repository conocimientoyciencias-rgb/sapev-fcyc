import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const indexHtml = read("index.html");
const fbJs = read("sapev-firebase.js");
const serverJs = read("server.js");
const fsRules = read("firestore.rules");
const stRules = read("storage.rules");

// 1. Zero client-side admin hash / self-bootstrap
for (const banned of ["ADMIN_KEY_HASH", "verifyAdminKey", "checkAdminKeyHash", "ensureAdminBootstrap", "c942d5f599"]) {
  assert.ok(!fbJs.includes(banned), `sapev-firebase.js must not contain ${banned}`);
  assert.ok(!indexHtml.includes(banned), `index.html must not contain ${banned}`);
}

// 2. Server-side re-authentication & no client admin auto-creation
assert.ok(fbJs.includes("reauthenticateWithCredential"), "reauthenticateAdmin must use Firebase Auth server re-authentication");
assert.ok(!/createUserWithEmailAndPassword\([^)]*ADMIN_AUTH_EMAIL/.test(fbJs), "Must not create admin account from client");

// 3. No privacy policy (Ley 25.326) leftovers
assert.ok(!/privModal|data-open-priv|Política de Privacidad|25\.326/i.test(indexHtml), "Privacy policy references must stay removed");

// 4. Local sensitive persistence disabled
assert.ok(/save\s*=\s*\(\)\s*=>\s*\{\s*return false\s*;?\s*\}/.test(indexHtml), "save() must remain a no-op");
assert.ok(/fput\s*=\s*async\s*\(\)\s*=>\s*undefined/.test(indexHtml), "fput() must remain a no-op");
assert.ok(fbJs.includes('deleteDatabase("sapev-files")') && fbJs.includes('deleteDatabase("sapev_files")'), "Wipe must delete both IndexedDB names");

// 5. Idle timeout & memory wipe present
assert.ok(indexHtml.includes("STAFF_IDLE_MS") && indexHtml.includes("clearStaffMemory"), "Staff idle timeout and memory wipe must be wired");

// 6. Auxiliary modules clean of local persistence / unsafe sinks
for (const mod of ["sapev-portal.js", "sapev-geo.js", "sapev-flags.js", "sw.js", "server.js"]) {
  const src = read(mod);
  for (const sink of ["localStorage", "sessionStorage", "indexedDB", "document.write", "eval(", "new Function"]) {
    assert.ok(!src.includes(sink), `${mod} must not use ${sink}`);
  }
}

// 7. Server security headers configured
for (const header of [
  "Strict-Transport-Security",
  "Content-Security-Policy",
  "X-Content-Type-Options",
  "Referrer-Policy",
  "Permissions-Policy",
  "Cross-Origin-Opener-Policy",
  "Cross-Origin-Resource-Policy",
  "X-Permitted-Cross-Domain-Policies",
  "no-store",
]) {
  assert.ok(serverJs.includes(header), `server.js must configure ${header}`);
}

// 8. Firestore & Storage rules structural invariants
assert.ok(fsRules.includes("match /{document=**} {\n      allow read, write: if false;"), "firestore.rules must deny all by default");
assert.ok(/match \/config\/admin_lock \{[\s\S]*?allow list, create, update, delete: if false;/.test(fsRules), "config/admin_lock must block all writes");
assert.ok(/match \/admins\/\{uid\} \{[\s\S]*?allow create: if isAdmin\(\)/.test(fsRules), "admins/{uid} create must require isAdmin()");
assert.ok(/match \/audit_logs\/\{logId\} \{[\s\S]*?allow update: if false;[\s\S]*?allow delete: if false;/.test(fsRules), "audit_logs must be immutable");
assert.ok(/match \/history\/\{histId\} \{[\s\S]*?allow update: if false;/.test(fsRules), "history must forbid updates");
assert.ok(/match \/merit_points\/\{pointId\} \{[\s\S]*?allow delete: if isAdmin\(\)/.test(fsRules), "merit_points delete must require isAdmin()");
assert.ok(stRules.includes("allow read, write: if false;"), "storage.rules must deny all by default");
assert.ok(stRules.includes("allow list: if false;"), "storage.rules must forbid listing files");
assert.ok(stRules.includes("ai-studio-sapevfcyc-e4240e40-82d4-41fa-9eda-39fb455c3330"), "storage.rules must reference the named Firestore database");
assert.ok(stRules.includes("isMinorSensitiveFile"), "storage.rules must protect minor-sensitive documents");

// 9. File integrity (SHA-256) and gated Storage support
assert.ok(fbJs.includes("sha256BufferHex") && fbJs.includes("meta.sha256"), "File uploads/downloads must verify SHA-256 integrity");
assert.ok(fbJs.includes("cfg.storageEnabled === true"), "Storage migration must be gated by storageEnabled config flag");

// 10. Static hosting security (referrer meta, noopener noreferrer, SRI, Hosting headers)
assert.ok(indexHtml.includes('<meta name="referrer" content="strict-origin-when-cross-origin">'), "index.html must include referrer meta tag");
assert.ok(!/target="_blank"\s+rel="noopener"/.test(indexHtml), "All target=_blank links must include noreferrer");
assert.ok(indexHtml.includes('integrity="sha384-'), "External CDN scripts must keep SRI integrity attributes");
const fbJson = JSON.parse(read("firebase.json"));
assert.ok(fbJson.hosting && Array.isArray(fbJson.hosting.headers) && fbJson.hosting.headers.length > 0, "firebase.json must define free-tier Hosting security headers");
assert.ok(fbJson.hosting.ignore.includes("firestore.rules") && fbJson.hosting.ignore.includes("server.js"), "firebase.json must ignore rules and server files");
const cfHeaders = read("_headers");
assert.ok(cfHeaders.includes("Content-Security-Policy") && cfHeaders.includes("Strict-Transport-Security"), "_headers must include CSP and HSTS");

// 11. Admin password change safety (no unrequested generator button, confirmation checkbox required)
assert.ok(!indexHtml.includes("suggestStrongAdminPw") && indexHtml.includes("adm_pw_ack"), "Admin password change must require explicit confirmation checkbox without generator button");

// 12. Countdown message validation and safe DOM ticking
assert.ok(fsRules.includes("countdownMessage") && fsRules.includes("isStrLen(data.countdownMessage, 500)"), "firestore.rules must validate countdownMessage length <= 500");
assert.ok(fbJs.includes("countdownMessage") && fbJs.includes("clip(String(countdownMessageOpt"), "sapev-firebase.js must sanitize countdownMessage");
assert.ok(indexHtml.includes("esc(meta.customMsg)") && indexHtml.includes("updateCountdownNodes") && indexHtml.includes("textContent = pad2("), "index.html must escape countdownMessage and update timer digits safely via textContent");

// 13. Zero-PII active credential counter & WhatsApp-style chat presence
assert.ok(/match \/presence\/\{uid\} \{[\s\S]*?allow get: if isValidId\(uid\) && canUseVolunteerChat\(\);[\s\S]*?allow list: if canUseVolunteerChat\(\);/.test(fsRules), "presence get/list must be restricted to active volunteers and staff");
assert.ok(/match \/config\/presence_summary \{[\s\S]*?allow get: if true;[\s\S]*?allow list: if false;[\s\S]*?allow create, update: if isStaff\(\)/.test(fsRules), "presence_summary must allow public single-doc get only and restrict writes to staff");
assert.ok(fsRules.includes("data.activeCount >= 0") && fsRules.includes("data.activeCount <= 50000"), "presence_summary must bound activeCount");
assert.ok(fsRules.includes("data.keys().hasOnly(['role', 'online', 'lastSeen'])"), "presence docs must stay zero-PII");
assert.ok(/async signOutApplicant\(\) \{\s*await this\.clearPresence\("applicant"\);/.test(fbJs) && /async signOutStaff\(\) \{\s*await this\.clearPresence\("staff"\);/.test(fbJs), "clearPresence must run before fbSignOut");
assert.ok(indexHtml.includes('id="presenceBar"') && indexHtml.includes("Personal Activo") && indexHtml.includes("numEl.textContent ="), "index.html must render Personal Activo safely via textContent");
assert.ok(read("sapev-portal.js").includes("getPresenceInfo") && read("sapev-portal.js").includes("Últ. vez "), "sapev-portal.js must provide WhatsApp-style last-seen formatting");

// 14. Production data protection: mass wipe locked in UI and backend helper
assert.ok(fbJs.includes("cfg.allowDestructiveWipe !== true"), "wipeAllTestData must be blocked unless explicitly enabled");
assert.ok(!indexHtml.includes('id="wc"') && !indexHtml.includes("cloud.wipeAllTestData()"), "Production Admin UI must not expose mass-wipe trigger");
assert.ok(indexHtml.includes("Protección de datos de producción"), "Production protection banner must be shown to C1 Admin");

// 15. Cryptographic code generation, qrUrl protocol check, and no denied test/connection probe
assert.ok(!fbJs.includes('doc(applicantDb, "test", "connection")'), "Must not probe denied test/connection document on load");
assert.ok(indexHtml.includes("crypto.getRandomValues(new Uint32Array(1))"), "New SAPEV codes must use crypto.getRandomValues");
assert.ok(indexHtml.includes("!/^https?:\\/\\//i.test(rawQrUrl)"), "edit() must validate qrUrl protocol");

// 16. Service worker respects no-store and excludes sapev-firebase.js from Cache Storage
const swJs = read("sw.js");
assert.ok(swJs.includes('url.pathname.endsWith("/sapev-firebase.js")'), "sw.js must bypass sapev-firebase.js");
assert.ok(swJs.includes('!cc.includes("no-store")'), "sw.js must not cache responses marked no-store");
assert.ok(swJs.includes("./sapev-i18n.js?v=5") && swJs.includes("./sapev-portal.js?v=14"), "sw.js precache URLs must match index.html query versions");
assert.ok(indexHtml.includes("./sapev-i18n.js?v=5") && indexHtml.includes("./sapev-portal.js?v=14") && indexHtml.includes("./sapev-firebase.js?v=38"), "index.html must reference bumped asset versions");

// 17. qrUrl dangerous URI scheme guard in firestore.rules
assert.ok(fsRules.includes("!data.qrUrl.lower().matches('^\\\\s*(javascript|data|vbscript):.*')"), "firestore.rules must reject javascript/data/vbscript schemes in qrUrl");

// 18. Direct thread self-DM prevention and valid participant IDs
assert.ok(fsRules.includes("data.participants[0] != data.participants[1]") && fsRules.includes("isValidId(data.participants[0]) && isValidId(data.participants[1])"), "firestore.rules must prevent self-DM and malformed participant IDs");

// 19. Social reaction counter atomicity (rules exists/existsAfter + client increment())
assert.ok(fsRules.includes("existsAfter(/databases/$(database)/documents/social_posts/$(postId)/reactions/$(request.auth.uid))") && fsRules.includes("!existsAfter(/databases/$(database)/documents/social_posts/$(postId)/reactions/$(request.auth.uid))"), "firestore.rules must bind likesCount changes to caller's reaction document");
assert.ok(fbJs.includes("increment(1)") && fbJs.includes("increment(-1)"), "sapev-firebase.js must use atomic increment() for social counters");

// 20. Birthday privacy opt-out honored across rules, sync, and portal UI
assert.ok(fsRules.includes("data.showBirthday is bool"), "firestore.rules must allow volunteers to opt out of birthday display");
assert.ok(fbJs.includes("existingProfile.showBirthday !== false"), "syncVolunteerProfile must preserve showBirthday: false");
const portalJs = read("sapev-portal.js");
assert.ok(portalJs.includes("pr_show_bday") && portalJs.includes("p.showBirthday === false") && portalJs.includes("myProf.showBirthday !== false"), "sapev-portal.js must provide and respect birthday privacy toggle");
assert.ok(!indexHtml.includes("mine.showBirthday === false") && !indexHtml.includes("p.showBirthday === false"), "index.html auto-sync must never overwrite showBirthday: false back to true");

// 21. Progressive staff login backoff, timestamp bounds, and sanitized startup errors
assert.ok(indexHtml.includes("staffFailCount") && indexHtml.includes("staffLockUntil"), "index.html must apply progressive backoff on consecutive failed staff logins");
assert.ok(fsRules.includes("data.at >= 0 && data.at <= 4102444800000"), "firestore.rules must bound client 'at' timestamps");
assert.ok(!indexHtml.includes('"Error al iniciar la nube: " + ev.message') && !indexHtml.includes('"Error al iniciar la nube: " + msg'), "index.html startup error handlers must not leak raw internal error text");

console.log("ALL_SECURITY_UNIT_TESTS_PASSED (21/21)");
