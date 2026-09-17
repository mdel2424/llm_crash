(function () {
  "use strict";
  const M = window.LLM,
    X = window.Labs,
    C = window.Course,
    V = window.View,
    $ = (id) => document.getElementById(id),
    e = V.esc;
  const states = new Map(),
    motion = matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0,
    timer = null,
    drag = false,
    progress = {};
  try {
    const saved = JSON.parse(
      localStorage.getItem("latent-notebook-v2") || "{}",
    );
    C.units.forEach((u) => {
      if (
        Number.isInteger(saved[u.id]) &&
        saved[u.id] >= 0 &&
        saved[u.id] < u.transferChoices.length
      )
        progress[u.id] = saved[u.id];
    });
  } catch (_) {
    /* Storage is optional. */
  }
  const announce = (message) => {
    $("announcer").textContent = message;
  };
  const unit = () => C.units[current];
  function session() {
    if (!states.has(unit().id))
      states.set(unit().id, { lesson: C.state(), params: null, data: null });
    return states.get(unit().id);
  }
  function initial(id) {
    switch (id) {
      case "overview":
        return {
          prefixes: ["the cat sat on the", "the cat sat on the mat"],
          prefixIndex: 1,
          random: M.rng(48),
        };
      case "vectors":
        return { x: 2, y: 2 };
      case "attention":
        return { qx: 1, qy: 1, causal: true, future: 12 };
      case "block":
        return { layers: 1, zero: true, step: 4, playing: false };
      case "predict":
        return {
          temperature: 0.4,
          cutoff: 1,
          draws: 0,
          counts: [0, 0, 0, 0],
          sampleHistory: null,
          random: M.rng(126),
        };
      case "training": {
        const training = X.newTraining();
        M.train(training, 3, 20);
        return { training, rate: 3, shifted: false, history: 20 };
      }
      case "alignment":
        return { chosen: 1, rejected: 0, beta: 0.5 };
      case "reasoning":
        return { attempts: 4, success: 0.25 };
      case "experts":
        return { experts: 4, angle: 27 };
      case "memory":
        return { context: 8192, heads: 8, query: "attention context" };
      case "multimodal":
        return { size: 224, patch: 8 };
      case "evaluation":
        return { n: 1000, accuracy: 70 };
    }
  }
  function compute(id, v) {
    switch (id) {
      case "overview":
        return {
          before: M.forward(v.prefixes[0], {
            layers: 2,
            temperature: 1,
            topP: 1,
          }),
          model: M.forward(v.prefixes[v.prefixIndex], {
            layers: 2,
            temperature: 1,
            topP: 1,
          }),
        };
      case "vectors":
        return X.geometry([v.x, v.y]);
      case "attention":
        return X.attention([v.qx, v.qy], v.causal, v.future);
      case "block":
        return X.trace("the cat sat on the", v.layers, v.zero);
      case "predict":
        return {
          ...X.distribution(v.temperature, v.cutoff),
          baseline: X.distribution(1, 1).p,
        };
      case "training":
        return { selected: v.training.history[v.history] };
      case "alignment":
        return {
          ...M.preference(v.chosen, v.rejected, v.beta),
          baseline: M.preference(0, 0, v.beta).loss,
          curve: Array.from({ length: 81 }, (_, i) => ({
            x: -4 + i / 10,
            y: M.preference(-4 + i / 10, 0, v.beta).loss,
          })),
        };
      case "reasoning":
        return X.attempts(v.success, v.attempts);
      case "experts": {
        const d = M.routeExperts(
          [
            2 * Math.cos((v.angle * Math.PI) / 180),
            2 * Math.sin((v.angle * Math.PI) / 180),
          ],
          v.experts,
        );
        return { ...d, gateSum: d.selected.reduce((s, x) => s + x.p, 0) };
      }
      case "memory": {
        const bytes = M.cache(v.context, 32, v.heads, 128, 2);
        return { bytes, mib: bytes / 2 ** 20, docs: M.retrieve(v.query) };
      }
      case "multimodal":
        return X.patches(v.size, v.patch);
      case "evaluation": {
        const success = Math.round((v.n * v.accuracy) / 100);
        return { success, ci: M.wilson(success, v.n), base: M.wilson(7, 10) };
      }
    }
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    for (const s of states.values())
      if (s.params && "playing" in s.params) s.params.playing = false;
    if ($("play-button")) $("play-button").textContent = "Play steps";
  }
  function nav() {
    let group = "";
    $("chapters").innerHTML = C.units
      .map((u, i) => {
        let heading = "";
        if (u.group !== group) {
          group = u.group;
          heading = `<p class="nav-group">${u.group}</p>`;
        }
        return (
          heading +
          `<a class="chapter-link" data-unit="${u.id}" href="#${u.id}" ${i === current ? 'aria-current="page"' : ""}><span class="chapter-number">${String(i + 1).padStart(2, "0")}</span><span>${u.name}</span>${progress[u.id] !== undefined ? '<span class="chapter-done" aria-label="Check explored">✓</span>' : ""}</a>`
        );
      })
      .join("");
    const n = Object.keys(progress).length;
    $("progress-count").textContent = `${n} / 12`;
    $("course-progress").value = n;
  }
  const choices = (items, name, selected) =>
    `<div class="choices">${items.map((text, i) => `<label class="choice"><input type="radio" name="${name}" value="${i}" ${selected === i ? "checked" : ""}><span>${e(text)}</span></label>`).join("")}</div>`;
  function stageNav(s) {
    return `<nav class="stage-nav" aria-label="Lesson stages">${[
      ["learn", "Understand"],
      ["predict", "Predict"],
      ["explore", "Experiment"],
      ["transfer", "Apply"],
    ].map(([id, title], i) =>
      `<button data-stage="${id}" ${s.stage === id ? 'aria-current="step"' : ""} ${["explore", "transfer"].includes(id) && !s.revealed ? "disabled" : ""}><span class="stage-number">0${i + 1}</span>${title}</button>`,
    ).join("")}</nav>`;
  }
  function introduction(u) {
    const g = C.guides[u.id];
    return `<section class="guide" aria-labelledby="guide-heading">
      <div class="lesson-connection"><span class="step-kicker">${current ? "HOW WE GOT HERE" : "YOUR STARTING POINT"}</span><p>${e(g.connection)}</p>${current && u.prereq ? `<a href="#${u.prereq}">Refresh: ${e(C.units.find((x) => x.id === u.prereq).name)} ↗</a>` : ""}</div>
      <div class="guide-prose"><h2 id="guide-heading">${e(g.heading)}</h2><p>${e(g.body)}</p></div>
      <figure class="concept-figure"><ol class="concept-flow">${g.flow.map(([label, value, note], i) => `<li><span class="flow-label"><span>${i + 1}</span>${e(label)}</span><strong>${e(value)}</strong><p>${e(note)}</p></li>`).join("")}</ol><figcaption>${e(g.caption)}</figcaption></figure>
      <div class="guide-prose guide-concepts">${g.concepts.map(([heading, body]) => `<section><h3>${e(heading)}</h3><p>${e(body)}</p></section>`).join("")}
        <details class="guide-refresher"><summary>Review the vocabulary in this lesson</summary><dl>${g.terms.map(([term, definition]) => `<div><dt>${e(term)}</dt><dd>${e(definition)}</dd></div>`).join("")}</dl></details>
        <details class="guide-refresher"><summary>${e(g.deeper[0])}</summary><p>${e(g.deeper[1])}</p></details>
      </div>
      ${!current ? `<details class="course-map"><summary>The path from this example to modern LLMs</summary><p>Follow the numbered lessons for a first pass. Each one introduces an idea, asks for a prediction, lets you experiment, then gives you a new case to reason about. Expand the math when you want the formal connection.</p><ol>${C.parts.map((part) => `<li><span>${part.range}</span><div><a href="#${part.id}">${e(part.label)}</a><p>${e(part.description)}</p></div></li>`).join("")}</ol></details>` : ""}
      <section class="experiment-invitation" aria-labelledby="experiment-next"><div class="step-kicker">PUT THE IDEA TO WORK</div><h2 id="experiment-next">What you will test</h2><p>${e(g.experiment)}</p><p class="learning-target"><strong>Your goal:</strong> ${e(u.target)}</p><button id="start-prediction" class="primary" data-stage="predict">Make a prediction <span aria-hidden="true">→</span></button></section>
    </section>`;
  }
  function extras(u) {
    const equation =
      u.id === "vectors"
        ? e(u.math).replace(
            /[qk]/g,
            (symbol) =>
              `<span class="math-${symbol === "q" ? "primary" : "comparison"}">${symbol}</span>`,
          )
        : e(u.math);
    return `<details id="math"><summary>Connect it to the math</summary><pre class="equation">${equation}</pre><p>${e(u.symbols)}</p></details><details><summary>${e(u.extraTitle)}</summary><p>${e(u.extra)}</p>${u.id === "training" ? `<p><strong>Training text:</strong> ${e(M.trainText)}</p><p><strong>Held-out text:</strong> ${e(M.heldText)}</p>` : ""}</details>`;
  }
  function prediction(u, s) {
    const p = V.preview(u.id);
    return `<p class="predict-context">${e(u.setup)}</p><div class="experiment-heading"><span class="eyebrow">THE EXPERIMENT’S BASELINE</span><span class="tag">${e(u.label)}</span></div><section class="workspace" aria-label="Prediction experiment"><div class="visual-pane"><p class="visual-title">Before you change anything</p><div class="visual">${p.html}</div><p class="visual-caption">${p.caption}</p></div><div class="question-pane"><div class="step-kicker">MAKE A PREDICTION</div><fieldset><legend>${e(u.question)}</legend>${choices(u.choices, "prediction", s.prediction)}</fieldset><button id="reveal" class="primary wide" ${s.prediction === null ? "disabled" : ""}>${e(u.action)} <span aria-hidden="true">→</span></button><p class="hint">Choose an answer first. Being wrong is useful here.</p></div></section><button class="text-button back-explanation" data-stage="learn">← Revisit the explanation</button>`;
  }
  function docs(data) {
    return `${data[0].score === 0 ? '<p class="small">No matching terms. None of these notes supports this query through lexical overlap.</p>' : ""}${data.map((d) => `<div class="doc-result"><span>cosine ${V.f(d.score, 3)}</span><strong>${e(d.title)}</strong><p>${e(d.text)}</p></div>`).join("")}`;
  }
  function retrieval(v, d) {
    return `<section class="retrieval"><h3>Now try a different kind of “memory”.</h3><p class="small">Search four local notes. The similarity score measures word overlap, not factual support.</p><div class="control-row"><label for="retrieval-query">Search query</label><input id="retrieval-query" type="text" value="${e(v.query)}" maxlength="120" placeholder="Try river bank money"></div><div id="retrieval-results">${docs(d.docs)}</div></section>`;
  }
  function exploration(u, s) {
    const p = s.params,
      d = s.data,
      r = V.experiment(u.id, p, d),
      l = s.lesson;
    return `<div class="experiment-heading"><span class="eyebrow">CHANGE ONE THING. WATCH WHAT FOLLOWS.</span><button class="text-button" data-action="reset">Reset lesson ↺</button></div><p class="result-note" id="prediction-note">${l.changed ? "Inputs changed. Your starting prediction has been cleared; you are exploring freely." : `${l.prediction === u.correct ? "Your prediction matches the mechanism." : "Compare the result with your prediction."} You chose: “${e(u.choices[l.prediction])}”.`}</p><section class="workspace" aria-label="Interactive experiment"><div class="visual-pane"><p class="visual-title">${e(u.label)}</p><div class="visual" id="live-visual" ${u.id === "vectors" ? 'tabindex="0" role="group" aria-label="Interactive vector plot. Arrow keys move k by 0.1. Coordinate sliders are also available."' : ""}>${r.html}</div><p class="visual-caption" id="visual-caption">${r.caption}</p></div><div class="question-pane"><div class="step-kicker">YOUR EXPERIMENT</div><p class="setup" id="observation">${e(r.observation)}</p><div id="controls">${V.controls(u.id, p, d)}</div></div></section>${u.id === "memory" ? retrieval(p, d) : ""}<section class="results"><h2>What to take from this</h2><p>${e(u.explain)}</p><div class="self-explain"><strong>Put it in your own words</strong>${e(u.prompt)}</div>${extras(u)}<div class="button-row"><button class="primary" data-stage="transfer">Try a new situation →</button></div></section>`;
  }
  function transferFeedback(u, answer) {
    const next = C.units[current + 1];
    return `<div class="transfer-feedback"><h3>${answer === u.transferCorrect ? "That reasoning transfers." : "Use the mechanism to revise your answer."}</h3><p>${e(u.transferExplain)}</p><div class="next-connection"><strong>${next ? "Where this leads" : "The complete picture"}</strong><p>${e(C.guides[u.id].next)}</p></div><div class="button-row"><button data-stage="explore">Back to the experiment</button>${next ? `<button class="primary" data-action="next-unit">Next: ${e(next.name)} →</button>` : '<button class="primary" data-action="first-unit">Revisit the foundations →</button>'}</div></div>`;
  }
  function transfer(u, s) {
    const l = s.lesson;
    return `<section class="transfer"><div class="step-kicker">USE THE IDEA SOMEWHERE NEW</div><h2>${e(u.transfer)}</h2><p class="small">Choose your answer and say why to yourself before checking.</p><fieldset><legend class="sr-only">Transfer answer</legend>${choices(u.transferChoices, "transfer", l.transfer)}</fieldset><button id="check-transfer" class="primary" disabled>Check my reasoning →</button><div id="transfer-result" aria-live="polite">${l.transfer !== null ? transferFeedback(u, l.transfer) : ""}</div></section>`;
  }
  function render() {
    const u = unit(), s = session();
    $("lesson").innerHTML =
      `<header class="lesson-head"><div class="eyebrow">LESSON ${String(current + 1).padStart(2, "0")} OF 12 <span aria-hidden="true">/</span> ${u.name}</div><h1>${e(u.title)}</h1><p class="target">${e(C.guides[u.id].lead)}</p></header>${stageNav(s.lesson)}${s.lesson.stage === "learn" ? introduction(u) : s.lesson.stage === "predict" ? prediction(u, s.lesson) : s.lesson.stage === "explore" ? exploration(u, s) : transfer(u, s)}<details class="sources"><summary>Sources & further reading</summary>${V.sourceLinks(u.sources)}</details><div class="lesson-footer">${current ? `<a href="#${C.units[current - 1].id}">← ${C.units[current - 1].name}</a>` : "<span>Begin here. Follow the lessons in order.</span>"}${current < C.units.length - 1 ? `<a href="#${C.units[current + 1].id}">Next: ${C.units[current + 1].name} →</a>` : '<a href="#overview">Return to lesson 01 ↺</a>'}</div>`;
    nav();
    document.title = `${u.name} — Latent`;
    syncButtons();
  }
  function syncButtons() {
    const s = session(),
      p = s.params;
    if (!p) return;
    const set = (a, d) => {
      const b = document.querySelector(`[data-action="${a}"]`);
      if (b) b.disabled = d;
    };
    if (unit().id === "overview") {
      set("rewind", p.prefixIndex === 0);
      set("append", s.data.model.tokens.length >= M.LIMIT);
    }
    if (unit().id === "block") {
      set("back-step", p.step === 0);
      set("next-step", p.step === s.data.states.length - 1);
      set("play", motion.matches);
      if ($("play-button"))
        $("play-button").textContent = p.playing ? "Pause" : "Play steps";
      if ($("param-step")) $("param-step").max = s.data.states.length - 1;
    }
    if (unit().id === "training") {
      set("train", p.training.step >= 200);
      if ($("param-history")) $("param-history").max = p.training.step;
    }
    if (unit().id === "predict") set("sample-replay", !p.sampleHistory);
  }
  function refresh(invalidate = true) {
    const s = session();
    if (invalidate) {
      C.invalidate(s.lesson);
      s.lesson.transfer = null;
    }
    if (
      unit().id !== "block" ||
      s.traceKey !== String(s.params.layers) + "/" + s.params.zero
    ) {
      s.data = compute(unit().id, s.params);
      s.traceKey = String(s.params.layers) + "/" + s.params.zero;
    }
    if (unit().id === "block")
      s.params.step = Math.min(s.params.step, s.data.states.length - 1);
    const r = V.experiment(unit().id, s.params, s.data);
    $("live-visual").innerHTML = r.html;
    $("visual-caption").textContent = r.caption;
    $("observation").textContent = r.observation;
    if (s.lesson.changed)
      $("prediction-note").textContent =
        "Inputs changed. Your starting prediction has been cleared; you are exploring freely.";
    for (const [key, value] of Object.entries(s.params)) {
      const out = document.querySelector(`[data-output="${key}"]`);
      if (out) out.textContent = String(value);
      const input = $("param-" + key);
      if (input && input.type !== "checkbox")
        input.value = String(typeof value === "boolean" ? +value : value);
      else if (input) input.checked = value;
    }
    if (unit().id === "memory")
      $("retrieval-results").innerHTML = docs(s.data.docs);
    syncButtons();
  }
  function reset() {
    stop();
    states.set(unit().id, { lesson: C.state(), params: null, data: null });
    render();
    $("lesson").focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
    announce("This lesson has been reset to its introduction.");
  }
  function goStage(stage) {
    stop();
    const s = session();
    if (!["learn", "predict", "explore", "transfer"].includes(stage)) return;
    if (["explore", "transfer"].includes(stage) && !s.lesson.revealed) return;
    if (stage === "predict" && s.lesson.revealed) {
      s.lesson = C.state();
      s.params = null;
      s.data = null;
      s.traceKey = null;
    }
    s.lesson.stage = stage;
    render();
    $("lesson").focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function action(name) {
    const s = session(),
      p = s.params;
    if (name === "reset") {
      reset();
      return;
    }
    if (name === "next-unit") {
      location.hash = C.units[current + 1].id;
      return;
    }
    if (name === "first-unit") {
      location.hash = "overview";
      return;
    }
    if (!p) return;
    let changed = true;
    switch (name) {
      case "prompt": {
        let value = $("prompt-input").value.trim();
        if (!value) value = "the cat sat on the";
        p.prefixes = [value];
        p.prefixIndex = 0;
        announce("Prompt updated. Unknown pieces use ID zero.");
        break;
      }
      case "append": {
        if (s.data.model.tokens.length >= M.LIMIT) return;
        if (p.prefixIndex < p.prefixes.length - 1) {
          p.prefixIndex++;
          changed = false;
          break;
        }
        const sampled = M.sample(s.data.model, p.random()).token;
        p.prefixes.push(p.prefixes[p.prefixIndex] + " " + sampled);
        p.prefixIndex++;
        announce("Appended " + sampled + ". The weights are unchanged.");
        break;
      }
      case "rewind":
        p.prefixIndex = Math.max(0, p.prefixIndex - 1);
        changed = false;
        break;
      case "perpendicular":
        p.x = -1;
        p.y = 2;
        break;
      case "zero-vector":
        p.x = 0;
        p.y = 0;
        break;
      case "back-step":
        stop();
        p.step = Math.max(0, p.step - 1);
        changed = false;
        break;
      case "next-step":
        stop();
        p.step = Math.min(s.data.states.length - 1, p.step + 1);
        changed = false;
        break;
      case "replay":
        stop();
        p.step = 0;
        changed = false;
        announce(
          "Showing the first stored state. No extra layer update was applied.",
        );
        break;
      case "play":
        if (p.playing) {
          stop();
          return;
        }
        if (motion.matches) return;
        if (p.step === s.data.states.length - 1) p.step = 0;
        p.playing = true;
        refresh(false);
        timer = setInterval(() => {
          p.step++;
          if (p.step >= s.data.states.length - 1) stop();
          refresh(false);
        }, 1300);
        return;
      case "sample": {
        const counts = [0, 0, 0, 0];
        for (let i = 0; i < 100; i++) {
          const u = p.random();
          let sum = 0;
          for (let j = 0; j < 4; j++) {
            sum += s.data.p[j];
            if (u < sum) {
              counts[j]++;
              break;
            }
          }
        }
        p.counts = counts;
        p.draws = 100;
        p.sampleHistory = { counts: counts.slice(), draws: 100 };
        changed = false;
        announce(
          "100 draws completed. Compare their counts with the exact probabilities.",
        );
        break;
      }
      case "sample-replay":
        if (p.sampleHistory) {
          p.counts = p.sampleHistory.counts.slice();
          p.draws = p.sampleHistory.draws;
        }
        changed = false;
        break;
      case "train":
        M.train(p.training, p.rate, Math.min(20, 200 - p.training.step));
        p.history = p.training.step;
        announce("Training reached step " + p.history + ".");
        break;
      case "restart-training":
        p.training = X.newTraining(p.shifted);
        p.history = 0;
        break;
      case "shift-pair":
        if (p.chosen === 2 && p.rejected === 1) {
          p.chosen = 1;
          p.rejected = 0;
        } else {
          p.chosen = 2;
          p.rejected = 1;
        }
        break;
    }
    refresh(changed);
  }
  $("lesson").addEventListener("click", (event) => {
    const b = event.target.closest("button");
    if (!b) return;
    if (b.dataset.stage) {
      goStage(b.dataset.stage);
      return;
    }
    if (b.dataset.action) {
      action(b.dataset.action);
      return;
    }
    if (b.id === "reveal") {
      const s = session();
      if (!C.reveal(s.lesson)) return;
      s.params = initial(unit().id);
      s.data = compute(unit().id, s.params);
      s.traceKey = String(s.params.layers) + "/" + s.params.zero;
      s.lesson.changed = false;
      render();
      announce(
        "Result revealed. " +
          V.experiment(unit().id, s.params, s.data).observation,
      );
      $("lesson").focus({ preventScroll: true });
    }
    if (b.id === "check-transfer") {
      const selected = document.querySelector('input[name="transfer"]:checked');
      if (!selected) return;
      const s = session(),
        answer = Number(selected.value);
      s.lesson.transfer = answer;
      progress[unit().id] = answer;
      try {
        localStorage.setItem("latent-notebook-v2", JSON.stringify(progress));
      } catch (_) {}
      $("transfer-result").innerHTML = transferFeedback(unit(), answer);
      b.disabled = true;
      nav();
      announce(unit().transferExplain);
    }
  });
  $("lesson").addEventListener("change", (event) => {
    const el = event.target,
      s = session();
    if (el.name === "prediction") {
      C.choose(s.lesson, Number(el.value));
      $("reveal").disabled = false;
    }
    if (el.name === "transfer") {
      $("check-transfer").disabled = false;
      $("transfer-result").innerHTML = "";
    }
  });
  $("lesson").addEventListener("input", (event) => {
    const el = event.target,
      s = session();
    if (!s.params) return;
    if (el.id === "retrieval-query") {
      s.params.query = el.value;
      refresh();
      return;
    }
    if (!el.dataset.param) return;
    const key = el.dataset.param,
      value = el.type === "checkbox" ? el.checked : Number(el.value);
    if (unit().id === "block") stop();
    s.params[key] = value;
    if (key === "shifted") {
      s.params.shifted = Boolean(value);
      s.params.training = X.newTraining(s.params.shifted);
      s.params.history = 0;
    }
    if (unit().id === "predict") {
      s.params.draws = 0;
      s.params.counts = [0, 0, 0, 0];
      s.params.sampleHistory = null;
    }
    refresh(!["step", "history"].includes(key));
  });
  function pointer(event) {
    const plot = $("vector-svg");
    if (!plot) return;
    const point = plot.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const local = point.matrixTransform(plot.getScreenCTM().inverse()),
      p = session().params;
    p.x = Math.round(Math.max(-4, Math.min(4, (local.x - 220) / 43)) * 10) / 10;
    p.y = Math.round(Math.max(-4, Math.min(4, (202 - local.y) / 43)) * 10) / 10;
    refresh();
  }
  $("lesson").addEventListener("pointerdown", (event) => {
    if (
      unit().id !== "vectors" ||
      session().lesson.stage !== "explore" ||
      !event.target.closest("#vector-svg")
    )
      return;
    drag = true;
    const host = $("live-visual");
    host.setPointerCapture(event.pointerId);
    host.focus({ preventScroll: true });
    pointer(event);
    event.preventDefault();
  });
  $("lesson").addEventListener("pointermove", (event) => {
    if (drag) pointer(event);
  });
  for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
    $("lesson").addEventListener(name, () => {
      drag = false;
    });
  $("lesson").addEventListener("keydown", (event) => {
    if (event.target.id !== "live-visual" || unit().id !== "vectors") return;
    const p = session().params;
    if (
      !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)
    )
      return;
    event.preventDefault();
    const key = ["ArrowLeft", "ArrowRight"].includes(event.key) ? "x" : "y",
      sign = ["ArrowLeft", "ArrowDown"].includes(event.key) ? -1 : 1;
    p[key] =
      Math.round(Math.max(-4, Math.min(4, p[key] + sign * 0.1)) * 10) / 10;
    refresh();
  });
  function navigate() {
    stop();
    drag = false;
    const index = C.units.findIndex((u) => u.id === location.hash.slice(1));
    current = index < 0 ? 0 : index;
    $("course-nav").classList.remove("open");
    $("menu-toggle").setAttribute("aria-expanded", "false");
    render();
    window.scrollTo(0, 0);
    $("lesson").focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", navigate);
  $("menu-toggle").addEventListener("click", () => {
    const open = $("course-nav").classList.toggle("open");
    $("menu-toggle").setAttribute("aria-expanded", String(open));
  });
  $("chapters").addEventListener("click", (event) => {
    if (event.target.closest("a")?.hash === location.hash) {
      $("course-nav").classList.remove("open");
      $("menu-toggle").setAttribute("aria-expanded", "false");
    }
  });
  $("about-open").addEventListener("click", () => {
    stop();
    $("about").showModal();
  });
  $("about-close").addEventListener("click", () => $("about").close());
  $("about").addEventListener("close", () => $("about-open").focus());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
  });
  motion.addEventListener("change", () => {
    stop();
    if (unit().id === "block" && session().lesson.stage === "explore") {
      syncButtons();
      $("play-state").textContent = motion.matches
        ? "Reduced motion: use the step controls."
        : "Playback pauses between discrete stored states.";
    }
  });
  $("reading-list").innerHTML = V.sourceLinks(Object.keys(C.sources));
  $("glossary").innerHTML = [
    [
      "Parameters / activations",
      "Parameters are learned numbers reused across inputs. Activations are values computed for the current input.",
    ],
    [
      "Token / embedding",
      "A token ID indexes a vocabulary entry. Its embedding is a learned starting vector.",
    ],
    [
      "Logit / probability",
      "A logit is an unrestricted score. Softmax converts scores into normalized probabilities. Neither establishes truth.",
    ],
    [
      "Pretraining / fine-tuning",
      "Both change weights through learning. Fine-tuning adapts a pretrained model using selected data or objectives.",
    ],
    [
      "Cross entropy / perplexity",
      "Cross entropy is average negative log probability of the target. Perplexity is exp(loss in nats); comparisons need matching tokenization and data.",
    ],
    [
      "Backpropagation",
      "Apply the chain rule backward through a computation to calculate parameter gradients.",
    ],
    [
      "LoRA / distillation",
      "LoRA learns a low-rank parameter update. Distillation trains a student from teacher-provided signals, such as outputs or distributions.",
    ],
    [
      "Cache / retrieval",
      "A cache retains past computation. Retrieval selects external information for the context.",
    ],
    [
      "Agent / model",
      "An agent uses a model in an action-and-feedback loop, often with tools. Tool results enter the context; they do not automatically train the model.",
    ],
    [
      "Hallucination",
      "A fluent output that is false or unsupported. High model probability is not a calibrated truth probability.",
    ],
  ]
    .map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`)
    .join("");
  navigate();
})();
