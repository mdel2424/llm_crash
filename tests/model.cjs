/* Mathematical and state-machine invariants, without a DOM or dependencies. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
require('../js/model.js');
const M = global.LLM;
const near = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) < tolerance, `${a} != ${b}`);
const sum = (values) => values.reduce((a, b) => a + b, 0);

const a = M.forward('the cat sat on the', { layers: 2 });
assert.deepEqual([a.hidden.length, a.hidden[0].length, a.attention.length, a.layer], [5, 12, 2, 2]);
a.attention.forEach((head) =>
  head.forEach((row, i) => {
    near(sum(row), 1);
    row.forEach((weight, j) => {
      assert.ok(weight >= 0);
      if (j > i) assert.equal(weight, 0);
    });
  })
);
near(sum(a.probabilities), 1);
assert.ok(a.logits.every(Number.isFinite));

// Causal attention and token-wise layers cannot change an earlier hidden state
// when only a later token changes. Turning the mask off must allow influence.
const b = M.forward('the cat sat on a', { layers: 2 });
for (let i = 0; i < 4; i++) a.hidden[i].forEach((x, j) => near(x, b.hidden[i][j]));
const unmaskedA = M.forward('the cat sat on the', { causal: false });
const unmaskedB = M.forward('the cat sat on a', { causal: false });
assert.ok(unmaskedA.hidden[0].some((x, j) => Math.abs(x - unmaskedB.hidden[0][j]) > 1e-6));
const oneLayer = M.forward('the cat sat on the', { layers: 1 });
assert.notDeepEqual(a.hidden, oneLayer.hidden);

const normalized = M.layerNorm([3, 6, 8, 12]);
near(sum(normalized) / normalized.length, 0);
assert.ok(Math.abs(sum(normalized.map((v) => v * v)) / normalized.length - 1) < 1e-5);
assert.deepEqual(M.layerNorm([2, 2, 2]), [0, 0, 0]);
near(sum(M.softmax([1000, 1001, 999])), 1);
near(M.softmax([10, 11, 9])[1], M.softmax([1000, 1001, 999])[1]);
assert.ok(M.entropy(M.softmax(a.logits, 2)) > M.entropy(M.softmax(a.logits, 0.1)));
assert.deepEqual(M.nucleus([0.5, 0.3, 0.2], 0.6), [0.625, 0.37499999999999994, 0]);
assert.equal(M.sample({ probabilities: [0, 1, 0] }, 0.25).id, 1);
assert.deepEqual(M.tokenize('<unk> 👋').tokens, ['<unk>', '👋']);
assert.equal(M.tokenize('unfamiliar').ids[0], 0);
assert.equal(M.tokenize('the '.repeat(23)).truncated, true);
assert.equal(M.tokenize('the '.repeat(23)).tokens.length, 20);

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
  (M.preference(0.8 + eps, -0.2, 0.5).loss - M.preference(0.8 - eps, -0.2, 0.5).loss) / (2 * eps),
  1e-8
);
assert.equal(M.retrieve('attention query')[0].title, 'Attention notes');
assert.ok(M.retrieve('zzzzz').every((d) => d.score === 0));
const ci = M.wilson(70, 100),
  big = M.wilson(700, 1000);
assert.ok(ci.lo < 0.7 && ci.hi > 0.7);
assert.ok(big.hi - big.lo < ci.hi - ci.lo);

// Run the unchanged pacing pattern with real model operations and actual route
// lengths. Verify a complete journey and reset/replay semantics.
const context = { console };
context.window = context;
vm.createContext(context);
for (const file of ['iso', 'model', 'world', 'sim'])
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/' + file + '.js'), 'utf8'), context);
const { Sim, World } = context;
let visited = [],
  time = 0,
  firstOutputAt = 0;
Sim.on((name, id) => {
  if (name === 'station') {
    visited.push(id);
    if (id === 'sample' && !firstOutputAt) firstOutputAt = time;
  }
});
Sim.run();
while (!Sim.state.finished && time < 600) {
  Sim.update(0.05);
  time += 0.05;
}
assert.ok(Sim.state.finished, 'tour finishes');
assert.equal(Sim.state.output.length, 3);
World.districts.forEach((d) => assert.ok(visited.includes(d.id), d.id + ' fired'));
assert.ok(
  firstOutputAt + World.readSeconds('sample') >= 240 && firstOutputAt < 360,
  'first tour including its final reading stop is paced for reading'
);
const seenBefore = Sim.seen().length;
Sim.reset();
assert.equal(Sim.seen().length, seenBefore);
Sim.replayTour();
assert.equal(Sim.seen().length, 0);
Sim.run();
Sim.step();
for (let i = 0; i < 100 && !Sim.state.paused; i++) Sim.update(0.05);
assert.equal(Sim.state.station, 'tokenize');
assert.equal(Sim.state.paused, true);
assert.equal(Sim.state.reading, true);
assert.ok(Sim.state.dwellTotal >= 9);
const firstDwell = Sim.state.dwellLeft;
Sim.state.fastForward = true;
Sim.play();
Sim.update(1);
near(firstDwell - Sim.state.dwellLeft, 1);
console.log(
  `PASS: mathematical invariants, numerical gradients, causal masking, sampling, retrieval, cache, uncertainty, and complete simulation. First token tour: ${firstOutputAt.toFixed(1)}s; ${time.toFixed(1)}s for 3 tokens.`
);
