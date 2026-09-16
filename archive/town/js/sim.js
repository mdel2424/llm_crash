/* Template pacing engine, with LLM operations and a layer/autoregressive fork.
 * First visits pause for reading; repeated layers use the same road, with
 * distinct weights. Only advanceRoute decides which road comes next.
 */
(function (global) {
  'use strict';
  var LLM = global.LLM,
    World = global.World,
    Iso = global.Iso,
    BASE_SPEED = 6;
  var tour = { seen: Object.create(null), done: false };
  var state = {
    running: false,
    paused: true,
    finished: false,
    station: null,
    stationT: 0,
    stepMode: false,
    speed: 1,
    prompt: 'the cat sat on the',
    layers: 2,
    temperature: 0.8,
    topP: 0.95,
    causal: true,
    maxTokens: 3,
    output: [],
    model: null,
    reading: false,
    dwellLeft: 0,
    dwellTotal: 0,
    fastForward: false,
    tourDone: false,
    seed: 17
  };
  var van = { routeName: 'inlet', dist: 0, dwell: 0, stationIdx: 0 },
    listeners = [],
    random = LLM.rng(17);
  function emit(name, payload) {
    listeners.forEach(function (fn) {
      fn(name, payload);
    });
  }
  function options() {
    return {
      layers: state.layers,
      temperature: state.temperature,
      topP: state.topP,
      causal: state.causal
    };
  }
  function beginTrip() {
    state.model = LLM.create(state.prompt + ' ' + state.output.join(' '), options());
    state.station = null;
    state.fastForward = state.output.length > 0;
    van.routeName = 'inlet';
    van.dist = 0;
    van.stationIdx = 0;
    van.dwell = 0;
  }
  function reset() {
    state.finished = false;
    state.paused = true;
    state.running = false;
    state.stepMode = false;
    state.output = [];
    state.tourDone = tour.done;
    state.reading = false;
    state.dwellLeft = 0;
    state.dwellTotal = 0;
    random = LLM.rng(state.seed);
    beginTrip();
  }
  function run() {
    reset();
    state.running = true;
    state.paused = false;
    emit('reset');
  }
  var OPS = {
    tokenize: function () {},
    embed: function () {
      LLM.embed(state.model);
    },
    position: function () {
      LLM.position(state.model);
    },
    norm: function () {
      LLM.normalize(state.model);
    },
    attention: function () {
      LLM.attention(state.model);
    },
    residual: function () {
      LLM.residual(state.model);
    },
    ffn: function () {
      LLM.feedforward(state.model);
    },
    logits: function () {
      state.model.temperature = state.temperature;
      state.model.topP = state.topP;
      LLM.output(state.model);
    },
    sample: function () {
      state.model.temperature = state.temperature;
      state.model.topP = state.topP;
      LLM.resample(state.model);
      state.output.push(LLM.sample(state.model, random()).token);
      tour.done = World.districts.every(function (d) {
        return tour.seen[d.id] || d.id === 'sample';
      });
      state.tourDone = tour.done;
    }
  };
  function fire(st) {
    state.station = st.id;
    state.stationT = 0;
    if (OPS[st.id]) OPS[st.id]();
    emit('station', st.id);
  }
  function travelBoost() {
    return (state.fastForward ? 2.4 : 1) * (state.tourDone ? 3 : 1);
  }
  function dwellBoost() {
    return (state.fastForward ? 2.2 : 1) * (state.tourDone ? 1.4 : 1);
  }
  function switchRoute(name) {
    van.routeName = name;
    van.dist = 0;
    van.stationIdx = 0;
    van.dwell = 0.3;
  }
  function advanceRoute() {
    if (van.routeName === 'inlet') switchRoute('block');
    else if (van.routeName === 'block') {
      if (state.model.layer < state.layers) {
        state.fastForward = true;
        switchRoute('block');
      } else switchRoute('outlet');
    } else if (van.routeName === 'outlet') {
      if (state.output.length >= state.maxTokens || state.model.tokens.length >= LLM.LIMIT) {
        state.finished = true;
        state.paused = true;
        state.station = 'done';
        state.reading = false;
        emit('station', 'done');
      } else switchRoute('again');
    } else if (van.routeName === 'again') beginTrip();
  }
  function update(dt) {
    state.stationT += dt;
    if (!state.running || state.paused || state.finished) return;
    if (van.dwell > 0) {
      van.dwell -= dt * state.speed;
      state.dwellLeft = Math.max(0, van.dwell);
      if (van.dwell <= 0) {
        state.reading = false;
        state.dwellTotal = 0;
      }
      return;
    }
    var route = World.routes[van.routeName];
    van.dist += BASE_SPEED * dt * state.speed * travelBoost();
    var sts = World.stations[van.routeName];
    if (van.stationIdx < sts.length) {
      var st = sts[van.stationIdx];
      if (van.dist >= st.dist) {
        van.dist = st.dist;
        van.stationIdx++;
        var topic = World.stationToDistrict[st.id] || st.id,
          first = !tour.seen[topic];
        fire(st);
        tour.seen[topic] = true;
        van.dwell = first ? World.readSeconds(st.id) : st.dwell / dwellBoost();
        state.reading = first;
        state.dwellTotal = van.dwell;
        state.dwellLeft = van.dwell;
        if (state.stepMode) {
          state.paused = true;
          state.stepMode = false;
        }
        return;
      }
    }
    if (van.dist >= route.total) advanceRoute();
  }
  function seek(id) {
    reset();
    var order = [
      'tokenize',
      'embed',
      'position',
      'norm',
      'attention',
      'residual',
      'ffn',
      'logits',
      'sample'
    ];
    for (var i = 0; i < order.length; i++) {
      // A jump to the output still evaluates every configured layer.
      if (order[i] === 'logits')
        while (state.model.layer < state.layers) {
          LLM.normalize(state.model);
          LLM.attention(state.model);
          LLM.residual(state.model);
          LLM.feedforward(state.model);
        }
      OPS[order[i]]();
      if (order[i] === id) break;
    }
    Object.keys(World.stations).forEach(function (name) {
      World.stations[name].forEach(function (st, j) {
        if (st.id === id) {
          van.routeName = name;
          van.dist = st.dist;
          van.stationIdx = j + 1;
        }
      });
    });
    state.station = id;
    state.paused = true;
    state.running = true;
    tour.seen[id] = true;
    emit('station', id);
  }
  global.Sim = {
    state: state,
    van: van,
    run: run,
    reset: function () {
      reset();
      emit('reset');
    },
    replayTour: function () {
      tour.seen = Object.create(null);
      tour.done = false;
    },
    update: update,
    vanPosition: function () {
      return Iso.smoothAt(World.routes[van.routeName], van.dist, 0.8);
    },
    seek: seek,
    seen: function () {
      return Object.keys(tour.seen);
    },
    on: function (fn) {
      listeners.push(fn);
    },
    play: function () {
      if (!state.finished) {
        state.paused = false;
        state.running = true;
      }
    },
    pause: function () {
      state.paused = true;
    },
    toggle: function () {
      if (state.paused) this.play();
      else this.pause();
    },
    step: function () {
      if (state.finished) return;
      state.running = true;
      state.stepMode = true;
      state.paused = false;
      van.dwell = 0;
      state.dwellLeft = 0;
      state.reading = false;
    }
  };
  reset();
})(window);
