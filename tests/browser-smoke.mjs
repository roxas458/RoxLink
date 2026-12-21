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
await page.evaluate(async()=>{const r=await fetch('/api/groups',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'UX test group'})});if(!r.ok)throw Error('Group creation '+r.status);});
if(viewport.width>700)await page.locator('.rail button.logo').click();else await page.locator('.mobile-nav').getByRole('button',{name:/Friends|Друзья/i}).click();
await page.locator('.social').waitFor();
await page.locator('.conversation-row').filter({hasText:'UX test group'}).first().click();
await page.locator('.group-thread').waitFor();
const long='x'.repeat(1800);
await page.locator('.group-thread .dm-compose').getByRole('textbox').fill(long);
await page.locator('.group-thread .dm-compose button').click();
await page.locator('.group-thread .dm-text').filter({hasText:long}).waitFor();
const preference=await page.evaluate(async()=>{const r=await fetch('/api/presence/preferences');return r.json()});
assert.equal(preference.share_presence,false);
await page.locator('.group-thread .interaction-menu summary').first().click();
await page.locator('.group-thread .interaction-menu').first().getByRole('button',{name:/^(Reply|Ответить)$/}).click();
await page.locator('.group-thread .reply-bar').waitFor();
await page.locator('.group-thread .reply-bar button').click();
await page.locator('.group-thread .conversation-search summary').last().click();
await page.locator('.group-thread .conversation-search input').fill('xxxx');
await page.locator('.group-thread .conversation-search form button').click();
await page.locator('.group-thread .conversation-search article').first().waitFor();

assert.ok(await page.locator('.group-thread').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
assert.deepEqual(errors,[]);await page.close();
}}finally{await browser.close()}
