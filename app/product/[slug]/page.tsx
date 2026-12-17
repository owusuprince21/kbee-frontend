'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  X,
  Image as ImageIcon,
  Heart,
  Minus,
  PackageCheck,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Truck,
  CreditCard,
  ArrowRight,
} from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import { toast } from 'sonner';

import Stars from '@/components/Stars';
import { useWishlistToggle } from '@/hooks/useWishlistToggle';
import { productCategoryName } from '@/lib/productView';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';

import type { Product } from '@/lib/types';
import { getProduct, listProducts } from '@/lib/api/products';
import { useAddToCartMutation } from '@/lib/api/commerce';
import { http } from '@/lib/api/http';
import { formatGHS } from '@/lib/currencyformat';
import { addRecentlyViewed } from '@/lib/recentlyViewed';
import ProductCard from '@/components/ProductCard';
import ReviewForm from '@/components/reviews/ReviewForm';

function normalizeUrl(u?: string | null) {
  if (!u) return undefined;
  return u.startsWith('http://') ? u.replace(/^http:\/\//, 'https://') : u;
}

function sameProduct(product: Product, idOrSlug?: string) {
  if (!idOrSlug) return false;
  return String(product.slug || '') === idOrSlug || String(product.id) === idOrSlug;
}

function findProductInValue(value: unknown, idOrSlug?: string): Product | undefined {
  if (!value || !idOrSlug) return undefined;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findProductInValue(item, idOrSlug);
      if (found) return found;
    }
    return undefined;
  }
  if (typeof value !== 'object') return undefined;
  const record = value as any;
  if (record.id && sameProduct(record as Product, idOrSlug)) return record as Product;
  return (
    findProductInValue(record.results, idOrSlug) ||
    findProductInValue(record.heroProducts, idOrSlug) ||
    findProductInValue(record.newArrivals, idOrSlug) ||
    findProductInValue(record.bestSelling, idOrSlug) ||
    findProductInValue(record.products, idOrSlug)
  );
}

function humanizeKey(k: string) {
  return k.replace(/[_-]+/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
}

function getSpecLines(raw: unknown): string[] {
  const val: any = raw;
  if (val == null) return [];

  if (typeof val === 'string') {
    const t = val.trim();
    if (!t) return [];
    try {
      const parsed = JSON.parse(t);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
      if (parsed && typeof parsed === 'object') {
        return Object.entries(parsed).map(([k, v]) => `${humanizeKey(k)}: ${String(v)}`);
      }
    } catch {
      // ignore
    }
    return t
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  if (typeof val === 'object') {
    return Object.entries(val).map(([k, v]) => `${humanizeKey(k)}: ${String(v)}`);
  }

  return [];
}

/** Simple, light gallery carousel (no extra deps). */
function GalleryCarousel({
  images,
  activeIndex,
  onSelect,
}: {
  images: string[];
  activeIndex: number;
  onSelect: (i: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const scrollByThumbs = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const delta = Math.round(el.clientWidth * 0.8) * dir;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  if (images.length <= 1) return null;

  return (
    <div className="relative">
      {images.length > 5 && (
        <>
          <button
            type="button"
            onClick={() => scrollByThumbs(-1)}
            aria-label="Scroll thumbnails left"
            className="absolute left-0 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow ring-1 ring-black/5 hover:bg-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByThumbs(1)}
            aria-label="Scroll thumbnails right"
            className="absolute right-0 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow ring-1 ring-black/5 hover:bg-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      <div ref={trackRef} className="no-scrollbar flex gap-2 overflow-x-auto px-8 pb-1">
        {images.map((src, i) => {
          const selected = i === activeIndex;
          return (
            <button
              key={src + i}
              type="button"
              onClick={() => onSelect(i)}
              className={[
                'relative shrink-0 overflow-hidden rounded-lg transition',
                selected ? 'ring-2 ring-brand' : 'ring-1 ring-border hover:ring-brand/50',
                'h-14 w-14 sm:h-16 sm:w-16',
              ].join(' ')}
              aria-label={`Select image ${i + 1}`}
            >
              <Image
                src={src}
                alt={`Thumb ${i + 1}`}
                fill
                sizes="(max-width: 640px) 56px, 64px"
                className="img-panel object-contain p-1"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ZoomableLightboxImage({ src, alt }: { src: string; alt: string }) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const pos = useRef({ x: 0, y: 0 });
  const last = useRef({ x: 0, y: 0 });
  const dragging = useRef(false);

  const resetPan = () => {
    pos.current = { x: 0, y: 0 };
    wrapRef.current?.style.setProperty('--tx', '0px');
    wrapRef.current?.style.setProperty('--ty', '0px');
  };

  const toggleZoom = () => {
    setZoom((z) => {
      const nz = z === 1 ? 2 : 1;
      if (nz === 1) resetPan();
      return nz;
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (zoom === 1) return;
    dragging.current = true;
    last.current = { x: e.clientX, y: e.clientY };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging.current || zoom === 1) return;
    const dx = e.clientX - last.current.x;
    const dy = e.clientY - last.current.y;
    last.current = { x: e.clientX, y: e.clientY };
    pos.current = { x: pos.current.x + dx, y: pos.current.y + dy };
    wrapRef.current?.style.setProperty('--tx', `${pos.current.x}px`);
    wrapRef.current?.style.setProperty('--ty', `${pos.current.y}px`);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    dragging.current = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  return (
    <div ref={wrapRef} className="relative h-full w-full overflow-hidden touch-pan-y">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        onClick={toggleZoom}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="h-full w-full select-none object-contain bg-black"
        style={{
          transform: `translate(var(--tx, 0px), var(--ty, 0px)) scale(${zoom})`,
          transition: dragging.current ? 'none' : 'transform 160ms ease',
          touchAction: zoom === 1 ? 'manipulation' : 'none',
          userSelect: 'none',
        }}
        draggable={false}
      />
      <div className="pointer-events-none absolute right-3 top-3 rounded bg-black/50 px-2 py-1 text-xs text-white">
        {zoom === 1 ? 'Tap/Click to zoom' : 'Drag to pan · Tap to reset'}
      </div>
    </div>
  );
}

const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').replace(/[^\d]/g, '');

export default function ProductDetailPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params?.slug as string | undefined;
  const queryClient = useQueryClient();

  const [mounted, setMounted] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [tab, setTab] = useState<'about' | 'specs' | 'reviews'>('about');
  const [descOpen, setDescOpen] = useState(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [displayedCover, setDisplayedCover] = useState('/placeholder.jpg');

  const [openLightbox, setOpenLightbox] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const addToCart = useAddToCartMutation();

  useEffect(() => {
    setMounted(true);
  }, []);

  const productQuery = useQuery({
    queryKey: ['product', slug],
    queryFn: () => getProduct(slug as string),
    enabled: Boolean(slug),
    staleTime: 0,
    gcTime: 1000 * 60 * 60 * 6,
    refetchOnMount: true,
    placeholderData: () => {
      const cachedProduct = queryClient.getQueryData<Product>(['product', slug]);
      if (cachedProduct) return cachedProduct;
      const publicQueries = queryClient.getQueriesData({ queryKey: ['home'] });
      for (const [, data] of publicQueries) {
        const found = findProductInValue(data, slug);
        if (found) return found;
      }
      const productLists = queryClient.getQueriesData({ queryKey: ['products'] });
      for (const [, data] of productLists) {
        const found = findProductInValue(data, slug);
        if (found) return found;
      }
      return undefined;
    },
  });

  const product = productQuery.data ?? null;
  const brandSlug = String((product as any)?.brand || '').trim();

  const relatedQuery = useQuery({
    queryKey: ['related-products', slug, product?.id],
    queryFn: async () => {
      const rows = await http<Product[]>(`/products/${encodeURIComponent(product?.slug || String(product?.id))}/related/`).catch(() => [] as Product[]);
      if (rows?.length) return rows;
      if (!brandSlug) return [];
      const data = await listProducts({ brand: brandSlug, page_size: 16, ordering: '-updated_at' });
      const list = Array.isArray((data as any)?.results) ? (data as any).results : [];
      return list.filter((item: Product) => item.id !== product?.id);
    },
    enabled: Boolean(product?.id),
    staleTime: 30_000,
    gcTime: 1000 * 60 * 60 * 6,
  });
  const related: Product[] = relatedQuery.data ?? [];

  useEffect(() => {
    if (productQuery.isError) {
      toast.error((productQuery.error as any)?.message || 'Failed to load product');
      router.push('/shop');
    }
  }, [productQuery.error, productQuery.isError, router]);

  useEffect(() => {
    if (!product) return;
    setQuantity(1);
    setActiveIndex(0);
    setLightboxIndex(0);
    addRecentlyViewed(product);
  }, [product?.id]);

  const gallery = useMemo(() => {
    if (!product) return [];
    const main =
      normalizeUrl((product as any).main_image_url) ||
      normalizeUrl((product as any).main_image);

    const extra =
      Array.isArray((product as any).gallery_images) && (product as any).gallery_images.length > 0
        ? (product as any).gallery_images.map((g: any) => normalizeUrl(g?.image_url ?? g?.image)).filter(Boolean)
        : Array.isArray((product as any).images)
          ? (product as any).images.map((im: any) => normalizeUrl(im?.image)).filter(Boolean)
          : [];

    const combined = [main, ...extra].filter(Boolean) as string[];
    return Array.from(new Set(combined));
  }, [product]);

  const cover = gallery[activeIndex] || '/placeholder.jpg';

  useEffect(() => {
    if (activeIndex >= gallery.length) setActiveIndex(0);
  }, [activeIndex, gallery.length]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    gallery.forEach((src) => {
      const img = new window.Image();
      img.decoding = 'async';
      img.src = src;
    });
  }, [gallery]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      setDisplayedCover(cover);
      return;
    }
    let cancelled = false;
    const img = new window.Image();
    img.decoding = 'async';
    img.onload = () => {
      if (!cancelled) setDisplayedCover(cover);
    };
    img.onerror = () => {
      if (!cancelled) setDisplayedCover(cover);
    };
    img.src = cover;
    if (img.complete) setDisplayedCover(cover);
    return () => {
      cancelled = true;
    };
  }, [cover]);

  const price = Number(product?.price || 0);
  const discount = product?.discount_price != null ? Number(product.discount_price) : null;

  const hasDiscount = discount !== null && discount < price;
  const finalPrice = hasDiscount ? discount! : price;
  const discountPercent = hasDiscount ? Math.round(((price - discount!) / price) * 100) : 0;

  const inStock =
    product?.is_in_stock ??
    (typeof product?.stock_quantity === 'number' ? product.stock_quantity > 0 : true);

  const brand = (product as any)?.brand?.name ?? (product as any)?.brand ?? '—';
  const categoryName = product ? productCategoryName(product as any) || 'Products' : 'Products';
  const stockQty = Number((product as any)?.stock_quantity ?? 0);

  const specsRaw =
    (product as any)?.specifications ??
    (product as any)?.specs ??
    (product as any)?.details;

  const specLines = useMemo(() => getSpecLines(specsRaw), [specsRaw]);

  // WhatsApp message now includes specifications (limited for link length)
  const chatLink = useMemo(() => {
    if (!product) return '#';

    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}/product/${product.slug || product.id}`
        : '';

    const maxSpecs = 50;
    const specsText =
      specLines.length > 0
        ? `\n\nSpecifications:\n${specLines
            .slice(0, maxSpecs)
            .map((s) => `• ${s}`)
            .join('\n')}${specLines.length > maxSpecs ? `\n…+${specLines.length - maxSpecs} more` : ''}`
        : '';

    const msg =
      `Hello Kbee, I'm interested in:\n` +
      `${product.name}\n` +
      `Price: ${formatGHS(finalPrice)}` +
      `${specsText}\n\n` +
      `Link: ${url}`;

    return WHATSAPP_NUMBER
      ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`
      : '#';
  }, [product, finalPrice, specLines]);

  const handleAddToCart = async () => {
    if (!product || !inStock) return;
    try {
      await addToCart.mutateAsync({ productId: product.id, quantity });
      toast.success('Added to cart.');
    } catch (err: any) {
      toast.error(err?.data?.detail || 'Could not add to cart.');
    }
  };

  const handleBuyNow = async () => {
    if (!product || !inStock) return;
    try {
      await addToCart.mutateAsync({ productId: product.id, quantity });
      router.push('/cart');
    } catch (err: any) {
      toast.error(err?.data?.detail || 'Could not add to cart.');
    }
  };

  const wish = useWishlistToggle(product);

  useEffect(() => {
    if (!openLightbox) return;

    const onKey = (e: KeyboardEvent) => {
      if (!gallery.length) return;
      if (e.key === 'ArrowRight') setLightboxIndex((i) => (i + 1) % gallery.length);
      if (e.key === 'ArrowLeft') setLightboxIndex((i) => (i - 1 + gallery.length) % gallery.length);
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openLightbox, gallery.length]);

  if (!mounted || (productQuery.isLoading && !product)) {
    return (
      <div className="container py-10">
        <div className="skeleton mb-6 h-5 w-64" />
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="skeleton aspect-square w-full" />
          <div className="space-y-4">
            <div className="skeleton h-6 w-24" />
            <div className="skeleton h-10 w-3/4" />
            <div className="skeleton h-5 w-1/3" />
            <div className="skeleton h-28 w-full" />
            <div className="skeleton h-14 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const reviewCount = Number(product.review_count || 0);
  const avg = product.average_rating;
  const lowStock = inStock && stockQty > 0 && stockQty <= 5;
  const desc = (product.description || '').trim();
  const longDesc = desc.length > 220;
  const openGallery = () => {
    setLightboxIndex(activeIndex);
    setOpenLightbox(true);
  };

  const trust = [
    { Icon: Truck, title: 'Delivery', text: 'Shipping fee is calculated at checkout from your region and town.' },
    { Icon: CreditCard, title: 'Secure payment', text: 'Pay online with card or mobile money through Paystack.' },
    { Icon: ShieldCheck, title: 'Checked item', text: 'Products are reviewed before dispatch for accurate condition and quality.' },
    { Icon: RotateCcw, title: 'Support', text: 'Contact support with your order code if you need help after purchase.' },
  ];

  return (
    <div className="container pb-28 pt-6 md:pb-12 md:pt-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/shop" className="hover:text-foreground">Shop</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        {(product as any)?.category?.slug ? (
          <>
            <Link href={`/category/${(product as any).category.slug}`} className="hover:text-foreground">{categoryName}</Link>
            <ChevronRight className="h-3.5 w-3.5" />
          </>
        ) : null}
        <span className="line-clamp-1 text-foreground">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12 lg:items-start">
        {/* LEFT: gallery */}
        <div className="lg:sticky lg:top-28">
          <button type="button" onClick={openGallery} className="img-panel group relative block w-full overflow-hidden rounded-2xl" aria-label="Open image viewer">
            <div className="relative aspect-square">
              <Image src={displayedCover} alt={product.name} fill priority loading="eager" className="object-contain p-6 transition-transform duration-500 group-hover:scale-105" sizes="(max-width:1024px) 100vw, 50vw" />
            </div>
            {!inStock ? (
              <span className="absolute left-3 top-3 rounded-full bg-slate-900/90 px-3 py-1 text-xs font-bold text-white">Out of stock</span>
            ) : hasDiscount ? (
              <span className="absolute right-3 top-3 rounded-md bg-brand px-2.5 py-1 text-sm font-bold text-brand-foreground shadow">{discountPercent}% off</span>
            ) : null}
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-white opacity-0 transition group-hover:opacity-100">
              <ImageIcon className="h-3.5 w-3.5" /> Click to zoom
            </span>
          </button>
          <div className="mt-3">
            <GalleryCarousel images={gallery} activeIndex={activeIndex} onSelect={setActiveIndex} />
          </div>
        </div>

        {/* RIGHT: details */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={(product as any)?.category?.slug ? `/category/${(product as any).category.slug}` : '/shop'} className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {categoryName}
            </Link>
            {product.condition === 'UK Used' ? <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">UK used</span> : product.condition === 'New' ? <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">Brand new</span> : null}
            {product.is_best_seller ? <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">Best seller</span> : null}
            {product.is_new_arrival ? <span className="rounded-full bg-info/15 px-3 py-1 text-xs font-semibold text-info">New arrival</span> : null}
          </div>

          <h1 className="mt-3 text-balance text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-4xl">{product.name}</h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            {reviewCount && avg != null ? (
              <>
                <span className="font-semibold">{avg.toFixed(1)}</span>
                <Stars rating={avg} size={16} />
                <span className="h-4 w-px bg-border" aria-hidden="true" />
                <button type="button" onClick={() => { setTab('reviews'); document.getElementById('details')?.scrollIntoView({ behavior: 'smooth' }); }} className="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
                  {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => { setTab('reviews'); document.getElementById('details')?.scrollIntoView({ behavior: 'smooth' }); }} className="text-muted-foreground hover:text-foreground">
                No reviews yet. Be the first to review
              </button>
            )}
            {brand && brand !== '—' ? <span className="text-muted-foreground">Brand: <span className="font-medium text-foreground capitalize">{(product as any).brand_display || brand}</span></span> : null}
          </div>

          {desc ? (
            <div className="mt-5 text-sm leading-7 text-muted-foreground">
              <p className={descOpen || !longDesc ? '' : 'line-clamp-3'}>{desc}</p>
              {longDesc ? (
                <button type="button" onClick={() => setDescOpen((v) => !v)} className="mt-1 font-medium text-info hover:underline">
                  {descOpen ? 'show less' : 'show more'}
                </button>
              ) : null}
            </div>
          ) : null}

          <p className={`mt-5 text-sm font-medium ${!inStock ? 'text-destructive' : lowStock ? 'text-amber-600 dark:text-amber-400' : 'text-success'}`}>
            {!inStock ? 'Currently out of stock' : lowStock ? `Only ${stockQty} left in stock. Order soon` : stockQty > 0 ? `In stock (${stockQty} available)` : 'In stock'}
          </p>

          {/* Price + quantity */}
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <div className="flex items-baseline gap-3">
              {hasDiscount ? <span className="text-lg text-muted-foreground line-through">{formatGHS(price)}</span> : null}
              <span className="rounded-lg border-2 border-success/60 bg-success/10 px-4 py-2 text-2xl font-bold text-success sm:text-3xl">{formatGHS(finalPrice)}</span>
            </div>
            <div className="flex items-center overflow-hidden rounded-lg border border-border bg-card" role="group" aria-label="Quantity">
              <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1} className="grid h-12 w-12 place-items-center transition hover:bg-muted disabled:opacity-40" aria-label="Decrease quantity">
                <Minus className="h-4 w-4" />
              </button>
              <span className="grid h-12 min-w-12 place-items-center border-x border-border px-3 text-base font-semibold" aria-live="polite">{quantity}</span>
              <button type="button" onClick={() => setQuantity((q) => Math.min(stockQty > 0 ? stockQty : 99, q + 1))} disabled={stockQty > 0 && quantity >= stockQty} className="grid h-12 w-12 place-items-center transition hover:bg-muted disabled:opacity-40" aria-label="Increase quantity">
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={handleAddToCart} disabled={!inStock || addToCart.isPending} className="inline-flex h-14 items-center justify-center gap-3 rounded-full bg-foreground text-base font-semibold text-background shadow transition hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50">
              <ShoppingCart className="h-5 w-5" />
              {addToCart.isPending ? 'Adding…' : 'Add to cart'}
            </button>
            <button type="button" onClick={handleBuyNow} disabled={!inStock || addToCart.isPending} className="inline-flex h-14 items-center justify-center gap-3 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 text-base font-semibold text-white shadow transition hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50">
              <ArrowRight className="h-5 w-5" />
              Buy now
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={wish.toggle} disabled={wish.pending} aria-pressed={wish.inWishlist} className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold transition hover:border-brand hover:text-brand">
              <Heart className={`h-4 w-4 ${wish.inWishlist ? 'fill-brand text-brand' : ''}`} />
              {wish.inWishlist ? 'Saved to wishlist' : 'Add to wishlist'}
            </button>
            <a href={chatLink} target="_blank" rel="noopener noreferrer" aria-disabled={!WHATSAPP_NUMBER} className={`inline-flex h-11 items-center gap-2 rounded-full bg-green-600 px-5 text-sm font-semibold text-white transition hover:bg-green-700 ${WHATSAPP_NUMBER ? '' : 'pointer-events-none opacity-50'}`}>
              <FaWhatsapp className="text-lg" />
              Ask a question
            </a>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {trust.map(({ Icon, title, text }) => (
              <div key={title} className="flex gap-3 rounded-xl border border-border bg-card p-4">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <section id="details" className="mt-14 scroll-mt-28">
        <div role="tablist" className="flex gap-6 border-b border-border">
          {([
            ['about', 'About this item'],
            ['specs', `Specifications${specLines.length ? ` (${specLines.length})` : ''}`],
            ['reviews', `Reviews${reviewCount ? ` (${reviewCount})` : ''}`],
          ] as const).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`-mb-px border-b-2 pb-3 text-sm font-semibold transition sm:text-base ${tab === id ? 'border-brand text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="py-6">
          {tab === 'about' ? (
            <div className="max-w-3xl space-y-4 text-sm leading-7 text-muted-foreground sm:text-base">
              {desc ? <p className="whitespace-pre-line">{desc}</p> : <p>No description provided yet.</p>}
              {specLines.length ? (
                <ul className="list-disc space-y-1.5 pl-5">
                  {specLines.slice(0, 6).map((l, i) => <li key={i}>{l}</li>)}
                </ul>
              ) : null}
            </div>
          ) : null}

          {tab === 'specs' ? (
            specLines.length ? (
              <ul className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
                {specLines.map((line, i) => (
                  <li key={i} className="flex gap-3 border-b border-border/60 pb-3 leading-6">
                    <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">No specifications provided yet.</p>
            )
          ) : null}

          {tab === 'reviews' ? (
            <div id="reviews">
              <p className="mb-4 text-sm text-muted-foreground">Reviews are available only to customers who purchased this product.</p>
              <ReviewForm productId={product.id} />
            </div>
          ) : null}
        </div>
      </section>

      {related.length ? (
        <section className="mt-12">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="section-title">Related Products</h2>
            <Link href={(product as any)?.category?.slug ? `/category/${(product as any).category.slug}` : '/shop'} className="text-sm font-semibold text-foreground/80 hover:text-brand">
              View all →
            </Link>
          </div>
          <Carousel opts={{ align: 'start', loop: related.length > 4 }} className="px-1">
            <CarouselContent className="-ml-3 pb-3 sm:-ml-4">
              {related.map((item) => (
                <CarouselItem key={item.id} className="basis-[70%] pl-3 min-[430px]:basis-[52%] sm:basis-1/2 sm:pl-4 md:basis-1/3 lg:basis-1/4">
                  <ProductCard product={item} />
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="left-1 hidden border-border bg-card shadow-sm hover:bg-muted sm:inline-flex" />
            <CarouselNext className="right-1 hidden border-border bg-card shadow-sm hover:bg-muted sm:inline-flex" />
          </Carousel>
        </section>
      ) : null}

      {/* Sticky buy bar on phones, above the bottom tab bar */}
      <div className="fixed inset-x-0 bottom-[calc(3.6rem+env(safe-area-inset-bottom))] z-30 border-t border-border bg-background/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-muted-foreground">{product.name}</p>
            <p className="text-lg font-bold text-success">{formatGHS(finalPrice)}</p>
          </div>
          <button type="button" onClick={handleAddToCart} disabled={!inStock || addToCart.isPending} className="inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-6 text-sm font-semibold text-background disabled:opacity-50">
            <ShoppingCart className="h-4 w-4" />
            {inStock ? 'Add to cart' : 'Sold out'}
          </button>
        </div>
      </div>

      {/* Lightbox */}
      <Dialog open={openLightbox} onOpenChange={setOpenLightbox}>
        <DialogContent
          className="p-0 max-w-[95vw] sm:max-w-[92vw] md:max-w-[900px] lg:max-h-[86vh] overflow-hidden"
        >
          <DialogHeader className="sr-only">
            <DialogTitle>Product Images</DialogTitle>
          </DialogHeader>

          <DialogClose asChild>
            <button
              className="absolute right-3 top-3 z-50 rounded-full bg-white/80 p-2 shadow hover:bg-white focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              aria-label="Close image viewer"
            >
              <X className="h-5 w-5" />
            </button>
          </DialogClose>

          <div className="relative mx-auto aspect-[16/10] w-full bg-black">
            <ZoomableLightboxImage
              src={gallery[lightboxIndex] || '/placeholder.jpg'}
              alt={`Image ${lightboxIndex + 1}`}
            />

            {gallery.length > 1 && (
              <>
                <button
                  onClick={() => setLightboxIndex((i) => (i - 1 + gallery.length) % gallery.length)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 shadow hover:bg-white"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  onClick={() => setLightboxIndex((i) => (i + 1) % gallery.length)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 shadow hover:bg-white"
                  aria-label="Next image"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto bg-card px-3 py-3">
              {gallery.map((src, i) => (
                <button
                  key={src + i}
                  onClick={() => setLightboxIndex(i)}
                  className={[
                    'relative h-14 w-14 shrink-0 overflow-hidden rounded-lg ring-1',
                    i === lightboxIndex ? 'ring-brand' : 'ring-black/10 hover:ring-brand/50',
                  ].join(' ')}
                  aria-label={`Show image ${i + 1}`}
                >
                  <Image
                    src={src}
                    alt={`Thumb ${i + 1}`}
                    fill
                    sizes="56px"
                    className="object-contain bg-slate-50"
                  />
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
