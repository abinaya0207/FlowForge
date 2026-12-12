import { defineConfig } from '@playwright/test'
import { env } from 'node:process'

const port = env.FLOWFORGE_E2E_PORT ?? '5173'
if (!/^\d{4,5}$/.test(port)) throw new Error('FLOWFORGE_E2E_PORT must be a numeric port')
const baseURL = 'http://localhost:' + port
const previewRoot = env.FLOWFORGE_E2E_PORT ? ' dist/qa-preview --outDir .' : ''

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    channel: env.PLAYWRIGHT_CHANNEL,
    viewport: { width: 1440, height: 1000 },
    trace: 'off',
  },
  webServer: {
    command: 'npm run preview --' + previewRoot + ' --host 127.0.0.1 --port ' + port + ' --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
})
