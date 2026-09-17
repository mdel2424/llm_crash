/* Actual learner controls; all twelve lessons, offline, at every harness profile. */
export async function exercise({ page, check, shot, profile }) {
  const units = [
    "overview",
    "vectors",
    "attention",
    "block",
    "predict",
    "training",
    "alignment",
    "reasoning",
    "experts",
    "memory",
    "multimodal",
    "evaluation",
  ];
  const answers = [1, 1, 2, 1, 2, 0, 0, 1, 1, 2, 1, 0],
    transfers = [0, 2, 0, 1, 1, 2, 1, 2, 2, 0, 2, 1],
    visited = [];
  const capture = profile.name === "desktop" || profile.name === "mobile";
  const snap = async (name) => {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await shot(name);
  };
  const text = (selector) => page.locator(selector).innerText();
  const act = (action) => page.locator(`[data-action="${action}"]`).click();
  const set = async (key, value) => {
    const input = page.locator("#param-" + key);
    const tag = await input.evaluate((e) => e.tagName);
    if (tag === "SELECT") await input.selectOption(String(value));
    else if ((await input.getAttribute("type")) === "checkbox")
      await input.setChecked(value);
    else await input.fill(String(value));
  };
  const openUnit = async (id) => {
    if (profile.width <= 650) {
      await page.locator("#menu-toggle").click();
    }
    await page.locator(`[data-unit="${id}"]`).click();
    await page.waitForFunction(
      (id) =>
        document.querySelector('.chapter-link[aria-current="page"]').dataset
          .unit === id,
      id,
    );
  };
  const noOverflow = async (label) =>
    check(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
      label + " reflows without horizontal page overflow",
    );
  check(
    (await page.locator(".chapter-link").count()) === 12,
    "all twelve lessons in index",
  );
  check(
    (await page.locator("canvas").count()) === 0,
    "no isometric canvas or town in active site",
  );
  check((await text(".lesson-head h1")).includes("continue a sentence"), "opening names the concrete starting task");
  check((await text(".guide")).includes("the cat sat on the"), "opening uses the shared example sentence");
  if (capture) await snap("starting-point");
  await page.locator(".course-map summary").click();
  check((await page.locator(".course-map li").count()) === 4, "course roadmap explains the four parts");
  await noOverflow("expanded course map");
  await page.locator(".course-map summary").click();
  await page.locator("#about-open").click();
  check(await page.locator("#about").evaluate((e) => e.open), "About opens");
  await page.keyboard.press("Escape");
  check(
    !(await page.locator("#about").evaluate((e) => e.open)),
    "Escape closes About",
  );
  check(
    await page
      .locator("#about-open")
      .evaluate((e) => document.activeElement === e),
    "dialog focus returns",
  );
  for (let i = 0; i < units.length; i++) {
    const id = units[i];
    if (i) await openUnit(id);
    check(await page.locator(".guide").isVisible(), id + ": explanation comes first");
    check((await page.locator('input[name="prediction"]').count()) === 0, id + ": no unexplained quiz on arrival");
    check(await page.locator('.stage-nav [data-stage="explore"]').isDisabled(), id + ": experiment waits for prediction");
    check((await text(".lesson-connection")).length > 70, id + ": introduction connects to the learning path");
    await page.locator(".guide-refresher summary").first().click();
    check(await page.locator(".guide-refresher dl").isVisible(), id + ": vocabulary expands locally");
    await page.locator(".guide-refresher summary").last().click();
    await noOverflow(id + " expanded introduction");
    if (capture && id === "vectors") await snap("text-to-vectors");
    await page.locator("#start-prediction").click();
    check(await page.evaluate(() => window.scrollY < 2), id + ": next stage starts at the top");
    check(
      await page.locator("#reveal").isDisabled(),
      id + ": prediction precedes reveal",
    );
    check(
      (await page.locator("#math").count()) === 0,
      id + ": formalism waits for the experiment",
    );
    if (!i) {
      if (capture) await snap("first-interaction");
      await page.locator('input[name="prediction"][value="0"]').check();
      await page.locator('.stage-nav [data-stage="learn"]').click();
      await page.locator("#start-prediction").click();
      check(await page.locator('input[name="prediction"][value="0"]').isChecked(), "rereading preserves an unsubmitted prediction");
    }
    await page
      .locator(`input[name="prediction"][value="${i === 0 ? 0 : answers[i]}"]`)
      .check();
    await page.locator("#reveal").click();
    check(
      (await page.locator("#live-visual").count()) === 1,
      id + ": reveal works, including a wrong prediction",
    );
    await noOverflow(id + " explore");
    if (!i) {
      const before = await text("#live-visual");
      await page.locator('.stage-nav [data-stage="learn"]').click();
      await page.locator('.stage-nav [data-stage="explore"]').click();
      check((await text("#live-visual")) === before, "rereading preserves the computed experiment");
    }
    switch (id) {
      case "overview": {
        check(
          (await text("#visual-caption")).includes("6 tokens"),
          "append adds exactly one token",
        );
        const initial = await text("#live-visual");
        await act("append");
        check(
          (await text("#visual-caption")).includes("7 tokens"),
          "generation uses growing prefix",
        );
        await act("rewind");
        check(
          (await text("#live-visual")) === initial,
          "history restores the exact previous result",
        );
        await page.locator("#prompt-input").fill("");
        await act("prompt");
        check(
          (await text("#visual-caption")).includes("5 tokens"),
          "empty prompt uses stated default",
        );
        await page.locator("#prompt-input").fill("unfamiliar cat");
        await act("prompt");
        check(
          (await text("#live-visual")).includes("ID 0"),
          "unknown tokens surfaced",
        );
        await page.locator("#prompt-input").fill("the ".repeat(23));
        await act("prompt");
        check(
          (await text("#visual-caption")).includes("limited to 20 tokens"),
          "token cap surfaced",
        );
        check(
          await page.locator('[data-action="append"]').isDisabled(),
          "append stops at context cap",
        );
        break;
      }
      case "vectors": {
        check(
          (await text(".vector-readout")).includes("6.00"),
          "doubling vector doubles dot product",
        );
        await act("perpendicular");
        check(
          (await text(".vector-readout")).includes("0.00"),
          "perpendicular counterexample",
        );
        await act("zero-vector");
        check(
          (await text(".vector-readout")).includes("undefined"),
          "zero-vector cosine is undefined",
        );
        await set("x", 2);
        await set("y", 2);
        await page.locator("#live-visual").focus();
        await page.keyboard.press("ArrowRight");
        check(
          (await page.locator("#param-x").inputValue()) === "2.1",
          "arrow keys move vector",
        );
        const plot = await page.locator("#vector-svg").boundingBox();
        await page.mouse.move(
          plot.x + plot.width * 0.65,
          plot.y + plot.height * 0.35,
        );
        await page.mouse.down();
        await page.mouse.move(
          plot.x + plot.width * 0.7,
          plot.y + plot.height * 0.4,
          { steps: 5 },
        );
        await page.mouse.up();
        check(
          (await page.locator("#param-x").inputValue()) !== "2.1",
          "direct pointer dragging changes coordinates",
        );
        await page.locator("#live-visual").dispatchEvent("pointercancel");
        await set("x", 4);
        await set("y", 4);
        await noOverflow("extreme vector");
        await set("x", 2);
        await set("y", 2);
        await page.locator("#math summary").click();
        check(
          await page.locator("#math").evaluate((e) => e.open),
          "optional formal bridge opens",
        );
        if (capture) await snap("formal-bridge");
        check(
          (await text("#prediction-note")).includes("cleared"),
          "input changes invalidate prediction",
        );
        break;
      }
      case "attention": {
        check(
          (await text("#observation")).includes("5.00"),
          "equal allowed weights mix 2 and 8 to 5",
        );
        await set("future", 20);
        check(
          (await text("#observation")).includes("5.00"),
          "masked future value has no influence",
        );
        await set("causal", false);
        check(
          !(await text("#observation")).includes("is 5.00"),
          "removing mask exposes future influence",
        );
        check(
          (await text("#live-visual")).includes("20"),
          "changed future value visible",
        );
        await set("qx", -3);
        await set("qy", 3);
        await noOverflow("attention extremes");
        if (capture) await snap("counterexample");
        break;
      }
      case "block": {
        await page.evaluate(() => {
          window.traceCalls = 0;
          const original = Labs.trace;
          Labs.trace = (...args) => {
            window.traceCalls++;
            return original(...args);
          };
        });
        const traceBefore = await page.evaluate(() => window.traceCalls);
        await act("replay");
        check(
          (await text(".snapshot")).includes("Embedding"),
          "replay returns to first state",
        );
        await act("next-step");
        check(
          (await text(".snapshot")).includes("Position"),
          "step forward reaches positions",
        );
        const stream = await page.locator("#live-visual svg").innerHTML();
        await set("step", 4);
        check(
          (await page.locator("#live-visual svg").innerHTML()) === stream,
          "zero attention preserves incoming residual vector",
        );
        await act("back-step");
        check(
          (await text(".snapshot")).includes("attention update"),
          "reverse step works",
        );
        check(
          (await page.evaluate(() => window.traceCalls)) === traceBefore,
          "replay and history reuse stored computation",
        );
        await set("zero", false);
        await set("layers", 3);
        check(
          (await page.locator("#param-step").getAttribute("max")) === "14",
          "three distinct blocks recorded",
        );
        for (let step = 0; step <= 14; step++) await set("step", step);
        check(
          (await text(".snapshot")).includes("Final normalization"),
          "all block stages reachable",
        );
        if (profile.full) {
          await act("replay");
          await act("play");
          await page.waitForTimeout(1450);
          await act("play");
          const held = await page.locator("#param-step").inputValue();
          await page.waitForTimeout(1450);
          check(
            (await page.locator("#param-step").inputValue()) === held,
            "pause freezes playback",
          );
          await act("play");
          await set("layers", 1);
          const edited = await page.locator("#param-step").inputValue();
          await page.waitForTimeout(1450);
          check(
            (await page.locator("#param-step").inputValue()) === edited,
            "editing during playback cancels timer",
          );
          await act("play");
          await page.emulateMedia({ reducedMotion: "reduce" });
          await page.waitForTimeout(50);
          check(
            await page.locator('[data-action="play"]').isDisabled(),
            "preference change pauses and disables timed playback",
          );
          const reduced = await page.locator("#param-step").inputValue();
          await page.waitForTimeout(1450);
          check(
            (await page.locator("#param-step").inputValue()) === reduced,
            "reduced motion preserves state",
          );
          await page.emulateMedia({ reducedMotion: "no-preference" });
          await set("step", 5);
          await act("play");
          await page.waitForTimeout(1450);
          check(
            (await page.locator("#param-step").inputValue()) === "6",
            "resume completes exact last state",
          );
        } else
          check(
            await page.locator('[data-action="play"]').isDisabled(),
            "reduced motion uses manual snapshots",
          );
        break;
      }
      case "predict": {
        check(
          (await text("#observation")).includes("91.8%"),
          "temperature produces known probability",
        );
        await set("temperature", 1);
        await set("cutoff", 0.5);
        check(
          (await text("#observation")).includes("retains 1"),
          "top-p keeps minimal leading set",
        );
        await act("sample");
        check(
          (await text("#live-visual")).includes("A 100"),
          "one-token support gives all 100 samples to A",
        );
        const sampled = await text("#live-visual");
        await act("sample-replay");
        check(
          (await text("#live-visual")) === sampled,
          "sampling replay does not add draws",
        );
        await set("cutoff", 1);
        await set("temperature", 2);
        check(
          !(await text("#live-visual")).includes("100 seeded"),
          "parameter changes clear stale samples",
        );
        break;
      }
      case "training": {
        check(
          (await text("#observation")).includes("step 20"),
          "initial reveal executes 20 real steps",
        );
        await set("history", 0);
        check(
          (await text("#observation")).includes("3.87"),
          "initial loss retained",
        );
        await set("rate", 5);
        await act("train");
        check(
          (await text("#observation")).includes("step 40"),
          "training progresses from model, not view history",
        );
        await set("shifted", 1);
        check(
          (await text("#observation")).includes("step 0"),
          "dataset change resets training",
        );
        await act("train");
        check(
          (await text("#visual-caption")).includes("distribution shift"),
          "shift is clearly labeled",
        );
        await act("restart-training");
        check(
          (await text("#observation")).includes("step 0"),
          "training reset restarts history",
        );
        break;
      }
      case "alignment": {
        check((await text("#observation")).includes("0.474"), "known DPO loss");
        await act("shift-pair");
        check(
          (await text("#observation")).includes("0.474"),
          "equal shifts preserve preference loss",
        );
        await set("chosen", -2);
        await set("rejected", 2);
        await set("beta", 1);
        check(
          (await text("#observation")).includes("4.018"),
          "stable loss at negative margin",
        );
        break;
      }
      case "reasoning": {
        check(
          (await text("#observation")).includes("68.4%"),
          "four independent attempts computed",
        );
        await set("attempts", 12);
        await set("success", 0);
        check(
          (await text("#observation")).includes("0.0%"),
          "zero success remains zero",
        );
        await set("success", 1);
        check(
          (await text("#observation")).includes("100.0%"),
          "certainty boundary",
        );
        await set("success", 0.25);
        await set("attempts", 4);
        if (capture) await snap("generalization");
        break;
      }
      case "experts": {
        check(
          (await page.locator(".expert.selected").count()) === 4,
          "four active gates",
        );
        await set("experts", 1);
        check(
          (await page.locator(".expert.selected").count()) === 1,
          "top-one selection",
        );
        check(
          (await text(".expert.selected")).includes("100.0%"),
          "one selected gate renormalizes to one",
        );
        const before = await text(".expert.selected");
        await set("angle", 180);
        check(
          (await text(".expert.selected")) !== before,
          "direction changes routing",
        );
        await set("experts", 8);
        check(
          (await page.locator(".expert.selected").count()) === 8,
          "all experts boundary",
        );
        break;
      }
      case "memory": {
        check(
          (await text("#observation")).includes("1024 MiB"),
          "double context doubles cache",
        );
        await set("heads", 4);
        check(
          (await text("#observation")).includes("512 MiB"),
          "halving KV heads cancels doubling context",
        );
        await set("context", 32768);
        check(
          (await text("#observation")).includes("2048 MiB"),
          "storage units remain correct",
        );
        await page.locator("#retrieval-query").fill("river water");
        check(
          (await page.locator(".doc-result strong").first().innerText()) ===
            "River field guide",
          "TF-IDF ranks matching note",
        );
        await page.locator("#retrieval-query").fill("zzzzz");
        check(
          (await text("#retrieval-results")).includes("No matching terms"),
          "zero overlap is surfaced",
        );
        break;
      }
      case "multimodal": {
        check(
          (await text("#observation")).includes("784"),
          "halving patch side quadruples count",
        );
        await set("size", 448);
        check(
          (await text("#observation")).includes("3,136"),
          "doubling both dimensions quadruples again",
        );
        await set("patch", 32);
        check(
          (await text("#observation")).includes("196"),
          "combined size and patch change",
        );
        break;
      }
      case "evaluation": {
        check(
          (await text("#observation")).includes("67.1% to 72.8%"),
          "known Wilson interval",
        );
        await set("n", 10);
        await set("accuracy", 0);
        check(
          (await text("#observation")).includes("0.0% to 27.8%"),
          "zero-success boundary",
        );
        await set("accuracy", 100);
        check(
          (await text("#observation")).includes("72.2% to 100.0%"),
          "all-success boundary",
        );
        await set("n", 10000);
        await noOverflow("confidence interval extremes");
        break;
      }
    }
    await page.locator('.stage-nav [data-stage="transfer"]').click();
    check(
      await page.locator("#check-transfer").isDisabled(),
      id + ": transfer requires a choice",
    );
    check(
      (await text("#transfer-result")) === "",
      id + ": no transfer answer before commitment",
    );
    await page
      .locator(`input[name="transfer"][value="${transfers[i]}"]`)
      .check();
    await page.locator("#check-transfer").click();
    check(
      (await text("#transfer-result")).includes("That reasoning transfers."),
      id + ": transfer feedback explains the mechanism",
    );
    if (capture && id === "evaluation") await snap("transfer");
    await noOverflow(id + " transfer");
    check((await text(".next-connection")).length > 80, id + ": conclusion explains where the idea leads");
    if (!i) {
      await act("next-unit");
      await page.locator(".guide").waitFor({ state: "visible" });
      check(await page.locator(".guide").isVisible(), "next-lesson button starts the next explanation");
      check((await page.locator('.chapter-link[aria-current="page"]').getAttribute("data-unit")) === "vectors", "next lesson follows the recommended path");
    }
    visited.push(id + ":understand/predict/experiment/apply");
  }
  check(
    (await text("#progress-count")) === "12 / 12",
    "progress records all transfer attempts",
  );
  await page.reload();
  check(
    (await text("#progress-count")) === "12 / 12",
    "progress survives reload",
  );
  check(await page.locator(".guide").isVisible(), "reload returns to the lesson explanation while retaining progress");
  await page.locator("#start-prediction").click();
  await page.locator('input[name="prediction"][value="0"]').check();
  await page.locator("#reveal").click();
  await page.locator('.stage-nav [data-stage="learn"]').click();
  await page.locator("#start-prediction").click();
  check(await page.locator("#reveal").isDisabled(), "retaking a prediction clears the prior attempt");
  check(await page.locator('.stage-nav [data-stage="transfer"]').isDisabled(), "retaking a prediction cannot reuse old feedback");
  await page.locator('input[name="prediction"][value="0"]').check();
  await page.locator("#reveal").click();
  await act("reset");
  check(await page.locator(".guide").isVisible(), "reset returns to a clear starting point");
  await page.locator("#start-prediction").focus();
  await page.keyboard.press("Enter");
  check(
    await page.locator("#reveal").isDisabled(),
    "lesson reset restores prediction gate",
  );
  await page.locator('input[name="prediction"][value="0"]').focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  check(
    (await page.locator("#live-visual").count()) === 1,
    "keyboard-only choice and reveal",
  );
  return visited;
}
