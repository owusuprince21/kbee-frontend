'use client';

import { useCallback, useMemo } from 'react';
import { toast } from 'sonner';

import { useAddToWishlistMutation, useRemoveWishlistProductMutation, useWishlistQuery } from '@/lib/api/commerce';
import { useAuthStore } from '@/store/authStore';
import { useWishlistStore } from '@/store/wishlistStore';
import type { Product } from '@/lib/types';

/** Heart-button logic shared by cards and the product page. Works for guests and signed-in customers. */
export function useWishlistToggle(product: Product | null) {
  const { user } = useAuthStore();
  const query = useWishlistQuery();
  const localItems = useWishlistStore((s) => s.items);
  const add = useAddToWishlistMutation();
  const remove = useRemoveWishlistProductMutation();

  const inWishlist = useMemo(() => {
    const server = (query.data || []).some((it: any) => Number(it?.product?.id ?? it?.product_id) === product?.id);
    const local = !user && localItems.some((it) => it.product.id === product?.id);
    return server || local;
  }, [query.data, localItems, user, product?.id]);

  const toggle = useCallback(async () => {
    if (!product) return;
    try {
      if (inWishlist) {
        useWishlistStore.getState().removeItem(product.id);
        await remove.mutateAsync(product.id);
        toast.success('Removed from wishlist');
      } else {
        await add.mutateAsync({ productId: product.id, product });
        toast.success('Saved to wishlist');
      }
    } catch {
      toast.error('Could not update your wishlist. Please try again.');
    }
  }, [add, remove, inWishlist, product]);

  return { inWishlist, toggle, pending: add.isPending || remove.isPending };
}
