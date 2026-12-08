// CORS + Correlation headers (`x-request-id`, `traceparent`) cho Edge Functions
// (tasks M03 T178, T195; DBIZ3 Slide 14; performance-observability-plan.md §1.2).
import type { CorrelationContext } from './logger.ts';

export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-request-id, traceparent',
  'Access-Control-Expose-Headers': 'x-request-id, traceparent',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

function correlationHeaders(correlation?: Pick<CorrelationContext, 'requestId' | 'traceparent'>): Record<string, string> {
  if (!correlation) return {};
  return {
    'x-request-id': correlation.requestId,
    traceparent: correlation.traceparent,
  };
}

export function preflight(correlation?: Pick<CorrelationContext, 'requestId' | 'traceparent'>): Response {
  return new Response(null, {
    status: 204,
    headers: { ...CORS_HEADERS, ...correlationHeaders(correlation) },
  });
}

export function json(
  status: number,
  body: unknown,
  correlation?: Pick<CorrelationContext, 'requestId' | 'traceparent'>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      ...correlationHeaders(correlation),
      'content-type': 'application/json',
    },
  });
}
