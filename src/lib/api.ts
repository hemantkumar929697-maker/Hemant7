const GUEST_CART_KEY = 'aurelia_guest_cart_session';

export function getOrCreateGuestCartSession(): string {
  try {
    let existing = window.localStorage.getItem(GUEST_CART_KEY);
    if (!existing || !/^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      existing = `g_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
      window.localStorage.setItem(GUEST_CART_KEY, existing);
    }
    return existing;
  } catch {
    return 'guest_fallback_session';
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers, ...rest } = options;
  const reqHeaders = new Headers(headers || {});
  if (!reqHeaders.has('Content-Type') && rest.body) {
    reqHeaders.set('Content-Type', 'application/json');
  }
  reqHeaders.set('X-Cart-Session', getOrCreateGuestCartSession());
  if (token) {
    reqHeaders.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, {
    ...rest,
    headers: reqHeaders,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}
