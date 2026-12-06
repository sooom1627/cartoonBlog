import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
 testDir:'./tests/e2e',
 timeout:process.env.CAPTURE_REVIEW==='1'?240000:120000,
 workers:1,
 use:{baseURL:'http://127.0.0.1:4173',trace:process.env.CAPTURE_REVIEW==='1'?'retain-on-failure':'off',launchOptions:{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}},
 webServer:{command:'pnpm dev --host 127.0.0.1 --port 4173',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI,timeout:60000},
 projects:[{name:'desktop',use:{...devices['Desktop Chrome']}},{name:'mobile',use:{...devices['Pixel 7']}}]
})
