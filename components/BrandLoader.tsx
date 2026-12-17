import Image from 'next/image';

/**
 * The one Kbee loader: the round logo "breathing" inside a yellow arc that sweeps around it.
 *  - variant="overlay": full screen, over the page (first load and page changes)
 *  - variant="page":    fills a page section (a page or block that is still loading)
 *  - variant="inline":  compact, for smaller blocks (e.g. a list that is loading)
 */
export default function BrandLoader({
  variant = 'page',
  title,
  message,
  className = '',
}: {
  variant?: 'overlay' | 'page' | 'inline';
  title?: string;
  message?: string;
  className?: string;
}) {
  const size = variant === 'inline' ? 56 : 88;
  const mark = (
    <div role="status" aria-live="polite" className="flex flex-col items-center text-center">
      <div className="relative" style={{ width: size, height: size }}>
        {/* soft yellow glow */}
        <span aria-hidden className="kb-loader-glow absolute -inset-3 rounded-full bg-brand/30 blur-xl" />
        {/* track + sweeping arc */}
        <svg aria-hidden viewBox="0 0 100 100" className="kb-loader-spin absolute inset-0 h-full w-full">
          <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="4" className="text-black/[0.07]" />
          <circle cx="50" cy="50" r="46" fill="none" stroke="hsl(var(--brand))" strokeWidth="4" strokeLinecap="round" className="kb-loader-arc" />
        </svg>
        {/* fully round logo */}
        <span className="kb-loader-logo absolute inset-[9%] overflow-hidden rounded-full bg-[#0b0b0c] shadow-lg ring-2 ring-white">
          <Image src="/logo.jpeg" alt="" fill sizes={`${size}px`} priority className="object-cover" />
        </span>
      </div>
      {variant !== 'inline' ? (
        <>
          <p className="mt-6 text-sm font-semibold tracking-wide text-foreground">{title || 'Kbee Computers'}</p>
          <p className="mt-1 text-xs text-muted-foreground">{message || 'Loading…'}</p>
          <span aria-hidden className="mt-4 block h-1 w-28 overflow-hidden rounded-full bg-black/[0.07]">
            <span className="kb-loader-bar block h-full w-1/3 rounded-full bg-brand" />
          </span>
        </>
      ) : message ? (
        <p className="mt-3 text-xs text-muted-foreground">{message}</p>
      ) : null}
      <span className="sr-only">{message || 'Loading'}</span>
    </div>
  );

  if (variant === 'overlay') {
    return <div className={`fixed inset-0 z-[9999] grid place-items-center bg-white/90 backdrop-blur-sm animate-fade-in ${className}`}>{mark}</div>;
  }
  if (variant === 'inline') {
    return <div className={`grid place-items-center py-10 ${className}`}>{mark}</div>;
  }
  return <div className={`grid min-h-[60vh] place-items-center px-4 py-16 ${className}`}>{mark}</div>;
}
