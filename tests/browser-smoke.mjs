import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try{for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:3000');await page.locator('#root input').first().waitFor({timeout:15000});
assert.equal(await page.locator('#root').innerText().then(x=>x.includes('Interface error')),false);await page.getByRole('button',{name:/Create an account|Создать аккаунт/}).click();
await page.locator('#root input').first().fill('smoke_'+Date.now());
await page.locator('input[type=password]').fill('SmokeTestPassword123');
await page.getByRole('button',{name:/^(Register|Регистрация)$/}).click();
await page.locator('.shell').waitFor({timeout:15000});
assert.deepEqual(errors,[]);await page.close();
}}finally{await browser.close()}
