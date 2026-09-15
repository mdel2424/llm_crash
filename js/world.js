(function (global) {
  'use strict';
  var Iso = global.Iso;
  var C = {
    teal: '#83b5a3',
    blue: '#9bbbd2',
    purple: '#b2a4d1',
    gold: '#e2bb72',
    rose: '#dba990',
    ink: '#293f3a'
  };
  var routes = {
    inlet: Iso.makeRoute([
      [2, 20],
      [4, 20],
      [8, 20],
      [12, 20],
      [15, 20]
    ]),
    block: Iso.makeRoute([
      [15, 20],
      [19, 20],
      [23, 16],
      [19, 12],
      [15, 14],
      [15, 20]
    ]),
    outlet: Iso.makeRoute([
      [15, 20],
      [16, 23],
      [23, 23],
      [27, 21],
      [29, 17],
      [29, 15]
    ]),
    again: Iso.makeRoute([
      [29, 15],
      [29, 8],
      [2, 8],
      [2, 20]
    ])
  };
  function station(route, i, id) {
    return { id: id, dist: routes[route].cum[i], dwell: 1.1 };
  }
  var stations = {
    inlet: [
      station('inlet', 1, 'tokenize'),
      station('inlet', 2, 'embed'),
      station('inlet', 3, 'position')
    ],
    block: [
      station('block', 1, 'norm'),
      station('block', 2, 'attention'),
      station('block', 3, 'residual'),
      station('block', 4, 'ffn')
    ],
    outlet: [station('outlet', 3, 'logits'), station('outlet', 4, 'sample')],
    again: []
  };
  var districts = [
    {
      id: 'tokenize',
      name: 'Tokenizer Docks',
      tag: 'Text → token IDs',
      x: 3.6,
      y: 22.8,
      r: 2.4,
      color: C.teal,
      short: 'A language model sees a sequence of token IDs, rather than a sentence.',
      body: 'The little tiles at the docks are the pieces of your prompt. This teaching tokenizer splits words and punctuation, then looks up each piece in a vocabulary of 48 items. Production tokenizers usually split text into learned subword pieces or bytes, so one word can become several tokens. Unknown pieces here share the ID 0. Try changing the prompt: the number of tiles changes, and so does the amount of work in the attention square. A token ID is an address, not a measure of meaning.',
      simple:
        'Think of a dictionary with numbered entries. Tokenization turns text into those entry numbers. A longer word does not necessarily have a larger ID.',
      math: 'Text → [t₁, …, tₙ], with tᵢ ∈ {0, …, V − 1}. Here V = 48. Real subword tokenizers learn reusable pieces from data; this deliberately simple tokenizer does not.',
      quiz: [
        'If a word gets a larger token ID, does it have more meaning?',
        ['Yes, the ID measures meaning', 'No, the ID is just an index'],
        1,
        'IDs are arbitrary labels. Learned embedding vectors provide the numerical representation.'
      ]
    },
    {
      id: 'embed',
      name: 'Embedding Library',
      tag: 'An ID → 12 numbers',
      x: 7.6,
      y: 23.8,
      r: 2.3,
      color: C.blue,
      short: 'An embedding gives each token a starting point in a space of features.',
      body: 'The library retrieves one row of its embedding table for each token. That row has 12 coordinates here; practical models use much wider representations. Look at the bars on the carrier: these are the actual coordinates of the last token. Blue means negative and amber means positive. A coordinate is not normally a neatly named property like friendliness. Training can distribute a feature across many coordinates, and many features can share them. Our table is untrained, so its distances have no learned semantic meaning yet.',
      simple:
        'A token ID is a page number. The embedding is the list of numbers written on that page. Training edits the list so that useful relationships become easier to compute.',
      math: 'E ∈ ℝ^(V×d). For one-hot token eᵢ, xᵢ = eᵢᵀE ∈ ℝᵈ. This is a row lookup, not a multiplication you need to materialize. Dot products measure alignment; cosine divides by both vector lengths.',
      quiz: [
        'Can a single embedding coordinate always be named “happiness”?',
        ['Yes, every coordinate has a fixed meaning', 'No, features can be distributed'],
        1,
        'The model can represent features in directions involving many coordinates. Axes alone need not be interpretable.'
      ]
    },
    {
      id: 'position',
      name: 'Position Garden',
      tag: 'Add a sense of order',
      x: 11.6,
      y: 23.8,
      r: 2.2,
      color: C.teal,
      short: 'Position signals make the same token look different in different places.',
      body: 'The words “dog bites man” and “man bites dog” use the same vocabulary. Attention needs information about where tokens sit to distinguish arrangements. The wave garden adds a fixed sine or cosine to each of the 12 coordinates. The pattern changes with the token index. Modern rotary position embeddings instead rotate query and key pairs, making their dot products sensitive to relative positions. Our sinusoidal addition is an older, transparent design. Position encodings and causal masks play different roles: one signals order; the other blocks access to future tokens.',
      simple:
        'Two identical train tickets still need seat numbers. Position adds a seat number to each token representation, without replacing what the token is.',
      math: 'PE(p, 2i) = sin(p / 10000^(2i/d)); PE(p, 2i+1) = cos(p / 10000^(2i/d)). xₚ ← E[tₚ] + PE(p). RoPE instead rotates paired Q/K coordinates by a position-dependent angle.',
      quiz: [
        'What is the job of a causal mask?',
        ['Add a position vector', 'Prevent reading future tokens'],
        1,
        'Position encodings tell the model where tokens are. The mask decides which positions it may read.'
      ]
    },
    {
      id: 'norm',
      name: 'Balance House',
      tag: 'Stabilize the scale',
      x: 20,
      y: 23,
      r: 2.2,
      color: C.blue,
      short: 'Normalization keeps the size of the representation manageable as depth grows.',
      body: 'Before the carrier enters attention, each token vector is centered and rescaled. This LayerNorm uses its own 12 coordinates, not the other tokens or the batch. Residual connections preserve an unnormalized path around the operation. That helps updates travel through a deep stack without having to rebuild the whole representation at every layer. Many current models use RMSNorm, which rescales without subtracting the mean. We use LayerNorm with unit gain and zero bias so the arithmetic is easy to inspect. Normalization does not add knowledge.',
      simple:
        'If one signal becomes enormous, it can drown out the others. Normalization adjusts the scale so the next calculation starts in a more controlled range.',
      math: 'μ = mean(x); σ² = mean((x − μ)²); LN(x) = (x − μ)/√(σ² + ε). Here ε = 10⁻⁵, γ = 1, β = 0. Modern RMSNorm: x/√mean(x² + ε), with a learned gain.',
      quiz: [
        'LayerNorm averages over which values here?',
        ['The 12 features of one token', 'All sentences in the batch'],
        0,
        'Each token is normalized independently across its feature dimension. This differs from BatchNorm.'
      ]
    },
    {
      id: 'attention',
      name: 'Attention Square',
      tag: 'Tokens exchange context',
      x: 24.6,
      y: 12.7,
      r: 3,
      color: C.purple,
      short: 'Attention lets each token ask which earlier tokens are useful right now.',
      body: 'Each token makes a query, a key, and a value using learned projections. Compare a query with earlier keys, scale the scores, then apply softmax: the resulting weights sum to 1. They mix value vectors into a contextual update. The beams at the square show the last token’s actual weights. Choose a different head or query token in the inspector to see another view. Our two heads use different projections. Their weights are untrained: a bright connection demonstrates the calculation, but does not establish a linguistic explanation.',
      simple:
        'A query asks a question; keys describe what each token can offer; values carry the information you mix together. Softmax turns the match scores into a sharing budget.',
      math: 'Q = XWQ, K = XWK, V = XWV. A = softmax(QKᵀ/√dₖ + M). head = AV. Here X is n×12; each head has dₖ = 6; A is n×n. Mᵢⱼ = −∞ when j > i. Concatenate 2 heads, then project back to 12 features.',
      quiz: [
        'Why is the upper triangle of the matrix empty?',
        ['Those tokens have no meaning', 'A token cannot read future positions'],
        1,
        'The causal mask sets future scores to −∞ before softmax, so their weights are zero.'
      ]
    },
    {
      id: 'residual',
      name: 'Residual Bridge',
      tag: 'Keep, then update',
      x: 18.4,
      y: 9.2,
      r: 2.4,
      color: C.teal,
      short: 'The residual stream keeps the current representation and adds an update.',
      body: 'Attention computed a new message; the bridge adds it to what was already on the carrier. It does not replace the representation. The 12 bars can now contain information copied from earlier tokens as well as the token’s own features. This additive path helps gradients travel through many layers during training. It also gives later layers access to information accumulated earlier. The bridge on this map marks a vector addition, not a physical memory transfer. Compare the carrier before and after this stop: the coordinates are real sums.',
      simple:
        'Keep your original notes, then write an amendment in the margin. Later steps receive both. A residual connection does this with vector addition.',
      math: 'H′ = H + MultiHeadAttention(LN(H)). Both operands have shape n×12. During backpropagation, the derivative includes an identity path: ∂H′/∂H = I + ∂f/∂H.',
      quiz: [
        'What does a residual connection do?',
        ['Replace the old vector', 'Add an update to the old vector'],
        1,
        'Addition preserves a direct path for the representation and its gradients.'
      ]
    },
    {
      id: 'ffn',
      name: 'Feature Workshop',
      tag: '12 → 24 → 12',
      x: 11.6,
      y: 11.7,
      r: 2.6,
      color: C.gold,
      short: 'The feed-forward network transforms each token’s features independently.',
      body: 'The workshop expands 12 coordinates to 24, applies a nonlinear GELU function, then projects back to 12. A second residual addition keeps the input and the update together. Attention mixes information across positions; this network acts on each position separately with shared weights. Now the carrier takes the ring road again. Each lap stands for a distinct transformer layer with different weights, not the same layer trained repeatedly. Increase the layer setting to see more laps. Contemporary models often use gated activations such as SwiGLU, or route tokens through selected experts.',
      simple:
        'Attention shares notes between tokens. The workshop works privately on each token’s notes, turning combinations of features into new ones.',
      math: 'Hnext = H′ + GELU(LN(H′)W₁)W₂. W₁: 12×24, W₂: 24×12. Nonlinearity matters: without GELU, two linear maps could collapse into one. Each transformer layer has its own parameter matrices.',
      quiz: [
        'Does the dense feed-forward network directly mix different tokens?',
        ['Yes, it averages nearby tokens', 'No, it transforms each token separately'],
        1,
        'Cross-token mixing happens in attention. The same feed-forward weights are applied independently at each position.'
      ]
    },
    {
      id: 'logits',
      name: 'Prediction Observatory',
      tag: 'Features → scores',
      x: 26.5,
      y: 24.5,
      r: 2.5,
      color: C.rose,
      short: 'The last token’s representation becomes a score for every possible next token.',
      body: 'The observatory projects the final 12-number representation into 48 vocabulary scores, called logits. These are unconstrained real numbers, not probabilities. Softmax will make them positive and normalize their sum. During pretraining, the model compares predictions with the actual next token throughout a sequence. During generation, we use the final position to choose one continuation. Our output matrix is untrained and has no added language prior. Its suggestions can be nonsense. Trust the changing numbers as a demonstration of the mechanism; use the training lab to see how learning changes predictions.',
      simple:
        'Imagine a scoreboard with one score for every vocabulary entry. A higher score favors that token, but the scores still need to be converted to probabilities.',
      math: 'z = LN(hlast)Wout ∈ ℝ⁴⁸; Wout ∈ ℝ^(12×48). pᵢ = exp(zᵢ/T) / Σⱼ exp(zⱼ/T). Subtracting max(z) before exponentiating preserves p and prevents overflow.',
      quiz: [
        'Are logits probabilities?',
        ['Yes, they already sum to one', 'No, they are unrestricted scores'],
        1,
        'Softmax converts the scores into a probability distribution. Logits may be negative or greater than one.'
      ]
    },
    {
      id: 'sample',
      name: 'Sampling Station',
      tag: 'Choose, append, repeat',
      x: 31.2,
      y: 17.4,
      r: 2.4,
      color: C.gold,
      short: 'One sampled token joins the context, then the model predicts again.',
      body: 'Temperature changes how sharply softmax favors the largest scores. Top-p keeps the smallest leading set that reaches a chosen probability mass, then renormalizes it. Drag temperature toward 0.1 and watch the distribution concentrate. Raising it introduces more variety, without improving the model’s knowledge. The chosen token becomes part of the next input: this is autoregressive generation. Our return road recomputes the whole growing prefix for clarity. Real inference normally reuses cached keys and values. After three generated tokens, the tour stops so you can inspect its result.',
      simple:
        'Roll a weighted die, append the result, then build a new weighted die using the longer sentence. Sampling is random; it is not a search for the single correct answer.',
      math: 'At temperature T > 0, p = softmax(z/T). Sort by p, keep the shortest prefix with cumulative mass ≥ top-p, then renormalize and sample. Sequence probability factorizes as P(t₁…tₙ) = ∏ᵢ P(tᵢ | t<ᵢ).',
      quiz: [
        'Does a higher temperature make a model more knowledgeable?',
        ['Yes, it reasons harder', 'No, it changes sampling variability'],
        1,
        'Temperature changes how a fixed set of scores becomes a distribution. It does not change learned weights or supply evidence.'
      ]
    }
  ];
  var byId = {};
  districts.forEach(function (d) {
    byId[d.id] = d;
  });
  function readSeconds(id) {
    var d = byId[id];
    return d
      ? Math.min(26, Math.max(9, (d.short + ' ' + d.body).split(/\s+/).length / 3.8 + 3.5))
      : 9;
  }
  global.World = {
    GW: 34,
    GH: 28,
    C: C,
    routes: routes,
    stations: stations,
    districts: districts,
    byId: byId,
    stationToDistrict: {},
    readSeconds: readSeconds,
    build: function () {}
  };
})(window);
