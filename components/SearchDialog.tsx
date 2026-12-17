'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Clock, Search, X } from 'lucide-react';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { listProducts } from '@/lib/api/products';
import { listCategories } from '@/lib/api/categories';
import { formatGHS } from '@/lib/currencyformat';
import type { Product } from '@/lib/types';

type Props = { open: boolean; onOpenChange: (v: boolean) => void };

const RECENT_KEY = 'kbee-recent-searches';

function readRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(v) ? v.slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveRecent(q: string) {
  try {
    const next = [q, ...readRecent().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {}
}

export default function SearchDialog({ open, onOpenChange }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<{ q: string; items: Product[]; total: number } | null>(null);
  const [cats, setCats] = useState<{ name: string; slug: string }[]>([]);
  const q = query.trim();
  // Recent searches are read from the browser each time the dialog opens
  const recent = useMemo(() => (open && typeof window !== 'undefined' ? readRecent() : []), [open]);
  const items = result && result.q === q ? result.items : [];
  const total = result && result.q === q ? result.total : 0;
  const loading = q.length >= 2 && result?.q !== q;

  useEffect(() => {
    if (!open) return;
    listCategories()
      .then((c) => setCats((c || []).slice(0, 8).map((x) => ({ name: x.name, slug: x.slug }))))
      .catch(() => {});
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [open]);

  // Live search (debounced) against the server
  useEffect(() => {
    if (!open) return;
    if (q.length < 2) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const res: any = await listProducts({ search: q, page_size: 8 });
        if (!cancelled) setResult({ q, items: res.results ?? [], total: res.count ?? res.results?.length ?? 0 });
      } catch {
        if (!cancelled) setResult({ q, items: [], total: 0 });
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q, open]);

  const go = (term: string) => {
    const t = term.trim();
    if (!t) return;
    saveRecent(t);
    onOpenChange(false);
    router.push(`/search?q=${encodeURIComponent(t)}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent hideClose className="top-[8%] w-[94vw] max-w-2xl translate-y-0 gap-0 overflow-hidden rounded-2xl border-border bg-card p-0 sm:top-[12%]">
        <DialogHeader className="sr-only">
          <DialogTitle>Search</DialogTitle>
          <DialogDescription>Search products</DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && go(query)}
            placeholder="Search laptops, chargers, brands…"
            className="h-14 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
            aria-label="Search products"
          />
          <button onClick={() => onOpenChange(false)} className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted" aria-label="Close search">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto overscroll-contain p-2 sm:p-3">
          {q.length < 2 ? (
            <div className="space-y-5 p-2">
              {recent.length ? (
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Recent searches</p>
                  <div className="flex flex-wrap gap-2">
                    {recent.map((r) => (
                      <button key={r} onClick={() => go(r)} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm hover:bg-muted">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              {cats.length ? (
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Browse categories</p>
                  <div className="flex flex-wrap gap-2">
                    {cats.map((c) => (
                      <Link key={c.slug} href={`/category/${c.slug}`} onClick={() => onOpenChange(false)} className="rounded-full bg-muted px-3 py-1.5 text-sm font-medium hover:bg-muted/70">
                        {c.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}
              <p className="text-center text-xs text-muted-foreground">Type at least 2 characters to search</p>
            </div>
          ) : loading && !items.length ? (
            <ul className="space-y-2 p-1">
              {Array.from({ length: 4 }).map((_, i) => (
                <li key={i} className="flex items-center gap-3 p-2">
                  <div className="skeleton h-14 w-14" />
                  <div className="skeleton h-4 w-2/3" />
                </li>
              ))}
            </ul>
          ) : items.length ? (
            <>
              <ul>
                {items.map((p) => {
                  const price = Number(p.price);
                  const d = p.discount_price != null ? Number(p.discount_price) : undefined;
                  const hasDisc = typeof d === 'number' && d < price;
                  const cover = (p as any).main_image_url || p.images?.[0]?.image || '/placeholder.png';
                  return (
                    <li key={p.id}>
                      <Link
                        href={`/product/${p.slug || p.id}`}
                        onClick={() => {
                          saveRecent(q);
                          onOpenChange(false);
                        }}
                        className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-muted"
                      >
                        <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#ffffff]">
                          <Image src={cover} alt="" fill sizes="56px" className="object-contain p-1" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{p.name}</span>
                          <span className="mt-0.5 flex items-center gap-2 text-sm">
                            <span className="font-semibold text-success">{formatGHS(hasDisc ? d! : price)}</span>
                            {hasDisc ? <span className="text-xs text-muted-foreground line-through">{formatGHS(price)}</span> : null}
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <button onClick={() => go(q)} className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-semibold hover:bg-muted">
                See all {total} result{total === 1 ? '' : 's'} for “{q}” <ArrowRight className="h-4 w-4" />
              </button>
            </>
          ) : (
            <div className="px-4 py-10 text-center">
              <p className="font-semibold">No products found for “{q}”</p>
              <p className="mt-1 text-sm text-muted-foreground">Check the spelling or try a broader term like a brand name.</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
