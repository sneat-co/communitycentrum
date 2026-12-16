// Run from the repo root after deploying both landings with
// node scripts/activity-cost-smoke.mjs. Uses disposable browser contexts only.
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const listing = await page.goto('https://noticeboard.cc/caherconlish/social-basketball');
  assert.match(listing.headers()['x-robots-tag'], /noindex/);
  await page.fill('#players', '7');
  await page.waitForFunction(() => document.querySelector('#share').textContent === '€5 per person');
  await page.click('#dates button');
  await page.selectOption('#answer', 'maybe');
  await page.click('#participate button');
  await page.click('#closeBox');
  assert.match(await page.textContent('#mine'), /Maybe/);
  await page.click('#splitLink');
  await page.waitForSelector('#whatsapp[href]');
  const start = page.url();
  assert.equal(new URL(start).origin, 'https://togethered.app');
  const expectText = async (id, value) => assert.equal(await page.textContent('#'+id), value);
  await expectText('each', '€5');
  await expectText('extra', '+€5');
  await expectText('balance', '€0');
  assert.match(decodeURIComponent(await page.getAttribute('#whatsapp', 'href')), /7 people × €5 = €35/);
  for (const width of [320, 390, 900, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
  }
  async function closeSession(cash) {
    await page.click('#close');
    if (cash) await page.fill('#cash', cash);
    await page.click('#save');
    await page.waitForSelector('dialog', { state: 'hidden' });
  }
  await closeSession();
  await closeSession();
  await expectText('balance', '€5');
  await page.click('#next');
  await expectText('each', '—');
  await page.fill('#count', '8');
  await closeSession();
  await page.reload();
  await page.waitForSelector('#whatsapp[href]');
  await expectText('balance', '€7');
  await closeSession('33');
  await expectText('balance', '€5');
  await page.click('#setup summary');
  await page.fill('#group', 'Other group');
  await expectText('balance', '€0');
  const recipient = await browser.newPage();
  await recipient.goto(start);
  await recipient.waitForSelector('#whatsapp[href]');
  assert.equal(await recipient.textContent('#balance'), '€0');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
