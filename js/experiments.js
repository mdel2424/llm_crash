/* Pure experiment calculations. No DOM, timers, or renderer state. */
(function (global) {
  "use strict";
  const M = global.LLM;
  const copy = (x) => JSON.parse(JSON.stringify(x));
  function geometry(k) {
    const q = [2, 1],
      dot = M.dot(q, k),
      length = M.norm(k);
    return {
      q,
      k: k.slice(),
      dot,
      length,
      cosine: length ? dot / (M.norm(q) * length) : null,
      projection: q.map((x) => (x * dot) / M.dot(q, q)),
    };
  }
  function attention(query, causal, futureValue = 12) {
    const keys = [
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      values = [2, 8, futureValue];
    const scores = keys.map((k, i) =>
      causal && i === 2 ? -Infinity : M.dot(query, k) / Math.sqrt(2),
    );
    const weights = M.softmax(scores);
    return {
      keys,
      query: query.slice(),
      values,
      scores,
      weights,
      contributions: weights.map((p, i) => p * values[i]),
      result: M.dot(weights, values),
    };
  }
  function trace(text, layers = 1, zeroAttention = false) {
    const m = M.create(text, { layers, temperature: 1, topP: 1 });
    const states = [];
    function save(name, note, vector) {
      states.push({
        name,
        note,
        vector: (vector || m.hidden.at(-1) || []).slice(),
        hidden: copy(m.hidden),
        layer: m.layer,
      });
    }
    M.embed(m);
    save("Embedding", "Look up a 12-number row for each token.");
    M.position(m);
    save(
      "Position",
      "Add a position signal. The same token can now differ by location.",
    );
    for (let i = 0; i < layers; i++) {
      M.normalize(m);
      save(
        `Layer ${i + 1} · normalize`,
        "Center and rescale each token independently; keep the residual stream.",
        m.normalized.at(-1),
      );
      M.attention(m);
      if (zeroAttention) m.mixed = m.mixed.map((v) => v.map(() => 0));
      save(
        `Layer ${i + 1} · attention update`,
        zeroAttention
          ? "The attention update is set to zero for this experiment."
          : "Two heads mix information from allowed positions, then project back to 12 features.",
        m.mixed.at(-1),
      );
      M.residual(m);
      save(
        `Layer ${i + 1} · add update`,
        "Add the update to the earlier stream. Both inputs have the same shape.",
      );
      M.feedforward(m);
      save(
        `Layer ${i + 1} · feed-forward`,
        "Normalize, expand 12 → 24, apply GELU, project to 12, and add the update. Each token is processed separately.",
      );
    }
    M.output(m);
    save(
      "Final normalization",
      "Normalize the final vector, then project it to 48 vocabulary scores.",
      M.layerNorm(m.hidden.at(-1)),
    );
    return { states, model: m };
  }
  function distribution(temperature = 1, cutoff = 1) {
    const logits = [2, 1, 0, -1],
      raw = M.softmax(logits, temperature),
      p = M.nucleus(raw, cutoff);
    return {
      labels: ["A", "B", "C", "D"],
      logits,
      raw,
      p,
      entropy: M.entropy(p),
      kept: p.filter((x) => x > 0).length,
    };
  }
  function attempts(p, n) {
    return { independent: 1 - (1 - p) ** n, correlated: p };
  }
  function patches(size, width) {
    if (size % width)
      throw new RangeError("Image side must be divisible by patch width.");
    return {
      across: size / width,
      count: (size / width) ** 2,
      patchFeatures: 3 * width ** 2,
    };
  }
  function newTraining(shifted = false) {
    const t = M.newTraining();
    if (shifted)
      t.test = t.train.map(([a, b]) => [a, (b + 17) % M.vocab.length]);
    t.history.push({
      step: 0,
      train: M.loss(t, t.train),
      test: M.loss(t, t.test),
    });
    return t;
  }
  function parameterFingerprint() {
    // Deterministic probe of all layers used in the overview, plus the table.
    return JSON.stringify([
      M.embeddings,
      M.forward("the cat", { layers: 2 }).logits,
    ]);
  }
  global.Labs = {
    geometry,
    attention,
    trace,
    distribution,
    attempts,
    patches,
    newTraining,
    parameterFingerprint,
  };
})(typeof window !== "undefined" ? window : globalThis);
