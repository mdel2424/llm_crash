# Learning design: Latent

## Source inventory and scope
The supplied course is the existing static website, not a set of dated lectures. All 12 units in the original `js/ui.js` chapter table are retained. The nine operations in original `js/world.js` are redistributed across units 1–4. `js/model.js` supplies the actual miniature transformer and auxiliary numerical experiments. The original reading room and glossary are audited separately in SOURCES.md. No supplied week is missing.

Audience: a CS/applied-AI learner refreshing fundamentals. Assume arithmetic, percentages, and a vector as a list of numbers. Explain dot products, probability normalization, derivatives, and log ratios locally. Dependencies: 1 → 2 → 3 → 4 → 5 → 6 → 7; units 8–12 can be revisited independently with links to prerequisites.

## Mental model and representation
A decoder model repeatedly computes a conditional distribution from a growing token sequence with fixed parameters. Training changes those parameters. Attention mixes contextual information; other operations transform features. Generation, preference, retrieval, compute budgets, and evaluation each change a different part of this process.

Replace the isometric town with a reading-sized experiment notebook: one question, one controlled comparison, one explanation, one new situation. A course rail gives direct access to all units. No navigation is gated by correctness. Predict / Explore / Transfer stages can be revisited. Reset affects the current unit only. Model outputs never depend on animation.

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

Every unit commits a diagnostic prediction before showing the outcome, keeps the before/after evidence, exposes a reversible counterexample, introduces optional notation afterward, and ends with a new reasoning task with explanatory feedback. Wrong predictions do not block progress. A short self-explanation prompt precedes transfer.

## Numerical and state contract
Keep LLM arithmetic independent of the DOM. Add pure experiment helpers for geometry, scalar attention, residual trace, sampling, and Bernoulli repetition. Test known answers, normalization, causality, finite-difference gradients, equal-margin invariance, storage units, patch count, and confidence boundaries. Explicitly test empty input, unknown tokens, zero vectors, ties, and extreme controls. Rendering only consumes calculated snapshots. Inputs changed in exploration invalidate the original recorded prediction; replay is a view of stored states and never trains again.

## Fidelity and evidence
See FIDELITY.md for COMPUTED / SIMPLIFIED / ASSUMED / ILLUSTRATIVE boundaries. See SOURCES.md for primary-source locators and decisions. No toy number is a benchmark. Run all 12 prediction/exploration/transfer flows through file:// offline at six viewport profiles, inspect key screenshots, and record the 13 pedagogical QA answers in VERIFICATION.md.

## Theme revision

Apply the updated intuition-explainer visual-language palette to the existing flat notebook. Keep the established learning targets, computed experiments and predict/explore/transfer sequence. Page and mathematical stages are black; controls are neutral near-black. Blue identifies the main quantity, teal a comparison, yellow a projection/result or inspected point. Signed features use explicitly labeled green positive/red negative bars. All HTML and SVG colors reference the single stylesheet palette, with white prose, muted supporting text, visible axes, and yellow focus. Update color words in narration alongside the diagrams. Verify the same course flows, inspect desktop/mobile stages, and measure actual rendered contrast, including selected controls and illustration grid lines. The historical archive remains a record of the original site.
