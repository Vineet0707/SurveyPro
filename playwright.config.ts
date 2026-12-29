import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:4273/'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  webServer: {
    command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4273',
    url: baseURL,
    reuseExistingServer: false,
  },
  use: { baseURL, channel: process.env.PW_CHANNEL || 'chrome' },
  reporter: 'list',
})
