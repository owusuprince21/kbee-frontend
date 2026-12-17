/**
 * First-party analytics relay: the browser posts here (same origin, no CORS, not blocked
 * like third-party trackers); we add the visitor's country and IP address from Cloudflare's
 * headers and the shared ingest key, and forward to the backend. Nothing is returned.
 */
const BACKEND = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_BASE_URL || '').replace(/\/$/, '');
const KEY = process.env.ANALYTICS_INGEST_KEY || '';

export async function POST(request: Request) {
  if (!BACKEND) return new Response(null, { status: 204 });
  const body = await request.text();
  if (!body || body.length > 4000) return new Response(null, { status: 204 });

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': request.headers.get('user-agent') || '',
  };
  const country = request.headers.get('cf-ipcountry');
  if (country) headers['X-Country'] = country;
  // the visitor's own address: Cloudflare's header first, then the usual proxy headers
  const ip =
    request.headers.get('cf-connecting-ip') ||
    (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
    request.headers.get('x-real-ip') ||
    '';
  if (ip) headers['X-Client-IP'] = ip;
  if (KEY) headers['X-Analytics-Key'] = KEY;

  try {
    await fetch(`${BACKEND}/api/analytics/collect/`, {
      method: 'POST',
      headers,
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    // analytics must never break the site
  }
  return new Response(null, { status: 204 });
}
