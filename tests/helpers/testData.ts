/**
 * Test data generators for web-server integration tests
 */

import { TEST_CONFIG } from './testConfig.ts';

export function generateRandomUser() {
  const timestamp = Date.now().toString(36);
  const randomSuffix = Math.random().toString(36).substring(2, 6);
  const username = `${TEST_CONFIG.testUser.usernamePrefix}${timestamp}_${randomSuffix}`;
  const email = `${username}${TEST_CONFIG.testUser.emailDomain}`;

  return {
    email,
    username,
    password: TEST_CONFIG.testUser.password,
    password_confirm: TEST_CONFIG.testUser.password
  };
}

export function generateWardrobeItemPayload() {
  const suffix = Math.random().toString(36).substring(2, 6);
  return {
    name: `Тестовая вещь ${suffix}`,
    category_id: 1,
    color: 'черный',
    season: 'demi',
    style: 'casual',
    description: 'Создано автотестами для Web'
  };
}

export function generateCalendarEventPayload() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateStr = tomorrow.toISOString().split('T')[0];

  return {
    date: dateStr,
    title: 'Автотест: Выход в свет',
    description: 'Проверка синхронизации календаря с веб-клиентом'
  };
}
