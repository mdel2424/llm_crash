(function (global) {
  'use strict';
  var LLM = global.LLM,
    Sim = global.Sim,
    World = global.World,
    $ = function (id) {
      return document.getElementById(id);
    };
  var chapter = 0,
    active = null,
    flyTo = null,
    lastPaint = 0,
    initialized = false,
    visited = {},
    quizAnswers = {},
    openDetails = {},
    queryIndex = 4,
    head = 0,
    preview = null,
    toastTimer;
  var random = LLM.rng(424),
    training = LLM.newTraining();
  training.history.push({
    step: 0,
    train: LLM.loss(training, training.train),
    test: LLM.loss(training, training.test)
  });
  var lab = {
    angle: 52,
    length: 2,
    rate: 3,
    chosen: 0.8,
    rejected: -0.2,
    beta: 0.5,
    attempts: 4,
    success: 0.3,
    experts: 2,
    routeAngle: 40,
    context: 4096,
    kvHeads: 8,
    query: 'attention context',
    retrieval: false,
    patch: 16,
    resolution: 224,
    evalN: 100,
    evalRate: 70,
    sampleCounts: LLM.vocab.map(function () {
      return 0;
    }),
    draws: 0
  };
  var chapters = [
    {
      id: 'overview',
      name: 'The big picture',
      group: 'THE FOUNDATIONS',
      scene: 'town',
      title: 'A little world. <br>A large language model.',
      subtitle: 'Follow a thought from text to prediction. Stop anywhere. Look closer.'
    },
    {
      id: 'vectors',
      name: 'Tokens & vectors',
      group: 'THE FOUNDATIONS',
      scene: 'vectors',
      station: 'embed',
      title: 'Meaning starts <br>with a direction.',
      subtitle: 'Move a vector. Watch an abstract operation turn into something you can see.'
    },
    {
      id: 'attention',
      name: 'Paying attention',
      group: 'THE FOUNDATIONS',
      scene: 'attention',
      station: 'attention',
      title: 'Context changes <br>everything.',
      subtitle: 'Each row is a question. Each column is a possible source of information.'
    },
    {
      id: 'block',
      name: 'The transformer block',
      group: 'THE FOUNDATIONS',
      scene: 'town',
      station: 'ffn',
      title: 'One block. <br>Many layers of context.',
      subtitle: 'Sharing information and transforming features, repeated with different weights.'
    },
    {
      id: 'predict',
      name: 'The next token',
      group: 'THE FOUNDATIONS',
      scene: 'predict',
      station: 'sample',
      title: 'A possibility <br>becomes a word.',
      subtitle: 'Turn scores into a distribution, then let a weighted roll of the dice decide.'
    },
    {
      id: 'training',
      name: 'How models learn',
      group: 'LEARNING TO LEARN',
      scene: 'training',
      title: 'Every mistake <br>is a direction.',
      subtitle: 'Train a tiny model yourself. Follow the gradient and watch its predictions change.'
    },
    {
      id: 'alignment',
      name: 'From model to assistant',
      group: 'LEARNING TO LEARN',
      scene: 'alignment',
      title: 'Prediction is a start. <br>Preference is a signal.',
      subtitle: 'See how demonstrations, preferences, and rewards shape a useful assistant.'
    },
    {
      id: 'reasoning',
      name: 'Reasoning & test time',
      group: 'THE CURRENT FRONTIER',
      scene: 'reasoning',
      title: 'More time. <br>More ways to think.',
      subtitle: 'Explore the relationship between inference compute, search, and verification.'
    },
    {
      id: 'experts',
      name: 'Experts & efficiency',
      group: 'THE CURRENT FRONTIER',
      scene: 'experts',
      title: 'A big model. <br>A smaller active path.',
      subtitle: 'Route a token through a few experts, then separate capacity from compute.'
    },
    {
      id: 'memory',
      name: 'Memory & retrieval',
      group: 'THE CURRENT FRONTIER',
      scene: 'memory',
      title: 'What fits in context? <br>What can be found?',
      subtitle: 'Explore the cost of remembering tokens and the value of retrieving evidence.'
    },
    {
      id: 'multimodal',
      name: 'Beyond language',
      group: 'THE CURRENT FRONTIER',
      scene: 'multimodal',
      title: 'Different signals. <br>A shared conversation.',
      subtitle: 'Turn an image into patches, and see why visual detail has a token cost.'
    },
    {
      id: 'evaluation',
      name: 'Knowing what to trust',
      group: 'THE CURRENT FRONTIER',
      scene: 'evaluation',
      title: 'A score needs <br>a little context, too.',
      subtitle:
        'Read benchmark results with uncertainty, experimental controls, and healthy curiosity.'
    }
  ];
  var lessons = {
    overview: {
      name: 'Everything starts with a prediction.',
      tag: 'FOLLOW THE TOKEN',
      short:
        'An LLM takes some text and predicts what could come next. Repeat that small step, and a conversation emerges.',
      body: 'This town makes the hidden work visible. A carrier takes your tokens through embeddings, attention, and layers of computation. Its bars are real numbers. Each station changes them. Take the guided tour, or select any building to see what happens inside.',
      simple:
        'A language model learns a conditional distribution: given this context, how plausible is each possible next token? Fluent text emerges by repeatedly using a model of that distribution. Predicting text can require learning syntax, facts, and patterns of reasoning, but does not guarantee truth.',
      math: 'P(t₁, …, tₙ) = ∏ᵢ P(tᵢ | t₁, …, tᵢ₋₁). A decoder transformer parameterizes each conditional distribution using attention and feed-forward layers. Training adjusts weights; inference uses them to predict.',
      quiz: [
        'When you send an ordinary prompt, what usually changes?',
        ['The context and activations', 'All the model’s learned weights'],
        0,
        'Ordinary inference changes the context and temporary activations. Training or fine-tuning changes the parameters.'
      ]
    },
    training: {
      name: 'Learning is a feedback loop.',
      tag: 'A REAL TRAINING EXPERIMENT',
      short:
        'Make a prediction. Measure its surprise. Adjust the weights in the direction that reduces the error.',
      body: 'Press “Train 20 steps.” This separate bigram model learns the next word from only the previous word, using a small set of training transitions. The loss curve is computed after every gradient update. The orange curve uses held-out transitions. Lower training loss means a better fit to these examples; generalization needs its own measurement. This lab trains a simple table of logits, not the transformer in the town.',
      simple:
        'The correct next token gets a vote. If the model gave it little probability, the loss is large. A gradient tells each weight which way to move to make the correct token more likely next time.',
      math: 'L(θ) = −(1/N)Σ log pθ(target | context). For a row of logits, ∂L/∂zⱼ = pⱼ − 1[j = target], averaged over examples. Gradient descent: θ ← θ − η∇L. Backpropagation applies the chain rule through many layers. This lab uses full-batch SGD; large models commonly use adaptive optimizers.',
      quiz: [
        'Training loss falls while held-out loss rises. What might that mean?',
        ['The model is certainly better', 'The model may be overfitting'],
        1,
        'Training and held-out performance answer different questions. A widening gap is evidence to investigate generalization, data shift, and overfitting.'
      ],
      source: 'attention'
    },
    alignment: {
      name: 'Learning which answers we prefer.',
      tag: 'POST-TRAINING',
      short:
        'A good continuation of internet text is not automatically a helpful response to a person.',
      body: 'Supervised fine-tuning (SFT) learns from demonstrations. RLHF learns from human preferences through a reward signal. Direct Preference Optimization (DPO) instead fits preferred versus rejected responses with a classification-style objective. Here the sliders are log-probability ratios relative to a frozen reference model. Widen the chosen–rejected gap and watch DPO loss fall. This computes one pair’s objective; it does not fine-tune the town.',
      simple:
        'Show the model two possible responses and say which you prefer. The objective rewards increasing the chosen response’s probability relative to both the rejected one and a reference model. Preference quality determines what behavior is encouraged.',
      math: 'r⁺ = log πθ(y⁺|x) − log πref(y⁺|x), similarly r⁻. L_DPO = −log σ(β(r⁺ − r⁻)). β controls the scale relative to the reference. The sliders supply sequence-level log ratios, not raw probabilities. DPO is not identical to SFT or on-policy RL.',
      quiz: [
        'Does preference training guarantee factual accuracy?',
        ['Yes, a preferred answer is true', 'No, preferences can reward convincing errors'],
        1,
        'A response can be preferred for style or confidence while being wrong. Grounding, reward design, and evaluation still matter.'
      ],
      source: 'dpo'
    },
    reasoning: {
      name: 'Spend compute on the answer.',
      tag: 'INFERENCE-TIME COMPUTE',
      short:
        'A model can spend more computation on intermediate work, multiple candidates, and checking.',
      body: 'Increase the number of attempts. Under the deliberately idealized assumptions of independent attempts and a perfect verifier, the chance of finding at least one correct answer rises as 1 − (1 − p)ⁿ. Real attempts are correlated; verifiers make mistakes. This curve is a probability lesson, not a forecast of a frontier model. Reasoning training with verifiable rewards and inference-time search complement one another. Longer outputs alone do not establish better reasoning.',
      simple:
        'If you can reliably check an answer, several attempts may help. But repeating the same mistaken method may add little. Better search requires diversity, a useful checking signal, and a sensible compute budget.',
      math: 'Independent Bernoulli trials with success probability p: P(at least one success) = 1 − (1 − p)ⁿ. If attempts are perfectly correlated, the probability remains p. RL with verifiable rewards updates weights during training; test-time compute runs an already trained model for longer or along more paths.',
      quiz: [
        'Does doubling reasoning tokens guarantee better accuracy?',
        ['Yes, more tokens always help', 'No, extra work can be redundant or wrong'],
        1,
        'Compute helps only through useful computation. Candidate diversity, verification, the task, and training all affect the result.'
      ],
      source: 'r1',
      update:
        'Current direction: more capable verifiers, agentic environments, and measured performance at a fixed compute budget.'
    },
    experts: {
      name: 'Capacity does not equal activity.',
      tag: 'MIXTURE OF EXPERTS',
      short: 'A router can activate a small subset of feed-forward experts for each token.',
      body: 'Rotate the input direction and watch the selected experts change. This toy router calculates eight logits from a 2D vector, applies softmax, then keeps the top k and renormalizes their gates. It does not execute the expert networks. Increasing k raises the number of active experts. Sparse activation can increase total parameter capacity without using all parameters on every token, while routing, memory, communication, and load balancing still cost resources.',
      simple:
        'A library can hold many reference books while you open only a few for one question. More books increase capacity; how many you consult affects the work. Experts are learned networks, not guaranteed subject-specific departments.',
      math: 'g = softmax(xWr); S = TopK(g); y = Σe∈S [gₑ/Σs∈S gₛ] fₑ(x). Total parameters count all experts; active parameters count the selected path plus shared components. The fraction k/8 here describes expert activation only, not whole-model FLOPs or real latency.',
      quiz: [
        'Does 2 of 8 experts mean the whole model uses exactly 25% of its compute?',
        ['Yes, always', 'No, shared layers and overhead also count'],
        1,
        'Attention, shared experts, routing and communication are outside that simple fraction. Parameter counts alone are not a latency estimate.'
      ],
      source: 'v4',
      update:
        'September 10, 2026: DeepSeek describes V4.1-Flash as an asymmetric causal encoder–decoder MoE with native visual understanding. Treat vendor performance comparisons as reported results.'
    },
    memory: {
      name: 'Two different kinds of memory.',
      tag: 'CONTEXT, CACHE & EVIDENCE',
      short:
        'A KV cache saves previous attention work. Retrieval supplies relevant documents to the context.',
      body: 'Change context length to see the storage cost of an illustrative cache. Then switch to retrieval and search the four local notes. The search really computes TF-IDF cosine similarity. Retrieval changes what evidence is supplied; it does not update model weights or prove the evidence is true. Longer context and better retrieval solve related but different problems. Sparse attention and compressed caches aim to lower the cost of working with long histories.',
      simple:
        'The cache is scratch work you keep to avoid recomputing it. Retrieval is looking something up in a notebook. Neither is the same as permanently learning new weights.',
      math: 'Uncompressed KV bytes = 2 × tokens × layers × KV_heads × head_dim × bytes_per_element. We assume 32 layers, head_dim = 128, FP16 (2 bytes), batch = 1. GQA shares KV heads across query heads. Dense prefill attention scales O(n²d); decode with a cache reads O(nd) keys/values per layer. FlashAttention reduces memory traffic without approximating the attention result.',
      quiz: [
        'Does a KV cache reduce the number of tokens that a dense decode query can attend to?',
        ['Yes, it skips old tokens', 'No, it reuses their keys and values'],
        1,
        'A normal KV cache avoids recomputing past projections. Dense attention still reads the cached history. Sparsity is a separate change.'
      ],
      source: 'flash',
      update:
        'DeepSeek-V4’s technical report explores compressed sparse attention and heavily compressed attention for million-token contexts.'
    },
    multimodal: {
      name: 'An image can become a sequence.',
      tag: 'MULTIMODAL REPRESENTATIONS',
      short: 'Images, audio, and text need representations that a model can combine.',
      body: 'Move the patch-size slider. The same square image becomes a grid of patches: smaller patches keep finer spatial detail but create more tokens. A vision encoder transforms patches into features; a projection or resampler connects them to a language model. This mosaic illustrates patchification only. It performs no image recognition. Real systems can use dynamic resolution, multiple crops, pooled visual tokens, and audio-specific encoders. A video adds a time dimension to the same budget problem.',
      simple:
        'Cut a picture into tiles, turn each tile into a list of numbers, and preserve where each tile came from. A model can then connect these visual features with words. The choice of tiles affects what detail is retained.',
      math: 'For a divisible H×W image and P×P non-overlapping patches, N = (H/P)(W/P). Flattened RGB patch width is 3P²; a learned projection maps it to d features. Here H = W = 224 or 448, and P = 8, 16, or 32. Special tokens and resampling are omitted.',
      quiz: [
        'Halving patch width and height changes the patch count by…',
        ['2×', '4×'],
        1,
        'There are twice as many patches across and twice as many down, so the count quadruples.'
      ],
      source: 'vit',
      update:
        'September 10, 2026: DeepSeek-V4.1-Flash’s announcement includes native visual understanding. This patch lab illustrates a foundational method, not that model’s undisclosed vision pipeline.'
    },
    evaluation: {
      name: 'Measure the claim you care about.',
      tag: 'EVALUATION & UNCERTAINTY',
      short:
        'A benchmark score is an observation from a particular task set and experimental setup.',
      body: 'Increase the number of test questions while holding the observed accuracy near 70%. The confidence interval narrows. This 95% Wilson interval assumes independent Bernoulli outcomes sampled from a meaningful population; it does not cover dataset contamination or selection bias. Compare models using the same tasks, tool access, sampling budget, and scoring rules. Inspect failure cases and cost. A fluent explanation, a large context window, or a leaderboard rank is not a guarantee of reliability on your application.',
      simple:
        'Seven correct answers out of ten and seven hundred out of a thousand both give 70%. They do not provide the same precision. And neither tells you whether the questions resemble your real use case.',
      math: 'With p̂ = s/n and z = 1.96: center = (p̂ + z²/(2n))/(1 + z²/n); half-width = z√[p̂(1−p̂)/n + z²/(4n²)]/(1 + z²/n). A 95% interval describes the long-run coverage of this procedure, not a 95% probability assigned to a fixed true accuracy.',
      quiz: [
        'A higher leaderboard score establishes that a model is best for your project.',
        ['True', 'False'],
        1,
        'Task distribution, uncertainty, cost, latency, tool access and scoring rules all matter. Evaluate the workflow you actually plan to deploy.'
      ],
      source: 'fable',
      update:
        'September 1, 2026: Anthropic reports Fable 5.1 and Mythos 5.1 evaluations with explicit tool, safeguard, and effort settings. Those settings are part of the result.'
    }
  };
  // Lab copy points at the visual currently on screen; the town retains its
  // own geography-based narration.
  lessons.vectors = {
    name: 'Similarity has a geometry.',
    tag: 'VECTORS & DOT PRODUCTS',
    short:
      'A dot product measures how strongly two vectors point in the same direction, including their lengths.',
    body: 'The blue query q is fixed at [2, 1]. Rotate the green key k and watch its shadow on the blue direction. The amber segment is the projection; multiplying its signed length by the query length gives q · k. Make the vectors perpendicular and the score becomes zero. Change key length: the dot product changes, while cosine similarity stays the same. These are freely chosen 2D vectors, not learned semantic embeddings. In a model, query and key vectors are projections of token representations.',
    simple:
      'Project one arrow onto the direction of another, like casting a shadow. A longer shadow in the same direction gives a larger match. A shadow in the opposite direction gives a negative score.',
    math: 'q · k = Σᵢ qᵢkᵢ = ‖q‖‖k‖ cos θ. Here q = [2, 1], k = ℓ[cos α, sin α]. Projection onto q: proj_q(k) = (q · k / ‖q‖²)q. An embedding lookup retrieves E[token ID]; a learned query or key projection can then transform it.',
    quiz: [
      'Double key length while keeping its direction fixed. What changes?',
      ['Dot product doubles; cosine stays the same', 'Both dot product and cosine double'],
      0,
      'The dot product includes both vector lengths. Cosine divides by the lengths, so it depends only on the angle.'
    ]
  };
  lessons.attention = {};
  Object.keys(World.byId.attention).forEach(function (k) {
    lessons.attention[k] = World.byId.attention[k];
  });
  lessons.attention.name = 'Attention is a sharing budget.';
  lessons.attention.body =
    'Choose a query token to highlight one row. Each cell shows how much weight that position assigns to a key token. Darker purple means a larger weight. Every row sums to 1. The causal mask zeros out the upper triangle so a position cannot use a future token. Turn the mask off to see this restriction disappear, then switch between the two heads. These are the final layer’s actual attention weights from our untrained model. The matrix demonstrates the computation, not a learned account of grammar or meaning.';
  lessons.predict = {};
  Object.keys(World.byId.sample).forEach(function (k) {
    lessons.predict[k] = World.byId.sample[k];
  });
  lessons.predict.name = 'Turn scores into possibilities.';
  lessons.predict.body =
    'Lower temperature to sharpen the distribution; raise it to spread probability across tokens. Top-p keeps the smallest leading set whose cumulative mass reaches its threshold and then renormalizes. The chart shows the leading tokens; the full distribution spans 48 vocabulary items. Draw repeatedly to compare observed frequencies with computed probabilities. These draws all use the same fixed context. In actual generation, each chosen token would join the context before the next prediction. The weights are untrained, so these outputs have no learned language ability.';
  var sources = [
    {
      id: 'attention',
      year: '2017 · FOUNDATION',
      title: 'Attention Is All You Need',
      url: 'https://arxiv.org/abs/1706.03762',
      text: 'The transformer: multi-head attention, position signals, feed-forward layers, residual connections and normalization. Our small pre-LayerNorm decoder adapts these ingredients.'
    },
    {
      id: 'vit',
      year: '2020 · FOUNDATION',
      title: 'An Image Is Worth 16×16 Words',
      url: 'https://arxiv.org/abs/2010.11929',
      text: 'A foundational vision transformer construction that treats an image as a sequence of patches. Modern multimodal systems can use substantially different encoders and token compression.'
    },
    {
      id: 'rag',
      year: '2020 · FOUNDATION',
      title: 'Retrieval-Augmented Generation',
      url: 'https://arxiv.org/abs/2005.11401',
      text: 'Combines a retriever with a generator to supply external knowledge. Our offline search uses TF-IDF to make retrieval inspectable; it is not the learned retriever from this paper.'
    },
    {
      id: 'lora',
      year: '2021 · EFFICIENT ADAPTATION',
      title: 'LoRA: Low-Rank Adaptation of Large Language Models',
      url: 'https://arxiv.org/abs/2106.09685',
      text: 'Freeze pretrained weights and learn a low-rank update ΔW = BA. Useful next reading after gradients: distinguish training memory, update parameter count, and inference cost.'
    },
    {
      id: 'flash',
      year: '2022 · EFFICIENT ATTENTION',
      title: 'FlashAttention',
      url: 'https://arxiv.org/abs/2205.14135',
      text: 'Reorders exact attention computation to reduce memory traffic through tiling. It is not the same as dropping tokens or using sparse attention.'
    },
    {
      id: 'dpo',
      year: '2023 · POST-TRAINING',
      title: 'Direct Preference Optimization',
      url: 'https://arxiv.org/abs/2305.18290',
      text: 'A preference-based objective derived using a reference policy. The alignment lab computes its loss for one chosen/rejected response pair.'
    },
    {
      id: 'r1',
      year: '2025 · REASONING',
      title: 'DeepSeek-R1',
      url: 'https://arxiv.org/abs/2501.12948',
      text: 'Research on incentivizing reasoning with reinforcement learning, including verifiable tasks and transfer to smaller models. This is a training method, distinct from simply sampling more at inference.'
    },
    {
      id: 'deepthink',
      year: 'FEBRUARY 12, 2026 · LAB-REPORTED RESULTS',
      title: 'Gemini 3 Deep Think: science and engineering',
      url: 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-deep-think/',
      text: 'Google reports a specialized reasoning mode for science and engineering, including research-agent applications. This illustrates a shift toward extended problem-solving and verification; its reported benchmark results do not follow the independent-trials formula in our toy experiment.'
    },
    {
      id: 'v4',
      year: '2026 · ARCHITECTURE',
      title: 'DeepSeek-V4 technical report',
      url: 'https://arxiv.org/abs/2606.19348',
      text: 'Describes MoE models, compressed sparse and heavily compressed attention, changes to residual connections, and the Muon optimizer. Its million-token efficiency comparisons are reported for specified settings, not universal speedups.'
    },
    {
      id: 'fable',
      year: 'SEPTEMBER 1, 2026 · LAB-REPORTED RESULTS',
      title: 'Claude Fable 5.1 and Claude Mythos 5.1',
      url: 'https://www.anthropic.com/claude-fable-and-mythos-5-1',
      text: 'Anthropic reports advances in agentic coding and research. Its reported evaluations vary tool access, effort, and safeguards. These details matter when interpreting model scores; they are not independent replications.'
    },
    {
      id: 'v41',
      year: 'SEPTEMBER 10, 2026 · LAB ANNOUNCEMENT',
      title: 'DeepSeek-V4.1-Flash',
      url: 'https://deepseek.com/en/news/deepseek-v4-1-flash/',
      text: 'DeepSeek announces a 552B-parameter MoE with a causal encoder–decoder architecture, 8B active parameters for input and 16B for output, native visual understanding, and a smaller cache. Architecture directions are useful to study; product claims are lab-reported.'
    }
  ];
  var glossary = [
    [
      'Activation',
      'A temporary value produced by a model for a particular input. Parameters are the learned weights.'
    ],
    [
      'Autoregressive',
      'Generate one token, append it, and use the longer prefix to predict again.'
    ],
    [
      'Backpropagation',
      'Use the chain rule to propagate loss derivatives backward through a computation graph.'
    ],
    [
      'Cross entropy',
      'Average negative log-probability of the correct target. With natural logs, its units are nats.'
    ],
    [
      'Perplexity',
      'exp(average cross entropy in nats). Compare only with matching tokenizers and evaluation data.'
    ],
    [
      'Pretraining',
      'Fit a broad data distribution, often by predicting next tokens in a large corpus.'
    ],
    ['Fine-tuning', 'Continue training on selected examples or objectives to adapt a model.'],
    [
      'LoRA',
      'Represent a weight update as a low-rank product BA while freezing the original matrix.'
    ],
    [
      'Distillation',
      'Train a student using signals produced by a teacher. The signal may be logits, labels, or generated solutions.'
    ],
    [
      'Quantization',
      'Represent weights or activations with fewer bits. Speed and quality depend on hardware and the method.'
    ],
    [
      'Agent',
      'A system that repeatedly uses a model to choose actions, call tools, and inspect their results. Tool outputs belong to the context, not automatically to the learned weights.'
    ],
    [
      'Hallucination',
      'An unsupported or false output that can still be fluent and confident. Model probabilities are not calibrated truth probabilities.'
    ],
    [
      'RoPE',
      'Rotary position embeddings: rotate query and key pairs so attention scores reflect relative position.'
    ],
    [
      'GQA',
      'Grouped-query attention: multiple query heads share fewer key/value heads, reducing cache storage.'
    ]
  ];
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(n) {
    return n < 10 ? '0' + n : String(n);
  }
  function currentLesson() {
    return chapter === 0
      ? active && World.byId[active]
        ? World.byId[active]
        : lessons.overview
      : lessons[chapters[chapter].id] || World.byId[chapters[chapter].station];
  }
  function saveProgress() {
    try {
      localStorage.setItem(
        'latent-progress-v1',
        JSON.stringify({ visited: visited, answers: quizAnswers })
      );
    } catch (e) {
      /* file:// and private storage may be unavailable */
    }
  }
  function renderNav() {
    var group = '',
      html = '';
    chapters.forEach(function (c, i) {
      if (c.group !== group) {
        group = c.group;
        html += '<div class="nav-group">' + group + '</div>';
      }
      html +=
        '<button class="chapter' +
        (chapter === i ? ' active' : '') +
        (visited[c.id] ? ' visited' : '') +
        '" data-chapter="' +
        i +
        '"' +
        (chapter === i ? ' aria-current="page"' : '') +
        '><span class="nav-num">' +
        num(i + 1) +
        '</span>' +
        c.name +
        '<span class="nav-dot"></span></button>';
    });
    $('chapters').innerHTML = html;
    var count = Object.keys(visited).length;
    $('progress-count').textContent = count + ' / 12';
    $('course-progress').style.width = (count / 12) * 100 + '%';
  }
  function recompute() {
    preview = LLM.forward(Sim.state.prompt, {
      layers: Sim.state.layers,
      temperature: Sim.state.temperature,
      topP: Sim.state.topP,
      causal: Sim.state.causal
    });
    queryIndex = Math.min(queryIndex, preview.tokens.length - 1);
    lab.draws = 0;
    lab.sampleCounts = LLM.vocab.map(function () {
      return 0;
    });
  }
  function select(index, station) {
    clearTimeout(toastTimer);
    $('toast').hidden = true;
    chapter = Math.max(0, Math.min(chapters.length - 1, index));
    active = station || null;
    var c = chapters[chapter];
    Sim.pause();
    if (c.scene === 'town') Sim.state.causal = true;
    visited[c.id] = true;
    saveProgress();
    document.body.classList.toggle('lab-mode', c.scene !== 'town');
    $('page-title').innerHTML = c.title;
    $('page-subtitle').textContent = c.subtitle;
    $('breadcrumb').innerHTML =
      c.group + ' <span>/</span> ' + num(chapter + 1) + ' — ' + c.name.toUpperCase();
    $('stage').setAttribute(
      'aria-label',
      c.name +
        ' visual experiment. Numerical results and controls are available in the lesson panel.'
    );
    $('scene-label').textContent =
      c.scene === 'town'
        ? 'TRANSFORMER TOWN'
        : {
            vectors: 'THE GEOMETRY LAB',
            attention: 'THE ATTENTION LAB',
            predict: 'THE SAMPLING LAB',
            training: 'THE TRAINING LAB',
            alignment: 'THE PREFERENCE LAB',
            reasoning: 'THE REASONING LAB',
            experts: 'THE ROUTING LAB',
            memory: 'THE MEMORY LAB',
            multimodal: 'THE VISION LAB',
            evaluation: 'THE EVALUATION LAB'
          }[c.scene];
    $('scene-detail').textContent =
      c.scene === 'town'
        ? 'A working miniature · untrained weights'
        : 'Change an input. Follow the consequence.';
    $('prompt-controls').hidden =
      c.scene !== 'town' && ['attention', 'predict'].indexOf(c.scene) < 0;
    $('lab-controls').hidden =
      c.scene === 'town' || c.scene === 'attention' || c.scene === 'predict';
    if (c.scene === 'predict') {
      $('lab-controls').hidden = false;
      $('prompt-controls').hidden = true;
    }
    if (c.scene === 'attention') {
      $('lab-controls').hidden = false;
      $('prompt-controls').hidden = true;
    }
    if (c.station && c.scene === 'town') {
      Sim.seek(c.station);
      active = c.station;
    } else if (station) {
      Sim.seek(station);
      active = station;
    } else if (c.scene === 'town') {
      Sim.reset();
    }
    renderNav();
    recompute();
    renderControls();
    renderLesson();
    paint(true);
    $('sidebar').classList.remove('open');
    $('menu-toggle').setAttribute('aria-expanded', 'false');
    if (initialized && global.Camera) global.Camera.fit();
    if (location.hash !== '#' + c.id) history.replaceState(null, '', '#' + c.id);
  }
  function sourceLink(id) {
    var s = sources.filter(function (x) {
      return x.id === id;
    })[0];
    return s
      ? '<a class="source-link" href="' +
          s.url +
          '" target="_blank" rel="noopener noreferrer">Read: ' +
          s.title +
          ' ↗</a>'
      : '';
  }
  function renderLesson() {
    var d = currentLesson(),
      overview = chapter === 0 && !active,
      key = d.id || chapters[chapter].id;
    $('sheet-title').textContent = 'Read: ' + d.name;
    $('lesson-label').textContent = overview ? 'FOLLOW THE TOKEN' : d.tag || 'EXPLORE THE IDEA';
    var si = World.districts.indexOf(d);
    $('lesson-number').textContent = si >= 0 ? num(si + 1) + ' / 09' : num(chapter + 1) + ' / 12';
    var html = overview ? '<div class="lesson-icon">↗</div>' : '';
    html +=
      '<h2>' +
      d.name +
      '</h2><div class="explain-shortcuts"><button data-expand="simple">Build intuition +</button><button data-expand="math">Show the math +</button></div><p class="lede">' +
      d.short +
      '</p><p class="body-copy">' +
      d.body +
      '</p>';
    if (overview)
      html +=
        '<div><span class="mini-tag">12 dimensions</span><span class="mini-tag">2 attention heads</span><span class="mini-tag">9 stops</span></div><button class="primary-button" id="start-tour">Take the guided tour <span>→</span></button>';
    if (chapter === 0)
      html +=
        '<div class="station-buttons" aria-label="Jump to a station">' +
        World.districts
          .map(function (x, i) {
            return (
              '<button data-station="' +
              x.id +
              '" title="' +
              x.name +
              '" class="' +
              (active === x.id ? 'active' : '') +
              '">' +
              num(i + 1) +
              ' ' +
              x.name.split(' ')[0] +
              '</button>'
            );
          })
          .join('') +
        '</div>';
    if (d.update)
      html +=
        '<p class="research-date">' +
        d.update +
        '</p>' +
        sourceLink(d.source) +
        (chapters[chapter].id === 'reasoning' ? sourceLink('deepthink') : '') +
        (chapters[chapter].id === 'experts' || chapters[chapter].id === 'multimodal'
          ? sourceLink('v41')
          : '');
    else if (d.source) html += sourceLink(d.source);
    $('lesson-content').innerHTML = html;
    $('details-panel').innerHTML =
      '<details class="expandable" data-detail="simple"><summary>Build the intuition</summary><p>' +
      d.simple +
      '</p></details><details class="expandable" data-detail="math"><summary>Show the math</summary><div class="math-box">' +
      d.math +
      '</div></details><details class="expandable" data-detail="quiz"><summary>Check your intuition</summary><p>' +
      d.quiz[0] +
      '</p>' +
      d.quiz[1]
        .map(function (s, i) {
          return (
            '<button class="quiz-option" data-answer="' +
            i +
            '" data-key="' +
            key +
            '">' +
            s +
            '</button>'
          );
        })
        .join('') +
      '<p class="quiz-feedback" id="quiz-feedback" aria-live="polite"></p></details>';
    $('details-panel')
      .querySelectorAll('details')
      .forEach(function (el) {
        if (openDetails[key + el.dataset.detail]) el.open = true;
        el.addEventListener('toggle', function () {
          openDetails[key + el.dataset.detail] = el.open;
          if (el.open) Sim.pause();
          paint(true);
        });
      });
    $('lesson-navigation').innerHTML =
      '<button data-nav="-1"' +
      (chapter === 0 ? ' disabled' : '') +
      '>← Previous</button><button data-nav="1"' +
      (chapter === 11 ? ' disabled' : '') +
      '>Next chapter →</button>';
    $('inspector').scrollTop = 0;
    if (quizAnswers[key] != null) showAnswer(quizAnswers[key], key, false);
  }
  function showAnswer(answer, key, persist) {
    var d = currentLesson(),
      correct = answer === d.quiz[2];
    $('details-panel')
      .querySelectorAll('[data-answer]')
      .forEach(function (b) {
        var n = +b.dataset.answer;
        b.classList.toggle('correct', n === answer && correct);
        b.classList.toggle('incorrect', n === answer && !correct);
        b.setAttribute('aria-pressed', n === answer ? 'true' : 'false');
      });
    $('quiz-feedback').textContent = (correct ? 'Exactly. ' : 'Look again. ') + d.quiz[3];
    if (persist) {
      quizAnswers[key] = answer;
      saveProgress();
    }
  }
  function range(id, label, min, max, step, value) {
    return (
      '<label for="lab-' +
      id +
      '">' +
      label +
      ' <input id="lab-' +
      id +
      '" type="range" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" value="' +
      value +
      '"><output id="out-' +
      id +
      '">' +
      value +
      '</output></label>'
    );
  }
  function renderControls() {
    var scene = chapters[chapter].scene,
      html = '';
    if (scene === 'vectors')
      html =
        range('angle', 'Key direction', -180, 180, 1, lab.angle) +
        range('length', 'Key length', 0.1, 3, 0.1, lab.length);
    if (scene === 'attention')
      html =
        '<label for="lab-head">Attention head <select id="lab-head"><option value="0"' +
        (head === 0 ? ' selected' : '') +
        '>Head 1</option><option value="1"' +
        (head === 1 ? ' selected' : '') +
        '>Head 2</option></select></label><label class="mask-toggle"><input id="lab-causal" type="checkbox"' +
        (Sim.state.causal ? ' checked' : '') +
        '>Causal mask</label><label for="lab-prompt">Prompt <input type="text" id="lab-prompt" value="' +
        esc(Sim.state.prompt) +
        '" maxlength="180"></label><button data-action="apply-prompt">Update</button>';
    if (scene === 'predict')
      html =
        range('temperature', 'Temperature', 0.1, 2, 0.05, Sim.state.temperature) +
        range('topP', 'Top-p', 0.1, 1, 0.05, Sim.state.topP) +
        '<button data-action="draw-one">Draw once</button><button data-action="draw-twenty">Draw 20 times</button>';
    if (scene === 'training')
      html =
        '<button data-action="train">Train 20 steps ↗</button>' +
        range('rate', 'Learning rate', 0.1, 8, 0.1, lab.rate) +
        '<button data-action="reset-training">Reset weights</button>';
    if (scene === 'alignment')
      html =
        range('chosen', 'Chosen log ratio', -3, 3, 0.1, lab.chosen) +
        range('rejected', 'Rejected log ratio', -3, 3, 0.1, lab.rejected) +
        range('beta', 'β', 0.1, 2, 0.1, lab.beta);
    if (scene === 'reasoning')
      html =
        range('attempts', 'Attempts', 1, 16, 1, lab.attempts) +
        range('success', 'Success per attempt', 0.05, 0.95, 0.05, lab.success);
    if (scene === 'experts')
      html =
        range('routeAngle', 'Input direction', -180, 180, 1, lab.routeAngle) +
        range('experts', 'Active experts', 1, 8, 1, lab.experts);
    if (scene === 'memory')
      html =
        '<button data-action="memory-mode">' +
        (lab.retrieval ? '← Explore KV cache' : 'Explore retrieval →') +
        '</button>' +
        (lab.retrieval
          ? '<label for="lab-query">Find notes <input id="lab-query" type="text" maxlength="100" value="' +
            esc(lab.query) +
            '"></label>'
          : range('context', 'Context tokens', 1024, 32768, 1024, lab.context) +
            '<label for="lab-kvHeads">KV heads <select id="lab-kvHeads">' +
            [1, 2, 4, 8, 32]
              .map(function (n) {
                return '<option' + (lab.kvHeads === n ? ' selected' : '') + '>' + n + '</option>';
              })
              .join('') +
            '</select></label>');
    if (scene === 'multimodal')
      html =
        '<label for="lab-patch">Patch size <select id="lab-patch">' +
        [8, 16, 32]
          .map(function (n) {
            return '<option' + (n === lab.patch ? ' selected' : '') + '>' + n + '</option>';
          })
          .join('') +
        '</select></label><label for="lab-resolution">Image width & height <select id="lab-resolution">' +
        [224, 448]
          .map(function (n) {
            return '<option' + (n === lab.resolution ? ' selected' : '') + '>' + n + '</option>';
          })
          .join('') +
        '</select></label>';
    if (scene === 'evaluation')
      html =
        range('evalN', 'Test questions', 10, 1000, 10, lab.evalN) +
        range('evalRate', 'Observed accuracy %', 0, 100, 1, lab.evalRate);
    $('lab-controls').innerHTML = html;
  }
  function vectors(v) {
    var max = Math.max(1.5, Math.max.apply(null, v.map(Math.abs)));
    return (
      '<div class="vector-bars" aria-label="Hidden vector: ' +
      v
        .map(function (x) {
          return x.toFixed(2);
        })
        .join(', ') +
      '">' +
      v
        .map(function (x) {
          return (
            '<span title="' +
            x.toFixed(3) +
            '"><i style="height:' +
            Math.max(1, (Math.abs(x) / max) * 47) +
            '%;' +
            (x >= 0 ? 'bottom' : 'top') +
            ':50%;background:' +
            (x >= 0 ? '#c8aa70' : '#99b8c6') +
            '"></i></span>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function stats(a, b) {
    return (
      '<div class="stat-row"><div class="stat"><strong>' +
      a[0] +
      '</strong><span>' +
      a[1] +
      '</span></div><div class="stat"><strong>' +
      b[0] +
      '</strong><span>' +
      b[1] +
      '</span></div></div>'
    );
  }
  function bars(p, labels, limit) {
    return p
      .map(function (v, i) {
        return { p: v, label: labels[i] };
      })
      .sort(function (a, b) {
        return b.p - a.p;
      })
      .slice(0, limit || 6)
      .map(function (o) {
        return (
          '<div class="bar-row"><span class="bar-name">' +
          esc(o.label) +
          '</span><span class="bar-track"><i style="width:' +
          o.p * 100 +
          '%"></i></span><span class="bar-value">' +
          (o.p * 100).toFixed(1) +
          '%</span></div>'
        );
      })
      .join('');
  }
  function live() {
    var c = chapters[chapter],
      s = Sim.state,
      m = s.model,
      html = '',
      scene = c.scene;
    if (scene === 'town') {
      if (active === 'tokenize') {
        html =
          '<div class="live-heading">YOUR TOKENS</div><div class="token-list">' +
          m.tokens
            .map(function (t, i) {
              return (
                '<span class="token-button' +
                (m.ids[i] === 0 ? ' unknown' : '') +
                '">' +
                esc(t) +
                '<small>ID ' +
                m.ids[i] +
                '</small></span>'
              );
            })
            .join('') +
          '</div><p class="small-note">Lowercased word/punctuation tokenizer. ' +
          (m.truncated
            ? 'Only the first 20 tokens are used.'
            : 'Unknown pieces map to &lt;unk&gt; (ID 0).') +
          '</p>';
      } else if (m.probabilities.length && ['logits', 'sample', 'done'].indexOf(s.station) >= 0) {
        html =
          '<div class="live-heading">NEXT-TOKEN PROBABILITIES <span>UNTRAINED</span></div>' +
          bars(m.probabilities, LLM.vocab, 5) +
          '<div class="interpretation">Generated: ' +
          esc(s.output.join(' ') || 'No token drawn yet') +
          '</div>';
      } else {
        var v = m.hidden.length
          ? m.hidden[m.hidden.length - 1]
          : LLM.embeddings[m.ids[m.ids.length - 1]];
        html =
          '<div class="live-heading">INSIDE THE CARRIER <span>' +
          esc(m.tokens[m.tokens.length - 1]) +
          '</span></div>' +
          vectors(v) +
          '<p class="small-note">' +
          (m.hidden.length
            ? 'Current hidden state.'
            : 'Embedding preview; loaded at the library.') +
          ' 12 real coordinates.<br><strong>Blue</strong> is negative. <strong>Amber</strong> is positive.</p>' +
          stats(
            [m.tokens.length, 'CONTEXT TOKENS'],
            [Math.min(m.layer + 1, s.layers) + ' / ' + s.layers, 'TRANSFORMER LAYER']
          );
      }
    } else if (scene === 'vectors') {
      var v = vectorData();
      html =
        stats([v.dot.toFixed(2), 'DOT PRODUCT q · k'], [v.cos.toFixed(2), 'COSINE SIMILARITY']) +
        '<div class="interpretation">' +
        (v.dot > 0
          ? 'The vectors point partly in the same direction.'
          : v.dot < 0
            ? 'The vectors point against each other.'
            : 'The vectors are perpendicular.') +
        ' Changing length scales the dot product; cosine only tracks angle.</div>';
    } else if (scene === 'attention') {
      var row = preview.attention[head][queryIndex];
      html =
        '<div class="live-heading">CHOOSE THE QUERY TOKEN <span>HEAD ' +
        (head + 1) +
        '</span></div><div class="token-list">' +
        preview.tokens
          .map(function (t, i) {
            return (
              '<button class="token-button' +
              (i === queryIndex ? ' active' : '') +
              '" data-query="' +
              i +
              '">' +
              esc(t) +
              '<small>position ' +
              i +
              '</small></button>'
            );
          })
          .join('') +
        '</div>' +
        bars(row, preview.tokens, 5) +
        '<div class="interpretation">Weights for “' +
        esc(preview.tokens[queryIndex]) +
        '” sum to ' +
        row
          .reduce(function (a, b) {
            return a + b;
          }, 0)
          .toFixed(3) +
        '. ' +
        (s.causal
          ? 'Future positions receive zero weight.'
          : 'Mask disabled: future tokens are visible. This leaks answers in next-token training.') +
        '</div>';
    } else if (scene === 'predict') {
      var kept = preview.probabilities.filter(function (v) {
        return v > 0;
      }).length;
      html =
        stats(
          [preview.entropy.toFixed(2) + ' bits', 'DISTRIBUTION ENTROPY'],
          [kept + ' / 48', 'TOKENS IN NUCLEUS']
        ) +
        '<div class="interpretation">' +
        (s.temperature < 0.5
          ? 'Low temperature concentrates probability on the largest logits.'
          : 'More temperature spreads probability across alternatives.') +
        ' ' +
        lab.draws +
        ' draws from this fixed context.</div><p class="small-note">Untrained transformer. Bars are computed predictions, not factual confidence. Changing a slider clears the draw counts.</p>';
    } else if (scene === 'training') {
      var tl = LLM.loss(training, training.train),
        vl = LLM.loss(training, training.test);
      html =
        stats([tl.toFixed(3), 'TRAIN LOSS · NATS'], [vl.toFixed(3), 'HELD-OUT LOSS · NATS']) +
        '<div class="live-heading">AFTER “THE”, THE MODEL PREDICTS</div>' +
        bars(LLM.softmax(training.weights[1]), LLM.vocab, 4) +
        '<div class="interpretation">' +
        training.step +
        ' real gradient updates. Training perplexity: ' +
        Math.exp(tl).toFixed(2) +
        '. The model sees only the previous token.</div><details class="expandable"><summary>Inspect the tiny datasets</summary><p><strong>Training:</strong> ' +
        LLM.trainText +
        '</p><p><strong>Held out:</strong> ' +
        LLM.heldText +
        '</p><p>' +
        training.train.length +
        ' training transitions; ' +
        training.test.length +
        ' held-out transitions. These tiny, overlapping distributions do not establish broad language ability.</p></details>';
    } else if (scene === 'alignment') {
      var p = LLM.preference(lab.chosen, lab.rejected, lab.beta);
      html =
        stats([p.loss.toFixed(3), 'DPO LOSS'], [p.margin.toFixed(2), 'SCALED MARGIN']) +
        '<div class="interpretation">' +
        (p.margin > 0
          ? 'The chosen response gained more relative to the reference.'
          : 'The rejected response gained at least as much relative to the reference.') +
        ' ∂L/∂r⁺ = ' +
        p.gradient.toFixed(3) +
        '.</div>';
    } else if (scene === 'reasoning') {
      var prob = 1 - Math.pow(1 - lab.success, lab.attempts);
      html =
        stats(
          [(prob * 100).toFixed(1) + '%', 'IDEAL: ≥1 SUCCESS'],
          [(lab.success * 100).toFixed(0) + '%', 'PERFECTLY CORRELATED']
        ) +
        '<div class="interpretation">' +
        lab.attempts +
        ' independent attempts at ' +
        Math.round(lab.success * 100) +
        '% each. Perfect checking is assumed. This does not predict an actual model’s accuracy.</div>';
    } else if (scene === 'experts') {
      var r = expertData();
      html =
        stats(
          [lab.experts + ' / 8', 'EXPERTS SELECTED'],
          [((lab.experts / 8) * 100).toFixed(0) + '%', 'EXPERT ACTIVATION']
        ) +
        '<div class="live-heading">NORMALIZED SELECTED GATES</div>' +
        r.selected
          .map(function (o) {
            return (
              '<div class="bar-row"><span class="bar-name">E' +
              (o.id + 1) +
              '</span><span class="bar-track"><i style="width:' +
              o.p * 100 +
              '%"></i></span><span class="bar-value">' +
              (o.p * 100).toFixed(1) +
              '%</span></div>'
            );
          })
          .join('') +
        '<p class="small-note">Untrained router; expert outputs are not simulated. Active-expert fraction is not a whole-model speedup.</p>';
    } else if (scene === 'memory') {
      if (lab.retrieval) {
        var docs = LLM.retrieve(lab.query);
        html =
          '<div class="live-heading">RETRIEVAL SCORES · COSINE</div>' +
          docs
            .map(function (d) {
              return (
                '<div class="glossary-item"><strong>' +
                d.title +
                ' · ' +
                d.score.toFixed(3) +
                '</strong><br>' +
                d.text +
                '</div>'
              );
            })
            .join('') +
          '<p class="small-note">' +
          (docs[0].score === 0
            ? 'No lexical overlap. All scores are zero.'
            : 'Lexical similarity measures overlap, not truth or factual support.') +
          ' No generator is called.</p>' +
          sourceLink('rag');
      } else {
        var mem = LLM.cache(lab.context, 32, lab.kvHeads, 128, 2);
        html =
          stats(
            [(mem / 1073741824).toFixed(2) + ' GiB', 'KV CACHE ONLY'],
            [((lab.context * lab.context) / 1e6).toFixed(1) + 'M', 'DENSE PREFILL PAIRS']
          ) +
          '<div class="interpretation">' +
          lab.context.toLocaleString() +
          ' tokens × 32 layers × ' +
          lab.kvHeads +
          ' KV heads. Doubling context doubles cache memory and quadruples dense attention pairs.</div><p class="small-note">Illustrative FP16 cache, batch 1, head dimension 128. Excludes model weights, other activations, allocator overhead, and cache compression.</p>';
      }
    } else if (scene === 'multimodal') {
      var n = Math.pow(lab.resolution / lab.patch, 2);
      html =
        stats(
          [n.toLocaleString(), 'VISUAL PATCH TOKENS'],
          [lab.patch + ' × ' + lab.patch, 'PIXELS PER PATCH']
        ) +
        '<div class="interpretation">' +
        lab.resolution / lab.patch +
        ' patches across × ' +
        lab.resolution / lab.patch +
        ' down. Extra special tokens, crops, or resampling change production token counts.</div><p class="small-note">An illustrative mosaic. No vision encoder, recognition model, or image generation is running.</p>';
    } else if (scene === 'evaluation') {
      var n = lab.evalN,
        success = Math.round((n * lab.evalRate) / 100),
        ci = LLM.wilson(success, n);
      html =
        stats(
          [(ci.p * 100).toFixed(1) + '%', 'OBSERVED ACCURACY'],
          [(ci.lo * 100).toFixed(1) + '–' + (ci.hi * 100).toFixed(1) + '%', '95% WILSON INTERVAL']
        ) +
        '<div class="interpretation">' +
        success +
        ' correct out of ' +
        n +
        '. ' +
        (n < 100
          ? 'A small sample gives a wide interval.'
          : 'More samples improve precision under the sampling assumptions.') +
        '</div><p class="small-note">Illustrative binary outcomes; not a benchmark result. Contamination, task mismatch, correlated items, and scoring bias are not captured by this interval.</p>';
    }
    $('live-panel').innerHTML = html;
  }
  function paint(force) {
    if (!initialized) return;
    var now = performance.now();
    if (!force && now - lastPaint < 140) return;
    lastPaint = now;
    var s = Sim.state;
    $('play').innerHTML =
      (s.paused ? '▶' : 'Ⅱ') +
      ' <span>' +
      (s.finished
        ? 'Run again'
        : s.paused
          ? s.running
            ? 'Continue journey'
            : 'Start the journey'
          : 'Pause journey') +
      '</span>';
    $('play').setAttribute(
      'aria-label',
      s.finished ? 'Run again' : s.paused ? 'Play guided tour' : 'Pause guided tour'
    );
    $('mode-note').textContent =
      chapters[chapter].scene !== 'town'
        ? 'An experiment you control. Change a value to see what follows.'
        : s.finished
          ? s.output.length + ' tokens later, the same small step has built a sequence.'
          : s.paused
            ? 'Paused. Take your time.'
            : s.reading
              ? 'A reading stop. Space holds it as long as you need.'
              : s.fastForward
                ? 'Another layer or token, along the same road.'
                : 'Following the hidden state to its next operation.';
    $('read-note').textContent =
      chapters[chapter].scene !== 'town'
        ? 'Change the controls to test your intuition.'
        : s.finished
          ? 'The run is complete. Explore a station or try another prompt.'
          : s.paused
            ? 'Paused · Space to continue · S to step'
            : s.reading
              ? Math.ceil(s.dwellLeft / s.speed) + 's to explore this idea · pause any time'
              : 'On the move to the next station…';
    $('read-progress').style.width = s.dwellTotal
      ? Math.max(0, (s.dwellLeft / s.dwellTotal) * 100) + '%'
      : '0%';
    if (force) live();
  }
  function vectorData() {
    var q = [2, 1],
      k = [
        Math.cos((lab.angle * Math.PI) / 180) * lab.length,
        Math.sin((lab.angle * Math.PI) / 180) * lab.length
      ];
    return { q: q, k: k, dot: LLM.dot(q, k), cos: LLM.dot(q, k) / (LLM.norm(q) * LLM.norm(k)) };
  }
  function expertData() {
    return LLM.routeExperts(
      [
        Math.cos((lab.routeAngle * Math.PI) / 180) * 2,
        Math.sin((lab.routeAngle * Math.PI) / 180) * 2
      ],
      lab.experts
    );
  }
  function toast(message) {
    $('toast').textContent = message;
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      $('toast').hidden = true;
    }, 3500);
  }
  function runPrompt() {
    var text = $('prompt').value.trim();
    if (!text) {
      toast('Add a few words to start the journey.');
      $('prompt').focus();
      return;
    }
    Sim.state.prompt = text;
    queryIndex = LLM.tokenize(text).tokens.length - 1;
    var wasLab = chapters[chapter].scene !== 'town';
    if (wasLab) {
      recompute();
      renderControls();
      paint(true);
    } else {
      active = null;
      Sim.run();
      if (global.Camera) global.Camera.follow();
      recompute();
      renderLesson();
      paint(true);
    }
    updatePromptNote();
  }
  function updatePromptNote() {
    var t = LLM.tokenize(Sim.state.prompt),
      unknown = t.ids.filter(function (i) {
        return i === 0;
      }).length;
    $('prompt-note').textContent =
      t.tokens.length +
      ' tokens · 12 dimensions · 2 heads' +
      (t.truncated ? ' · limited to 20' : '');
    if (t.truncated) toast('This miniature uses the first 20 tokens.');
    else if (unknown)
      toast(
        unknown +
          ' unknown piece' +
          (unknown === 1 ? ' maps' : 's map') +
          ' to <unk> in this 48-item vocabulary.'
      );
  }
  function modal(id) {
    Sim.pause();
    $(id).showModal();
    paint(true);
  }
  function init() {
    try {
      var saved = JSON.parse(localStorage.getItem('latent-progress-v1') || '{}');
      visited = saved.visited || {};
      quizAnswers = saved.answers || {};
    } catch (e) {}
    initialized = true;
    $('chapters').addEventListener('click', function (e) {
      var b = e.target.closest('[data-chapter]');
      if (b) select(+b.dataset.chapter);
    });
    $('inspector').addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.expand) {
        var details = $('details-panel').querySelector('[data-detail="' + b.dataset.expand + '"]');
        details.open = true;
        details.scrollIntoView({ block: 'nearest' });
        Sim.pause();
      }
      if (b.id === 'start-tour') {
        active = null;
        Sim.run();
        if (global.Camera) global.Camera.follow();
        renderLesson();
        paint(true);
      }
      if (b.dataset.station) {
        active = b.dataset.station;
        Sim.seek(active);
        renderLesson();
        paint(true);
        if (global.Camera) global.Camera.fit();
      }
      if (b.dataset.query != null) {
        queryIndex = +b.dataset.query;
        live();
      }
      if (b.dataset.answer != null) showAnswer(+b.dataset.answer, b.dataset.key, true);
      if (b.dataset.nav) select(chapter + +b.dataset.nav);
    });
    $('play').addEventListener('click', function () {
      var start = !Sim.state.running || Sim.state.finished;
      if (Sim.state.finished) Sim.run();
      else Sim.toggle();
      if (start && global.Camera) global.Camera.follow();
      paint(true);
    });
    $('step').addEventListener('click', function () {
      Sim.step();
      paint(true);
    });
    $('reset').addEventListener('click', resetAll);
    $('run-prompt').addEventListener('click', runPrompt);
    $('prompt').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') runPrompt();
    });
    $('settings-toggle').addEventListener('click', function () {
      $('settings').hidden = !$('settings').hidden;
      this.setAttribute('aria-expanded', String(!$('settings').hidden));
    });
    [
      ['temperature', 'temperature'],
      ['top-p', 'topP'],
      ['layers', 'layers'],
      ['speed', 'speed']
    ].forEach(function (pair) {
      $(pair[0]).addEventListener('input', function () {
        Sim.state[pair[1]] = +this.value;
        $(pair[0] + '-value').textContent =
          pair[1] === 'speed'
            ? Number(this.value).toFixed(1) + '×'
            : pair[1] === 'layers'
              ? this.value
              : Number(this.value).toFixed(2);
        if (pair[1] === 'layers') {
          var at = active;
          Sim.reset();
          if (at && World.byId[at]) Sim.seek(at);
          toast('Layer count updated. Calculation restarted; reading progress kept.');
        }
        if (pair[1] !== 'speed') {
          recompute();
          var m = Sim.state.model;
          if (m.logits.length) {
            m.temperature = Sim.state.temperature;
            m.topP = Sim.state.topP;
            LLM.resample(m);
          }
          paint(true);
        }
      });
    });
    $('lab-controls').addEventListener('input', function (e) {
      if (e.target.id === 'lab-query') {
        lab.query = e.target.value;
        live();
        return;
      }
      var key = e.target.id.replace('lab-', '');
      if (e.target.type !== 'range') return;
      var val = +e.target.value;
      if (key === 'temperature' || key === 'topP') {
        Sim.state[key] = val;
        recompute();
      } else lab[key] = val;
      $('out-' + key).textContent = val;
      paint(true);
    });
    $('lab-controls').addEventListener('change', function (e) {
      var id = e.target.id;
      if (id === 'lab-head') head = +e.target.value;
      else if (id === 'lab-causal') {
        Sim.state.causal = e.target.checked;
        recompute();
      } else if (['lab-kvHeads', 'lab-patch', 'lab-resolution'].indexOf(id) >= 0)
        lab[id.replace('lab-', '')] = +e.target.value;
      paint(true);
    });
    $('lab-controls').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.id === 'lab-prompt') applyLabPrompt();
    });
    $('lab-controls').addEventListener('click', function (e) {
      var b = e.target.closest('[data-action]');
      if (!b) return;
      var action = b.dataset.action;
      if (action === 'train') LLM.train(training, lab.rate, 20);
      if (action === 'reset-training') {
        training = LLM.newTraining();
        training.history.push({
          step: 0,
          train: LLM.loss(training, training.train),
          test: LLM.loss(training, training.test)
        });
      }
      if (action === 'memory-mode') {
        lab.retrieval = !lab.retrieval;
        renderControls();
      }
      if (action === 'draw-one' || action === 'draw-twenty') {
        for (var n = 0; n < (action === 'draw-one' ? 1 : 20); n++) {
          var token = LLM.sample(preview, random());
          lab.sampleCounts[token.id]++;
          lab.draws++;
        }
        toast(
          'Sampled “' + token.token + '” · ' + lab.draws + ' total draws from the same context.'
        );
      }
      if (action === 'apply-prompt') applyLabPrompt();
      paint(true);
    });
    function applyLabPrompt() {
      var value = $('lab-prompt').value.trim();
      if (!value) {
        toast('Add a prompt to compute attention.');
        return;
      }
      Sim.state.prompt = value;
      $('prompt').value = value;
      queryIndex = LLM.tokenize(value).tokens.length - 1;
      recompute();
      updatePromptNote();
      paint(true);
    }
    $('sheet-toggle').addEventListener('click', function () {
      var collapsed = $('inspector').classList.toggle('sheet-collapsed');
      this.setAttribute('aria-expanded', String(!collapsed));
      $('sheet-chevron').textContent = collapsed ? '⌃' : '⌄';
      if (!collapsed) Sim.pause();
      if (global.Camera) global.Camera.fit();
      paint(true);
    });
    $('menu-toggle').addEventListener('click', function () {
      $('sidebar').classList.toggle('open');
      this.setAttribute('aria-expanded', String($('sidebar').classList.contains('open')));
    });
    $('about-open').addEventListener('click', function () {
      modal('about');
    });
    ['sources-open', 'notes-link'].forEach(function (id) {
      $(id).addEventListener('click', function () {
        modal('sources');
      });
    });
    $('explore-link').addEventListener('click', function () {
      select(0);
    });
    $('search-open').addEventListener('click', openSearch);
    $('search-input').addEventListener('input', search);
    $('search-results').addEventListener('click', function (e) {
      var b = e.target.closest('[data-result]');
      if (b) {
        $('search').close();
        select(+b.dataset.result);
      }
    });
    document.querySelectorAll('dialog').forEach(function (d) {
      d.querySelector('.modal-close').addEventListener('click', function () {
        d.close();
      });
      d.addEventListener('click', function (e) {
        if (e.target === d) {
          var r = d.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            d.close();
        }
      });
    });
    document.addEventListener('keydown', function (e) {
      if (
        /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) ||
        document.querySelector('dialog[open]')
      )
        return;
      if (e.key === '/') {
        e.preventDefault();
        openSearch();
      }
    });
    global.addEventListener('hashchange', function () {
      var target = chapters.findIndex(function (c) {
        return '#' + c.id === location.hash;
      });
      if (target >= 0 && target !== chapter) select(target);
    });
    $('sources-content').innerHTML =
      sources
        .map(function (s) {
          return (
            '<article class="source-card"><div class="source-meta">' +
            s.year +
            '</div><h3>' +
            s.title +
            '</h3><p>' +
            s.text +
            '</p><a href="' +
            s.url +
            '" target="_blank" rel="noopener noreferrer">Open primary source ↗</a></article>'
          );
        })
        .join('') +
      '<h3>A pocket glossary</h3>' +
      glossary
        .map(function (g) {
          return '<div class="glossary-item"><strong>' + g[0] + '.</strong> ' + g[1] + '</div>';
        })
        .join('');
    Sim.on(function (name, id) {
      if (name === 'station' && chapters[chapter].scene === 'town') {
        if (id === 'done') {
          active = 'sample';
          renderLesson();
          $('lesson-content').innerHTML =
            '<div class="lesson-icon">✓</div><h2>One prediction.<br>Then another.</h2><p class="lede">You have followed ' +
            Sim.state.output.length +
            ' generated tokens through the same mechanism.</p><p class="body-copy">Each step rebuilt the context, passed through ' +
            Sim.state.layers +
            ' distinct transformer layers, and sampled a continuation. The weights stayed fixed. Inference changed the activations and context.</p><div class="interpretation">' +
            esc(Sim.state.prompt) +
            ' <strong>' +
            esc(Sim.state.output.join(' ')) +
            '</strong></div><p class="small-note">Untrained output. Next, visit the training lab to see what learning changes.</p><button class="primary-button" data-nav="5">Explore how learning works <span>→</span></button>';
        } else {
          active = id;
          renderLesson();
        }
        paint(true);
      }
      if (name === 'reset' && chapters[chapter].scene === 'town') {
        active = null;
        renderLesson();
        paint(true);
      }
    });
    var index = chapters.findIndex(function (c) {
      return '#' + c.id === location.hash;
    });
    select(index >= 0 ? index : 0);
  }
  function search() {
    var q = $('search-input').value.toLowerCase().trim();
    var found = chapters
      .map(function (c, i) {
        return { c: c, i: i, d: World.byId[c.station] || lessons[c.id] };
      })
      .filter(function (o) {
        return (
          !q ||
          (o.c.name + ' ' + o.c.title + ' ' + o.d.body + ' ' + o.d.math).toLowerCase().indexOf(q) >=
            0
        );
      });
    var html = found
      .map(function (o) {
        return (
          '<button class="search-result" data-result="' +
          o.i +
          '">' +
          num(o.i + 1) +
          ' · ' +
          o.c.name +
          '<small>' +
          o.c.group +
          '</small></button>'
        );
      })
      .join('');
    var defs = q
      ? glossary.filter(function (g) {
          return (g[0] + ' ' + g[1]).toLowerCase().indexOf(q) >= 0;
        })
      : [];
    html += defs
      .map(function (g) {
        return '<div class="glossary-item"><strong>' + g[0] + '.</strong> ' + g[1] + '</div>';
      })
      .join('');
    $('search-results').innerHTML =
      html || '<p>No match yet. Try a broader term, such as “gradient” or “memory”.</p>';
  }
  function openSearch() {
    modal('search');
    $('search-input').value = '';
    search();
    $('search-input').focus();
  }
  function resetAll() {
    Sim.replayTour();
    active = null;
    Sim.reset();
    if (chapters[chapter].scene !== 'town') select(0);
    renderLesson();
    paint(true);
    toast('Slow tour reset. Your chapter notes are kept.');
  }
  global.UI = {
    init: init,
    paint: paint,
    run: function () {
      /* Start deliberately paused so the opening is readable. */
    },
    resetAll: resetAll,
    scene: function () {
      return chapters[chapter].scene;
    },
    activeDistrict: function () {
      return active;
    },
    showDistrict: function (d) {
      if (chapters[chapter].scene !== 'town') return;
      active = d.id;
      Sim.seek(d.id);
      renderLesson();
      paint(true);
    },
    unpin: function () {},
    takeFlyTo: function () {
      var p = flyTo;
      flyTo = null;
      return p;
    },
    select: select,
    lab: lab,
    preview: function () {
      return preview;
    },
    training: function () {
      return training;
    },
    query: function () {
      return queryIndex;
    },
    head: function () {
      return head;
    },
    vectorData: vectorData,
    expertData: expertData,
    pickQuery: function (i) {
      queryIndex = i;
      live();
    },
    chapters: chapters
  };
})(window);
