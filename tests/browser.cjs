/* Browser-level checks for real interactions, responsive layouts and file://.
 * Optional development dependency only: npm install --no-save playwright.
 */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const url = process.argv[2] || 'http://127.0.0.1:8000/';
const output = path.join(__dirname, '../test-results');
fs.mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2
  });
  const errors = [],
    external = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('request', (r) => {
    if (
      !r.url().startsWith(url.replace(/\/$/, '')) &&
      !r.url().startsWith('data:') &&
      !r.url().startsWith('file:')
    )
      external.push(r.url());
  });
  await page.goto(url);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(output, 'desktop.png') });
  assert.equal(await page.locator('canvas').count(), 1);
  assert.equal(await page.locator('[data-chapter]').count(), 12);
  assert.equal(await page.evaluate(() => Sim.state.paused), true);
  await page.click('[data-expand="math"]');
  assert.ok(await page.locator('[data-detail="math"]').evaluate((el) => el.open));
  await page.click('[data-detail="quiz"] summary');
  await page.click('[data-answer="0"]');
  assert.match(await page.locator('#quiz-feedback').textContent(), /^Exactly/);
  await page.reload();
  assert.match(await page.locator('#quiz-feedback').textContent(), /^Exactly/);
  await page.click('#about-open');
  assert.ok(await page.locator('#about').evaluate((d) => d.open));
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#about').evaluate((d) => d.open), false);
  await page.click('#search-open');
  await page.fill('#search-input', 'backpropagation');
  assert.match(await page.locator('#search-results').textContent(), /Backpropagation/);
  await page.keyboard.press('Escape');
  await page.click('#notes-link');
  assert.equal(await page.locator('#sources .source-card').count(), 11);
  await page.keyboard.press('Escape');

  const select = async (i) => {
    await page.click('[data-chapter="' + i + '"]');
    await page.waitForTimeout(100);
  };
  const slider = async (id, value) => {
    await page.locator('#' + id).evaluate((el, v) => {
      el.value = String(v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, value);
  };
  for (let i = 0; i < 12; i++) {
    await select(i);
    assert.ok((await page.locator('#lesson-content').textContent()).length > 100);
    const r = await page.evaluate(() => Camera.state.viewport);
    assert.ok(r.h > 80 && r.w > 200);
  }
  await select(1);
  const dotBefore = await page.evaluate(() => UI.vectorData().dot);
  await slider('lab-angle', -130);
  assert.notEqual(await page.evaluate(() => UI.vectorData().dot), dotBefore);
  await select(2);
  await page.click('[data-query="0"]');
  assert.equal(await page.evaluate(() => UI.preview().attention[0][0][1]), 0);
  await page.uncheck('#lab-causal');
  assert.ok(await page.evaluate(() => UI.preview().attention[0][0][1] > 0));
  await page.check('#lab-causal');
  await page.selectOption('#lab-head', '1');
  assert.equal(await page.evaluate(() => UI.head()), 1);
  await page.fill('#lab-prompt', 'the bird flies over the river');
  await page.click('[data-action="apply-prompt"]');
  assert.equal(await page.evaluate(() => UI.preview().tokens.length), 6);
  await page.screenshot({ path: path.join(output, 'attention.png') });
  await select(4);
  const entropyBefore = await page.evaluate(() => UI.preview().entropy);
  await slider('lab-temperature', 0.1);
  assert.ok((await page.evaluate(() => UI.preview().entropy)) < entropyBefore);
  await page.click('[data-action="draw-twenty"]');
  assert.equal(await page.evaluate(() => UI.lab.draws), 20);
  await select(5);
  const lossBefore = await page.evaluate(() => LLM.loss(UI.training(), UI.training().train));
  await page.click('[data-action="train"]');
  assert.ok((await page.evaluate(() => LLM.loss(UI.training(), UI.training().train))) < lossBefore);
  assert.equal(await page.evaluate(() => UI.training().step), 20);
  await page.screenshot({ path: path.join(output, 'training.png') });
  await select(6);
  await slider('lab-chosen', 3);
  await slider('lab-rejected', -3);
  assert.ok(
    await page.evaluate(
      () => LLM.preference(UI.lab.chosen, UI.lab.rejected, UI.lab.beta).loss < 0.1
    )
  );
  await select(7);
  await slider('lab-attempts', 16);
  assert.match(await page.locator('#live-panel').textContent(), /16 independent attempts/);
  await select(8);
  await slider('lab-experts', 4);
  assert.equal(await page.evaluate(() => UI.expertData().selected.length), 4);
  await select(9);
  await slider('lab-context', 32768);
  assert.match(await page.locator('#live-panel').textContent(), /4.00 GiB/);
  await page.click('[data-action="memory-mode"]');
  await page.fill('#lab-query', 'training gradient');
  assert.equal(await page.evaluate(() => LLM.retrieve(UI.lab.query)[0].title), 'Training notes');
  await page.fill('#lab-query', 'zzzz');
  assert.match(await page.locator('#live-panel').textContent(), /No lexical overlap/);
  await select(10);
  await page.selectOption('#lab-patch', '8');
  assert.match(await page.locator('#live-panel').textContent(), /784/);
  await select(11);
  await slider('lab-evalN', 1000);
  assert.match(await page.locator('#live-panel').textContent(), /700 correct out of 1000/);
  await page.screenshot({ path: path.join(output, 'evaluation.png') });

  // Desktop -> portrait -> landscape must remeasure the actual canvas region.
  for (const size of [
    { width: 390, height: 844 },
    { width: 360, height: 740 },
    { width: 844, height: 390 }
  ]) {
    await page.setViewportSize(size);
    await page.evaluate(() => UI.select(0));
    await page.waitForTimeout(200);
    assert.ok(await page.locator('#menu-toggle').isVisible());
    const layout = await page.evaluate(() => ({
      r: Camera.state.viewport,
      scroll: document.documentElement.scrollWidth,
      width: innerWidth
    }));
    assert.ok(layout.r.h >= 70);
    assert.ok(layout.scroll <= layout.width + 1, 'no horizontal overflow');
    await page.screenshot({
      path: path.join(output, 'mobile-' + size.width + 'x' + size.height + '.png')
    });
    await page.click('#menu-toggle');
    await page.click('[data-chapter="2"]');
    await page.waitForTimeout(150);
    assert.ok(await page.locator('#lab-head').isVisible());
    await page.screenshot({
      path: path.join(output, 'attention-' + size.width + 'x' + size.height + '.png')
    });
  }
  assert.deepEqual(external, [], 'no external requests for the app');
  assert.deepEqual(errors, [], 'no console or page errors');
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto(pathToFileURL(path.join(__dirname, '../index.html')).href);
  await page.waitForTimeout(200);
  assert.ok(await page.evaluate(() => !!LLM && !!UI && !!Renderer));
  await page.click('[data-chapter="5"]');
  await page.click('[data-action="train"]');
  assert.equal(await page.evaluate(() => UI.training().step), 20);
  assert.deepEqual(errors, [], 'file:// works without page errors');
  await browser.close();
  console.log(
    'PASS: 12 chapters, expandable explanations, saved progress, search, dialogs, live math controls, training, routing, retrieval, sampling, responsive layouts, offline file://, and no app network requests.'
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
