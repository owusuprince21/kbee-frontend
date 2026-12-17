'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, LayoutGrid, List, PackageSearch, RefreshCw, SlidersHorizontal, X } from 'lucide-react';

import ProductCard, { ProductCardSkeleton } from '@/components/ProductCard';
import ProductCardCol from '@/components/ProductCardCol';
import FilterPanel, { type Facets, type Filters } from '@/components/shop/FilterPanel';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useHydrated } from '@/hooks/useHydrated';
import { buildQuery, http, type Paginated } from '@/lib/api/http';
import { listProducts } from '@/lib/api/products';
import type { Product } from '@/lib/types';

const PAGE_SIZE = 12;



const SORTS = [
  { value: 'latest', label: 'Newest first', ordering: '-created_at' },
  { value: 'price_asc', label: 'Price: low to high', ordering: 'effective_price' },
  { value: 'price_desc', label: 'Price: high to low', ordering: '-effective_price' },
  { value: 'rating', label: 'Top rated', ordering: '-avg_rating' },
  { value: 'name', label: 'Name: A to Z', ordering: 'name' },
] as const;

type Props = {
  title: string;
  subtitle?: string;
  /** Locks the listing to one category (category pages). */
  fixedCategory?: string;
  /** Locks the listing to one brand (brand pages). */
  fixedBrand?: string;
  /** Free-text search (search page). */
  search?: string;
  breadcrumbs?: { label: string; href?: string }[];
};

const num = (v: string | null) => {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export default function ShopBrowser({ title, subtitle, fixedCategory, fixedBrand, search, breadcrumbs }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const topRef = useRef<HTMLDivElement>(null);
  const [mobileFilters, setMobileFilters] = useState(false);
  const hydrated = useHydrated();

  const filters: Filters = useMemo(
    () => ({
      category: fixedCategory ?? params.get('category') ?? '',
      brand: fixedBrand ?? params.get('brand') ?? '',
      condition: params.get('condition') ?? '',
      priceMin: num(params.get('price_min')),
      priceMax: num(params.get('price_max')),
      inStock: params.get('in_stock') === '1',
      onSale: params.get('on_sale') === '1',
    }),
    [params, fixedCategory, fixedBrand]
  );
  const sort = SORTS.find((s) => s.value === params.get('sort'))?.value ?? 'latest';
  const view = params.get('view') === 'list' ? 'list' : 'grid';
  const page = Math.max(1, num(params.get('page')) ?? 1);

  const update = useCallback(
    (patch: Record<string, string | number | null | undefined>, opts?: { keepPage?: boolean }) => {
      const next = new URLSearchParams(params.toString());
      Object.entries(patch).forEach(([k, v]) => {
        if (v === null || v === undefined || v === '' || v === 0) next.delete(k);
        else next.set(k, String(v));
      });
      if (!opts?.keepPage) next.delete('page');
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router]
  );

  const onFilterChange = (patch: Partial<Filters>) => {
    const map: Record<string, string | number | null> = {};
    if ('category' in patch && !fixedCategory) map.category = patch.category || null;
    if ('brand' in patch && !fixedBrand) map.brand = patch.brand || null;
    if ('condition' in patch) map.condition = patch.condition || null;
    if ('priceMin' in patch) map.price_min = patch.priceMin ?? null;
    if ('priceMax' in patch) map.price_max = patch.priceMax ?? null;
    if ('inStock' in patch) map.in_stock = patch.inStock ? '1' : null;
    if ('onSale' in patch) map.on_sale = patch.onSale ? '1' : null;
    update(map);
  };

  const clearAll = () =>
    update({ category: null, brand: null, condition: null, price_min: null, price_max: null, in_stock: null, on_sale: null });

  type Chip = { key: string; label: string; clear: Record<string, null> };
  const chipList: (Chip | null)[] = [
    !fixedCategory && filters.category ? { key: 'category', label: filters.category.replace(/-/g, ' '), clear: { category: null } } : null,
    !fixedBrand && filters.brand ? { key: 'brand', label: filters.brand, clear: { brand: null } } : null,
    filters.condition ? { key: 'condition', label: filters.condition === 'New' ? 'Brand new' : filters.condition, clear: { condition: null } } : null,
    filters.priceMin != null || filters.priceMax != null
      ? { key: 'price', label: `GH₵${filters.priceMin ?? 0} – ${filters.priceMax != null ? `GH₵${filters.priceMax}` : 'any'}`, clear: { price_min: null, price_max: null } }
      : null,
    filters.inStock ? { key: 'stock', label: 'In stock', clear: { in_stock: null } } : null,
    filters.onSale ? { key: 'sale', label: 'On sale', clear: { on_sale: null } } : null,
  ];
  const activeChips = chipList.filter((c): c is Chip => c !== null);

  // Filter options for the sidebar (scoped to the category when there is one)
  const facetCategory = fixedCategory || filters.category;
  const facets = useQuery({
    queryKey: ['products', 'facets', facetCategory],
    queryFn: () => http<Facets>(`/products/facets/${buildQuery({ category__slug: facetCategory })}`),
    staleTime: 60_000,
  });

  const ordering = SORTS.find((s) => s.value === sort)!.ordering;
  const query = {
    page,
    page_size: PAGE_SIZE,
    ordering,
    category: filters.category,
    brand: filters.brand,
    condition: filters.condition,
    price_min: filters.priceMin,
    price_max: filters.priceMax,
    is_in_stock: filters.inStock ? true : undefined,
    on_sale: filters.onSale ? true : undefined,
    search,
  };
  const products = useQuery({
    queryKey: ['products', 'list', query],
    queryFn: async () => {
      const res = await http<Paginated<Product>>(`/products/${buildQuery(clean(query))}`);
      return res;
    },
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const items = hydrated ? products.data?.results ?? [] : [];
  const total = hydrated ? products.data?.count ?? 0 : 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = Math.min(page * PAGE_SIZE, total);
  const initialLoading = !hydrated || products.isLoading;

  // Jump back to the top of the results when paging
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [page]);

  const panel = (
    <FilterPanel facets={hydrated ? facets.data : undefined} filters={filters} hideCategories={Boolean(fixedCategory)} onChange={onFilterChange} onClear={clearAll} activeCount={activeChips.length} />
  );

  return (
    <div className="container py-8 md:py-12">
      {breadcrumbs?.length ? (
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          {breadcrumbs.map((b, i) => (
            <span key={b.label} className="inline-flex items-center gap-1.5">
              {i > 0 ? <ChevronRight className="h-3.5 w-3.5" /> : null}
              {b.href ? (
                <Link href={b.href} className="hover:text-foreground">
                  {b.label}
                </Link>
              ) : (
                <span className="text-foreground">{b.label}</span>
              )}
            </span>
          ))}
        </nav>
      ) : null}

      <div ref={topRef} className="scroll-mt-28">
        <h1 className="section-title">{title}</h1>
        {subtitle ? <p className="mt-2 pl-4 text-muted-foreground">{subtitle}</p> : null}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto rounded-xl border border-border bg-card p-5 scrollbar-thin">{panel}</div>
        </aside>

        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {initialLoading ? 'Loading products…' : total ? `Showing ${start}–${end} of ${total} result${total === 1 ? '' : 's'}` : 'No results'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFilters(true)}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-3.5 text-sm font-medium transition hover:bg-muted lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
                {activeChips.length ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold text-brand-foreground">{activeChips.length}</span> : null}
              </button>
              <label className="sr-only" htmlFor="sort">
                Sort products
              </label>
              <select
                id="sort"
                value={sort}
                onChange={(e) => update({ sort: e.target.value === 'latest' ? null : e.target.value })}
                className="h-10 rounded-lg border border-border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-brand/40"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <div className="hidden overflow-hidden rounded-lg border border-border sm:flex" role="group" aria-label="Layout">
                {([
                  ['grid', LayoutGrid, 'Grid view'],
                  ['list', List, 'List view'],
                ] as const).map(([v, Icon, label]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => update({ view: v === 'grid' ? null : v }, { keepPage: true })}
                    aria-label={label}
                    aria-pressed={view === v}
                    className={`grid h-10 w-10 place-items-center transition ${view === v ? 'bg-foreground text-background' : 'bg-card hover:bg-muted'}`}
                  >
                    <Icon className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {activeChips.length ? (
            <div className="mb-5 flex flex-wrap items-center gap-2">
              {activeChips.map((c) => (
                <button key={c.key} onClick={() => update(c.clear)} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm font-medium capitalize transition hover:bg-muted/70">
                  {c.label}
                  <X className="h-3.5 w-3.5" />
                </button>
              ))}
              <button onClick={clearAll} className="px-2 text-sm font-medium text-brand-ink hover:underline">
                Clear all
              </button>
            </div>
          ) : null}

          {products.isError && !items.length ? (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-8 text-center">
              <p className="font-semibold">We couldn’t load products</p>
              <p className="mt-1 text-sm text-muted-foreground">Check your connection and try again.</p>
              <button onClick={() => products.refetch()} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background">
                <RefreshCw className="h-4 w-4" /> Retry
              </button>
            </div>
          ) : initialLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : !items.length ? (
            <div className="rounded-xl border border-dashed border-border px-6 py-16 text-center">
              <PackageSearch className="mx-auto h-12 w-12 text-muted-foreground/60" />
              <p className="mt-4 text-lg font-semibold">No products match your filters</p>
              <p className="mt-1 text-sm text-muted-foreground">{search ? `Nothing found for “${search}”. Try a different word.` : 'Try removing a filter or two.'}</p>
              {activeChips.length ? (
                <button onClick={clearAll} className="mt-5 rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background">
                  Clear all filters
                </button>
              ) : (
                <Link href="/shop" className="mt-5 inline-block rounded-lg bg-foreground px-5 py-2.5 text-sm font-semibold text-background">
                  Browse all products
                </Link>
              )}
            </div>
          ) : view === 'list' ? (
            <div className={`space-y-4 transition-opacity ${products.isPlaceholderData ? 'opacity-60' : ''}`}>
              {items.map((p) => (
                <ProductCardCol key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className={`grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 ${products.isPlaceholderData ? 'opacity-60' : ''}`}>
              {items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {pages > 1 ? <Pagination page={page} pages={pages} onPage={(n) => update({ page: n }, { keepPage: true })} /> : null}
        </div>
      </div>

      <Sheet open={mobileFilters} onOpenChange={setMobileFilters}>
        <SheetContent side="left" className="w-[88%] overflow-y-auto bg-background sm:max-w-sm">
          <SheetHeader className="sr-only">
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className="pt-6">{panel}</div>
          <button onClick={() => setMobileFilters(false)} className="sticky bottom-0 mt-4 w-full rounded-lg bg-foreground py-3 text-sm font-semibold text-background">
            Show {total} result{total === 1 ? '' : 's'}
          </button>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function clean(obj: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    out[k] = v;
  });
  // category slug -> category__slug (the API filters on the slug)
  if (typeof out.category === 'string') {
    out.category__slug = out.category;
    delete out.category;
  }
  return out;
}

function Pagination({ page, pages, onPage }: { page: number; pages: number; onPage: (n: number) => void }) {
  const nums: (number | '…')[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  const btn = 'grid h-10 min-w-10 place-items-center rounded-lg border px-3 text-sm font-medium transition';
  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      <button onClick={() => onPage(page - 1)} disabled={page <= 1} className={`${btn} border-border bg-card hover:bg-muted disabled:opacity-40`} aria-label="Previous page">
        <ChevronLeft className="h-4 w-4" />
      </button>
      {nums.map((n, i) =>
        n === '…' ? (
          <span key={`e${i}`} className="px-1 text-muted-foreground">
            …
          </span>
        ) : (
          <button key={n} onClick={() => onPage(n)} aria-current={n === page ? 'page' : undefined} className={`${btn} ${n === page ? 'border-foreground bg-foreground text-background' : 'border-border bg-card hover:bg-muted'}`}>
            {n}
          </button>
        )
      )}
      <button onClick={() => onPage(page + 1)} disabled={page >= pages} className={`${btn} border-border bg-card hover:bg-muted disabled:opacity-40`} aria-label="Next page">
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
