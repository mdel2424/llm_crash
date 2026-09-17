/* Run the actual learner scenarios without requiring an installed skill. */
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const profiles = [
  { name: "desktop", width: 1280, height: 900, full: true },
  { name: "laptop", width: 1024, height: 768 },
  { name: "mobile", width: 390, height: 844, touch: true },
  { name: "narrow", width: 320, height: 740, touch: true },
  { name: "landscape", width: 844, height: 390 },
  { name: "reflow", width: 640, height: 900, dpr: 2 },
];

async function main() {
  const { exercise } = await import("./browser-scenarios.mjs");
  const output = path.resolve(process.argv[2] || "test-results/reading-path");
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined,
  });
  const results = [];
  try {
    for (const profile of profiles) {
      const context = await browser.newContext({
        viewport: { width: profile.width, height: profile.height },
        deviceScaleFactor: profile.dpr || 1,
        hasTouch: Boolean(profile.touch),
        reducedMotion: profile.full ? "no-preference" : "reduce",
        colorScheme: "dark",
        serviceWorkers: "block",
      });
      const errors = [];
      await context.route(/^https?:/, (route) => {
        errors.push("Unexpected network request: " + route.request().url());
        return route.abort();
      });
      const page = await context.newPage();
      page.setDefaultTimeout(8000);
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("requestfailed", (request) => errors.push("Failed request: " + request.url()));
      let assertions = 0;
      const check = (condition, description) => {
        assertions++;
        assert.ok(condition, profile.name + ": " + description);
      };
      const shot = async (name) => {
        await page.screenshot({ path: path.join(output, profile.name + "-" + name + ".png"), fullPage: true });
        if (name === "starting-point")
          await page.screenshot({ path: path.join(output, profile.name + "-opening-viewport.png") });
      };
      try {
        await page.goto(pathToFileURL(path.resolve("index.html")).href, { waitUntil: "load" });
        const visited = await exercise({ page, check, shot, profile });
        check(errors.length === 0, "no page errors, console errors, failed assets or network requests: " + errors.join("; "));
        results.push({ profile: profile.name, assertions, visited, errors, passed: true });
        console.log(`PASS ${profile.name}: ${assertions} assertions, all 12 lessons`);
      } catch (error) {
        await shot("failure");
        results.push({ profile: profile.name, assertions, errors, passed: false, failure: error.stack });
        console.error(error.stack);
      } finally {
        await context.close();
      }
    }
    // The new introduction must also work when progress cannot be persisted.
    const context = await browser.newContext({ reducedMotion: "reduce" });
    await context.addInitScript(() => {
      Object.defineProperty(window, "localStorage", { get() { throw new Error("Storage unavailable"); } });
    });
    const page = await context.newPage();
    await page.goto(pathToFileURL(path.resolve("index.html")).href);
    assert.ok(await page.locator(".guide").isVisible(), "introduction works without storage");
    await page.locator("#start-prediction").click();
    await page.locator('input[name="prediction"][value="1"]').check();
    await page.locator("#reveal").click();
    assert.ok(await page.locator("#live-visual").isVisible(), "experiment works without storage");
    await page.locator('.stage-nav [data-stage="transfer"]').click();
    await page.locator('input[name="transfer"][value="0"]').check();
    await page.locator("#check-transfer").click();
    assert.match(await page.locator("#transfer-result").innerText(), /That reasoning transfers/);
    results.push({ profile: "storage-blocked", assertions: 3, passed: true });
    console.log("PASS storage-blocked: introduction, experiment and application");
    await context.close();
  } finally {
    await browser.close();
    await fs.writeFile(path.join(output, "report.json"), JSON.stringify(results, null, 2) + "\n");
  }
  assert.ok(results.every((result) => result.passed), "Some browser profiles failed");
  console.log(`PASS: ${results.reduce((sum, result) => sum + result.assertions, 0)} assertions. Screenshots and report: ${output}`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
