import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

/** Small breadcrumb shown at the top of the dark page heroes. */
export default function HeroCrumb({ label, parent }: { label: string; parent?: { label: string; href: string } }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
      <Link href="/" className="hover:text-white">Home</Link>
      <ChevronRight className="h-3.5 w-3.5" />
      {parent ? (
        <>
          <Link href={parent.href} className="hover:text-white">{parent.label}</Link>
          <ChevronRight className="h-3.5 w-3.5" />
        </>
      ) : null}
      <span className="text-brand">{label}</span>
    </nav>
  );
}
