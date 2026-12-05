import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./e2e',workers:1,retries:0,timeout:60000,use:{baseURL:'http://localhost:8081',browserName:'chromium',channel:'chrome',viewport:{width:390,height:844},screenshot:'only-on-failure'},webServer:{command:'node scripts/serve.mjs',url:'http://localhost:8081',reuseExistingServer:true}});
