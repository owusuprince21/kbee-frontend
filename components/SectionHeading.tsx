import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/** Section title with the accent bar on the left, and an optional "view all" link. */
export default function SectionHeading({
  title,
  subtitle,
  href,
  linkLabel = 'View all',
  children,
}: {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
      <div>
        <h2 className="section-title">{title}</h2>
        {subtitle ? <p className="mt-2 pl-4 text-sm text-muted-foreground md:text-base">{subtitle}</p> : null}
      </div>
      <div className="flex items-center gap-4">
        {children}
        {href ? (
          <Link href={href} className="group inline-flex items-center gap-1.5 text-sm font-semibold text-foreground/80 transition hover:text-brand-ink">
            {linkLabel}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}
