(function (global) {
  "use strict";
  const sources = {
    attention: [
      "Attention Is All You Need",
      "https://arxiv.org/html/1706.03762v7",
      "§3: attention, positions, residuals and feed-forward layers. Our decoder uses a different, pre-normalized block.",
    ],
    bpe: [
      "Subword units",
      "https://arxiv.org/abs/1508.07909",
      "Sennrich et al., 2016. Why a token need not be a word.",
    ],
    norm: [
      "On Layer Normalization in the Transformer Architecture",
      "https://arxiv.org/abs/2002.04745",
      "Xiong et al., 2020. Pre-LN and post-LN place normalization differently.",
    ],
    sampling: [
      "The Curious Case of Neural Text Degeneration",
      "https://arxiv.org/abs/1904.09751",
      "Holtzman et al., 2020. Nucleus (top-p) sampling.",
    ],
    sft: [
      "Learning from human feedback",
      "https://arxiv.org/abs/2203.02155",
      "Ouyang et al., 2022. Demonstrations, preference labels and reward-based optimization.",
    ],
    dpo: [
      "Direct Preference Optimization",
      "https://arxiv.org/html/2305.18290v3",
      "Rafailov et al., §4, equation 7. One-pair preference loss.",
    ],
    reasoning: [
      "DeepSeek-R1",
      "https://arxiv.org/abs/2501.12948",
      "A training study using reinforcement learning. The independent-attempt curve here is a probability exercise, not a result from this paper.",
    ],
    moe: [
      "Sparsely-Gated Mixture-of-Experts",
      "https://arxiv.org/abs/1701.06538",
      "Shazeer et al., §2. Conditional expert selection.",
    ],
    gqa: [
      "Grouped-query attention",
      "https://arxiv.org/abs/2305.13245",
      "Ainslie et al., 2023. Query heads can share key/value heads.",
    ],
    flash: [
      "FlashAttention",
      "https://arxiv.org/abs/2205.14135",
      "Dao et al., 2022. Exact attention with less memory traffic; no token-dropping approximation is required.",
    ],
    rag: [
      "Retrieval-Augmented Generation",
      "https://arxiv.org/abs/2005.11401",
      "Lewis et al., 2020. Retrieval supplies external information to generation. This lab uses lexical search only.",
    ],
    vit: [
      "An Image Is Worth 16×16 Words",
      "https://arxiv.org/abs/2010.11929",
      "Dosovitskiy et al., §3.1. Image patches become a sequence of representations.",
    ],
    wilson: [
      "NIST: confidence intervals for proportions",
      "https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm",
      "Wilson score interval and its distinction from the adjusted Wald interval.",
    ],
    lora: [
      "LoRA",
      "https://arxiv.org/abs/2106.09685",
      "Freeze original weights and learn a low-rank update.",
    ],
    rope: [
      "RoFormer",
      "https://arxiv.org/abs/2104.09864",
      "Rotary position embeddings encode position through query/key rotations.",
    ],
    rms: [
      "RMSNorm",
      "https://arxiv.org/abs/1910.07467",
      "Root-mean-square rescaling without mean subtraction.",
    ],
  };
  const units = [
    {
      id: "overview",
      name: "Start here: the prediction loop",
      group: "01 / START WITH TEXT",
      title: "How does a model continue a sentence?",
      target:
        "Separate the model’s learned parameters from the values it computes for one prompt.",
      setup:
        "Our tiny model has read “the cat sat on the”. We will append “mat” and run the same model again.",
      question: "Which part needs to change for the next prediction?",
      choices: [
        "The learned weights",
        "The context and temporary values",
        "Both, every time",
      ],
      correct: 1,
      action: "Append “mat” & compare",
      label: "A miniature decoder · untrained weights",
      explain:
        "A different context produces different internal values and next-token scores. Ordinary inference reuses the learned weights. Training is the separate process that changes them.",
      prompt:
        "Explain why adding a document to a prompt can change an answer without permanently teaching the model.",
      math: "P(t₁, …, tₙ) = ∏ᵢ P(tᵢ | t₁, …, tᵢ₋₁)",
      symbols:
        "Each factor is one next-token prediction. Append the selected token to the context and compute the next factor. A decoder maps token IDs → vectors → contextual vectors → vocabulary scores. Scores become probabilities; they are not truth estimates.",
      extraTitle: "Where does the text become numbers?",
      extra:
        "Tokenization assigns IDs to text pieces. An embedding lookup retrieves a vector for each ID. Our deliberately small tokenizer lowercases words and punctuation; unknown pieces share ID 0. Production tokenizers often use subword pieces or bytes. An ID is an address, not a measure of meaning.",
      transfer:
        "An assistant reads a calculator’s result in its conversation. No training step runs. What can change immediately?",
      transferChoices: [
        "Its next answer, because its context changed",
        "Its stored weights, because the result is factual",
        "Neither: only training can change an answer",
      ],
      transferCorrect: 0,
      transferExplain:
        "A tool result is new input. It changes activations and the conditional prediction, while the learned parameters remain fixed.",
      sources: ["attention", "bpe"],
      prereq: null,
    },
    {
      id: "vectors",
      name: "Tokens & vectors",
      group: "01 / START WITH TEXT",
      title: "Turning text into vectors",
      target:
        "Predict what scaling and turning a vector do to dot product and cosine similarity.",
      setup:
        "Keep q = [2, 1] fixed. The teal arrow k starts at [1, 1]. Double k without changing its direction.",
      question: "What happens to these two measures of alignment?",
      choices: [
        "Both double",
        "Dot product doubles; cosine stays fixed",
        "Neither changes",
      ],
      correct: 1,
      action: "Double the arrow",
      label: "Chosen 2D vectors · no learned meanings",
      explain:
        "The dot product includes length as well as direction. Cosine divides out both lengths. A zero vector has no direction, so its cosine similarity is undefined.",
      prompt:
        "Explain why two arrows pointing the same way can have different dot products with q.",
      math: "q · k = Σᵢ qᵢkᵢ = ‖q‖ ‖k‖ cos θ",
      symbols:
        "The dashed segment is k’s projection onto q. Its signed length, multiplied by ‖q‖, gives the dot product. The two axes use the same scale. Real embeddings have many dimensions; individual axes need not have human-readable meanings.",
      extraTitle: "A token vector is a starting point",
      extra:
        "An embedding is a row in a learned table. Contextual layers transform it. Position signals distinguish locations: this miniature adds sine/cosine vectors; RoPE instead rotates query/key pairs. A position signal and a causal mask have different jobs.",
      transfer:
        "Two nonzero vectors are perpendicular. You triple the length of one. What is their new dot product?",
      transferChoices: ["Three", "It depends on the token IDs", "Still zero"],
      transferCorrect: 2,
      transferExplain:
        "The projection is still zero. Scaling a vector cannot change a right angle, so the dot product stays zero.",
      sources: ["attention", "rope"],
      prereq: "overview",
    },
    {
      id: "attention",
      name: "Paying attention",
      group: "02 / INSIDE A TRANSFORMER",
      title: "Letting each token use its context",
      target:
        "Compute a weighted mixture and predict what a causal mask removes.",
      setup:
        "Two allowed positions have equal match scores. Their values are 2 and 8. A third position is in the future and is masked.",
      question: "What value should this attention head return?",
      choices: [
        "8: choose the largest value",
        "2: choose the earliest token",
        "5: mix the allowed values equally",
      ],
      correct: 2,
      action: "Compute the mixture",
      label: "Three keys · a scalar value per key",
      explain:
        "Queries match keys; the resulting weights mix values. A value’s size does not decide its weight. The mask removes future positions before normalization, so the remaining weights still sum to one.",
      prompt:
        "Set the future value to 20. Why does it matter only when you remove the causal mask?",
      math: "a = softmax(qKᵀ / √dₖ + mask) ; output = aV",
      symbols:
        "Here dₖ = 2. Each row below shows a key’s score, its normalized weight a, and its contribution a × value. This head’s scalar output is the one-dimensional case of mixing value vectors. Multiple heads repeat the operation with different projections, then combine their outputs.",
      extraTitle: "Attention weights are not an explanation of truth",
      extra:
        "These chosen vectors demonstrate information mixing. Even learned attention weights alone do not prove why an answer is correct. A high weight is a large contribution to this intermediate mixture, not a citation or a truth score.",
      transfer:
        "A different head has three equal scores and values 2, 10, and 0. Only the first two positions are allowed. What is its output?",
      transferChoices: ["6", "4", "10"],
      transferCorrect: 0,
      transferExplain:
        "The masked position receives zero weight. The two remaining weights are ½ each, giving ½×2 + ½×10 = 6.",
      sources: ["attention"],
      prereq: "vectors",
    },
    {
      id: "block",
      name: "The transformer block",
      group: "02 / INSIDE A TRANSFORMER",
      title: "Building a transformer, one block at a time",
      target:
        "Distinguish the residual stream, contextual mixing, normalization and per-token feature transformation.",
      setup:
        "A block has an existing stream of 12 features per token. Set its attention update to zero, then apply the residual addition.",
      question: "Immediately after that addition, what remains?",
      choices: [
        "Twelve zeros",
        "The incoming stream, unchanged",
        "Only the position signal",
      ],
      correct: 1,
      action: "Remove the update & inspect",
      label: "Actual 12-feature decoder states · untrained",
      explain:
        "A residual connection adds an update to the existing stream. A zero update leaves that stream intact. Attention mixes across positions; the feed-forward network transforms each position independently with shared weights.",
      prompt:
        "Explain why a block needs matching feature widths at each residual addition.",
      math: "H′ = H + Attention(LN(H))\nHnext = H′ + MLP(LN(H′))",
      symbols:
        "LN centers and rescales the features of each token, with ε = 10⁻⁵ here. It does not average across sentences. MLP expands 12 → 24, applies a nonlinear GELU, then projects to 12. The residual stream goes around normalization. This is a pre-LN decoder, not the original paper’s post-LN encoder–decoder.",
      extraTitle: "What changes in other architectures?",
      extra:
        "RMSNorm rescales without subtracting the mean. Gated MLPs and sparse expert layers change the feature transformation. The repeated block structure does not imply shared weights: each layer in this miniature uses a different parameter set. Removing nonlinearity would collapse two linear maps into one.",
      transfer:
        "You add a second transformer layer. Must it apply the same learned transformation as the first?",
      transferChoices: [
        "Yes: repetition means shared weights",
        "No: the structure can repeat with different weights",
        "Yes: only the positions can change",
      ],
      transferCorrect: 1,
      transferExplain:
        "The architecture repeats; ordinarily the parameter matrices do not. Each layer can learn a different transformation of the evolving stream.",
      sources: ["attention", "norm", "rms"],
      prereq: "attention",
    },
    {
      id: "predict",
      name: "The next token",
      group: "02 / INSIDE A TRANSFORMER",
      title: "Turning scores into the next token",
      target:
        "Predict how temperature and top-p change a fixed distribution’s concentration and support.",
      setup:
        "Four possible tokens have scores 2, 1, 0, −1. Keep those scores fixed and lower temperature from 1 to 0.4.",
      question: "What happens to the highest-scoring token?",
      choices: [
        "It receives less probability",
        "Its score is retrained upward",
        "It receives more probability",
      ],
      correct: 2,
      action: "Lower the temperature",
      label: "Illustrative logits · exact probability arithmetic",
      explain:
        "Temperature reshapes the probabilities without changing the logits or learned weights. Top-p then retains the smallest leading set reaching a probability threshold and renormalizes. Sampling draws from that distribution.",
      prompt:
        "Explain why making the distribution sharper cannot supply a missing fact.",
      math: "pᵢ = exp(zᵢ / T) / Σⱼ exp(zⱼ / T)",
      symbols:
        "z is a score (logit), not a probability. T > 0 controls sharpness. Lower T strengthens the preference for larger scores; it does not change their ranking. Greedy selection chooses a maximum directly. The top-p cutoff is applied after softmax; displayed percentages are rounded.",
      extraTitle: "A sample is not the distribution",
      extra:
        "Sample 100 draws and compare counts with exact probabilities. Short samples fluctuate and can omit possible outcomes. Replaying a sample reuses the same draws. Temperature alone is not a reasoning budget, and fluent high-probability text need not be true.",
      transfer:
        "A distribution is [0.50, 0.30, 0.20]. With top-p = 0.60, which probabilities remain after renormalization?",
      transferChoices: ["[1, 0, 0]", "[0.625, 0.375, 0]", "[0.50, 0.30, 0.20]"],
      transferCorrect: 1,
      transferExplain:
        "One token reaches only 0.50. The first two reach 0.80, so retain both and divide their probabilities by 0.80.",
      sources: ["sampling"],
      prereq: "block",
    },
    {
      id: "training",
      name: "How models learn",
      group: "03 / HOW MODELS LEARN",
      title: "Learning the weights from examples",
      target:
        "Connect loss, gradients and weight updates; separate fitting the data from generalization.",
      setup:
        "This separate bigram model uses only the previous token. It begins with almost uniform predictions. Run 20 gradient steps on a tiny corpus.",
      question: "What do these steps directly optimize?",
      choices: [
        "Average loss on the training transitions",
        "Truthfulness on every possible question",
        "The number of tokens in the input",
      ],
      correct: 0,
      action: "Train 20 steps",
      label: "Real SGD · separate bigram model",
      explain:
        "A gradient points toward increasing loss. Gradient descent moves the weights the other way. Lower training loss means a better fit to the supplied examples; held-out data tests whether that fit transfers.",
      prompt:
        "Switch to the conflicting held-out set. Explain how the training curve can improve while the other curve gets worse.",
      math: "L = −(1/N) Σ log p(target | previous token)\nθnext = θ − η ∇L",
      symbols:
        "L is mean surprise in nats. η is the learning rate. For a logit row, the gradient is predicted probability minus the target indicator, averaged over examples. Backpropagation uses the chain rule to compute gradients through deeper models. Here we update a table directly with full-batch SGD.",
      extraTitle: "What this lab does and does not train",
      extra:
        "The 48×48 logit table is separate from the decoder in the first four lessons. The deliberately conflicting test set changes each target to another vocabulary entry: rising loss there demonstrates distribution shift, not a clean IID overfitting experiment. LoRA is another training approach: freeze the original matrix and learn a low-rank update ΔW = BA.",
      transfer:
        "Training loss falls, but loss on a fresh task set rises. What conclusion is supported?",
      transferChoices: [
        "The model improved on every task",
        "The optimizer did not change any weights",
        "The fit improved; generalization needs investigation",
      ],
      transferCorrect: 2,
      transferExplain:
        "The two datasets answer different questions. Overfitting, distribution shift, or a mismatch in objectives can create a gap; the curves alone do not identify the cause.",
      sources: ["attention", "lora"],
      prereq: "predict",
    },
    {
      id: "alignment",
      name: "From model to assistant",
      group: "03 / HOW MODELS LEARN",
      title: "Teaching a model to be an assistant",
      target:
        "Reason about relative preference margins without confusing preference with factual correctness.",
      setup:
        "Compare a preferred and a rejected response. Each slider is its log-probability ratio relative to a frozen reference model. Start both at 0; raise only the preferred one to 1.",
      question: "With β fixed at 0.5, what happens to this pair’s DPO loss?",
      choices: ["It falls", "It rises", "It must stay the same"],
      correct: 0,
      action: "Favor the preferred response",
      label: "One-pair objective · no model fine-tuning",
      explain:
        "This objective rewards a larger chosen–rejected gap relative to a reference. It uses preference labels, so it cannot by itself certify factual accuracy. The chosen response need not become more likely in absolute terms for the relative gap to improve.",
      prompt:
        "Raise both sliders by the same amount. Explain why the loss stays fixed.",
      math: "r⁺ = log π(y⁺|x) − log πref(y⁺|x)\nL = −log σ(β(r⁺ − r⁻))",
      symbols:
        "r⁻ is the analogous rejected-response log ratio. σ is the sigmoid. These are sequence log ratios, not raw probabilities; β scales the preference margin and comes from the reference-policy regularization formulation. The sliders evaluate one pair, not a normalized language model.",
      extraTitle: "Three different learning signals",
      extra:
        "Supervised fine-tuning learns from demonstrations. A common RLHF pipeline learns a reward model from preferences and uses reinforcement learning to optimize a policy. DPO directly optimizes a preference loss without that explicit reward-model/RL loop. All are training; none is merely adding a prompt.",
      transfer:
        "Move (r⁺, r⁻) from (1, 0) to (2, 1) with β unchanged. What happens to DPO loss?",
      transferChoices: ["It halves", "It stays the same", "It doubles"],
      transferCorrect: 1,
      transferExplain:
        "Both pairs have the same gap, 1. The objective depends on the scaled gap, so its value is unchanged.",
      sources: ["dpo", "sft"],
      prereq: "training",
    },
    {
      id: "reasoning",
      name: "Reasoning & test time",
      group: "04 / MODERN LLM SYSTEMS",
      title: "Spending more computation on an answer",
      target:
        "Distinguish independent opportunities from repeated errors, and finding an answer from verifying it.",
      setup:
        "Suppose one attempt succeeds with probability 25%. Compare one attempt with four independent attempts.",
      question: "What is the chance of at least one success in four attempts?",
      choices: ["Still 25%", "About 68%", "Exactly 100%"],
      correct: 1,
      action: "Compare the assumptions",
      label: "Assumed success rate · exact probability model",
      explain:
        "Independent attempts create new chances. Perfectly correlated attempts repeat the same outcome. Having a correct candidate somewhere in the set is different from knowing which candidate to return.",
      prompt:
        "Explain why copying the same answer four times does not give four independent chances.",
      math: "P(at least one success) = 1 − (1 − p)ⁿ",
      symbols:
        "p is a fixed per-attempt success probability and n is the number of independent attempts. All must fail to have no success. If outcomes are perfectly correlated, the chance stays p. A perfect verifier is needed to turn “at least one correct” into “the returned answer is correct.”",
      extraTitle: "Reasoning training versus test-time computation",
      extra:
        "Reinforcement learning with verifiable rewards can change model weights. Generating intermediate work, sampling candidates, and checking them at inference use an already trained model. Longer output alone establishes neither useful computation nor better accuracy. This curve is not a forecast for a real model.",
      transfer:
        "A system generates several candidates, but its checker often rewards convincing mistakes. Does the curve establish the accuracy of the returned answer?",
      transferChoices: [
        "Yes, one correct candidate is enough",
        "Yes, if the response is longer",
        "No, selecting the correct candidate is another problem",
      ],
      transferCorrect: 2,
      transferExplain:
        "The calculation only describes candidate availability under its assumptions. An unreliable checker can select a wrong answer even when a correct one exists.",
      sources: ["reasoning"],
      prereq: "predict",
    },
    {
      id: "experts",
      name: "Experts & efficiency",
      group: "04 / MODERN LLM SYSTEMS",
      title: "Using only part of a larger model",
      target:
        "Separate total capacity, selected expert count and end-to-end computation.",
      setup:
        "A toy router has eight possible experts. Increase selected experts per token from two to four.",
      question: "Which claim follows directly?",
      choices: [
        "The whole model is exactly twice as slow",
        "Twice as many expert paths are selected",
        "The model has twice as many parameters",
      ],
      correct: 1,
      action: "Select four experts",
      label: "Computed router · expert networks are omitted",
      explain:
        "The router assigns scores and selects a subset of experts for each token. Selected gates are renormalized. More total experts can increase capacity without activating every expert, but shared layers and communication still cost work.",
      prompt:
        "Turn the input direction. Explain why the active experts change even though the total number stays eight.",
      math: "y = Σe∈TopK(g) ĝₑ fₑ(x), where g = softmax(xWr)",
      symbols:
        "g is the router distribution; ĝ is renormalized over selected experts; fₑ is an expert network. This lab computes g and ĝ only. Experts are learned transformations, not guaranteed human-named subject departments. k/8 is a count fraction, not a whole-model FLOP or latency ratio.",
      extraTitle: "Other ways to reduce cost",
      extra:
        "Quantization uses fewer bits to represent numbers, with method- and hardware-dependent effects on quality and speed. FlashAttention reorganizes exact attention to reduce memory traffic. Neither is the same operation as routing tokens to fewer expert networks.",
      transfer:
        "A new model doubles its total experts but keeps the same number active per token. What can you infer from these counts alone?",
      transferChoices: [
        "Latency must halve",
        "Every token uses twice as many expert networks",
        "Total expert capacity grows; latency is not determined",
      ],
      transferCorrect: 2,
      transferExplain:
        "The selected count is unchanged. Memory placement, expert sizes, shared computation, routing and communication determine actual cost.",
      sources: ["moe", "flash"],
      prereq: "block",
    },
    {
      id: "memory",
      name: "Memory & retrieval",
      group: "04 / MODERN LLM SYSTEMS",
      title: "Reusing computation, adding information",
      target:
        "Predict cache storage and distinguish saved computation from retrieved evidence.",
      setup:
        "An uncompressed cache holds keys and values for 4,096 tokens. Keep the layer count, KV heads, head width and number format fixed; double the tokens.",
      question: "What happens to the cache’s storage?",
      choices: ["It stays fixed", "It quadruples", "It doubles"],
      correct: 2,
      action: "Double the context",
      label: "Storage calculator · batch 1, FP16",
      explain:
        "A KV cache saves previously computed keys and values. Dense decoding still reads that history. Retrieval is a different operation: finding material to add to the context. Neither operation automatically updates learned weights.",
      prompt:
        "Search for “river bank money”. Explain why a shared word is not proof that a note supports a financial claim.",
      math: "KV bytes = 2 × tokens × layers × KV heads × head width × bytes/element",
      symbols:
        "The leading 2 counts keys and values. Here layers = 32, head width = 128, bytes/element = 2, batch = 1. MiB = bytes / 2²⁰. Grouped-query attention shares KV heads across query heads. This excludes model weights, other activations and allocation overhead; it is not a full GPU-memory budget.",
      extraTitle: "Why retrieval still needs judgment",
      extra:
        "The local search ranks four notes by TF-IDF cosine similarity. It uses word overlap, not a learned retriever, and generates no answer. A relevant-looking document may be outdated, false, or irrelevant to the specific claim. More context does not guarantee better use of evidence.",
      transfer:
        "You double the tokens and halve the number of KV heads, keeping everything else fixed. How does uncompressed KV storage change?",
      transferChoices: ["It stays the same", "It doubles", "It halves"],
      transferCorrect: 0,
      transferExplain:
        "The two factors cancel: 2 × ½ = 1. This is storage arithmetic; it does not establish equal quality or speed.",
      sources: ["gqa", "rag", "flash"],
      prereq: "attention",
    },
    {
      id: "multimodal",
      name: "Beyond language",
      group: "04 / MODERN LLM SYSTEMS",
      title: "Bringing images into the sequence",
      target:
        "Predict how spatial resolution and patch size change a visual sequence’s length.",
      setup:
        "Split a 224 × 224 image into 16 × 16 patches. Now halve the patch side to 8 pixels, keeping the image fixed.",
      question: "How does the number of patches change?",
      choices: ["2× as many", "4× as many", "The same number"],
      correct: 1,
      action: "Cut smaller patches",
      label: "Patch geometry · no image recognition",
      explain:
        "Halving the patch side doubles the count across and down. Their product is four times larger. A vision model can project patch contents into vectors and keep position information so the sequence retains spatial structure.",
      prompt:
        "Explain why increasing image detail can increase the token budget even when the text stays the same.",
      math: "N = (H / P) × (W / P)",
      symbols:
        "H and W are image dimensions; P is patch width and height. An RGB patch has 3P² raw values before projection to a feature vector. The formula assumes exact divisibility, no overlap and no padding. The visible mosaic is an illustration; the patch count is computed.",
      extraTitle: "From patches to multimodal systems",
      extra:
        "An image encoder, projection or resampler can connect visual features to a language model. Actual visual token counts can include crops, special tokens, pooling or compression. Audio needs its own representation; video also introduces time. This grid demonstrates one foundational construction, not every multimodal architecture.",
      transfer:
        "A 320 × 160 image uses nonoverlapping 16 × 16 patches. Ignoring special tokens, how many patches are there?",
      transferChoices: ["30", "400", "200"],
      transferCorrect: 2,
      transferExplain:
        "There are 320/16 = 20 columns and 160/16 = 10 rows, so 20 × 10 = 200 patches.",
      sources: ["vit"],
      prereq: "vectors",
    },
    {
      id: "evaluation",
      name: "Knowing what to trust",
      group: "04 / MODERN LLM SYSTEMS",
      title: "Testing whether a system works",
      target:
        "Distinguish sampling uncertainty from dataset bias and task mismatch.",
      setup:
        "One test gets 7 of 10 questions right. Another gets 700 of 1,000 right. Assume independent questions drawn from the same relevant population.",
      question:
        "Which result gives a narrower interval for population accuracy?",
      choices: ["700 of 1,000", "7 of 10", "They have the same precision"],
      correct: 0,
      action: "Compare the uncertainty",
      label: "Hypothetical outcomes · 95% Wilson intervals",
      explain:
        "Both observed accuracies are 70%, but the larger sample estimates the population more precisely under the assumptions. A narrower interval does not repair biased tasks, contamination, dependence, or a mismatch with your use case.",
      prompt:
        "Explain why a precise score on trivia might be weak evidence for success on your own coding tasks.",
      math: "center = (p̂ + z²/(2n)) / (1 + z²/n)\nhalf-width = z√(p̂(1−p̂)/n + z²/(4n²)) / (1 + z²/n)",
      symbols:
        "p̂ = correct / n; z = 1.96. The interval is center ± half-width. This nominal 95% procedure has approximate long-run coverage under its assumptions; it does not assign a 95% probability to a fixed true accuracy. No questions are sampled by this calculator.",
      extraTitle: "What belongs beside a benchmark score?",
      extra:
        "Compare the same tasks, scoring rules, tool access and sampling budget. Inspect failure cases, uncertainty, cost and latency. A large context window, fluent explanation or high rank does not establish reliability for a particular workflow. Repeating the same question does not create independent evidence.",
      transfer:
        "A million near-duplicate trivia questions produce a very narrow nominal interval. Does that establish reliability on unfamiliar programming tasks?",
      transferChoices: [
        "Yes: a million is enough",
        "No: dependence and task mismatch remain",
        "Yes: the interval includes every kind of uncertainty",
      ],
      transferCorrect: 1,
      transferExplain:
        "The interval cannot turn duplicate or irrelevant tasks into representative independent evidence. Evaluate the work you actually need the system to perform.",
      sources: ["wilson"],
      prereq: "reasoning",
    },
  ];
  function state() {
    return {
      stage: "learn",
      prediction: null,
      revealed: false,
      transfer: null,
      changed: false,
    };
  }
  function choose(s, answer) {
    s.prediction = answer;
  }
  function reveal(s) {
    if (s.prediction === null) return false;
    s.revealed = true;
    s.stage = "explore";
    return true;
  }
  function invalidate(s) {
    s.prediction = null;
    s.changed = true;
  }
  global.Course = { units, sources, state, choose, reveal, invalidate };
})(typeof window !== "undefined" ? window : globalThis);
