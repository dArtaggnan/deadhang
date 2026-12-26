import { defineConfig, devices } from '@playwright/test'

const { defaultBrowserType: _, ...iphone } = devices['iPhone 14']

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  timeout: 20_000,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173/deadhang/', locale: 'tr-TR', timezoneId: 'Europe/Istanbul' },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173/deadhang/', reuseExistingServer: true },
  projects: [
    { name: 'iphone', use: { ...iphone, browserName: 'webkit' }, testIgnore: /offline/ },
    { name: 'chromium', use: { ...iphone, browserName: 'chromium' }, testMatch: /offline|goals|history|moves|navigation|profile|program|reminders|session/ },
  ],
})
