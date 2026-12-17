// src/lib/firebase.ts
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  applyActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  inMemoryPersistence,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  createUserWithEmailAndPassword,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";

/**
 * Google redirect sign-in only survives modern browsers' storage partitioning when the
 * auth handler is on the SAME domain as the site. next.config.js proxies /__/auth/* to
 * Firebase, so on any real (non-localhost) host we use the site's own host as authDomain,
 * whatever the build argument says. Localhost keeps the configured domain (popup flow).
 */
function resolveAuthDomain() {
  const configured = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!;
  if (typeof window === "undefined") return configured;
  const { hostname, host } = window.location;
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || hostname.endsWith(".localhost");
  return isLocal ? configured : host;
}

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
  authDomain: resolveAuthDomain(),
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
const AUTH_PERSISTENCE = process.env.NEXT_PUBLIC_FIREBASE_AUTH_PERSISTENCE || "local";

/**
 * "popup" (default): Google sign-in opens in a popup and the page never reloads, which
 * is the fastest flow. Set NEXT_PUBLIC_GOOGLE_SIGNIN_MODE=redirect at build time to
 * navigate to Google and back instead.
 */
export const GOOGLE_SIGNIN_MODE = process.env.NEXT_PUBLIC_GOOGLE_SIGNIN_MODE === "redirect" ? "redirect" : "popup";

/** Result of a Google redirect sign-in. Firebase hands it out once, so every caller shares one promise. */
let redirectResultPromise: ReturnType<typeof getRedirectResult> | null = null;
export function getRedirectResultOnce() {
  if (!redirectResultPromise) redirectResultPromise = getRedirectResult(auth);
  return redirectResultPromise;
}

export function usesMemoryAuthPersistence() {
  return AUTH_PERSISTENCE === "memory";
}

export async function configurePrivateAuthPersistence() {
  await setPersistence(auth, usesMemoryAuthPersistence() ? inMemoryPersistence : browserLocalPersistence);
}

export function clearLegacyAuthStorage() {
  if (typeof window === "undefined") return;

  const clearKeys = (storage: Storage, includeFirebaseAuthKeys = false) => {
    for (let i = storage.length - 1; i >= 0; i -= 1) {
      const key = storage.key(i);
      if (!key) continue;
      if (
        key === "auth-storage" ||
        key === "authToken" ||
        (includeFirebaseAuthKeys && (
          key.startsWith("firebase:authUser:") ||
          key.startsWith("firebase:redirectUser:")
        ))
      ) {
        storage.removeItem(key);
      }
    }
  };

  try { clearKeys(window.localStorage, true); } catch {}
  try { clearKeys(window.sessionStorage, true); } catch {}
}

/** An email/password account whose address hasn't been confirmed yet: it must not be signed in. */
export function isUnverifiedPasswordUser(user: FirebaseUser | null | undefined) {
  if (!user || user.emailVerified) return false;
  return user.providerData.some((p) => p.providerId === "password");
}

export function toSafeUser(firebaseUser: FirebaseUser) {
  return {
    id: firebaseUser.uid,
    uid: firebaseUser.uid,
    firebase_uid: firebaseUser.uid,
    email: firebaseUser.email || "",
    displayName: firebaseUser.displayName || "",
    photoURL: firebaseUser.photoURL || "",
  };
}

export {
  auth,
  provider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  applyActionCode,
  confirmPasswordReset,
  verifyPasswordResetCode,
};
