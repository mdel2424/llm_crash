/* Presentation only: all numerical results come from model snapshots. */
(function (global) {
  "use strict";
  const M = global.LLM,
    X = global.Labs;
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const f = (n, digits = 2) => Number(n).toFixed(digits);
  const pct = (n) => f(n * 100, 1) + "%";
  const svg = (title, body, w = 440, h = 280) =>
    `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${body}</svg>`;
  const number = (value, label) =>
    `<div><div class="number-label">${label}</div><div class="big-number">${value}</div></div>`;
  function bars(labels, values, baseline) {
    return `${baseline ? '<div class="bar-legend"><span>Current</span><span class="baseline">Starting distribution</span></div>' : ""}${labels.map((label, i) => `<div class="measure"><span>${esc(label)}</span><div><div class="track"><div class="fill" style="width:${values[i] * 100}%"></div></div>${baseline ? `<div class="baseline-track"><i style="width:${baseline[i] * 100}%"></i></div>` : ""}</div><span class="percent">${pct(values[i])}</span></div>`).join("")}`;
  }
  function tokens(text, last) {
    const t = M.tokenize(text);
    return `<div class="tokens">${t.tokens.map((v, i) => `<span class="token ${last && i === t.tokens.length - 1 ? "new" : ""}">${esc(v)}<small>ID ${t.ids[i]}</small></span>`).join("")}</div>`;
  }
  function vector(g, interactive) {
    const px = (x) => 220 + x * 43,
      py = (y) => 202 - y * 43;
    const end = g.k,
      q = g.q,
      proj = g.projection;
    let grid = "";
    for (let i = -4; i <= 4; i++) {
      grid += `<path d="M${px(i)} 30V374 M48 ${py(i)}H392" stroke="${i === 0 ? "var(--axis)" : "var(--grid)"}" stroke-width="${i === 0 ? 1.4 : 1}"/>`;
      if (i !== 0 && Math.abs(i) % 2 === 0)
        grid += `<text x="${px(i)}" y="218" text-anchor="middle" font-size="13" fill="var(--text-muted)">${i}</text><text x="205" y="${py(i) + 3}" text-anchor="end" font-size="13" fill="var(--text-muted)">${i}</text>`;
    }
    return `<svg id="vector-svg" class="${interactive ? "vector-svg" : ""}" viewBox="0 0 440 400" role="img" aria-label="Vector plot with equal axis scales. q is [2,1], k is [${f(end[0], 1)},${f(end[1], 1)}]."><title>Dot product and projection</title><defs><marker id="arrow-q" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6" fill="var(--blue)"/></marker><marker id="arrow-k" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6" fill="var(--teal)"/></marker></defs>${grid}<path d="M220 202L${px(proj[0])} ${py(proj[1])}L${px(end[0])} ${py(end[1])}" stroke="var(--yellow)" stroke-width="2" stroke-dasharray="5 5" fill="none"/><path d="M220 202L${px(q[0])} ${py(q[1])}" stroke="var(--blue)" stroke-width="3" marker-end="url(#arrow-q)"/><path d="M220 202L${px(end[0])} ${py(end[1])}" stroke="var(--teal)" stroke-width="3" marker-end="url(#arrow-k)"/><text x="${px(q[0]) + 8}" y="${py(q[1]) + 20}" font-size="16" fill="var(--blue)">q [2, 1]</text><circle id="vector-point" cx="${px(end[0])}" cy="${py(end[1])}" r="11" fill="var(--teal)" stroke="var(--bg)" stroke-width="3"/><text x="${px(end[0]) + (end[0] > 2.8 ? -16 : 16)}" y="${py(end[1]) - 14}" text-anchor="${end[0] > 2.8 ? "end" : "start"}" font-size="16" fill="var(--teal)">k</text><text x="408" y="207" font-size="14" fill="var(--text-muted)">x</text><text x="228" y="28" font-size="14" fill="var(--text-muted)">y</text></svg><div class="vector-readout"><span>Dot product <strong>${f(g.dot)}</strong></span><span>Cosine <strong>${g.cosine === null ? "undefined" : f(g.cosine)}</strong></span></div>`;
  }
  function signed(values) {
    const bound = Math.max(1, ...values.map(Math.abs));
    return svg(
      "Twelve feature values; red negative, green positive. Common scale for this snapshot.",
      `<line x1="25" y1="132" x2="419" y2="132" stroke="var(--axis)"/>${values
        .map((v, i) => {
          const height = (Math.abs(v) / bound) * 85,
            x = 28 + i * 32;
          return `<rect x="${x}" y="${v >= 0 ? 132 - height : 132}" width="20" height="${height}" fill="${v < 0 ? "var(--red)" : "var(--green)"}"/><text x="${x + 10}" y="${v >= 0 ? 132 - height - 7 : 132 + height + 15}" text-anchor="middle" font-size="9" fill="var(--text)">${f(v, 1)}</text><text x="${x + 10}" y="249" text-anchor="middle" font-size="9" fill="var(--text-muted)">${i + 1}</text>`;
        })
        .join(
          "",
        )}<text x="220" y="273" text-anchor="middle" font-size="10" fill="var(--text-muted)">Feature coordinate · scale ±${f(bound)}</text>`,
    );
  }
  function learningCurve(history, selected) {
    const end = history.at(-1).step || 20,
      maxY = Math.max(4, ...history.flatMap((p) => [p.train, p.test])) * 1.06;
    const xp = (s) => 42 + (s / end) * 360,
      yp = (l) => 230 - (l / maxY) * 190;
    const path = (key) =>
      history
        .map((v, i) => `${i ? "L" : "M"}${xp(v.step)},${yp(v[key])}`)
        .join(" ");
    let grid = "";
    for (let i = 0; i < 5; i++) {
      const v = (maxY * i) / 4;
      grid += `<line x1="42" y1="${yp(v)}" x2="402" y2="${yp(v)}" stroke="var(--grid)"/><text x="33" y="${yp(v) + 4}" text-anchor="end" font-size="10" fill="var(--text-muted)">${f(v, 1)}</text>`;
    }
    return svg(
      "Training and held-out loss in nats by actual gradient step.",
      `${grid}<text x="42" y="19" font-size="11" fill="var(--text-muted)">Loss · nats per token</text><path d="${path("train")}" fill="none" stroke="var(--blue)" stroke-width="3"/><path d="${path("test")}" fill="none" stroke="var(--teal)" stroke-width="2.5" stroke-dasharray="6 4"/><line x1="${xp(selected.step)}" x2="${xp(selected.step)}" y1="34" y2="235" stroke="var(--yellow)" stroke-dasharray="3 4"/><circle cx="${xp(selected.step)}" cy="${yp(selected.train)}" r="5" fill="var(--blue)"/><circle cx="${xp(selected.step)}" cy="${yp(selected.test)}" r="5" fill="var(--teal)"/><text x="42" y="252" font-size="10" fill="var(--text-muted)">0</text><text x="402" y="252" text-anchor="end" font-size="10" fill="var(--text-muted)">${end}</text><text x="220" y="273" text-anchor="middle" font-size="10" fill="var(--text-muted)">Gradient steps</text>`,
    );
  }
  function intervals(data) {
    return svg(
      "95 percent Wilson confidence intervals on a 0 to 100 percent accuracy axis.",
      `<line x1="35" y1="228" x2="405" y2="228" stroke="var(--axis)"/>${[0, 0.25, 0.5, 0.75, 1].map((n) => `<text x="${35 + n * 370}" y="251" text-anchor="middle" font-size="10" fill="var(--text-muted)">${n * 100}%</text>`).join("")}${data
        .map((d, i) => {
          const y = 75 + i * 93;
          return `<text x="35" y="${y - 26}" font-size="12" fill="var(--text)">${d.label}</text><line x1="${35 + d.ci.lo * 370}" x2="${35 + d.ci.hi * 370}" y1="${y}" y2="${y}" stroke="${i ? "var(--blue)" : "var(--teal)"}" stroke-width="8" stroke-linecap="round"/><circle cx="${35 + d.ci.p * 370}" cy="${y}" r="6" fill="var(--bg)" stroke="var(--text)" stroke-width="2"/><text x="35" y="${y + 26}" font-size="10" fill="var(--text-muted)">${pct(d.ci.lo)} – ${pct(d.ci.hi)}</text>`;
        })
        .join("")}`,
    );
  }
  function mosaic(across) {
    return `<div class="patch-picture" role="img" aria-label="Illustrative landscape divided into ${across} rows and ${across} columns"><svg viewBox="0 0 224 224" aria-hidden="true"><rect width="224" height="224" fill="var(--surface)"/><circle cx="169" cy="55" r="22" fill="var(--yellow)"/><path d="M0 155L60 77L137 171L183 113L224 158V224H0Z" fill="var(--teal)" fill-opacity="0.06"/><path d="M0 194L72 158L124 187L224 157V224H0Z" fill="var(--teal)" fill-opacity="0.10"/><path d="M99 224L147 185L135 178L118 180L73 224Z" fill="var(--blue)" fill-opacity="0.08"/></svg><div class="patch-grid" style="--cell:${100 / across}%"></div></div>`;
  }
  function expertGrid(r) {
    return `<div class="expert-grid">${r.p
      .map((p, i) => {
        const selected = r.selected.find((v) => v.id === i);
        return `<div class="expert ${selected ? "selected" : ""}">E${i + 1}<span>${selected ? pct(selected.p) : "off"}</span></div>`;
      })
      .join("")}</div>`;
  }
  function preview(id) {
    switch (id) {
      case "overview":
        return {
          html:
            tokens("the cat sat on the") +
            '<div class="flow"><span>Token IDs</span><i>→</i><span>Same model</span><i>→</i><span>Next-token scores</span></div>',
          caption:
            "A token is a text piece with an ID. This toy tokenizer uses words and punctuation.",
        };
      case "vectors":
        return {
          html: vector(X.geometry([1, 1]), false),
          caption:
            "Starting state. The blue arrow stays fixed; the teal arrow will double.",
        };
      case "attention":
        return {
          html:
            '<div class="number-grid">' +
            number("2", "Position 1 · allowed") +
            number("8", "Position 2 · allowed") +
            '</div><div class="flow"><span>Equal match scores</span><i>→</i><span>Output ?</span></div><p class="small">Position 3: value 12 · masked (future)</p>',
          caption:
            "The score controls the weight. The value is what passes into the mixture.",
        };
      case "block":
        return {
          html: signed(X.trace("the cat sat on the", 1, true).states[1].vector),
          caption:
            "The incoming stream for the final token, before this block’s attention update.",
        };
      case "predict": {
        const d = X.distribution(1, 1);
        return {
          html: bars(d.labels, d.p),
          caption:
            "Starting probabilities at temperature 1. Scores: A = 2, B = 1, C = 0, D = −1.",
        };
      }
      case "training":
        return {
          html:
            number(
              f(M.loss(M.newTraining(), M.newTraining().train)) +
                " <small>nats</small>",
              "Starting training loss",
            ) +
            '<div class="flow"><span>Predict</span><i>→</i><span>Measure error</span><i>→</i><span>Adjust weights</span></div>',
          caption:
            "Loss measures how little probability the model assigned to the actual next token.",
        };
      case "alignment":
        return {
          html:
            '<div class="number-grid">' +
            number("0", "Preferred log ratio r⁺") +
            number("0", "Rejected log ratio r⁻") +
            "</div>" +
            number(f(M.preference(0, 0, 0.5).loss, 3), "Starting pair loss"),
          caption:
            "A ratio of 0 means the same log probability as the reference model for that response.",
        };
      case "reasoning":
        return {
          html:
            number("25<small>%</small>", "Assumed success per attempt") +
            '<div class="flow"><span>Attempt 1 ?</span><span>Attempt 2 ?</span><span>Attempt 3 ?</span><span>Attempt 4 ?</span></div>',
          caption:
            "Assume independent outcomes. No real model accuracy is being measured.",
        };
      case "experts":
        return {
          html: expertGrid(M.routeExperts([2, 1], 2)),
          caption:
            "Starting state: two active experts. Numbers are normalized gates, not accuracy scores.",
        };
      case "memory":
        return {
          html:
            number(
              f(M.cache(4096, 32, 8, 128, 2) / 2 ** 20, 0) +
                " <small>MiB</small>",
              "Starting KV cache · 4,096 tokens",
            ) + '<div class="flow"><span>Keys</span><span>Values</span></div>',
          caption:
            "32 layers × 8 KV heads × 128 features × 2 bytes; keys and values stored separately.",
        };
      case "multimodal":
        return {
          html:
            mosaic(14) +
            '<p class="equation-inline">14 columns × 14 rows = 196 patches</p>',
          caption: "Illustrative image. Starting patch side: 16 pixels.",
        };
      case "evaluation":
        return {
          html: intervals([
            { label: "7 / 10 correct · starting example", ci: M.wilson(7, 10) },
          ]),
          caption:
            "The dot is observed accuracy. The line is a nominal 95% Wilson interval.",
        };
    }
  }
  function experiment(id, v, d) {
    switch (id) {
      case "overview": {
        const last = v.prefixes[v.prefixIndex],
          order = d.model.probabilities
            .map((p, i) => ({ p, i }))
            .sort((a, b) => b.p - a.p)
            .slice(0, 5);
        return {
          html:
            tokens(last, v.prefixIndex > 0) +
            '<p class="small">Top 5 of 48 next-token probabilities</p>' +
            bars(
              order.map((x) => M.vocab[x.i]),
              order.map((x) => x.p),
            ),
          caption: `${d.model.tokens.length} tokens · ${v.prefixIndex} appended · fixed parameters. Unknown pieces share ID 0. ${d.model.truncated ? "Input limited to 20 tokens." : ""}`,
          observation: `The last token’s first feature changed from ${f(d.before.hidden.at(-1)[0], 4)} to ${f(d.model.hidden.at(-1)[0], 4)}. The model’s parameter sets are reused.`,
        };
      }
      case "vectors":
        return {
          html: vector(d, true),
          caption:
            "Drag the teal endpoint, or focus this plot and use arrow keys (0.1 per press). Inputs give the same control.",
          observation: `At k = [${f(d.k[0], 1)}, ${f(d.k[1], 1)}], q · k = ${f(d.dot)} and cosine = ${d.cosine === null ? "undefined" : f(d.cosine)}. Initially: dot = 3, cosine ≈ 0.95.`,
        };
      case "attention":
        return {
          html: `<table class="mini-table"><caption class="sr-only">Attention weights and contributions</caption><thead><tr><th>Position</th><th>Score</th><th>Weight</th><th>Value</th><th>Product</th></tr></thead><tbody>${d.weights.map((w, i) => `<tr class="${w === 0 ? "masked" : ""}"><td>${i + 1}${i === 2 ? " · future" : ""}</td><td>${Number.isFinite(d.scores[i]) ? f(d.scores[i]) : "masked"}</td><td>${pct(w)}</td><td>${d.values[i]}</td><td>${f(d.contributions[i])}</td></tr>`).join("")}</tbody></table>${number(f(d.result), "Sum of contributions → attention output")}`,
          caption:
            "Keys are [1,0], [0,1], [1,1]. Only positions 1 and 2 are available under the causal mask.",
          observation: `The weighted output is ${f(d.result)}. ${v.causal ? "The future position contributes exactly zero." : "The future position can now influence the result."}`,
        };
      case "block": {
        const s = d.states[v.step];
        return {
          html: `<p class="snapshot">${esc(s.name)}</p>` + signed(s.vector),
          caption: s.note,
          observation: `Snapshot ${v.step + 1} of ${d.states.length}. ${v.zero ? "With the attention update zeroed, the first residual result equals the position-encoded input." : "Restore the attention update to see how it changes the stream."}`,
        };
      }
      case "predict":
        return {
          html:
            bars(d.labels, d.p, d.baseline) +
            `<div class="vector-readout"><span>Retained <strong>${d.kept} / 4</strong></span><span>Entropy <strong>${f(d.entropy)} bits</strong></span></div>${v.draws ? `<p class="small">${v.draws} seeded draws: ${v.counts.map((n, i) => `${d.labels[i]} ${n}`).join(" · ")}</p>` : ""}`,
          caption:
            "Thick bars are the current probabilities. Thin teal bars keep the starting T = 1, top-p = 1 distribution visible.",
          observation: `A receives ${pct(d.p[0])}; the same logit is still 2. Top-p retains ${d.kept} possible outcomes.${v.draws ? " Sample counts are a separate observation, not the exact probabilities." : ""}`,
        };
      case "training":
        return {
          html:
            learningCurve(v.training.history, d.selected) +
            `<div class="bar-legend"><span>Training ${f(d.selected.train, 3)}</span><span class="baseline">Held-out ${f(d.selected.test, 3)}</span></div>`,
          caption: `${v.shifted ? "Conflicting held-out targets demonstrate a deliberate distribution shift." : "Both datasets are tiny teaching samples."} Chart values are actual loss after each gradient update.`,
          observation: `At step ${d.selected.step}, training loss is ${f(d.selected.train, 3)} and held-out loss is ${f(d.selected.test, 3)} nats. The initial training loss was ${f(v.training.history[0].train, 3)}.`,
        };
      case "alignment":
        return {
          html:
            '<div class="number-grid">' +
            number(f(d.margin), "Scaled gap β(r⁺ − r⁻)") +
            number(f(d.loss, 3), "DPO pair loss") +
            '</div><p class="small">Starting pair loss: ' +
            f(d.baseline, 3) +
            "</p>" +
            svg(
              "DPO loss as a function of the preference gap.",
              `<path d="${d.curve.map((v, i) => `${i ? "L" : "M"}${35 + (v.x + 4) * 46},${235 - v.y * 45}`).join(" ")}" fill="none" stroke="var(--blue)" stroke-width="3"/><line x1="35" y1="240" x2="403" y2="240" stroke="var(--axis)"/><circle cx="${35 + (v.chosen - v.rejected + 4) * 46}" cy="${235 - d.loss * 45}" r="6" fill="var(--yellow)"/><text x="35" y="264" font-size="10">−4</text><text x="219" y="264" text-anchor="middle" font-size="10">gap r⁺ − r⁻</text><text x="403" y="264" text-anchor="end" font-size="10">4</text><text x="35" y="25" font-size="11">Loss · vertical scale 0–5</text>`,
            ),
          caption:
            "The point is the current gap. The curve uses your β. A common shift of both ratios leaves the gap unchanged.",
          observation: `The relative gap is ${f(v.chosen - v.rejected)}. Pair loss ${f(d.loss, 3)} compares with ${f(d.baseline, 3)} at a zero gap.`,
        };
      case "reasoning":
        return {
          html:
            '<div class="number-grid">' +
            number(pct(d.independent), "Independent attempts") +
            number(pct(d.correlated), "Perfectly correlated") +
            "</div>" +
            bars(["At least 1"], [d.independent]) +
            `<p class="small">${v.attempts} attempts · assumed p = ${pct(v.success)}</p>`,
          caption:
            "These are two different assumptions about dependence, not upper and lower bounds for every real system.",
          observation: `At least one success: ${pct(d.independent)} if independent, ${pct(d.correlated)} if perfectly correlated. Neither number includes mistakes by a checker.`,
        };
      case "experts":
        return {
          html:
            expertGrid(d) +
            `<div class="vector-readout"><span>Selected <strong>${v.experts} / 8</strong></span><span>Gate sum <strong>${f(d.gateSum, 3)}</strong></span></div>`,
          caption:
            "The same eight experts remain available. Each selected gate scales that expert’s contribution in a full MoE.",
          observation: `${v.experts} expert paths are active. Their normalized gates sum to 1. Shared layers and routing are outside this count.`,
        };
      case "memory":
        return {
          html:
            number(
              f(d.mib, 0) + " <small>MiB</small>",
              "Uncompressed keys + values",
            ) +
            '<div class="number-grid">' +
            number(v.context.toLocaleString(), "Tokens") +
            number(v.heads, "KV heads") +
            '</div><p class="equation-inline">' +
            d.bytes.toLocaleString() +
            " bytes</p>",
          caption:
            "Fixed: 32 layers, head width 128, 2 bytes/element, batch 1. Starting cache: 512 MiB.",
          observation: `This cache occupies ${f(d.mib, 0)} MiB. Doubling context alone doubles stored key/value vectors; it does not double the model’s learned parameters.`,
        };
      case "multimodal":
        return {
          html:
            mosaic(d.across) +
            `<p class="equation-inline">${d.across} columns × ${d.across} rows = ${d.count.toLocaleString()} patches</p>`,
          caption: `${v.size} × ${v.size} pixels · ${v.patch} × ${v.patch} pixels per patch. ${d.patchFeatures} raw RGB values per patch before projection.`,
          observation: `${d.count.toLocaleString()} patches, compared with the starting 196. This count excludes special tokens, crops and resampling.`,
        };
      case "evaluation":
        return {
          html: intervals([
            { label: "Starting: 7 / 10", ci: d.base },
            { label: `Current: ${d.success} / ${v.n}`, ci: d.ci },
          ]),
          caption:
            "Same 0–100% scale. Interval widths measure sampling precision only under the assumptions.",
          observation: `Observed accuracy ${pct(d.ci.p)}; 95% Wilson interval ${pct(d.ci.lo)} to ${pct(d.ci.hi)}. Width ${f((d.ci.hi - d.ci.lo) * 100, 1)} percentage points.`,
        };
    }
  }
  function range(key, label, min, max, step, value, unit = "") {
    return `<div class="control-row"><label for="param-${key}">${label}<output data-output="${key}">${esc(value)}${unit}</output></label><input id="param-${key}" type="range" data-param="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></div>`;
  }
  function select(key, label, options, value) {
    return `<div class="control-row"><label for="param-${key}">${label}</label><select id="param-${key}" data-param="${key}">${options.map(([v, l]) => `<option value="${v}" ${String(value) === String(v) ? "selected" : ""}>${l}</option>`).join("")}</select></div>`;
  }
  function controls(id, v, d) {
    let html = "";
    switch (id) {
      case "overview":
        html = `<div class="control-row full"><label for="prompt-input">Try a different prompt</label><input id="prompt-input" type="text" maxlength="200" value="${esc(v.prefixes[0])}"><button class="wide" data-action="prompt">Use this prompt</button></div><div class="button-row"><button data-action="append">Append a sampled token</button><button data-action="rewind">Previous prefix</button></div><p class="small">Try known words: the, cat, dog, sat, on, mat, river, bank. Limit: 20 tokens.</p>`;
        break;
      case "vectors":
        html =
          range("x", "Key x", -4, 4, 0.1, v.x) +
          range("y", "Key y", -4, 4, 0.1, v.y) +
          '<div class="button-row"><button data-action="perpendicular">Make perpendicular</button><button data-action="zero-vector">Zero vector</button></div>';
        break;
      case "attention":
        html =
          range("qx", "Query x", -3, 3, 0.1, v.qx) +
          range("qy", "Query y", -3, 3, 0.1, v.qy) +
          range("future", "Future value", 0, 20, 1, v.future) +
          `<label class="checkbox-label"><input type="checkbox" data-param="causal" id="param-causal" ${v.causal ? "checked" : ""}>Keep the causal mask</label>`;
        break;
      case "block":
        html =
          select(
            "layers",
            "Number of layers",
            [
              [1, "1 layer"],
              [2, "2 layers"],
              [3, "3 layers"],
            ],
            v.layers,
          ) +
          `<label class="checkbox-label"><input type="checkbox" data-param="zero" id="param-zero" ${v.zero ? "checked" : ""}>Set attention updates to zero</label>` +
          range(
            "step",
            "Inspect a stored snapshot",
            0,
            d.states.length - 1,
            1,
            v.step,
          ) +
          `<div class="button-row"><button data-action="back-step">← Previous</button><button data-action="next-step">Next →</button></div><div class="button-row"><button data-action="play" id="play-button">${v.playing ? "Pause" : "Play steps"}</button><button data-action="replay">Replay from start</button></div><p class="play-state" id="play-state">${matchMedia("(prefers-reduced-motion: reduce)").matches ? "Reduced motion: use the step controls." : "Playback pauses between discrete stored states."}</p>`;
        break;
      case "predict":
        html =
          range("temperature", "Temperature", 0.1, 2, 0.1, v.temperature) +
          range("cutoff", "Top-p", 0.1, 1, 0.05, v.cutoff) +
          '<div class="button-row"><button data-action="sample">Sample 100 draws</button><button data-action="sample-replay">Replay sample</button></div>';
        break;
      case "training":
        html =
          range("rate", "Learning rate", 0.1, 5, 0.1, v.rate) +
          select(
            "shifted",
            "Held-out distribution",
            [
              [0, "Similar tiny corpus"],
              [1, "Conflicting targets (shift)"],
            ],
            v.shifted ? 1 : 0,
          ) +
          range(
            "history",
            "Inspect an actual step",
            0,
            v.training.step,
            1,
            v.history,
          ) +
          `<div class="button-row"><button data-action="train">Train 20 more steps</button><button data-action="restart-training">Restart training</button></div><p class="small">Changing the dataset restarts this experiment. Maximum: 200 steps.</p>`;
        break;
      case "alignment":
        html =
          range("chosen", "Preferred log ratio r⁺", -2, 2, 0.1, v.chosen) +
          range("rejected", "Rejected log ratio r⁻", -2, 2, 0.1, v.rejected) +
          range("beta", "β (margin scale)", 0.1, 1, 0.1, v.beta) +
          '<div class="button-row"><button data-action="shift-pair">Compare (1,0) → (2,1)</button></div>';
        break;
      case "reasoning":
        html =
          range("attempts", "Number of attempts", 1, 12, 1, v.attempts) +
          range(
            "success",
            "Per-attempt success probability",
            0,
            1,
            0.05,
            v.success,
          );
        break;
      case "experts":
        html =
          range("angle", "Input direction (degrees)", 0, 360, 1, v.angle) +
          range("experts", "Active experts k", 1, 8, 1, v.experts);
        break;
      case "memory":
        html =
          range("context", "Context tokens", 1024, 32768, 1024, v.context) +
          select(
            "heads",
            "KV heads",
            [
              [1, "1 KV head"],
              [2, "2 KV heads"],
              [4, "4 KV heads"],
              [8, "8 KV heads"],
              [16, "16 KV heads"],
              [32, "32 KV heads"],
            ],
            v.heads,
          );
        break;
      case "multimodal":
        html =
          select(
            "size",
            "Image resolution",
            [
              [224, "224 × 224 pixels"],
              [448, "448 × 448 pixels"],
            ],
            v.size,
          ) +
          select(
            "patch",
            "Patch dimensions",
            [
              [8, "8 × 8 pixels"],
              [16, "16 × 16 pixels"],
              [32, "32 × 32 pixels"],
            ],
            v.patch,
          );
        break;
      case "evaluation":
        html =
          select(
            "n",
            "Independent test questions",
            [
              [10, "10 questions"],
              [100, "100 questions"],
              [1000, "1,000 questions"],
              [10000, "10,000 questions"],
            ],
            v.n,
          ) +
          range("accuracy", "Observed accuracy (%)", 0, 100, 10, v.accuracy);
        break;
    }
    return `<div class="control-group">${html}</div>`;
  }
  function sourceLinks(ids) {
    return ids
      .map((id) => {
        const s = global.Course.sources[id];
        return `<div class="source-entry"><a href="${s[1]}" target="_blank" rel="noopener noreferrer">${s[0]} ↗</a><p>${s[2]}</p></div>`;
      })
      .join("");
  }
  global.View = { esc, f, pct, preview, experiment, controls, sourceLinks };
})(window);
