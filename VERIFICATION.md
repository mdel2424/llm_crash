# Verification record

## Reading-path revision — 2026-09-17

Added a reading-first introduction to all twelve lessons and reorganized the navigation into four parts. The opening now starts from “the cat sat on the …”, defines the prediction task and separates weights from activations before asking the learner to predict. Each subsequent introduction connects to earlier material, explains its terms, provides a conceptual diagram and states what the experiment will test. Formal mathematics and existing numerical experiments remain available.

**Validation:**

- `node tests/model.cjs` passed the unchanged independent numerical checks.
- `node tests/lesson.cjs` passed checks for all twelve introductions, earlier prerequisite references, sources, default introduction state, prediction gating, wrong-answer progression and invalidation.
- The standalone `tests/browser-smoke.cjs` passed **1,663 assertions**: all twelve Understand → Predict → Experiment → Apply flows across six profiles, plus a storage-blocked flow. No page errors, console errors, failed requests or runtime network requests were recorded.
- Desktop: 280 assertions. Laptop, mobile, 320-pixel narrow, landscape and DPR-2 reflow: 276 each. Storage blocked: 3.
- Coverage includes expanded local definitions, course roadmap, introduction and experiment reflow, returning to an explanation without losing computed results, retaking predictions without stale feedback, next-lesson transitions, reset to introduction, keyboard use, persistence and the existing numerical controls.
- The first browser run exposed a test timing assumption: the new next-lesson assertion checked visibility before the browser dispatched `hashchange`. The scenario now waits for the destination introduction before checking it; all profiles subsequently passed.

The previously documented external skill test scripts are unavailable in this environment, so the existing learner scenarios now have a repository-local runner. Playwright 1.58.2 was installed only under `/tmp/llm-crash-browser`, and the existing Chromium binary was used. The site still has no runtime dependencies or network requirement.

```bash
node tests/model.cjs
node tests/lesson.cjs
NODE_PATH=/tmp/llm-crash-browser/node_modules \
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/home/mdel2424/.cache/ms-playwright/chromium-1208/chrome-linux64/chrome \
node tests/browser-smoke.cjs
```

Inspected the desktop and mobile opening viewports, the complete desktop introduction, the expanded mobile tokens/vectors introduction and the desktop final application feedback. The stages, conceptual steps, paragraphs, definitions and continuation controls remain legible and do not overlap. The mobile conceptual diagrams stack vertically. The initial example was also moved into the opening subtitle so it is visible before scrolling to the full diagram. A focused final check at 1280, 390 and 320 pixels confirmed that visibility, reflow and the transition to prediction; the opening screenshots were refreshed and the mobile viewport was reinspected. Local HTML assets and document links resolve, active changed scripts pass syntax checks, and `git diff --check` is clean.

Artifacts: `test-results/reading-path/report.json` and the `starting-point`, `opening-viewport`, `text-to-vectors`, `first-interaction`, `formal-bridge`, `counterexample`, `generalization` and `transfer` screenshots. These are ignored local artifacts. The historical verification notes below describe earlier versions; their claim that the original first-minute terminology was sufficient is superseded by this revision and the user’s feedback.

## Historical verification — 2026-09-16

Completed 2026-09-16. The active course is `index.html`; the preserved historical site in `archive/town/` is not part of the new browser flow.

## Results

- **Numerical suite:** `node tests/model.cjs` passed. Covers deterministic decoder shapes and distinct layers; causal suffix independence and its unmasked counterexample; LayerNorm; stable softmax; temperature and top-p; tokenizer limits and unknowns; finite-difference checks of training and DPO gradients; actual loss reduction; vector scaling and perpendicularity; zero-vector cosine; weighted attention and masked-value independence; residual identity; exact trace/forward agreement; conflicting held-out targets; routing normalization; TF-IDF; cache bytes; patch counts; Bernoulli boundaries; Wilson intervals; and unchanged inference parameters.
- **Lesson suite:** `node tests/lesson.cjs` passed. All 12 units have targets, experiments, formal bridges, transfer questions, primary-source links and valid prerequisites. Reveal requires a prediction; wrong answers can progress; input changes clear dependent predictions while leaving exploration available.
- **Offline browser harness:** the intuition-explainer skill’s unmodified `scripts/smoke.mjs` ran with this site’s `tests/browser-scenarios.mjs`. **All six profiles passed: 1,006 assertions in total**, traversing prediction → exploration → transfer for all 12 lessons in each profile. No runtime network dependency, failed request, page exception, or console error was reported.
- **Focused regression:** clicking the inert vector preview before committing a prediction leaves the gate intact and produces no error. After reveal, keyboard manipulation still changes the vector. This was checked separately after adding the stage guard.
- **Syntax and asset checks:** the skill’s `scripts/verify.mjs --site .` checks all active JavaScript and local document/asset links. A separate recursive Node syntax pass includes the archived JavaScript as well.

Browser execution used the existing development-only Playwright package and installed Chromium 1208. Its launch override is isolated in `tests/browser-launch.cjs`. No browser or package dependency was added to the site runtime, and no preview server was used.

```bash
node tests/model.cjs
node tests/lesson.cjs
node /home/mdel2424/.codex/skills/intuition-explainer/scripts/verify.mjs --site .

NODE_PATH=/home/mdel2424/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules \
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/home/mdel2424/.cache/ms-playwright/chromium-1208/chrome-linux64/chrome \
node -r ./tests/browser-launch.cjs \
  /home/mdel2424/.codex/skills/intuition-explainer/scripts/smoke.mjs \
  --site . --out test-results/dark-theme
```

## Browser coverage

| Profile | Viewport | Motion | Assertions |
|---|---|---|---:|
| Desktop | 1280 × 900 | Normal; switches to reduced during playback | 171 |
| Laptop | 1024 × 768 | Reduced | 167 |
| Mobile | 390 × 844 | Reduced, touch-capable emulation | 167 |
| Narrow | 320 × 740 | Reduced | 167 |
| Landscape | 844 × 390 | Reduced | 167 |
| Zoom/reflow equivalent | 640 × 900, DPR 2 | Reduced | 167 |

Actual UI checks include all lesson links; prediction gating; an initially wrong prediction; every experiment’s expected numerical result; range/select/checkbox controls; text queries; drag and keyboard vector movement; zero and extreme values; causal-mask removal; every stored block state; reverse, replay, play, pause and resume; editing during playback; changing reduced-motion preference during playback; cached trace reuse; training-history scrubbing; dataset reset; sample replay; prefix reversal; unknown, empty and truncated input; transfer commitment and explanatory feedback; reset; local progress after reload; dialog Escape and focus restoration; and horizontal reflow in every lesson.

## Current dark-theme verification

Applied the updated intuition-explainer palette from `references/visual-language.md`: black stages, neutral near-black panels, white prose, blue main quantities, teal comparisons and yellow results/focus. HTML and SVG use the same CSS variables. Vector symbols retain their plot colors in the equation; training and held-out curves agree with their legend. Signed feature bars use green/red with numeric signs and position around zero. The active course remains flat and non-isometric.

Reran both numerical/lesson suites, the asset verifier, and all **1,006 offline browser assertions** across the six profiles after the theme update. A focused rendered-theme audit additionally checked light and dark OS preferences, real keyboard focus, selected and hovered controls, SVG text across the lessons, and the final colored vector equation. No browser errors were recorded.

Inspected all ten desktop/mobile learning-flow screenshots, plus training, DPO, signed features, next-token probabilities, the About dialog and mobile image patches. Reopened both formal-bridge screenshots after matching equation colors to the vectors. Labels and controls remain readable without horizontal clipping. Reduced illustration opacity preserves the patch grid's visibility over overlapping shapes.

Measured rendered contrast: body text **21:1**; supporting text on black **10.94:1**; primary button **10.36:1** (hover **11.13:1**); selected choice text **17.22:1**; control boundary **5.33:1**; blue/teal equation symbols **9.31:1 / 10.01:1**; yellow result **19.56:1**; patch grid over its illustration **at least 3.30:1**. SVG text samples meet **4.5:1**. Yellow focus is visible with keyboard navigation. Labels, dashes, numeric signs and positions supplement color.

Current screenshots and reports are in `test-results/dark-theme/` (ignored local artifacts): `report.json` records the browser suite, and `theme-audit.json` records rendered contrast and theme checks. This presentation update preserves the learning sequence, calculations, source audit and pedagogical conclusions below.

## Initial visual inspection (previous light theme)

Opened and inspected all ten initial desktop/mobile screenshots covering:

- `first-interaction`: question, baseline and commitment controls.
- `counterexample`: the changed attention mask and numeric contributions.
- `formal-bridge`: vector geometry, readouts, equation and explanatory correspondence.
- `generalization`: independent versus perfectly correlated attempts.
- `transfer`: new evaluation setting and explanatory feedback.

The inspection led to revisions: larger vector labels, separation of the x-axis label from the endpoint tick, more readable mobile table text, shorter mobile baseline panels, darker input borders, removal of an accidental large focus outline around the entire lesson, and clipping of the offscreen skip link until focus. Screenshot capture now returns to the top so fixed navigation appears in its intended position.

Regenerated the ten screenshots after those changes. Reopened the corrected desktop/mobile formal bridge, mobile counterexample, and mobile opening screen; the new labels and spacing are legible without clipping. Screenshots and the complete machine-readable report are in `test-results/` (ignored local artifacts).

Historical light-theme contrast ratios: body text on paper **10.86:1**; muted text on paper **5.40:1**; muted text on experiment background **5.15:1**; white text on green buttons **7.83:1**; input borders on the input background **3.56:1**. Visual identities also use words, positions, dashed lines, numeric labels or selected-state text, rather than color alone.

## Pedagogical review — all 13 checks

1. **Exact mental model?** A model computes input-dependent distributions using fixed weights at inference; training changes weights. Each later unit isolates an operation or assumption in that process. See the 12 observable targets in CONCEPT-PLAN.md.
2. **Unnecessary terminology in the first minute?** The first task is to append “mat” and predict what changes. Token IDs are explained locally. Attention, loss, preference ratios and intervals wait for their own units; formulas are absent before reveal.
3. **Prediction?** Every unit requires a recorded choice before showing the consequence. The browser suite verifies the disabled reveal button and absence of the formal bridge before commitment.
4. **Direct manipulation?** Learners drag a vector or use its keyboard equivalent, edit queries, change masks, vary probabilities and dimensions, train a table, and step through actual transformer states.
5. **Visible consequence?** Numeric readouts and plots are derived from model snapshots. Tests assert outcomes such as attention output 5, cache size 1,024 MiB, 784 patches, and a known Wilson interval.
6. **Misconception or failure case?** Equal scores mix values instead of choosing the largest; masked values cannot contribute; a zero update preserves the residual stream; repeated correlated attempts do not create new chances; biased tasks remain biased at large n.
7. **Equations earned?** Notation appears behind “Connect it to the math” only after the learner has compared an actual before/after result. Every equation is followed by a mapping to the visible quantities.
8. **Symbols linked to visuals?** q and k label the arrows and coordinate controls; scores/weights/values/products occupy aligned attention columns; loss curves share step history; p and n match probability controls; patch rows/columns and cache units are explicit.
9. **Real calculations?** The DOM-free numerical suite verifies the model and auxiliary experiments; the renderer does not substitute animation keyframes for results. Block replay reuses stored calculations and training-history inspection does not update weights.
10. **Illustration mistaken for evidence?** Each experiment labels untrained weights, chosen vectors, illustrative logits, assumed success rates, hypothetical outcomes or patch geometry. About and FIDELITY.md enumerate omissions. No toy result is presented as a benchmark.
11. **Forced waiting?** There is no default autoplay or timed reading. Every state is directly reachable. Optional block playback can pause, reverse, reset and respond to reduced-motion preferences.
12. **Real transfer?** New cases include a calculator result in context, perpendicular-vector scaling, different attention values, a top-p boundary, equal shifts of both DPO ratios, an imperfect checker, offsetting cache factors, a rectangular image and biased evaluation tasks.
13. **Plain-language explanation afterward?** Each unit asks the learner to explain a causal distinction in their own words before trying transfer, then supplies mechanism-based feedback. Completion is not labeled mastery. The useful ending is the ability to explain what changed, what stayed fixed, and which assumption makes the result valid.

## Limits

This is a pedagogical and implementation review, not a learner study or validation of actual LLM performance. Testing used Chromium; Safari and Firefox were not exercised. Mobile/touch capability and reduced viewport reflow were emulated; no physical-device touch session or native browser 200% zoom was performed. Semantic controls, keyboard behavior, focus, labels, contrast and live feedback were checked, but a full screen-reader audit was not performed. Static links to primary sources were inspected during the factual audit; the offline browser suite deliberately does not navigate to them.
