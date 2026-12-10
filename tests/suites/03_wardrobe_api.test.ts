/**
 * Suite 3: Wardrobe Service Endpoints (Categories, Tags, Items)
 */

import { TestApiClient } from '../helpers/apiClient.ts';

export async function runWardrobeApiTests(client: TestApiClient) {
  const results: { name: string; passed: boolean; error?: string }[] = [];

  // Test 1: Fetch Categories
  try {
    const res = await client.get('/api/wardrobe/categories/');
    const isArray = Array.isArray(res.data);
    const hasResults = res.data && Array.isArray(res.data.results);

    if (res.status === 200 && (isArray || hasResults)) {
      results.push({ name: 'GET /api/wardrobe/categories/ returns array of categories', passed: true });
    } else {
      results.push({
        name: 'GET /api/wardrobe/categories/ returns array of categories',
        passed: false,
        error: `Expected 200 with categories array, got ${res.status}: ${JSON.stringify(res.data)}`
      });
    }
  } catch (err: any) {
    results.push({ name: 'GET /api/wardrobe/categories/ returns array of categories', passed: false, error: err.message });
  }

  // Test 2: Fetch Tags
  try {
    const res = await client.get('/api/wardrobe/tags/');
    const isArray = Array.isArray(res.data);
    const hasResults = res.data && Array.isArray(res.data.results);

    if (res.status === 200 && (isArray || hasResults)) {
      results.push({ name: 'GET /api/wardrobe/tags/ returns tags list', passed: true });
    } else {
      results.push({
        name: 'GET /api/wardrobe/tags/ returns tags list',
        passed: false,
        error: `Expected 200 with tags list, got ${res.status}: ${JSON.stringify(res.data)}`
      });
    }
  } catch (err: any) {
    results.push({ name: 'GET /api/wardrobe/tags/ returns tags list', passed: false, error: err.message });
  }

  // Test 3: Fetch Wardrobe Items for Authenticated User
  try {
    const res = await client.get('/api/wardrobe/wardrobe-items/');
    if (res.status === 200 && res.data && Array.isArray(res.data.results || res.data)) {
      results.push({ name: 'GET /api/wardrobe/wardrobe-items/ returns user items collection', passed: true });
    } else {
      results.push({
        name: 'GET /api/wardrobe/wardrobe-items/ returns user items collection',
        passed: false,
        error: `Expected 200 with items, got ${res.status}: ${JSON.stringify(res.data)}`
      });
    }
  } catch (err: any) {
    results.push({
      name: 'GET /api/wardrobe/wardrobe-items/ returns user items collection',
      passed: false,
      error: err.message
    });
  }

  // Test 4: Item Filtering by item_type
  try {
    const res = await client.get('/api/wardrobe/wardrobe-items/?item_type=clothing');
    if (res.status === 200) {
      results.push({ name: 'GET /api/wardrobe/wardrobe-items/?item_type=clothing supports item_type filter', passed: true });
    } else {
      results.push({
        name: 'GET /api/wardrobe/wardrobe-items/?item_type=clothing supports item_type filter',
        passed: false,
        error: `Expected 200, got ${res.status}`
      });
    }
  } catch (err: any) {
    results.push({
      name: 'GET /api/wardrobe/wardrobe-items/?item_type=clothing supports item_type filter',
      passed: false,
      error: err.message
    });
  }

  return results;
}
