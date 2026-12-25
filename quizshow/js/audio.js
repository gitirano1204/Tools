/* 우리집 퀴즈쇼 v2 - Web Audio API 내장 효과음 + 신스 BGM (0KB 외부 파일 없음, ES5)
 *  - QS.Audio.unlock() : 첫 사용자 클릭·터치 때 호출(브라우저 autoplay 정책 대응)
 *  - QS.Audio.sfx(name, opt) / QS.Audio.bgm(name) / QS.Audio.setSfx(on) / QS.Audio.setBgm(on)
 *  - 효과음·BGM 토글은 서로 독립.
 */
(function () {
  'use strict';
  var QS = window.QS;
  if (!QS) return;

  var AC = window.AudioContext || window.webkitAudioContext || null;

  var A = {
    supported: !!AC,
    ctx: null,
    master: null,
    sfxBus: null,
    bgmBus: null,
    noiseBuf: null,
    unlocked: false,
    sfxOn: true,
    bgmOn: true,
    bgmName: null,       // 원하는 BGM 이름(꺼져 있어도 기억)
    playing: null,       // 실제 재생 중인 곡
    schedTimer: 0,
    nextStepAt: 0,
    step: 0,
    tension: { active: false, startAt: 0, nextAt: 0, count: 0, timer: 0 }
  };

  function nowSec() { return A.ctx ? A.ctx.currentTime : 0; }

  function midi(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function ensureCtx() {
    if (!A.supported) return false;
    if (A.ctx) return true;
    try {
      A.ctx = new AC();
      A.master = A.ctx.createGain();
      A.master.gain.value = 0.9;
      A.master.connect(A.ctx.destination);
      A.sfxBus = A.ctx.createGain();
      A.sfxBus.gain.value = 0.9;
      A.sfxBus.connect(A.master);
      A.bgmBus = A.ctx.createGain();
      A.bgmBus.gain.value = 0.75;
      A.bgmBus.connect(A.master);
      return true;
    } catch (e) {
      A.ctx = null;
      return false;
    }
  }

  function unlock() {
    if (!A.supported) return;
    if (!ensureCtx()) return;
    A.unlocked = true;
    try {
      if (A.ctx.state === 'suspended' && A.ctx.resume) {
        var pr = A.ctx.resume();
        if (pr && pr.catch) pr.catch(function () {});
      }
    } catch (e) {}
    if (A.bgmOn && A.bgmName && !A.playing) startBgm(A.bgmName);
  }

  function bindUnlock() {
    if (A._bound) return;
    A._bound = true;
    var fn = function () { unlock(); };
    var evs = ['click', 'touchstart', 'keydown', 'pointerdown'];
    for (var i = 0; i < evs.length; i++) {
      try { window.addEventListener(evs[i], fn, true); } catch (e) {}
    }
  }

  // ---------- 기본 발음 ----------
  // opts: { f: 시작 주파수(Hz) 또는 {m: midi}, to: 끝 주파수, t: 시작 시각(기본 now), dur, type, vol, bus }
  function tone(opts) {
    if (!A.ctx) return;
    var ctx = A.ctx;
    var t0 = (opts.t == null ? ctx.currentTime : opts.t);
    var f = opts.f;
    if (opts.m != null) f = midi(opts.m);
    var dur = opts.dur || 0.12;
    var vol = opts.vol == null ? 0.12 : opts.vol;
    var type = opts.type || 'sine';
    var bus = opts.bus || A.sfxBus;
    if (!bus) return;
    try {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, f), t0);
      if (opts.to != null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t0 + dur);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.015, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(bus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
      osc.onended = function () { try { osc.disconnect(); g.disconnect(); } catch (e) {} };
    } catch (e) {}
  }

  function noise(opts) {
    if (!A.ctx) return;
    var ctx = A.ctx;
    try {
      if (!A.noiseBuf) {
        var len = Math.floor(ctx.sampleRate * 0.6);
        var buf = ctx.createBuffer(1, len, ctx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        A.noiseBuf = buf;
      }
      var t0 = (opts.t == null ? ctx.currentTime : opts.t);
      var dur = opts.dur || 0.25;
      var bus = opts.bus || A.sfxBus;
      if (!bus) return;
      var src = ctx.createBufferSource();
      src.buffer = A.noiseBuf;
      src.loop = true;
      var filt = ctx.createBiquadFilter();
      filt.type = opts.filter || 'lowpass';
      filt.frequency.setValueAtTime(opts.freq || 900, t0);
      if (opts.to != null) filt.frequency.exponentialRampToValueAtTime(Math.max(40, opts.to), t0 + dur);
      var g = ctx.createGain();
      var vol = opts.vol == null ? 0.1 : opts.vol;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.05, dur * 0.3));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filt); filt.connect(g); g.connect(bus);
      src.start(t0);
      src.stop(t0 + dur + 0.03);
      src.onended = function () { try { src.disconnect(); filt.disconnect(); g.disconnect(); } catch (e) {} };
    } catch (e) {}
  }

  // ---------- 효과음 ----------
  function seq(notes, type, vol, step, opt) {
    // notes: [midi, ...] 또는 [[midi, durSec], ...]
    if (!A.ctx) return;
    var t = (opt && opt.t != null) ? opt.t : A.ctx.currentTime;
    var bus = (opt && opt.bus) || A.sfxBus;
    var gap = step || 0.09;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      var m = (typeof n === 'number') ? n : n[0];
      var d = (typeof n === 'number') ? gap * 1.1 : n[1];
      tone({ m: m, t: t, dur: d, type: type, vol: vol, bus: bus });
      t += (typeof n === 'number') ? gap : d;
    }
  }

  var SFX = {
    join: function () {
      seq([84, 91], 'sine', 0.13, 0.085);
    },
    start: function () {
      var t = nowSec();
      seq([72, 76, 79, 84], 'triangle', 0.14, 0.1, { t: t });
      [72, 76, 79, 84].forEach(function (m) { tone({ m: m, t: t + 0.42, dur: 0.5, type: 'triangle', vol: 0.075 }); });
      noise({ t: t + 0.42, dur: 0.35, freq: 5000, vol: 0.03, filter: 'highpass' });
    },
    round: function () {
      var t = nowSec();
      [67, 72, 76, 79].forEach(function (m, i) { tone({ m: m, t: t + i * 0.09, dur: 0.11, type: 'triangle', vol: 0.14 }); });
    },
    correct: function () {
      var t = nowSec();
      tone({ m: 84, t: t, dur: 0.12, type: 'sine', vol: 0.16 });
      tone({ m: 88, t: t + 0.1, dur: 0.12, type: 'sine', vol: 0.16 });
      tone({ m: 91, t: t + 0.2, dur: 0.28, type: 'triangle', vol: 0.15 });
    },
    wrong: function () {
      var t = nowSec();
      tone({ f: 180, to: 110, t: t, dur: 0.32, type: 'sawtooth', vol: 0.11 });
      tone({ f: 90, to: 70, t: t + 0.05, dur: 0.3, type: 'square', vol: 0.05 });
    },
    itemFreeze: function () {
      var t = nowSec();
      [96, 91, 88, 84].forEach(function (m, i) { tone({ m: m, t: t + i * 0.045, dur: 0.1, type: 'sine', vol: 0.11 }); });
      noise({ t: t, dur: 0.22, freq: 6000, to: 2500, vol: 0.04, filter: 'highpass' });
    },
    itemFog: function () {
      var t = nowSec();
      noise({ t: t, dur: 0.42, freq: 300, to: 1200, vol: 0.09, filter: 'lowpass' });
      tone({ m: 55, to: 45, t: t, dur: 0.4, type: 'sine', vol: 0.08 });
    },
    itemDouble: function () {
      var t = nowSec();
      [84, 88, 91, 96].forEach(function (m, i) { tone({ m: m, t: t + i * 0.055, dur: 0.1, type: 'triangle', vol: 0.13 }); });
      tone({ m: 96, t: t + 0.24, dur: 0.22, type: 'sine', vol: 0.1 });
    },
    itemFifty: function () {
      var t = nowSec();
      tone({ m: 79, t: t, dur: 0.12, type: 'square', vol: 0.08 });
      tone({ m: 76, t: t + 0.13, dur: 0.16, type: 'square', vol: 0.08 });
    },
    tick: function (opt) {
      var t = nowSec();
      var n = (opt && opt.n) || 0;
      var f = 880 + Math.min(10, n) * 60;
      tone({ f: f, t: t, dur: 0.05, type: 'square', vol: 0.07 });
    },
    heartbeat: function () {
      var t = nowSec();
      tone({ f: 95, to: 55, t: t, dur: 0.12, type: 'sine', vol: 0.26 });
      tone({ f: 85, to: 50, t: t + 0.16, dur: 0.12, type: 'sine', vol: 0.18 });
    },
    gold: function () {
      var t = nowSec();
      seq([72, 76, 79, 84, 88, 91], 'triangle', 0.14, 0.06, { t: t });
      [84, 88, 91, 96].forEach(function (m) { tone({ m: m, t: t + 0.4, dur: 0.45, type: 'triangle', vol: 0.07 }); });
      noise({ t: t + 0.38, dur: 0.4, freq: 6500, vol: 0.035, filter: 'highpass' });
    },
    win: function () {
      var t = nowSec();
      seq([72, 76, 79, 84], 'triangle', 0.16, 0.11, { t: t });
      seq([79, 84], 'triangle', 0.15, 0.1, { t: t + 0.5 });
      [72, 76, 79, 84, 88].forEach(function (m) { tone({ m: m, t: t + 0.75, dur: 0.5, type: 'triangle', vol: 0.09 }); });
      [84, 88, 91, 96].forEach(function (m, i) { tone({ m: m, t: t + 1.3 + i * 0.12, dur: 0.28, type: 'sine', vol: 0.12 }); });
      tone({ m: 96, t: t + 1.85, dur: 0.9, type: 'triangle', vol: 0.11 });
      [84, 88, 91, 96].forEach(function (m) { tone({ m: m, t: t + 1.85, dur: 0.9, type: 'sine', vol: 0.055 }); });
      noise({ t: t + 1.82, dur: 0.8, freq: 7000, vol: 0.045, filter: 'highpass' });
    },
    pick: function () {
      seq([79, 84], 'triangle', 0.13, 0.08);
    },
    select: function () {
      tone({ m: 84, t: nowSec(), dur: 0.07, type: 'triangle', vol: 0.12 });
    }
  };

  // ---------- BGM (가벼운 신스 루프) ----------
  // 각 곡: bpm, steps(스텝 수, 스텝=8분음표), mel/bass/hat: [ [step, midi, durSteps?] ... ]
  var SONGS = {
    lobby: {
      bpm: 116, steps: 32,
      mel: [[0, 72], [2, 76], [4, 79], [6, 84], [8, 79], [10, 76], [12, 74], [14, 76],
            [16, 72], [18, 76], [20, 79], [22, 81], [24, 84], [26, 81], [28, 79], [30, 76]],
      bass: [[0, 48], [8, 53], [16, 55], [24, 48]],
      hat: [4, 12, 20, 28]
    },
    board: {
      bpm: 104, steps: 32,
      mel: [[0, 67], [2, 67], [4, 72], [6, 67], [8, 71], [10, 71], [12, 74], [14, 71],
            [16, 69], [18, 69], [20, 72], [22, 69], [24, 74], [26, 76], [28, 79], [30, 76]],
      bass: [[0, 48], [8, 48], [16, 53], [24, 55]],
      hat: [2, 6, 10, 14, 18, 22, 26, 30]
    },
    question: {
      bpm: 96, steps: 16,
      mel: [[0, 69], [6, 72], [8, 76], [14, 72]],
      bass: [[0, 45], [2, 45], [4, 52], [6, 45], [8, 48], [10, 48], [12, 52], [14, 52]],
      hat: [2, 6, 10, 14]
    },
    tense: {
      bpm: 152, steps: 16,
      mel: [[0, 76], [2, 79], [4, 81], [6, 84], [8, 76], [10, 79], [12, 84], [14, 88]],
      bass: [[0, 45], [1, 57], [2, 45], [3, 57], [4, 45], [5, 57], [6, 45], [7, 57],
             [8, 48], [9, 60], [10, 48], [11, 60], [12, 52], [13, 64], [14, 52], [15, 64]],
      hat: [0, 2, 4, 6, 8, 10, 12, 14]
    },
    result: {
      bpm: 122, steps: 32,
      mel: [[0, 72], [2, 74], [4, 76], [6, 77], [8, 79], [10, 81], [12, 83], [14, 84],
            [16, 84], [18, 81], [20, 79], [22, 76], [24, 79], [26, 84], [28, 88], [30, 84]],
      bass: [[0, 48], [8, 53], [16, 55], [24, 48]],
      hat: [4, 12, 20, 28]
    }
  };

  function playStep(song, step, t) {
    var stepDur = 30 / song.bpm; // 8분음표 길이(초)
    var i, ev, d;
    for (i = 0; i < song.mel.length; i++) {
      ev = song.mel[i];
      if (ev[0] === step) {
        d = (ev[2] || 1.6) * stepDur;
        tone({ m: ev[1], t: t, dur: d, type: 'triangle', vol: 0.05, bus: A.bgmBus });
      }
    }
    for (i = 0; i < song.bass.length; i++) {
      ev = song.bass[i];
      if (ev[0] === step) {
        d = (ev[2] || 1.8) * stepDur;
        tone({ m: ev[1], t: t, dur: d, type: 'sine', vol: 0.075, bus: A.bgmBus });
      }
    }
    for (i = 0; i < song.hat.length; i++) {
      if (song.hat[i] === step) {
        noise({ t: t, dur: 0.04, freq: 7000, vol: 0.018, filter: 'highpass', bus: A.bgmBus });
      }
    }
  }

  function stopScheduler() {
    if (A.schedTimer) { clearInterval(A.schedTimer); A.schedTimer = 0; }
    A.playing = null;
  }

  function startBgm(name) {
    var song = SONGS[name];
    if (!song) { stopScheduler(); return; }
    if (!A.ctx || !A.unlocked || !A.bgmOn || !A.sfxBus) return; // 잠금 상태면 unlock 뒤 시작
    stopScheduler();
    A.playing = name;
    A.step = 0;
    var stepDur = 30 / song.bpm;
    A.nextStepAt = A.ctx.currentTime + 0.08;
    var tick = function () {
      if (!A.ctx || A.playing !== name) return;
      try {
        var horizon = A.ctx.currentTime + 0.22;
        var guard = 0;
        while (A.nextStepAt < horizon && guard < 16) {
          playStep(song, A.step, A.nextStepAt);
          A.nextStepAt += stepDur;
          A.step = (A.step + 1) % song.steps;
          guard++;
        }
      } catch (e) {}
    };
    A.schedTimer = setInterval(tick, 55);
    tick();
  }

  // ---------- 틱톡·심장박동 텐션 (5초 이하 점점 빨라짐) ----------
  function tensionTick() {
    if (!A.tension.active || !A.ctx) return;
    var t = A.ctx.currentTime;
    if (t < A.tension.nextAt) return;
    A.tension.count++;
    if (A.sfxOn) {
      SFX.tick({ n: A.tension.count });
      if (A.tension.count % 2 === 1) SFX.heartbeat();
    }
    var gap = Math.max(0.14, 0.62 - A.tension.count * 0.045);
    A.tension.nextAt = t + gap;
  }
  function startTension() {
    if (A.tension.active) return;
    A.tension.active = true;
    A.tension.count = 0;
    A.tension.nextAt = 0;
    if (A.tension.timer) clearInterval(A.tension.timer);
    A.tension.timer = setInterval(tensionTick, 35);
  }
  function stopTension() {
    A.tension.active = false;
    if (A.tension.timer) { clearInterval(A.tension.timer); A.tension.timer = 0; }
  }

  // ---------- 공개 API ----------
  A.unlock = unlock;
  A.init = function () { bindUnlock(); };
  A.sfx = function (name, opt) {
    if (!A.supported || !A.sfxOn || !A.unlocked || !A.ctx) return;
    var fn = (name === 'tick' || name === 'heartbeat') ? SFX[name] : SFX[name];
    if (typeof fn !== 'function') return;
    try { fn(opt || {}); } catch (e) {}
  };
  A.playSfx = function (name, opt) { // 토글과 무관한 내부용(테스트 제외)
    if (!A.supported || !A.unlocked || !A.ctx) return;
    var fn = SFX[name];
    if (typeof fn !== 'function') return;
    try { fn(opt || {}); } catch (e) {}
  };
  A.bgm = function (name) {
    A.bgmName = name || null;
    if (!name) { stopScheduler(); return; }
    if (A.playing === name) return;
    if (A.ctx && A.unlocked && A.bgmOn) startBgm(name);
  };
  A.stopBgm = function () { A.bgmName = null; stopScheduler(); };
  A.setSfx = function (on) {
    A.sfxOn = !!on;
    if (!A.sfxOn) stopTension();
  };
  A.setBgm = function (on) {
    A.bgmOn = !!on;
    if (!A.bgmOn) { stopScheduler(); }
    else if (A.bgmName && A.ctx && A.unlocked) startBgm(A.bgmName);
  };
  A.startTension = startTension;
  A.stopTension = stopTension;
  A.state = function () {
    return {
      supported: A.supported, unlocked: A.unlocked, sfxOn: A.sfxOn, bgmOn: A.bgmOn,
      bgmName: A.bgmName, playing: A.playing, tension: A.tension.active,
      ctxState: A.ctx ? A.ctx.state : 'none'
    };
  };

  bindUnlock();
  QS.Audio = A;
})();
