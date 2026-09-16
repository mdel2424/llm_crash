# Latent — a visual field guide to LLMs

An independent interactive refresher for a computer-science / applied-AI master's student. Follow a token carrier through **Transformer Town**, inspect its actual vectors, and then explore the mathematics, learning process, and modern research directions in twelve chapters. The visual approach is inspired by mathematical intuition-building; this project is not affiliated with 3Blue1Brown.

## Open it

Open **`index.html`** in a modern browser. No build, account, API key, installation, or internet connection is required.

For a local URL:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open <http://localhost:8000>. This is a static site and can also be served by any static host. Only links to external reading material use the network.

## The learning path

| Chapter                      | What you can explore                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| 01 · The big picture         | A nine-station journey through a real, miniature decoder transformer                |
| 02 · Tokens & vectors        | Rotate and stretch a vector; compare dot product, projection, and cosine            |
| 03 · Paying attention        | Inspect the causal attention matrix; select a query and head; remove the mask       |
| 04 · The transformer block   | Follow the layer loop: normalization, attention, residual addition, and MLP         |
| 05 · The next token          | Change temperature and top-p; sample a fixed distribution and compare frequencies   |
| 06 · How models learn        | Train a bigram model with actual gradients; compare train and held-out loss         |
| 07 · From model to assistant | Explore the DPO objective; distinguish SFT, preferences, and reinforcement learning |
| 08 · Reasoning & test time   | Compare independent attempts with perfectly correlated attempts                     |
| 09 · Experts & efficiency    | Route a vector to top-k experts and inspect normalized gates                        |
| 10 · Memory & retrieval      | Estimate KV storage; search four local documents using actual TF-IDF                |
| 11 · Beyond language         | Change image resolution and patch size; inspect visual token counts                 |
| 12 · Knowing what to trust   | Vary sample size and accuracy; inspect a 95% Wilson confidence interval             |

Every chapter includes **Build the intuition**, **Show the math**, and a feedback-based **Check your intuition** question. The reading room has primary sources and a pocket glossary. Chapter visits and quiz answers are stored locally when browser storage is available. They are a record of exploration, not a mastery score. On phones, tap **Read: …** to expand the lesson sheet.

## Tour controls and pacing

| Control                    | Action                                                                         |
| -------------------------- | ------------------------------------------------------------------------------ |
| Start / Pause or **Space** | Play or hold the journey indefinitely                                          |
| Next station or **S**      | Advance exactly one station, then pause                                        |
| Replay or **R**            | Clear the tour's reading history and reset the slow tour; chapter notes remain |
| Run beside the prompt      | Begin a new calculation, keeping stations already read                         |
| Model controls             | Temperature, top-p, layer count, and tour speed                                |
| **F** / Follow             | Follow the carrier; dragging turns following off                               |
| **L**                      | Toggle station labels                                                          |
| **/**                      | Search chapters and glossary concepts                                          |
| **Escape**                 | Close an open dialog or control overlay                                        |
| Drag / scroll / pinch      | Pan / zoom the town                                                            |
| Fit / double-click         | Fit the whole town                                                             |

The opening overview is deliberately paused and framed as a map. Starting the guided tour moves the camera closer and follows the carrier. The first arrival at each station holds for `clamp(words / 3.8 + 3.5, 9, 26)` reading seconds. Later visits have short stops. **Only tour speed changes a first reading stop**; fast travel never shortens it. Opening an expandable explanation or dialog pauses the tour.

With the default five-token prompt and two layers, the first nine-station tour including the final reading stop takes about **4 minutes**, and the full three-token run about **4½ minutes**. Later layers represent **distinct weights**, not reuse of the same transformer layer. Subsequent tokens follow the return road. Normal reset preserves station reading history; the explicit replay action clears it.

## How much of it is real?

This is the same fidelity ledger exposed in the About dialog.

### Computed live

In `js/model.js`:

- Token IDs; embedding-table row lookup; sinusoidal position encoding.
- LayerNorm with an epsilon; two-head scaled dot-product attention; causal masks; stable softmax; value mixing and head output projection.
- Residual additions; a 12 → 24 → 12 GELU feed-forward network; a second normalization/residual path; distinct layer weights.
- Final normalization and output projection; temperature; minimal top-p nucleus selection, renormalization, and seeded sampling.
- The separate bigram lab: token-average cross entropy, full-batch SGD, real parameter updates, and train/held-out loss history.
- Dot products/projections, one-pair DPO loss and derivative, top-k router gates, KV storage arithmetic, TF-IDF cosine retrieval, patch counts, and Wilson confidence intervals.

Carrier bars in `js/render.js` show the **actual last token's hidden vector**, with a common scale chosen per vector so bar proportions are preserved. Before embedding, its load represents token IDs. Attention beams show the actual last-query weights of head 1 once attention has run. The attention lab can inspect either head and any query in the final layer. Probabilities sum to one up to floating-point error. There are no precomputed result tables or interpolated loss curves.

### Scaled down

- 12 hidden features, 2 heads of width 6, 24 feed-forward units, 1–4 layers.
- 48 vocabulary entries, at most 20 context tokens, up to 3 generated tokens per tour.
- A two-dimensional geometry/router experiment and eight toy experts.
- A tiny bigram training corpus and four short retrieval documents.

Practical models commonly use representations thousands of features wide, many more heads/layers, and vocabularies containing tens or hundreds of thousands of entries. Exact configurations vary by model; the small dimensions here are teaching choices, not measurements of a commercial system.

### Assumed / modeled

- A lowercase, English word-and-punctuation tokenizer, with an unknown-token ID. It is not BPE, SentencePiece, or a production tokenizer; `<unk>` is preserved as one token when sampled.
- Pre-LayerNorm with fixed gain/bias, sinusoidal positions, and dense GELU layers. No RoPE, RMSNorm, gated MLP, dropout, trained biases, or optimized GPU kernels are simulated.
- **Full-prefix recomputation**, not an implemented KV cache. The separate cache calculator assumes batch 1, 32 layers, head width 128, FP16, and a configurable number of KV heads. It excludes model weights, other activations, allocation overhead, and compression.
- The reasoning curve assumes independent attempts and perfect verification; the comparison line assumes perfectly correlated attempts. Neither forecasts any actual model's accuracy.
- Retrieval uses lexical TF-IDF rather than a learned embedding model, and does not call a generator. Similarity does not establish factual support.
- Image patches omit special tokens, crops, vision encoders, and resamplers.
- The Wilson interval assumes an appropriate population of independent binary outcomes. It excludes systematic bias, contamination, and correlated questions.

### Deliberately illustrative

- **The transformer weights are deterministic and untrained.** No bigram prior or semantic bias is mixed into its logits. Generated words may be nonsense; attention patterns do not establish a learned linguistic interpretation.
- The bigram lab trains its own logit table; it **does not train the town**.
- The toy MoE router is untrained and does not execute expert networks. `k / 8` measures the active expert fraction, not whole-model compute or latency.
- The DPO sliders supply chosen/rejected log ratios relative to a reference policy. The lab computes the objective, not an actual language-model fine-tuning run.
- Town geometry, animation time, landmark proportions, and the patch mosaic are illustrations. The carrier represents the state of a sequence; the last token's coordinates are highlighted to keep it readable. Tokens are not literally trucks and transformer layers are not physically arranged in a ring.

**Trust the arithmetic as a mechanism demonstration. Do not treat the miniature's words, weights, or illustrated hardware as evidence about a trained frontier model.**

## Research snapshot

The site's reading room was checked against primary sources on **September 15, 2026**. It distinguishes foundational methods, technical reports, and lab announcements. It is a dated learning resource, not a live leaderboard or an exhaustive catalogue of all leading models. Product benchmarks are identified as lab-reported rather than independently replicated.

Primary sources include:

- [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
- [Vision Transformer](https://arxiv.org/abs/2010.11929)
- [Retrieval-Augmented Generation](https://arxiv.org/abs/2005.11401)
- [LoRA](https://arxiv.org/abs/2106.09685)
- [FlashAttention](https://arxiv.org/abs/2205.14135)
- [Direct Preference Optimization](https://arxiv.org/abs/2305.18290)
- [DeepSeek-R1](https://arxiv.org/abs/2501.12948)
- [Gemini 3 Deep Think science and engineering update](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-deep-think/)
- [DeepSeek-V4 technical report](https://arxiv.org/abs/2606.19348)
- [Claude Fable 5.1 / Mythos 5.1 announcement](https://www.anthropic.com/claude-fable-and-mythos-5-1)
- [DeepSeek-V4.1-Flash announcement, September 10, 2026](https://deepseek.com/en/news/deepseek-v4-1-flash/)

## Station map

| Station ID  | Place                  | Operation                                                              |
| ----------- | ---------------------- | ---------------------------------------------------------------------- |
| `tokenize`  | Tokenizer Docks        | Inspect the split and vocabulary IDs prepared for the trip             |
| `embed`     | Embedding Library      | Load one 12-feature row per token                                      |
| `position`  | Position Garden        | Add sinusoidal positions                                               |
| `norm`      | Balance House          | Normalize per token before attention                                   |
| `attention` | Attention Square       | Compute Q/K/V, causal attention, and multi-head mixing                 |
| `residual`  | Residual Bridge        | Add the attention update to the stream                                 |
| `ffn`       | Feature Workshop       | Normalize, expand, apply GELU, project, add residual; increment layer  |
| `logits`    | Prediction Observatory | Normalize the last vector, project to vocabulary, compute distribution |
| `sample`    | Sampling Station       | Draw one token, append it, and route to the next prediction            |

## Files and architecture

```text
index.html          Accessible shell, panels, controls, dialogs, fidelity ledger
css/styles.css      Responsive paper-style interface and collapsible mobile sheet
js/iso.js           Original skill projection, solids, colors, and route engine
js/model.js         Standalone numerical model and the independent experiments
js/world.js         Routes, waypoint-anchored stations, districts, and narration
js/sim.js           Template pacing pattern with layer and autoregressive branches
js/render.js        One canvas, one depth-sorted footprint pass, labels, math plots
js/ui.js            Chapters, expandable explanations, experiments, local progress
js/main.js          Template camera/input/frame loop adapted to measured layout
tests/model.cjs    Numerical and state-machine invariants
tests/browser.cjs  Desktop/mobile interactions and file:// verification
tests/smoke.mjs    Skill station-by-station browser smoke test
```

There is no framework, bundler, fetch call, external font, or runtime package. Scripts load in dependency order and export small globals through IIFEs. `model.js` also loads directly in Node. `Sim.OPS` applies model operations at stations; `advanceRoute()` contains the branch decisions. A transformer block repeats along the same road until the requested number of **different parameter sets** has been applied. Sampling triggers the return route for a fresh prefix calculation.

Road stations use cumulative distances to named waypoints, so changing the geometry cannot silently detach the operation from its stop. Landmarks, props, and the carrier share one painter's list keyed by depth. Keep large buildings back from roads: in this isometric projection a footprint can occlude a carrier well before it seems adjacent in grid space. Screen-space labels retain the DPR transform, deconflict, and abbreviate to station numbers at low zoom. Camera bounds are measured from the actual panels; the UI and canvas read the same model state. A separate cached forward pass powers the freely adjustable attention/sampling labs.

## Verification

No dependencies for the model tests:

```bash
for f in js/*.js; do node --check "$f" || exit 1; done
nodetests/model.cjs
```

Optional browser testing tools (not part of the runtime):

```bash
npm install --no-save playwright
npx playwright install chromium
# Start the local server in a separate terminal, then:
nodetests/smoke.mjs http://localhost:8000/ --out /tmp/latent-smoke.png --dpr 2
nodetests/browser.cjs http://localhost:8000/
```

The numerical suite checks causality under suffix changes, normalization, temperature and nucleus sampling, numerical gradient agreement, decreasing training loss, routing, retrieval, cache arithmetic, confidence intervals, and a complete three-token simulation. The browser suite checks every chapter and experiment, persistent quiz answers, dialogs, search, portrait and landscape sizes, zero app network requests, and `file://`. Screenshots go to ignored `test-results/`; inspect them because canvas overlap is not a JavaScript error.

The projection and pacing foundation comes from the installed `isometric-explainer` skill (MIT-licensed skill). The original `iso.js` is retained unchanged; the simulation and camera adapt its PacketPost template.
