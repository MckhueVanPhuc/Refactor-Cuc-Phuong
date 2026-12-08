import type * as Sentry from '@sentry/react';
import { describe, expect, it } from 'vitest';
import { redactSentryEvent, sanitizeSentryUrl } from './errorTracker';

describe('sanitizeSentryUrl & redactSentryEvent', () => {
  it('xóa query và hash chứa token trên /admin/* nhưng giữ pathname', () => {
    expect(sanitizeSentryUrl('https://quest.example/admin/invitation#access_token=secret&type=invite')).toBe(
      'https://quest.example/admin/invitation',
    );
    expect(sanitizeSentryUrl('https://quest.example/admin/recovery?code=abc-123#frag')).toBe(
      'https://quest.example/admin/recovery',
    );
  });

  it('gộp /q/{qrIdentifier} thành /q/[id] và bỏ query/hash', () => {
    expect(sanitizeSentryUrl('https://quest.example/q/QrAbc123?ref=cam#top')).toBe('https://quest.example/q/[id]');
  });

  it('xóa request headers nhạy cảm, body, query_string, user PII và token trong message', () => {
    const rawEvent: Sentry.ErrorEvent = {
      type: undefined,
      request: {
        url: 'https://quest.example/admin/invitation#access_token=tok123',
        query_string: 'code=secret',
        data: { password: 'secret-password' },
        cookies: { session: 'abc' },
        headers: {
          authorization: 'Bearer eyJhbGciOi.payload.sig',
          apikey: 'sb_publishable_123',
          'content-type': 'application/json',
        },
      },
      user: {
        id: 'u1',
        email: 'admin@example.test',
        ip_address: '1.2.3.4',
      },
      breadcrumbs: [
        {
          category: 'navigation',
          data: {
            from: 'https://quest.example/q/Qr999?x=1',
            to: 'https://quest.example/admin/recovery?code=secret_code',
          },
        },
      ],
      exception: {
        values: [
          {
            type: 'Error',
            value: 'Failed with Bearer eyJhbGciOiJIUzI1NiJ9.abc.def and password=mySecret',
          },
        ],
      },
    };

    const cleaned = redactSentryEvent(rawEvent)!;
    expect(cleaned.request?.url).toBe('https://quest.example/admin/invitation');
    expect(cleaned.request?.query_string).toBeUndefined();
    expect(cleaned.request?.data).toBeUndefined();
    expect(cleaned.request?.cookies).toBeUndefined();
    expect(cleaned.request?.headers).toEqual({ 'content-type': 'application/json' });
    expect(cleaned.user).toEqual({ id: 'u1' });
    expect(cleaned.breadcrumbs?.[0]?.data).toEqual({
      from: 'https://quest.example/q/[id]',
      to: 'https://quest.example/admin/recovery',
    });
    const msg = cleaned.exception?.values?.[0]?.value ?? '';
    expect(msg).not.toContain('eyJhbGciOi');
    expect(msg).not.toContain('mySecret');
  });
});
