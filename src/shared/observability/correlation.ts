// Correlation ID (`X-Request-Id` & W3C `traceparent`) cho mọi request từ trình duyệt sang Supabase/Edge
// (DBIZ3 Slide 14; performance-observability-plan.md Giai đoạn 1.2).

function randomHex(length: number): string {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, length);
}

export function createRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req_${randomHex(16)}`;
}

export function createTraceparent(): string {
  const traceId = randomHex(32);
  const spanId = randomHex(16);
  return `00-${traceId}-${spanId}-01`;
}

/**
 * Bọc `fetch` để gắn `x-request-id` và W3C `traceparent` cho mỗi HTTP call sang Supabase
 * (Data API, RPC, Storage và Edge Functions) mà không làm đổi chữ ký các client adapter.
 */
export function createCorrelatedFetch(baseFetch: typeof fetch = fetch): typeof fetch {
  return (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const headers = new Headers(input instanceof Request ? input.headers : undefined);
    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }
    if (!headers.has('x-request-id')) {
      headers.set('x-request-id', createRequestId());
    }
    if (!headers.has('traceparent')) {
      headers.set('traceparent', createTraceparent());
    }
    return baseFetch(input, { ...init, headers });
  };
}
