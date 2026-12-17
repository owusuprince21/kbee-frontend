'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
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

/**
 * Clean spec text typed in the admin: bullets ("- ", "• ", "* ") are stripped and Markdown
 * tables ("| Display | 15.6-inch |") become "Display: 15.6-inch"; header and divider rows are dropped.
 */
function normalizeSpecLines(lines: string[]): string[] {
  const out: string[] = [];
  let tableRow = 0;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('|')) {
      const cells = line.split('|').map((c) => c.trim()).filter((c, i, a) => !(c === '' && (i === 0 || i === a.length - 1)));
      if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue; // |---|---|
      tableRow += 1;
      const [k, ...rest] = cells;
      const v = rest.join(' / ');
      if (tableRow === 1 && /^(feature|spec|specification|item|component)s?$/i.test(k)) continue; // header row
      if (k && v) out.push(`${k.replace(/\*\*/g, '')}: ${v.replace(/\*\*/g, '')}`);
      else if (k) out.push(k);
      continue;
    }
    tableRow = 0;
    const cleaned = line.replace(/^([-*•]|\d+[.)])\s+/, '').replace(/\*\*/g, '').trim();
    if (cleaned && !/^#+\s*$/.test(cleaned)) out.push(cleaned.replace(/^#+\s*/, ''));
  }
  return out;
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
    return normalizeSpecLines(t.split(/\r?\n/));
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
  const swipeX = useRef(0);
  const buyRef = useRef<HTMLDivElement | null>(null);
  const [showDock, setShowDock] = useState(false);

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

  // Mobile buy dock: only once the main "Add to cart" button has scrolled up out of view
  const hasProduct = Boolean(productQuery.data);
  useEffect(() => {
    const el = buyRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => {
      setShowDock(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [hasProduct, mounted]);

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

  const savings = hasDiscount ? price - finalPrice : 0;
  const categorySlug = (product as any)?.category?.slug as string | undefined;
  const brandLabel = brand && brand !== '—' ? String((product as any).brand_display || brand) : '';
  const highlights = specLines.slice(0, 5);
  const specRows = specLines.map((line) => {
    const i = line.indexOf(':');
    return i > 0 && i < 40 ? { k: line.slice(0, i).trim(), v: line.slice(i + 1).trim() } : { k: '', v: line };
  });
  const maxQty = stockQty > 0 ? stockQty : 99;
  const goReviews = () => {
    setTab('reviews');
    document.getElementById('details')?.scrollIntoView({ behavior: 'smooth' });
  };
  const step = (d: number) => gallery.length > 1 && setActiveIndex((i) => (i + d + gallery.length) % gallery.length);

  const trust = [
    { Icon: Truck, title: 'Nationwide delivery', text: 'Fee calculated at checkout from your region' },
    { Icon: CreditCard, title: 'Secure payment', text: 'Card or mobile money via Paystack' },
    { Icon: ShieldCheck, title: 'Quality checked', text: 'Every item is tested before dispatch' },
    { Icon: RotateCcw, title: 'Easy returns', text: 'See our returns policy for details' },
  ];

  const tabs = [
    ['about', 'Description'],
    ['specs', `Specifications${specLines.length ? ` (${specLines.length})` : ''}`],
    ['reviews', `Reviews${reviewCount ? ` (${reviewCount})` : ''}`],
  ] as const;

  return (
    <div className="bg-section-alt pb-28 md:pb-16">
      <div className="container pt-4 md:pt-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-4 flex min-w-0 items-center gap-1.5 overflow-hidden text-xs text-muted-foreground sm:text-sm">
          <Link href="/" className="shrink-0 hover:text-foreground">Home</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          <Link href="/shop" className="shrink-0 hover:text-foreground">Shop</Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          {categorySlug ? (
            <>
              <Link href={`/category/${categorySlug}`} className="shrink-0 hover:text-foreground">{categoryName}</Link>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            </>
          ) : null}
          <span className="truncate text-foreground">{product.name}</span>
        </nav>

        <div className="grid gap-5 lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* ───────── Gallery ───────── */}
          <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-7">
            <div className="rounded-2xl border border-border bg-card p-2 sm:p-3">
              <div className="flex gap-3">
                {gallery.length > 1 ? (
                  <div className="no-scrollbar hidden max-h-[520px] w-20 shrink-0 flex-col gap-2 overflow-y-auto lg:flex">
                    {gallery.map((src, i) => (
                      <button
                        key={src + i}
                        type="button"
                        onClick={() => setActiveIndex(i)}
                        onMouseEnter={() => setActiveIndex(i)}
                        aria-label={`Show image ${i + 1}`}
                        aria-current={i === activeIndex}
                        className={`img-panel relative aspect-square w-full shrink-0 overflow-hidden rounded-lg transition ${i === activeIndex ? 'ring-2 ring-brand' : 'ring-1 ring-border hover:ring-foreground/30'}`}
                      >
                        <Image src={src} alt="" fill sizes="80px" className="object-contain p-1.5" />
                      </button>
                    ))}
                  </div>
                ) : null}

                <div className="relative min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={openGallery}
                    onTouchStart={(e) => (swipeX.current = e.touches[0].clientX)}
                    onTouchEnd={(e) => {
                      const dx = e.changedTouches[0].clientX - swipeX.current;
                      if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
                    }}
                    className="img-panel group relative block aspect-square w-full overflow-hidden rounded-xl lg:aspect-[5/4]"
                    aria-label="Open image viewer"
                  >
                    <Image src={displayedCover} alt={product.name} fill priority loading="eager" className="object-contain p-5 transition-transform duration-500 group-hover:scale-[1.04] sm:p-8" sizes="(max-width:1024px) 100vw, 55vw" />
                    <span className="absolute bottom-3 right-3 hidden items-center gap-1.5 rounded-full bg-[#0b0b0c]/75 px-3 py-1.5 text-xs font-medium text-white opacity-0 transition group-hover:opacity-100 sm:inline-flex">
                      <ImageIcon className="h-3.5 w-3.5" /> Click to enlarge
                    </span>
                  </button>

                  <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
                    {!inStock ? <span className="rounded-md bg-[#0b0b0c] px-2.5 py-1 text-xs font-bold text-white">Out of stock</span> : null}
                    {hasDiscount && inStock ? <span className="rounded-md bg-brand px-2.5 py-1 text-xs font-bold text-brand-foreground">-{discountPercent}%</span> : null}
                    {product.is_new_arrival ? <span className="rounded-md bg-info px-2.5 py-1 text-xs font-bold text-white">New</span> : null}
                  </div>

                  <button
                    type="button"
                    onClick={wish.toggle}
                    disabled={wish.pending}
                    aria-pressed={wish.inWishlist}
                    aria-label={wish.inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                    className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full border border-border bg-card shadow-sm transition hover:border-brand"
                  >
                    <Heart className={`h-5 w-5 ${wish.inWishlist ? 'fill-brand text-brand-ink' : ''}`} />
                  </button>

                  {gallery.length > 1 ? (
                    <>
                      <button type="button" onClick={() => step(-1)} aria-label="Previous image" className="absolute left-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-border bg-card/90 shadow-sm transition hover:bg-brand hover:text-brand-foreground sm:grid">
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button type="button" onClick={() => step(1)} aria-label="Next image" className="absolute right-2 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-border bg-card/90 shadow-sm transition hover:bg-brand hover:text-brand-foreground sm:grid">
                        <ChevronRight className="h-5 w-5" />
                      </button>
                      <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 lg:hidden">
                        {gallery.map((_, i) => (
                          <span key={i} className={`h-1.5 rounded-full transition-all ${i === activeIndex ? 'w-5 bg-[#0b0b0c]' : 'w-1.5 bg-foreground/25'}`} />
                        ))}
                      </div>
                    </>
                  ) : null}
                </div>
              </div>

              {gallery.length > 1 ? (
                <div className="mt-2 lg:hidden">
                  <GalleryCarousel images={gallery} activeIndex={activeIndex} onSelect={setActiveIndex} />
                </div>
              ) : null}
            </div>
          </div>

          {/* ───────── Purchase panel ───────── */}
          <div className="min-w-0 lg:col-span-5">
            <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {brandLabel ? <span className="font-semibold uppercase tracking-wider text-muted-foreground">{brandLabel}</span> : null}
                {brandLabel ? <span className="h-3 w-px bg-border" aria-hidden /> : null}
                <Link href={categorySlug ? `/category/${categorySlug}` : '/shop'} className="font-medium text-brand-ink hover:underline">{categoryName}</Link>
                {product.is_best_seller ? <span className="rounded-full bg-brand/15 px-2 py-0.5 font-semibold text-brand-ink">Best seller</span> : null}
              </div>

              <h1 className="mt-2 text-balance text-xl font-bold leading-snug tracking-tight sm:text-2xl lg:text-[1.75rem]">{product.name}</h1>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                {reviewCount && avg != null ? (
                  <button type="button" onClick={goReviews} className="inline-flex items-center gap-1.5 hover:underline">
                    <Stars rating={avg} size={15} />
                    <span className="font-semibold">{avg.toFixed(1)}</span>
                    <span className="text-muted-foreground">({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})</span>
                  </button>
                ) : (
                  <button type="button" onClick={goReviews} className="text-muted-foreground hover:text-foreground hover:underline">No reviews yet</button>
                )}
                {product.condition ? (
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${product.condition === 'New' ? 'bg-emerald-600/10 text-emerald-700' : 'bg-muted text-foreground'}`}>
                    {product.condition === 'New' ? 'Brand new' : product.condition}
                  </span>
                ) : null}
              </div>

              {/* Price */}
              <div className="mt-5 rounded-xl bg-section-alt p-4">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-3xl font-extrabold tracking-tight">{formatGHS(finalPrice)}</span>
                  {hasDiscount ? <span className="text-base text-muted-foreground line-through">{formatGHS(price)}</span> : null}
                </div>
                {hasDiscount ? (
                  <p className="mt-1.5 inline-flex rounded-md bg-brand px-2 py-0.5 text-xs font-bold text-brand-foreground">
                    You save {formatGHS(savings)} ({discountPercent}%)
                  </p>
                ) : null}
                <p className={`mt-3 flex items-center gap-2 text-sm font-medium ${!inStock ? 'text-destructive' : lowStock ? 'text-amber-700' : 'text-success'}`}>
                  <span className={`h-2 w-2 rounded-full ${!inStock ? 'bg-destructive' : lowStock ? 'bg-amber-500' : 'bg-success'}`} />
                  {!inStock ? 'Out of stock' : lowStock ? `Only ${stockQty} left in stock` : 'In stock, ready to ship'}
                </p>
              </div>

              {highlights.length ? (
                <div className="mt-5">
                  <p className="text-sm font-semibold">Key features</p>
                  <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                    {highlights.map((l, i) => (
                      <li key={i} className="flex gap-2">
                        <PackageCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink" />
                        <span className="line-clamp-2">{l}</span>
                      </li>
                    ))}
                  </ul>
                  {specLines.length > highlights.length ? (
                    <button type="button" onClick={() => { setTab('specs'); document.getElementById('details')?.scrollIntoView({ behavior: 'smooth' }); }} className="mt-2 text-sm font-semibold text-brand-ink hover:underline">
                      See all specifications
                    </button>
                  ) : null}
                </div>
              ) : null}

              {/* Quantity + Add to cart */}
              <div className="mt-6 border-t border-border pt-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Quantity</span>
                  {stockQty > 0 && inStock ? <span className="text-xs text-muted-foreground">{stockQty} available</span> : null}
                </div>
                <div ref={buyRef} className="mt-2 flex gap-3">
                  <div className="flex h-12 shrink-0 items-center overflow-hidden rounded-full border border-border" role="group" aria-label="Quantity">
                    <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} disabled={quantity <= 1 || !inStock} className="grid h-full w-11 place-items-center transition hover:bg-muted disabled:opacity-40" aria-label="Decrease quantity">
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center text-base font-semibold" aria-live="polite">{quantity}</span>
                    <button type="button" onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))} disabled={quantity >= maxQty || !inStock} className="grid h-full w-11 place-items-center transition hover:bg-muted disabled:opacity-40" aria-label="Increase quantity">
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={!inStock || addToCart.isPending}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-brand text-base font-bold text-brand-foreground shadow-sm transition hover:brightness-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
                  >
                    <ShoppingCart className="h-5 w-5" />
                    {!inStock ? 'Sold out' : addToCart.isPending ? 'Adding…' : 'Add to cart'}
                  </button>
                </div>
                {inStock && quantity > 1 ? (
                  <p className="mt-2 text-right text-xs text-muted-foreground">Subtotal: <span className="font-semibold text-foreground">{formatGHS(finalPrice * quantity)}</span></p>
                ) : null}

                <div className="mt-3 flex gap-3">
                  <a
                    href={chatLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-disabled={!WHATSAPP_NUMBER}
                    className={`group flex min-h-[3.25rem] min-w-0 flex-1 items-center gap-3 rounded-full bg-[#25D366] py-1.5 pl-1.5 pr-5 text-white shadow-sm shadow-[#25D366]/30 transition hover:bg-[#1ebe5b] hover:shadow-md active:scale-[0.98] ${WHATSAPP_NUMBER ? '' : 'pointer-events-none opacity-50'}`}
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-[#25D366] transition group-hover:scale-105">
                      <FaWhatsapp className="text-2xl" />
                    </span>
                    <span className="min-w-0 flex-1 text-left leading-tight">
                      <span className="block text-sm font-bold">Ask on WhatsApp</span>
                      <span className="block truncate text-[11px] text-white/85">Questions, stock or delivery? We reply fast</span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 opacity-80 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                  <button
                    type="button"
                    onClick={wish.toggle}
                    disabled={wish.pending}
                    aria-pressed={wish.inWishlist}
                    aria-label={wish.inWishlist ? 'Remove from wishlist' : 'Save to wishlist'}
                    title={wish.inWishlist ? 'Saved to wishlist' : 'Save to wishlist'}
                    className="grid h-[3.25rem] w-[3.25rem] shrink-0 place-items-center rounded-full border border-border transition hover:border-foreground"
                  >
                    <Heart className={`h-5 w-5 ${wish.inWishlist ? 'fill-brand text-brand-ink' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Trust */}
              <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border pt-5">
                {trust.map(({ Icon, title, text }) => (
                  <li key={title} className="flex gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/15">
                      <Icon className="h-4 w-4 text-brand-ink" />
                    </span>
                    <span>
                      <span className="block text-xs font-semibold leading-5">{title}</span>
                      <span className="block text-[11px] leading-4 text-muted-foreground">{text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* ───────── Details tabs ───────── */}
        <section id="details" className="mt-8 scroll-mt-24 rounded-2xl border border-border bg-card">
          <div role="tablist" className="no-scrollbar flex gap-1 overflow-x-auto border-b border-border px-2 sm:px-4">
            {tabs.map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`-mb-px shrink-0 border-b-2 px-3 py-4 text-sm font-semibold transition sm:text-base ${tab === id ? 'border-brand text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
                {label}
              </button>
            ))}
          </div>

          <div className="p-4 sm:p-6 lg:p-8">
            {tab === 'about' ? (
              <div className="max-w-3xl text-sm leading-7 text-muted-foreground sm:text-base">
                {desc ? <p className="whitespace-pre-line">{desc}</p> : <p>No description provided yet.</p>}
              </div>
            ) : null}

            {tab === 'specs' ? (
              specRows.length ? (
                <div className="overflow-hidden rounded-xl border border-border">
                  <table className="w-full text-sm">
                    <tbody>
                      {specRows.map((r, i) => (
                        <tr key={i} className="border-b border-border last:border-0 odd:bg-section-alt">
                          {r.k ? (
                            <>
                              <th scope="row" className="w-2/5 px-4 py-3 text-left align-top font-medium text-muted-foreground sm:w-1/3">{r.k}</th>
                              <td className="px-4 py-3 align-top">{r.v}</td>
                            </>
                          ) : (
                            <td colSpan={2} className="px-4 py-3">{r.v}</td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-muted-foreground">No specifications provided yet.</p>
              )
            ) : null}

            {tab === 'reviews' ? (
              <div id="reviews" className="grid gap-8 lg:grid-cols-[260px_1fr]">
                <div className="rounded-xl bg-section-alt p-5 text-center">
                  <p className="text-4xl font-extrabold">{avg != null && reviewCount ? avg.toFixed(1) : '–'}</p>
                  <div className="mt-1 flex justify-center"><Stars rating={avg ?? 0} size={18} /></div>
                  <p className="mt-1 text-sm text-muted-foreground">{reviewCount ? `${reviewCount} ${reviewCount === 1 ? 'review' : 'reviews'}` : 'No reviews yet'}</p>
                  <p className="mt-3 text-xs text-muted-foreground">Only verified buyers can leave a review.</p>
                </div>
                <ReviewForm productId={product.id} />
              </div>
            ) : null}
          </div>
        </section>

        {related.length ? (
          <section className="mt-10">
            <div className="mb-5 flex items-end justify-between gap-4">
              <h2 className="section-title">You may also like</h2>
              <Link href={categorySlug ? `/category/${categorySlug}` : '/shop'} className="text-sm font-semibold text-foreground/80 hover:text-brand-ink">
                View all →
              </Link>
            </div>
            <Carousel opts={{ align: 'start', loop: related.length > 5 }} className="px-1">
              <CarouselContent className="-ml-3 pb-3">
                {related.map((item) => (
                  <CarouselItem key={item.id} className="basis-[48%] pl-3 sm:basis-1/3 md:basis-1/4 lg:basis-1/5">
                    <ProductCard product={item} />
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious className="left-1 hidden border-border bg-card shadow-sm hover:bg-muted sm:inline-flex" />
              <CarouselNext className="right-1 hidden border-border bg-card shadow-sm hover:bg-muted sm:inline-flex" />
            </Carousel>
          </section>
        ) : null}
      </div>

      {/* Sticky buy bar on phones, above the bottom tab bar */}
      <div
        data-buy-dock={showDock ? 'open' : 'closed'}
        aria-hidden={!showDock}
        className={`fixed inset-x-0 bottom-[calc(3.6rem+env(safe-area-inset-bottom))] z-30 border-t border-border bg-background/95 px-4 py-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] backdrop-blur transition-all duration-300 md:hidden ${
          showDock ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-lg font-extrabold leading-tight">{formatGHS(finalPrice * (inStock ? quantity : 1))}</p>
            <p className="truncate text-[11px] text-muted-foreground">{inStock ? (quantity > 1 ? `${quantity} × ${formatGHS(finalPrice)}` : hasDiscount ? `Save ${discountPercent}%` : 'In stock') : 'Out of stock'}</p>
          </div>
          <a href={chatLink} target="_blank" rel="noopener noreferrer" tabIndex={showDock ? 0 : -1} aria-label="Ask on WhatsApp" className={`grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#25D366] text-white ${WHATSAPP_NUMBER ? '' : 'hidden'}`}>
            <FaWhatsapp className="text-xl" />
          </a>
          <button type="button" tabIndex={showDock ? 0 : -1} onClick={handleAddToCart} disabled={!inStock || addToCart.isPending} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-bold text-brand-foreground disabled:bg-muted disabled:text-muted-foreground">
            <ShoppingCart className="h-4 w-4" />
            {!inStock ? 'Sold out' : addToCart.isPending ? 'Adding…' : 'Add to cart'}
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
