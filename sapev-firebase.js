import { initializeApp, getApps, getApp, deleteApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  updatePassword,
  sendPasswordResetEmail,
  signOut as fbSignOut,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import {
  initializeFirestore,
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  getCountFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  increment,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";
import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  ReCaptchaEnterpriseProvider,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app-check.js";

const ADMIN_AUTH_EMAIL = "c1-admin@sapev-fcyc.firebaseapp.com";
const STAFF_APP_NAME = "sapev-rh";
const RESET_CONTACT_EMAIL = "mesadeentrada.fcyc@gmail.com";
const CHUNK_SIZE = 580000;
const MAX_CHUNKS = 8;
const SENSITIVE_DOC_KEYS = ["fdoc", "fdoc2", "faut", "ftdoc", "ftdoc2"];
const appCheckStatus = { configured: false, active: false, provider: "none", error: "" };
let storageModPromise = null;
const storageInstances = {};
async function loadStorageForScope(scope = "applicant") {
  if (!storageModPromise) {
    storageModPromise = import("https://www.gstatic.com/firebasejs/11.4.0/firebase-storage.js");
  }
  const mod = await storageModPromise;
  const appInst = scope === "staff" ? staffApp : applicantApp;
  if (!storageInstances[scope]) {
    storageInstances[scope] = mod.getStorage(appInst);
  }
  return { mod, storage: storageInstances[scope] };
}
async function sha256BufferHex(buf) {
  if (typeof crypto === "undefined" || !crypto.subtle) return "";
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
};

window.__sapevStage = "loading-config";
let cfg;
try {
  const cfgUrl = new URL("./firebase-applet-config.json", import.meta.url);
  const res = await fetch(cfgUrl, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`No se pudo cargar firebase-applet-config.json (${res.status}). Verificá que el archivo esté publicado junto a index.html.`);
  }
  cfg = await res.json();
} catch (err) {
  const msg = err instanceof Error ? err.message : "No se pudo conectar con Firebase.";
  window.SapevCloudError = msg;
  window.dispatchEvent(new CustomEvent("sapev:cloud-error", { detail: msg }));
  throw err;
}

window.__sapevStage = "init-firebase";
let applicantApp, applicantDb, applicantAuth;
let staffApp, staffDb, staffAuth;
function initDb(appInst, databaseId) {
  try {
    return initializeFirestore(appInst, { experimentalForceLongPolling: true }, databaseId);
  } catch (_e) {
    return getFirestore(appInst, databaseId);
  }
}
try {
  // Sesion 1 (default): exclusivamente para Postularme y Seguir mi postulacion / Mi perfil
  applicantApp = getApps().some((a) => a.name === "[DEFAULT]") ? getApp() : initializeApp(cfg);
  applicantDb = initDb(applicantApp, cfg.firestoreDatabaseId);
  applicantAuth = getAuth(applicantApp);

  // Sesion 2 (aislada): exclusivamente para Direccion de RR. HH. / C1-ADMIN (ingreso solo por Clave)
  staffApp = getApps().some((a) => a.name === STAFF_APP_NAME)
    ? getApp(STAFF_APP_NAME)
    : initializeApp(cfg, STAFF_APP_NAME);
  staffDb = initDb(staffApp, cfg.firestoreDatabaseId);
  staffAuth = getAuth(staffApp);

  // Firebase App Check (anti-bots) cuando hay una clave pública de reCAPTCHA v3/Enterprise en firebase-applet-config.json
  const rcKey = typeof cfg.recaptchaSiteKey === "string" ? cfg.recaptchaSiteKey.trim() : "";
  if (rcKey) {
    appCheckStatus.configured = true;
    const useEnterprise = String(cfg.appCheckProvider || "").toLowerCase() === "enterprise";
    appCheckStatus.provider = useEnterprise ? "recaptcha-enterprise" : "recaptcha-v3";
    try {
      const mkProvider = () =>
        useEnterprise ? new ReCaptchaEnterpriseProvider(rcKey) : new ReCaptchaV3Provider(rcKey);
      initializeAppCheck(applicantApp, { provider: mkProvider(), isTokenAutoRefreshEnabled: true });
      initializeAppCheck(staffApp, { provider: mkProvider(), isTokenAutoRefreshEnabled: true });
      appCheckStatus.active = true;
    } catch (acErr) {
      appCheckStatus.error = acErr instanceof Error ? acErr.message : String(acErr);
    }
  }
} catch (err) {
  const msg = "Error al inicializar Firebase: " + (err instanceof Error ? err.message : String(err));
  window.SapevCloudError = msg;
  window.dispatchEvent(new CustomEvent("sapev:cloud-error", { detail: msg }));
  throw err;
}

function ctxForScope(scope) {
  return scope === "staff"
    ? { db: staffDb, auth: staffAuth }
    : { db: applicantDb, auth: applicantAuth };
}

function handleFirestoreError(error, operationType, path, authInst = applicantAuth) {
  const user = authInst?.currentUser || null;
  const errCode = error && typeof error === "object" && "code" in error ? String(error.code || "") : "";
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    code: errCode || null,
    authenticated: Boolean(user),
    operationType,
    path,
  };
  console.error("Firestore Error:", errInfo.operationType, errInfo.path, errInfo.code || "unknown");
  throw new Error(JSON.stringify(errInfo));
}

// Connectivity is validated naturally by the public config/convocatoria and config/presence_summary listeners;
// avoid probing a denied test/connection document on every page load.

async function sha256Hex(value) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value ?? "")));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function normalizeStaffCup(raw) {
  let s = String(raw || "").trim().toLowerCase();
  s = s.replace(/^c\.?\s*u\.?\s*p\.?\s*(?:n[°º]?\s*)?[-:\s]*/i, "");
  s = s.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return s.slice(0, 48);
}

function staffAuthEmailFromCup(normCup) {
  return `cup-${normCup}@sapev-fcyc.firebaseapp.com`;
}

function staffAuthEmailFromHash(keyHash) {
  return `staff-${keyHash.slice(0, 20)}@sapev-fcyc.firebaseapp.com`;
}

function isInternalAuthEmail(email) {
  const e = String(email || "").trim().toLowerCase();
  return (
    e === ADMIN_AUTH_EMAIL ||
    /^cup-[a-z0-9-]{1,48}@sapev-fcyc\.firebaseapp\.com$/.test(e) ||
    /^staff-[a-f0-9]{20}@sapev-fcyc\.firebaseapp\.com$/.test(e)
  );
}

function friendlyAuthError(err) {
  const code = err && err.code ? String(err.code) : "";
  if (code === "auth/operation-not-allowed") {
    return "El acceso por clave y contraseña aún no está activado en Firebase. Habilitá «Correo electrónico / contraseña» en Firebase Console → Authentication → Sign-in method.";
  }
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
    return "Clave o correo/contraseña incorrectos.";
  }
  if (code === "auth/email-already-in-use") {
    return "Ya existe una cuenta registrada con ese correo electrónico.";
  }
  if (code === "auth/weak-password") {
    return "La contraseña debe tener al menos 8 caracteres.";
  }
  if (code === "auth/invalid-email") {
    return "El correo electrónico no es válido.";
  }
  if (code === "auth/too-many-requests") {
    return "Demasiados intentos seguidos. Esperá unos minutos e intentá de nuevo.";
  }
  if (code === "auth/network-request-failed") {
    return "Sin conexión a internet. Verificá tu red e intentá nuevamente.";
  }
  if (code === "auth/unauthorized-domain") {
    return `El dominio "${location.hostname}" no está autorizado en Firebase Authentication.`;
  }
  return err instanceof Error ? err.message : "No se pudo iniciar sesión.";
}

function makeId(prefix = "id") {
  let rand = "";
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    rand = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  } else if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const buf = new Uint8Array(6);
    crypto.getRandomValues(buf);
    rand = Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
  } else {
    rand = Date.now().toString(36);
  }
  return `${prefix}_${Date.now()}_${rand}`;
}

function clip(val, maxLen) {
  return String(val ?? "").slice(0, maxLen);
}

const ALLOWED_UPLOAD_MIMES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function safeRasterDataUrl(raw, maxLen = 195000) {
  const s = typeof raw === "string" ? raw.trim() : "";
  if (!s || s.length > maxLen) return "";
  return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(s) ? s : "";
}

const MINOR_SENSITIVE_DOC_KEYS = ["faut", "ftdoc", "ftdoc2"];
const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]);

function safeFileMime(raw) {
  const t = String(raw || "").trim().toLowerCase().split(";")[0];
  return ALLOWED_UPLOAD_MIMES.has(t) ? t : "application/octet-stream";
}

function detectMagicMime(bytes) {
  if (!bytes || bytes.length < 4) return "";
  if (bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d) {
    return "application/pdf";
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) {
    return "image/png";
  }
  if (bytes.length >= 6 && bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38 && (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61) {
    return "image/gif";
  }
  if (bytes.length >= 12 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return "image/webp";
  }
  return "";
}

async function validateFileMagicBytes(fileObj, imagesOnly = false) {
  if (!fileObj || typeof fileObj.slice !== "function") {
    return { ok: false, detectedMime: "", reason: "Archivo inválido." };
  }
  const declared = String(fileObj.type || "").trim().toLowerCase().split(";")[0];
  if (imagesOnly ? !ALLOWED_IMAGE_MIMES.has(declared) : !ALLOWED_UPLOAD_MIMES.has(declared)) {
    return { ok: false, detectedMime: "", reason: imagesOnly ? "Solo se permiten imágenes JPG, PNG, WEBP o GIF." : "Solo se permiten archivos PDF o imágenes JPG, PNG, WEBP o GIF." };
  }
  const buf = await fileObj.slice(0, 16).arrayBuffer();
  const detectedMime = detectMagicMime(new Uint8Array(buf));
  if (!detectedMime) {
    return { ok: false, detectedMime: "", reason: "El contenido real del archivo no coincide con un PDF ni una imagen válida." };
  }
  if (imagesOnly && !ALLOWED_IMAGE_MIMES.has(detectedMime)) {
    return { ok: false, detectedMime, reason: "La autorización debe ser una imagen válida (JPG, PNG, WEBP o GIF)." };
  }
  const normalizedDeclared = declared === "image/jpg" ? "image/jpeg" : declared;
  if (detectedMime !== normalizedDeclared) {
    return { ok: false, detectedMime, reason: "La extensión o tipo declarado no coincide con el contenido real del archivo." };
  }
  return { ok: true, detectedMime, reason: "" };
}

function normalizeStrList(val) {
  if (Array.isArray(val)) return val.slice(0, 30).map((x) => clip(x, 120)).filter(Boolean);
  if (typeof val === "string" && val.trim()) {
    return val.split(/,(?![^()]*\))/).map((x) => clip(x.trim(), 120)).filter(Boolean).slice(0, 30);
  }
  return [];
}

function normalizeDocNumber(val) {
  return String(val || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function calcAge(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || "").trim());
  if (!m) return NaN;
  const by = Number(m[1]), bm = Number(m[2]), bd = Number(m[3]);
  const n = new Date();
  let a = n.getFullYear() - by;
  if (n.getMonth() + 1 < bm || (n.getMonth() + 1 === bm && n.getDate() < bd)) a--;
  return a;
}

function sanitizeForm(raw) {
  const f = raw && typeof raw === "object" ? raw : {};
  const out = {};
  const keys = Object.keys(f).slice(0, 72);
  for (const k of keys) {
    const v = f[k];
    if (k === "foto") {
      out.foto = safeRasterDataUrl(v, 195000);
    } else if (k === "files" && v && typeof v === "object") {
      const cleanFiles = {};
      for (const fk of Object.keys(v).slice(0, 10)) {
        const meta = v[fk];
        if (meta && typeof meta === "object") {
          cleanFiles[fk] = {
            name: clip(meta.name, 240),
            type: clip(meta.type, 120),
            size: Math.min(Math.max(Number(meta.size) || 0, 0), 2621440),
            fileId: clip(meta.fileId || "", 128),
          };
        }
      }
      out.files = cleanFiles;
    } else if (k === "prefs" || k === "hab" || k === "fr" || k === "habs") {
      out[k] = normalizeStrList(v);
    } else if (Array.isArray(v)) {
      out[k] = normalizeStrList(v);
    } else if (typeof v === "boolean" || typeof v === "number") {
      out[k] = v;
    } else if (v != null) {
      out[k] = clip(v, 4000);
    }
  }
  out.nom = clip(f.nom, 120);
  out.ape = clip(f.ape, 120);
  out.mail = clip(f.mail, 160);
  out.doc = clip(f.doc, 60);
  out.fn = clip(f.fn, 20);
  out.pu = clip(f.pu, 10);
  return out;
}

function normalizeEt(et) {
  const arr = Array.isArray(et) ? et.slice(0, 3) : [];
  while (arr.length < 3) arr.push("P");
  return arr.map((x) => (x === "SI" || x === "NO" || x === "P" ? x : "P"));
}

function toAppPayload(appObj, ownerUid, ownerEmail, isCreate) {
  const data = {
    code: clip(appObj.code, 40),
    ownerUid: clip(ownerUid, 128),
    ownerEmail: clip(String(ownerEmail || "").trim().toLowerCase(), 160),
    f: sanitizeForm(appObj.f),
    at: Number(appObj.at) || Date.now(),
    res: appObj.res === "ap" || appObj.res === "re" ? appObj.res : "",
    et: normalizeEt(appObj.et),
    cat: clip(appObj.cat || "", 10),
    cup: clip(appObj.cup || "", 60),
    cargos: clip(appObj.cargos || "", 2000),
    rot: clip(appObj.rot || "", 40),
    qrUrl: /^(javascript|data|vbscript):/i.test(String(appObj.qrUrl || "").trim()) ? "" : clip(appObj.qrUrl || "", 500),
    qrImg: safeRasterDataUrl(appObj.qrImg, 158000),
    cred: Boolean(appObj.cred),
    credAt: Number(appObj.credAt) || 0,
    updatedAt: serverTimestamp(),
  };
  if (typeof appObj.joinedDate === "string") {
    const jd = appObj.joinedDate.trim();
    data.joinedDate = /^\d{4}-\d{2}-\d{2}$/.test(jd) ? jd : "";
  }
  if (typeof appObj.baja === "boolean") {
    data.baja = appObj.baja;
  }
  if (typeof appObj.bajaAt === "number" && appObj.bajaAt >= 0) {
    data.bajaAt = appObj.bajaAt;
  }
  if (typeof appObj.docsPurgedAt === "number" && appObj.docsPurgedAt >= 0) {
    data.docsPurgedAt = appObj.docsPurgedAt;
  }
  if (typeof appObj.docsPurgedReason === "string") {
    data.docsPurgedReason = clip(appObj.docsPurgedReason, 40);
  }
  if (typeof appObj.lastMsgAt === "number" && appObj.lastMsgAt > 0) {
    data.lastMsgAt = appObj.lastMsgAt;
  }
  if (appObj.lastMsgBy === "u" || appObj.lastMsgBy === "t" || appObj.lastMsgBy === "") {
    data.lastMsgBy = appObj.lastMsgBy;
  }
  if (isCreate) {
    data.createdAt = serverTimestamp();
  }
  return data;
}

function docToApp(snap) {
  const d = snap.data() || {};
  const f = d.f && typeof d.f === "object" ? { ...d.f } : {};
  if ("prefs" in f) f.prefs = normalizeStrList(f.prefs);
  if ("hab" in f) f.hab = normalizeStrList(f.hab);
  if ("fr" in f) f.fr = normalizeStrList(f.fr);
  return {
    code: d.code || snap.id,
    ownerUid: d.ownerUid || "",
    ownerEmail: d.ownerEmail || "",
    f,
    at: Number(d.at) || Date.now(),
    res: d.res || "",
    et: normalizeEt(d.et),
    cat: d.cat || "",
    cup: d.cup || "",
    cargos: d.cargos || "",
    rot: d.rot || "",
    qrUrl: d.qrUrl || "",
    qrImg: d.qrImg || "",
    cred: Boolean(d.cred),
    credAt: Number(d.credAt) || 0,
    joinedDate: typeof d.joinedDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.joinedDate) ? d.joinedDate : "",
    baja: Boolean(d.baja),
    bajaAt: Number(d.bajaAt) || 0,
    docsPurgedAt: Number(d.docsPurgedAt) || 0,
    docsPurgedReason: typeof d.docsPurgedReason === "string" ? d.docsPurgedReason : "",
    lastMsgAt: Number(d.lastMsgAt) || 0,
    lastMsgBy: d.lastMsgBy === "u" || d.lastMsgBy === "t" ? d.lastMsgBy : "",
    msgs: [],
    hist: [],
    san: [],
    cert: [],
    hh: [],
    pts: [],
  };
}

function readAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("No se pudo leer el archivo."));
    reader.readAsDataURL(blob);
  });
}

async function compressImageIfNeeded(file) {
  if (!file || !file.type || !file.type.startsWith("image/") || file.size <= 450 * 1024) {
    return file;
  }
  try {
    const dataUrl = await readAsDataUrl(file);
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = reject;
      im.src = dataUrl;
    });
    const maxDim = 1600;
    let { width, height } = img;
    if (width > maxDim || height > maxDim) {
      const ratio = Math.min(maxDim / width, maxDim / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d").drawImage(img, 0, 0, width, height);
    const compressedBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    if (compressedBlob && compressedBlob.size < file.size) {
      return new File([compressedBlob], file.name || "imagen.jpg", { type: "image/jpeg" });
    }
  } catch (_err) {
    // Fall back to original file
  }
  return file;
}

function dataUrlToBlob(dataUrl) {
  const m = String(dataUrl || "").match(/^data:(.*?);base64,(.*)$/);
  if (!m) throw new Error("Formato de archivo inválido.");
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: safeFileMime(m[1]) });
}

const DEFAULT_CLOSED_MESSAGE = "Muchas gracias por tu interés en formar parte de nuestro equipo. En este momento las postulaciones se encuentran cerradas. Te invitamos a estar atento/a a nuestras redes sociales para enterarte de las próximas convocatorias.";
const EMPTY_STAFF_ROLE = { isAdmin: false, isStaff: false, inactiveStaff: false, staffCup: "", email: "", uid: "", isInternal: false };

function parseArDateTimeMs(dateStr, timeStr, fallbackTime = "00:00") {
  const d = String(dateStr || "").trim();
  if (!d) return 0;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return NaN;
  const t = String(timeStr || "").trim() || fallbackTime;
  if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(t)) return NaN;
  const ms = Date.parse(`${d}T${t}:00-03:00`);
  return Number.isFinite(ms) ? ms : NaN;
}

function fmtArDateTime(ms) {
  if (!ms || !Number.isFinite(ms)) return "";
  try {
    return new Date(ms).toLocaleString(typeof window !== "undefined" && window.SapevI18n ? window.SapevI18n.getDateLocale() : "es-AR", {
      timeZone: "America/Argentina/Buenos_Aires",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch (_e) {
    return new Date(ms).toISOString();
  }
}

function normalizeConvSchedule(raw = {}) {
  const startDate = typeof raw.startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.startDate.trim()) ? raw.startDate.trim() : "";
  const startTime = typeof raw.startTime === "string" && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(raw.startTime.trim()) ? raw.startTime.trim() : "";
  const endDate = typeof raw.endDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.endDate.trim()) ? raw.endDate.trim() : "";
  const endTime = typeof raw.endTime === "string" && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(raw.endTime.trim()) ? raw.endTime.trim() : "";
  const rawStartMs = Number(raw.startAtMs);
  const rawEndMs = Number(raw.endAtMs);
  const startAtMs = Number.isFinite(rawStartMs) && rawStartMs > 0 && rawStartMs <= 4102444800000
    ? Math.round(rawStartMs)
    : (startDate ? (parseArDateTimeMs(startDate, startTime, "00:00") || 0) : 0);
  const endAtMs = Number.isFinite(rawEndMs) && rawEndMs > 0 && rawEndMs <= 4102444800000
    ? Math.round(rawEndMs)
    : (endDate ? (parseArDateTimeMs(endDate, endTime, "23:59") || 0) : 0);
  return {
    startDate,
    startTime: startDate ? (startTime || "00:00") : "",
    endDate,
    endTime: endDate ? (endTime || "23:59") : "",
    startAtMs: startAtMs > 0 ? startAtMs : 0,
    endAtMs: endAtMs > 0 ? endAtMs : 0,
  };
}

function computeConvocatoriaStatus(conv, nowMs = Date.now()) {
  if (!conv) return { open: true, code: "open", startAtMs: 0, endAtMs: 0, message: "" };
  const s = normalizeConvSchedule(conv);
  if (conv.applicationsOpen === false) {
    return {
      open: false,
      code: "manual_closed",
      startAtMs: s.startAtMs,
      endAtMs: s.endAtMs,
      message: conv.closedMessage || DEFAULT_CLOSED_MESSAGE,
    };
  }
  if (s.startAtMs > 0 && nowMs < s.startAtMs) {
    return {
      open: false,
      code: "before_start",
      startAtMs: s.startAtMs,
      endAtMs: s.endAtMs,
      message: `Las postulaciones abrirán el ${fmtArDateTime(s.startAtMs)} (hora Argentina, UTC-3). ${conv.closedMessage || DEFAULT_CLOSED_MESSAGE}`,
    };
  }
  if (s.endAtMs > 0 && nowMs > s.endAtMs) {
    return {
      open: false,
      code: "after_end",
      startAtMs: s.startAtMs,
      endAtMs: s.endAtMs,
      message: `El período de postulaciones finalizó el ${fmtArDateTime(s.endAtMs)} (hora Argentina, UTC-3). ${conv.closedMessage || DEFAULT_CLOSED_MESSAGE}`,
    };
  }
  return { open: true, code: "open", startAtMs: s.startAtMs, endAtMs: s.endAtMs, message: "" };
}

let state = {
  authReady: false,
  applicantReady: false,
  staffReady: false,
  applicantUser: null,
  staffUser: null,
  staffRole: { ...EMPTY_STAFF_ROLE },
  convocatoria: {
    applicationsOpen: true,
    closedMessage: DEFAULT_CLOSED_MESSAGE,
    agEnabled: false,
    docRetentionDays: 0,
    startDate: "",
    startTime: "",
    endDate: "",
    endTime: "",
    startAtMs: 0,
    endAtMs: 0,
    countdownMessage: "",
  },
};

const PRESENCE_WINDOW_MS = 240000;
let lastPresenceSummary = { activeCount: 0, updatedAtMs: 0, loaded: false };
let lastCredentialSummarySyncCount = null;
let presenceActiveUid = { applicant: "", staff: "" };
let presenceLastOnline = { applicant: null, staff: null };

let isStaffSigningIn = false;
let ownListUnsubs = [];
let ownDetailUnsubs = [];
let staffListUnsubs = [];
let staffDetailUnsubs = [];
let rhUnsubs = [];
let applicantVolChatUnsubs = [];
let staffVolChatUnsubs = [];
let applicantPortalUnsubs = [];
let staffPortalUnsubs = [];
let socialDetailUnsubs = [];
let dmMsgUnsubs = [];
let groupMsgUnsubs = [];
let authCallbacks = [];
let resolveReady;
const readyPromise = new Promise((res) => {
  resolveReady = res;
});

function clearList(list) {
  while (list.length) {
    const fn = list.pop();
    try {
      fn();
    } catch (_e) {}
  }
}

async function resolveStaffRole(user) {
  if (!user) return { ...EMPTY_STAFF_ROLE };
  const emailLower = user.email ? user.email.toLowerCase() : "";
  const isInternal = isInternalAuthEmail(emailLower);
  if (!isInternal) {
    return { ...EMPTY_STAFF_ROLE, email: emailLower, uid: user.uid, isInternal: false };
  }

  try {
    const admSnap = await getDoc(doc(staffDb, "admins", user.uid));
    if (admSnap.exists()) {
      const d = admSnap.data() || {};
      return {
        isAdmin: true,
        isStaff: true,
        inactiveStaff: false,
        staffCup: d.label || "C1-ADMIN",
        email: emailLower,
        uid: user.uid,
        isInternal: true,
      };
    }
  } catch (_e) {}

  try {
    const stSnap = await getDoc(doc(staffDb, "staff_uids", user.uid));
    if (stSnap.exists()) {
      const d = stSnap.data() || {};
      if (d.active === true) {
        return {
          isAdmin: false,
          isStaff: true,
          inactiveStaff: false,
          staffCup: d.cup || "RR. HH.",
          staffUsername: d.username || "",
          email: emailLower,
          uid: user.uid,
          isInternal: true,
        };
      }
      return {
        isAdmin: false,
        isStaff: false,
        inactiveStaff: true,
        staffCup: d.cup || "",
        staffUsername: d.username || "",
        email: emailLower,
        uid: user.uid,
        isInternal: true,
      };
    }
  } catch (_e) {}

  return { ...EMPTY_STAFF_ROLE, email: emailLower, uid: user.uid, isInternal: true };
}

function notifyAuth() {
  for (const cb of authCallbacks) {
    try {
      cb(state);
    } catch (e) {
      console.error(e);
    }
  }
}

function markAuthPartReady(part) {
  if (part === "applicant") state.applicantReady = true;
  if (part === "staff") state.staffReady = true;
  if (state.applicantReady && state.staffReady) {
    state.authReady = true;
    window.__sapevStage = "ready";
    resolveReady(state);
  }
  notifyAuth();
}

window.__sapevStage = "waiting-auth";
const authFallbackTimer = setTimeout(() => {
  if (!state.authReady) {
    state.applicantReady = true;
    state.staffReady = true;
    state.authReady = true;
    window.__sapevStage = "ready-fallback";
    resolveReady(state);
    notifyAuth();
  }
}, 4500);

const withTimeout = (promise, ms, fallback) =>
  Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(fallback), ms))]);

onAuthStateChanged(applicantAuth, async (user) => {
  clearList(ownListUnsubs);
  clearList(ownDetailUnsubs);
  if (user && isInternalAuthEmail(user.email || "")) {
    // Nunca permitir que una cuenta interna (RR. HH. / C1-ADMIN) quede abierta en la sesion de voluntario.
    state.applicantUser = null;
    await fbSignOut(applicantAuth).catch(() => {});
  } else {
    state.applicantUser = user || null;
  }
  if (state.applicantReady && state.staffReady) clearTimeout(authFallbackTimer);
  markAuthPartReady("applicant");
});

onAuthStateChanged(staffAuth, async (user) => {
  if (isStaffSigningIn) return;
  clearList(staffListUnsubs);
  clearList(staffDetailUnsubs);
  clearList(rhUnsubs);
  if (!user) {
    state.staffUser = null;
    state.staffRole = { ...EMPTY_STAFF_ROLE };
    markAuthPartReady("staff");
    return;
  }
  if (!isInternalAuthEmail(user.email || "")) {
    state.staffUser = null;
    state.staffRole = { ...EMPTY_STAFF_ROLE };
    await fbSignOut(staffAuth).catch(() => {});
    markAuthPartReady("staff");
    return;
  }
  const role = await withTimeout(
    resolveStaffRole(user),
    4000,
    { ...EMPTY_STAFF_ROLE, email: user.email?.toLowerCase() || "", uid: user.uid, isInternal: true }
  );
  if (!role.isStaff) {
    state.staffUser = null;
    state.staffRole = { ...EMPTY_STAFF_ROLE };
    await fbSignOut(staffAuth).catch(() => {});
  } else {
    state.staffUser = user;
    state.staffRole = role;
  }
  if (state.applicantReady && state.staffReady) clearTimeout(authFallbackTimer);
  markAuthPartReady("staff");
});

export const SapevCloud = {
  ready: readyPromise,
  getState: () => state,
  getApplicantUser: () => state.applicantUser,
  getStaffUser: () => state.staffUser,
  getStaffRole: () => state.staffRole,
  // Compat helpers
  getUser: () => state.staffUser || state.applicantUser,
  getRole: () => state.staffRole,
  isReady: () => state.authReady,
  getConvocatoria: () => state.convocatoria,
  computeConvocatoriaStatus,
  parseArDateTimeMs,
  fmtArDateTime,
  getAppCheckStatus: () => ({ ...appCheckStatus }),
  presenceOnlineWindowMs: PRESENCE_WINDOW_MS,
  sensitiveDocKeys: [...SENSITIVE_DOC_KEYS],
  minorSensitiveDocKeys: [...MINOR_SENSITIVE_DOC_KEYS],
  hasPendingSensitiveDocs(appObj) {
    if (!appObj || !appObj.f) return false;
    const files = appObj.f.files && typeof appObj.f.files === "object" ? appObj.f.files : {};
    return SENSITIVE_DOC_KEYS.some((k) => Boolean(files[k] || appObj.f[k]));
  },
  defaultClosedMessage: DEFAULT_CLOSED_MESSAGE,
  resetContactEmail: RESET_CONTACT_EMAIL,
  async reauthenticateAdmin(claveRaw) {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isAdmin) {
      throw new Error("Solo el Administrador C1 puede autorizar esta acción.");
    }
    const clave = String(claveRaw || "").trim();
    if (!clave) throw new Error("Ingresá la clave de Administrador C1.");
    const cred = EmailAuthProvider.credential(user.email || ADMIN_AUTH_EMAIL, clave);
    try {
      await reauthenticateWithCredential(user, cred);
      return true;
    } catch (err) {
      const code = err && err.code ? err.code : "";
      if (code === "auth/wrong-password" || code === "auth/invalid-credential" || code === "auth/user-mismatch") {
        throw new Error("Clave de Administrador C1 incorrecta.");
      }
      throw new Error(friendlyAuthError(err));
    }
  },
  async changeAdminPassword(currentClaveRaw, newClaveRaw) {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isAdmin) {
      throw new Error("Solo el Administrador C1 puede cambiar su clave.");
    }
    const currentClave = String(currentClaveRaw || "").trim();
    const newClave = String(newClaveRaw || "").trim();
    if (!currentClave) throw new Error("Ingresá tu clave actual de Administrador C1.");
    if (newClave.length < 16) throw new Error("La nueva clave debe tener al menos 16 caracteres.");
    if (newClave === currentClave) throw new Error("La nueva clave debe ser distinta a la actual.");
    const cred = EmailAuthProvider.credential(user.email || ADMIN_AUTH_EMAIL, currentClave);
    try {
      await reauthenticateWithCredential(user, cred);
    } catch (err) {
      const code = err && err.code ? err.code : "";
      if (code === "auth/wrong-password" || code === "auth/invalid-credential" || code === "auth/user-mismatch") {
        throw new Error("La clave actual de Administrador C1 es incorrecta.");
      }
      throw new Error(friendlyAuthError(err));
    }
    try {
      await updatePassword(user, newClave);
      return true;
    } catch (err) {
      const code = err && err.code ? err.code : "";
      if (code === "auth/weak-password") {
        throw new Error("Firebase rechazó la clave por ser débil. Usá una clave más larga y variada.");
      }
      if (code === "auth/requires-recent-login") {
        throw new Error("Por seguridad, cerrá sesión, volvé a ingresar y repetí el cambio de clave.");
      }
      throw new Error(friendlyAuthError(err));
    }
  },
  validateFileMagicBytes,
  normalizeStaffCup,
  friendlyAuthError,
  sha256Hex,

  onAuthChange(cb) {
    authCallbacks.push(cb);
    if (state.authReady || state.applicantReady || state.staffReady) cb(state);
    return () => {
      authCallbacks = authCallbacks.filter((x) => x !== cb);
    };
  },

  subscribeConvocatoria(onUpdate) {
    return onSnapshot(
      doc(applicantDb, "config", "convocatoria"),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() || {};
          const rawRet = Number(d.docRetentionDays);
          const docRetentionDays = Number.isInteger(rawRet) && rawRet >= 0 && rawRet <= 365 ? rawRet : 0;
          const sched = normalizeConvSchedule(d);
          state.convocatoria = {
            applicationsOpen: d.applicationsOpen !== false,
            closedMessage: typeof d.closedMessage === "string" && d.closedMessage.trim()
              ? d.closedMessage.trim()
              : DEFAULT_CLOSED_MESSAGE,
            agEnabled: d.agEnabled === true,
            docRetentionDays,
            countdownMessage: typeof d.countdownMessage === "string" ? clip(d.countdownMessage.trim(), 500) : "",
            ...sched,
          };
        } else {
          state.convocatoria = {
            applicationsOpen: true,
            closedMessage: DEFAULT_CLOSED_MESSAGE,
            agEnabled: false,
            docRetentionDays: 0,
            startDate: "",
            startTime: "",
            endDate: "",
            endTime: "",
            startAtMs: 0,
            endAtMs: 0,
            countdownMessage: "",
          };
        }
        if (onUpdate) onUpdate(state.convocatoria);
      },
      () => {
        if (onUpdate) onUpdate(state.convocatoria);
      }
    );
  },

  async setConvocatoria(applicationsOpen, closedMessageRaw, agEnabledOpt, docRetentionDaysOpt, scheduleOpt, countdownMessageOpt) {
    if (!state.staffRole.isAdmin || !state.staffUser) {
      throw new Error("Solo el Administrador C1 puede abrir o cerrar las postulaciones.");
    }
    const msg = clip(String(closedMessageRaw || DEFAULT_CLOSED_MESSAGE).trim() || DEFAULT_CLOSED_MESSAGE, 1000);
    const agEnabled = agEnabledOpt === undefined ? state.convocatoria.agEnabled === true : Boolean(agEnabledOpt);
    const rawRet = docRetentionDaysOpt === undefined ? Number(state.convocatoria.docRetentionDays ?? 0) : Number(docRetentionDaysOpt);
    const docRetentionDays = Number.isFinite(rawRet) ? Math.min(365, Math.max(0, Math.round(rawRet))) : 0;
    const countdownMessage = countdownMessageOpt === undefined
      ? clip(String(state.convocatoria.countdownMessage || "").trim(), 500)
      : clip(String(countdownMessageOpt || "").trim(), 500);
    const schedInput = scheduleOpt === undefined ? state.convocatoria : (scheduleOpt || {});
    const rawStartDate = String(schedInput.startDate || "").trim();
    const rawStartTime = String(schedInput.startTime || "").trim();
    const rawEndDate = String(schedInput.endDate || "").trim();
    const rawEndTime = String(schedInput.endTime || "").trim();
    if (rawStartTime && !rawStartDate) {
      throw new Error("Indicá la fecha de inicio para la hora seleccionada.");
    }
    if (rawEndTime && !rawEndDate) {
      throw new Error("Indicá la fecha de finalización para la hora seleccionada.");
    }
    const startTime = rawStartDate ? (rawStartTime || "00:00") : "";
    const endTime = rawEndDate ? (rawEndTime || "23:59") : "";
    const startAtMs = rawStartDate ? parseArDateTimeMs(rawStartDate, startTime, "00:00") : 0;
    const endAtMs = rawEndDate ? parseArDateTimeMs(rawEndDate, endTime, "23:59") : 0;
    if (Number.isNaN(startAtMs)) {
      throw new Error("La fecha u hora de inicio no es válida.");
    }
    if (Number.isNaN(endAtMs)) {
      throw new Error("La fecha u hora de finalización no es válida.");
    }
    if (startAtMs > 0 && endAtMs > 0 && endAtMs <= startAtMs) {
      throw new Error("La fecha y hora de finalización debe ser posterior a la de inicio.");
    }
    const schedPayload = {
      startDate: rawStartDate,
      startTime,
      endDate: rawEndDate,
      endTime,
      startAtMs,
      endAtMs,
    };
    const path = "config/convocatoria";
    try {
      await setDoc(doc(staffDb, "config", "convocatoria"), {
        applicationsOpen: Boolean(applicationsOpen),
        closedMessage: msg,
        agEnabled,
        docRetentionDays,
        countdownMessage,
        ...schedPayload,
        updatedAt: serverTimestamp(),
      });
      state.convocatoria = {
        applicationsOpen: Boolean(applicationsOpen),
        closedMessage: msg,
        agEnabled,
        docRetentionDays,
        countdownMessage,
        ...schedPayload,
      };
      return state.convocatoria;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path, staffAuth);
    }
  },

  // ---- Personal Activo (total de credenciales vigentes, cero PII) + presencia en chat ----
  getEffectivePresenceCount() {
    if (!lastPresenceSummary) return 0;
    return Math.max(0, Math.round(Number(lastPresenceSummary.activeCount) || 0));
  },

  subscribePresenceSummary(onUpdate) {
    return onSnapshot(
      doc(applicantDb, "config", "presence_summary"),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() || {};
          const rawCount = Number(d.activeCount);
          const activeCount = Number.isFinite(rawCount) && rawCount >= 0 ? Math.min(50000, Math.round(rawCount)) : 0;
          const updatedAtMs = d.updatedAt && typeof d.updatedAt.toMillis === "function"
            ? d.updatedAt.toMillis()
            : 0;
          lastPresenceSummary = { activeCount, updatedAtMs, loaded: true };
          lastCredentialSummarySyncCount = activeCount;
        } else {
          lastPresenceSummary = { activeCount: 0, updatedAtMs: 0, loaded: true };
          lastCredentialSummarySyncCount = null;
        }
        if (onUpdate) {
          onUpdate({
            activeCount: lastPresenceSummary.activeCount,
            rawCount: lastPresenceSummary.activeCount,
            updatedAtMs: lastPresenceSummary.updatedAtMs,
          });
        }
      },
      () => {
        if (onUpdate) {
          onUpdate({
            activeCount: this.getEffectivePresenceCount(),
            rawCount: lastPresenceSummary.activeCount,
            updatedAtMs: lastPresenceSummary.updatedAtMs,
          });
        }
      }
    );
  },

  async syncCredentialSummary(countRaw, force = false) {
    if (!state.staffRole || !state.staffRole.isStaff || !staffAuth.currentUser) {
      return this.getEffectivePresenceCount();
    }
    const count = Math.max(0, Math.min(50000, Math.round(Number(countRaw) || 0)));
    if (!force && lastCredentialSummarySyncCount === count && lastPresenceSummary.loaded && lastPresenceSummary.updatedAtMs > 0) {
      return count;
    }
    try {
      await setDoc(doc(staffDb, "config", "presence_summary"), {
        activeCount: count,
        updatedAt: serverTimestamp(),
      });
      lastPresenceSummary = { activeCount: count, updatedAtMs: Date.now(), loaded: true };
      lastCredentialSummarySyncCount = count;
      return count;
    } catch (_err) {
      return this.getEffectivePresenceCount();
    }
  },

  async refreshCredentialSummaryFromServer(force = false) {
    if (!state.staffRole || !state.staffRole.isStaff || !staffAuth.currentUser) {
      return this.getEffectivePresenceCount();
    }
    try {
      const q = query(collection(staffDb, "public_credentials"), where("status", "==", "active"));
      const snap = await getCountFromServer(q);
      const count = Math.max(0, Math.min(50000, Math.round(Number(snap.data().count) || 0)));
      return await this.syncCredentialSummary(count, force);
    } catch (_err) {
      return this.getEffectivePresenceCount();
    }
  },

  async sendPresenceHeartbeat(scope = "applicant", online = true) {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user) return false;
    if (scope === "staff" && (!state.staffRole || !state.staffRole.isStaff)) {
      return false;
    }
    const isOnline = Boolean(online);
    const role = scope === "staff" ? "staff" : "vol";
    if (!isOnline && presenceActiveUid[scope] === user.uid && presenceLastOnline[scope] === false) {
      return true;
    }
    presenceActiveUid[scope] = user.uid;
    presenceLastOnline[scope] = isOnline;
    try {
      await setDoc(doc(db, "presence", user.uid), {
        role,
        online: isOnline,
        lastSeen: serverTimestamp(),
      });
      return true;
    } catch (_err) {
      return false;
    }
  },

  async clearPresence(scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    const uid = user ? user.uid : presenceActiveUid[scope];
    if (!uid || !user) {
      presenceActiveUid[scope] = "";
      presenceLastOnline[scope] = null;
      return;
    }
    if (scope === "staff" && (!state.staffRole || !state.staffRole.isStaff)) {
      presenceActiveUid[scope] = "";
      presenceLastOnline[scope] = null;
      return;
    }
    const role = scope === "staff" ? "staff" : "vol";
    presenceActiveUid[scope] = "";
    presenceLastOnline[scope] = false;
    try {
      await setDoc(doc(db, "presence", uid), {
        role,
        online: false,
        lastSeen: serverTimestamp(),
      });
    } catch (_err) {
      // Silenciar errores si la sesión ya venció o se cerró la pestaña.
    }
  },

  // ---- Sesion exclusiva de Direccion de RR. HH. / C1-ADMIN (solo por Clave) ----
  async signInWithClave(claveRaw) {
    const clave = String(claveRaw || "").trim();
    if (!clave) throw new Error("Ingresá tu clave de acceso.");
    isStaffSigningIn = true;

    try {
      // Validacion exclusiva en servidor (Firebase Authentication); sin hash ni auto-creacion de admin en cliente.
      try {
        const res = await signInWithEmailAndPassword(staffAuth, ADMIN_AUTH_EMAIL, clave);
        const role = await resolveStaffRole(res.user);
        if (!role.isAdmin) {
          await fbSignOut(staffAuth);
          throw new Error("Esta cuenta no tiene el rol de Administrador C1 habilitado en el servidor.");
        }
        state.staffUser = res.user;
        state.staffRole = role;
        state.staffReady = true;
        state.authReady = state.applicantReady && state.staffReady;
        notifyAuth();
        return state;
      } catch (err) {
        const code = err && err.code ? err.code : "";
        if (code === "auth/operation-not-allowed" || code === "auth/too-many-requests" || code === "auth/network-request-failed" || code === "auth/unauthorized-domain") {
          throw new Error(friendlyAuthError(err));
        }
        if (code && code !== "auth/invalid-credential" && code !== "auth/user-not-found" && code !== "auth/wrong-password") {
          throw new Error(friendlyAuthError(err));
        }
        if (!code) throw err;
      }

      // Compatibilidad con claves legadas de RR. HH. (solo cuentas ya creadas por C1-ADMIN).
      const keyHash = await sha256Hex(clave);
      const staffEmail = staffAuthEmailFromHash(keyHash);
      let res;
      try {
        res = await signInWithEmailAndPassword(staffAuth, staffEmail, clave);
      } catch (err) {
        const code = err && err.code ? err.code : "";
        if (code === "auth/operation-not-allowed") {
          throw new Error(friendlyAuthError(err));
        }
        if (code === "auth/invalid-credential" || code === "auth/user-not-found" || code === "auth/wrong-password") {
          throw new Error("Clave incorrecta o dada de baja.");
        }
        throw new Error(friendlyAuthError(err));
      }

      const role = await resolveStaffRole(res.user);
      if (!role.isStaff) {
        await fbSignOut(staffAuth);
        throw new Error(role.inactiveStaff ? "Tu clave de acceso fue dada de baja por el Administrador C1." : "Clave incorrecta o dada de baja.");
      }

      state.staffUser = res.user;
      state.staffRole = role;
      state.staffReady = true;
      state.authReady = state.applicantReady && state.staffReady;
      notifyAuth();
      return state;
    } finally {
      isStaffSigningIn = false;
    }
  },

  // ---- Sesion exclusiva de Miembros de RR. HH. (usuario C.U.P. + clave asignada por C1-ADMIN) ----
  async signInStaffWithCup(cupRaw, claveRaw) {
    const normCup = normalizeStaffCup(cupRaw);
    const clave = String(claveRaw || "").trim();
    if (!normCup) throw new Error("Ingresá tu usuario (C.U.P.).");
    if (!clave) throw new Error("Ingresá la clave asignada por el Administrador C1.");
    const staffEmail = staffAuthEmailFromCup(normCup);
    isStaffSigningIn = true;

    try {
      let res;
      try {
        res = await signInWithEmailAndPassword(staffAuth, staffEmail, clave);
      } catch (err) {
        const code = err && err.code ? err.code : "";
        if (code === "auth/operation-not-allowed") {
          throw new Error(friendlyAuthError(err));
        }
        if (code === "auth/invalid-credential" || code === "auth/user-not-found" || code === "auth/wrong-password") {
          throw new Error("C.U.P. o clave incorrectos, o cuenta dada de baja.");
        }
        throw new Error(friendlyAuthError(err));
      }

      const role = await resolveStaffRole(res.user);
      if (!role.isStaff || role.isAdmin) {
        await fbSignOut(staffAuth);
        throw new Error(role.inactiveStaff ? "Tu acceso de RR. HH. fue dado de baja por el Administrador C1." : "C.U.P. o clave incorrectos, o cuenta dada de baja.");
      }

      state.staffUser = res.user;
      state.staffRole = role;
      state.staffReady = true;
      state.authReady = state.applicantReady && state.staffReady;
      notifyAuth();
      return state;
    } finally {
      isStaffSigningIn = false;
    }
  },

  // ---- Sesion exclusiva de Postularme / Seguir mi postulacion / Mi perfil ----
  async signInApplicant(emailRaw, passwordRaw) {
    const email = String(emailRaw || "").trim().toLowerCase();
    const password = String(passwordRaw || "");
    if (!/\S+@\S+\.\S+/.test(email)) throw new Error("Ingresá un correo electrónico válido.");
    if (!password) throw new Error("Ingresá tu contraseña.");
    if (isInternalAuthEmail(email)) {
      throw new Error("Esta cuenta es de acceso interno. Ingresá en «Dirección de RR. HH.» con tu clave de acceso.");
    }
    try {
      const res = await signInWithEmailAndPassword(applicantAuth, email, password);
      state.applicantUser = res.user;
      state.applicantReady = true;
      state.authReady = state.applicantReady && state.staffReady;
      notifyAuth();
      return state;
    } catch (err) {
      throw new Error(friendlyAuthError(err));
    }
  },

  async registerOrSignInApplicant(emailRaw, passwordRaw) {
    const email = String(emailRaw || "").trim().toLowerCase();
    const password = String(passwordRaw || "");
    if (!/\S+@\S+\.\S+/.test(email)) throw new Error("Ingresá un correo electrónico válido.");
    if (password.length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");
    if (isInternalAuthEmail(email)) {
      throw new Error("Este correo está reservado para el sistema interno.");
    }
    try {
      const res = await createUserWithEmailAndPassword(applicantAuth, email, password);
      state.applicantUser = res.user;
      state.applicantReady = true;
      state.authReady = state.applicantReady && state.staffReady;
      notifyAuth();
      return state;
    } catch (err) {
      if (err && err.code === "auth/email-already-in-use") {
        try {
          const res = await signInWithEmailAndPassword(applicantAuth, email, password);
          state.applicantUser = res.user;
          state.applicantReady = true;
          state.authReady = state.applicantReady && state.staffReady;
          notifyAuth();
          return state;
        } catch (signErr) {
          if (signErr && (signErr.code === "auth/invalid-credential" || signErr.code === "auth/wrong-password")) {
            throw new Error(`Ya existe una cuenta con ese correo. Ingresá la contraseña correcta o solicitá el restablecimiento a ${RESET_CONTACT_EMAIL}.`);
          }
          throw new Error(friendlyAuthError(signErr));
        }
      }
      throw new Error(friendlyAuthError(err));
    }
  },

  // Solo el Administrador C1 puede enviar un enlace de restablecimiento de contrasena
  async sendPasswordReset(emailRaw) {
    if (!state.staffRole.isAdmin || !state.staffUser) {
      throw new Error(`Solo el Administrador C1 puede restablecer contraseñas. Escribí a ${RESET_CONTACT_EMAIL}.`);
    }
    const email = String(emailRaw || "").trim().toLowerCase();
    if (!/\S+@\S+\.\S+/.test(email)) throw new Error("El correo electrónico de la cuenta no es válido.");
    if (isInternalAuthEmail(email)) {
      throw new Error("Las claves de RR. HH. se renuevan dando de baja la clave anterior y creando una nueva.");
    }
    try {
      await sendPasswordResetEmail(applicantAuth, email);
    } catch (err) {
      throw new Error(friendlyAuthError(err));
    }
  },

  async linkLegacyApplicantAccount(appCode, emailRaw, tempPasswordRaw) {
    if (!state.staffRole.isAdmin || !state.staffUser) {
      throw new Error("Solo el Administrador C1 puede vincular cuentas.");
    }
    const email = String(emailRaw || "").trim().toLowerCase();
    const password = String(tempPasswordRaw || "").trim();
    if (!/\S+@\S+\.\S+/.test(email)) throw new Error("Correo electrónico inválido.");
    if (isInternalAuthEmail(email)) {
      throw new Error("Este correo está reservado para el sistema interno.");
    }
    if (password.length < 8) throw new Error("La contraseña inicial debe tener al menos 8 caracteres.");

    const secApp = initializeApp(cfg, `volCreator_${Date.now()}`);
    const secAuth = getAuth(secApp);
    let newUid = "";
    try {
      const cred = await createUserWithEmailAndPassword(secAuth, email, password);
      newUid = cred.user.uid;
    } catch (err) {
      if (err && err.code === "auth/email-already-in-use") {
        throw new Error("Ya existe una cuenta con ese correo electrónico. El postulante puede ingresar con su contraseña o podés enviarle un enlace de restablecimiento desde este panel.");
      }
      throw new Error(friendlyAuthError(err));
    } finally {
      await fbSignOut(secAuth).catch(() => {});
      await deleteApp(secApp).catch(() => {});
    }

    const path = `applications/${appCode}`;
    try {
      await updateDoc(doc(staffDb, "applications", appCode), {
        ownerUid: newUid,
        ownerEmail: email,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path, staffAuth);
    }
    try {
      await setDoc(doc(staffDb, "application_locks", `uid_${newUid}`), {
        appCode,
        ownerUid: newUid,
        createdAt: serverTimestamp(),
      });
    } catch (_e) {}
    return newUid;
  },

  async changeApplicantAccount(appCode, newEmailRaw, tempPasswordRaw) {
    if (!state.staffRole.isAdmin || !state.staffUser) {
      throw new Error("Solo el Administrador C1 puede cambiar el usuario o correo.");
    }
    const newEmail = String(newEmailRaw || "").trim().toLowerCase();
    const password = String(tempPasswordRaw || "").trim();
    if (!/\S+@\S+\.\S+/.test(newEmail)) throw new Error("Ingresá un nuevo correo electrónico válido.");
    if (isInternalAuthEmail(newEmail)) {
      throw new Error("Este correo está reservado para el sistema interno.");
    }
    if (password.length < 8) throw new Error("La contraseña temporal debe tener al menos 8 caracteres.");

    const path = `applications/${appCode}`;
    const appSnap = await getDoc(doc(staffDb, "applications", appCode)).catch((err) => {
      handleFirestoreError(err, OperationType.GET, path, staffAuth);
    });
    if (!appSnap || !appSnap.exists()) {
      throw new Error("No se encontró la postulación en la nube.");
    }
    const appData = appSnap.data() || {};
    const oldUid = String(appData.ownerUid || "");
    const oldEmail = String(appData.ownerEmail || appData.f?.mail || "").trim().toLowerCase();
    if (newEmail === oldEmail) {
      throw new Error("El nuevo correo es igual al actual. Si solo necesitás cambiar la contraseña, usá «Restablecer contraseña».");
    }

    const secApp = initializeApp(cfg, `volEmailReset_${Date.now()}`);
    const secAuth = getAuth(secApp);
    let newUid = "";
    try {
      const cred = await createUserWithEmailAndPassword(secAuth, newEmail, password);
      newUid = cred.user.uid;
    } catch (err) {
      if (err && err.code === "auth/email-already-in-use") {
        throw new Error("Ya existe una cuenta registrada con ese correo electrónico. Elegí otro correo o enviá un enlace de restablecimiento si le pertenece al voluntario.");
      }
      throw new Error(friendlyAuthError(err));
    } finally {
      await fbSignOut(secAuth).catch(() => {});
      await deleteApp(secApp).catch(() => {});
    }

    const nextForm = sanitizeForm({ ...(appData.f || {}), mail: newEmail, mail2: newEmail });
    try {
      await updateDoc(doc(staffDb, "applications", appCode), {
        ownerUid: newUid,
        ownerEmail: newEmail,
        f: nextForm,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path, staffAuth);
    }

    // Reemplazar candado uid_ para mantener unicidad de cuentas
    if (oldUid && oldUid !== newUid) {
      try {
        const oldLockRef = doc(staffDb, "application_locks", `uid_${oldUid}`);
        const oldLockSnap = await getDoc(oldLockRef);
        if (oldLockSnap.exists() && oldLockSnap.data()?.appCode === appCode) {
          await deleteDoc(oldLockRef);
        }
      } catch (_e) {}
    }
    try {
      await setDoc(doc(staffDb, "application_locks", `uid_${newUid}`), {
        appCode,
        ownerUid: newUid,
        createdAt: serverTimestamp(),
      });
    } catch (_e) {}

    // Sincronizar acceso al chat grupal de voluntarios si estaba aprobado
    if (appData.res === "ap") {
      if (oldUid && oldUid !== newUid) {
        await deleteDoc(doc(staffDb, "volunteer_access", oldUid)).catch(() => {});
      }
      await this.syncVolunteerAccess({
        ...appData,
        code: appCode,
        ownerUid: newUid,
        f: nextForm,
      }, true).catch(() => {});
    }

    return { oldEmail, newEmail, newUid };
  },

  async syncDocLockOnAdminEdit(appCode, oldDocRaw, newDocRaw, ownerUid) {
    if (!state.staffRole.isAdmin || !state.staffUser) return;
    const oldNorm = normalizeDocNumber(oldDocRaw);
    const newNorm = normalizeDocNumber(newDocRaw);
    if (oldNorm === newNorm) return;
    if (oldNorm.length >= 5) {
      try {
        const oldRef = doc(staffDb, "application_locks", `doc_${await sha256Hex(oldNorm)}`);
        const oldSnap = await getDoc(oldRef);
        if (oldSnap.exists() && oldSnap.data()?.appCode === appCode) {
          await deleteDoc(oldRef);
        }
      } catch (_e) {}
    }
    if (newNorm.length >= 5) {
      try {
        const newRef = doc(staffDb, "application_locks", `doc_${await sha256Hex(newNorm)}`);
        const newSnap = await getDoc(newRef);
        if (!newSnap.exists()) {
          await setDoc(newRef, {
            appCode,
            ownerUid: ownerUid || staffAuth.currentUser.uid,
            createdAt: serverTimestamp(),
          });
        }
      } catch (_e) {}
    }
  },

  async wipeAllTestData() {
    if (!state.staffRole.isAdmin || !state.staffUser) {
      throw new Error("Solo el Administrador C1 puede limpiar los datos de prueba.");
    }
    if (!cfg || cfg.allowDestructiveWipe !== true) {
      throw new Error("Operación bloqueada en producción para proteger las inscripciones reales existentes.");
    }
    const MAX_ROUNDS = 25;
    let deletedApps = 0;
    let deletedLocks = 0;
    let deletedChat = 0;
    let deletedVolChat = 0;
    let deletedVolAccess = 0;
    let deletedPubCreds = 0;
    let deletedAudit = 0;
    let failedCount = 0;

    const drainCollection = async (colName, batchLimit, counterFn) => {
      for (let round = 0; round < MAX_ROUNDS; round++) {
        const snap = await getDocs(query(collection(staffDb, colName), limit(batchLimit)));
        if (snap.empty) break;
        let roundDeleted = 0;
        for (const d of snap.docs) {
          try {
            await deleteDoc(d.ref);
            roundDeleted++;
            counterFn();
          } catch (_e) {
            failedCount++;
          }
        }
        if (snap.size < batchLimit || roundDeleted === 0) break;
      }
    };

    // 1) Eliminar todas las postulaciones y sus subcolecciones/archivos (con tope de seguridad)
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const appsSnap = await getDocs(query(collection(staffDb, "applications"), limit(100)));
      if (appsSnap.empty) break;
      let roundDeleted = 0;
      for (const appDoc of appsSnap.docs) {
        try {
          await this.deleteApplication(appDoc.id);
          roundDeleted++;
          deletedApps++;
        } catch (_e) {
          failedCount++;
        }
      }
      if (appsSnap.size < 100 || roundDeleted === 0) break;
    }

    // 2) Limpiar candados, verificaciones públicas, accesos y chats (audit_logs es inborrable y se preserva siempre)
    await drainCollection("application_locks", 200, () => { deletedLocks++; });
    await drainCollection("public_credentials", 200, () => { deletedPubCreds++; });
    await drainCollection("volunteer_access", 200, () => { deletedVolAccess++; });
    await drainCollection("volunteer_chat", 200, () => { deletedVolChat++; });
    await drainCollection("rh_chat", 200, () => { deletedChat++; });
    await this.syncCredentialSummary(0, true).catch(() => {});

    // 3) Limpiar datos locales de prueba de este navegador
    try {
      localStorage.removeItem("sapev");
    } catch (_e) {}
    try {
      if (typeof indexedDB !== "undefined") {
        indexedDB.deleteDatabase("sapev-files");
        indexedDB.deleteDatabase("sapev_files");
      }
    } catch (_e) {}

    // 4) Registrar evento en el historial inmutable de auditoría
    await this.addAuditLog(state.staffRole.staffCup || "C1-ADMIN", "-", "Inicio desde cero: datos de prueba eliminados (auditoría preservada)");

    return { deletedApps, deletedLocks, deletedChat, deletedVolChat, deletedVolAccess, deletedPubCreds, deletedAudit, failedCount };
  },

  async signOutApplicant() {
    await this.clearPresence("applicant");
    clearList(ownListUnsubs);
    clearList(ownDetailUnsubs);
    state.applicantUser = null;
    await fbSignOut(applicantAuth);
    notifyAuth();
  },

  async signOutStaff() {
    await this.clearPresence("staff");
    clearList(staffListUnsubs);
    clearList(staffDetailUnsubs);
    clearList(rhUnsubs);
    state.staffUser = null;
    state.staffRole = { ...EMPTY_STAFF_ROLE };
    await fbSignOut(staffAuth);
    notifyAuth();
  },

  async signOut() {
    await Promise.allSettled([this.signOutApplicant(), this.signOutStaff()]);
  },

  async refreshRole() {
    if (!staffAuth.currentUser) return state.staffRole;
    state.staffRole = await resolveStaffRole(staffAuth.currentUser);
    notifyAuth();
    return state.staffRole;
  },

  clearApplicantSubscriptions() {
    clearList(ownListUnsubs);
    clearList(ownDetailUnsubs);
    clearList(applicantVolChatUnsubs);
    clearList(applicantPortalUnsubs);
    clearList(socialDetailUnsubs);
    clearList(dmMsgUnsubs);
    clearList(groupMsgUnsubs);
  },

  clearApplicantDetailSubscriptions() {
    clearList(ownDetailUnsubs);
  },

  clearVolunteerChatSubscriptions(scope = "applicant") {
    clearList(scope === "staff" ? staffVolChatUnsubs : applicantVolChatUnsubs);
  },

  clearPortalSubscriptions(scope = "applicant") {
    clearList(scope === "staff" ? staffPortalUnsubs : applicantPortalUnsubs);
  },

  clearSocialDetailSubscriptions() {
    clearList(socialDetailUnsubs);
  },

  clearDirectMessagesSubscriptions() {
    clearList(dmMsgUnsubs);
  },

  clearCustomGroupMessagesSubscriptions() {
    clearList(groupMsgUnsubs);
  },

  clearStaffSubscriptions() {
    clearList(staffListUnsubs);
    clearList(staffDetailUnsubs);
    clearList(rhUnsubs);
    clearList(staffVolChatUnsubs);
    clearList(staffPortalUnsubs);
    clearList(groupMsgUnsubs);
  },

  clearStaffDetailSubscriptions() {
    clearList(staffDetailUnsubs);
  },

  clearSubscriptions() {
    this.clearApplicantSubscriptions();
    this.clearStaffSubscriptions();
  },

  subscribeStaffApplications(onUpdate, onError, maxLimit = 200) {
    clearList(staffListUnsubs);
    if (!state.staffRole.isStaff || !state.staffUser) return;
    const path = "applications";
    const safeLimit = Math.min(Math.max(Number(maxLimit) || 200, 50), 2000);
    const q = query(collection(staffDb, path), orderBy("at", "desc"), limit(safeLimit));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map(docToApp);
        onUpdate(list, { hasMore: snap.docs.length >= safeLimit, limit: safeLimit });
      },
      (err) => {
        if (onError) onError(err);
        handleFirestoreError(err, OperationType.LIST, path, staffAuth);
      }
    );
    staffListUnsubs.push(unsub);
  },

  subscribeOwnApplications(onUpdate, onError) {
    clearList(ownListUnsubs);
    const user = applicantAuth.currentUser;
    if (!user) return;
    const emailLower = user.email ? user.email.toLowerCase() : "";
    const byUid = new Map();
    const byEmail = new Map();

    const emit = () => {
      const merged = new Map([...byEmail, ...byUid]);
      const list = [...merged.values()].sort((a, b) => (b.at || 0) - (a.at || 0));
      onUpdate(list);
      if (user.emailVerified && emailLower) {
        for (const item of list) {
          if (!item.ownerUid && item.ownerEmail === emailLower) {
            updateDoc(doc(applicantDb, "applications", item.code), {
              ownerUid: user.uid,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
      }
    };

    const q1 = query(collection(applicantDb, "applications"), where("ownerUid", "==", user.uid), limit(50));
    ownListUnsubs.push(
      onSnapshot(
        q1,
        (snap) => {
          byUid.clear();
          snap.docs.forEach((d) => {
            const appItem = docToApp(d);
            byUid.set(appItem.code, appItem);
          });
          emit();
        },
        (err) => {
          if (onError) onError(err);
          handleFirestoreError(err, OperationType.LIST, "applications", applicantAuth);
        }
      )
    );

    if (user.emailVerified && emailLower) {
      const q2 = query(collection(applicantDb, "applications"), where("ownerEmail", "==", emailLower), limit(50));
      ownListUnsubs.push(
        onSnapshot(
          q2,
          (snap) => {
            byEmail.clear();
            snap.docs.forEach((d) => {
              const appItem = docToApp(d);
              byEmail.set(appItem.code, appItem);
            });
            emit();
          },
          (err) => {
            if (onError) onError(err);
            handleFirestoreError(err, OperationType.LIST, "applications", applicantAuth);
          }
        )
      );
    }
  },

  subscribeApplicantAppDetails(code, onUpdate) {
    clearList(ownDetailUnsubs);
    if (!code || !applicantAuth.currentUser) return;
    const base = `applications/${code}`;
    const snapData = { msgs: [], hist: [], san: [], cert: [], hh: [], pts: [], tasks: [] };
    const push = () => onUpdate({ ...snapData });

    ownDetailUnsubs.push(
      onSnapshot(
        query(collection(applicantDb, `${base}/messages`), orderBy("at", "asc"), limit(200)),
        (s) => { snapData.msgs = s.docs.map((d) => d.data()); push(); },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/messages`, applicantAuth)
      )
    );
    ownDetailUnsubs.push(
      onSnapshot(
        query(collection(applicantDb, `${base}/history`), orderBy("at", "asc"), limit(100)),
        (s) => { snapData.hist = s.docs.map((d) => [d.data().at || 0, d.data().t || ""]); push(); },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/history`, applicantAuth)
      )
    );
    ownDetailUnsubs.push(
      onSnapshot(
        query(collection(applicantDb, `${base}/sanctions`), orderBy("at", "asc"), limit(100)),
        (s) => { snapData.san = s.docs.map((d) => ({ ...d.data(), id: d.id })); push(); },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/sanctions`, applicantAuth)
      )
    );
    ownDetailUnsubs.push(
      onSnapshot(
        query(collection(applicantDb, `${base}/certifications`), orderBy("at", "asc"), limit(100)),
        (s) => { snapData.cert = s.docs.map((d) => ({ ...d.data(), id: d.id })); push(); },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/certifications`, applicantAuth)
      )
    );
    ownDetailUnsubs.push(
      onSnapshot(
        query(collection(applicantDb, `${base}/merit_points`), orderBy("at", "desc"), limit(200)),
        (s) => { snapData.pts = s.docs.map((d) => ({ ...d.data(), id: d.id })); push(); },
        () => {}
      )
    );
    ownDetailUnsubs.push(
      onSnapshot(
        query(collection(applicantDb, `${base}/tasks`), orderBy("startedAt", "desc"), limit(200)),
        (s) => { snapData.tasks = s.docs.map((d) => ({ ...d.data(), id: d.id })); push(); },
        () => {}
      )
    );
  },

  subscribeStaffAppDetails(code, includeInternalNotes, onUpdate) {
    clearList(staffDetailUnsubs);
    if (!code || !staffAuth.currentUser || !state.staffRole.isStaff) return;
    const base = `applications/${code}`;
    const snapData = { msgs: [], hist: [], san: [], cert: [], hh: [], pts: [], tasks: [] };
    const push = () => onUpdate({ ...snapData });

    staffDetailUnsubs.push(
      onSnapshot(
        query(collection(staffDb, `${base}/messages`), orderBy("at", "asc"), limit(200)),
        (s) => { snapData.msgs = s.docs.map((d) => d.data()); push(); },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/messages`, staffAuth)
      )
    );
    staffDetailUnsubs.push(
      onSnapshot(
        query(collection(staffDb, `${base}/history`), orderBy("at", "asc"), limit(100)),
        (s) => { snapData.hist = s.docs.map((d) => [d.data().at || 0, d.data().t || ""]); push(); },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/history`, staffAuth)
      )
    );
    staffDetailUnsubs.push(
      onSnapshot(
        query(collection(staffDb, `${base}/sanctions`), orderBy("at", "asc"), limit(100)),
        (s) => { snapData.san = s.docs.map((d) => ({ ...d.data(), id: d.id })); push(); },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/sanctions`, staffAuth)
      )
    );
    staffDetailUnsubs.push(
      onSnapshot(
        query(collection(staffDb, `${base}/certifications`), orderBy("at", "asc"), limit(100)),
        (s) => { snapData.cert = s.docs.map((d) => ({ ...d.data(), id: d.id })); push(); },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/certifications`, staffAuth)
      )
    );
    staffDetailUnsubs.push(
      onSnapshot(
        query(collection(staffDb, `${base}/merit_points`), orderBy("at", "desc"), limit(200)),
        (s) => { snapData.pts = s.docs.map((d) => ({ ...d.data(), id: d.id })); push(); },
        () => {}
      )
    );
    staffDetailUnsubs.push(
      onSnapshot(
        query(collection(staffDb, `${base}/tasks`), orderBy("startedAt", "desc"), limit(200)),
        (s) => { snapData.tasks = s.docs.map((d) => ({ ...d.data(), id: d.id })); push(); },
        () => {}
      )
    );
    if (includeInternalNotes) {
      staffDetailUnsubs.push(
        onSnapshot(
          query(collection(staffDb, `${base}/internal_notes`), orderBy("at", "asc"), limit(100)),
          (s) => { snapData.hh = s.docs.map((d) => d.data()); push(); },
          (err) => handleFirestoreError(err, OperationType.LIST, `${base}/internal_notes`, staffAuth)
        )
      );
    }
  },

  subscribeRhWorkspace({ onStaff, onChat, onAudit }) {
    clearList(rhUnsubs);
    if (!state.staffRole.isStaff || !state.staffUser) return;

    rhUnsubs.push(
      onSnapshot(
        query(collection(staffDb, "rh_chat"), orderBy("at", "asc"), limit(150)),
        (s) => onChat(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
        (err) => handleFirestoreError(err, OperationType.LIST, "rh_chat", staffAuth)
      )
    );

    rhUnsubs.push(
      onSnapshot(
        query(collection(staffDb, "audit_logs"), orderBy("at", "desc"), limit(60)),
        (s) => onAudit(s.docs.map((d) => [d.data().at || 0, d.data().u || "", d.data().code || "", d.data().t || ""])),
        (err) => handleFirestoreError(err, OperationType.LIST, "audit_logs", staffAuth)
      )
    );

    if (state.staffRole.isAdmin) {
      rhUnsubs.push(
        onSnapshot(
          query(collection(staffDb, "staff_uids"), limit(100)),
          (s) => onStaff(s.docs.map((d) => d.data())),
          (err) => handleFirestoreError(err, OperationType.LIST, "staff_uids", staffAuth)
        )
      );
    }
  },

  async findOwnApplicationCode() {
    const user = applicantAuth.currentUser;
    if (!user) return "";
    try {
      const snap = await getDocs(
        query(collection(applicantDb, "applications"), where("ownerUid", "==", user.uid), limit(1))
      );
      if (!snap.empty) return snap.docs[0].id;
    } catch (_e) {}
    return "";
  },

  async createApplication(appObj, pendingFilesMap = {}) {
    const user = applicantAuth.currentUser;
    if (!user || !user.email) {
      throw new Error("Creá tu cuenta o iniciá sesión antes de enviar tu postulación.");
    }
    const convStatusPre = computeConvocatoriaStatus(state.convocatoria, Date.now());
    if (!convStatusPre.open) {
      const closedErr = new Error(convStatusPre.message || state.convocatoria?.closedMessage || DEFAULT_CLOSED_MESSAGE);
      closedErr.code = "sapev/closed";
      throw closedErr;
    }
    const existingCode = await this.findOwnApplicationCode();
    if (existingCode) {
      const dupErr = new Error(
        `Ya existe una postulación registrada con tu cuenta (código ${existingCode}). No podés enviar una postulación duplicada. Podés consultarla en «Seguir mi postulación».`
      );
      dupErr.code = "sapev/duplicate-account";
      throw dupErr;
    }

    const path = `applications/${appObj.code}`;
    const payload = toAppPayload(appObj, user.uid, user.email.toLowerCase(), true);
    if (!payload.f.foto) {
      const photoErr = new Error("Subí tu fotografía de perfil (para la credencial). Es obligatoria.");
      photoErr.code = "sapev/photo-required";
      throw photoErr;
    }
    if (payload.f.pu === "ag") {
      const agAge = calcAge(payload.f.fn);
      const fautMime = String(payload.f.files?.faut?.type || "").toLowerCase().split(";")[0];
      const agImgMimes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
      let agMsg = "";
      if (!state.convocatoria || state.convocatoria.agEnabled !== true) {
        agMsg = "Por el momento las postulaciones para Ayudante General se encuentran deshabilitadas.";
      } else if (payload.f.nc !== "AR" || payload.f.rc !== "AR") {
        agMsg = "Ayudante General está disponible únicamente para personas nacidas y residentes en la República Argentina.";
      } else if (!Number.isFinite(agAge) || agAge < 16 || agAge > 19) {
        agMsg = "Para Ayudante General se requiere tener entre 16 y 19 años.";
      } else if (!String(payload.f.colegio || "").trim()) {
        agMsg = "Ayudante General: indicá el nombre de tu establecimiento de nivel medio.";
      } else if (payload.f.orient !== "Bachillerato" && payload.f.orient !== "Escuela Técnica") {
        agMsg = "Ayudante General: elegí tu modalidad de nivel medio (Bachillerato o Escuela Técnica).";
      } else if (!String(payload.f.curso || "").trim()) {
        agMsg = "Ayudante General: indicá el año o curso que estás cursando.";
      } else if (agAge < 18) {
        if (!String(payload.f.tut_nom || "").trim() || !/^\d{7,8}$/.test(String(payload.f.tut_doc || "").replace(/\D/g, "")) || !String(payload.f.tut_tel || "").trim()) {
          agMsg = "Por tener 16 o 17 años, completá los datos del/de la tutor/a legal (nombre, DNI de 7 u 8 dígitos y teléfono).";
        } else if (!payload.f.files?.faut || !agImgMimes.includes(fautMime)) {
          agMsg = "Por tener 16 o 17 años, adjuntá la Autorización completada en formato imagen (JPG, PNG, WEBP o GIF).";
        } else if (!payload.f.files?.ftdoc) {
          agMsg = "Por tener 16 o 17 años, adjuntá el frente del DNI de tu tutor/a legal.";
        }
      } else if (payload.f.files?.faut && !agImgMimes.includes(fautMime)) {
        agMsg = "La Autorización debe subirse en formato imagen (JPG, PNG, WEBP o GIF).";
      }
      if (agMsg) {
        const agErr = new Error(agMsg);
        agErr.code = "sapev/ag-invalid";
        throw agErr;
      }
    }
    payload.res = "";
    payload.cred = false;
    payload.cat = "";
    payload.cup = "";
    payload.et = ["P", "P", "P"];

    const uidLockId = `uid_${user.uid}`;
    const normDoc = normalizeDocNumber(payload.f.doc);
    const docLockId = normDoc.length >= 5 ? `doc_${await sha256Hex(normDoc)}` : "";

    const batch = writeBatch(applicantDb);
    batch.set(doc(applicantDb, "applications", appObj.code), payload);
    batch.set(doc(applicantDb, "application_locks", uidLockId), {
      appCode: appObj.code,
      ownerUid: user.uid,
      createdAt: serverTimestamp(),
    });
    if (docLockId) {
      batch.set(doc(applicantDb, "application_locks", docLockId), {
        appCode: appObj.code,
        ownerUid: user.uid,
        createdAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
    } catch (err) {
      const msg = String(err?.code || err?.message || "");
      if (msg.includes("permission-denied") || msg.includes("PERMISSION_DENIED") || msg.includes("Missing or insufficient permissions")) {
        try {
          const convSnap = await getDoc(doc(applicantDb, "config", "convocatoria"));
          if (convSnap.exists()) {
            const convStatusErr = computeConvocatoriaStatus(convSnap.data(), Date.now());
            if (!convStatusErr.open) {
              const closedErr = new Error(convStatusErr.message || convSnap.data()?.closedMessage || DEFAULT_CLOSED_MESSAGE);
              closedErr.code = "sapev/closed";
              throw closedErr;
            }
          }
          if (payload.f.pu === "ag" && (!convSnap.exists() || convSnap.data()?.agEnabled !== true)) {
            const agErr = new Error("Por el momento las postulaciones para Ayudante General se encuentran deshabilitadas.");
            agErr.code = "sapev/ag-invalid";
            throw agErr;
          }
        } catch (convErr) {
          if (convErr && (convErr.code === "sapev/closed" || convErr.code === "sapev/ag-invalid")) throw convErr;
        }
        const ownCode = await this.findOwnApplicationCode();
        const dupErr = new Error(
          ownCode
            ? `Ya existe una postulación registrada con tu cuenta (código ${ownCode}). No podés enviar una postulación duplicada. Podés consultarla en «Seguir mi postulación».`
            : `No pudimos registrar la postulación porque ya existe una postulación con esta cuenta o número de documento. Si creés que es un error, escribí a ${RESET_CONTACT_EMAIL}.`
        );
        dupErr.code = ownCode ? "sapev/duplicate-account" : "sapev/duplicate";
        throw dupErr;
      }
      handleFirestoreError(err, OperationType.CREATE, path, applicantAuth);
    }

    await this.addHistory(appObj.code, "Postulación recibida", "applicant");

    const fileEntries = Object.entries(pendingFilesMap || {});
    if (fileEntries.length) {
      for (const [k, fileBlob] of fileEntries) {
        await this.uploadFile(appObj.code, k, fileBlob, false, "applicant");
      }
    }
    return appObj.code;
  },

  async updateApplicationFields(code, appObj, patchKeys, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const path = `applications/${code}`;
    const clean = toAppPayload(appObj, appObj.ownerUid, appObj.ownerEmail, false);
    const patch = { updatedAt: serverTimestamp() };
    for (const k of patchKeys) {
      if (k in clean) patch[k] = clean[k];
    }
    try {
      await updateDoc(doc(db, "applications", code), patch);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path, auth);
    }
  },

  async deleteApplication(code) {
    if (!state.staffRole.isAdmin || !state.staffUser) throw new Error("Solo el Administrador C1 puede eliminar postulaciones.");
    const path = `applications/${code}`;
    try {
      const appSnap = await getDoc(doc(staffDb, "applications", code)).catch(() => null);
      const appData = appSnap && appSnap.exists() ? appSnap.data() || {} : {};
      const ownerUid = String(appData.ownerUid || "");
      const normDoc = normalizeDocNumber(appData.f?.doc || "");

      for (const sub of ["messages", "history", "sanctions", "certifications", "internal_notes", "merit_points", "tasks"]) {
        const snap = await getDocs(query(collection(staffDb, `${path}/${sub}`), limit(200)));
        for (const d of snap.docs) {
          await deleteDoc(d.ref).catch(() => {});
        }
      }
      const filesSnap = await getDocs(query(collection(staffDb, `${path}/files`), limit(50)));
      for (const fd of filesSnap.docs) {
        const fMeta = fd.data() || {};
        if (fMeta.storageBackend === "storage" && fMeta.storagePath) {
          try {
            const { mod, storage } = await loadStorageForScope("staff");
            await mod.deleteObject(mod.ref(storage, fMeta.storagePath)).catch(() => {});
          } catch (_e) {}
        }
        const chSnap = await getDocs(query(collection(staffDb, `${path}/files/${fd.id}/chunks`), limit(MAX_CHUNKS)));
        for (const cd of chSnap.docs) {
          await deleteDoc(cd.ref).catch(() => {});
        }
        await deleteDoc(fd.ref).catch(() => {});
      }
      await deleteDoc(doc(staffDb, "applications", code));
      await deleteDoc(doc(staffDb, "public_credentials", code)).catch(() => {});
      if (ownerUid) {
        await deleteDoc(doc(staffDb, "volunteer_access", ownerUid)).catch(() => {});
        await deleteDoc(doc(staffDb, "volunteer_profiles", ownerUid)).catch(() => {});
      }

      const lockIds = [];
      if (ownerUid) lockIds.push(`uid_${ownerUid}`);
      if (normDoc.length >= 5) lockIds.push(`doc_${await sha256Hex(normDoc)}`);
      for (const lockId of lockIds) {
        try {
          const lRef = doc(staffDb, "application_locks", lockId);
          const lSnap = await getDoc(lRef);
          if (lSnap.exists() && lSnap.data()?.appCode === code) {
            await deleteDoc(lRef);
          }
        } catch (_e) {}
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path, staffAuth);
    }
  },

  async purgeSensitiveDocs(code, appObj, reason = "retencion") {
    if (!state.staffRole.isAdmin || !state.staffUser) {
      throw new Error("Solo el Administrador C1 puede depurar DNIs y autorizaciones.");
    }
    if (!code || !appObj || !appObj.f) return { deletedFiles: 0, clearedKeys: [] };
    const base = `applications/${code}/files`;
    const filesObj = appObj.f.files && typeof appObj.f.files === "object" ? { ...appObj.f.files } : {};
    const clearedKeys = [];
    let deletedFiles = 0;

    for (const k of SENSITIVE_DOC_KEYS) {
      const meta = filesObj[k];
      const fileId = (meta && typeof meta.fileId === "string" && meta.fileId) ? meta.fileId : `file_${k}`;
      const hadKey = Boolean(meta || appObj.f[k]);
      try {
        const metaSnap = await getDoc(doc(staffDb, base, fileId)).catch(() => null);
        const fMeta = metaSnap && metaSnap.exists() ? (metaSnap.data() || {}) : {};
        if (fMeta.storageBackend === "storage" && fMeta.storagePath) {
          try {
            const { mod, storage } = await loadStorageForScope("staff");
            await mod.deleteObject(mod.ref(storage, fMeta.storagePath)).catch(() => {});
          } catch (_e) {}
        }
        const chSnap = await getDocs(query(collection(staffDb, `${base}/${fileId}/chunks`), limit(MAX_CHUNKS)));
        for (const cd of chSnap.docs) {
          await deleteDoc(cd.ref).catch(() => {});
        }
        await deleteDoc(doc(staffDb, base, fileId)).catch(() => {});
        if (hadKey) deletedFiles++;
      } catch (_e) {}
      if (hadKey) {
        clearedKeys.push(k);
        delete filesObj[k];
        appObj.f[k] = "";
      }
    }

    const purgedAt = Date.now();
    const safeReason = clip(String(reason || "retencion"), 40);
    appObj.f.files = filesObj;
    appObj.docsPurgedAt = purgedAt;
    appObj.docsPurgedReason = safeReason;

    await this.updateApplicationFields(code, appObj, ["f", "docsPurgedAt", "docsPurgedReason"], "staff");
    return { deletedFiles, clearedKeys, purgedAt };
  },

  async revokeVolunteerAccess(appObj) {
    if (!state.staffRole.isAdmin || !state.staffUser) {
      throw new Error("Solo el Administrador C1 puede dar de baja voluntarios.");
    }
    if (!appObj || !appObj.code) throw new Error("Postulación inválida.");
    appObj.baja = true;
    appObj.bajaAt = Date.now();
    appObj.cred = false;
    await this.updateApplicationFields(appObj.code, appObj, ["baja", "bajaAt", "cred"], "staff");
    await this.syncVolunteerAccess(appObj, false).catch(() => {});
    await this.syncPublicCredential(appObj).catch(() => {});
    return appObj;
  },

  async addMessage(code, w, text, senderLabel, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user) throw new Error("Iniciá sesión para enviar mensajes.");
    const cleanText = clip(String(text || "").trim(), 2000);
    if (!cleanText) return;
    const now = Date.now();
    const senderKind = w === "t" ? "t" : "u";
    const msgId = makeId("m");
    const path = `applications/${code}/messages/${msgId}`;
    try {
      await setDoc(doc(db, "applications", code, "messages", msgId), {
        w: senderKind,
        t: cleanText,
        senderUid: user.uid,
        senderLabel: clip(senderLabel || user.email || "Usuario", 160),
        at: now,
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, "applications", code), {
        lastMsgAt: now,
        lastMsgBy: senderKind,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, auth);
    }
  },

  async addHistory(code, text, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user) return;
    const cleanText = clip(String(text || "").trim(), 500);
    if (!cleanText) return;
    const histId = makeId("h");
    const path = `applications/${code}/history/${histId}`;
    try {
      await setDoc(doc(db, "applications", code, "history", histId), {
        t: cleanText,
        at: Date.now(),
        actorUid: user.uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, auth);
    }
  },

  async addSanction(code, text, uLabel) {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isStaff) return;
    const sanId = makeId("san");
    const path = `applications/${code}/sanctions/${sanId}`;
    try {
      await setDoc(doc(staffDb, "applications", code, "sanctions", sanId), {
        t: clip(text, 2000),
        at: Date.now(),
        u: clip(uLabel, 200),
        actorUid: user.uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, staffAuth);
    }
  },

  async addCertification(code, text, uLabel, fileObj) {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isStaff) return;
    let fileId = "";
    let name = "";
    let type = "";
    if (fileObj) {
      fileId = makeId("certf");
      const meta = await this.uploadFile(code, fileId, fileObj, true, "staff");
      name = meta.name;
      type = meta.type;
    }
    const certId = makeId("cert");
    const path = `applications/${code}/certifications/${certId}`;
    try {
      await setDoc(doc(staffDb, "applications", code, "certifications", certId), {
        t: clip(text || name, 2000),
        at: Date.now(),
        u: clip(uLabel, 200),
        name: clip(name, 240),
        type: clip(type, 120),
        fileId: clip(fileId, 128),
        actorUid: user.uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, staffAuth);
    }
  },

  async deleteSanction(code, sanId) {
    if (!state.staffRole.isAdmin || !state.staffUser) throw new Error("Solo el Administrador C1 puede eliminar sanciones.");
    if (!code || !sanId) throw new Error("Identificador de sanción inválido.");
    const path = `applications/${code}/sanctions/${sanId}`;
    try {
      await deleteDoc(doc(staffDb, "applications", code, "sanctions", sanId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path, staffAuth);
    }
  },

  async deleteCertification(code, certId, fileId) {
    if (!state.staffRole.isAdmin || !state.staffUser) throw new Error("Solo el Administrador C1 puede eliminar certificaciones.");
    if (!code || !certId) throw new Error("Identificador de certificación inválido.");
    const path = `applications/${code}/certifications/${certId}`;
    try {
      if (fileId) {
        const fRef = doc(staffDb, "applications", code, "files", fileId);
        const fSnap = await getDoc(fRef).catch(() => null);
        const fMeta = fSnap && fSnap.exists() ? (fSnap.data() || {}) : {};
        if (fMeta.storageBackend === "storage" && fMeta.storagePath) {
          try {
            const { mod, storage } = await loadStorageForScope("staff");
            await mod.deleteObject(mod.ref(storage, fMeta.storagePath)).catch(() => {});
          } catch (_e) {}
        }
        const chSnap = await getDocs(query(collection(staffDb, `applications/${code}/files/${fileId}/chunks`), limit(MAX_CHUNKS))).catch(() => null);
        if (chSnap) {
          for (const cd of chSnap.docs) {
            await deleteDoc(cd.ref).catch(() => {});
          }
        }
        await deleteDoc(fRef).catch(() => {});
      }
      await deleteDoc(doc(staffDb, "applications", code, "certifications", certId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path, staffAuth);
    }
  },

  async addInternalNote(code, text, uLabel) {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isStaff) return;
    const noteId = makeId("hh");
    const path = `applications/${code}/internal_notes/${noteId}`;
    try {
      await setDoc(doc(staffDb, "applications", code, "internal_notes", noteId), {
        t: clip(text, 2000),
        at: Date.now(),
        u: clip(uLabel, 200),
        actorUid: user.uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, staffAuth);
    }
  },

  async addRhChat(text, uLabel) {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isStaff) return;
    const cleanText = clip(String(text || "").trim(), 2000);
    if (!cleanText) return;
    const msgId = makeId("rh");
    const path = `rh_chat/${msgId}`;
    try {
      await setDoc(doc(staffDb, "rh_chat", msgId), {
        u: clip(uLabel, 200),
        t: cleanText,
        senderUid: user.uid,
        at: Date.now(),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, staffAuth);
    }
  },

  async deleteRhChat(msgId) {
    if (!state.staffRole.isAdmin || !state.staffUser) {
      throw new Error("Solo el Administrador C1 puede eliminar mensajes del chat interno.");
    }
    if (!msgId) return;
    const path = `rh_chat/${msgId}`;
    try {
      await deleteDoc(doc(staffDb, "rh_chat", msgId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path, staffAuth);
    }
  },

  // ---- Verificación pública de credenciales por QR (sin datos personales sensibles) ----
  async syncPublicCredential(appObj) {
    if (!state.staffRole.isStaff || !state.staffUser || !appObj || !appObj.code) return;
    const path = `public_credentials/${appObj.code}`;
    const fullName = clip(`${appObj.f?.nom || ""} ${appObj.f?.ape || ""}`.trim(), 240);
    const isActive = appObj.res === "ap" && Boolean(appObj.cred) && !appObj.baja;
    try {
      await setDoc(doc(staffDb, "public_credentials", appObj.code), {
        code: clip(appObj.code, 40),
        fullName,
        cat: clip(appObj.cat || "", 10),
        cup: clip(appObj.cup || "", 60),
        cargos: clip(appObj.cargos || "", 2000),
        status: isActive ? "active" : "revoked",
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path, staffAuth);
    }
  },

  async getPublicCredential(codeRaw) {
    const code = String(codeRaw || "").trim().toUpperCase();
    if (!/^SAPEV-[0-9]{4,10}$/.test(code)) return null;
    try {
      const snap = await getDoc(doc(applicantDb, "public_credentials", code));
      return snap.exists() ? snap.data() : null;
    } catch (_e) {
      return null;
    }
  },

  // ---- Acceso y chat grupal de voluntarios (aprobados + RR. HH.) ----
  async ensureVolunteerAccess(appObj) {
    const user = applicantAuth.currentUser;
    if (!user || !appObj || appObj.res !== "ap" || appObj.ownerUid !== user.uid) return false;
    const displayName = clip(`${appObj.f?.nom || ""} ${appObj.f?.ape || ""}`.trim() || "Voluntario/a", 200);
    const cat = clip(appObj.cat || "", 10);
    try {
      await setDoc(doc(applicantDb, "volunteer_access", user.uid), {
        uid: user.uid,
        appCode: clip(appObj.code, 40),
        displayName,
        cat,
        active: true,
        updatedAt: serverTimestamp(),
      });
      return true;
    } catch (_e) {
      return false;
    }
  },

  async syncVolunteerAccess(appObj, active) {
    if (!state.staffRole.isStaff || !state.staffUser || !appObj || !appObj.ownerUid) return;
    const displayName = clip(`${appObj.f?.nom || ""} ${appObj.f?.ape || ""}`.trim() || "Voluntario/a", 200);
    try {
      await setDoc(doc(staffDb, "volunteer_access", appObj.ownerUid), {
        uid: clip(appObj.ownerUid, 128),
        appCode: clip(appObj.code, 40),
        displayName,
        cat: clip(appObj.cat || "", 10),
        active: Boolean(active),
        updatedAt: serverTimestamp(),
      });
    } catch (_e) {}
  },

  subscribeVolunteerChat(onUpdate, onError, scope = "applicant") {
    const listRef = scope === "staff" ? staffVolChatUnsubs : applicantVolChatUnsubs;
    clearList(listRef);
    const { db, auth } = ctxForScope(scope);
    if (!auth.currentUser) return;
    const path = "volunteer_chat";
    const unsub = onSnapshot(
      query(collection(db, path), orderBy("at", "asc"), limit(200)),
      (s) => {
        onUpdate(s.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => {
        if (onError) onError(err);
      }
    );
    listRef.push(unsub);
  },

  async addVolunteerChat(text, meta = {}, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user) throw new Error("Iniciá sesión para enviar mensajes.");
    const cleanText = clip(String(text || "").trim(), 2000);
    if (!cleanText) return;
    const msgId = makeId("vc");
    const path = `volunteer_chat/${msgId}`;
    const isStaffSender = scope === "staff" && Boolean(state.staffRole.isStaff);
    try {
      await setDoc(doc(db, "volunteer_chat", msgId), {
        u: clip(meta.displayName || (isStaffSender ? (state.staffRole.staffCup || "RR. HH.") : "Voluntario/a"), 200),
        cat: clip(meta.cat || (isStaffSender ? (state.staffRole.isAdmin ? "1" : "RH") : ""), 10),
        isStaffSender,
        t: cleanText,
        senderUid: user.uid,
        appCode: clip(meta.appCode || "", 40),
        retracted: false,
        at: Date.now(),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, auth);
    }
  },

  async retractVolunteerChat(msgId, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user || !msgId) throw new Error("No se pudo anular el envío.");
    const path = `volunteer_chat/${msgId}`;
    try {
      await updateDoc(doc(db, "volunteer_chat", msgId), {
        retracted: true,
        t: "",
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path, auth);
    }
  },

  async deleteVolunteerChat(msgId) {
    if (!state.staffRole.isAdmin || !state.staffUser) {
      throw new Error("Solo el Administrador C1 puede eliminar mensajes.");
    }
    if (!msgId) return;
    const path = `volunteer_chat/${msgId}`;
    try {
      await deleteDoc(doc(staffDb, "volunteer_chat", msgId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path, staffAuth);
    }
  },

  async addAuditLog(uLabel, code, text) {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isStaff) return;
    const logId = makeId("aud");
    const path = `audit_logs/${logId}`;
    try {
      await setDoc(doc(staffDb, "audit_logs", logId), {
        at: Date.now(),
        u: clip(uLabel, 200),
        code: clip(code || "-", 40),
        t: clip(text, 1000),
        actorUid: user.uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, staffAuth);
    }
  },

  async createStaffMemberByKey(claveRaw, cup, code, addedByCup) {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isAdmin) throw new Error("Solo el Administrador C1 puede otorgar accesos de RR. HH.");
    const clave = String(claveRaw || "").trim();
    const label = String(cup || "").trim();
    if (clave.length < 8) throw new Error("La clave de acceso debe tener al menos 8 caracteres.");
    if (label.length < 2) throw new Error("Indicá el nombre o etiqueta del miembro de RR. HH.");

    const keyHash = await sha256Hex(clave);
    const authEmail = staffAuthEmailFromHash(keyHash);

    const secApp = initializeApp(cfg, `staffCreator_${Date.now()}`);
    const secAuth = getAuth(secApp);
    let newUid = "";
    try {
      const cred = await createUserWithEmailAndPassword(secAuth, authEmail, clave);
      newUid = cred.user.uid;
    } catch (err) {
      if (err && err.code === "auth/email-already-in-use") {
        throw new Error("Esa clave ya está en uso. Elegí otra clave única.");
      }
      throw new Error(friendlyAuthError(err));
    } finally {
      await fbSignOut(secAuth).catch(() => {});
      await deleteApp(secApp).catch(() => {});
    }

    const path = `staff_uids/${newUid}`;
    try {
      await setDoc(doc(staffDb, "staff_uids", newUid), {
        uid: newUid,
        authEmail,
        keyHash,
        cup: clip(label, 200),
        code: clip(code || "", 40),
        active: true,
        addedByUid: user.uid,
        addedByCup: clip(addedByCup || "C1-ADMIN", 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, staffAuth);
    }
    return newUid;
  },

  async createStaffMemberByCup(cupUsernameRaw, claveRaw, labelRaw, code, addedByCup) {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isAdmin) throw new Error("Solo el Administrador C1 puede otorgar accesos de RR. HH.");
    const normCup = normalizeStaffCup(cupUsernameRaw);
    const displayCup = clip(String(cupUsernameRaw || "").trim(), 60);
    const clave = String(claveRaw || "").trim();
    const label = String(labelRaw || "").trim() || (displayCup ? `C.U.P. ${displayCup}` : "");
    if (!normCup) throw new Error("Indicá el C.U.P. que usará el miembro como nombre de usuario.");
    if (clave.length < 8) throw new Error("La clave de acceso debe tener al menos 8 caracteres.");
    if (label.length < 2) throw new Error("Indicá el nombre o etiqueta del miembro de RR. HH.");

    const authEmail = staffAuthEmailFromCup(normCup);
    const secApp = initializeApp(cfg, `staffCreator_${Date.now()}`);
    const secAuth = getAuth(secApp);
    let newUid = "";
    try {
      const cred = await createUserWithEmailAndPassword(secAuth, authEmail, clave);
      newUid = cred.user.uid;
    } catch (err) {
      if (err && err.code === "auth/email-already-in-use") {
        throw new Error("Ya existe un miembro de RR. HH. con ese C.U.P. Elegí otro usuario o dá de baja el anterior.");
      }
      throw new Error(friendlyAuthError(err));
    } finally {
      await fbSignOut(secAuth).catch(() => {});
      await deleteApp(secApp).catch(() => {});
    }

    // Nunca guardar la clave ni su hash en Firestore; keyHash solo guarda una huella no reversible del usuario.
    const accountFingerprint = await sha256Hex(`cup-auth:${normCup}:${newUid}`);
    const path = `staff_uids/${newUid}`;
    try {
      await setDoc(doc(staffDb, "staff_uids", newUid), {
        uid: newUid,
        username: displayCup || normCup.toUpperCase(),
        authEmail,
        keyHash: accountFingerprint,
        cup: clip(label, 200),
        code: clip(code || "", 40),
        active: true,
        addedByUid: user.uid,
        addedByCup: clip(addedByCup || "C1-ADMIN", 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, staffAuth);
    }
    return newUid;
  },

  async toggleStaffMember(uid, active) {
    if (!state.staffRole.isAdmin || !state.staffUser) throw new Error("Solo el Administrador C1 puede gestionar claves de RR. HH.");
    const cleanUid = String(uid || "").trim();
    if (!cleanUid) throw new Error("ID de miembro inválido.");
    const path = `staff_uids/${cleanUid}`;
    try {
      await updateDoc(doc(staffDb, "staff_uids", cleanUid), {
        active: Boolean(active),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path, staffAuth);
    }
  },

  async deleteStaffMember(uid) {
    if (!state.staffRole.isAdmin || !state.staffUser) throw new Error("Solo el Administrador C1 puede eliminar claves de RR. HH.");
    const cleanUid = String(uid || "").trim();
    if (!cleanUid) throw new Error("ID de miembro inválido.");
    const path = `staff_uids/${cleanUid}`;
    try {
      await deleteDoc(doc(staffDb, "staff_uids", cleanUid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path, staffAuth);
    }
  },

  async uploadFile(code, keyOrId, fileObj, isExactId = false, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user || !fileObj) return null;
    const fileId = isExactId ? keyOrId : `file_${keyOrId}`;
    const imagesOnly = fileId === "file_faut";
    const magic = await validateFileMagicBytes(fileObj, imagesOnly);
    if (!magic.ok) {
      throw new Error(magic.reason || "El contenido real del archivo no es válido.");
    }
    const processed = await compressImageIfNeeded(fileObj);
    const safeMime = safeFileMime(processed.type || magic.detectedMime || fileObj.type);
    const safeName = clip(processed.name || fileObj.name || "archivo", 240);
    const rawSize = Number(processed.size) || 0;
    if (rawSize > 2621440) {
      throw new Error("El archivo supera el tamaño máximo permitido (2.5 MB).");
    }
    const safeSize = Math.max(0, rawSize);
    const rawBuf = await processed.arrayBuffer();
    const digest = await sha256BufferHex(rawBuf);
    const filePath = `applications/${code}/files/${fileId}`;

    // Si Firebase Storage privado esta habilitado en configuracion, subir alli directamente sin fragmentar en Firestore.
    if (cfg && cfg.storageEnabled === true) {
      const storagePath = `applications/${code}/${fileId}`;
      try {
        const { mod, storage } = await loadStorageForScope(scope);
        const sRef = mod.ref(storage, storagePath);
        await mod.uploadBytes(sRef, new Uint8Array(rawBuf), {
          contentType: safeMime,
          customMetadata: {
            uploadedByUid: user.uid,
            sha256: digest || "",
          },
        });
        const metaPayload = {
          name: safeName,
          type: clip(safeMime, 120),
          size: safeSize,
          chunkCount: 0,
          storageBackend: "storage",
          storagePath,
          uploadedByUid: user.uid,
          createdAt: serverTimestamp(),
        };
        if (digest) metaPayload.sha256 = digest;
        await setDoc(doc(db, "applications", code, "files", fileId), metaPayload);
        return { fileId, name: safeName, type: clip(safeMime, 120), size: safeSize, storageBackend: "storage", sha256: digest };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, filePath, auth);
      }
    }

    const dataUrl = await readAsDataUrl(processed);
    const chunks = [];
    for (let i = 0; i < dataUrl.length; i += CHUNK_SIZE) {
      chunks.push(dataUrl.slice(i, i + CHUNK_SIZE));
    }
    if (chunks.length > MAX_CHUNKS) {
      throw new Error("El archivo supera el tamaño máximo permitido para la nube.");
    }
    try {
      const metaPayload = {
        name: safeName,
        type: clip(safeMime, 120),
        size: safeSize,
        chunkCount: chunks.length,
        storageBackend: "firestore",
        uploadedByUid: user.uid,
        createdAt: serverTimestamp(),
      };
      if (digest) metaPayload.sha256 = digest;
      await setDoc(doc(db, "applications", code, "files", fileId), metaPayload);
      for (let i = 0; i < chunks.length; i++) {
        await setDoc(doc(db, "applications", code, "files", fileId, "chunks", `c_${i}`), {
          index: i,
          data: chunks[i],
          uploadedByUid: user.uid,
          createdAt: serverTimestamp(),
        });
      }
      return {
        fileId,
        name: safeName,
        type: clip(safeMime, 120),
        size: safeSize,
        storageBackend: "firestore",
        sha256: digest,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, filePath, auth);
    }
  },

  async downloadFileBlob(code, fileId, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    if (!code || !fileId) return null;
    const base = `applications/${code}/files/${fileId}`;
    try {
      const metaSnap = await getDoc(doc(db, "applications", code, "files", fileId));
      if (!metaSnap.exists()) return null;
      const meta = metaSnap.data() || {};
      let blob = null;
      if (meta.storageBackend === "storage" && meta.storagePath) {
        const { mod, storage } = await loadStorageForScope(scope);
        const bytes = await mod.getBytes(mod.ref(storage, meta.storagePath), 2621440);
        blob = new Blob([bytes], { type: safeFileMime(meta.type) });
      } else {
        const chunkCount = Math.min(Math.max(Number(meta.chunkCount) || MAX_CHUNKS, 1), MAX_CHUNKS);
        const chunksSnap = await getDocs(query(collection(db, `${base}/chunks`), orderBy("index", "asc"), limit(MAX_CHUNKS)));
        const dataUrl = chunksSnap.docs.slice(0, chunkCount).map((d) => d.data().data || "").join("");
        if (!dataUrl) return null;
        blob = dataUrlToBlob(dataUrl);
      }
      if (blob && typeof meta.sha256 === "string" && /^[a-f0-9]{64}$/.test(meta.sha256)) {
        const actual = await sha256BufferHex(await blob.arrayBuffer());
        if (actual && actual !== meta.sha256) {
          throw new Error("La verificación de integridad (SHA-256) del archivo no coincide.");
        }
      }
      return blob;
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, base, auth);
    }
  },

  async importLocalLegacyApps(localApps, localFilesReader) {
    if (!state.staffRole.isAdmin || !state.staffUser) {
      throw new Error("Solo el Administrador C1 puede importar postulaciones.");
    }
    let count = 0;
    for (const a of localApps || []) {
      if (!a || !/^SAPEV-[0-9]{4,10}$/.test(a.code || "")) continue;
      const existingSnap = await getDoc(doc(staffDb, "applications", a.code));
      if (existingSnap.exists()) continue;

      const ownerEmail = String(a.f?.mail || "").trim().toLowerCase();
      const payload = toAppPayload(a, "", ownerEmail, true);
      await setDoc(doc(staffDb, "applications", a.code), payload);
      const normDoc = normalizeDocNumber(payload.f?.doc || "");
      if (normDoc.length >= 5) {
        await setDoc(doc(staffDb, "application_locks", `doc_${await sha256Hex(normDoc)}`), {
          appCode: a.code,
          ownerUid: staffAuth.currentUser.uid,
          createdAt: serverTimestamp(),
        }).catch(() => {});
      }

      for (const h of a.hist || []) {
        if (Array.isArray(h) && h[1]) await this.addHistory(a.code, h[1], "staff");
      }
      if (!a.hist || !a.hist.length) {
        await this.addHistory(a.code, "Postulación importada a la nube", "staff");
      }
      for (const m of a.msgs || []) {
        if (m && m.t) await this.addMessage(a.code, m.w === "t" ? "t" : "u", m.t, m.w === "t" ? "RR. HH." : "Postulante", "staff");
      }
      for (const s of a.san || []) {
        if (s && s.t) await this.addSanction(a.code, s.t, s.u || "C1-ADMIN");
      }
      for (let ci = 0; ci < (a.cert || []).length; ci++) {
        const c = a.cert[ci];
        if (!c || !c.t) continue;
        let certFileId = "";
        let certName = c.name || "";
        let certType = c.type || "";
        if (typeof localFilesReader === "function" && c.name) {
          try {
            const cblob = await localFilesReader(`${a.code}|cert${ci}`);
            if (cblob) {
              certFileId = makeId("certf");
              const cFile = cblob instanceof File ? cblob : new File([cblob], certName, { type: certType || cblob.type || "application/octet-stream" });
              const uploaded = await this.uploadFile(a.code, certFileId, cFile, true, "staff");
              certName = uploaded.name;
              certType = uploaded.type;
            }
          } catch (_e) {}
        }
        await setDoc(doc(staffDb, "applications", a.code, "certifications", makeId("cert")), {
          t: clip(c.t, 2000),
          at: Number(c.at) || Date.now(),
          u: clip(c.u || "C1-ADMIN", 200),
          name: clip(certName, 240),
          type: clip(certType, 120),
          fileId: clip(certFileId, 128),
          actorUid: staffAuth.currentUser.uid,
          createdAt: serverTimestamp(),
        });
      }
      for (const note of a.hh || []) {
        if (note && note.t) await this.addInternalNote(a.code, note.t, note.u || "C1-ADMIN");
      }
      if (typeof localFilesReader === "function") {
        for (const k of ["fdoc", "fdoc2", "faut", "ftdoc", "ftdoc2", "fresp", "fcv"]) {
          try {
            const blob = await localFilesReader(`${a.code}|${k}`);
            if (blob) {
              const name = a.f?.files?.[k]?.name || `${k}.bin`;
              const type = blob.type || a.f?.files?.[k]?.type || "application/octet-stream";
              const fileObj = blob instanceof File ? blob : new File([blob], name, { type });
              await this.uploadFile(a.code, k, fileObj, false, "staff");
            }
          } catch (_e) {}
        }
      }
      count++;
    }
    return count;
  },

  // ---- Puntos de mérito (Reglamento Interno Art. 14) ----
  async addMeritPoint(code, entry = {}, uLabel = "RR. HH.") {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isStaff) throw new Error("Solo RR. HH. puede cargar puntos de mérito.");
    const pts = Number(entry.points);
    if (!Number.isFinite(pts) || pts < -100000 || pts > 100000 || pts === 0) {
      throw new Error("Ingresá una cantidad válida de puntos (distinta de 0).");
    }
    const reasonKey = clip(String(entry.reasonKey || "otro").trim() || "otro", 60);
    const reason = clip(String(entry.reason || "").trim(), 200);
    if (!reason) throw new Error("Seleccioná o escribí el motivo.");
    const note = clip(String(entry.note || "").trim(), 500);
    const pointId = makeId("pt");
    const path = `applications/${code}/merit_points/${pointId}`;
    try {
      await setDoc(doc(staffDb, "applications", code, "merit_points", pointId), {
        points: Math.round(pts),
        reasonKey,
        reason,
        note,
        at: Number(entry.at) || Date.now(),
        u: clip(uLabel, 200),
        actorUid: user.uid,
        createdAt: serverTimestamp(),
      });
      return pointId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, staffAuth);
    }
  },

  async updateMeritPoint(code, pointId, entry = {}, uLabel = "RR. HH.") {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isStaff) throw new Error("Solo RR. HH. puede editar puntos de mérito.");
    if (!code || !pointId) throw new Error("No se encontró el registro de puntos a editar.");
    const pts = Number(entry.points);
    if (!Number.isFinite(pts) || pts < -100000 || pts > 100000 || pts === 0) {
      throw new Error("Ingresá una cantidad válida de puntos (distinta de 0).");
    }
    const reasonKey = clip(String(entry.reasonKey || "otro").trim() || "otro", 60);
    const reason = clip(String(entry.reason || "").trim(), 200);
    if (!reason) throw new Error("El tema o motivo no puede quedar vacío.");
    const note = clip(String(entry.note || "").trim(), 500);
    const path = `applications/${code}/merit_points/${pointId}`;
    try {
      await updateDoc(doc(staffDb, "applications", code, "merit_points", pointId), {
        points: Math.round(pts),
        reasonKey,
        reason,
        note,
        updatedAt: serverTimestamp(),
        updatedBy: clip(uLabel, 200),
        updatedByUid: user.uid,
      });
      return pointId;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path, staffAuth);
    }
  },

  async deleteMeritPoint(code, pointId) {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isAdmin) throw new Error("Solo el Administrador C1 puede eliminar puntos de mérito.");
    if (!code || !pointId) return;
    const path = `applications/${code}/merit_points/${pointId}`;
    try {
      await deleteDoc(doc(staffDb, "applications", code, "merit_points", pointId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path, staffAuth);
    }
  },

  // ---- Seguimiento personal de Tareas / Actividades (RR. HH. <-> cada voluntario) ----
  async addTask(code, entry = {}, uLabel = "RR. HH.") {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isStaff) throw new Error("Solo RR. HH. puede asignar tareas o actividades.");
    if (!code) throw new Error("No se encontró el legajo.");
    const title = clip(String(entry.title || "").trim(), 160);
    if (!title) throw new Error("Ingresá un título para la tarea o actividad.");
    const description = clip(String(entry.description || "").trim(), 1200);
    const allowedStatuses = ["iniciada", "realizada_favor", "realizada_contra"];
    const status = allowedStatuses.includes(entry.status) ? entry.status : "iniciada";
    const allowedPriorities = ["baja", "media", "alta"];
    const priority = allowedPriorities.includes(entry.priority) ? entry.priority : "media";
    const startDateRaw = String(entry.startDate || "").trim();
    const nowD = new Date();
    const fallbackYmd = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, "0")}-${String(nowD.getDate()).padStart(2, "0")}`;
    const startDate = /^\d{4}-\d{2}-\d{2}$/.test(startDateRaw) ? startDateRaw : fallbackYmd;
    const startTime = clip(String(entry.startTime || "").trim(), 10);
    const startedAtNum = Number(entry.startedAt);
    const startedAt = Number.isFinite(startedAtNum) && startedAtNum >= 0 ? Math.round(startedAtNum) : Date.now();
    const endDateRaw = String(entry.endDate || "").trim();
    const endDate = endDateRaw === "" || /^\d{4}-\d{2}-\d{2}$/.test(endDateRaw) ? endDateRaw : "";
    const endTime = clip(String(entry.endTime || "").trim(), 10);
    let finishedAt = Number.isFinite(Number(entry.finishedAt)) && Number(entry.finishedAt) >= 0 ? Math.round(Number(entry.finishedAt)) : 0;
    if (status !== "iniciada" && finishedAt <= 0) finishedAt = Date.now();
    if (status === "iniciada") finishedAt = 0;
    const notes = clip(String(entry.notes || "").trim(), 600);
    const taskId = makeId("tsk");
    const path = `applications/${code}/tasks/${taskId}`;
    try {
      await setDoc(doc(staffDb, "applications", code, "tasks", taskId), {
        title,
        description,
        status,
        priority,
        startDate,
        startTime,
        startedAt,
        endDate,
        endTime,
        finishedAt,
        notes,
        assignedBy: clip(uLabel, 200),
        actorUid: user.uid,
        createdAt: serverTimestamp(),
      });
      return taskId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, staffAuth);
    }
  },

  async updateTask(code, taskId, patch = {}, uLabel = "Voluntario/a", scope = "staff") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user || !code || !taskId) throw new Error("No se encontró la tarea a actualizar.");
    const allowedStatuses = ["iniciada", "realizada_favor", "realizada_contra"];
    const allowedPriorities = ["baja", "media", "alta"];
    const payload = {
      updatedAt: serverTimestamp(),
      updatedBy: clip(uLabel, 200),
      updatedByUid: user.uid,
    };
    if (scope === "staff") {
      if (!state.staffRole.isStaff) throw new Error("Solo RR. HH. puede editar esta tarea.");
      if (patch.title !== undefined) {
        const title = clip(String(patch.title || "").trim(), 160);
        if (!title) throw new Error("El título no puede quedar vacío.");
        payload.title = title;
      }
      if (patch.description !== undefined) payload.description = clip(String(patch.description || "").trim(), 1200);
      if (patch.priority !== undefined && allowedPriorities.includes(patch.priority)) payload.priority = patch.priority;
      if (patch.startDate !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(String(patch.startDate || "").trim())) {
        payload.startDate = String(patch.startDate).trim();
      }
      if (patch.startTime !== undefined) payload.startTime = clip(String(patch.startTime || "").trim(), 10);
      if (patch.startedAt !== undefined) {
        const n = Number(patch.startedAt);
        if (Number.isFinite(n) && n >= 0) payload.startedAt = Math.round(n);
      }
    }
    if (patch.status !== undefined && allowedStatuses.includes(patch.status)) {
      payload.status = patch.status;
    }
    if (patch.endDate !== undefined) {
      const ed = String(patch.endDate || "").trim();
      payload.endDate = ed === "" || /^\d{4}-\d{2}-\d{2}$/.test(ed) ? ed : "";
    }
    if (patch.endTime !== undefined) payload.endTime = clip(String(patch.endTime || "").trim(), 10);
    if (patch.finishedAt !== undefined) {
      const fn = Number(patch.finishedAt);
      if (Number.isFinite(fn) && fn >= 0) payload.finishedAt = Math.round(fn);
    }
    if (patch.notes !== undefined) payload.notes = clip(String(patch.notes || "").trim(), 600);
    const path = `applications/${code}/tasks/${taskId}`;
    try {
      await updateDoc(doc(db, "applications", code, "tasks", taskId), payload);
      return taskId;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path, auth);
    }
  },

  async deleteTask(code, taskId) {
    const user = staffAuth.currentUser;
    if (!user || !state.staffRole.isStaff) throw new Error("Solo RR. HH. puede eliminar tareas.");
    if (!code || !taskId) return;
    const path = `applications/${code}/tasks/${taskId}`;
    try {
      await deleteDoc(doc(staffDb, "applications", code, "tasks", taskId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path, staffAuth);
    }
  },

  // ---- Perfiles públicos no sensibles de voluntarios (Directorio + Red Social + Cumpleaños) ----
  async syncVolunteerProfile(appObj, extra = {}, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user || !appObj || appObj.res !== "ap") return false;
    const uid = scope === "staff" ? clip(appObj.ownerUid || "", 128) : user.uid;
    if (!uid) return false;
    const f = appObj.f || {};
    const ref = doc(db, "volunteer_profiles", uid);
    let existingProfile = {};
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) existingProfile = snap.data() || {};
    } catch (_e) {}
    const fnRaw = String(f.fn || "").trim();
    const mIso = fnRaw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const mLat = fnRaw.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    const birthMonth = mIso ? Math.min(Math.max(Number(mIso[2]), 0), 12) : (mLat ? Math.min(Math.max(Number(mLat[2]), 0), 12) : (Number(existingProfile.birthMonth) || 0));
    const birthDay = mIso ? Math.min(Math.max(Number(mIso[3]), 0), 31) : (mLat ? Math.min(Math.max(Number(mLat[1]), 0), 31) : (Number(existingProfile.birthDay) || 0));
    const displayName = clip(`${f.nom || ""} ${f.ape || ""}`.trim() || existingProfile.displayName || "Voluntario/a", 200);
    const rawPhoto = safeRasterDataUrl(extra.photo, 195000)
      || safeRasterDataUrl(f.foto, 195000)
      || safeRasterDataUrl(existingProfile.photo, 195000);
    const showBirthday = extra.showBirthday !== undefined ? Boolean(extra.showBirthday) : (existingProfile.showBirthday !== false);
    const payload = {
      uid,
      appCode: clip(appObj.code || existingProfile.appCode || "", 40),
      displayName,
      cat: clip(String(appObj.cat ?? existingProfile.cat ?? ""), 10),
      cup: clip(String(appObj.cup ?? existingProfile.cup ?? ""), 60),
      cargos: clip(String(appObj.cargos ?? existingProfile.cargos ?? ""), 500),
      country: clip(String(f.credFlag && f.credFlag !== "NONE" ? f.credFlag : (f.rc || f.nc || existingProfile.country || "")).toUpperCase(), 10),
      city: clip(String(f.r3 || f.r1 || existingProfile.city || ""), 120),
      study: clip(String(f.carrera || f.titulo || f.colegio || existingProfile.study || ""), 180),
      bio: clip(String(extra.bio !== undefined ? extra.bio : (existingProfile.bio || "")), 1200),
      interests: clip(String(extra.interests !== undefined ? extra.interests : (existingProfile.interests || "")), 300),
      links: clip(String(extra.links !== undefined ? extra.links : (existingProfile.links || "")), 400),
      photo: rawPhoto,
      birthMonth,
      birthDay,
      showBirthday,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(ref, payload);
      return true;
    } catch (err) {
      console.warn("syncVolunteerProfile failed:", uid, err && err.message);
      return false;
    }
  },

  subscribePortalData(handlers = {}, scope = "applicant") {
    const listRef = scope === "staff" ? staffPortalUnsubs : applicantPortalUnsubs;
    clearList(listRef);
    const { db, auth } = ctxForScope(scope);
    if (!auth.currentUser) return;
    if (handlers.onProfiles) {
      listRef.push(
        onSnapshot(
          query(collection(db, "volunteer_profiles"), limit(300)),
          (s) => handlers.onProfiles(s.docs.map((d) => ({ ...d.data(), id: d.id }))),
          () => {}
        )
      );
    }
    if (handlers.onOrganigrama) {
      listRef.push(
        onSnapshot(
          query(collection(db, "organigrama"), orderBy("order", "asc"), limit(300)),
          (s) => handlers.onOrganigrama(s.docs.map((d) => ({ ...d.data(), id: d.id }))),
          () => {}
        )
      );
    }
    if (handlers.onPosts) {
      listRef.push(
        onSnapshot(
          query(collection(db, "social_posts"), orderBy("at", "desc"), limit(50)),
          (s) => handlers.onPosts(s.docs.map((d) => ({ ...d.data(), id: d.id }))),
          () => {}
        )
      );
    }
    if (handlers.onEvents) {
      listRef.push(
        onSnapshot(
          query(collection(db, "calendar_events"), orderBy("date", "asc"), limit(300)),
          (s) => handlers.onEvents(s.docs.map((d) => ({ ...d.data(), id: d.id }))),
          () => {}
        )
      );
    }
    if (handlers.onThreads) {
      const uid = auth.currentUser.uid;
      listRef.push(
        onSnapshot(
          query(collection(db, "direct_threads"), where("participants", "array-contains", uid), limit(60)),
          (s) => {
            const list = s.docs.map((d) => ({ ...d.data(), id: d.id }));
            list.sort((a, b) => (b.lastMsgAt || 0) - (a.lastMsgAt || 0));
            handlers.onThreads(list);
          },
          () => {}
        )
      );
    }
    if (handlers.onGroups) {
      const uid = auth.currentUser.uid;
      const isAdminScope = scope === "staff" && Boolean(state.staffRole.isAdmin);
      const gq = isAdminScope
        ? query(collection(db, "custom_groups"), limit(100))
        : query(collection(db, "custom_groups"), where("memberUids", "array-contains", uid), limit(60));
      listRef.push(
        onSnapshot(
          gq,
          (s) => {
            const list = s.docs.map((d) => ({ ...d.data(), id: d.id }));
            list.sort((a, b) => (b.lastMsgAt || 0) - (a.lastMsgAt || 0));
            handlers.onGroups(list);
          },
          () => {}
        )
      );
    }
    if (handlers.onPresence) {
      listRef.push(
        onSnapshot(
          query(collection(db, "presence"), limit(300)),
          (s) => {
            const map = {};
            for (const d of s.docs) {
              const data = d.data() || {};
              const lastSeenMs = data.lastSeen && typeof data.lastSeen.toMillis === "function"
                ? data.lastSeen.toMillis()
                : 0;
              map[d.id] = {
                role: data.role === "staff" ? "staff" : "vol",
                online: data.online !== false,
                lastSeenMs,
              };
            }
            handlers.onPresence(map);
          },
          () => {}
        )
      );
    }
  },

  // ---- Organigrama (gestionado manualmente por RR. HH.) ----
  async saveOrganigramaEntry(entry = {}, existingId = "") {
    if (!state.staffRole.isStaff || !state.staffUser) throw new Error("Solo RR. HH. puede editar el organigrama.");
    const id = existingId && /^[a-zA-Z0-9_\-]+$/.test(existingId) ? existingId : makeId("org");
    const path = `organigrama/${id}`;
    const payload = {
      unit: clip(String(entry.unit || "").trim(), 80),
      role: clip(String(entry.role || "").trim(), 120),
      displayName: clip(String(entry.displayName || "").trim(), 200),
      cat: clip(String(entry.cat || "").trim(), 10),
      cup: clip(String(entry.cup || "").trim(), 60),
      appCode: clip(String(entry.appCode || "").trim(), 40),
      targetUid: clip(String(entry.targetUid || "").trim(), 128),
      photo: safeRasterDataUrl(entry.photo, 195000),
      vacant: Boolean(entry.vacant),
      order: Math.min(Math.max(Number(entry.order) || 10, 0), 9999),
      updatedAt: serverTimestamp(),
    };
    if (!payload.unit || !payload.role) throw new Error("Indicá el área y el cargo.");
    try {
      await setDoc(doc(staffDb, "organigrama", id), payload);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path, staffAuth);
    }
  },

  async deleteOrganigramaEntry(entryId) {
    if (!state.staffRole.isStaff || !state.staffUser) throw new Error("Solo RR. HH. puede eliminar cargos del organigrama.");
    if (!entryId) return;
    const path = `organigrama/${entryId}`;
    try {
      await deleteDoc(doc(staffDb, "organigrama", entryId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path, staffAuth);
    }
  },

  // ---- Red Social de voluntarios ----
  async createSocialPost(data = {}, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user) throw new Error("Iniciá sesión para publicar.");
    const text = clip(String(data.text || "").trim(), 3000);
    const rawImg = safeRasterDataUrl(data.image, 195000);
    if (!text && !rawImg) throw new Error("Escribí un mensaje o agregá una imagen.");
    const allowedTags = ["publicacion", "idea", "proyecto", "evento", "logro", "consulta"];
    const tag = allowedTags.includes(data.tag) ? data.tag : "publicacion";
    const rawLink = String(data.link || "").trim();
    const link = /^https?:\/\//i.test(rawLink) ? clip(rawLink.replace(/^https?:\/\//i, (m) => m.toLowerCase()), 500) : "";
    const isStaffAuthor = scope === "staff" && Boolean(state.staffRole.isStaff);
    const postId = makeId("post");
    const path = `social_posts/${postId}`;
    try {
      await setDoc(doc(db, "social_posts", postId), {
        authorUid: user.uid,
        authorName: clip(data.authorName || (isStaffAuthor ? (state.staffRole.staffCup || "RR. HH.") : "Voluntario/a"), 200),
        authorCat: clip(String(data.authorCat || (isStaffAuthor ? (state.staffRole.isAdmin ? "1" : "RH") : "")), 10),
        authorCountry: clip(String(data.authorCountry || "").toUpperCase(), 10),
        authorPhoto: safeRasterDataUrl(data.authorPhoto, 195000),
        isStaffAuthor,
        tag,
        text,
        image: rawImg,
        link,
        likesCount: 0,
        commentsCount: 0,
        at: Date.now(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return postId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, auth);
    }
  },

  async deleteSocialPost(postId, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    if (!auth.currentUser || !postId) return;
    const path = `social_posts/${postId}`;
    try {
      await deleteDoc(doc(db, "social_posts", postId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path, auth);
    }
  },

  subscribeSocialPostDetails(postId, onUpdate, scope = "applicant") {
    clearList(socialDetailUnsubs);
    const { db, auth } = ctxForScope(scope);
    if (!auth.currentUser || !postId) return;
    const stateObj = { comments: [], reactions: [] };
    const push = () => onUpdate({ ...stateObj });
    socialDetailUnsubs.push(
      onSnapshot(
        query(collection(db, `social_posts/${postId}/comments`), orderBy("at", "asc"), limit(150)),
        (s) => { stateObj.comments = s.docs.map((d) => ({ ...d.data(), id: d.id })); push(); },
        () => {}
      )
    );
    socialDetailUnsubs.push(
      onSnapshot(
        query(collection(db, `social_posts/${postId}/reactions`), limit(200)),
        (s) => { stateObj.reactions = s.docs.map((d) => ({ ...d.data(), id: d.id })); push(); },
        () => {}
      )
    );
  },

  async addSocialComment(postId, data = {}, currentCount = 0, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user || !postId) return;
    const text = clip(String(data.text || "").trim(), 1000);
    if (!text) return;
    const isStaffAuthor = scope === "staff" && Boolean(state.staffRole.isStaff);
    const commentId = makeId("cm");
    const path = `social_posts/${postId}/comments/${commentId}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, "social_posts", postId, "comments", commentId), {
        authorUid: user.uid,
        authorName: clip(data.authorName || (isStaffAuthor ? (state.staffRole.staffCup || "RR. HH.") : "Voluntario/a"), 200),
        authorCat: clip(String(data.authorCat || ""), 10),
        isStaffAuthor,
        text,
        at: Date.now(),
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, "social_posts", postId), {
        commentsCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, auth);
    }
  },

  async deleteSocialComment(postId, commentId, _currentCount = 0, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    if (!auth.currentUser || !postId || !commentId) return;
    const path = `social_posts/${postId}/comments/${commentId}`;
    const pRef = doc(db, "social_posts", postId);
    try {
      const pSnap = await getDoc(pRef).catch(() => null);
      const liveCount = Number(pSnap && pSnap.exists() ? (pSnap.data()?.commentsCount || 0) : 0);
      const batch = writeBatch(db);
      batch.delete(doc(db, "social_posts", postId, "comments", commentId));
      if (liveCount > 0) {
        batch.update(pRef, {
          commentsCount: increment(-1),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path, auth);
    }
  },

  async toggleSocialReaction(postId, kind, authorName, _currentCount = 0, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user || !postId) return;
    const safeKind = ["like", "love", "clap", "fire"].includes(kind) ? kind : "like";
    const rRef = doc(db, "social_posts", postId, "reactions", user.uid);
    const pRef = doc(db, "social_posts", postId);
    try {
      const [snap, pSnap] = await Promise.all([
        getDoc(rRef).catch(() => null),
        getDoc(pRef).catch(() => null),
      ]);
      const liveLikes = Number(pSnap && pSnap.exists() ? (pSnap.data()?.likesCount || 0) : 0);
      const batch = writeBatch(db);
      if (snap && snap.exists() && snap.data()?.kind === safeKind) {
        batch.delete(rRef);
        if (liveLikes > 0) {
          batch.update(pRef, {
            likesCount: increment(-1),
            updatedAt: serverTimestamp(),
          });
        }
      } else {
        const wasReacted = Boolean(snap && snap.exists());
        batch.set(rRef, {
          uid: user.uid,
          kind: safeKind,
          authorName: clip(authorName || "Voluntario/a", 200),
          createdAt: serverTimestamp(),
        });
        if (!wasReacted) {
          batch.update(pRef, {
            likesCount: increment(1),
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `social_posts/${postId}/reactions/${user.uid}`, auth);
    }
  },

  // ---- Calendario compartido ----
  async addCalendarEvent(ev = {}, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user) throw new Error("Iniciá sesión para agregar fechas.");
    const title = clip(String(ev.title || "").trim(), 140);
    const date = String(ev.date || "").trim();
    if (!title) throw new Error("Ingresá un título.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Elegí una fecha válida.");
    const allowedTypes = ["actividad", "reunion", "institucional", "importante", "otro"];
    const type = allowedTypes.includes(ev.type) ? ev.type : "actividad";
    const id = makeId("ev");
    const path = `calendar_events/${id}`;
    try {
      const payload = {
        title,
        date,
        time: clip(String(ev.time || "").trim(), 10),
        type,
        description: clip(String(ev.description || "").trim(), 600),
        annual: Boolean(ev.annual),
        creatorUid: user.uid,
        creatorName: clip(String(ev.creatorName || "Voluntario/a"), 200),
        createdAt: serverTimestamp(),
      };
      if (typeof ev.tz === "string" && ev.tz.trim()) {
        payload.tz = clip(ev.tz.trim(), 60);
      }
      await setDoc(doc(db, "calendar_events", id), payload);
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, auth);
    }
  },

  async deleteCalendarEvent(eventId, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    if (!auth.currentUser || !eventId) return;
    const path = `calendar_events/${eventId}`;
    try {
      await deleteDoc(doc(db, "calendar_events", eventId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path, auth);
    }
  },

  // ---- Mensajería directa 1 a 1 ----
  directThreadId(uidA, uidB) {
    return [String(uidA || ""), String(uidB || "")].sort().join("__");
  },

  subscribeDirectMessages(threadId, onUpdate, onError, scope = "applicant") {
    clearList(dmMsgUnsubs);
    const { db, auth } = ctxForScope(scope);
    if (!auth.currentUser || !threadId) return;
    dmMsgUnsubs.push(
      onSnapshot(
        query(collection(db, `direct_threads/${threadId}/messages`), orderBy("at", "asc"), limit(150)),
        (s) => onUpdate(s.docs.map((d) => ({ ...d.data(), id: d.id }))),
        (err) => { if (onError) onError(err); }
      )
    );
  },

  async ensureDirectThread(peer = {}, me = {}, existingThreads = [], scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user || !peer.uid || peer.uid === user.uid) return "";
    const threadId = this.directThreadId(user.uid, peer.uid);
    if ((existingThreads || []).some((t) => t.id === threadId)) return threadId;
    const threadRef = doc(db, "direct_threads", threadId);
    try {
      const existingSnap = await getDoc(threadRef);
      if (existingSnap.exists()) return threadId;
    } catch (_e) {}
    const participants = [user.uid, peer.uid].sort();
    const names = {
      [user.uid]: clip(me.displayName || "Voluntario/a", 200),
      [peer.uid]: clip(peer.displayName || "Voluntario/a", 200),
    };
    const cats = {
      [user.uid]: clip(String(me.cat || ""), 10),
      [peer.uid]: clip(String(peer.cat || ""), 10),
    };
    const path = `direct_threads/${threadId}`;
    try {
      await setDoc(threadRef, {
        participants,
        names,
        cats,
        lastMsgText: "",
        lastMsgAt: Date.now(),
        lastMsgBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      return threadId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, auth);
    }
  },

  async sendDirectMessage(threadId, text, senderName, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user || !threadId) return;
    const clean = clip(String(text || "").trim(), 2000);
    if (!clean) return;
    const msgId = makeId("dm");
    const now = Date.now();
    const path = `direct_threads/${threadId}/messages/${msgId}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, "direct_threads", threadId, "messages", msgId), {
        senderUid: user.uid,
        senderName: clip(senderName || "Voluntario/a", 200),
        t: clean,
        retracted: false,
        at: now,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, "direct_threads", threadId), {
        lastMsgText: clip(clean, 200),
        lastMsgAt: now,
        lastMsgBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, auth);
    }
  },

  async retractDirectMessage(threadId, msgId, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    if (!auth.currentUser || !threadId || !msgId) return;
    const path = `direct_threads/${threadId}/messages/${msgId}`;
    try {
      await updateDoc(doc(db, "direct_threads", threadId, "messages", msgId), {
        retracted: true,
        t: "",
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path, auth);
    }
  },

  // ---- Grupos personalizados estilo WhatsApp (creación/edición/eliminación solo C1) ----
  subscribeCustomGroupMessages(groupId, onUpdate, onError, scope = "applicant") {
    clearList(groupMsgUnsubs);
    const { db, auth } = ctxForScope(scope);
    if (!auth.currentUser || !groupId) return;
    groupMsgUnsubs.push(
      onSnapshot(
        query(collection(db, `custom_groups/${groupId}/messages`), orderBy("at", "asc"), limit(200)),
        (s) => onUpdate(s.docs.map((d) => ({ ...d.data(), id: d.id }))),
        (err) => { if (onError) onError(err); }
      )
    );
  },

  async createCustomGroup(data = {}, scope = "staff") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user || !state.staffRole.isAdmin || scope !== "staff") {
      throw new Error("Solo el Administrador C1 puede crear grupos personalizados.");
    }
    const name = clip(String(data.name || "").trim(), 80);
    if (!name) throw new Error("Ingresá un nombre para el grupo.");
    const description = clip(String(data.description || "").trim(), 400);
    const rawUids = Array.isArray(data.memberUids) ? data.memberUids : [];
    const uidSet = new Set([user.uid]);
    for (const u of rawUids) {
      const cleanU = clip(String(u || "").trim(), 128);
      if (cleanU) uidSet.add(cleanU);
      if (uidSet.size >= 100) break;
    }
    const memberUids = Array.from(uidSet);
    const memberNames = {};
    const memberCats = {};
    const inNames = data.memberNames || {};
    const inCats = data.memberCats || {};
    for (const u of memberUids) {
      if (u === user.uid) {
        memberNames[u] = clip(String(inNames[u] || data.creatorName || state.staffRole.staffCup || "C1-ADMIN"), 200);
        memberCats[u] = clip(String(inCats[u] || "1"), 10);
      } else {
        memberNames[u] = clip(String(inNames[u] || "Voluntario/a"), 200);
        memberCats[u] = clip(String(inCats[u] || ""), 10);
      }
    }
    const groupId = makeId("grp");
    const path = `custom_groups/${groupId}`;
    try {
      await setDoc(doc(db, "custom_groups", groupId), {
        name,
        description,
        memberUids,
        memberNames,
        memberCats,
        createdByUid: user.uid,
        lastMsgText: "",
        lastMsgAt: Date.now(),
        lastMsgBy: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return groupId;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, auth);
    }
  },

  async updateCustomGroup(groupId, patch = {}, scope = "staff") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user || !state.staffRole.isAdmin || scope !== "staff") {
      throw new Error("Solo el Administrador C1 puede editar grupos.");
    }
    if (!groupId) throw new Error("No se encontró el grupo.");
    const name = clip(String(patch.name || "").trim(), 80);
    if (!name) throw new Error("El nombre del grupo no puede quedar vacío.");
    const description = clip(String(patch.description || "").trim(), 400);
    const rawUids = Array.isArray(patch.memberUids) ? patch.memberUids : [];
    const uidSet = new Set();
    if (patch.createdByUid) uidSet.add(clip(String(patch.createdByUid), 128));
    else uidSet.add(user.uid);
    for (const u of rawUids) {
      const cleanU = clip(String(u || "").trim(), 128);
      if (cleanU) uidSet.add(cleanU);
      if (uidSet.size >= 100) break;
    }
    const memberUids = Array.from(uidSet);
    const memberNames = {};
    const memberCats = {};
    const inNames = patch.memberNames || {};
    const inCats = patch.memberCats || {};
    for (const u of memberUids) {
      memberNames[u] = clip(String(inNames[u] || (u === user.uid ? (state.staffRole.staffCup || "C1-ADMIN") : "Voluntario/a")), 200);
      memberCats[u] = clip(String(inCats[u] || (u === user.uid ? "1" : "")), 10);
    }
    const path = `custom_groups/${groupId}`;
    try {
      await updateDoc(doc(db, "custom_groups", groupId), {
        name,
        description,
        memberUids,
        memberNames,
        memberCats,
        updatedAt: serverTimestamp(),
      });
      return groupId;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path, auth);
    }
  },

  async deleteCustomGroup(groupId) {
    if (!state.staffRole.isAdmin || !state.staffUser) {
      throw new Error("Solo el Administrador C1 puede eliminar grupos.");
    }
    if (!groupId) return;
    const path = `custom_groups/${groupId}`;
    try {
      const snap = await getDocs(query(collection(staffDb, `${path}/messages`), limit(200)));
      for (const d of snap.docs) {
        await deleteDoc(d.ref).catch(() => {});
      }
      await deleteDoc(doc(staffDb, "custom_groups", groupId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path, staffAuth);
    }
  },

  async sendCustomGroupMessage(groupId, text, senderName, senderCat = "", scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    const user = auth.currentUser;
    if (!user || !groupId) return;
    const clean = clip(String(text || "").trim(), 2000);
    if (!clean) return;
    const msgId = makeId("gm");
    const now = Date.now();
    const path = `custom_groups/${groupId}/messages/${msgId}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, "custom_groups", groupId, "messages", msgId), {
        senderUid: user.uid,
        senderName: clip(senderName || "Voluntario/a", 200),
        senderCat: clip(String(senderCat || ""), 10),
        t: clean,
        retracted: false,
        at: now,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, "custom_groups", groupId), {
        lastMsgText: clip(clean, 200),
        lastMsgAt: now,
        lastMsgBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path, auth);
    }
  },

  async retractCustomGroupMessage(groupId, msgId, scope = "applicant") {
    const { db, auth } = ctxForScope(scope);
    if (!auth.currentUser || !groupId || !msgId) return;
    const path = `custom_groups/${groupId}/messages/${msgId}`;
    try {
      await updateDoc(doc(db, "custom_groups", groupId, "messages", msgId), {
        retracted: true,
        t: "",
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path, auth);
    }
  },
};

window.SapevCloud = SapevCloud;
window.dispatchEvent(new Event("sapev:cloud-ready"));
