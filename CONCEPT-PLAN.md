# Learning design: Latent

## Source inventory and scope
The supplied course is the existing static website, not a set of dated lectures. All 12 units in the original `js/ui.js` chapter table are retained. The nine operations in original `js/world.js` are redistributed across units 1–4. `js/model.js` supplies the actual miniature transformer and auxiliary numerical experiments. The original reading room and glossary are audited separately in SOURCES.md. No supplied week is missing.

Audience: a CS/applied-AI learner refreshing fundamentals. Assume arithmetic and percentages; introduce a vector as a list of numbers before using its geometry. Explain dot products, probability normalization, derivatives, and log ratios locally. Dependencies: 1 → 2 → 3 → 4 → 5 → 6 → 7; units 8–12 can be revisited independently with links to prerequisites.

## Mental model and representation
A decoder model repeatedly computes a conditional distribution from a growing token sequence with fixed parameters. Training changes those parameters. Attention mixes contextual information; other operations transform features. Generation, preference, retrieval, compute budgets, and evaluation each change a different part of this process.

Replace the isometric town with a reading-sized experiment notebook: one connected introduction, one controlled comparison, one explanation of the result, one new situation. A course rail gives direct access to all units. No navigation is gated by correctness. Understand / Predict / Experiment / Apply stages can be revisited. Every lesson opens on Understand. Rereading preserves experiment state; retaking a prediction resets the current attempt. Reset affects the current unit only. Model outputs never depend on animation.

## Coverage and experiment contracts
| Unit / original source | Observable target and bottleneck | Naive model / counterexample | Smallest world, invariant, manipulation | Formal bridge / transfer |
|---|---|---|---|---|
| 1 overview + tokenization | Explain which values change when a token is appended | A prompt trains the weights / two prefixes produce different activations with identical weights | Existing 12-wide untrained decoder; append one sampled token; replay prefix history; fixed parameter checksum | Conditional sequence factorization / a tool result enters context without training |
| 2 vectors + embeddings + positions | Predict effects of scaling and turning a key | Dot product only measures angle / double vector length | q=[2,1], draggable k, equal axes; compare k and 2k; cosine invariant under positive scaling; inspect token row lookup and position signals | Dot product and projection / perpendicular vectors of unequal length |
| 3 attention | Predict weighted output and effect of a causal mask | Attention picks one winner / two equal scores mix different values | Three 2D keys, one query, scalar values; actual scaled scores, softmax, weighted sum; weights sum to 1; mask future key | softmax(QKᵀ/√d)V / equal scores with values 2 and 10 |
| 4 block + normalization/residual/MLP | Separate mixing across tokens from transforming each token | A zero sublayer erases the state / residual retains input | Stored trace of existing decoder; step, reverse, play, pause, replay; compare disabling attention update; 12 coordinates maintained | Pre-LN block equations, position vs mask / two layers use separate weights |
| 5 predict | Predict temperature and top-p effects without changing logits | Temperature supplies knowledge / same score ranking, changed spread | Four stated illustrative logits; normalized distribution, seeded samples; temperature, nucleus cutoff; sum=1 | softmax and shortest probability prefix / top-p crossing a boundary |
| 6 training | Explain why SGD changes predictions and why training loss is insufficient | Fitting implies generalization / switch held-out transitions to a conflicting distribution | Actual separate bigram table; SGD, learning rate, train/held-out history; reset and inspect stored steps | Cross entropy and gradient / train improves while held-out worsens |
| 7 alignment | Predict DPO loss from a relative preference margin | Absolute chosen score is enough / shift both log ratios together | One chosen/rejected pair; chosen and rejected sliders, beta; equal gap gives equal loss | One-pair DPO objective, SFT/RLHF distinction / both ratios rise equally |
| 8 reasoning | Predict value of repeated attempts under dependence | More attempts always help / perfect correlation | Exact Bernoulli probability, independent vs identical outcomes; vary p and n | Complement rule / imperfect checking breaks find=deliver assumption |
| 9 experts | Separate selected expert count from whole-model work | 2/8 experts means 25% of all FLOPs / shared work | Deterministic 2D router to 8 experts; angle and k; selected gates sum=1 | Weighted expert combination / double total experts while fixed k |
| 10 memory | Distinguish cache reuse from retrieved evidence | Cache stores truth or skips all history / lexical overlap with unsupported query | Byte formula with stated dimensions; four-document TF-IDF; change tokens, heads, query | KV bytes, cosine / double tokens and halve KV heads |
| 11 multimodal | Predict patch count scaling | Halve patch width → twice the tokens / two spatial dimensions | Divisible square image and patch grid; size and patch width; no recognition claim | N=(H/P)(W/P) / rectangular image or video frames |
| 12 evaluation | Separate precision from representativeness | Larger n removes all uncertainty / repeated biased questions | Wilson interval for integer successes; vary n and success rate; 0–100% bounds | Interval formula after comparison / narrower interval on irrelevant tasks |

Every unit first explains its task, terms and place in the learning path. It then commits a diagnostic prediction before showing the outcome, keeps the before/after evidence, exposes a reversible counterexample, introduces optional notation afterward, and ends with a new reasoning task with explanatory feedback. Wrong predictions do not block progress. A short self-explanation prompt precedes transfer.

## Numerical and state contract
Keep LLM arithmetic independent of the DOM. Add pure experiment helpers for geometry, scalar attention, residual trace, sampling, and Bernoulli repetition. Test known answers, normalization, causality, finite-difference gradients, equal-margin invariance, storage units, patch count, and confidence boundaries. Explicitly test empty input, unknown tokens, zero vectors, ties, and extreme controls. Rendering only consumes calculated snapshots. Inputs changed in exploration invalidate the original recorded prediction; replay is a view of stored states and never trains again.

## Fidelity and evidence
See FIDELITY.md for COMPUTED / SIMPLIFIED / ASSUMED / ILLUSTRATIVE boundaries. See SOURCES.md for primary-source locators and decisions. No toy number is a benchmark. Run all 12 understand/prediction/experiment/application flows through file:// offline at six viewport profiles, inspect key screenshots, and record the 13 pedagogical QA answers in VERIFICATION.md.

## Reading-path revision — 2026-09-17

The first screen must answer “what are we trying to do?” before discussing parameters or testing prior knowledge. Start with the unfinished sentence “the cat sat on the …”, explain a language model’s next-token task, show context → distribution → append/repeat, and distinguish learned weights from per-input activations.

Keep the twelve experimental targets, but organize them into four conceptual parts: text and representations (1–2), the inference machinery (3–5), learning and post-training (6–7), and modern systems (8–12). The first five lessons build a complete inference path before introducing training. Each later topic states which part of that system it extends.

`js/guides.js` supplies a connection to the preceding material, a descriptive opening, a labeled conceptual diagram, two explanatory sections, expandable local vocabulary, a deeper follow-up and an explicit experimental target. Lesson completion explains the next topic rather than merely offering an unnamed next button. Equations remain expandable after the computed experiment; the narrative layer is illustrative and does not supply fabricated model outputs.

Test fresh entry, direct chapter links, vocabulary expansion, narrow-screen reflow, explanation revisits with a preserved experiment, retaking predictions, resets, named next-lesson transitions and all existing numerical interactions. The standalone runner removes the previous need for an externally installed skill test script.

## Earlier theme revision

Apply the updated intuition-explainer visual-language palette to the existing flat notebook. This earlier revision kept the established learning targets, computed experiments and then-current predict/explore/transfer sequence; the reading-path revision above adds the introduction. Page and mathematical stages are black; controls are neutral near-black. Blue identifies the main quantity, teal a comparison, yellow a projection/result or inspected point. Signed features use explicitly labeled green positive/red negative bars. All HTML and SVG colors reference the single stylesheet palette, with white prose, muted supporting text, visible axes, and yellow focus. Update color words in narration alongside the diagrams. Verify the same course flows, inspect desktop/mobile stages, and measure actual rendered contrast, including selected controls and illustration grid lines. The historical archive remains a record of the original site.
