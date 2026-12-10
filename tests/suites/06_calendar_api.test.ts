/**
 * Suite 6: Calendar Service Endpoints (Events CRUD, Date Filtering)
 */

import { TestApiClient } from '../helpers/apiClient.ts';
import { generateCalendarEventPayload } from '../helpers/testData.ts';

export async function runCalendarApiTests(client: TestApiClient) {
  const results: { name: string; passed: boolean; error?: string }[] = [];
  let createdEventId: string | null = null;
  const eventPayload = generateCalendarEventPayload();

  // Test 1: Fetch Calendar Events List
  try {
    const res = await client.get('/api/calendar-events/');
    if (res.status === 200 && res.data && Array.isArray(res.data.results || res.data)) {
      results.push({ name: 'GET /api/calendar-events/ returns events array', passed: true });
    } else {
      results.push({
        name: 'GET /api/calendar-events/ returns events array',
        passed: false,
        error: `Expected 200 with events, got ${res.status}: ${JSON.stringify(res.data)}`
      });
    }
  } catch (err: any) {
    results.push({ name: 'GET /api/calendar-events/ returns events array', passed: false, error: err.message });
  }

  // Test 2: Create Calendar Event
  try {
    const res = await client.post('/api/calendar-events/', eventPayload);
    if ((res.status === 201 || res.status === 200) && res.data?.id) {
      createdEventId = res.data.id;
      results.push({ name: 'POST /api/calendar-events/ creates new event', passed: true });
    } else {
      results.push({
        name: 'POST /api/calendar-events/ creates new event',
        passed: false,
        error: `Expected 201/200, got ${res.status}: ${JSON.stringify(res.data)}`
      });
    }
  } catch (err: any) {
    results.push({ name: 'POST /api/calendar-events/ creates new event', passed: false, error: err.message });
  }

  // Test 3: Delete created event
  if (createdEventId) {
    try {
      const res = await client.delete(`/api/calendar-events/${createdEventId}/`);
      if (res.status === 204 || res.status === 200) {
        results.push({ name: 'DELETE /api/calendar-events/{id}/ removes calendar event', passed: true });
      } else {
        results.push({
          name: 'DELETE /api/calendar-events/{id}/ removes calendar event',
          passed: false,
          error: `Expected 204/200, got ${res.status}`
        });
      }
    } catch (err: any) {
      results.push({
        name: 'DELETE /api/calendar-events/{id}/ removes calendar event',
        passed: false,
        error: err.message
      });
    }
  }

  return results;
}
