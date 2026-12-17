import type { Metadata } from 'next';
import { createPageMetadata, privatePageRobots } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  robots: privatePageRobots,
  title: 'Orders',
  description: 'Track KBee Computers orders, receipts, and delivery progress.',
  path: '/orders',
});

export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
