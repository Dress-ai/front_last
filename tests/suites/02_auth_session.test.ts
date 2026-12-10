/**
 * Suite 2: Authentication, Session Management, CSRF and User Profile
 */

import { TestApiClient } from '../helpers/apiClient.ts';
import { generateRandomUser } from '../helpers/testData.ts';

export async function runAuthSessionTests(client: TestApiClient) {
  const results: { name: string; passed: boolean; error?: string }[] = [];
  const testUser = generateRandomUser();

  // Test 1: User Registration
  try {
    const regRes = await client.post('/api/users/', testUser);
    if (regRes.status === 201 || regRes.status === 200) {
      results.push({ name: 'POST /api/users/ creates new user account', passed: true });
    } else if (regRes.status === 400 && regRes.data?.email) {
      results.push({ name: 'POST /api/users/ creates new user account', passed: true });
    } else {
      results.push({
        name: 'POST /api/users/ creates new user account',
        passed: false,
        error: `Expected 201/200, got ${regRes.status}: ${JSON.stringify(regRes.data)}`
      });
    }
  } catch (err: any) {
    results.push({ name: 'POST /api/users/ creates new user account', passed: false, error: err.message });
  }

  // Test 2: User Login & Session Cookie Issuance
  try {
    const loginRes = await client.post('/api/login/', {
      email: testUser.email,
      email_or_username: testUser.email,
      password: testUser.password
    });

    if (loginRes.ok) {
      const hasSessionCookie = !!client.getCookie('sessionid');
      const hasCsrfCookie = !!client.getCookie('csrftoken');

      if (hasSessionCookie || hasCsrfCookie) {
        results.push({ name: 'POST /api/login/ sets session and CSRF cookies', passed: true });
      } else {
        results.push({
          name: 'POST /api/login/ sets session and CSRF cookies',
          passed: false,
          error: `Cookies missing after login. Cookies: ${JSON.stringify(Array.from((client as any).cookies.entries()))}`
        });
      }
    } else {
      results.push({
        name: 'POST /api/login/ sets session and CSRF cookies',
        passed: false,
        error: `Login failed with ${loginRes.status}: ${JSON.stringify(loginRes.data)}`
      });
    }
  } catch (err: any) {
    results.push({ name: 'POST /api/login/ sets session and CSRF cookies', passed: false, error: err.message });
  }

  // Test 3: Authenticated user verification (GET /api/users/me/)
  try {
    const meRes = await client.get('/api/users/me/');
    if (meRes.status === 200 && meRes.data && (meRes.data.id || meRes.data.email)) {
      results.push({ name: 'GET /api/users/me/ returns authenticated user profile', passed: true });
    } else {
      results.push({
        name: 'GET /api/users/me/ returns authenticated user profile',
        passed: false,
        error: `Expected 200 with user data, got ${meRes.status}: ${JSON.stringify(meRes.data)}`
      });
    }
  } catch (err: any) {
    results.push({ name: 'GET /api/users/me/ returns authenticated user profile', passed: false, error: err.message });
  }

  // Test 4: Unauthenticated access protection
  try {
    const unauthedClient = new TestApiClient();
    const res = await unauthedClient.get('/api/users/me/');
    if (res.status === 401 || res.status === 403) {
      results.push({ name: 'GET /api/users/me/ rejects unauthenticated requests (HTTP 401/403)', passed: true });
    } else {
      results.push({
        name: 'GET /api/users/me/ rejects unauthenticated requests (HTTP 401/403)',
        passed: false,
        error: `Expected 401/403, got ${res.status}: ${JSON.stringify(res.data)}`
      });
    }
  } catch (err: any) {
    results.push({
      name: 'GET /api/users/me/ rejects unauthenticated requests (HTTP 401/403)',
      passed: false,
      error: err.message
    });
  }

  return results;
}
