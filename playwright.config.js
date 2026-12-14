import {defineConfig} from '@playwright/test'
export default defineConfig({
  testDir:'./e2e',
  workers:1,
  timeout:120000,
  use:{
    baseURL:process.env.DEMO_URL || 'http://127.0.0.1:5174',
    viewport:{width:1366,height:860},
    channel:process.env.BROWSER_CHANNEL || 'chrome',
    screenshot:'only-on-failure',
    actionTimeout:15000,
  },
})
