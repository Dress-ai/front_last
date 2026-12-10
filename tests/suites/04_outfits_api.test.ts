/**
 * Suite 4: Outfits Service Endpoints (Outfits, Public, Popular, Favorites)
 */

import { TestApiClient } from '../helpers/apiClient.ts';

export async function runOutfitsApiTests(client: TestApiClient) {
  const results: { name: string; passed: boolean; error?: string }[] = [];

  // Test 1: Fetch user outfits list
  try {
    const res = await client.get('/api/outfits/outfits/');
    if (res.status === 200 && res.data && Array.isArray(res.data.results || res.data)) {
      results.push({ name: 'GET /api/outfits/outfits/ returns user outfits list', passed: true });
    } else {
      results.push({
        name: 'GET /api/outfits/outfits/ returns user outfits list',
        passed: false,
        error: `Expected 200, got ${res.status}: ${JSON.stringify(res.data)}`
      });
    }
  } catch (err: any) {
    results.push({ name: 'GET /api/outfits/outfits/ returns user outfits list', passed: false, error: err.message });
  }

  // Test 2: Fetch public community outfits
  try {
    const res = await client.get('/api/outfits/outfits/public/');
    if (res.status === 200 && res.data && Array.isArray(res.data.results || res.data)) {
      results.push({ name: 'GET /api/outfits/outfits/public/ returns public outfits feed', passed: true });
    } else {
      results.push({
        name: 'GET /api/outfits/outfits/public/ returns public outfits feed',
        passed: false,
        error: `Expected 200, got ${res.status}: ${JSON.stringify(res.data)}`
      });
    }
  } catch (err: any) {
    results.push({ name: 'GET /api/outfits/outfits/public/ returns public outfits feed', passed: false, error: err.message });
  }

  // Test 3: Fetch favorites
  try {
    const res = await client.get('/api/outfits/outfits/favorites/');
    if (res.status === 200 && res.data && Array.isArray(res.data.results || res.data)) {
      results.push({ name: 'GET /api/outfits/outfits/favorites/ returns favorites collection', passed: true });
    } else {
      results.push({
        name: 'GET /api/outfits/outfits/favorites/ returns favorites collection',
        passed: false,
        error: `Expected 200, got ${res.status}: ${JSON.stringify(res.data)}`
      });
    }
  } catch (err: any) {
    results.push({
      name: 'GET /api/outfits/outfits/favorites/ returns favorites collection',
      passed: false,
      error: err.message
    });
  }

  return results;
}
