import { Suspense } from 'react';
import ShopBrowser from '@/components/shop/ShopBrowser';

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="container py-12"><div className="skeleton h-10 w-48" /></div>}>
      <ShopBrowser title="Shop" subtitle="Quality new and UK-used laptops, accessories and more." breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Shop' }]} />
    </Suspense>
  );
}
