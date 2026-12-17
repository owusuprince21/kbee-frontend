import type { Metadata } from 'next';
import { absoluteUrl, breadcrumbJsonLd, createPageMetadata, jsonLdString, privatePageRobots, siteName } from '@/lib/seo';

type ProductLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
};

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');

function normalizeImage(value?: string | null) {
  if (!value) return undefined;
  return value.startsWith('http://') ? value.replace(/^http:\/\//, 'https://') : value;
}

async function fetchProduct(slug: string) {
  try {
    const res = await fetch(`${API_BASE}/api/products/${encodeURIComponent(slug)}/`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: ProductLayoutProps): Promise<Metadata> {
  const resolvedParams = await params;
  const slug = decodeURIComponent(resolvedParams.slug || '');
  const product = slug ? await fetchProduct(slug) : null;

  if (!product) {
    return createPageMetadata({
      title: 'Product',
      description: 'View quality products from KBee Computers Ghana.',
      path: slug ? `/product/${slug}` : '/shop',
      robots: privatePageRobots, // unknown product: never index the empty shell
    });
  }

  const primaryImage =
    product?.images?.find((image: any) => image?.is_primary)?.image || product?.images?.[0]?.image;
  const categoryName = product?.category?.name ? ` in ${product.category.name}` : '';
  const stockText = product?.is_in_stock ? 'Available now' : 'Currently out of stock';

  return createPageMetadata({
    title: product.name,
    description:
      product?.description ||
      `${stockText}: shop ${product.name}${categoryName} at KBee Computers Ghana with reliable support and delivery.`,
    path: `/product/${slug}`,
    image: normalizeImage(primaryImage),
  });
}

function plainText(value?: string | null) {
  return (value || '').replace(/[#*_`>|]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** schema.org Product + BreadcrumbList so Google can show price, stock and rating in results. */
function productJsonLd(product: any, slug: string) {
  const url = absoluteUrl(`/product/${slug}`);
  const images = Array.from(
    new Set(
      [product?.main_image_url, ...(product?.images || []).map((i: any) => i?.image)]
        .map((u: string | undefined) => normalizeImage(u))
        .filter(Boolean)
    )
  );
  const price = Number(product?.price || 0);
  const discount = product?.discount_price != null ? Number(product.discount_price) : NaN;
  const finalPrice = Number.isFinite(discount) && discount > 0 && discount < price ? discount : price;
  const inStock = product?.is_in_stock ?? Number(product?.stock_quantity || 0) > 0;
  const brand = product?.brand_display || product?.brand;
  const reviews = Number(product?.review_count || 0);
  const rating = product?.average_rating;
  const category = product?.category;
  const validUntil = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString().slice(0, 10);

  const data: any = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product?.name,
    url,
    image: images,
    description: plainText(product?.description).slice(0, 5000) || undefined,
    sku: product?.sku || String(product?.id),
    category: category?.label || category?.name || undefined,
    ...(brand ? { brand: { '@type': 'Brand', name: String(brand) } } : {}),
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'GHS',
      price: finalPrice.toFixed(2),
      priceValidUntil: validUntil,
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: product?.condition === 'New' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
      seller: { '@type': 'Organization', name: siteName },
    },
  };
  if (reviews > 0 && rating != null) {
    data.aggregateRating = { '@type': 'AggregateRating', ratingValue: Number(rating).toFixed(1), reviewCount: reviews, bestRating: 5, worstRating: 1 };
  }

  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }];
  if (category?.slug) crumbs.push({ name: category.label || category.name, path: `/category/${category.slug}` });
  crumbs.push({ name: product?.name, path: `/product/${slug}` });
  return [data, breadcrumbJsonLd(crumbs)];
}

export default async function ProductLayout({ children, params }: ProductLayoutProps) {
  const slug = decodeURIComponent((await params).slug || '');
  const product = slug ? await fetchProduct(slug) : null; // same cached request as generateMetadata
  return (
    <>
      {product ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(productJsonLd(product, slug)) }} /> : null}
      {children}
    </>
  );
}
