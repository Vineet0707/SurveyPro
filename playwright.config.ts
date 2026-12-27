import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:4173/'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173',
    url: baseURL,
    reuseExistingServer: true,
  },
  use: { baseURL, channel: process.env.PW_CHANNEL || 'chrome' },
  reporter: 'list',
})
