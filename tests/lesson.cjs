const assert = require("node:assert/strict");
require("../js/lessons.js");
const C = global.Course;
assert.equal(C.units.length, 12);
assert.equal(new Set(C.units.map((u) => u.id)).size, 12);
for (const u of C.units) {
  for (const key of [
    "target",
    "setup",
    "question",
    "explain",
    "prompt",
    "math",
    "symbols",
    "transfer",
    "transferExplain",
  ])
    assert.ok(u[key], u.id + ": " + key);
  assert.ok(u.correct >= 0 && u.correct < u.choices.length);
  assert.ok(
    u.transferCorrect >= 0 && u.transferCorrect < u.transferChoices.length,
  );
  assert.ok(u.sources.every((s) => C.sources[s]));
  assert.ok(!u.prereq || C.units.some((p) => p.id === u.prereq));
  const s = C.state();
  assert.equal(C.reveal(s), false, "No consequence before commitment");
  C.choose(s, (u.correct + 1) % u.choices.length);
  assert.equal(C.reveal(s), true, "A wrong answer can progress");
  assert.equal(s.stage, "explore");
  C.invalidate(s);
  assert.equal(s.prediction, null, "Input changes clear dependent predictions");
  assert.equal(s.revealed, true, "Free exploration stays available");
}
console.log(
  "PASS: 12-unit coverage, prerequisite/source references, prediction gating, wrong-answer progression, and invalidation.",
);
