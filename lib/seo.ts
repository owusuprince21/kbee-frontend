import type { Metadata } from 'next';

export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://kbeecomputersgh.com'
).replace(/\/$/, '');

export const apiBaseUrl = (
  process.env.NEXT_PUBLIC_API_BASE_URL || 'https://kbeecomputersapi.duckdns.org'
).replace(/\/$/, '');

export const apiUrl = (
  process.env.NEXT_PUBLIC_API_URL || `${apiBaseUrl}/api`
).replace(/\/$/, '');

export const mediaUrl = (
  process.env.NEXT_PUBLIC_MEDIA_URL || apiBaseUrl
).replace(/\/$/, '');

export const siteName = 'KBee Computers';

export const siteDescription =
  'KBee Computers is a Ghana-based technology retailer and service partner for quality new and UK used laptops, desktops, storage, peripherals, accessories, warranty support, and nationwide delivery.';

export const siteKeywords = [
  'KBee Computers',
  'kbeecomputersgh.com',
  'kbeecomputers',
  'kbee',
  'kbee computers',
  'kbee computers ghana',
  'kbee computers accra',
  'kbee computers tamale',
  'kbee computers bolgatanga',
  'kbee computers wa',
  'laptops in Ghana',
  'UK used laptops Ghana',
  'new laptops Ghana',
  'laptop accessories Ghana',
  'computer shop Accra',
  'Dell laptops Ghana',
  'HP laptops Ghana',
  'Lenovo laptops Ghana',
];

export const defaultOgImage = '/og/home.png';

const routeOgImages: Record<string, string> = {
  '/': '/og/home.png',
  '/shop': '/og/shop.png',
  '/about': '/og/about.png',
  '/contact': '/og/contact.png',
  '/faq': '/og/faq.png',
  '/cart': '/og/cart.png',
  '/checkout': '/og/checkout.png',
  '/checkout/success': '/og/checkout-success.png',
  '/wishlist': '/og/wishlist.png',
  '/orders': '/og/orders.png',
  '/profile': '/og/profile.png',
  '/signin': '/og/signin.png',
  '/search': '/og/search.png',
  '/policies/privacy': '/og/privacy.png',
  '/policies/cookies': '/og/cookies.png',
  '/policies/returns': '/og/returns.png',
};

export function absoluteUrl(path = '/') {
  if (/^https?:\/\//i.test(path)) return path;
  return `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

export function seoTitle(title?: string) {
  return title
    ? `${title} | ${siteName}`
    : `${siteName} | Quality New & UK Used Laptops in Ghana`;
}

export function ogImageForPath(path = '/') {
  const cleanPath = path.split('?')[0].replace(/\/$/, '') || '/';
  return routeOgImages[cleanPath] || defaultOgImage;
}

export function createPageMetadata({
  title,
  description = siteDescription,
  path = '/',
  image,
  type = 'website',
  robots,
}: {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  type?: 'website' | 'article';
  robots?: Metadata['robots'];
}): Metadata {
  const fullTitle = seoTitle(title);
  const cardImage = image || ogImageForPath(path);
  description = trimDescription(description);

  return {
    metadataBase: new URL(siteUrl),
    // absolute: the root layout's "%s | KBee Computers" template would add the brand a second time
    title: { absolute: fullTitle },
    description,
    alternates: {
      canonical: absoluteUrl(path),
    },
    openGraph: {
      type,
      locale: 'en_GH',
      siteName,
      url: absoluteUrl(path),
      title: fullTitle,
      description,
      images: [
        {
          url: absoluteUrl(cardImage),
          width: 1200,
          height: 630,
          alt: siteName,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [absoluteUrl(cardImage)],
    },
    robots,
  };
}
/** Search snippets show ~155 characters: cut on a word boundary and collapse whitespace. */
export function trimDescription(text: string, max = 158) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 80)).replace(/[,.;:\s]+$/, '')}…`;
}

/** Pages that are personal or transactional: keep them out of search results, but let links be followed. */
export const privatePageRobots: Metadata['robots'] = {
  index: false,
  follow: true,
  googleBot: { index: false, follow: true },
};

/** Store-wide structured data: who we are, and how to search the site (sitelinks search box). */
export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['Organization', 'OnlineStore'],
        '@id': `${siteUrl}/#organization`,
        name: siteName,
        url: siteUrl,
        logo: absoluteUrl('/logo.jpeg'),
        image: absoluteUrl(defaultOgImage),
        description: siteDescription,
        email: 'info@kbeecomputers.com',
        telephone: '+233248147215',
        address: { '@type': 'PostalAddress', addressLocality: 'Accra', addressCountry: 'GH' },
        areaServed: { '@type': 'Country', name: 'Ghana' },
        currenciesAccepted: 'GHS',
        paymentAccepted: 'Card, Mobile Money',
        foundingDate: '2014-09',
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: siteName,
        inLanguage: 'en-GH',
        publisher: { '@id': `${siteUrl}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: `${siteUrl}/search?q={search_term_string}` },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}

/** Serialize JSON-LD safely for a <script> tag. */
export function jsonLdString(data: unknown) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
