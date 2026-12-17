// app/not-found.tsx
import Link from 'next/link';
import { Home, MessageCircle, Search, ShoppingBag } from 'lucide-react';

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '233248147215';
const DEFAULT_MESSAGE =
  process.env.NEXT_PUBLIC_WHATSAPP_DEFAULT_MESSAGE || "Hi, I couldn't find the product/page I was looking for. Please help me.";

function buildWhatsAppLink(phone: string, message: string) {
  const cleanPhone = (phone || '').replace(/[^\d]/g, '');
  const encoded = encodeURIComponent(message);
  return cleanPhone ? `https://wa.me/${cleanPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export default function NotFound() {
  return (
    <main className="relative grid min-h-[70vh] place-items-center overflow-hidden px-4 py-16">
      <div aria-hidden className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-brand/15 blur-3xl" />
      <div aria-hidden className="absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-blue-500/15 blur-3xl" />

      <div className="relative mx-auto max-w-xl text-center">
        <p className="text-8xl font-extrabold tracking-tight text-brand-ink/90 sm:text-9xl">404</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">We can’t find that page</h1>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground">
          The link may be broken, or the product might no longer be available. Try searching, or head back to the shop.
        </p>

        <form action="/search" className="mx-auto mt-8 flex max-w-md overflow-hidden rounded-full border border-border bg-card shadow-sm focus-within:ring-2 focus-within:ring-brand/40">
          <input name="q" placeholder="Search for a laptop, charger…" aria-label="Search products" className="min-w-0 flex-1 bg-transparent px-5 py-3 text-base outline-none placeholder:text-muted-foreground sm:text-sm" />
          <button type="submit" aria-label="Search" className="grid w-14 place-items-center bg-foreground text-background">
            <Search className="h-5 w-5" />
          </button>
        </form>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm font-semibold transition hover:bg-muted">
            <Home className="h-4 w-4" /> Home
          </Link>
          <Link href="/shop" className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition hover:opacity-90">
            <ShoppingBag className="h-4 w-4" /> Browse the shop
          </Link>
          <a href={buildWhatsAppLink(WHATSAPP_NUMBER, DEFAULT_MESSAGE)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700">
            <MessageCircle className="h-4 w-4" /> Ask us on WhatsApp
          </a>
        </div>
      </div>
    </main>
  );
}
