'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  Heart,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  PackageCheck,
  Search,
  ShoppingBag,
  ShoppingCart,
  User,
} from 'lucide-react';
import { toast } from 'sonner';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import ThemeToggle from '@/components/ThemeToggle';
import AnnouncementBar from '@/components/AnnouncementBar';

import { listCategories } from '@/lib/api/categories';
import { useCartQuery, useWishlistQuery } from '@/lib/api/commerce';
import { http } from '@/lib/api/http';
import { auth, signOut } from '@/lib/firebase';
import { useAuthStore } from '@/store/authStore';
import { useCartTotalQuantity } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';

const MenuSidebar = dynamic(() => import('@/components/MenuSideBar'), { ssr: false });
const SearchDialog = dynamic(() => import('@/components/SearchDialog'), { ssr: false });

type UiCategory = { name: string; slug: string };

const PAGES = [
  { label: 'About us', href: '/about' },
  { label: 'Contact', href: '/contact' },
  { label: 'FAQ', href: '/faq' },
  { label: 'Returns & refunds', href: '/policies/returns' },
  { label: 'Privacy policy', href: '/policies/privacy' },
  { label: 'Cookie policy', href: '/policies/cookies' },
];

function validSlug(slug: unknown) {
  const value = String(slug || '').trim().toLowerCase();
  return Boolean(value && value !== 'undefined' && value !== 'null');
}

function Badge({ count, tone = 'brand' }: { count: number; tone?: 'brand' | 'neutral' }) {
  if (count <= 0) return null;
  return (
    <span
      className={`absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-bold leading-none text-white ${
        tone === 'brand' ? 'bg-brand' : 'bg-slate-500'
      }`}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

const iconBtn =
  'relative grid h-9 w-9 place-items-center rounded-full text-foreground/80 transition hover:bg-muted hover:text-foreground';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const cartQuery = useCartQuery();
  const wishlistQuery = useWishlistQuery();
  const localCartCount = useCartTotalQuantity();
  const localWishlistCount = useWishlistStore((s) => s.items.length);

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cats, setCats] = useState<UiCategory[]>([]);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listCategories()
      .then((data) => {
        if (cancelled) return;
        setCats(
          (data || [])
            .filter((c: any) => validSlug(c.slug))
            .map((c: any) => ({ name: String(c.name), slug: String(c.slug).trim() }))
        );
      })
      .catch(() => !cancelled && setCats([]));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const serverCartCount =
    cartQuery.data?.items?.reduce((sum: number, item: { quantity?: number | string }) => sum + Number(item.quantity || 0), 0) || 0;
  const cartCount = user ? serverCartCount : serverCartCount || localCartCount;
  const serverWishlistCount = wishlistQuery.data?.length || 0;
  const wishlistCount = user ? serverWishlistCount : serverWishlistCount || localWishlistCount;

  const handleLogout = async () => {
    try {
      await http('/api/customers/logout/', { method: 'POST' }).catch(() => null);
      await signOut(auth);
      logout();
      toast.success('You have been signed out.');
    } finally {
      router.replace('/');
      router.refresh();
    }
  };

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`));
  const pill = (active: boolean) =>
    `rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
      active ? 'bg-muted text-foreground' : 'text-foreground/75 hover:bg-muted/70 hover:text-foreground'
    }`;
  const displayName = user?.displayName || user?.email || 'Account';

  return (
    <>
      <AnnouncementBar />
      <header
        className={`sticky top-0 z-50 w-full border-b bg-header/90 backdrop-blur supports-[backdrop-filter]:bg-header/80 transition-shadow ${
          scrolled ? 'border-border shadow-md shadow-black/5' : 'border-transparent'
        }`}
      >
        <div className="container flex h-16 items-center gap-3 md:h-[72px] md:gap-6">
          {/* Logo */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Kbee Computers home">
            <span className="relative h-9 w-9 overflow-hidden rounded-full bg-black ring-1 ring-border md:h-10 md:w-10">
              <Image src="/logo.jpeg" alt="" fill sizes="40px" className="object-cover" />
            </span>
            <span className="text-lg font-bold tracking-tight md:text-xl">Kbee Computers</span>
          </Link>

          {/* Desktop nav */}
          <nav className="mx-auto hidden items-center gap-1 lg:flex" aria-label="Main">
            <Link href="/" className={pill(isActive('/'))}>
              Home
            </Link>
            <Link href="/shop" className={pill(isActive('/shop'))}>
              Shop
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className={`${pill(isActive('/category'))} inline-flex items-center gap-1 outline-none`}>
                  Categories <ChevronDown className="h-4 w-4 opacity-70" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                {cats.length ? (
                  cats.map((c) => (
                    <DropdownMenuItem key={c.slug} asChild>
                      <Link href={`/category/${c.slug}`} className="cursor-pointer">
                        {c.name}
                      </Link>
                    </DropdownMenuItem>
                  ))
                ) : (
                  <DropdownMenuItem disabled>No categories yet</DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className={`${pill(false)} inline-flex items-center gap-1 outline-none`}>
                  Pages <ChevronDown className="h-4 w-4 opacity-70" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52">
                {PAGES.map((p) => (
                  <DropdownMenuItem key={p.href} asChild>
                    <Link href={p.href} className="cursor-pointer">
                      {p.label}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          {/* Right cluster */}
          <div className="ml-auto flex items-center gap-1 sm:gap-1.5 lg:ml-0">
            <form onSubmit={submitSearch} className="relative mr-1 hidden w-56 md:block xl:w-72" role="search">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setSearchOpen(true)}
                placeholder="Search products..."
                aria-label="Search products"
                className="h-10 w-full rounded-lg border border-input bg-background/60 pl-3.5 pr-10 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-foreground/40 focus:ring-2 focus:ring-brand/30"
              />
              <button type="submit" aria-label="Search" className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground">
                <Search className="h-[18px] w-[18px]" />
              </button>
            </form>

            <button type="button" onClick={() => setSearchOpen(true)} className={`${iconBtn} md:hidden`} aria-label="Search">
              <Search className="h-[18px] w-[18px]" />
            </button>

            <ThemeToggle className="hidden sm:grid" />

            <Link href="/wishlist" className={`${iconBtn} hidden sm:grid`} aria-label="Wishlist">
              <Heart className="h-[18px] w-[18px]" />
              <Badge count={wishlistCount} />
            </Link>

            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" className={`${iconBtn} hidden overflow-hidden outline-none sm:grid`} aria-label="Account menu">
                    {user.photoURL ? (
                      <Image src={user.photoURL} alt="" fill sizes="36px" className="object-cover" />
                    ) : (
                      <User className="h-[18px] w-[18px]" />
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <div className="px-2 py-2">
                    <p className="truncate text-sm font-semibold">{displayName}</p>
                    {user.email && user.email !== displayName ? <p className="truncate text-xs text-muted-foreground">{user.email}</p> : null}
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile" className="cursor-pointer gap-2">
                      <User className="h-4 w-4" /> My account
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/orders" className="cursor-pointer gap-2">
                      <PackageCheck className="h-4 w-4" /> My orders
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/wishlist" className="cursor-pointer gap-2">
                      <Heart className="h-4 w-4" /> Wishlist
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="cursor-pointer gap-2 text-destructive focus:text-destructive">
                    <LogOut className="h-4 w-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link href="/signin" className={`${iconBtn} hidden sm:grid`} aria-label="Sign in">
                <User className="h-[18px] w-[18px]" />
              </Link>
            )}

            <Link href="/cart" className={iconBtn} aria-label={`Cart, ${cartCount} items`}>
              <ShoppingCart className="h-[18px] w-[18px]" />
              <Badge count={cartCount} />
            </Link>

            <button type="button" onClick={() => setMenuOpen(true)} className={`${iconBtn} lg:hidden`} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Quick navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-header/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-5">
          {[
            { href: '/', label: 'Home', Icon: Home },
            { href: '/shop', label: 'Shop', Icon: ShoppingBag },
            { href: '#search', label: 'Search', Icon: Search },
            { href: '/cart', label: 'Cart', Icon: ShoppingCart, count: cartCount },
            { href: user ? '/profile' : '/signin', label: user ? 'Account' : 'Sign in', Icon: User },
          ].map(({ href, label, Icon, count }) => {
            const active = href !== '#search' && isActive(href);
            const inner = (
              <span className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${active ? 'text-brand' : 'text-muted-foreground'}`}>
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {count ? <Badge count={count} /> : null}
                </span>
                {label}
              </span>
            );
            return (
              <li key={label}>
                {href === '#search' ? (
                  <button type="button" onClick={() => setSearchOpen(true)} className="w-full" aria-label="Search">
                    {inner}
                  </button>
                ) : (
                  <Link href={href} className="block">
                    {inner}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <MenuSidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} categories={cats} />
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
