/* One canvas. Ground first, then ONE depth-sorted pass for every footprint,
 * then overlays and labels in CSS pixels with the DPR transform retained.
 * All animated quantities come from Sim or LLM; scenery is deterministic.
 */
(function (global) {
  'use strict';
  var I = global.Iso,
    W = global.World,
    S = global.Sim,
    L = global.LLM,
    showLabels = true,
    ctx,
    labHits = [],
    mapHits = [];
  var colors = {
    ink: '#36513d',
    muted: '#91a084',
    line: '#dde6d3',
    green: '#72945b',
    blue: '#83aebf',
    purple: '#ab9aca',
    gold: '#d2b174',
    paper: '#f6f7f2'
  };
  function text(value, x, y, size, color, align, family) {
    ctx.fillStyle = color || colors.ink;
    ctx.font = (size || 11) + 'px ' + (family || '"Segoe UI", Arial, sans-serif');
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(value), x, y);
  }
  function roundRect(x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), Math.max(0, r));
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  function line(x1, y1, x2, y2, color, width, dash) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color || colors.line;
    ctx.lineWidth = width || 1;
    ctx.setLineDash(dash || []);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function dot(x, y, r, c) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function arrow(x1, y1, x2, y2, c, width) {
    line(x1, y1, x2, y2, c, width || 2);
    var a = Math.atan2(y2 - y1, x2 - x1),
      s = 7;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - s * Math.cos(a - 0.45), y2 - s * Math.sin(a - 0.45));
    ctx.lineTo(x2 - s * Math.cos(a + 0.45), y2 - s * Math.sin(a + 0.45));
    ctx.closePath();
    ctx.fill();
  }
  function worldLine(points, c, width) {
    ctx.strokeStyle = c;
    ctx.lineWidth = width || 1;
    I.polyLine(
      ctx,
      points.map(function (p) {
        return I.project(p[0], p[1], p[2] || 0);
      }),
      false
    );
  }
  function box(x, y, z, w, d, h, color, extra) {
    var o = { x: x, y: y, z: z, w: w, d: d, h: h, color: color, edge: '#68745635' };
    if (extra)
      Object.keys(extra).forEach(function (k) {
        o[k] = extra[k];
      });
    I.box(ctx, o);
  }
  function cyl(x, y, z, r, h, color) {
    I.cylinder(ctx, { x: x, y: y, z: z, r: r, h: h, color: color, edge: '#67705638' });
  }
  function base(d, w, h) {
    box(d.x - w / 2, d.y - h / 2, 0, w, h, 0.18, I.mix(d.color, '#f4f5ed', 0.64));
  }
  function roofLabel(d, label, z) {
    var p = I.project(d.x, d.y, z);
    text(label, p.x, p.y, 15, I.shade(d.color, 0.65), 'center', 'Georgia, serif');
  }
  function landmark(d) {
    var x = d.x,
      y = d.y,
      c = d.color,
      m = S.state.model,
      v = m.hidden.length ? m.hidden[m.hidden.length - 1] : [];
    base(d, 3.7, 2.8);
    if (d.id === 'tokenize') {
      box(x - 1.3, y - 0.7, 0.2, 2.6, 1.4, 1.1, c, { panels: { cols: 4, rows: 2, band: 1 } });
      box(x - 1.45, y - 0.85, 1.3, 2.9, 1.7, 0.12, '#e5eddb');
      for (var t = 0; t < Math.min(m.tokens.length, 8); t++) {
        var yy = y + 1.2 + t * 0.43;
        box(x - 0.32, yy, 0.2, 0.64, 0.34, 0.21, t % 2 ? '#c7dabc' : '#e2e8c6');
        var p = I.project(x, yy + 0.15, 0.5);
        text(m.ids[t], p.x, p.y, 7, '#78966b', 'center');
      }
      roofLabel(d, 't₁  t₂  t₃', 1.62);
    } else if (d.id === 'embed') {
      box(x - 1.4, y - 0.8, 0.2, 2.8, 1.6, 2.7, '#bfd0d8', {
        windows: { cols: 5, rows: 4, color: '#6b9bb0', dark: '#9cbccd' }
      });
      for (var j = 0; j < 3; j++) box(x - 1.55, y - 0.95, 0.8 + j * 0.7, 3.1, 1.9, 0.12, '#e5edf0');
      box(x - 0.8, y - 0.6, 2.9, 1.6, 1.2, 0.24, '#9fbacb');
      roofLabel(d, 'E', 3.5);
    } else if (d.id === 'position') {
      box(x - 1.5, y - 0.85, 0.2, 3, 1.7, 0.65, '#bfd1b4');
      for (var w = 0; w < 3; w++) {
        var pts = [];
        for (var n = 0; n <= 36; n++)
          pts.push([
            x - 1.35 + n * 0.075,
            y - 0.55 + w * 0.55,
            1.25 + Math.sin((n / 36) * Math.PI * 3 + w) * 0.35
          ]);
        worldLine(pts, w % 2 ? '#83a993' : '#afbf91', 3);
      }
      roofLabel(d, 'sin + cos', 2.2);
    } else if (d.id === 'norm') {
      for (var k = 0; k < 4; k++) {
        var h = m.normalized
          ? Math.min(2.6, 0.8 + Math.abs(m.normalized[m.normalized.length - 1][k]))
          : 1.55;
        cyl(x - 1 + k * 0.67, y, 0.2, 0.27, h, c);
        cyl(x - 1 + k * 0.67, y, h + 0.2, 0.32, 0.08, '#e3edf1');
      }
      roofLabel(d, 'μ = 0', 3.3);
    } else if (d.id === 'attention') {
      for (var a = 0; a < 3; a++) {
        var bx = x - 1.3 + a * 1.05,
          by = y + 0.3 - a * 0.33;
        box(bx - 0.3, by - 0.3, 0.2, 0.7, 0.7, 2.4 + a * 0.55, I.mix(c, '#eeebf4', a * 0.15));
        box(bx - 0.41, by - 0.41, 2.6 + a * 0.55, 0.92, 0.92, 0.13, '#d8cfE6');
        var pt = I.project(bx, by, 3.15 + a * 0.55);
        text(['Q', 'K', 'V'][a], pt.x, pt.y, 20, '#8e79a9', 'center', 'Georgia');
      }
      for (var z = 0; z < 3; z++)
        worldLine(
          [
            [x - 1.8, y + 0.7, 0.5 + z * 0.65],
            [x + 1.5, y + 0.7, 0.5 + z * 0.65]
          ],
          '#b9aad3',
          1.5
        );
    } else if (d.id === 'residual') {
      box(x - 1.25, y - 0.6, 0.2, 0.55, 1.2, 1.45, c);
      box(x + 0.7, y - 0.6, 0.2, 0.55, 1.2, 1.45, c);
      box(x - 1.4, y - 0.7, 1.65, 2.8, 1.4, 0.27, '#c3d6be');
      roofLabel(d, 'x + Δx', 2.7);
    } else if (d.id === 'ffn') {
      for (var row = 0; row < 3; row++) {
        var ncol = row === 1 ? 12 : 6;
        for (var f = 0; f < ncol; f++) {
          var h = 0.55;
          if (row === 1 && m.expanded && m.expanded.length)
            h += Math.min(2, Math.abs(m.expanded[m.expanded.length - 1][f * 2]));
          else if (v.length) h += Math.min(1.8, Math.abs(v[f * 2]));
          box(
            x - 1.4 + (f * 2.7) / ncol,
            y - 0.8 + row * 0.75,
            0.2,
            2.3 / ncol,
            0.35,
            h,
            row === 1 ? '#dcc28e' : '#c1c9a8'
          );
        }
      }
      roofLabel(d, '12 → 24 → 12', 3.9);
    } else if (d.id === 'logits') {
      box(x - 1.2, y - 0.9, 0.2, 2.4, 1.8, 1.9, '#d7b59e', {
        panels: { cols: 3, rows: 2, band: 1 }
      });
      box(x - 1.35, y - 1.05, 2.1, 2.7, 2.1, 0.18, '#e8d0b8');
      cyl(x, y, 2.28, 0.8, 0.9, '#dac1a4');
      cyl(x, y, 3.18, 0.86, 0.08, '#f1e2cb');
      roofLabel(d, 'z ∈ ℝ⁴⁸', 3.8);
    } else if (d.id === 'sample') {
      var ps = m.probabilities.length
        ? m.probabilities
            .slice()
            .sort(function (a, b) {
              return b - a;
            })
            .slice(0, 6)
        : [0, 0, 0, 0, 0, 0];
      for (var b = 0; b < 6; b++)
        box(
          x - 1.35 + b * 0.46,
          y - 0.45,
          0.2,
          0.32,
          0.9,
          0.3 + ps[b] * 7,
          I.mix('#d0af6f', '#e9d9b2', b * 0.12)
        );
      roofLabel(d, 'p(next)', 3.3);
    }
  }
  function tree(o) {
    cyl(o.x, o.y, 0, 0.09, 0.7, '#b4c3a2');
    cyl(o.x, o.y, 0.7, 0.39, 0.65, o.c);
    cyl(o.x, o.y, 1.35, 0.25, 0.32, I.mix(o.c, '#f2f5e3', 0.2));
  }
  function van(p) {
    var m = S.state.model,
      hx = p.dx,
      hy = p.dy,
      px = -hy,
      py = hx;
    ctx.fillStyle = '#52634920';
    I.disc(ctx, p.x, p.y, 0, 0.83);
    for (var a = -1; a <= 1; a += 2)
      for (var b = -1; b <= 1; b += 2) {
        var wp = I.project(
          p.x + hx * a * 0.53 + px * b * 0.5,
          p.y + hy * a * 0.53 + py * b * 0.5,
          0.17
        );
        dot(wp.x, wp.y, 4.1, '#596455');
        dot(wp.x, wp.y, 1.5, '#abb599');
      }
    I.orientedBox(ctx, {
      x: p.x,
      y: p.y,
      z: 0.2,
      hx: hx,
      hy: hy,
      len: 1.9,
      wid: 0.93,
      h: 0.35,
      color: '#e1c990'
    });
    I.orientedBox(ctx, {
      x: p.x + hx * 0.65,
      y: p.y + hy * 0.65,
      z: 0.55,
      hx: hx,
      hy: hy,
      len: 0.57,
      wid: 0.91,
      h: 0.6,
      color: '#7ba48c'
    });
    I.orientedBox(ctx, {
      x: p.x + hx * 0.69,
      y: p.y + hy * 0.69,
      z: 1.15,
      hx: hx,
      hy: hy,
      len: 0.36,
      wid: 0.73,
      h: 0.03,
      color: '#c9ddd8'
    });
    var v = m.hidden.length ? m.hidden[m.hidden.length - 1] : null;
    var vectorScale = v ? Math.max(1, Math.max.apply(null, v.map(Math.abs))) : 1;
    if (v)
      for (var i = 0; i < 12; i++) {
        var off = -0.65 + (i % 6) * 0.2,
          across = i < 6 ? -0.24 : 0.24;
        I.orientedBox(ctx, {
          x: p.x + hx * off + px * across,
          y: p.y + hy * off + py * across,
          z: 0.55,
          hx: hx,
          hy: hy,
          len: 0.13,
          wid: 0.28,
          h: 0.05 + (Math.abs(v[i]) / vectorScale) * 0.66,
          color: v[i] >= 0 ? '#d6b265' : '#87b1c5'
        });
      }
    else
      for (var t = 0; t < Math.min(5, m.ids.length); t++) {
        I.orientedBox(ctx, {
          x: p.x + hx * (-0.65 + t * 0.2),
          y: p.y + hy * (-0.65 + t * 0.2),
          z: 0.55,
          hx: hx,
          hy: hy,
          len: 0.16,
          wid: 0.7,
          h: 0.17 + (m.ids[t] / 48) * 0.38,
          color: '#afc798'
        });
      }
  }
  var props = [
    { x: 3, y: 15, c: '#b9cdb0' },
    { x: 5, y: 13, c: '#c2d1ae' },
    { x: 7, y: 10, c: '#c4d2b2' },
    { x: 8, y: 14, c: '#acC6ac' },
    { x: 16, y: 25.8, c: '#bbcfaa' },
    { x: 23, y: 26, c: '#c3d4b4' },
    { x: 30.6, y: 10, c: '#aec7ad' },
    { x: 32, y: 12, c: '#bfd0b1' },
    { x: 21, y: 7, c: '#b6cba9' },
    { x: 17, y: 7, c: '#c6d2b5' },
    { x: 3, y: 25, c: '#b8cfae' },
    { x: 9, y: 26.5, c: '#c3d4b8' }
  ];
  function road(route, name) {
    for (var i = 0; i < route.segs.length; i++) {
      var s = route.segs[i];
      ctx.fillStyle = name === 'again' ? '#e5eadb' : '#d4deca';
      I.ribbon(ctx, s.a.x, s.a.y, s.b.x, s.b.y, 1.55, 0);
      ctx.fillStyle = name === 'again' ? '#f1f4e9' : '#fdfcf3';
      I.ribbon(ctx, s.a.x, s.a.y, s.b.x, s.b.y, 1.32, 0.015);
      var p = I.project(s.a.x, s.a.y, 0.02),
        q = I.project(s.b.x, s.b.y, 0.02);
      line(p.x, p.y, q.x, q.y, name === 'again' ? '#b4c4a1' : '#c3cba9', 0.85, [4, 6]);
    }
    for (var d = 3; d < route.total; d += 5) {
      var p = route.at(d),
        q = I.project(p.x, p.y, 0.035),
        end = I.project(p.x + p.dx * 0.33, p.y + p.dy * 0.33, 0.035);
      arrow(q.x, q.y, end.x, end.y, '#a8b99a', 0.6);
    }
  }
  function beams() {
    var m = S.state.model;
    if (!m.attention.length) return;
    var d = W.byId.attention,
      p = I.project(d.x, d.y, 3.8),
      row = m.attention[0][m.tokens.length - 1];
    for (var i = 0; i < row.length; i++) {
      var q = I.project(21.5 - i * 0.56, 16.4 + i * 0.24, 0.35);
      ctx.beginPath();
      ctx.moveTo(q.x, q.y);
      ctx.quadraticCurveTo((p.x + q.x) / 2, Math.min(p.y, q.y) - 30, p.x, p.y);
      ctx.strokeStyle = I.rgba('#a68ac3', 0.15 + row[i] * 0.75);
      ctx.lineWidth = 0.5 + row[i] * 5;
      ctx.stroke();
      dot(q.x, q.y, 2 + row[i] * 4, '#b5a2cd');
    }
  }
  function labels(cam, active, p) {
    if (!showLabels) return;
    var r = cam.viewport,
      used = [],
      ds = W.districts.slice();
    ds.sort(function (a, b) {
      return (a.id === active ? -1 : 0) - (b.id === active ? -1 : 0);
    });
    function plate(x, y, label, color, priority, district) {
      ctx.font = '10px "Segoe UI", Arial, sans-serif';
      var width = ctx.measureText(label).width + 20,
        height = 25,
        yy = y;
      for (var attempt = 0; attempt < 5; attempt++) {
        var collision = used.some(function (o) {
          return Math.abs(x - o.x) < (width + o.w) / 2 + 4 && Math.abs(yy - o.y) < 27;
        });
        if (!collision) break;
        yy -= 28;
      }
      if (
        x - width / 2 < r.x + 5 ||
        x + width / 2 > r.x + r.w - 5 ||
        yy < r.y + 5 ||
        yy + height > r.y + r.h
      )
        return;
      used.push({ x: x, y: yy, w: width });
      if (district)
        mapHits.push({ x: x - width / 2, y: yy - 12, w: width, h: height, id: district });
      line(x, y + 9, x, yy + 11, color, 1);
      roundRect(
        x - width / 2,
        yy - 12,
        width,
        height,
        5,
        priority ? '#fefdf5' : '#f9fbf2',
        priority ? color : '#dce5d2'
      );
      dot(x - width / 2 + 8, yy, 2, color);
      text(label, x + 3, yy, 9, priority ? '#3a5b43' : '#7c8c71', 'center');
    }
    ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
    var vp = I.project(p.x, p.y, 2.2);
    plate(
      vp.x * cam.scale + cam.ox,
      vp.y * cam.scale + cam.oy,
      cam.scale < 0.28
        ? '● token'
        : S.state.model.hidden.length
          ? '12 features on board'
          : 'Token IDs on board',
      '#8fa477',
      true
    );
    ds.forEach(function (d, i) {
      var pp = I.project(d.x, d.y + 1.55, 0);
      var label = cam.scale < 0.32 ? num(W.districts.indexOf(d) + 1) : d.name;
      plate(
        pp.x * cam.scale + cam.ox,
        pp.y * cam.scale + cam.oy,
        label,
        d.color,
        d.id === active,
        d.id
      );
    });
  }
  function num(n) {
    return n < 10 ? '0' + n : String(n);
  }
  function town(cam, clock, active, hover) {
    ctx.setTransform(
      cam.dpr * cam.scale,
      0,
      0,
      cam.dpr * cam.scale,
      cam.dpr * cam.ox,
      cam.dpr * cam.oy
    );
    // Small district plots keep the route's loop visible; their footprints have
    // no height and therefore belong under the sorted pass.
    W.districts.forEach(function (d) {
      ctx.fillStyle = I.rgba(d.color, d.id === active || d.id === hover ? 0.18 : 0.08);
      I.disc(ctx, d.x, d.y, 0, 2.3);
    });
    Object.keys(W.routes).forEach(function (k) {
      road(W.routes[k], k);
    });
    var mid = I.project(18.8, 16, 0);
    text('TRANSFORMER', mid.x, mid.y - 8, 12, '#9aab86', 'center');
    text(
      'repeat × ' + S.state.layers,
      mid.x,
      mid.y + 12,
      13,
      '#9aab86',
      'center',
      'Georgia, serif'
    );
    var ret = I.project(15, 8, 0);
    text('APPEND A TOKEN · PREDICT AGAIN', ret.x, ret.y - 22, 9, '#a3b392', 'center');
    var items = [],
      put = function (k, f, a) {
        items.push({ k: k, f: f, a: a });
      };
    W.districts.forEach(function (d) {
      put(d.x + d.y + 1.4, landmark, d);
    });
    props.forEach(function (o) {
      put(o.x + o.y, tree, o);
    });
    var p = S.vanPosition();
    put(p.x + p.y, van, p);
    items.sort(function (a, b) {
      return a.k - b.k;
    });
    items.forEach(function (o) {
      o.f(o.a);
    });
    beams();
    labels(cam, active, p);
  }
  function region(cam) {
    var r = cam.viewport;
    return { x: r.x + 14, y: r.y + 15, w: r.w - 28, h: r.h - 23 };
  }
  function grid(r) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    for (var x = r.x + 10; x < r.x + r.w; x += 24)
      for (var y = r.y + 10; y < r.y + r.h; y += 24) dot(x, y, 0.6, '#dfe6d6');
    ctx.restore();
  }
  function axes(r, xLabel, yLabel, xMax, yMax) {
    var mobile = r.w < 400,
      left = mobile ? 35 : 51,
      bottom = 38;
    var p = { x: r.x + left, y: r.y + 25, w: r.w - left - 18, h: Math.max(70, r.h - bottom - 30) };
    for (var i = 0; i <= 4; i++) {
      var yy = p.y + p.h - (i / 4) * p.h;
      line(p.x, yy, p.x + p.w, yy, '#dfe7d6', 1);
      text(((i / 4) * yMax).toFixed(yMax <= 4 ? 1 : 0), p.x - 11, yy, 9, '#91a283', 'right');
    }
    line(p.x, p.y, p.x, p.y + p.h, '#abbc9c');
    line(p.x, p.y + p.h, p.x + p.w, p.y + p.h, '#abbc9c');
    for (var j = 0; j <= 4; j++)
      text(Math.round((j / 4) * xMax), p.x + (j / 4) * p.w, p.y + p.h + 17, 9, '#91a283', 'center');
    text(xLabel, p.x + p.w / 2, p.y + p.h + 34, 9, '#8fa27f', 'center');
    text(yLabel, p.x, p.y - 15, 9, '#8fa27f');
    return p;
  }
  function curve(p, values, xMax, yMax, color, width) {
    ctx.beginPath();
    values.forEach(function (v, i) {
      var x = p.x + (v[0] / xMax) * p.w,
        y = p.y + p.h - (v[1] / yMax) * p.h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 2.5;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  function vectorScene(r) {
    var v = global.UI.vectorData(),
      unit = Math.min(r.w / 8.8, r.h / 7.3),
      cx = r.x + r.w / 2,
      cy = r.y + r.h / 2 - 10;
    for (var i = -3; i <= 3; i++) {
      line(cx - 3.5 * unit, cy + i * unit, cx + 3.5 * unit, cy + i * unit, '#e0e7d6');
      line(cx + i * unit, cy - 3 * unit, cx + i * unit, cy + 3 * unit, '#e0e7d6');
    }
    arrow(cx - 3.6 * unit, cy, cx + 3.6 * unit, cy, '#adbca0', 1);
    arrow(cx, cy + 3.1 * unit, cx, cy - 3.1 * unit, '#adbca0', 1);
    var qx = cx + v.q[0] * unit,
      qy = cy - v.q[1] * unit,
      kx = cx + v.k[0] * unit,
      ky = cy - v.k[1] * unit;
    var projection = v.dot / L.dot(v.q, v.q),
      px = cx + v.q[0] * projection * unit,
      py = cy - v.q[1] * projection * unit;
    line(kx, ky, px, py, '#a7b6c7', 1.5, [4, 4]);
    line(cx, cy, px, py, '#cbb279', 5);
    arrow(cx, cy, qx, qy, '#829ec0', 3);
    arrow(cx, cy, kx, ky, '#74a084', 3);
    dot(cx, cy, 3, '#a3ae95');
    text('q = [2, 1]', qx + 8, qy + 17, 11, '#7c96b4');
    text(
      'k = [' + v.k[0].toFixed(1) + ', ' + v.k[1].toFixed(1) + ']',
      kx,
      ky - 16,
      11,
      '#648b72',
      'center'
    );
    text('0', cx - 9, cy + 13, 9, '#a0ac91');
    text(
      'q · k = ' + v.dot.toFixed(2),
      cx,
      r.y + r.h - 10,
      r.w < 400 ? 18 : 23,
      '#628253',
      'center',
      'Georgia, serif'
    );
  }
  function attentionScene(r) {
    var U = global.UI,
      m = U.preview(),
      n = m.tokens.length,
      query = U.query(),
      a = m.attention[U.head()],
      compact = r.h < 240,
      cell = Math.max(2, Math.min((r.w - 90) / n, (r.h - (compact ? 38 : 85)) / n, 70)),
      size = n * cell,
      x = r.x + (r.w - size) / 2 + 17,
      y = r.y + (r.h - size) / 2 + 3;
    text(
      compact ? 'KEYS' : 'KEYS · READING INFORMATION FROM',
      x + size / 2,
      y - (compact ? 25 : 38),
      8,
      '#9a8dac',
      'center'
    );
    for (var j = 0; j < n; j++)
      text(
        cell < 30 ? String(j) : m.tokens[j].slice(0, 7),
        x + j * cell + cell / 2,
        y - 17,
        Math.max(6, Math.min(10, cell / 4)),
        '#929480',
        'center'
      );
    for (var i = 0; i < n; i++) {
      text(
        cell < 30 ? String(i) : m.tokens[i].slice(0, 8),
        x - 12,
        y + i * cell + cell / 2,
        Math.max(7, Math.min(11, cell / 4)),
        i === query ? '#746087' : '#9a9f90',
        'right'
      );
      for (var k = 0; k < n; k++) {
        var px = x + k * cell,
          py = y + i * cell,
          masked = m.causal && k > i;
        roundRect(
          px + 2,
          py + 2,
          Math.max(1, cell - 4),
          Math.max(1, cell - 4),
          Math.min(5, cell / 8),
          masked ? '#ecf0e6' : I.mix('#f1edf6', '#9f8bbc', a[i][k]),
          i === query ? '#b3a0c8' : null
        );
        if (cell >= 18)
          text(
            masked ? '—' : a[i][k].toFixed(2),
            px + cell / 2,
            py + cell / 2,
            cell < 30 ? 7 : 9,
            masked ? '#c0c8b5' : '#726381',
            'center'
          );
      }
      labHits.push({ x: x - 60, y: y + i * cell, w: size + 60, h: cell, query: i });
    }
    text('QUERY →', x - 14, y - (compact ? 25 : 38), 8, '#9a8dac', 'right');
    if (!compact)
      text(
        m.causal
          ? 'The future is masked. Each visible row sums to 1.'
          : 'Mask off: future tokens can leak into predictions.',
        x + size / 2,
        y + size + 25,
        9,
        '#96a187',
        'center'
      );
  }
  function predictScene(r) {
    var U = global.UI,
      m = U.preview(),
      lab = U.lab,
      order = m.probabilities
        .map(function (p, i) {
          return { p: p, id: i };
        })
        .sort(function (a, b) {
          return b.p - a.p;
        })
        .slice(0, r.h < 230 ? 5 : 8),
      max = Math.max(0.2, order[0].p),
      left = r.x + 45,
      w = r.w - 85,
      top = r.y + 20,
      height = r.h - 80,
      row = height / order.length;
    text('PROBABILITY OF THE NEXT TOKEN', left, top - 10, 9, '#889d74');
    order.forEach(function (o, i) {
      var y = top + 16 + i * row;
      var label = L.vocab[o.id];
      text(label, left - 9, y + row * 0.24, 10, '#7f9070', 'right');
      roundRect(left, y, w, row * 0.48, 3, '#e9eedf');
      roundRect(
        left,
        y,
        Math.max(1, (w * o.p) / max),
        row * 0.48,
        3,
        i === 0 ? '#9cba7d' : '#c9d9b2'
      );
      text(
        (o.p * 100).toFixed(1) + '%',
        left + Math.max(1, (w * o.p) / max) + 7,
        y + row * 0.24,
        9,
        '#7b9367'
      );
      if (lab.draws) {
        dot(left + (w * lab.sampleCounts[o.id]) / lab.draws / max, y + row * 0.7, 3, '#c2a169');
      }
    });
    text(
      'softmax(logits / temperature) → top-p → sample',
      r.x + r.w / 2,
      r.y + r.h - 25,
      r.w < 400 ? 11 : 16,
      '#7f9970',
      'center',
      'Georgia, serif'
    );
    if (lab.draws)
      text(
        '● Gold dots: observed frequency in ' + lab.draws + ' draws',
        r.x + r.w / 2,
        r.y + r.h - 7,
        9,
        '#b49d73',
        'center'
      );
  }
  function trainingScene(r) {
    var t = global.UI.training(),
      hist = t.history,
      xMax = Math.max(100, t.step),
      p = axes(r, 'gradient updates', 'cross entropy · nats', xMax, 4.0);
    curve(
      p,
      hist.map(function (v) {
        return [v.step, v.train];
      }),
      xMax,
      4.0,
      '#87a96a',
      2.5
    );
    curve(
      p,
      hist.map(function (v) {
        return [v.step, v.test];
      }),
      xMax,
      4.0,
      '#c9a779',
      2.5
    );
    var last = hist[hist.length - 1];
    dot(p.x + (last.step / xMax) * p.w, p.y + p.h - (last.train / 4.0) * p.h, 4, '#87a96a');
    dot(p.x + (last.step / xMax) * p.w, p.y + p.h - (last.test / 4.0) * p.h, 4, '#c9a779');
    text('● Training', p.x + p.w - 120, p.y + 7, 10, '#87a96a');
    text('● Held out', p.x + p.w - 120, p.y + 24, 10, '#b7976c');
    if (!t.step) {
      text(
        'The first step is yours.',
        p.x + p.w / 2,
        p.y + p.h * 0.5,
        21,
        '#8a9f76',
        'center',
        'Georgia, serif'
      );
      text(
        'Press “Train 20 steps” below.',
        p.x + p.w / 2,
        p.y + p.h * 0.5 + 25,
        11,
        '#a3b193',
        'center'
      );
    }
  }
  function alignmentScene(r) {
    var lab = global.UI.lab,
      p = axes(r, 'chosen − rejected log ratio', 'DPO loss', 12, Math.max(4, lab.beta * 6 + 0.2)),
      vals = [];
    for (var i = 0; i <= 100; i++) {
      var x = (i / 100) * 12 - 6;
      vals.push([x + 6, L.preference(x, 0, lab.beta).loss]);
    }
    var ymax = Math.max(4, lab.beta * 6 + 0.2);
    curve(p, vals, 12, ymax, '#a494bc');
    var gap = lab.chosen - lab.rejected,
      x = (gap + 6) / 12,
      y = L.preference(lab.chosen, lab.rejected, lab.beta).loss;
    // Relabel the horizontal axis as a signed margin; extremes outside this
    // window remain visible as a clamped marker with the true numeric label.
    ctx.fillStyle = colors.paper;
    ctx.fillRect(p.x - 12, p.y + p.h + 5, p.w + 30, 20);
    for (var j = 0; j <= 4; j++)
      text(
        ((j / 4) * 12 - 6).toFixed(1),
        p.x + (j / 4) * p.w,
        p.y + p.h + 17,
        9,
        '#91a283',
        'center'
      );
    var xx = p.x + Math.max(0, Math.min(1, x)) * p.w,
      yy = p.y + p.h - Math.min(y / ymax, 1) * p.h;
    line(xx, p.y + p.h, xx, yy, '#c4b7d6', 1, [4, 5]);
    dot(xx, yy, 6, '#9c89b6');
    text(
      'loss = ' + y.toFixed(3),
      Math.max(p.x + 65, Math.min(p.x + p.w - 70, xx)),
      Math.max(p.y + 15, yy - 22),
      15,
      '#9981b0',
      'center',
      'Georgia, serif'
    );
  }
  function reasoningScene(r) {
    var lab = global.UI.lab,
      p = axes(r, 'independent attempts', 'chance of ≥1 success · %', 16, 100),
      vals = [];
    for (var i = 1; i <= 16; i++) vals.push([i, (1 - Math.pow(1 - lab.success, i)) * 100]);
    curve(p, vals, 16, 100, '#81a866');
    line(
      p.x,
      p.y + p.h - lab.success * p.h,
      p.x + p.w,
      p.y + p.h - lab.success * p.h,
      '#c9b186',
      1.5,
      [5, 5]
    );
    var x = p.x + (lab.attempts / 16) * p.w,
      y = p.y + p.h - Math.min(1, 1 - Math.pow(1 - lab.success, lab.attempts)) * p.h;
    line(x, p.y + p.h, x, y, '#bbcda7', 1, [4, 5]);
    dot(x, y, 6, '#779d5d');
    text('independent + perfect checking', p.x + 8, p.y + 15, 9, '#749360');
    text(
      'perfectly correlated attempts',
      p.x + 8,
      p.y + p.h - lab.success * p.h + 17,
      9,
      '#ad946d'
    );
  }
  function expertsScene(r) {
    var U = global.UI,
      routing = U.expertData(),
      selected = {},
      compact = r.h < 270,
      cx = r.x + r.w / 2,
      sourceY = r.y + (compact ? 18 : 35),
      gap = r.w / 8,
      boxW = Math.min(49, gap - 8),
      expertY = r.y + r.h * (compact ? 0.43 : 0.56),
      expertH = compact ? 32 : 49,
      outputY = compact ? r.y + r.h - 25 : expertY + 91;
    routing.selected.forEach(function (v) {
      selected[v.id] = v.p;
    });
    roundRect(
      cx - 42,
      sourceY - (compact ? 15 : 20),
      84,
      compact ? 30 : 40,
      8,
      '#edf2e4',
      '#c7d7b6'
    );
    text('input token', cx, sourceY, 11, '#849773', 'center');
    if (!compact)
      text(
        '8 router scores → top ' + U.lab.experts,
        cx,
        sourceY + 46,
        12,
        '#a08bb7',
        'center',
        'Georgia, serif'
      );
    for (var i = 0; i < 8; i++) {
      var x = r.x + gap * (i + 0.5),
        sel = selected[i] != null,
        startY = sourceY + (compact ? 18 : 65);
      ctx.beginPath();
      ctx.moveTo(cx, startY);
      ctx.bezierCurveTo(cx, (startY + expertY) / 2, x, (startY + expertY) / 2, x, expertY);
      ctx.strokeStyle = sel ? '#a0bb87' : '#dfe6d5';
      ctx.lineWidth = sel ? 1 + selected[i] * 6 : 1;
      ctx.stroke();
      roundRect(
        x - boxW / 2,
        expertY,
        boxW,
        expertH,
        6,
        sel ? '#dfebcd' : '#eef1e8',
        sel ? '#a9c58e' : '#dfe5d5'
      );
      text(
        'E' + (i + 1),
        x,
        expertY + (compact ? 10 : 19),
        compact ? 10 : 12,
        sel ? '#6e8d56' : '#b4bea8',
        'center'
      );
      text(
        (routing.p[i] * 100).toFixed(0) + '%',
        x,
        expertY + (compact ? 24 : 36),
        8,
        sel ? '#8fa774' : '#bdc6b2',
        'center'
      );
      if (sel) {
        line(x, expertY + expertH, cx, outputY, '#acc495', 1.5);
        dot(x, expertY - 3, 3, '#87a86e');
      }
    }
    roundRect(cx - 65, outputY, 130, compact ? 22 : 30, 6, '#edf2e4', '#d9e3cd');
    text('weighted expert sum', cx, outputY + (compact ? 11 : 16), 10, '#81956b', 'center');
  }
  function memoryScene(r) {
    var U = global.UI,
      lab = U.lab;
    if (lab.retrieval) {
      var docs = L.retrieve(lab.query),
        max = Math.max(0.2, docs[0].score),
        w = Math.min(380, r.w - 24),
        x = r.x + (r.w - w) / 2,
        row = Math.min(66, (r.h - 38) / 4);
      text('LOCAL NOTES · SORTED BY SIMILARITY', x, r.y + 5, 9, '#859d71');
      docs.forEach(function (d, i) {
        var y = r.y + 25 + i * row;
        roundRect(x, y, w, row - 9, 6, i === 0 && d.score > 0 ? '#e7efd9' : '#f2f5eb', '#dce5d1');
        text(num(i + 1), x + 14, y + (row - 9) / 2, 10, '#9cae8b');
        text(d.title, x + 41, y + (row - 9) / 2, Math.min(12, r.w / 30), '#799566');
        text(d.score.toFixed(3), x + w - 14, y + (row - 9) / 2, 10, '#a2b38e', 'right');
        line(x + 41, y + row - 15, x + 41 + ((w - 85) * d.score) / max, y + row - 15, '#adc68f', 2);
      });
      return;
    }
    var p = axes(r, 'context tokens', 'KV storage · GiB', 32768, 16),
      vals = [];
    for (var n = 0; n <= 32768; n += 1024)
      vals.push([n, L.cache(n, 32, lab.kvHeads, 128, 2) / 1073741824]);
    curve(p, vals, 32768, 16, '#8aa9bd');
    var mem = L.cache(lab.context, 32, lab.kvHeads, 128, 2) / 1073741824,
      x = p.x + (lab.context / 32768) * p.w,
      y = p.y + p.h - (mem / 16) * p.h;
    line(x, p.y + p.h, x, y, '#aac2cc', 1, [4, 4]);
    dot(x, y, 6, '#87aabb');
    text(
      mem.toFixed(2) + ' GiB',
      Math.max(p.x + 48, Math.min(x, p.x + p.w - 50)),
      y - 20,
      20,
      '#7d9bae',
      'center',
      'Georgia, serif'
    );
    text('32 layers · ' + lab.kvHeads + ' KV heads · FP16', p.x + 8, p.y + 13, 10, '#9bb0b4');
  }
  function patchScene(r) {
    var lab = global.UI.lab,
      n = lab.resolution / lab.patch,
      size = Math.min(r.w - 70, r.h - 60, 330),
      x = r.x + (r.w - size) / 2,
      y = r.y + (r.h - size) / 2 - 5,
      cell = size / n;
    roundRect(x - 8, y - 8, size + 16, size + 16, 9, '#fafbf5', '#dce5d1');
    for (var i = 0; i < n; i++)
      for (var j = 0; j < n; j++) {
        var u = j / n,
          v = i / n;
        var ridge = 0.58 + 0.1 * Math.sin(u * 5),
          hill = 0.6 + 0.12 * Math.cos(u * 7 + 1),
          lake = v > 0.76;
        var col = v < ridge ? '#d1e0d4' : v < hill ? '#adc5a5' : '#8eaF91';
        if (lake) col = '#aec8d0';
        if ((u - 0.7) * (u - 0.7) + (v - 0.25) * (v - 0.25) < 0.007) col = '#e1c992';
        if (v > 0.85 && u < 0.35) col = '#a1bcaa';
        ctx.fillStyle = col;
        ctx.fillRect(x + j * cell, y + i * cell, cell, cell);
      }
    for (var a = 0; a <= n; a++) {
      line(x + a * cell, y, x + a * cell, y + size, '#f8faf27a', 0.65);
      line(x, y + a * cell, x + size, y + a * cell, '#f8faf27a', 0.65);
    }
    text(
      n + ' × ' + n + ' = ' + (n * n).toLocaleString() + ' patches',
      r.x + r.w / 2,
      y + size + 30,
      r.w < 400 ? 15 : 20,
      '#7c9970',
      'center',
      'Georgia, serif'
    );
    text(lab.resolution + ' px', x + size / 2, y - 24, 9, '#9aad8b', 'center');
  }
  function evaluationScene(r) {
    var lab = global.UI.lab,
      success = Math.round((lab.evalN * lab.evalRate) / 100),
      ci = L.wilson(success, lab.evalN),
      x = r.x + 40,
      w = r.w - 80,
      y = r.y + r.h * 0.43;
    for (var i = 0; i <= 10; i++) {
      var xx = x + (i / 10) * w;
      line(xx, y - 30, xx, y + 60, '#e0e7d7');
      text(i * 10 + '%', xx, y + 78, 8, '#9aaa8d', 'center');
    }
    line(x, y + 60, x + w, y + 60, '#abbc9a');
    roundRect(x + ci.lo * w, y - 17, Math.max(2, (ci.hi - ci.lo) * w), 34, 8, '#dce8cc');
    line(x + ci.lo * w, y, x + ci.hi * w, y, '#93b273', 3);
    line(x + ci.lo * w, y - 12, x + ci.lo * w, y + 12, '#91ab77', 2);
    line(x + ci.hi * w, y - 12, x + ci.hi * w, y + 12, '#91ab77', 2);
    dot(x + ci.p * w, y, 7, '#6c9255');
    text(
      (ci.p * 100).toFixed(1) + '%',
      x + ci.p * w,
      y - 43,
      27,
      '#73955e',
      'center',
      'Georgia, serif'
    );
    text('95% Wilson confidence interval', x + w / 2, y + 116, 11, '#90a57d', 'center');
    text(
      success + ' correct / ' + lab.evalN + ' questions',
      x + w / 2,
      y + 140,
      11,
      '#a2b08f',
      'center'
    );
  }
  function draw(canvas, cam, clock, active, hover) {
    ctx = canvas.getContext('2d');
    ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width / cam.dpr, canvas.height / cam.dpr);
    labHits = [];
    mapHits = [];
    var r = cam.viewport || { x: 230, y: 280, w: 700, h: 420 };
    grid(r);
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    var U = global.UI,
      scene = U ? U.scene() : 'town';
    if (scene === 'town') town(cam, clock, active, hover);
    else {
      ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0);
      var area = region(cam);
      var scenes = {
        vectors: vectorScene,
        attention: attentionScene,
        predict: predictScene,
        training: trainingScene,
        alignment: alignmentScene,
        reasoning: reasoningScene,
        experts: expertsScene,
        memory: memoryScene,
        multimodal: patchScene,
        evaluation: evaluationScene
      };
      if (scenes[scene]) scenes[scene](area);
    }
    ctx.restore();
  }
  global.Renderer = {
    draw: draw,
    setLabels: function (v) {
      showLabels = v;
    },
    pickDistrict: function (x, y) {
      for (var i = 0; i < mapHits.length; i++) {
        var h = mapHits[i];
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return W.byId[h.id];
      }
      return null;
    },
    pickLab: function (x, y) {
      for (var i = 0; i < labHits.length; i++) {
        var h = labHits[i];
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
          global.UI.pickQuery(h.query);
          return true;
        }
      }
      return false;
    }
  };
})(window);
