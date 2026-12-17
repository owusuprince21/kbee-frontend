import Link from 'next/link';
import type { ReactNode } from 'react';
import { Mail, MessageCircle, Phone } from 'lucide-react';

import HeroCrumb from '@/components/static/HeroCrumb';

export type PolicySection = { id: string; title: string; body: ReactNode };

const RELATED = [
  { href: '/policies/shipping', label: 'Shipping & delivery' },
  { href: '/policies/returns', label: 'Returns & refunds' },
  { href: '/policies/terms', label: 'Terms & conditions' },
  { href: '/policies/privacy', label: 'Privacy policy' },
  { href: '/policies/cookies', label: 'Cookie policy' },
];

/** Standard layout for policy pages: dark hero, sticky contents list, numbered sections, help card. */
export default function PolicyPage({
  title,
  intro,
  updated,
  path,
  sections,
}: {
  title: string;
  intro: string;
  updated: string;
  path: string;
  sections: PolicySection[];
}) {
  return (
    <main className="min-h-screen bg-section-alt">
      <section className="page-hero border-b border-white/10">
        <span aria-hidden className="page-hero-grid" />
        <div className="container max-w-6xl py-10 sm:py-14">
          <HeroCrumb label={title} />
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">{intro}</p>
          <p className="mt-5 inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300">
            <span className="h-2 w-2 rounded-full bg-brand" />
            Last updated: <span className="font-medium text-white">{updated}</span>
          </p>
        </div>
      </section>

      <div className="container grid max-w-6xl gap-8 py-8 sm:py-12 lg:grid-cols-[250px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav aria-label="On this page" className="rounded-2xl border border-border bg-card p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">On this page</p>
            <ol className="no-scrollbar flex gap-2 overflow-x-auto text-sm lg:flex-col lg:gap-0.5">
              {sections.map((s, i) => (
                <li key={s.id} className="shrink-0">
                  <a href={`#${s.id}`} className="block rounded-lg px-2.5 py-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground">
                    <span className="mr-1.5 text-brand-ink">{i + 1}.</span>
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="mt-4 hidden rounded-2xl border border-border bg-card p-4 lg:block">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Other policies</p>
            <ul className="space-y-0.5 text-sm">
              {RELATED.filter((r) => r.href !== path).map((r) => (
                <li key={r.href}>
                  <Link href={r.href} className="block rounded-lg px-2.5 py-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground">{r.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="space-y-5">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-28 rounded-2xl border border-border bg-card p-5 sm:p-7">
              <h2 className="flex items-center gap-3 text-lg font-bold sm:text-xl">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-brand-foreground">{i + 1}</span>
                {s.title}
              </h2>
              <div className="prose prose-slate mt-3 max-w-none text-[15px] prose-a:text-brand-ink prose-li:marker:text-muted-foreground">{s.body}</div>
            </section>
          ))}

          <section className="rounded-2xl bg-[#0b0b0c] p-6 text-white sm:p-8">
            <h2 className="text-xl font-bold">Still have a question?</h2>
            <p className="mt-1 text-sm text-slate-300">Our team replies quickly during business hours. Have your order code ready if it is about an order.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/contact" className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-bold text-brand-foreground transition hover:brightness-95">
                <MessageCircle className="h-4 w-4" /> Contact us
              </Link>
              <a href="tel:+233248147215" className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 px-5 text-sm font-semibold transition hover:bg-white/10">
                <Phone className="h-4 w-4" /> +233 24 814 7215
              </a>
              <a href="mailto:info@kbeecomputers.com" className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 px-5 text-sm font-semibold transition hover:bg-white/10">
                <Mail className="h-4 w-4" /> info@kbeecomputers.com
              </a>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
