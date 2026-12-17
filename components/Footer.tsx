'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';
import { FaFacebookF, FaInstagram, FaTiktok, FaWhatsapp } from 'react-icons/fa6';
import { listCategories, type Category } from '@/lib/api/categories';

const socialLinks = [
  { label: 'Facebook', href: '#', icon: FaFacebookF, color: 'bg-[#1877F2] hover:bg-[#0f63d6]' },
  { label: 'Instagram', href: '#', icon: FaInstagram, color: 'bg-gradient-to-tr from-[#feda75] via-[#d62976] to-[#4f5bd5] hover:brightness-110' },
  { label: 'TikTok', href: '#', icon: FaTiktok, color: 'bg-[#000000] ring-1 ring-white/25 hover:ring-white/60' },
  { label: 'WhatsApp', href: 'https://wa.me/233248147215', icon: FaWhatsapp, color: 'bg-[#25D366] hover:bg-[#1ebe5b]' },
];

const paymentMethods = [
  { label: 'MTN MoMo', domain: 'mtn.com.gh' },
  { label: 'Telecel Cash', domain: 'telecel.co.zw' },
  { label: 'AirtelTigo Money', domain: 'airtel.com' },
  { label: 'Visa', domain: 'visa.com' },
  { label: 'Mastercard', domain: 'mastercard.com' },
];

const company = [
  { label: 'Home', href: '/' },
  { label: 'Shop', href: '/shop' },
  { label: 'About us', href: '/about' },
  { label: 'Contact us', href: '/contact' },
];

const support = [
  { label: 'FAQ', href: '/faq' },
  { label: 'Shipping & delivery', href: '/policies/shipping' },
  { label: 'Returns & refunds', href: '/policies/returns' },
  { label: 'Terms & conditions', href: '/policies/terms' },
  { label: 'Privacy policy', href: '/policies/privacy' },
  { label: 'Cookie policy', href: '/policies/cookies' },
];

function brandfetchLogoUrl(domain: string) {
  const clientId = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID || '';
  if (!clientId) return '';
  return `https://cdn.brandfetch.io/domain/${domain}/w/400/h/400/fallback/lettermark/type/icon?c=${encodeURIComponent(clientId)}`;
}

function FooterHeading({ children }: { children: React.ReactNode }) {
  return <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">{children}</h4>;
}

const linkCls = 'text-sm text-slate-300 transition hover:text-white hover:underline hover:underline-offset-4';

export default function Footer() {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    let cancelled = false;
    listCategories()
      .then((data) => !cancelled && setCategories(data))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <footer className="mt-auto border-t border-white/5 bg-[#0b0b0c] pb-20 text-slate-300 md:pb-0">
      <div className="container py-12 md:py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="relative h-11 w-11 overflow-hidden rounded-full bg-black ring-1 ring-white/10">
                <Image src="/logo.jpeg" alt="" fill sizes="44px" className="object-cover" />
              </span>
              <span className="text-xl font-bold tracking-tight text-white">Kbee Computers</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300">
              Your trusted source for quality new and UK-used laptops, accessories and computer equipment, with nationwide delivery across Ghana.
            </p>
            <div className="mt-5 flex gap-2">
              {socialLinks.map(({ label, href, icon: Icon, color }) => (
                <a
                  key={label}
                  href={href}
                  target={href.startsWith('http') ? '_blank' : undefined}
                  rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  aria-label={label}
                  title={label}
                  className={`grid h-10 w-10 place-items-center rounded-full text-white shadow-sm transition hover:-translate-y-0.5 ${color}`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2">
            <FooterHeading>Categories</FooterHeading>
            <ul className="space-y-2.5">
              {categories.length ? (
                categories.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/category/${c.slug}`} className={linkCls}>
                      {c.name}
                    </Link>
                  </li>
                ))
              ) : (
                <li>
                  <Link href="/shop" className={linkCls}>
                    All products
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <FooterHeading>Company</FooterHeading>
            <ul className="space-y-2.5">
              {company.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={linkCls}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <FooterHeading>Support</FooterHeading>
            <ul className="space-y-2.5">
              {support.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={linkCls}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="sm:col-span-2 lg:col-span-2">
            <FooterHeading>Visit or call us</FooterHeading>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span>Accra Kingsway Building, Shop No. 99, Ghana</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-brand" />
                <a href="tel:+233248147215" className="hover:text-white">+233 24 814 7215</a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-brand" />
                <a href="mailto:info@kbeecomputers.com" className="break-all hover:text-white">info@kbeecomputers.com</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-white/10 pt-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold text-white">Secure payments</p>
            <p className="mt-1 text-xs text-slate-400">Pay with mobile money or card at checkout.</p>
          </div>
          <ul className="flex flex-wrap items-center gap-3">
            {paymentMethods.map((m) => {
              const logo = brandfetchLogoUrl(m.domain);
              return (
                <li key={m.label} title={m.label} className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-[#ffffff] p-1.5">
                  {logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={logo} alt={m.label} loading="lazy" className="h-full w-full rounded-full object-contain" />
                  ) : (
                    <span className="text-xs font-bold text-slate-900">{m.label.slice(0, 1)}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container flex flex-col items-center justify-between gap-2 py-5 text-xs text-slate-400 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Kbee Computers. All rights reserved.</p>
          <p>
            Developed by{' '}
            <a href="https://amazingladstech.duckdns.org/" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand transition hover:underline">
              Amazing Lads Tech
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
