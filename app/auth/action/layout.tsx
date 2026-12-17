import type { Metadata } from 'next';

import { createPageMetadata, privatePageRobots } from '@/lib/seo';

export const metadata: Metadata = createPageMetadata({
  title: 'Your account',
  description: 'Verify your email or reset your password for your KBee Computers account.',
  path: '/auth/action',
  robots: privatePageRobots,
});

export default function AuthActionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
