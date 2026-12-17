// Optional browser smoke test. Requires Playwright and an installed Google Chrome.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { chromium, devices } = require('playwright');

const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript' };
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = path.resolve(root, '.' + pathname + (pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep) || !types[path.extname(file)]) {
      response.writeHead(404).end();
      return;
    }
    const content = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[path.extname(file)] }).end(content);
  } catch {
    response.writeHead(404).end();
  }
});

async function checkDashboard(browser, origin, name, options) {
  const context = await browser.newContext({ ...options, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + '/infrastructure-simulator/');
    const summary = page.locator('#chaos-summary');
    const chart = page.locator('#chaos-chart');
    const events = page.locator('#chaos-events');
    const run = page.getByRole('button', { name: 'Run experiment' });
    const chance = page.getByLabel('Failure chance (%)');
    const steps = page.getByLabel('Steps', { exact: true });

    await page.getByRole('button', { name: 'Route request' }).click();
    await page.getByRole('button', { name: 'Take offline ZRH' }).click();
    const health = await page.locator('#cluster-health').textContent();
    const routed = await page.locator('#routed-total').textContent();
    assert.match(health, /DEGRADED/);
    assert.equal(routed, '1 routed');
    await run.click();
    // Known default seed and parameters must reproduce the exact same display.
    const first = [await summary.textContent(), await chart.innerHTML(), await events.textContent()];
    assert.match(first[0], /simulated cluster availability/);
    assert.equal(await chart.locator('polyline').count(), 1);
    await run.click();
    assert.deepEqual([await summary.textContent(), await chart.innerHTML(), await events.textContent()], first);
    assert.equal(await page.locator('#cluster-health').textContent(), health);
    assert.equal(await page.locator('#routed-total').textContent(), routed);

    await chance.fill('0');
    await run.click();
    assert.match(await summary.textContent(), /^100\.00%/);
    assert.equal(await events.textContent(), 'No incidents');
    await chance.fill('100');
    await steps.fill('1');
    await run.click();
    assert.match(await summary.textContent(), /^0\.00%/);
    assert.equal(await events.locator('li').count(), 3);
    const previous = await summary.textContent();
    await steps.fill('501');
    await run.click();
    assert.equal(await steps.evaluate(input => input.validity.valid), false);
    assert.equal(await summary.textContent(), previous);
    await steps.fill('500');
    await run.click();
    assert.equal(await events.locator('li').count(), 24);

    const sizes = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      form: document.querySelector('#chaos-form').scrollWidth,
      formWidth: document.querySelector('#chaos-form').clientWidth,
    }));
    assert.ok(sizes.document <= sizes.viewport, JSON.stringify(sizes));
    assert.ok(sizes.form <= sizes.formWidth, JSON.stringify(sizes));
    assert.deepEqual(errors, []);
    console.log(name + ': deterministic results, boundaries, isolation, no horizontal overflow or page errors');
  } finally {
    await context.close();
  }
}

(async () => {
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    const origin = 'http://127.0.0.1:' + server.address().port;
    await checkDashboard(browser, origin, 'Desktop 1440px', { viewport: { width: 1440, height: 900 } });
    await checkDashboard(browser, origin, 'iPhone 13 emulation (Chromium)', devices['iPhone 13']);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
