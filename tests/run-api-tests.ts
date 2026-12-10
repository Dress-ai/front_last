/**
 * Unified Server API Autotests Runner for Web Client.
 * Runs complete integration suite against DressAI API Gateway.
 */

import { TestApiClient } from './helpers/apiClient.ts';
import { TEST_CONFIG } from './helpers/testConfig.ts';
import { runHealthGatewayTests } from './suites/01_health_gateway.test.ts';
import { runAuthSessionTests } from './suites/02_auth_session.test.ts';
import { runWardrobeApiTests } from './suites/03_wardrobe_api.test.ts';
import { runOutfitsApiTests } from './suites/04_outfits_api.test.ts';
import { runAiServiceApiTests } from './suites/05_ai_service_api.test.ts';
import { runCalendarApiTests } from './suites/06_calendar_api.test.ts';

interface TestResult {
  suite: string;
  name: string;
  passed: boolean;
  error?: string;
}

async function main() {
  console.log('\n======================================================');
  console.log('🚀 DressAI Web Client -> Server API Autotest Suite');
  console.log(`🌐 Target Server: ${TEST_CONFIG.baseUrl}`);
  console.log('======================================================\n');

  const client = new TestApiClient(TEST_CONFIG.baseUrl);
  const allResults: TestResult[] = [];

  // Pre-flight check: Is server reachable?
  try {
    const probe = await client.get('/health');
    console.log(`📡 Server status check: HTTP ${probe.status} (${probe.durationMs}ms)\n`);
  } catch (err: any) {
    console.error(`❌ [Connection Error] Cannot reach server at ${TEST_CONFIG.baseUrl}`);
    console.error(`   Details: ${err.message}`);
    console.error('\n💡 Убедитесь, что сервер запущен:');
    console.error('   cd backend.django && docker compose up -d\n');
    process.exit(1);
  }

  const suites: { name: string; runner: (client: TestApiClient) => Promise<{ name: string; passed: boolean; error?: string }[]> }[] = [
    { name: '1. Gateway & Healthcheck', runner: runHealthGatewayTests },
    { name: '2. Auth & Session Management', runner: runAuthSessionTests },
    { name: '3. Wardrobe Service', runner: runWardrobeApiTests },
    { name: '4. Outfits Service', runner: runOutfitsApiTests },
    { name: '5. AI Service Contract', runner: runAiServiceApiTests },
    { name: '6. Calendar Service', runner: runCalendarApiTests }
  ];

  for (const suite of suites) {
    console.log(`📦 Running Suite: ${suite.name}`);
    try {
      const results = await suite.runner(client);
      for (const res of results) {
        allResults.push({ suite: suite.name, ...res });
        if (res.passed) {
          console.log(`   ✅ PASS: ${res.name}`);
        } else {
          console.log(`   ❌ FAIL: ${res.name}`);
          if (res.error) {
            console.log(`      Error: ${res.error}`);
          }
        }
      }
    } catch (suiteErr: any) {
      console.log(`   💥 Suite threw fatal error: ${suiteErr.message}`);
      allResults.push({
        suite: suite.name,
        name: 'Suite execution',
        passed: false,
        error: suiteErr.message
      });
    }
    console.log('');
  }

  // Summary Report
  const passedCount = allResults.filter(r => r.passed).length;
  const failedCount = allResults.filter(r => !r.passed).length;
  const totalCount = allResults.length;

  console.log('======================================================');
  console.log('📊 Итоговый отчет автотестов API:');
  console.log(`   Всего тестов: ${totalCount}`);
  console.log(`   Успешно:      ${passedCount}`);
  console.log(`   Провалено:    ${failedCount}`);
  console.log('======================================================\n');

  if (failedCount > 0) {
    console.log('❌ Некоторые тесты завершились с ошибками.\n');
    process.exit(1);
  } else {
    console.log('🎉 Все автотесты сервера для Web успешно пройдены!\n');
    process.exit(0);
  }
}

main().catch(err => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
