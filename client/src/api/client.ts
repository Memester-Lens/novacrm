const API_BASE = '/api';
const REQUEST_TIMEOUT = 30000; // 30 seconds

interface RequestOptions {
  method?: string;
  body?: unknown;
  params?: Record<string, string | number | undefined>;
}

export async function apiClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, params } = options;

  const url = new URL(`${API_BASE}${endpoint}`, window.location.origin);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) url.searchParams.set(key, String(value));
    });
  }

  const token = localStorage.getItem('novacrm_token');
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  // Create an AbortController for timeout handling
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  let response: Response;

  try {
    response = await fetch(url.toString(), {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }
    throw new Error('Unable to connect to server. Please check your connection.');
  } finally {
    clearTimeout(timeoutId);
  }

  // Handle 401 Unauthorized — clear auth and redirect to login
  if (response.status === 401) {
    localStorage.removeItem('novacrm_token');
    // Only redirect if not already on the login page
    if (!window.location.pathname.startsWith('/login')) {
      window.location.href = '/login';
    }
    throw new Error('Your session has expired. Please sign in again.');
  }

  // Handle 403 Forbidden
  if (response.status === 403) {
    throw new Error('Access denied. You do not have permission to perform this action.');
  }

  let json: Record<string, unknown>;
  try {
    json = await response.json();
  } catch {
    throw new Error('Received an unexpected response from the server.');
  }

  if (!response.ok || json.error) {
    const errorObj = json.error as { message?: string } | undefined;
    throw new Error(errorObj?.message || 'Something went wrong. Please try again.');
  }

  return json as T;
}
