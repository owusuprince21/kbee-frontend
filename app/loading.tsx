// app/loading.tsx: shown while a page is loading on the server
import BrandLoader from '@/components/BrandLoader';

export default function Loading() {
  return <BrandLoader variant="overlay" message="Loading the page…" />;
}
