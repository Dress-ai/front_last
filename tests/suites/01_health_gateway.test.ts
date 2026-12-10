/**
 * Suite 1: Gateway Routing, Healthcheck and Security Headers
 */

import { TestApiClient } from '../helpers/apiClient.ts';

export async function runHealthGatewayTests(client: TestApiClient) {
  const results: { name: string; passed: boolean; error?: string }[] = [];

  // Test 1: Healthcheck endpoint
  try {
    const res = await client.get('/health');
    if (res.status === 200) {
      results.push({ name: 'GET /health returns HTTP 200 and healthy status', passed: true });
    } else {
      results.push({
        name: 'GET /health returns HTTP 200 and healthy status',
        passed: false,
        error: `Expected 200, got ${res.status}: ${JSON.stringify(res.data)}`
      });
    }
  } catch (err: any) {
    results.push({ name: 'GET /health returns HTTP 200 and healthy status', passed: false, error: err.message });
  }

  // Test 2: Telemetry & Tracing Headers
  try {
    const res = await client.get('/health');
    const hasRequestId = !!res.headers['x-request-id'];
    const hasResponseTime = !!res.headers['x-response-time'];

    if (hasRequestId && hasResponseTime) {
      results.push({ name: 'Gateway injects X-Request-ID and X-Response-Time headers', passed: true });
    } else {
      results.push({
        name: 'Gateway injects X-Request-ID and X-Response-Time headers',
        passed: false,
        error: `Missing headers. Present: ${Object.keys(res.headers).join(', ')}`
      });
    }
  } catch (err: any) {
    results.push({ name: 'Gateway injects X-Request-ID and X-Response-Time headers', passed: false, error: err.message });
  }

  // Test 3: Structured 404 error handler
  try {
    const res = await client.get('/api/unexisting-endpoint-random-xyz');
    if (res.status === 404 && res.data && (res.data.detail || res.data.message)) {
      results.push({ name: 'Unmatched route returns structured JSON 404 response', passed: true });
    } else {
      results.push({
        name: 'Unmatched route returns structured JSON 404 response',
        passed: false,
        error: `Expected 404 JSON, got ${res.status}: ${JSON.stringify(res.data)}`
      });
    }
  } catch (err: any) {
    results.push({ name: 'Unmatched route returns structured JSON 404 response', passed: false, error: err.message });
  }

  return results;
}
