import type { Product } from '@/lib/types';

type AnyProduct = Product & {
  main_image?: string | null;
  main_image_url?: string | null;
  images?: { image?: string | null }[];
};

export function productCover(p: AnyProduct): string {
  const u = p.main_image_url || p.main_image || p.images?.[0]?.image || '/placeholder.png';
  return u.startsWith('http://') ? u.replace(/^http:\/\//, 'https://') : u;
}

export function productCategoryName(p: AnyProduct): string {
  const c: any = p.category;
  if (!c) return '';
  if (typeof c === 'string') return c;
  const raw = String(c.label || c.name || '');
  if (c.label) return raw;
  return raw.includes('-') && raw === raw.toLowerCase() ? raw.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()) : raw;
}

export function productPrice(p: AnyProduct) {
  const price = Number(p.price) || 0;
  const d = p.discount_price != null ? Number(p.discount_price) : NaN;
  const hasDiscount = Number.isFinite(d) && d < price;
  return {
    price,
    final: hasDiscount ? d : price,
    hasDiscount,
    percent: hasDiscount && price > 0 ? Math.round(((price - d) / price) * 100) : 0,
  };
}

export function productInStock(p: AnyProduct): boolean {
  return p.is_in_stock ?? (typeof p.stock_quantity === 'number' ? p.stock_quantity > 0 : true);
}
