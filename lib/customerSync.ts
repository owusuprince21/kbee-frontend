import type { User as FirebaseUser } from 'firebase/auth';

import { getStoredGuestId, http } from '@/lib/api/http';

/**
 * Save the signed-in Firebase user's profile to the backend (PATCH /api/customers/me/),
 * which also merges the guest cart. Right after sign-in both the sign-in page and
 * AuthBootstrap want this; concurrent calls for the same user share one request.
 */
const inflight = new Map<string, Promise<any>>();

export function syncCustomer(firebaseUser: FirebaseUser): Promise<any> {
  const key = firebaseUser.uid;
  const existing = inflight.get(key);
  if (existing) return existing;

  const run = (async () => {
    // No forced refresh: a token minted seconds ago at sign-in is valid for an hour.
    const token = await firebaseUser.getIdToken();
    const guestId = getStoredGuestId();
    return http('/api/customers/me/', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, ...(guestId ? { 'X-Guest-ID': guestId } : {}) },
      allowGuest: false,
      body: {
        email: firebaseUser.email || '',
        full_name: firebaseUser.displayName || '',
        photo_url: firebaseUser.photoURL || '',
      },
    });
  })();

  inflight.set(key, run);
  // keep the result shareable briefly, then allow a fresh sync later
  run.finally(() => setTimeout(() => inflight.delete(key), 3000));
  return run;
}

/** Set just before sending the user to Google, so the page they return to can show "Signing you in…" at once. */
export const GOOGLE_PENDING_KEY = 'kbee-google-redirect-pending';
