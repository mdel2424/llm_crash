/* The mechanism, independent of the DOM. All weights are deterministic and
 * UNTRAINED, except the explicitly separate bigram training experiment.
 * Scaled down: d_model=12, 2 attention heads, d_ff=24, at most 20 tokens.
 * Simplified: word/punctuation tokenizer, sinusoidal positions, pre-LayerNorm,
 * dense GELU MLP. Full prefix is recomputed; this is NOT a KV-cache engine.
 * No language prior is blended into the logits. Outputs may be nonsense.
 */
(function (global) {
  'use strict';
  var D = 12,
    HEADS = 2,
    FF = 24,
    LIMIT = 20;
  var vocab = [
    '<unk>',
    'the',
    'cat',
    'dog',
    'sat',
    'on',
    'a',
    'mat',
    'rug',
    '.',
    'is',
    'in',
    'and',
    'learns',
    'from',
    'data',
    'model',
    'language',
    'we',
    'can',
    'predict',
    'next',
    'token',
    'attention',
    'looks',
    'at',
    'context',
    'numbers',
    'words',
    'meaning',
    'small',
    'large',
    'this',
    'that',
    'it',
    'has',
    'two',
    'blue',
    'red',
    'bird',
    'flies',
    'over',
    'river',
    'bank',
    'money',
    'water',
    'of',
    'to'
  ];
  var ids = Object.create(null);
  vocab.forEach(function (word, i) {
    ids[word] = i;
  });
  function zeros(n) {
    var a = [];
    for (var i = 0; i < n; i++) a.push(0);
    return a;
  }
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function matrix(rows, cols, seed, scale) {
    var r = rng(seed),
      a = [];
    for (var i = 0; i < rows; i++) {
      var row = [];
      for (var j = 0; j < cols; j++) row.push((r() * 2 - 1) * scale);
      a.push(row);
    }
    return a;
  }
  var E = matrix(vocab.length, D, 83, 0.7),
    OUT = matrix(D, vocab.length, 311, 0.55);
  function dot(a, b) {
    var n = 0;
    for (var i = 0; i < a.length; i++) n += a[i] * b[i];
    return n;
  }
  function norm(a) {
    return Math.sqrt(dot(a, a));
  }
  function add(a, b) {
    return a.map(function (v, i) {
      return v + b[i];
    });
  }
  function project(v, m) {
    var r = zeros(m[0].length);
    for (var i = 0; i < v.length; i++) for (var j = 0; j < r.length; j++) r[j] += v[i] * m[i][j];
    return r;
  }
  function softmax(logits, temperature) {
    var t = Math.max(0.01, temperature == null ? 1 : temperature),
      max = Math.max.apply(null, logits),
      total = 0;
    var p = logits.map(function (v) {
      var e = isFinite(v) ? Math.exp((v - max) / t) : 0;
      total += e;
      return e;
    });
    return p.map(function (v) {
      return total ? v / total : 0;
    });
  }
  function entropy(p) {
    return -p.reduce(function (s, v) {
      return s + (v > 0 ? (v * Math.log(v)) / Math.LN2 : 0);
    }, 0);
  }
  function layerNorm(v) {
    var mean =
      v.reduce(function (a, b) {
        return a + b;
      }, 0) / v.length;
    var variance =
      v.reduce(function (s, x) {
        return s + (x - mean) * (x - mean);
      }, 0) / v.length;
    return v.map(function (x) {
      return (x - mean) / Math.sqrt(variance + 1e-5);
    });
  }
  function gelu(x) {
    var a = Math.sqrt(2 / Math.PI) * (x + 0.044715 * x * x * x);
    var t = 2 / (1 + Math.exp(-2 * a)) - 1;
    return 0.5 * x * (1 + t);
  }
  function tokenize(text) {
    var parts =
      String(text)
        .toLowerCase()
        .match(/<unk>|[a-z]+|[0-9]+|[^\s]/gu) || [];
    return {
      tokens: parts.slice(0, LIMIT),
      ids: parts.slice(0, LIMIT).map(function (w) {
        return ids[w] == null ? 0 : ids[w];
      }),
      truncated: parts.length > LIMIT
    };
  }
  function create(text, options) {
    var t = tokenize(text),
      o = options || {};
    if (!t.tokens.length) t = tokenize('the cat sat on the');
    return {
      tokens: t.tokens,
      ids: t.ids,
      truncated: t.truncated,
      hidden: [],
      layer: 0,
      attention: [],
      q: [],
      k: [],
      v: [],
      mixed: [],
      logits: [],
      probabilities: [],
      causal: o.causal !== false,
      layers: o.layers || 2,
      temperature: o.temperature || 0.8,
      topP: o.topP || 0.95
    };
  }
  function embed(m) {
    m.hidden = m.ids.map(function (id) {
      return E[id].slice();
    });
    return m;
  }
  function position(m) {
    m.hidden = m.hidden.map(function (v, p) {
      return v.map(function (x, i) {
        var a = p / Math.pow(10000, (2 * Math.floor(i / 2)) / D);
        return x + (i % 2 ? Math.cos(a) : Math.sin(a));
      });
    });
    return m;
  }
  function normalize(m) {
    m.normalized = m.hidden.map(layerNorm);
    return m;
  }
  function attention(m) {
    var seed = 701 + m.layer * 47,
      x = m.normalized,
      q = x.map(function (v) {
        return project(v, matrix(D, D, seed, 0.42));
      }),
      k = x.map(function (v) {
        return project(v, matrix(D, D, seed + 1, 0.42));
      }),
      v = x.map(function (a) {
        return project(a, matrix(D, D, seed + 2, 0.42));
      });
    var dh = D / HEADS,
      all = [],
      mixed = x.map(function () {
        return zeros(D);
      });
    for (var h = 0; h < HEADS; h++) {
      var weights = [];
      for (var i = 0; i < x.length; i++) {
        var scores = [];
        for (var j = 0; j < x.length; j++)
          scores.push(
            m.causal && j > i
              ? -Infinity
              : dot(q[i].slice(h * dh, (h + 1) * dh), k[j].slice(h * dh, (h + 1) * dh)) /
                  Math.sqrt(dh)
          );
        var p = softmax(scores);
        weights.push(p);
        for (var n = 0; n < dh; n++)
          for (var t = 0; t < x.length; t++) mixed[i][h * dh + n] += p[t] * v[t][h * dh + n];
      }
      all.push(weights);
    }
    var wo = matrix(D, D, seed + 3, 0.25);
    m.q = q;
    m.k = k;
    m.v = v;
    m.attention = all;
    m.mixed = mixed.map(function (a) {
      return project(a, wo);
    });
    return m;
  }
  function residual(m) {
    m.hidden = m.hidden.map(function (v, i) {
      return add(v, m.mixed[i]);
    });
    return m;
  }
  function feedforward(m) {
    var w1 = matrix(D, FF, 991 + m.layer * 13, 0.3),
      w2 = matrix(FF, D, 992 + m.layer * 13, 0.22);
    m.expanded = [];
    m.hidden = m.hidden.map(function (v) {
      var up = project(layerNorm(v), w1).map(gelu);
      m.expanded.push(up);
      return add(v, project(up, w2));
    });
    m.layer++;
    return m;
  }
  function nucleus(p, cutoff) {
    var order = p
        .map(function (v, i) {
          return { id: i, p: v };
        })
        .sort(function (a, b) {
          return b.p - a.p;
        }),
      sum = 0,
      keep = [];
    for (var i = 0; i < order.length; i++) {
      keep.push(order[i]);
      sum += order[i].p;
      if (sum >= cutoff) break;
    }
    var out = zeros(p.length);
    keep.forEach(function (o) {
      out[o.id] = o.p / sum;
    });
    return out;
  }
  function output(m) {
    m.logits = project(layerNorm(m.hidden[m.hidden.length - 1]), OUT);
    return resample(m);
  }
  function resample(m) {
    m.rawProbabilities = softmax(m.logits, m.temperature);
    m.probabilities = nucleus(m.rawProbabilities, m.topP);
    m.entropy = entropy(m.probabilities);
    return m;
  }
  function sample(m, u) {
    var p = m.probabilities,
      sum = 0;
    for (var i = 0; i < p.length; i++) {
      sum += p[i];
      if (u < sum) return { id: i, token: vocab[i] };
    }
    return { id: p.length - 1, token: vocab[p.length - 1] };
  }
  function forward(text, options) {
    var m = create(text, options);
    embed(m);
    position(m);
    for (var i = 0; i < m.layers; i++) {
      normalize(m);
      attention(m);
      residual(m);
      feedforward(m);
    }
    output(m);
    return m;
  }

  // Separate, actually trained bigram model. A row of logits for each previous
  // word; full-batch SGD on token-average cross entropy, no hidden transformer.
  var trainText =
    'the cat sat on the mat . the dog sat on the rug . the cat sat on a rug . a dog sat on the mat . the bird flies over the river . the cat is on the mat . the dog is on the rug .';
  var heldText = 'the bird sat on the rug . a cat is on the mat .';
  function pairs(text) {
    var a = String(text).match(/[a-z]+|\./g) || [],
      r = [];
    for (var i = 0; i < a.length - 1; i++) r.push([ids[a[i]], ids[a[i + 1]]]);
    return r;
  }
  function newTraining() {
    return {
      weights: matrix(vocab.length, vocab.length, 410, 0.03),
      step: 0,
      history: [],
      train: pairs(trainText),
      test: pairs(heldText)
    };
  }
  function loss(t, dataset) {
    return (
      dataset.reduce(function (s, p) {
        return s - Math.log(Math.max(1e-15, softmax(t.weights[p[0]])[p[1]]));
      }, 0) / dataset.length
    );
  }
  function train(t, rate, steps) {
    for (var k = 0; k < steps; k++) {
      var grad = t.weights.map(function () {
        return zeros(vocab.length);
      });
      t.train.forEach(function (pair) {
        var p = softmax(t.weights[pair[0]]);
        p.forEach(function (v, j) {
          grad[pair[0]][j] += (v - (j === pair[1] ? 1 : 0)) / t.train.length;
        });
      });
      for (var i = 0; i < vocab.length; i++)
        for (var j = 0; j < vocab.length; j++) t.weights[i][j] -= rate * grad[i][j];
      t.step++;
      t.history.push({ step: t.step, train: loss(t, t.train), test: loss(t, t.test) });
    }
    return t;
  }
  function preference(chosen, rejected, beta) {
    var margin = beta * (chosen - rejected);
    return {
      margin: margin,
      loss: Math.max(0, -margin) + Math.log(1 + Math.exp(-Math.abs(margin))),
      gradient: -beta / (1 + Math.exp(margin))
    };
  }
  function routeExperts(vector, k) {
    var logits = project(vector, matrix(vector.length, 8, 181, 0.55)),
      p = softmax(logits),
      chosen = p
        .map(function (v, i) {
          return { id: i, p: v };
        })
        .sort(function (a, b) {
          return b.p - a.p;
        })
        .slice(0, k);
    var sum = chosen.reduce(function (s, x) {
      return s + x.p;
    }, 0);
    return {
      p: p,
      selected: chosen.map(function (x) {
        return { id: x.id, p: x.p / sum };
      })
    };
  }
  function cache(tokens, layers, kvHeads, headDim, bytes) {
    return 2 * tokens * layers * kvHeads * headDim * bytes;
  }
  var documents = [
    { title: 'Attention notes', text: 'attention query key value softmax context token model' },
    { title: 'Memory notes', text: 'cache memory context token key value inference' },
    { title: 'Training notes', text: 'training loss gradient data learns model language' },
    { title: 'River field guide', text: 'river bank water bird flies over' }
  ];
  function retrieve(query) {
    var terms = query.toLowerCase().match(/[a-z]+/g) || [];
    var dictionary = [];
    documents.forEach(function (d) {
      d.text.split(' ').forEach(function (w) {
        if (dictionary.indexOf(w) < 0) dictionary.push(w);
      });
    });
    terms.forEach(function (w) {
      if (dictionary.indexOf(w) < 0) dictionary.push(w);
    });
    function vec(words) {
      return dictionary.map(function (term) {
        var df = documents.filter(function (d) {
          return d.text.split(' ').indexOf(term) >= 0;
        }).length;
        return (
          words.filter(function (w) {
            return w === term;
          }).length *
          (Math.log((1 + documents.length) / (1 + df)) + 1)
        );
      });
    }
    var q = vec(terms);
    return documents
      .map(function (d) {
        var v = vec(d.text.split(' '));
        return { title: d.title, text: d.text, score: dot(q, v) / (norm(q) * norm(v) || 1) };
      })
      .sort(function (a, b) {
        return b.score - a.score;
      });
  }
  function wilson(success, n) {
    var z = 1.96,
      p = success / n,
      d = 1 + (z * z) / n,
      c = (p + (z * z) / (2 * n)) / d,
      r = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
    return { p: p, lo: c - r, hi: c + r };
  }
  global.LLM = {
    D: D,
    HEADS: HEADS,
    FF: FF,
    LIMIT: LIMIT,
    vocab: vocab,
    embeddings: E,
    rng: rng,
    dot: dot,
    norm: norm,
    softmax: softmax,
    entropy: entropy,
    layerNorm: layerNorm,
    gelu: gelu,
    tokenize: tokenize,
    create: create,
    embed: embed,
    position: position,
    normalize: normalize,
    attention: attention,
    residual: residual,
    feedforward: feedforward,
    output: output,
    resample: resample,
    sample: sample,
    forward: forward,
    nucleus: nucleus,
    newTraining: newTraining,
    train: train,
    loss: loss,
    trainText: trainText,
    heldText: heldText,
    preference: preference,
    routeExperts: routeExperts,
    cache: cache,
    retrieve: retrieve,
    wilson: wilson
  };
})(typeof window !== 'undefined' ? window : globalThis);
