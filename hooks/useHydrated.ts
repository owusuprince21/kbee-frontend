'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * false while the server-rendered HTML is hydrating, true right after.
 * Use it to ignore locally cached data on the very first client render, so the
 * markup matches what the server sent (cached data then appears instantly after).
 */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
