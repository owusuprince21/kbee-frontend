'use client';
import { useEffect } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, clearLegacyAuthStorage, configurePrivateAuthPersistence, usesMemoryAuthPersistence } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import { clearGuestId, getStoredGuestId, http } from '@/lib/api/http';
import type { User } from '@/lib/types';

function userFromCustomer(customer: any): User {
  const firebaseUid = customer.firebase_uid || '';
  return {
    id: firebaseUid || `customer:${customer.id}`,
    uid: firebaseUid || undefined,
    firebase_uid: firebaseUid || undefined,
    email: customer.email || '',
    displayName: customer.full_name || '',
    photoURL: customer.photo_url || '',
  };
}

async function syncFirebaseCustomer(firebaseUser: FirebaseUser, customerPayload: Record<string, string>) {
  const token = await firebaseUser.getIdToken();
  const guestId = getStoredGuestId();
  return http('/api/customers/me/', {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(guestId ? { 'X-Guest-ID': guestId } : {}),
    },
    allowGuest: false,
    body: customerPayload,
  });
}

async function waitForFirebaseAuthRestore() {
  if (typeof (auth as any).authStateReady === 'function') {
    await (auth as any).authStateReady();
  }
}

function isLikelyMobileClient() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(max-width: 767px)').matches ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(window.navigator.userAgent)
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export default function AuthBootstrap() {
  const { hasHydrated, setUser, setToken, setAuthReady } = useAuthStore();

  useEffect(() => {
    if (!hasHydrated) return;

    let unsubscribe: (() => void) | undefined;
    let active = true;
    setAuthReady(false);

    const syncCurrentFirebaseUser = async (firebaseUser: FirebaseUser) => {
      const payload = {
        email: firebaseUser.email || '',
        full_name: firebaseUser.displayName || '',
        photo_url: firebaseUser.photoURL || '',
      };
      const customer = await syncFirebaseCustomer(firebaseUser, payload);
      if (!active) return;
      setUser(userFromCustomer(customer));
      setToken(null);
      clearGuestId();
      setAuthReady(true);
      window.dispatchEvent(new Event('cart:updated'));
      window.dispatchEvent(new Event('wishlist:updated'));
    };

    const restoreBackendSession = async () => {
      try {
        const sessionCustomer = await http('/api/customers/session/', { allowGuest: false });
        if (!active) return;
        setUser(userFromCustomer(sessionCustomer));
        setToken(null);
        clearGuestId();
      } catch {
        if (!active) return;
        if (isLikelyMobileClient() && useAuthStore.getState().user) {
          setUser(useAuthStore.getState().user);
        } else {
          setUser(null);
        }
        setToken(null);
      } finally {
        if (active) setAuthReady(true);
      }
    };

    const waitForMobileFirebaseUser = async () => {
      if (!isLikelyMobileClient()) return auth.currentUser;

      for (let attempt = 0; attempt < 12; attempt += 1) {
        await waitForFirebaseAuthRestore();
        if (auth.currentUser) return auth.currentUser;
        await sleep(250);
      }

      return auth.currentUser;
    };

    configurePrivateAuthPersistence()
      .then(() => {
        if (usesMemoryAuthPersistence()) clearLegacyAuthStorage();
      })
      .catch(() => {
        if (usesMemoryAuthPersistence()) clearLegacyAuthStorage();
      })
      .then(waitForFirebaseAuthRestore)
      .finally(() => {
        if (!active) return;

        unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
          const restoredUser = firebaseUser || await waitForMobileFirebaseUser();

          if (!restoredUser) {
            await restoreBackendSession();
            return;
          }

          try {
            await syncCurrentFirebaseUser(restoredUser);
          } catch {
            if (!active) return;
            if (isLikelyMobileClient() && useAuthStore.getState().user) {
              setUser(useAuthStore.getState().user);
            } else {
              setUser(null);
            }
            setToken(null);
            setAuthReady(true);
          }
        });
      });

    const refreshAuthOnResume = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        await waitForFirebaseAuthRestore();
        const firebaseUser = auth.currentUser;
        if (firebaseUser) {
          setAuthReady(false);
          await syncCurrentFirebaseUser(firebaseUser);
        } else if (useAuthStore.getState().user) {
          setAuthReady(false);
          await restoreBackendSession();
        }
      } catch {
        if (active) setAuthReady(true);
      }
    };

    window.addEventListener('focus', refreshAuthOnResume);
    document.addEventListener('visibilitychange', refreshAuthOnResume);

    return () => {
      active = false;
      window.removeEventListener('focus', refreshAuthOnResume);
      document.removeEventListener('visibilitychange', refreshAuthOnResume);
      unsubscribe?.();
    };
  }, [hasHydrated, setAuthReady, setToken, setUser]);

  return null;
}
