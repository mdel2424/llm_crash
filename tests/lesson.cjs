const assert = require("node:assert/strict");
require("../js/lessons.js");
require("../js/guides.js");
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
  const guide = C.guides[u.id];
  assert.ok(guide, u.id + ": introduces the concept before testing it");
  for (const key of ["lead", "connection", "heading", "body", "caption", "experiment", "next"])
    assert.ok(guide[key], u.id + ": " + key);
  assert.equal(guide.flow.length, 3);
  assert.ok(guide.concepts.length >= 2);
  assert.ok(guide.terms.length >= 2);
  assert.equal(guide.deeper.length, 2);
  if (u.prereq)
    assert.ok(C.units.findIndex((p) => p.id === u.prereq) < C.units.indexOf(u), "Prerequisites come before their use");
  const s = C.state();
  assert.equal(s.stage, "learn", "Every lesson starts with its explanation");
  assert.equal(C.reveal(s), false, "No consequence before commitment");
  C.choose(s, (u.correct + 1) % u.choices.length);
  assert.equal(C.reveal(s), true, "A wrong answer can progress");
  assert.equal(s.stage, "explore");
  C.invalidate(s);
  assert.equal(s.prediction, null, "Input changes clear dependent predictions");
  assert.equal(s.revealed, true, "Free exploration stays available");
}
console.log(
  "PASS: 12 connected introductions, ordered prerequisites, source references, prediction gating, wrong-answer progression, and invalidation.",
);
