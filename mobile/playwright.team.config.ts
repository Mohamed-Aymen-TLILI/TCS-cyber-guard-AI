import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./e2e-team',workers:1,timeout:120000,use:{baseURL:process.env.TEAM_TEST_URL||'http://localhost:8082',browserName:'chromium',channel:'chrome',viewport:{width:390,height:844},screenshot:'only-on-failure'},webServer:{command:'node scripts/serve-team.mjs',url:'http://localhost:8082',reuseExistingServer:true}});
