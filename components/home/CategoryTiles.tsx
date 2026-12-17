'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';

import SectionHeading from '@/components/SectionHeading';
import { useHydrated } from '@/hooks/useHydrated';
import { listCategories } from '@/lib/api/categories';

const FALLBACK: Record<string, string> = {
  laptops: '/laptop.png',
  'laptop-chargers': '/chargers.png',
  'wifi-routers': '/wifi.png',
  'external-drives': '/external-drive.png',
};

export default function CategoryTiles() {
  const q = useQuery({ queryKey: ['home', 'categories'], queryFn: listCategories, staleTime: 60_000 });
  const hydrated = useHydrated();
  const data = hydrated ? q.data : undefined;
  const isLoading = !hydrated || q.isLoading;
  if (!isLoading && !data?.length) return null;

  return (
    <section className="container py-14 md:py-16">
      <SectionHeading title="Shop by Category" href="/shop" linkLabel="All products" />
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton aspect-[4/3]" />)
          : data!.slice(0, 8).map((c) => (
              <Link
                key={c.slug}
                href={`/category/${c.slug}`}
                className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition duration-300 hover:-translate-y-1 hover:border-foreground/20 hover:shadow-xl"
              >
                <span className="img-panel relative block aspect-[4/3] overflow-hidden">
                  <Image
                    src={c.image || FALLBACK[c.slug] || '/placeholder.png'}
                    alt=""
                    fill
                    sizes="(max-width:640px) 45vw, 25vw"
                    className="object-contain p-5 transition duration-500 group-hover:scale-110"
                  />
                </span>
                <span className="flex items-center justify-between gap-2 px-4 py-3.5">
                  <span className="font-semibold">{c.name}</span>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-ink" />
                </span>
              </Link>
            ))}
      </div>
    </section>
  );
}
