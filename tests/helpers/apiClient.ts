/**
 * Lightweight, stateful API Client for Server Testing.
 * Emulates browser behavior: preserves cookies, tracks sessionid and extracts/injects X-CSRFToken.
 */

import { TEST_CONFIG } from './testConfig.ts';

export interface ApiResponse<T = any> {
  status: number;
  ok: boolean;
  data: T;
  headers: Record<string, string>;
  durationMs: number;
}

export class TestApiClient {
  private baseUrl: string;
  private cookies: Map<string, string> = new Map();
  private csrfToken: string | null = null;

  constructor(baseUrl: string = TEST_CONFIG.baseUrl) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  getCookie(name: string): string | undefined {
    return this.cookies.get(name);
  }

  setCookie(name: string, value: string) {
    this.cookies.set(name, value);
    if (name.toLowerCase() === 'csrftoken') {
      this.csrfToken = value;
    }
  }

  clearCookies() {
    this.cookies.clear();
    this.csrfToken = null;
  }

  private getCookieHeader(): string {
    const pairs: string[] = [];
    for (const [key, val] of this.cookies.entries()) {
      pairs.push(`${key}=${val}`);
    }
    return pairs.join('; ');
  }

  private parseCookiesFromResponse(resHeaders: Headers) {
    const getSetCookie = (resHeaders as any).getSetCookie;
    let cookieHeaders: string[] = [];

    if (typeof getSetCookie === 'function') {
      cookieHeaders = getSetCookie.call(resHeaders);
    } else {
      const raw = resHeaders.get('set-cookie');
      if (raw) {
        cookieHeaders = [raw];
      }
    }

    for (const cookieStr of cookieHeaders) {
      const parts = cookieStr.split(';')[0].trim().split('=');
      if (parts.length >= 2) {
        const name = parts[0].trim();
        const value = parts.slice(1).join('=').trim();
        this.cookies.set(name, value);
        if (name.toLowerCase() === 'csrftoken') {
          this.csrfToken = value;
        }
      }
    }
  }

  async request<T = any>(
    path: string,
    options: {
      method?: string;
      body?: any;
      headers?: Record<string, string>;
      isFormData?: boolean;
    } = {}
  ): Promise<ApiResponse<T>> {
    const method = (options.method || 'GET').toUpperCase();
    const url = path.startsWith('http') ? path : `${this.baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
    const startTime = Date.now();

    const headers: Record<string, string> = {
      ...(options.headers || {})
    };

    if (!options.isFormData && options.body && typeof options.body === 'object') {
      headers['Content-Type'] = 'application/json';
    }

    // Double submit CSRF token for mutating requests
    const needsCsrf = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
    if (needsCsrf && this.csrfToken) {
      headers['X-CSRFToken'] = this.csrfToken;
    }

    const cookieHeader = this.getCookieHeader();
    if (cookieHeader) {
      headers['Cookie'] = cookieHeader;
    }

    let bodyData: any = undefined;
    if (options.body) {
      bodyData = options.isFormData ? options.body : JSON.stringify(options.body);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TEST_CONFIG.timeoutMs);

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: bodyData,
        signal: controller.signal
      });

      clearTimeout(timer);
      this.parseCookiesFromResponse(response.headers);

      const durationMs = Date.now() - startTime;
      let parsedData: any = null;
      const text = await response.text();

      try {
        parsedData = text ? JSON.parse(text) : null;
      } catch {
        parsedData = text;
      }

      const resHeadersRecord: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        resHeadersRecord[key.toLowerCase()] = value;
      });

      return {
        status: response.status,
        ok: response.ok,
        data: parsedData,
        headers: resHeadersRecord,
        durationMs
      };
    } catch (err: any) {
      clearTimeout(timer);
      throw new Error(`[ApiClient] Request ${method} ${url} failed: ${err.message}`);
    }
  }

  async get<T = any>(path: string, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(path, { method: 'GET', headers });
  }

  async post<T = any>(path: string, body?: any, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(path, { method: 'POST', body, headers });
  }

  async patch<T = any>(path: string, body?: any, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(path, { method: 'PATCH', body, headers });
  }

  async delete<T = any>(path: string, headers?: Record<string, string>): Promise<ApiResponse<T>> {
    return this.request<T>(path, { method: 'DELETE', headers });
  }
}
