'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Heart, ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';

import type { Product } from '@/lib/types';
import Stars from '@/components/Stars';
import { formatGHS } from '@/lib/currencyformat';
import { addRecentlyViewedShallow } from '@/lib/recentlyViewed';
import { useAddToCartMutation } from '@/lib/api/commerce';
import { ApiError } from '@/lib/api/http';
import { getProduct } from '@/lib/api/products';
import { productCategoryName, productCover, productInStock, productPrice } from '@/lib/productView';
import { useWishlistToggle } from '@/hooks/useWishlistToggle';

export function getApiMessage(err: unknown, fallback: string) {
  if (err instanceof ApiError) {
    const data = err.data || {};
    return data.detail || data.product?.[0] || data.product_id?.[0] || data.quantity?.[0] || data.non_field_errors?.[0] || fallback;
  }
  return fallback;
}

/** Ratings line: stars, average and review count. */
export function RatingLine({ product, size = 13, compact = false }: { product: Product; size?: number; compact?: boolean }) {
  const count = Number(product.review_count || 0);
  const avg = product.average_rating;
  if (!count || avg == null) {
    return compact ? null : <span className="text-xs text-muted-foreground">No reviews yet</span>;
  }
  if (compact) {
    return (
      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        <Stars rating={avg} size={12} />
        <span>({count})</span>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
      <span className="font-medium text-foreground">{avg.toFixed(1)}</span>
      <Stars rating={avg} size={size} />
      <span className="h-3 w-px bg-border" aria-hidden="true" />
      <span>
        {count} {count === 1 ? 'review' : 'reviews'}
      </span>
    </div>
  );
}

export function PriceLine({ product, size = 'md' }: { product: Product; size?: 'sm' | 'md' | 'lg' }) {
  const { price, final, hasDiscount } = productPrice(product);
  const big = size === 'lg' ? 'text-2xl md:text-3xl' : size === 'sm' ? 'text-base' : 'text-lg';
  return (
    <div className={`flex flex-wrap items-baseline ${size === 'sm' ? 'gap-x-1.5' : 'gap-x-2'}`}>
      <span className={`font-bold text-foreground ${big}`}>{formatGHS(final)}</span>
      {hasDiscount ? <span className={`${size === 'sm' ? 'text-xs' : 'text-sm'} text-muted-foreground line-through`}>{formatGHS(price)}</span> : null}
    </div>
  );
}

export default function ProductCard({ product }: { product: Product }) {
  const queryClient = useQueryClient();
  const addToCart = useAddToCartMutation();
  const wish = useWishlistToggle(product);
  const slugOrId = product.slug || String(product.id);
  const href = `/product/${slugOrId}`;
  const cover = productCover(product);
  const inStock = productInStock(product);
  const { hasDiscount, percent } = productPrice(product);
  const category = productCategoryName(product);

  const warm = useCallback(() => {
    queryClient.setQueryData(['product', slugOrId], product);
    queryClient
      .prefetchQuery({ queryKey: ['product', slugOrId], queryFn: () => getProduct(slugOrId), staleTime: 0 })
      .catch(() => {});
  }, [product, queryClient, slugOrId]);

  const onAdd = async () => {
    if (!inStock) return;
    try {
      await addToCart.mutateAsync({ productId: product.id, quantity: 1 });
      toast.success(`${product.name} added to cart`);
    } catch (err) {
      toast.error(getApiMessage(err, 'Could not add to cart.'));
    }
  };

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition duration-300 hover:-translate-y-0.5 hover:border-brand hover:shadow-lg">
      <Link href={href} onClick={() => addRecentlyViewedShallow(product)} onMouseEnter={warm} onFocus={warm} onTouchStart={warm} className="block" aria-label={product.name}>
        <div className="img-panel relative aspect-[4/3] overflow-hidden">
          <Image
            src={cover}
            alt={product.name}
            fill
            sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
            className={`object-contain p-3 transition-transform duration-500 group-hover:scale-105 ${inStock ? '' : 'opacity-50 grayscale'}`}
          />
          {!inStock ? (
            <span className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-slate-900/90 px-3 py-1 text-xs font-semibold text-white">Out of stock</span>
          ) : null}
          {hasDiscount && inStock ? (
            <span className="absolute right-2 top-2 rounded-md bg-brand px-1.5 py-0.5 text-[11px] font-bold text-brand-foreground">-{percent}%</span>
          ) : null}
          {product.condition === 'UK Used' ? (
            <span className="absolute bottom-2 left-2 rounded bg-[#0b0b0c]/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">UK Used</span>
          ) : product.condition === 'New' ? (
            <span className="absolute bottom-2 left-2 rounded bg-emerald-600/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">Brand new</span>
          ) : null}
        </div>
      </Link>

      <button
        type="button"
        onClick={wish.toggle}
        disabled={wish.pending}
        aria-label={wish.inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
        aria-pressed={wish.inWishlist}
        className={`absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-slate-700 shadow transition hover:bg-[#ffffff] hover:text-brand-ink focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100 ${
          wish.inWishlist ? 'md:opacity-100' : ''
        }`}
      >
        <Heart className={`h-4 w-4 ${wish.inWishlist ? 'fill-brand text-brand-ink' : ''}`} />
      </button>

      <div className="flex flex-1 flex-col gap-1 p-3">
        {category ? <span className="truncate text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{category}</span> : null}
        <Link href={href} onClick={() => addRecentlyViewedShallow(product)} className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-5 transition hover:text-brand-ink">
          {product.name}
        </Link>
        <RatingLine product={product} compact />
        <div className="mt-auto flex items-end justify-between gap-2 pt-1.5">
          <PriceLine product={product} size="sm" />
          <button
            type="button"
            onClick={onAdd}
            disabled={!inStock || addToCart.isPending}
            aria-label={!inStock ? 'Sold out' : `Add ${product.name} to cart`}
            title={!inStock ? 'Sold out' : 'Add to cart'}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-brand-foreground transition hover:scale-105 hover:bg-[#0b0b0c] hover:text-brand active:scale-95 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:hover:scale-100"
          >
            <ShoppingCart className={`h-4 w-4 ${addToCart.isPending ? 'animate-pulse' : ''}`} />
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="skeleton aspect-[4/3] rounded-none" />
      <div className="space-y-2 p-3">
        <div className="skeleton h-3 w-1/3" />
        <div className="skeleton h-4 w-full" />
        <div className="skeleton h-4 w-2/3" />
        <div className="flex items-center justify-between pt-1">
          <div className="skeleton h-5 w-1/2" />
          <div className="skeleton h-9 w-9 rounded-full" />
        </div>
      </div>
    </div>
  );
}
