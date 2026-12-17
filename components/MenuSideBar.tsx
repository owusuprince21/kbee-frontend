'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ChevronRight,
  Heart,
  Home,
  Info,
  LogIn,
  MessageCircle,
  PackageCheck,
  Phone,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Undo2,
  User,
  X,
} from 'lucide-react';

import ThemeToggle from '@/components/ThemeToggle';
import { useAuthStore } from '@/store/authStore';

interface MenuSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  categories?: { name: string; slug: string }[];
}

const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '').replace(/[^\d]/g, '');

function waLink(message: string) {
  if (!WHATSAPP_NUMBER) return '#';
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

const primary = [
  { name: 'Home', href: '/', icon: Home },
  { name: 'Shop all', href: '/shop', icon: ShoppingBag },
  { name: 'Cart', href: '/cart', icon: ShoppingCart },
  { name: 'Wishlist', href: '/wishlist', icon: Heart },
];

const info = [
  { name: 'About us', href: '/about', icon: Info },
  { name: 'Contact', href: '/contact', icon: Phone },
  { name: 'Returns & refunds', href: '/policies/returns', icon: Undo2 },
  { name: 'Privacy policy', href: '/policies/privacy', icon: ShieldCheck },
];

function Row({ href, icon: Icon, children, onClick }: { href: string; icon?: any; children: React.ReactNode; onClick: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-foreground/85 transition hover:bg-muted hover:text-foreground"
    >
      <span className="flex items-center gap-3">
        {Icon ? <Icon className="h-[18px] w-[18px] text-muted-foreground transition group-hover:text-brand" /> : null}
        {children}
      </span>
      <ChevronRight className="h-4 w-4 text-muted-foreground/50 transition group-hover:translate-x-0.5 group-hover:text-foreground" />
    </Link>
  );
}

export default function MenuSidebar({ isOpen, onClose, categories = [] }: MenuSidebarProps) {
  const { user } = useAuthStore();
  const chatHref = waLink('Hello, I want to ask about your products.');

  // Close on Escape and lock page scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, onClose]);

  return (
    <>
      <div
        className={`fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`fixed right-0 top-0 z-[61] flex h-full w-[22rem] max-w-[92vw] flex-col border-l border-border bg-background shadow-2xl transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Main menu"
        aria-hidden={!isOpen}
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <Link href="/" onClick={onClose} className="flex min-w-0 items-center gap-3">
            <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-black ring-1 ring-border">
              <Image src="/logo.jpeg" alt="" fill sizes="40px" className="object-cover" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-bold">Kbee Computers</span>
              <span className="block truncate text-xs text-muted-foreground">
                {user ? user.displayName || user.email : 'Laptops & accessories'}
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-muted" aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Menu">
          <div className="space-y-0.5">
            {primary.map((i) => (
              <Row key={i.name} href={i.href} icon={i.icon} onClick={onClose}>
                {i.name}
              </Row>
            ))}
          </div>

          {categories.length ? (
            <div>
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Categories</p>
              <div className="space-y-0.5">
                {categories.map((c) => (
                  <Row key={c.slug} href={`/category/${c.slug}`} onClick={onClose}>
                    {c.name}
                  </Row>
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Account</p>
            <div className="space-y-0.5">
              {user ? (
                <>
                  <Row href="/profile" icon={User} onClick={onClose}>
                    My account
                  </Row>
                  <Row href="/orders" icon={PackageCheck} onClick={onClose}>
                    My orders
                  </Row>
                </>
              ) : (
                <Row href="/signin" icon={LogIn} onClick={onClose}>
                  Sign in / Create account
                </Row>
              )}
            </div>
          </div>

          <div>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Help</p>
            <div className="space-y-0.5">
              {info.map((i) => (
                <Row key={i.name} href={i.href} icon={i.icon} onClick={onClose}>
                  {i.name}
                </Row>
              ))}
            </div>
          </div>
        </nav>

        <div className="border-t border-border p-4">
          <a
            href={chatHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-green-600 font-semibold text-white transition hover:bg-green-700"
          >
            <MessageCircle className="h-5 w-5" />
            Chat with us on WhatsApp
          </a>
          <p className="mt-3 text-center text-xs text-muted-foreground">Secure checkout · Nationwide delivery</p>
        </div>
      </aside>
    </>
  );
}
