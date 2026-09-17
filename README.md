# Latent — an LLM learning notebook

Twelve short, interactive lessons for a CS / applied-AI refresher. Each starts with a concrete explanation and visual overview, then moves through a prediction, a computed experiment, optional mathematics and a new situation to reason about.

**Open [index.html](index.html) directly in a modern browser.** No server, build step, account, installation, or network connection is needed. Online links are optional primary-source reading.

## Learning path

Start with **“the cat sat on the …”** and ask how a model continues it. The first five lessons follow one inference path: text → tokens → vectors → attention and transformer blocks → next-token probabilities. Then ask how the weights are learned and how modern systems extend the mechanism.

The course is organized into four parts: **Start with text** (1–2), **Inside a transformer** (3–5), **How models learn** (6–7), and **Modern LLM systems** (8–12). Follow the numbered path for a first pass; prerequisite links support later review.

| Lesson | What you can reason about afterward |
|---|---|
| 01 · Start here: the prediction loop | Why new context changes predictions without training the model |
| 02 · Tokens & vectors | How vector length, direction, dot product and cosine differ |
| 03 · Paying attention | How scores become weights that mix values, and what masking removes |
| 04 · The transformer block | What normalization, residuals, attention and the feed-forward network each do |
| 05 · The next token | How temperature, top-p and sampling change a fixed set of scores |
| 06 · How models learn | How actual gradient updates lower training loss, and why held-out results matter |
| 07 · From model to assistant | How demonstrations, preferences, RLHF and DPO differ |
| 08 · Reasoning & test time | Why dependence and verification matter when taking more attempts |
| 09 · Experts & efficiency | Why total capacity, selected experts and runtime are different quantities |
| 10 · Memory & retrieval | How KV storage scales and how retrieval differs from caching |
| 11 · Beyond language | Why image resolution and patch size change the visual sequence length |
| 12 · Knowing what to trust | Why a precise score can still be irrelevant or biased |

The course preserves the original twelve subjects, nine transformer operations and extension readings. It uses the intuition-explainer skill’s dark theme: black mathematical stages, neutral near-black controls, white text, and blue/teal/yellow accents in a flat notebook layout. HTML and SVG share the exact palette in `css/styles.css`. The original site is preserved, unchanged, under `archive/town/` for reference; it is not loaded by the new site.

## Using the notebook

- **Understand:** read the concrete setup, visual overview and explanation. Expand local vocabulary or the follow-up question if needed.
- **Predict:** make a choice before revealing the result. Any answer can advance.
- **Experiment:** explore with sliders, selectors, buttons, or the draggable vector. Focus the vector plot and use arrow keys for a keyboard equivalent.
- Open **Connect it to the math** after seeing the experiment. Sources sit beneath the lesson; prerequisite links appear where the concept is introduced.
- **Apply:** try the transfer question, then read how the idea connects to the next named lesson. Progress records attempted checks, not mastery, and is saved locally when storage is available.
- Revisit **Understand** without losing the current experiment. Returning to **Predict** after a reveal starts a fresh attempt.
- Use **Reset lesson** to return to its introduction. Other lessons’ attempts and saved progress are preserved.
- The block has previous/next snapshots, replay, play and pause. Editing its inputs stops playback. Reduced motion uses manual stepping.
- Training history inspection never trains again. Prefix history and sample replay preserve earlier results.

## Scope and trust

The miniature decoder is **untrained**. Its computations are real, but its generated words and attention patterns are not evidence about a trained LLM. The bigram lab trains its own separate logit table. Other experiments use clearly labeled teaching values, small datasets and explicit assumptions.

The course distinguishes probability from truth, preferences from factual accuracy, candidate availability from successful verification, and statistical precision from representativeness. It is not a live model ranking or a benchmark replication.

See [FIDELITY.md](FIDELITY.md) for numerical boundaries, [SOURCES.md](SOURCES.md) for the claim audit, and [CONCEPT-PLAN.md](CONCEPT-PLAN.md) for coverage and learning targets. Research links were checked on September 16, 2026. Dated product announcements remain optional context rather than core lesson evidence.

## Files

```text
index.html                 Semantic shell, navigation and About dialog
css/styles.css             Responsive flat layout, focus and reduced-motion styles
js/model.js                Existing standalone miniature decoder and numeric labs
js/experiments.js          Pure reduced experiments and stored block snapshots
js/lessons.js              Experiment content and lesson-state functions
js/guides.js               Connected introductions, local definitions and course map
js/render.js               SVG / HTML projections of computed results
js/main.js                 Inputs, progression, navigation and playback
CONCEPT-PLAN.md             Coverage, prerequisites and experiment design
FIDELITY.md                 Computed / simplified / assumed / illustrative ledger
SOURCES.md                  Primary-source locators and factual corrections
VERIFICATION.md             Tests, inspected screenshots and limitations
tests/model.cjs             Independent numeric checks
tests/lesson.cjs            Coverage and prediction-state checks
tests/browser-scenarios.mjs Full lesson interactions across four stages
tests/browser-smoke.cjs     Standalone offline browser runner (Playwright for testing)
archive/town/              Preserved original site
```

Scripts are classic deferred scripts, with no module imports or runtime fetches. The model does not depend on a DOM or an animation clock.

## Verification

Independent checks need only Node:

```bash
node tests/model.cjs
node tests/lesson.cjs
```

Browser verification uses Playwright as a development-only dependency. With Playwright available to Node:

```bash
node tests/browser-smoke.cjs
```

The runner blocks network requests, opens `file://`, exercises all twelve lessons across six viewport/motion profiles and checks the course with browser storage disabled. It does not start a preview server. To use an existing Chromium binary or a separate Playwright installation:

```bash
NODE_PATH=/path/to/test-tools/node_modules \
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chrome \
node tests/browser-smoke.cjs
```

Screenshot artifacts and the JSON report are in ignored `test-results/reading-path/`. Visual inspection and known limitations are recorded in [VERIFICATION.md](VERIFICATION.md).
