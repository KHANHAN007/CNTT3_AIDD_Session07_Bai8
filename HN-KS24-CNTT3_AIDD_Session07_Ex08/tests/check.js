import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {createServer} from 'vite';
import {checkApi} from './api.js';

const output = process.argv[2] || 'test-results';
mkdirSync(output, {recursive: true});
const cwd = mkdtempSync(join(tmpdir(), 'equipment-check-'));
mkdirSync(join(cwd, 'server'));
for (const file of ['server/index.js', 'server/db.js', 'server/show-bookings.js', 'package.json']) {
  copyFileSync(file, join(cwd, file));
}
if (process.argv.includes('--copy-data')) copyFileSync('server/data.db', join(cwd, 'server/data.db'));
const child = spawn(process.execPath, ['server/index.js'], {cwd, stdio: ['ignore', 'pipe', 'inherit']});
const closed = once(child, 'close');
let web, browser;
try {
  await Promise.race([once(child.stdout, 'data'), closed.then(() => {throw Error('Không khởi động được API');})]);
  await checkApi(cwd, output);
  web = await createServer({server: {port: 5190, strictPort: true, host: '127.0.0.1'}});
  await web.listen();
  browser = await chromium.launch({channel: 'chrome'});
  const page = await browser.newPage({viewport: {width: 1080, height: 510}});
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const capture = name => page.screenshot({path: join(output, name + '.png'), fullPage: true});
  await page.goto('http://127.0.0.1:5190');
  await page.locator('.room-card').first().waitFor();
  assert.deepEqual(await page.locator('.room-name').allTextContents(), ['Phòng Sen','Phòng Trúc','Phòng Mai']);
  await capture('rooms');
  await page.locator('.room-card').nth(1).getByRole('button').click();
  await page.locator('select option').first().waitFor({state: 'attached'});
  assert.equal(await page.locator('select').inputValue(), '2');
  await page.getByLabel('Nội dung').fill('Kiểm tra biểu mẫu cũ');
  await page.locator('form button').click();
  await page.getByText('Đã đặt phòng', {exact: true}).waitFor();
  await capture('booking');
  await page.getByRole('button', {name: 'Lịch của tôi'}).click();
  for (const [title, room] of [['Họp nhóm tuần','Phòng Sen'], ['Demo cho khách','Phòng Mai'], ['Kiểm tra biểu mẫu cũ','Phòng Trúc']]) {
    assert.equal(await page.locator('article').filter({hasText: title}).locator('.booking-room').innerText(), room);
  }
  await capture('my-bookings');
  assert.deepEqual(errors, []);
  console.log('ĐẠT | 3 màn hình, đặt lịch bằng biểu mẫu cũ và đọc lại trên thẻ');
  for (const name of ['task1','task2']) {
    const path = join(output, name + '.txt');
    if (!existsSync(path)) continue;
    await page.setContent('<style>body{background:#102032;color:#eff6ff;margin:34px}pre{font:17px/1.8 Consolas,monospace;white-space:pre-wrap}h2{color:#7ce3d1;font:600 24px Segoe UI}</style><h2></h2><pre></pre>');
    await page.locator('h2').evaluate((el, text) => el.textContent = text, name === 'task1' ? '01  /  Kiểm tra dữ liệu SQLite' : '02  /  Kiểm tra API thiết bị');
    await page.locator('pre').evaluate((el, text) => el.textContent = text, readFileSync(path, 'utf8'));
    await page.setViewportSize({width: 1260, height: name === 'task1' ? 300 : 450});
    await capture(name);
  }
} finally {
  await browser?.close();
  await web?.close();
  child.kill();
  await closed;
  rmSync(cwd, {recursive: true});
}
