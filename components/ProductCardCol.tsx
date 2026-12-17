'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Heart, ShoppingCart } from 'lucide-react';
import { toast } from 'sonner';

import type { Product } from '@/lib/types';
import { PriceLine, RatingLine, getApiMessage } from '@/components/ProductCard';
import { addRecentlyViewedShallow } from '@/lib/recentlyViewed';
import { useAddToCartMutation } from '@/lib/api/commerce';
import { productCategoryName, productCover, productInStock, productPrice } from '@/lib/productView';
import { useWishlistToggle } from '@/hooks/useWishlistToggle';

/** Horizontal product card for the shop's list view. */
export default function ProductCardCol({ product }: { product: Product }) {
  const addToCart = useAddToCartMutation();
  const wish = useWishlistToggle(product);
  const href = `/product/${product.slug || product.id}`;
  const inStock = productInStock(product);
  const { hasDiscount, percent } = productPrice(product);
  const category = productCategoryName(product);

  const onAdd = async () => {
    try {
      await addToCart.mutateAsync({ productId: product.id, quantity: 1 });
      toast.success(`${product.name} added to cart`);
    } catch (err) {
      toast.error(getApiMessage(err, 'Could not add to cart.'));
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition hover:border-foreground/20 hover:shadow-lg sm:flex-row">
      <Link href={href} onClick={() => addRecentlyViewedShallow(product)} className="img-panel relative block aspect-[4/3] shrink-0 sm:aspect-auto sm:w-56 md:w-64">
        <Image src={productCover(product)} alt={product.name} fill sizes="(max-width:640px) 100vw, 256px" className="object-contain p-4 transition-transform duration-500 group-hover:scale-105" />
        {hasDiscount && inStock ? <span className="absolute right-2.5 top-2.5 rounded-md bg-brand px-2 py-1 text-xs font-bold text-brand-foreground">{percent}% off</span> : null}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        {category ? <span className="text-xs font-medium text-info">{category}</span> : null}
        <Link href={href} className="text-lg font-semibold leading-snug hover:text-brand-ink">
          {product.name}
        </Link>
        <RatingLine product={product} size={14} />
        {product.description ? <p className="line-clamp-2 text-sm text-muted-foreground">{product.description}</p> : null}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
          <PriceLine product={product} size="lg" />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={wish.toggle}
              disabled={wish.pending}
              aria-label={wish.inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              className="grid h-10 w-10 place-items-center rounded-lg border border-border transition hover:border-brand hover:text-brand-ink"
            >
              <Heart className={`h-[18px] w-[18px] ${wish.inWishlist ? 'fill-brand text-brand-ink' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onAdd}
              disabled={!inStock || addToCart.isPending}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-foreground px-5 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-50"
            >
              <ShoppingCart className="h-4 w-4" />
              {inStock ? (addToCart.isPending ? 'Adding…' : 'Add to cart') : 'Sold out'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
