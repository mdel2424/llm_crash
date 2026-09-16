# Source and claim audit

Checked 2026-09-16 against the primary papers and official publications below. The supplied source is the original 12-chapter website, preserved in `archive/town/`; there are no additional lecture files or dated weeks. All twelve subjects and the nine original transformer operations remain represented. Core numerical code was inspected and tested independently.

## Durable concepts

| Lessons | Primary source and locator | Verified claim / teaching boundary |
|---|---|---|
| 1–4, 6 | [Vaswani et al., Attention Is All You Need](https://arxiv.org/html/1706.03762v7), §§3.1–3.5 | Autoregressive decoding; scaled dot-product attention; causal masking; embedding lookup; per-position FFNs; residuals; sinusoidal positions. The original architecture is post-LN and encoder–decoder. Our untrained decoder is explicitly an adaptation, not a reproduction. |
| 1–2 | [Sennrich et al., subword units](https://arxiv.org/abs/1508.07909), §3 | Token pieces need not coincide with whole words. Our tokenizer deliberately uses lowercase words/punctuation and unknown ID 0. |
| 4 | [Xiong et al., Layer Normalization](https://arxiv.org/abs/2002.04745), architecture comparison | Pre-LN and post-LN place normalization differently. Pre-LN equations match the existing implementation. No claim of reproducing the paper’s training results. |
| 2, 4 | [RoFormer](https://arxiv.org/abs/2104.09864), rotary position embeddings; [RMSNorm](https://arxiv.org/abs/1910.07467), normalization definition | Position-dependent rotations and RMS rescaling are extensions, not implemented features. LayerNorm operates over one token’s feature dimension in this course. |
| 5 | [Holtzman et al., Neural Text Degeneration](https://arxiv.org/html/1904.09751v2), §3, nucleus sampling | Retain the smallest leading probability set reaching p, then renormalize. Temperature uses fixed logits. Four illustrative logits replace untrained language output as the primary experiment. |
| 6 | Cross entropy and gradient calculated directly in `js/model.js`; [LoRA](https://arxiv.org/abs/2106.09685), §4 | Finite-difference tests confirm the SGD derivative. LoRA’s frozen base / low-rank update is retained as further reading. The intentionally conflicting test set demonstrates distribution shift; we do not call it an IID overfitting replication. |
| 7 | [Ouyang et al., human feedback](https://arxiv.org/abs/2203.02155), §3; [DPO](https://arxiv.org/html/2305.18290v3), §4, equation 7 | Demonstration training, reward-based RLHF and DPO are distinct. DPO uses the chosen/rejected sequence log-ratio difference relative to a reference. Its reduction in loss need not imply an absolute increase in chosen probability, factual correctness, or a full policy update. |
| 8 | Elementary complement-rule derivation; [DeepSeek-R1](https://arxiv.org/abs/2501.12948), training methods | Independence yields 1−(1−p)^n; perfect correlation yields p. These are assumed examples, not R1 benchmarks. A correct candidate is not necessarily the returned candidate. Neither curve is a universal bound on all dependence structures. |
| 9 | [Shazeer et al., sparsely gated MoE](https://arxiv.org/html/1701.06538v1), §2 | Conditional selection and weighted expert outputs. Our untrained router omits expert execution, balancing, capacity limits, and communication. Top-k count fraction is not whole-model speed. |
| 9–10 | [FlashAttention](https://arxiv.org/abs/2205.14135), exact IO-aware algorithm; [GQA](https://arxiv.org/html/2305.13245v3), §2 | FlashAttention reduces memory traffic without requiring approximate attention. Query heads may share KV heads. KV storage arithmetic counts keys and values with explicit dimensions and binary MiB units. |
| 10 | [Lewis et al., RAG](https://arxiv.org/abs/2005.11401), §2 | A retrieval component supplies external information to generation. The local search is lexical TF-IDF, not the paper’s dense retriever; it calls no generator. Similarity does not establish factual support. |
| 11 | [Dosovitskiy et al., Vision Transformer](https://arxiv.org/html/2010.11929v2), §3.1 | Patch sequence construction. N=(H/P)(W/P) is arithmetic for divisible, nonoverlapping patches, not a universal multimodal token-count rule. |
| 12 | [NIST handbook §7.2.4.1](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm) | Wilson score interval formula and terminology. Nominal coverage is approximate, and assumes appropriate independent binary sampling. Precision excludes systematic bias and task mismatch. |

Source statements describe mechanisms. Numerical consequences are derived in our toy model. The arrows, tiny datasets, and transfer scenarios are original teaching choices. No empirical claims are inferred from toy outputs; no paper’s experimental results are replicated here.

## Audit of the original dated reading room

The links below were inspected and moved to optional research context, reducing distractions without silently deleting the original coverage.

- [DeepSeek-V4 report](https://arxiv.org/abs/2606.19348): the abstract describes MoE and compressed attention. Retain architecture context; omit comparative benchmark and efficiency numbers from the lesson.
- [DeepSeek-V4.1-Flash announcement](https://deepseek.com/en/news/deepseek-v4-1-flash/): the page is dated September 10, 2026 and describes an asymmetric causal encoder–decoder MoE and visual inputs. Treat these as lab claims, not properties of all LLMs.
- [Claude Fable 5.1 / Mythos 5.1 announcement](https://www.anthropic.com/claude-fable-and-mythos-5-1): the inspected page identifies September 2026. The previous site’s specific “September 1” date was not established by that page, so the revised reading list uses the supported month only. No advertised benchmark result is reproduced.
- [Gemini 3 Deep Think update](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-deep-think/): the page is dated February 12, 2026. Keep it as an example of lab-reported science applications, not evidence for an independent-trial accuracy formula.

## Corrections and refinements

- Replaced “follow a thought” with observable token computations; hidden states are not asserted to be human thoughts.
- Made prompting/training, logits/probabilities/truth, keys/values, and cache/retrieval explicit distinctions.
- Kept normalization architecture qualifications near the block, not only in the About dialog.
- Added zero-vector cosine, masked-value independence, residual identity and equal-margin DPO counterexamples.
- Specified that the reasoning probabilities describe candidate availability, with a separate verification assumption.
- Labeled the conflicting held-out set as deliberate distribution shift.
- Kept rounded percentages separate from unrounded computed values, MiB separate from bytes, and expert counts separate from runtime cost.
- Removed unsupported date precision and separated research announcements from the core learning sequence.
