// Test Deno cho Edge `health` (/livez, /readyz). Chạy: `deno test supabase/functions`.
import assert from 'node:assert/strict';
import { type Deps, handle } from './handler.ts';

function fakeDeps(overrides: Partial<Deps> = {}): Deps {
  return {
    hasRequiredConfig: () => true,
    checkDatabase: async () => 'pass',
    ...overrides,
  };
}

Deno.test('GET /health/livez → 200 {"status":"pass"} without calling database', async () => {
  let dbCalled = false;
  const response = await handle(
    new Request('http://localhost/functions/v1/health/livez', { method: 'GET' }),
    fakeDeps({
      checkDatabase: async () => {
        dbCalled = true;
        return 'pass';
      },
    }),
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'pass' });
  assert.equal(dbCalled, false);
  assert.ok(response.headers.get('x-request-id'));
  assert.ok(response.headers.get('traceparent'));
});

Deno.test('GET /health?probe=readyz → 200 {"status":"pass"} when config and database pass', async () => {
  const response = await handle(
    new Request('http://localhost/functions/v1/health?probe=readyz', {
      method: 'GET',
      headers: { 'x-request-id': 'req_probe_123' },
    }),
    fakeDeps(),
  );
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'pass' });
  assert.equal(response.headers.get('x-request-id'), 'req_probe_123');
});

Deno.test('GET /health/readyz → 503 Service Unavailable when database unavailable (never 200 with fail)', async () => {
  const response = await handle(
    new Request('http://localhost/functions/v1/health/readyz', { method: 'GET' }),
    fakeDeps({ checkDatabase: async () => 'unavailable' }),
  );
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { status: 'fail', checks: { database: 'unavailable' } });
});

Deno.test('GET /health/readyz → 503 and never leaks internal URL or secret when DB throws', async () => {
  const response = await handle(
    new Request('http://localhost/functions/v1/health/readyz', { method: 'GET' }),
    fakeDeps({
      checkDatabase: async () => {
        throw new Error('postgres://admin:super_secret_password@internal.db:5432/app');
      },
    }),
  );
  const text = await response.text();
  assert.equal(response.status, 503);
  assert.ok(!text.includes('super_secret_password'));
  assert.ok(!text.includes('internal.db'));
  assert.deepEqual(JSON.parse(text), { status: 'fail', checks: { database: 'unavailable' } });
});

Deno.test('GET /health/readyz → 503 when required config missing', async () => {
  const response = await handle(
    new Request('http://localhost/functions/v1/health/readyz', { method: 'GET' }),
    fakeDeps({ hasRequiredConfig: () => false }),
  );
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), { status: 'fail', checks: { config: 'missing' } });
});
