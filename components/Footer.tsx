'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Mail, Phone, MapPin } from 'lucide-react';
import { FaFacebookF, FaInstagram, FaTiktok, FaWhatsapp } from 'react-icons/fa6';
import { listCategories, type Category } from '@/lib/api/categories';

function labelFromCategory(category: Category) {
  const value = category.name || category.slug;
  return String(value)
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

const socialLinks = [
  { label: 'Facebook', href: '#', icon: FaFacebookF },
  { label: 'Instagram', href: '#', icon: FaInstagram },
  { label: 'TikTok', href: '#', icon: FaTiktok },
  { label: 'WhatsApp', href: 'https://wa.me/233248147215', icon: FaWhatsapp },
];

const paymentMethods = [
  { label: 'MTN MoMo', domain: 'mtn.com.gh' },
  { label: 'Telecel MoMo', domain: 'telecel.co.zw' },
  { label: 'AirtelTigo Money', domain: 'airtel.com' },
  { label: 'Apple Pay', domain: 'apple.com' },
  { label: 'Visa Card', domain: 'visa.com' },
  { label: 'Mastercard', domain: 'mastercard.com' },
];

function brandfetchLogoUrl(domain: string) {
  const clientId = process.env.NEXT_PUBLIC_BRANDFETCH_CLIENT_ID || '1idUldnzn2yFA0DsHrh';
  if (!clientId) return '';

  return `https://cdn.brandfetch.io/domain/${domain}/w/400/h/400/fallback/lettermark/type/icon?c=${encodeURIComponent(clientId)}`;
}

function PaymentMethodLogo({ label, domain }: { label: string; domain: string }) {
  const logoUrl = brandfetchLogoUrl(domain);

  return (
    <div className="flex min-w-0 flex-col items-center gap-2 lg:min-w-[108px]">
      <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white p-1.5 shadow-sm sm:h-14 sm:w-14 lg:h-16 lg:w-16 lg:p-2">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoUrl}
            alt={`${label} logo`}
            loading="lazy"
            className="h-full w-full rounded-full object-contain"
          />
        ) : (
          <span className="text-center text-sm font-semibold text-slate-900">{label.slice(0, 1)}</span>
        )}
      </div>
      <span className="w-full max-w-[92px] truncate text-center text-[11px] font-medium leading-tight text-gray-300 sm:max-w-[108px] sm:text-xs">
        {label}
      </span>
    </div>
  );
}

export default function Footer() {
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await listCategories();
      if (!cancelled) setCategories(data);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <footer className="bg-gray-900 text-white">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
          <div>
            <h3 className="text-lg font-semibold mb-4">Kbee Computers</h3>
            <p className="text-gray-400 mb-4">
              Your trusted source for quality UK used and new laptops, accessories, and computer equipment.
            </p>
            <div className="flex gap-3">
              {socialLinks.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  title={label}
                  target={href.startsWith('http') ? '_blank' : undefined}
                  rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-gray-300 transition-colors hover:border-amber-500 hover:text-amber-400"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-lg font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2">
              <li>
                <Link href="/shop" className="text-gray-400 hover:text-slate-500 transition-colors">
                  Shop
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-gray-400 hover:text-slate-500 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-gray-400 hover:text-slate-500 transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/faq" className="text-gray-400 hover:text-slate-500 transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/policies/privacy" className="text-gray-400 hover:text-slate-500 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/policies/returns" className="text-gray-400 hover:text-slate-500 transition-colors">
                  Returns
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-lg font-semibold mb-4">Categories</h4>
            <ul className="space-y-2">
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link href={`/category/${category.slug}`} className="text-gray-400 hover:text-slate-500 transition-colors">
                    {labelFromCategory(category)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-lg font-semibold mb-4">Contact Info</h4>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-gray-400">
                <MapPin className="w-5 h-5 mt-1 flex-shrink-0" />
                <span>Accra Kingsway Building, Shop No. 99, Ghana</span>
              </li>
              <li className="flex items-center gap-3 text-gray-400">
                <Phone className="w-5 h-5 flex-shrink-0" />
                <span>+233 24 814 7215</span>
              </li>
              <li className="flex items-center gap-3 text-gray-400">
                <Mail className="w-5 h-5 flex-shrink-0" />
                <span>info@kbeecomputers.com</span>
              </li>
            </ul>
          </div>
        </div>

        <section className="border-t border-gray-800 py-8" aria-labelledby="payment-acceptance-heading">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-md">
              <h4 id="payment-acceptance-heading" className="text-lg font-semibold text-white">
                Payment accepted
              </h4>
              <p className="mt-2 text-sm leading-6 text-gray-400">
                Pay securely with mobile money and major card options at checkout.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:gap-x-4 lg:flex lg:flex-wrap lg:justify-end lg:gap-3">
              {paymentMethods.map((method) => (
                <PaymentMethodLogo key={method.label} label={method.label} domain={method.domain} />
              ))}
            </div>
          </div>
        </section>

        <div className="border-t border-gray-800 pt-8 text-center text-gray-400">
          <p>
            &copy; {new Date().getFullYear()} Kbee Computers | All rights reserved | Developed by{' '}
            <a
              href="https://owusu-portfolio-site.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-slate-500 transition-colors hover:text-amber-500"
            >
              Prince Owusu
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
