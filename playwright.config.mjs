// 사파리 엔진(WebKit)으로 주요 화면을 실제로 돌려 본다: npm run e2e
import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/`,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    serviceWorkers: 'block',      // 오프라인 테스트만 따로 켠다 (켜 두면 외부 주소를 바꿔치기할 수 없음)
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'iphone', use: { ...devices['iPhone 13'] } },
    { name: 'mac-safari', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: { command: `python3 -m http.server ${PORT}`, port: PORT, reuseExistingServer: !process.env.CI, stdout: 'ignore', stderr: 'ignore' },
});
