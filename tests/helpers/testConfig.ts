/**
 * Configuration for Server API Integration Autotests (Web Client perspective)
 */

export const TEST_CONFIG = {
  // Target server URL (API Gateway)
  baseUrl: process.env.API_URL || process.env.VITE_API_URL || 'http://localhost:8080',
  
  // Timeout for HTTP requests in ms
  timeoutMs: 15000,
  
  // Test user credentials template (randomized per test run to prevent collision)
  testUser: {
    usernamePrefix: 'web_autotest_',
    password: 'TestPassword123!',
    emailDomain: '@dressai-test.local'
  }
};
