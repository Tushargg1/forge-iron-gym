const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api')
  .trim()
  .replace(/\/+$/, '');

export function getToken(): string | null {
  return localStorage.getItem('forge_token');
}

export function setAuth(token: string, user: any) {
  localStorage.setItem('forge_token', token);
  localStorage.setItem('forge_user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('forge_token');
  localStorage.removeItem('forge_user');
}

export function getStoredUser(): any | null {
  const raw = localStorage.getItem('forge_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (
        res.status === 401 &&
        token &&
        !path.startsWith('/auth/login') &&
        !path.startsWith('/auth/register') &&
        !path.startsWith('/public/')
      ) {
        clearAuth();
        if (
          typeof window !== 'undefined' &&
          !window.location.pathname.startsWith('/login')
        ) {
          const target = `${window.location.pathname}${window.location.search}`;
          window.location.replace(`/login?redirect=${encodeURIComponent(target)}`);
        }
      }
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data as T;
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error('Server did not respond in time. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
