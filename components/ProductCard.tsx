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
export function RatingLine({ product, size = 13 }: { product: Product; size?: number }) {
  const count = Number(product.review_count || 0);
  const avg = product.average_rating;
  if (!count || avg == null) {
    return <span className="text-xs text-muted-foreground">No reviews yet</span>;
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

export function PriceLine({ product, size = 'md' }: { product: Product; size?: 'md' | 'lg' }) {
  const { price, final, hasDiscount } = productPrice(product);
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      {hasDiscount ? <span className="text-sm text-muted-foreground line-through">{formatGHS(price)}</span> : null}
      <span className={`font-bold text-success ${size === 'lg' ? 'text-2xl md:text-3xl' : 'text-lg'}`}>{formatGHS(final)}</span>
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
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition duration-300 hover:-translate-y-1 hover:border-foreground/20 hover:shadow-xl">
      <Link href={href} onClick={() => addRecentlyViewedShallow(product)} onMouseEnter={warm} onFocus={warm} onTouchStart={warm} className="block" aria-label={product.name}>
        <div className="img-panel relative aspect-square overflow-hidden">
          <Image
            src={cover}
            alt={product.name}
            fill
            sizes="(max-width:640px) 50vw, (max-width:1024px) 33vw, 25vw"
            className={`object-contain p-4 transition-transform duration-500 group-hover:scale-105 ${inStock ? '' : 'opacity-50 grayscale'}`}
          />
          {!inStock ? (
            <span className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-slate-900/90 px-3 py-1 text-xs font-semibold text-white">Out of stock</span>
          ) : null}
          {hasDiscount && inStock ? (
            <span className="absolute right-2.5 top-2.5 rounded-md bg-brand px-2 py-1 text-xs font-bold text-brand-foreground shadow">{percent}% off</span>
          ) : null}
          {product.condition === 'UK Used' ? (
            <span className="absolute bottom-2.5 left-2.5 rounded-md bg-slate-900/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">UK Used</span>
          ) : product.condition === 'New' ? (
            <span className="absolute bottom-2.5 left-2.5 rounded-md bg-emerald-600/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">Brand new</span>
          ) : null}
        </div>
      </Link>

      <button
        type="button"
        onClick={wish.toggle}
        disabled={wish.pending}
        aria-label={wish.inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
        aria-pressed={wish.inWishlist}
        className={`absolute left-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-slate-700 shadow transition hover:bg-[#ffffff] hover:text-brand focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100 ${
          wish.inWishlist ? 'md:opacity-100' : ''
        }`}
      >
        <Heart className={`h-[18px] w-[18px] ${wish.inWishlist ? 'fill-brand text-brand' : ''}`} />
      </button>

      <div className="flex flex-1 flex-col gap-2 p-3.5 sm:p-4">
        {category ? <span className="text-xs font-medium text-info">{category}</span> : null}
        <Link href={href} onClick={() => addRecentlyViewedShallow(product)} className="line-clamp-2 min-h-[2.5rem] text-[15px] font-medium leading-snug transition hover:text-brand">
          {product.name}
        </Link>
        <RatingLine product={product} />
        <div className="mt-auto pt-1">
          <PriceLine product={product} />
        </div>
        <button
          type="button"
          onClick={onAdd}
          disabled={!inStock || addToCart.isPending}
          className="mt-1 inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-background text-sm font-semibold transition hover:border-foreground hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:bg-background disabled:hover:text-foreground"
        >
          <ShoppingCart className="h-4 w-4" />
          {!inStock ? 'Sold out' : addToCart.isPending ? 'Adding…' : 'Add to cart'}
        </button>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="skeleton aspect-square rounded-none" />
      <div className="space-y-3 p-4">
        <div className="skeleton h-3 w-1/3" />
        <div className="skeleton h-4 w-full" />
        <div className="skeleton h-4 w-2/3" />
        <div className="skeleton h-5 w-1/2" />
        <div className="skeleton h-10 w-full" />
      </div>
    </div>
  );
}
