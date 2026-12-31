// Automated positive & negative Firestore Security Rules test suite.
// Requires Java 11+ and @firebase/rules-unit-testing installed locally.
// Run with:
//   npx firebase emulators:exec --only firestore "node tests/firestore.rules.test.mjs"
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";

const PROJECT_ID = "encouraging-smile-dtpdm";
const rules = fs.readFileSync("firestore.rules", "utf8");

let testEnv;

async function setup() {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules },
  });

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "admins", "adminUid"), {
      uid: "adminUid",
      email: "c1-admin@sapev-fcyc.firebaseapp.com",
      label: "C1-ADMIN",
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, "staff_uids", "staffUid"), {
      uid: "staffUid",
      username: "001",
      authEmail: "cup-001@sapev-fcyc.firebaseapp.com",
      keyHash: "a".repeat(64),
      cup: "RR. HH. 001",
      code: "SAPEV-0001",
      active: true,
      addedByUid: "adminUid",
      addedByCup: "C1-ADMIN",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, "applications", "SAPEV-1001"), {
      code: "SAPEV-1001",
      ownerUid: "ownerUid",
      ownerEmail: "owner@example.com",
      f: { nom: "Ana", ape: "Pérez", mail: "owner@example.com", doc: "12345678", fn: "2008-05-10", pu: "ag", foto: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB" },
      at: Date.now(),
      res: "ap",
      et: ["SI", "SI", "SI"],
      cat: "AG",
      cup: "001",
      cargos: "",
      rot: "",
      qrUrl: "",
      qrImg: "",
      cred: false,
      credAt: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, "applications", "SAPEV-1001", "files", "file_faut"), {
      name: "autorizacion.png",
      type: "image/png",
      size: 1024,
      chunkCount: 1,
      uploadedByUid: "ownerUid",
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, "applications", "SAPEV-1001", "merit_points", "pt1"), {
      points: 10,
      reasonKey: "asistencia",
      reason: "Asistencia",
      note: "",
      at: Date.now(),
      u: "RR. HH.",
      actorUid: "staffUid",
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, "applications", "SAPEV-1001", "history", "h1"), {
      t: "Creada",
      at: Date.now(),
      actorUid: "ownerUid",
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, "audit_logs", "log1"), {
      at: Date.now(),
      u: "C1-ADMIN",
      code: "SAPEV-1001",
      t: "Evento",
      actorUid: "adminUid",
      createdAt: serverTimestamp(),
    });
  });
}

try {
  await setup();
  const anon = testEnv.unauthenticatedContext().firestore();
  const owner = testEnv.authenticatedContext("ownerUid", { email: "owner@example.com", email_verified: true }).firestore();
  const other = testEnv.authenticatedContext("otherUid", { email: "other@example.com", email_verified: true }).firestore();
  const staff = testEnv.authenticatedContext("staffUid", { email: "cup-001@sapev-fcyc.firebaseapp.com" }).firestore();
  const admin = testEnv.authenticatedContext("adminUid", { email: "c1-admin@sapev-fcyc.firebaseapp.com" }).firestore();

  // Negative: unauthenticated denied on PII
  await assertFails(getDoc(doc(anon, "applications", "SAPEV-1001")));
  await assertFails(getDocs(collection(anon, "applications")));
  await assertFails(getDoc(doc(anon, "audit_logs", "log1")));

  // Negative: cross-user IDOR denied
  await assertFails(getDoc(doc(other, "applications", "SAPEV-1001")));
  await assertFails(getDoc(doc(other, "applications", "SAPEV-1001", "files", "file_faut")));

  // Negative: privilege escalation & admin bootstrap blocked
  await assertFails(setDoc(doc(other, "admins", "otherUid"), {
    uid: "otherUid", email: "other@example.com", label: "FAKE", createdAt: serverTimestamp(),
  }));
  await assertFails(setDoc(doc(other, "config", "admin_lock"), {
    ownerUid: "otherUid", createdAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(doc(owner, "applications", "SAPEV-1001"), {
    res: "re", updatedAt: serverTimestamp(),
  }));

  // Negative: minor-sensitive document denied to non-admin RR. HH., allowed to owner & admin
  await assertFails(getDoc(doc(staff, "applications", "SAPEV-1001", "files", "file_faut")));
  await assertSucceeds(getDoc(doc(owner, "applications", "SAPEV-1001", "files", "file_faut")));
  await assertSucceeds(getDoc(doc(admin, "applications", "SAPEV-1001", "files", "file_faut")));

  // Negative: audit_logs & history immutability
  await assertFails(updateDoc(doc(admin, "audit_logs", "log1"), { t: "Alterado" }));
  await assertFails(deleteDoc(doc(admin, "audit_logs", "log1")));
  await assertFails(updateDoc(doc(admin, "applications", "SAPEV-1001", "history", "h1"), { t: "Alterado" }));

  // Negative: merit_points delete restricted to admin
  await assertFails(deleteDoc(doc(staff, "applications", "SAPEV-1001", "merit_points", "pt1")));
  await assertSucceeds(deleteDoc(doc(admin, "applications", "SAPEV-1001", "merit_points", "pt1")));

  // Negative: staff cannot mutate immutable username or escalate staff_uids
  await assertFails(updateDoc(doc(staff, "staff_uids", "staffUid"), {
    active: true, username: "hack", updatedAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(doc(admin, "staff_uids", "staffUid"), {
    username: "999", updatedAt: serverTimestamp(),
  }));

  // Positive: owner reads own app; staff reads non-minor app; valid new application batch succeeds
  await assertSucceeds(getDoc(doc(owner, "applications", "SAPEV-1001")));
  await assertSucceeds(getDoc(doc(staff, "applications", "SAPEV-1001")));

  const batch = writeBatch(other);
  batch.set(doc(other, "application_locks", "uid_otherUid"), {
    appCode: "SAPEV-1002", ownerUid: "otherUid", createdAt: serverTimestamp(),
  });
  batch.set(doc(other, "applications", "SAPEV-1002"), {
    code: "SAPEV-1002",
    ownerUid: "otherUid",
    ownerEmail: "other@example.com",
    f: { nom: "Luis", ape: "Gómez", mail: "other@example.com", doc: "87654321", fn: "2000-01-01", pu: "gr", foto: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB" },
    at: Date.now(), res: "", et: ["P", "P", "P"], cat: "", cup: "", cargos: "", rot: "", qrUrl: "", qrImg: "", cred: false, credAt: 0,
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  await assertSucceeds(batch.commit());

  console.log("ALL_FIRESTORE_RULES_EMULATOR_TESTS_PASSED");
} finally {
  if (testEnv) await testEnv.cleanup();
}
