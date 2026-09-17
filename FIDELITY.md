# Model fidelity

| Quantity / behavior | Class | Boundary and implementation |
|---|---|---|
| Decoder hidden states, heads, logits | COMPUTED | `js/model.js`: embedding lookup, additive sinusoidal positions, pre-LayerNorm (epsilon 1e-5, fixed gain/bias), two-head causal attention, output projection, residual additions, tanh-approximate GELU MLP, final normalization |
| Decoder architecture | SIMPLIFIED | 48 vocabulary entries, width 12, head width 6, MLP width 24, up to 20 tokens, distinct deterministic weights per layer. No cross-attention. Not the original post-LN encoder–decoder architecture. No RoPE, RMSNorm, gated MLP, dropout, or GPU kernels. |
| Weights and prompts | ASSUMED | Decoder is untrained, deterministically initialized. Generated strings and attention patterns have no learned semantic interpretation. No hidden language prior. Inference does not mutate weights. |
| Tokens | SIMPLIFIED | Lowercase English words, numbers, punctuation; unknown entries share ID 0. Not BPE. Empty decoder inputs use a stated default; tokenizer itself returns an empty list. Input cap is surfaced. |
| 2D geometry and attention weights | COMPUTED | `js/experiments.js`: dot product, cosine (undefined for zero vector), projection, scaled softmax, weighted scalar values, future-position mask. All valid rows sum to one. |
| Three keys, scalar values, sampling logits | ASSUMED | Deliberately supplied teaching values; no empirical language probabilities. Scalar values are the one-dimensional special case of value vectors. |
| SGD and loss history | COMPUTED | Separate 48×48 bigram logit table, token-average cross entropy in nats, full-batch gradient descent. This never trains the transformer. History contains actual updates, including a visible step 0. |
| Training and held-out text | ASSUMED | Tiny author-supplied corpus. A selectable conflicting held-out distribution demonstrates distribution shift; its increase is not evidence of overfitting on an IID benchmark. |
| DPO | COMPUTED / SIMPLIFIED | Stable one-pair negative log-sigmoid and analytic derivative from supplied sequence log ratios relative to a frozen reference. Sliders are not a normalized policy and no model is fine-tuned. |
| Repeated attempts | COMPUTED | 1−(1−p)^n for independent Bernoulli outcomes versus p for perfectly correlated outcomes. This is probability of at least one correct candidate, not deployed answer accuracy. Perfect verification is required to equate the two. |
| Expert router | COMPUTED / SIMPLIFIED | Eight logits and top-k normalized gates. Expert networks, load balancing, capacity limits, and communication are not executed. k/8 measures expert count only. |
| KV cache | COMPUTED | Uncompressed bytes = 2×tokens×layers×KV heads×head width×bytes per element; 32 layers, width 128, FP16, batch 1. MiB = bytes/2^20. Excludes weights, other activations, allocator overhead, compression. Decoder itself recomputes full prefixes. |
| Retrieval | COMPUTED / SIMPLIFIED | Term-frequency times smoothed inverse-document-frequency, cosine similarity across four local notes. No learned retriever or generator; similarity is not factual support. |
| Patches | COMPUTED | Nonoverlapping divisible square patches, no padding/crops/special tokens/resampling; count only. |
| Introduction diagrams and example continuations | ILLUSTRATIVE | `js/guides.js` explains conceptual relationships with text and diagrams. Candidate words and the chosen “mat” are authored examples, not measured probabilities or outputs of a trained model. The experiments retain their separately stated assumptions. |
| Patch picture | ILLUSTRATIVE | Original CSS/SVG scene and grid; no pixels encoded or recognized. |
| Confidence interval | COMPUTED / ASSUMED | 95% Wilson score interval with z=1.96 and integer outcomes. Assumes meaningful independent Bernoulli sampling. Nominal, approximate coverage; does not measure bias, contamination, or question dependence. |
| Playback | ILLUSTRATIVE | Discrete inspection of precomputed snapshots. Step timing has no relation to inference speed. Reduced motion disables timed playback and preserves manual steps. |

JavaScript double precision; rounded display values may not sum to exactly 100%. Numerical tests use unrounded outputs. Sampling uses a seeded pseudorandom generator; replay reuses snapshots. Probabilities are not probabilities of truth. All online links are optional reading; no runtime network requests are needed.
