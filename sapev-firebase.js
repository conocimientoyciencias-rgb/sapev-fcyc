import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as fbSignOut,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

const BOOTSTRAP_ADMIN_EMAIL = "conocimientoyciencias@gmail.com";
const CHUNK_SIZE = 580000;
const MAX_CHUNKS = 8;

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
let app, db, auth, googleProvider;
try {
  app = getApps().length ? getApp() : initializeApp(cfg);
  db = getFirestore(app, cfg.firestoreDatabaseId);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });
} catch (err) {
  const msg = "Error al inicializar Firebase: " + (err instanceof Error ? err.message : String(err));
  window.SapevCloudError = msg;
  window.dispatchEvent(new CustomEvent("sapev:cloud-error", { detail: msg }));
  throw err;
}

function handleFirestoreError(error, operationType, path) {
  const user = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid || null,
      email: user?.email || null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId || null,
      providerInfo: (user?.providerData || []).map((p) => ({
        providerId: p.providerId || null,
        email: p.email || null,
      })),
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
if (typeof window !== "undefined") {
  testConnection();
}

function makeId(prefix = "id") {
  const rand =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now()}_${rand}`;
}

function clip(val, maxLen) {
  return String(val ?? "").slice(0, maxLen);
}

function sanitizeForm(raw) {
  const f = raw && typeof raw === "object" ? raw : {};
  const out = {};
  const keys = Object.keys(f).slice(0, 58);
  for (const k of keys) {
    const v = f[k];
    if (k === "foto") {
      out.foto = typeof v === "string" ? v.slice(0, 195000) : "";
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
    } else if (k === "prefs" || k === "habs") {
      out[k] = Array.isArray(v) ? v.slice(0, 30).map((x) => clip(x, 120)) : [];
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
    qrUrl: clip(appObj.qrUrl || "", 500),
    qrImg: clip(appObj.qrImg || "", 158000),
    cred: Boolean(appObj.cred),
    credAt: Number(appObj.credAt) || 0,
    updatedAt: serverTimestamp(),
  };
  if (isCreate) {
    data.createdAt = serverTimestamp();
  }
  return data;
}

function docToApp(snap) {
  const d = snap.data() || {};
  return {
    code: d.code || snap.id,
    ownerUid: d.ownerUid || "",
    ownerEmail: d.ownerEmail || "",
    f: d.f && typeof d.f === "object" ? { ...d.f } : {},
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
    msgs: [],
    hist: [],
    san: [],
    cert: [],
    hh: [],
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
  return new Blob([bytes], { type: m[1] || "application/octet-stream" });
}

let state = {
  authReady: false,
  user: null,
  role: { isAdmin: false, isStaff: false, staffCup: "", email: "", uid: "" },
};

let activeUnsubs = [];
let detailUnsubs = [];
let rhUnsubs = [];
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

async function resolveUserRole(user) {
  if (!user || !user.email || !user.emailVerified) {
    return { isAdmin: false, isStaff: false, staffCup: "", email: user?.email?.toLowerCase() || "", uid: user?.uid || "" };
  }
  const emailLower = user.email.toLowerCase();
  let isAdmin = emailLower === BOOTSTRAP_ADMIN_EMAIL;
  if (!isAdmin) {
    try {
      const admSnap = await getDoc(doc(db, "admins", user.uid));
      if (admSnap.exists()) isAdmin = true;
    } catch (_e) {}
  }
  if (isAdmin) {
    return { isAdmin: true, isStaff: true, staffCup: "C1-ADMIN", email: emailLower, uid: user.uid };
  }
  try {
    const stSnap = await getDoc(doc(db, "staff_emails", emailLower));
    if (stSnap.exists() && stSnap.data()?.active === true) {
      return {
        isAdmin: false,
        isStaff: true,
        staffCup: stSnap.data().cup || emailLower,
        email: emailLower,
        uid: user.uid,
      };
    }
  } catch (_e) {}
  return { isAdmin: false, isStaff: false, staffCup: "", email: emailLower, uid: user.uid };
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

window.__sapevStage = "waiting-auth";
const authFallbackTimer = setTimeout(() => {
  if (!state.authReady) {
    state.authReady = true;
    window.__sapevStage = "ready-fallback";
    resolveReady(state);
    notifyAuth();
  }
}, 4000);

const withTimeout = (promise, ms, fallback) =>
  Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(fallback), ms))]);

onAuthStateChanged(auth, async (user) => {
  clearTimeout(authFallbackTimer);
  clearList(activeUnsubs);
  clearList(detailUnsubs);
  clearList(rhUnsubs);
  state.user = user;
  window.__sapevStage = "resolving-role";
  const defaultRole = {
    isAdmin: Boolean(user && user.emailVerified && user.email && user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL),
    isStaff: Boolean(user && user.emailVerified && user.email && user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL),
    staffCup: user && user.email && user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL ? "C1-ADMIN" : "",
    email: user?.email?.toLowerCase() || "",
    uid: user?.uid || "",
  };
  try {
    state.role = await withTimeout(resolveUserRole(user), 4000, defaultRole);
  } catch (_e) {
    state.role = defaultRole;
  }
  state.authReady = true;
  window.__sapevStage = "ready";
  resolveReady(state);
  notifyAuth();
});

export const SapevCloud = {
  ready: readyPromise,
  getState: () => state,
  getUser: () => state.user,
  getRole: () => state.role,
  isReady: () => state.authReady,

  onAuthChange(cb) {
    authCallbacks.push(cb);
    if (state.authReady) cb(state);
    return () => {
      authCallbacks = authCallbacks.filter((x) => x !== cb);
    };
  },

  async signInWithGoogle() {
    const res = await signInWithPopup(auth, googleProvider);
    state.user = res.user;
    state.role = await resolveUserRole(res.user);
    state.authReady = true;
    notifyAuth();
    return state;
  },

  async signOut() {
    clearList(activeUnsubs);
    clearList(detailUnsubs);
    clearList(rhUnsubs);
    await fbSignOut(auth);
  },

  async refreshRole() {
    if (!auth.currentUser) return state.role;
    state.role = await resolveUserRole(auth.currentUser);
    notifyAuth();
    return state.role;
  },

  clearSubscriptions() {
    clearList(activeUnsubs);
    clearList(detailUnsubs);
    clearList(rhUnsubs);
  },

  clearDetailSubscriptions() {
    clearList(detailUnsubs);
  },

  clearRhSubscriptions() {
    clearList(rhUnsubs);
  },

  subscribeStaffApplications(onUpdate, onError) {
    clearList(activeUnsubs);
    if (!state.role.isStaff) return;
    const path = "applications";
    const q = query(collection(db, path), limit(200));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map(docToApp).sort((a, b) => (b.at || 0) - (a.at || 0));
        onUpdate(list);
      },
      (err) => {
        if (onError) onError(err);
        handleFirestoreError(err, OperationType.LIST, path);
      }
    );
    activeUnsubs.push(unsub);
  },

  subscribeOwnApplications(onUpdate, onError) {
    clearList(activeUnsubs);
    const user = auth.currentUser;
    if (!user || !user.emailVerified || !user.email) return;
    const emailLower = user.email.toLowerCase();
    const byUid = new Map();
    const byEmail = new Map();

    const emit = () => {
      const merged = new Map([...byEmail, ...byUid]);
      const list = [...merged.values()].sort((a, b) => (b.at || 0) - (a.at || 0));
      onUpdate(list);
      for (const item of list) {
        if (!item.ownerUid && item.ownerEmail === emailLower) {
          updateDoc(doc(db, "applications", item.code), {
            ownerUid: user.uid,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
      }
    };

    const q1 = query(collection(db, "applications"), where("ownerUid", "==", user.uid), limit(50));
    const q2 = query(collection(db, "applications"), where("ownerEmail", "==", emailLower), limit(50));

    activeUnsubs.push(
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
          handleFirestoreError(err, OperationType.LIST, "applications");
        }
      )
    );

    activeUnsubs.push(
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
          handleFirestoreError(err, OperationType.LIST, "applications");
        }
      )
    );
  },

  subscribeAppDetails(code, includeInternalNotes, onUpdate) {
    clearList(detailUnsubs);
    if (!code || !auth.currentUser) return;
    const base = `applications/${code}`;
    const snapData = { msgs: [], hist: [], san: [], cert: [], hh: [] };

    const push = () => onUpdate({ ...snapData });

    detailUnsubs.push(
      onSnapshot(
        query(collection(db, `${base}/messages`), orderBy("at", "asc"), limit(200)),
        (s) => {
          snapData.msgs = s.docs.map((d) => d.data());
          push();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/messages`)
      )
    );

    detailUnsubs.push(
      onSnapshot(
        query(collection(db, `${base}/history`), orderBy("at", "asc"), limit(100)),
        (s) => {
          snapData.hist = s.docs.map((d) => [d.data().at || 0, d.data().t || ""]);
          push();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/history`)
      )
    );

    detailUnsubs.push(
      onSnapshot(
        query(collection(db, `${base}/sanctions`), orderBy("at", "asc"), limit(100)),
        (s) => {
          snapData.san = s.docs.map((d) => d.data());
          push();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/sanctions`)
      )
    );

    detailUnsubs.push(
      onSnapshot(
        query(collection(db, `${base}/certifications`), orderBy("at", "asc"), limit(100)),
        (s) => {
          snapData.cert = s.docs.map((d) => d.data());
          push();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, `${base}/certifications`)
      )
    );

    if (includeInternalNotes && state.role.isStaff) {
      detailUnsubs.push(
        onSnapshot(
          query(collection(db, `${base}/internal_notes`), orderBy("at", "asc"), limit(100)),
          (s) => {
            snapData.hh = s.docs.map((d) => d.data());
            push();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, `${base}/internal_notes`)
        )
      );
    }
  },

  subscribeRhWorkspace({ onStaff, onChat, onAudit }) {
    clearList(rhUnsubs);
    if (!state.role.isStaff) return;

    rhUnsubs.push(
      onSnapshot(
        query(collection(db, "rh_chat"), orderBy("at", "asc"), limit(150)),
        (s) => onChat(s.docs.map((d) => d.data())),
        (err) => handleFirestoreError(err, OperationType.LIST, "rh_chat")
      )
    );

    rhUnsubs.push(
      onSnapshot(
        query(collection(db, "audit_logs"), orderBy("at", "desc"), limit(60)),
        (s) => onAudit(s.docs.map((d) => [d.data().at || 0, d.data().u || "", d.data().code || "", d.data().t || ""])),
        (err) => handleFirestoreError(err, OperationType.LIST, "audit_logs")
      )
    );

    if (state.role.isAdmin) {
      rhUnsubs.push(
        onSnapshot(
          query(collection(db, "staff_emails"), limit(100)),
          (s) => onStaff(s.docs.map((d) => d.data())),
          (err) => handleFirestoreError(err, OperationType.LIST, "staff_emails")
        )
      );
    }
  },

  async createApplication(appObj, pendingFilesMap = {}) {
    const user = auth.currentUser;
    if (!user || !user.emailVerified || !user.email) {
      throw new Error("Debés ingresar con Google antes de enviar tu postulación.");
    }
    const path = `applications/${appObj.code}`;
    const payload = toAppPayload(appObj, user.uid, user.email.toLowerCase(), true);
    payload.res = "";
    payload.cred = false;
    payload.cat = "";
    payload.cup = "";
    payload.et = ["P", "P", "P"];
    try {
      await setDoc(doc(db, "applications", appObj.code), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }

    await this.addHistory(appObj.code, "Postulación recibida");

    const fileEntries = Object.entries(pendingFilesMap || {});
    if (fileEntries.length) {
      const filesMeta = payload.f.files ? { ...payload.f.files } : {};
      for (const [k, fileBlob] of fileEntries) {
        const uploaded = await this.uploadFile(appObj.code, k, fileBlob);
        if (uploaded) {
          filesMeta[k] = uploaded;
        }
      }
      // Note: applicant cannot update f before approval, so we keep fileId predictable (`file_${k}`)!
    }
    return appObj.code;
  },

  async updateApplicationFields(code, appObj, patchKeys) {
    const path = `applications/${code}`;
    const clean = toAppPayload(appObj, appObj.ownerUid, appObj.ownerEmail, false);
    const patch = { updatedAt: serverTimestamp() };
    for (const k of patchKeys) {
      if (k in clean) patch[k] = clean[k];
    }
    try {
      await updateDoc(doc(db, "applications", code), patch);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async deleteApplication(code) {
    const path = `applications/${code}`;
    try {
      for (const sub of ["messages", "history", "sanctions", "certifications", "internal_notes"]) {
        const snap = await getDocs(query(collection(db, `${path}/${sub}`), limit(200)));
        for (const d of snap.docs) {
          await deleteDoc(d.ref).catch(() => {});
        }
      }
      const filesSnap = await getDocs(query(collection(db, `${path}/files`), limit(50)));
      for (const fd of filesSnap.docs) {
        const chSnap = await getDocs(query(collection(db, `${path}/files/${fd.id}/chunks`), limit(MAX_CHUNKS)));
        for (const cd of chSnap.docs) {
          await deleteDoc(cd.ref).catch(() => {});
        }
        await deleteDoc(fd.ref).catch(() => {});
      }
      await deleteDoc(doc(db, "applications", code));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async addMessage(code, w, text, senderLabel) {
    const user = auth.currentUser;
    if (!user) throw new Error("Iniciá sesión para enviar mensajes.");
    const cleanText = clip(String(text || "").trim(), 2000);
    if (!cleanText) return;
    const msgId = makeId("m");
    const path = `applications/${code}/messages/${msgId}`;
    try {
      await setDoc(doc(db, "applications", code, "messages", msgId), {
        w: w === "t" ? "t" : "u",
        t: cleanText,
        senderUid: user.uid,
        senderLabel: clip(senderLabel || user.email || "Usuario", 160),
        at: Date.now(),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async addHistory(code, text) {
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
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async addSanction(code, text, uLabel) {
    const user = auth.currentUser;
    if (!user) return;
    const sanId = makeId("san");
    const path = `applications/${code}/sanctions/${sanId}`;
    try {
      await setDoc(doc(db, "applications", code, "sanctions", sanId), {
        t: clip(text, 2000),
        at: Date.now(),
        u: clip(uLabel, 200),
        actorUid: user.uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async addCertification(code, text, uLabel, fileObj) {
    const user = auth.currentUser;
    if (!user) return;
    let fileId = "";
    let name = "";
    let type = "";
    if (fileObj) {
      fileId = makeId("certf");
      const meta = await this.uploadFile(code, fileId, fileObj, true);
      name = meta.name;
      type = meta.type;
    }
    const certId = makeId("cert");
    const path = `applications/${code}/certifications/${certId}`;
    try {
      await setDoc(doc(db, "applications", code, "certifications", certId), {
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
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async addInternalNote(code, text, uLabel) {
    const user = auth.currentUser;
    if (!user) return;
    const noteId = makeId("hh");
    const path = `applications/${code}/internal_notes/${noteId}`;
    try {
      await setDoc(doc(db, "applications", code, "internal_notes", noteId), {
        t: clip(text, 2000),
        at: Date.now(),
        u: clip(uLabel, 200),
        actorUid: user.uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async addRhChat(text, uLabel) {
    const user = auth.currentUser;
    if (!user) return;
    const cleanText = clip(String(text || "").trim(), 2000);
    if (!cleanText) return;
    const msgId = makeId("rh");
    const path = `rh_chat/${msgId}`;
    try {
      await setDoc(doc(db, "rh_chat", msgId), {
        u: clip(uLabel, 200),
        t: cleanText,
        senderUid: user.uid,
        at: Date.now(),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async addAuditLog(uLabel, code, text) {
    const user = auth.currentUser;
    if (!user) return;
    const logId = makeId("aud");
    const path = `audit_logs/${logId}`;
    try {
      await setDoc(doc(db, "audit_logs", logId), {
        at: Date.now(),
        u: clip(uLabel, 200),
        code: clip(code || "-", 40),
        t: clip(text, 1000),
        actorUid: user.uid,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async saveStaffMember(email, cup, code, addedByCup) {
    const user = auth.currentUser;
    const emailLower = String(email || "").trim().toLowerCase();
    if (!user || !emailLower) throw new Error("Correo electrónico inválido.");
    const path = `staff_emails/${emailLower}`;
    try {
      await setDoc(doc(db, "staff_emails", emailLower), {
        email: clip(emailLower, 160),
        cup: clip(cup, 200),
        code: clip(code || "", 40),
        active: true,
        addedByUid: user.uid,
        addedByCup: clip(addedByCup || "C1-ADMIN", 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async toggleStaffMember(email, active) {
    const emailLower = String(email || "").trim().toLowerCase();
    const path = `staff_emails/${emailLower}`;
    try {
      await updateDoc(doc(db, "staff_emails", emailLower), {
        active: Boolean(active),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async uploadFile(code, keyOrId, fileObj, isExactId = false) {
    const user = auth.currentUser;
    if (!user || !fileObj) return null;
    const processed = await compressImageIfNeeded(fileObj);
    const dataUrl = await readAsDataUrl(processed);
    const chunks = [];
    for (let i = 0; i < dataUrl.length; i += CHUNK_SIZE) {
      chunks.push(dataUrl.slice(i, i + CHUNK_SIZE));
    }
    if (chunks.length > MAX_CHUNKS) {
      throw new Error("El archivo supera el tamaño máximo permitido para la nube.");
    }
    const fileId = isExactId ? keyOrId : `file_${keyOrId}`;
    const filePath = `applications/${code}/files/${fileId}`;
    try {
      await setDoc(doc(db, "applications", code, "files", fileId), {
        name: clip(processed.name || fileObj.name || "archivo", 240),
        type: clip(processed.type || fileObj.type || "application/octet-stream", 120),
        size: Math.min(Number(processed.size) || 0, 2621440),
        chunkCount: chunks.length,
        uploadedByUid: user.uid,
        createdAt: serverTimestamp(),
      });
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
        name: clip(processed.name || fileObj.name || "archivo", 240),
        type: clip(processed.type || fileObj.type || "application/octet-stream", 120),
        size: Math.min(Number(processed.size) || 0, 2621440),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, filePath);
    }
  },

  async downloadFileBlob(code, fileId) {
    if (!code || !fileId) return null;
    const base = `applications/${code}/files/${fileId}`;
    try {
      const metaSnap = await getDoc(doc(db, "applications", code, "files", fileId));
      if (!metaSnap.exists()) return null;
      const meta = metaSnap.data() || {};
      const chunkCount = Math.min(Math.max(Number(meta.chunkCount) || MAX_CHUNKS, 1), MAX_CHUNKS);
      const chunksSnap = await getDocs(query(collection(db, `${base}/chunks`), orderBy("index", "asc"), limit(MAX_CHUNKS)));
      const dataUrl = chunksSnap.docs.slice(0, chunkCount).map((d) => d.data().data || "").join("");
      if (!dataUrl) return null;
      return dataUrlToBlob(dataUrl);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, base);
    }
  },

  async importLocalLegacyApps(localApps, localFilesReader) {
    if (!state.role.isAdmin) throw new Error("Solo el Administrador C1 puede importar postulaciones.");
    let count = 0;
    for (const a of localApps || []) {
      if (!a || !/^SAPEV-[0-9]{4,10}$/.test(a.code || "")) continue;
      const existingSnap = await getDoc(doc(db, "applications", a.code));
      if (existingSnap.exists()) continue;

      const ownerEmail = String(a.f?.mail || "").trim().toLowerCase();
      const payload = toAppPayload(a, "", ownerEmail, true);
      await setDoc(doc(db, "applications", a.code), payload);

      for (const h of a.hist || []) {
        if (Array.isArray(h) && h[1]) await this.addHistory(a.code, h[1]);
      }
      if (!a.hist || !a.hist.length) {
        await this.addHistory(a.code, "Postulación importada a la nube");
      }
      for (const m of a.msgs || []) {
        if (m && m.t) await this.addMessage(a.code, m.w === "t" ? "t" : "u", m.t, m.w === "t" ? "RR. HH." : "Postulante");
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
              const uploaded = await this.uploadFile(a.code, certFileId, cFile, true);
              certName = uploaded.name;
              certType = uploaded.type;
            }
          } catch (_e) {}
        }
        await setDoc(doc(db, "applications", a.code, "certifications", makeId("cert")), {
          t: clip(c.t, 2000),
          at: Number(c.at) || Date.now(),
          u: clip(c.u || "C1-ADMIN", 200),
          name: clip(certName, 240),
          type: clip(certType, 120),
          fileId: clip(certFileId, 128),
          actorUid: auth.currentUser.uid,
          createdAt: serverTimestamp(),
        });
      }
      for (const note of a.hh || []) {
        if (note && note.t) await this.addInternalNote(a.code, note.t, note.u || "C1-ADMIN");
      }
      if (typeof localFilesReader === "function") {
        for (const k of ["fdoc", "fresp", "fcv"]) {
          try {
            const blob = await localFilesReader(`${a.code}|${k}`);
            if (blob) {
              const name = a.f?.files?.[k]?.name || `${k}.bin`;
              const type = blob.type || a.f?.files?.[k]?.type || "application/octet-stream";
              const fileObj = blob instanceof File ? blob : new File([blob], name, { type });
              await this.uploadFile(a.code, k, fileObj, false);
            }
          } catch (_e) {}
        }
      }
      count++;
    }
    return count;
  },
};

window.SapevCloud = SapevCloud;
window.dispatchEvent(new Event("sapev:cloud-ready"));
