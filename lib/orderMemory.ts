const LAST_ORDER_CODE_KEY = 'kbee_last_order_code';
const ORDER_CODES_KEY = 'kbee_order_codes';

export function rememberOrderCode(orderCode?: string | null) {
  if (typeof window === 'undefined') return;
  const code = String(orderCode || '').trim();
  if (!code) return;

  try {
    const stored = JSON.parse(window.localStorage.getItem(ORDER_CODES_KEY) || '[]');
    const existing = Array.isArray(stored) ? stored.map(String) : [];
    const next = [code, ...existing.filter((item) => item !== code)].slice(0, 20);
    window.localStorage.setItem(LAST_ORDER_CODE_KEY, code);
    window.localStorage.setItem(ORDER_CODES_KEY, JSON.stringify(next));
  } catch {
    window.localStorage.setItem(LAST_ORDER_CODE_KEY, code);
  }
}

export function getClaimOrderHeaders(): HeadersInit {
  if (typeof window === 'undefined') return {};

  try {
    const codes = new Set<string>();
    const lastCode = window.localStorage.getItem(LAST_ORDER_CODE_KEY);
    if (lastCode) codes.add(lastCode);

    const stored = JSON.parse(window.localStorage.getItem(ORDER_CODES_KEY) || '[]');
    if (Array.isArray(stored)) {
      stored.forEach((code) => {
        if (code) codes.add(String(code));
      });
    }

    const value = Array.from(codes)
      .map((code) => code.trim())
      .filter(Boolean)
      .slice(0, 20)
      .join(',');

    return value ? { 'X-Claim-Order-Codes': value } : {};
  } catch {
    return {};
  }
}
