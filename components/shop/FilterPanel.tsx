'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';

import { Slider } from '@/components/ui/slider';

export type Facets = {
  brands: { value: string; label: string; count: number }[];
  categories: { id: number; slug: string; name: string; count: number }[];
  conditions: { value: string; count: number }[];
  price: { min: number; max: number };
  total: number;
};

export type Filters = {
  category: string;
  brand: string;
  condition: string;
  priceMin: number | null;
  priceMax: number | null;
  inStock: boolean;
  onSale: boolean;
};

const CONDITION_LABEL: Record<string, string> = { New: 'Brand new', 'UK Used': 'UK used' };

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-border py-5 first:pt-0 last:border-0">
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {children}
    </div>
  );
}

function Pill({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: React.ReactNode; count?: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition ${
        active ? 'border-foreground bg-foreground text-background' : 'border-border bg-background hover:border-foreground/40 hover:bg-muted'
      }`}
    >
      {active ? <Check className="h-3.5 w-3.5" /> : null}
      {children}
      {typeof count === 'number' ? <span className={`text-xs ${active ? 'opacity-70' : 'text-muted-foreground'}`}>{count}</span> : null}
    </button>
  );
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-GH');

function PriceRange({ lo, hi, initial, onCommit }: { lo: number; hi: number; initial: [number, number]; onCommit: (v: [number, number]) => void }) {
  const [range, setRange] = useState<[number, number]>(initial);
  const commit = (v: [number, number]) => onCommit(v);
  return (
    <>
      <Slider min={lo} max={hi} step={Math.max(1, Math.round((hi - lo) / 100))} value={range} onValueChange={(v) => setRange([v[0], v[1]])} onValueCommit={(v) => commit([v[0], v[1]])} className="mt-2 py-2" aria-label="Price range" />
      <div className="mt-3 flex items-center gap-2 text-sm">
        <label className="flex-1">
          <span className="sr-only">Minimum price</span>
          <input inputMode="numeric" value={range[0]} onChange={(e) => setRange([Number(e.target.value.replace(/\D/g, '')) || lo, range[1]])} onBlur={() => commit([Math.min(range[0], range[1]), range[1]])} className="h-9 w-full rounded-md border border-input bg-background px-2.5" />
        </label>
        <span className="text-muted-foreground">to</span>
        <label className="flex-1">
          <span className="sr-only">Maximum price</span>
          <input inputMode="numeric" value={range[1]} onChange={(e) => setRange([range[0], Number(e.target.value.replace(/\D/g, '')) || hi])} onBlur={() => commit([range[0], Math.max(range[0], range[1])])} className="h-9 w-full rounded-md border border-input bg-background px-2.5" />
        </label>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        GH₵{fmt(range[0])} – GH₵{fmt(range[1])}
      </p>
    </>
  );
}

export default function FilterPanel({
  facets,
  filters,
  hideCategories,
  onChange,
  onClear,
  activeCount,
}: {
  facets?: Facets;
  filters: Filters;
  hideCategories?: boolean;
  onChange: (patch: Partial<Filters>) => void;
  onClear: () => void;
  activeCount: number;
}) {
  const lo = Math.floor(facets?.price.min ?? 0);
  const hi = Math.ceil(facets?.price.max ?? 0);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-bold">Filter products</h2>
        {activeCount > 0 ? (
          <button type="button" onClick={onClear} className="text-sm font-medium text-brand-ink hover:underline">
            Clear all
          </button>
        ) : null}
      </div>

      {hi > lo ? (
        <Group title="Price (GH₵)">
          <PriceRange key={`${filters.priceMin}-${filters.priceMax}-${lo}-${hi}`} lo={lo} hi={hi} initial={[filters.priceMin ?? lo, filters.priceMax ?? hi]} onCommit={(v) => onChange({ priceMin: v[0] <= lo ? null : v[0], priceMax: v[1] >= hi ? null : v[1] })} />
        </Group>
      ) : null}

      {!hideCategories && facets?.categories?.length ? (
        <Group title="Categories">
          <div className="flex flex-wrap gap-2">
            {facets.categories.filter((c) => c.count > 0).map((c) => (
              <Pill key={c.slug} active={filters.category === c.slug} count={c.count} onClick={() => onChange({ category: filters.category === c.slug ? '' : c.slug })}>
                {c.name}
              </Pill>
            ))}
          </div>
        </Group>
      ) : null}

      {facets?.brands?.length ? (
        <Group title="Brands">
          <div className="flex flex-wrap gap-2">
            {facets.brands.map((b) => (
              <Pill key={b.value} active={filters.brand.toLowerCase() === b.value.toLowerCase()} count={b.count} onClick={() => onChange({ brand: filters.brand.toLowerCase() === b.value.toLowerCase() ? '' : b.value })}>
                {b.label}
              </Pill>
            ))}
          </div>
        </Group>
      ) : null}

      {facets?.conditions && facets.conditions.length > 1 ? (
        <Group title="Condition">
          <div className="flex flex-wrap gap-2">
            {facets.conditions.map((c) => (
              <Pill key={c.value} active={filters.condition === c.value} count={c.count} onClick={() => onChange({ condition: filters.condition === c.value ? '' : c.value })}>
                {CONDITION_LABEL[c.value] || c.value}
              </Pill>
            ))}
          </div>
        </Group>
      ) : null}

      <Group title="Availability">
        <div className="space-y-2.5">
          {[
            { key: 'inStock' as const, label: 'In stock only' },
            { key: 'onSale' as const, label: 'On sale' },
          ].map(({ key, label }) => (
            <label key={key} className="flex cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" checked={filters[key]} onChange={(e) => onChange({ [key]: e.target.checked } as Partial<Filters>)} className="h-4 w-4 rounded border-input accent-[hsl(var(--brand))]" />
              {label}
            </label>
          ))}
        </div>
      </Group>
    </div>
  );
}
