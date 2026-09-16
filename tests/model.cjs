/* Mathematical and state-machine invariants, without a DOM or dependencies. */
const assert = require("node:assert/strict");
require("../js/model.js");
const M = global.LLM;
const near = (a, b, tolerance = 1e-9) =>
  assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);
const sum = (values) => values.reduce((a, b) => a + b, 0);

const a = M.forward("the cat sat on the", { layers: 2 });
assert.deepEqual(
  [a.hidden.length, a.hidden[0].length, a.attention.length, a.layer],
  [5, 12, 2, 2],
);
a.attention.forEach((head) =>
  head.forEach((row, i) => {
    near(sum(row), 1);
    row.forEach((weight, j) => {
      assert.ok(weight >= 0);
      if (j > i) assert.equal(weight, 0);
    });
  }),
);
near(sum(a.probabilities), 1);
assert.ok(a.logits.every(Number.isFinite));

// Causal attention and token-wise layers cannot change an earlier hidden state
// when only a later token changes. Turning the mask off must allow influence.
const b = M.forward("the cat sat on a", { layers: 2 });
for (let i = 0; i < 4; i++)
  a.hidden[i].forEach((x, j) => near(x, b.hidden[i][j]));
const unmaskedA = M.forward("the cat sat on the", { causal: false });
const unmaskedB = M.forward("the cat sat on a", { causal: false });
assert.ok(
  unmaskedA.hidden[0].some(
    (x, j) => Math.abs(x - unmaskedB.hidden[0][j]) > 1e-6,
  ),
);
const oneLayer = M.forward("the cat sat on the", { layers: 1 });
assert.notDeepEqual(a.hidden, oneLayer.hidden);

const normalized = M.layerNorm([3, 6, 8, 12]);
near(sum(normalized) / normalized.length, 0);
assert.ok(
  Math.abs(sum(normalized.map((v) => v * v)) / normalized.length - 1) < 1e-5,
);
assert.deepEqual(M.layerNorm([2, 2, 2]), [0, 0, 0]);
near(sum(M.softmax([1000, 1001, 999])), 1);
near(M.softmax([10, 11, 9])[1], M.softmax([1000, 1001, 999])[1]);
assert.ok(
  M.entropy(M.softmax(a.logits, 2)) > M.entropy(M.softmax(a.logits, 0.1)),
);
assert.deepEqual(
  M.nucleus([0.5, 0.3, 0.2], 0.6),
  [0.625, 0.37499999999999994, 0],
);
assert.equal(M.sample({ probabilities: [0, 1, 0] }, 0.25).id, 1);
assert.deepEqual(M.tokenize("<unk> 👋").tokens, ["<unk>", "👋"]);
assert.equal(M.tokenize("unfamiliar").ids[0], 0);
assert.equal(M.tokenize("the ".repeat(23)).truncated, true);
assert.equal(M.tokenize("the ".repeat(23)).tokens.length, 20);

// Check a gradient numerically against the actual SGD update.
const train = M.newTraining(),
  original = train.weights[1][2],
  eps = 1e-4;
train.weights[1][2] = original + eps;
const plus = M.loss(train, train.train);
train.weights[1][2] = original - eps;
const minus = M.loss(train, train.train);
train.weights[1][2] = original;
const before = M.loss(train, train.train);
M.train(train, 1, 1);
near(original - train.weights[1][2], (plus - minus) / (2 * eps), 1e-8);
M.train(train, 3, 99);
assert.ok(M.loss(train, train.train) < before * 0.3);
assert.equal(train.history.length, 100);
const router = M.routeExperts([2, 1], 2);
assert.equal(router.selected.length, 2);
near(sum(router.selected.map((o) => o.p)), 1);
assert.equal(M.cache(4096, 32, 8, 128, 2), 536870912);
assert.ok(M.preference(2, -1, 0.5).loss < M.preference(-1, 2, 0.5).loss);
const dpo = M.preference(0.8, -0.2, 0.5);
near(
  dpo.gradient,
  (M.preference(0.8 + eps, -0.2, 0.5).loss -
    M.preference(0.8 - eps, -0.2, 0.5).loss) /
    (2 * eps),
  1e-8,
);
assert.equal(M.retrieve("attention query")[0].title, "Attention notes");
assert.ok(M.retrieve("zzzzz").every((d) => d.score === 0));
const ci = M.wilson(70, 100),
  big = M.wilson(700, 1000);
assert.ok(ci.lo < 0.7 && ci.hi > 0.7);
assert.ok(big.hi - big.lo < ci.hi - ci.lo);

require("../js/experiments.js");
const X = global.Labs;
const g = X.geometry([2, 1]),
  g2 = X.geometry([4, 2]);
near(g2.dot, 2 * g.dot);
near(g.cosine, g2.cosine);
near(X.geometry([-1, 2]).dot, 0);
assert.equal(X.geometry([0, 0]).cosine, null);
const mixed = X.attention([1, 1], true);
near(mixed.result, 5);
near(mixed.weights[0], 0.5);
near(mixed.weights[2], 0);
near(X.attention([1, 1], true, -100).result, 5);
assert.ok(X.attention([1, 1], false).result > 5);
const trace = X.trace("the cat sat on the", 2, true);
assert.deepEqual(trace.states[1].vector, trace.states[4].vector);
assert.equal(trace.model.layer, 2);
const direct = M.forward("the cat sat on the", {
  layers: 2,
  temperature: 1,
  topP: 1,
});
assert.deepEqual(X.trace("the cat sat on the", 2).model.logits, direct.logits);
for (const temp of [0.1, 0.5, 1, 2])
  for (const cutoff of [0.1, 0.5, 0.9, 1])
    near(sum(X.distribution(temp, cutoff).p), 1);
near(X.attempts(0.5, 2).independent, 0.75);
near(X.attempts(0.5, 2).correlated, 0.5);
near(X.attempts(0, 8).independent, 0);
near(X.attempts(1, 8).independent, 1);
assert.equal(X.patches(224, 16).count, 196);
assert.equal(X.patches(224, 8).count, 784);
assert.throws(() => X.patches(225, 16), RangeError);
const shift = X.newTraining(true),
  start = shift.history[0];
M.train(shift, 3, 100);
assert.ok(shift.history.at(-1).train < start.train);
assert.ok(shift.history.at(-1).test > start.test);
near(M.preference(1, 0, 0.5).loss, M.preference(2, 1, 0.5).loss);
near(M.preference(0, 0, 0.5).loss, Math.log(2));
near(M.wilson(0, 10).lo, 0);
near(M.wilson(10, 10).hi, 1);
near(M.wilson(70, 100).lo, 0.60415, 0.00001);
assert.deepEqual(M.tokenize("").tokens, []);
const fingerprint = X.parameterFingerprint();
M.forward("the dog sat on the rug");
assert.equal(X.parameterFingerprint(), fingerprint);
console.log(
  "PASS: decoder causality, known answers, softmax/nucleus, finite-difference gradients, attention mixture, residual identity, training shift, routing, retrieval, storage, patches, uncertainty, and fixed parameters.",
);
