import type { Metadata } from 'next';

import { createPageMetadata, privatePageRobots } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Verify your email',
  description: 'Confirm your email address to activate your KBee Computers account.',
  path: '/auth/action',
  robots: privatePageRobots,
});

export default function AuthActionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
