import { defineConfig, devices } from '@playwright/test';

const use = {
  locale: 'de-DE',
  timezoneId: 'Europe/Berlin',
  launchOptions: { executablePath: process.env.CHROMIUM_PATH },
};
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: true,
  fullyParallel: true,
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...use } },
    {
      name: 'webkit',
      use: { ...devices['iPhone 15'], locale: use.locale, timezoneId: use.timezoneId },
    },
  ],
  webServer: [
    {
      command: 'npx vite preview --base /lernpfad/ --port 4173 --strictPort',
      port: 4173,
      reuseExistingServer: true,
    },
    {
      command: 'npx vite --port 5173 --strictPort',
      port: 5173,
      reuseExistingServer: true,
      env: { LERNPFAD_SHARE: 'true', LERNPFAD_PACKS: 'true' },
    },
  ],
});
