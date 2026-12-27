/* 신영네 파티 v5.2 — 엔진 확장
 *  1) 최근 출제 문제 중복 차단(LRU: 전체 소진 전까지 절대 재출제 안 함)
 *  2) 전원 선택 완료 즉시 정답 공개 강화 / 사이먼 1등 확정 즉시 종료 / 두더지 3-2-1 유예
 *  3) 틀린그림찾기 60초 시간제(+3초·−2초·콤보)로 전면 교체
 *  4) 신규 미니게임 10종 + 🎮 미니게임 천국(아케이드 모드)
 *  (engine.js 뒤에 로드되어 QuizEngine.prototype 을 확장·교체한다)
 */
(function () {
  'use strict';
  var QS = window.QS;
  if (!QS || !window.QuizEngine) return;
  var QE = window.QuizEngine.prototype;
  var origClearAllTimers = QE.clearAllTimers;
  var origRestart = QE.restart;
  var origAfterMiniResult = QE.afterMiniResult;
  var origGoNext = QE.goNext;
  var origEvaluateSimonLevel = QE.evaluateSimonLevel;
  var origSetConnected = QE.setConnected;
  var origEndRound = QE.endRound;
  var origAfterRouletteResult = QE.afterRouletteResult;
  QS.MINI_RECENT_KEY = 'qs-mini-recent-v1';
  QS.MINI_RECENT_MAX = 6;
  QS.M52_BANNER_MS = 1500;   // 룰렛 확정 후 게임명+규칙 배너(1.5초) → 3-2-1 유예

  function shuffle(a) { return QS.shuffle(a); }
  function activeList(eng) { return eng.activePlayers(); }
  function matches(obj, key) { return obj && Object.prototype.hasOwnProperty.call(obj, key); }

  // ================= 1) 최근 출제 문제 중복 차단 (LRU) =================
  QE.seenLoad = function () {
    var m = (QS.SeenQ ? QS.SeenQ.load() : {}) || {};
    this.seenMap = m;
  };
  QE.seenHas = function (cat, id) {
    var a = this.seenMap[cat];
    return !!(a && a.indexOf(id) >= 0);
  };
  // 최근 사용일수록 배열 뒤쪽. 이미 있으면 빼고 다시 뒤에 붙인다.
  QE.seenMark = function (cat, id) {
    if (!this.seenMap[cat]) this.seenMap[cat] = [];
    var a = this.seenMap[cat];
    var i = a.indexOf(id);
    if (i >= 0) a.splice(i, 1);
    a.push(id);
    // 분야 문항 수 상한: 너무 길어지면 가장 오래된 것부터 버린다(전체 소진 전 재출제 방지)
    var max = 0;
    for (var k = 0; k < this.all.length; k++) if (this.all[k].category === cat) max++;
    max = Math.max(24, max + 8);
    while (a.length > max) a.shift();
  };
  QE.seenSave = function () { if (QS.SeenQ) QS.SeenQ.save(this.seenMap); };

  // pool 중 최근 출제 안 한 문제를 n개. 부족하면 '가장 오래전에 나온 것'부터 채운다.
  QE.pickRecentSafe = function (pool, cat, n) {
    var arr = this.seenMap[cat] || [];
    var unseen = [], seen = [];
    for (var i = 0; i < pool.length; i++) {
      if (arr.indexOf(pool[i].id) < 0) unseen.push(pool[i]);
      else seen.push(pool[i]);
    }
    var chosen = shuffle(unseen);
    if (chosen.length < n) {
      seen.sort(function (a, b) { return arr.indexOf(a.id) - arr.indexOf(b.id); });
      chosen = chosen.concat(seen);
    }
    return chosen.slice(0, n);
  };

  // board: 라운드 r에 분야 cat 3문제 — 최근 출제 차단(LRU)
  QE.assignRound = function (r, cat) {
    var rd = this.rounds[r - 1];
    rd.category = cat;
    var rest = [];
    for (var i = 0; i < this.all.length; i++) {
      var q = this.all[i];
      if (q.category !== cat) continue;
      if (!this.usedQ[q.id]) rest.push(q);
    }
    var pool = this.pickRecentSafe(rest, cat, QS.BOARD_Q_PER_ROUND);
    if (pool.length < QS.BOARD_Q_PER_ROUND) {
      // 이번 판에서 이미 쓴 문제라도 분야에 문제가 모자라면(내 문제 등) 최소한으로만 채움
      var have = {};
      pool.forEach(function (q) { have[q.id] = true; });
      var allCat = this.all.filter(function (q) { return q.category === cat && !have[q.id]; });
      allCat.sort(function (a, b) {
        var ar = this.seenMap[cat] || [], ai = ar.indexOf(a.id), bi = ar.indexOf(b.id);
        return ai - bi;
      }, this);
      pool = pool.concat(allCat.slice(0, QS.BOARD_Q_PER_ROUND - pool.length));
    }
    for (var j = 0; j < pool.length; j++) {
      this.usedQ[pool[j].id] = true;
      this.seenMark(cat, pool[j].id);
    }
    this.seenSave();
    rd.qs = pool;
    rd.qPtr = 0;
    rd.done = false;
    rd.winner = null;
  };

  // v5.2: startGame — classic/speedox 선택도 LRU(최근 출제 차단)로. board는 위 assignRound 사용
  QE.startGame = function (opts) {
    if (this.phase !== 'lobby') return false;
    opts = opts || {};
    this.mode = (opts.mode === 'classic') ? 'classic' : (opts.mode === 'speedox' ? 'speedox' : 'board');
    this.classicCount = Math.round(Number(opts.count) || 10);
    this.cfg = {
      mode: opts.mode || 'board', count: this.classicCount,
      cats: Array.isArray(opts.cats) ? opts.cats.slice() : null
    };
    if (Array.isArray(opts.extra)) this.setExtraQuestions(opts.extra);
    this.all = this.baseQuestions.concat(this.extra || []);
    this.refreshCategories();
    this.catPool = this.computeCatPool();
    if (!this.catPool.length) this.catPool = this.categories.slice();

    this.clearAllTimers();
    this.resetPerGamePlayerState();
    this.seenLoad();
    this.usedQ = {};
    this.answers = new Map();
    this.qIndex = -1;
    this.roundIndex = 0;
    this.curQ = null;
    this.curMeta = null;
    this.rounds = [];
    this.seq = [];
    this.r5Hint = false;
    this.arcade = null;
    this.miniPlan = [];
    this.forcedMini = (opts.miniPick && QS.MINIGAME_IDS.indexOf(opts.miniPick) >= 0) ? opts.miniPick : null;

    if (this.mode === 'speedox') {
      var oxAll = this.speedOxPool();
      var oxN = Math.min(oxAll.length, QS.SPEED_OX_COUNT);
      this.seq = this.pickRecentSafe(oxAll, 'OX', oxN);
      for (var oi = 0; oi < this.seq.length; oi++) this.seenMark('OX', this.seq[oi].id);
      this.seenSave();
      this.nextQuestion();
      return true;
    }
    if (this.mode === 'board') {
      for (var r = 1; r <= QS.BOARD_ROUNDS; r++) {
        this.rounds.push({ r: r, def: QS.roundDef(r), category: null, qs: [], qPtr: 0, done: false, winner: null });
      }
      var firstCat = this.catPool[Math.floor(Math.random() * this.catPool.length)];
      this.assignRound(1, firstCat);
      this.roundIndex = 1;
      this.nextQuestion();
    } else {
      var poolAll = this.poolQuestions();
      var n = Math.min(poolAll.length, Math.max(1, this.classicCount));
      // 분야별로 최근 출제 안 한 문제 우선(전체 소진 시 가장 오래된 것부터)
      var byCat = {};
      poolAll.forEach(function (q) { (byCat[q.category] = byCat[q.category] || []).push(q); });
      var unseenAll = [];
      Object.keys(byCat).forEach(function (c) {
        var arr = this.seenMap[c] || [];
        byCat[c].forEach(function (q) { if (arr.indexOf(q.id) < 0) unseenAll.push(q); });
      }, this);
      var picked;
      if (unseenAll.length >= n) picked = shuffle(unseenAll).slice(0, n);
      else {
        var seenAll = poolAll.filter(function (q) { return (this.seenMap[q.category] || []).indexOf(q.id) >= 0; }, this);
        seenAll.sort(function (a, b) {
          var aa = this.seenMap[a.category] || [], bb = this.seenMap[b.category] || [];
          return aa.indexOf(a.id) - bb.indexOf(b.id);
        }, this);
        picked = shuffle(unseenAll).concat(seenAll).slice(0, n);
      }
      this.seq = picked;
      for (var si = 0; si < this.seq.length; si++) this.seenMark(this.seq[si].category, this.seq[si].id);
      this.seenSave();
      this.nextQuestion();
    }
    return true;
  };

  // ================= 2) 룰 개선 =================
  // 전원 선택 완료 → 남은 타이머 기다리지 않고 즉시 정답 공개(짧은 연출 250ms)
  QE.endRoundSoon = function (delay) {
    if (this.endSoonTimer) return;
    var self = this;
    var d = (delay == null) ? 250 : Math.min(delay, 300);
    if (this.roundTimer) { clearTimeout(this.roundTimer); this.roundTimer = null; }
    this.endSoonTimer = setTimeout(function () {
      self.endSoonTimer = null;
      self.finishRound();
    }, d);
  };
  QE.setConnected = function (pid, connected) {
    origSetConnected.call(this, pid, connected);
    if (!connected && this.phase === 'question') this.checkAllAnswered();
    if (!connected) {
      if (this.phase === 'm52' && this.g52 && !this.g52.done) this.checkAllG52();
      if (this.phase === 'c31' && this.g31 && !this.g31.done) this.c31CheckTurn();
      if (this.phase === 'wl' && this.wl && !this.wl.done) this.wlCheckAll();
      if (this.phase === 'jo' && this.jo && !this.jo.done) this.joCheckAll();
      if (this.phase === 'sn' && this.sn && !this.sn.done) this.snCheckAll();
    }
  };

  // 사이먼: 1등 확정 즉시 종료 (마지막 생존자가 이번 단계를 통과하면 바로 우승 처리)
  QE.evaluateSimonLevel = function () {
    var s = this.simon;
    if (!s || s.done) return;
    var alive = this.simonAliveList();
    var anyOk = false, okList = [];
    for (var i = 0; i < alive.length; i++) {
      var r = s.responded[alive[i]];
      if (r && r.ok) { anyOk = true; okList.push(alive[i]); }
      else {
        s.alive[alive[i]] = false;
        s.results[alive[i]] = { best: s.level - 1, clearedMs: s.clearedMs[alive[i]] || 0, out: true };
      }
    }
    // 생존자가 1명뿐이면 그 참가자가 1등 확정 → 남은 라운드 기다리지 않고 즉시 종료
    if (anyOk && okList.length === 1 && s.seq.length >= 2) { this.finishSimonGame(); return; }
    if (anyOk && s.seq.length < QS.SIMON_MAX_LEN) { this.emitSimonLevel(); return; }
    this.finishSimonGame();
  };

  // 두더지: 시작 전 3-2-1 유예 (startAt = now + 3000, endAt = startAt + 10초)
  QE.molePayload = function () {
    var mm = this.miniMeta();
    return {
      t: 'moleStart', ms: this.mole.ms, startAt: this.mole.startAt, endAt: this.mole.endAt,
      graceMs: this.mole.graceMs, bannerMs: this.mole.bannerMs || 0, bonusTable: QS.MOLE_BONUS.slice(), scores: QS.MOLE_SCORES,
      round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    };
  };
  QE.startMoleGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 3, test: false };
    this.phase = 'mole';
    var now = Date.now(), grace = QS.M52_GRACE_MS, banner = QS.M52_BANNER_MS;
    this.mole = {
      ms: QS.MOLE_MS, graceMs: grace, bannerMs: banner, startAt: now + banner + grace, endAt: now + banner + grace + QS.MOLE_MS,
      scores: {}, done: false, timer: 0, endTimer: 0, nextTimer: 0
    };
    var self = this;
    this.emit('moleStart', this.molePayload());
    this.mole.timer = setTimeout(function () {
      self.mole && (self.mole.timer = 0);
      if (self.phase === 'mole' && self.mole && !self.mole.done) self.finishMoleGame();
    }, banner + grace + QS.MOLE_MS + 1500);
  };
  QE.submitMole = function (pid, score) {
    if (this.phase !== 'mole' || !this.mole || this.mole.done) return { ok: false, reason: 'late' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: 'noplayer' };
    if (this.mole.scores[pid] != null) return { ok: false, reason: 'dup' };
    score = Math.max(0, Math.min(400, Math.round(Number(score) || 0)));
    this.mole.scores[pid] = score;
    var active = this.activePlayers(), done = 0;
    for (var i = 0; i < active.length; i++) if (this.mole.scores[active[i].pid] != null) done++;
    this.emit('moleScore', { t: 'moleScore', count: done, total: active.length, pid: pid, score: score });
    if (active.length > 0 && done >= active.length) this.endMoleSoon(400);
    return { ok: true, score: score };
  };

  // ================= 3) 틀린그림찾기 60초 시간제 =================
  QE.oddPayload = function () {
    var mm = this.miniMeta();
    return {
      t: 'oddStart', ms: this.odd.ms, graceMs: this.odd.graceMs, bannerMs: this.odd.bannerMs || 0, startAt: this.odd.startAt, endAt: this.odd.endAt,
      seeds: this.odd.seeds.slice(), bonusTable: QS.ODD_BONUS.slice(), addMs: QS.ODD_ADD_MS, wrongMs: QS.ODD_WRONG_MS,
      round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList(),
      rules: { boards: QS.ODD_BOARDS, addMs: QS.ODD_ADD_MS, wrongMs: QS.ODD_WRONG_MS }
    };
  };
  QE.startOddGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    this.phase = 'odd';
    var now = Date.now(), grace = QS.M52_GRACE_MS;
    var seedBase = (Math.floor(Math.random() * 1e9) + 1) % 2147483647;
    var seeds = [];
    for (var i = 0; i < QS.ODD_BOARDS; i++) seeds.push((seedBase + i * 7919) % 2147483647);
    var banner = QS.M52_BANNER_MS;
    this.odd = {
      ms: QS.ODD_MS, graceMs: grace, bannerMs: banner, startAt: now + banner + grace, endAt: now + banner + grace + QS.ODD_MS,
      seeds: seeds, results: {}, progress: {}, done: false, timers: [], nextTimer: 0
    };
    var self = this;
    this.emit('oddStart', this.oddPayload());
    this.odd.timers.push(setTimeout(function () {
      if (self.phase === 'odd' && self.odd && !self.odd.done) self.finishOddGame();
    }, banner + grace + QS.ODD_MS + 1400));
  };
  QE.submitOdd = function (pid, msg) {
    msg = msg || {};
    if (this.phase !== 'odd' || !this.odd || this.odd.done) return { ok: false, reason: 'late' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: 'noplayer' };
    if (this.odd.results[pid]) return { ok: false, reason: 'dup' };
    var found = Math.max(0, Math.min(200, Math.round(Number(msg.found) || 0)));
    var wrongs = Math.max(0, Math.min(999, Math.round(Number(msg.wrongs) || 0)));
    var score = Math.max(0, Math.min(9999, Math.round(Number(msg.score) || 0)));
    var boards = Math.max(0, Math.min(QS.ODD_BOARDS, Math.round(Number(msg.boards) || 0)));
    this.odd.results[pid] = { found: found, wrongs: wrongs, score: score, boards: boards };
    var active = this.activePlayers(), done = 0;
    for (var i = 0; i < active.length; i++) if (this.odd.results[active[i].pid]) done++;
    this.emit('oddAnswered', { t: 'oddAnswered', count: done, total: active.length, pid: pid, found: found });
    if (active.length > 0 && done >= active.length) this.endOddSoon(500);
    return { ok: true, score: score };
  };
  QE.oddProgress = function (pid, msg) {
    if (this.phase !== 'odd' || !this.odd || this.odd.done) return;
    var p = this.players.get(pid);
    if (!p) return;
    this.odd.progress[pid] = { found: Math.max(0, Math.round(Number(msg.found) || 0)), score: Math.max(0, Math.round(Number(msg.score) || 0)) };
    this.emit('oddProg', { t: 'oddProg', pid: pid, found: this.odd.progress[pid].found, score: this.odd.progress[pid].score });
  };
  QE.checkAllOdd = function () {
    if (this.phase !== 'odd' || !this.odd || this.odd.done) return;
    var active = this.activePlayers();
    if (!active.length) return;
    var done = 0;
    for (var i = 0; i < active.length; i++) if (this.odd.results[active[i].pid]) done++;
    if (done >= active.length) this.endOddSoon(500);
  };
  QE.endOddSoon = function (delay) {
    if (!this.odd || this.odd.nextTimer || this.odd.done) return;
    var self = this;
    if (this.odd.timers) for (var i = 0; i < this.odd.timers.length; i++) clearTimeout(this.odd.timers[i]);
    this.odd.timers = [];
    this.odd.nextTimer = setTimeout(function () {
      if (self.odd) self.odd.nextTimer = 0;
      if (self.phase === 'odd' && self.odd && !self.odd.done) self.finishOddGame();
    }, delay || 500);
  };
  QE.finishOddGame = function () {
    if (!this.odd || this.odd.done) return;
    this.odd.done = true;
    if (this.odd.timers) for (var i = 0; i < this.odd.timers.length; i++) clearTimeout(this.odd.timers[i]);
    this.odd.timers = [];
    if (this.odd.nextTimer) { clearTimeout(this.odd.nextTimer); this.odd.nextTimer = 0; }
    var self = this;
    var list = [];
    this.players.forEach(function (p) {
      var r = self.odd.results[p.pid];
      list.push({
        pid: p.pid, nick: p.nick, avatar: p.avatar, connected: !!p.connected, isBot: !!p.isBot,
        found: r ? r.found : 0, wrongs: r ? r.wrongs : 0, score: r ? r.score : 0, boards: r ? r.boards : 0,
        submitted: !!r, rank: null, bonus: 0, total: p.score, detail: r ? ('찾은 그림 ' + r.found + '개') : '미제출'
      });
    });
    list = QS.m52Rank(list.map(function (x) { x.tie = x.wrongs; return x; }), QS.ODD_BONUS);
    list.forEach(function (r) {
      var pl = self.players.get(r.pid);
      if (pl) { if (r.bonus) pl.score += r.bonus; r.total = pl.score; }
    });
    this.phase = 'oddResult';
    var mm = this.miniMeta();
    this.emit('oddResult', {
      t: 'oddResult', gid: 'odd', title: '틀린그림찾기 60초', results: list, bonusTable: QS.ODD_BONUS.slice(),
      seeds: this.odd.seeds.slice(), autoNextMs: QS.ODD_RESULT_MS, round: mm.round, test: mm.test, nextRound: mm.nextRound,
      players: this.playerList()
    });
    this.odd.nextTimer = setTimeout(function () {
      if (self.odd) self.odd.nextTimer = 0;
      if (self.phase === 'oddResult') self.afterOddResult();
    }, QS.ODD_RESULT_MS);
  };
  QE.afterOddResult = function () {
    if (this.phase !== 'oddResult') return;
    if (this.odd && this.odd.nextTimer) clearTimeout(this.odd.nextTimer);
    this.odd = null;
    this.afterMiniResult('odd');
  };

  // ================= 4) 공용 결과 방출 =================
  QE.emitM52Result = function (gid, entries, extra) {
    var self = this;
    var bonusTable = (extra && extra.bonusTable) || QS.MINI_BONUS;
    var list = entries.map(function (x) {
      var p = self.players.get(x.pid) || {};
      return {
        pid: x.pid, nick: x.nick != null ? x.nick : p.nick, avatar: x.avatar != null ? x.avatar : p.avatar,
        connected: !!p.connected, isBot: !!p.isBot,
        score: Math.round(Number(x.score) || 0), tie: x.tie, detail: x.detail || (Math.round(Number(x.score) || 0) + '점'),
        submitted: x.submitted !== false, rank: null, bonus: 0, total: p.score, best: x.best || null, meta: x.meta || null
      };
    });
    list = QS.m52Rank(list, bonusTable);
    list.forEach(function (r) {
      var pl = self.players.get(r.pid);
      if (pl) { if (r.bonus) pl.score += r.bonus; r.total = pl.score; }
    });
    var mm = this.miniMeta();
    var def = QS.MINI58(gid) || {};
    var payload = {
      t: 'm52Result', gid: gid, icon: def.icon || '', title: def.name || gid, results: list,
      bonusTable: bonusTable.slice(), autoNextMs: (extra && extra.autoNextMs) || 5600,
      round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    };
    for (var k in (extra || {})) if (k !== 'bonusTable' && k !== 'autoNextMs' && matches(extra, k)) payload[k] = extra[k];
    return payload;
  };
  QS.MINI58 = function (gid) { return QS.MINIGAME_MAP[gid]; };

  // ================= 5) 자체 완결형 M52 (dice·blockpull·burger·mugunghwa·mash·zoomout) =================
  QE.g52Data = function (id) {
    var seed = (Math.floor(Math.random() * 1e9) + 1) % 2147483647;
    if (id === 'dice') return { seed: seed, data: QS.m52DiceData(seed), durMs: 12000 };
    if (id === 'blockpull') return { seed: seed, data: QS.m52BlockData(seed), durMs: 15000 };
    if (id === 'burger') return { seed: seed, data: QS.m52BurgerData(seed), durMs: 25000 };
    if (id === 'mugunghwa') return { seed: seed, data: QS.m52MugunghwaData(seed), durMs: 18200 };
    if (id === 'mash') return { seed: seed, data: { durMs: 10000 }, durMs: 10000 };
    if (id === 'zoomout') {
      // 포켓몬 사진 4지선다 5문항 (그림이 있는 문제에서 무작위 추출)
      var pool = this.all.filter(function (q) {
        return q.category === '포켓몬' && q.image && q.options && q.options.length === 4 && typeof q.answer === 'number'
          && q.answer >= 0 && q.answer <= 3 && String(q.image).indexOf('trap_') < 0;
      });
      var arr = shuffle(pool);
      var arrSeen = (this.seenMap['포켓몬-ZOOM'] || []);
      var fresh = arr.filter(function (q) { return arrSeen.indexOf(q.id) < 0; });
      var pickFrom = fresh.length >= 5 ? fresh : arr;
      var rounds = [];
      for (var i = 0; i < Math.min(5, pickFrom.length); i++) {
        var q = pickFrom[i];
        rounds.push({ src: q.image, options: q.options.slice(), ans: q.answer, name: q.options[q.answer] });
        if (!this.seenMap['포켓몬-ZOOM']) this.seenMap['포켓몬-ZOOM'] = [];
        this.seenMap['포켓몬-ZOOM'].push(q.id);
      }
      this.seenMap['포켓몬-ZOOM'] = (this.seenMap['포켓몬-ZOOM'] || []).slice(-140);
      this.seenSave();
      return { seed: seed, data: { rounds: rounds, zoomMs: 7000, gapMs: 800, roundMs: 7800 }, durMs: 39200 };
    }
    return { seed: seed, data: {}, durMs: 10000 };
  };

  QE.g52Payload = function () {
    var g = this.g52, mm = this.miniMeta();
    return {
      t: 'm52Start', gid: g.id, icon: (QS.M52[g.id] || {}).icon || '', name: (QS.M52[g.id] || {}).name || g.id,
      sub: (QS.M52[g.id] || {}).sub || '', seed: g.seed, data: g.data,
      graceMs: g.graceMs, bannerMs: g.bannerMs || 0, startAt: g.startAt, endAt: g.endAt, durMs: g.durMs,
      bonusTable: QS.MINI_BONUS.slice(), round: mm.round, test: mm.test, nextRound: mm.nextRound,
      arcade: !!g.arcade, players: this.playerList()
    };
  };

  QE.startG52 = function (id, ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    var gd = this.g52Data(id);
    var now = Date.now(), grace = QS.M52_GRACE_MS, banner = QS.M52_BANNER_MS;
    this.phase = 'm52';
    this.g52 = {
      id: id, def: QS.M52[id], seed: gd.seed, data: gd.data, durMs: gd.durMs, graceMs: grace, bannerMs: banner,
      startAt: now + banner + grace, endAt: now + banner + grace + gd.durMs, subs: {}, done: false,
      timer: 0, endTimer: 0, nextTimer: 0, arcade: !!(ctx && ctx.arcade)
    };
    var self = this;
    this.emit('m52Start', this.g52Payload());
    this.g52.timer = setTimeout(function () {
      if (self.g52) self.g52.timer = 0;
      if (self.phase === 'm52' && self.g52 && !self.g52.done) self.finishG52();
    }, banner + grace + gd.durMs + 1800);
  };
  QE.submitG52 = function (pid, msg) {
    if (this.phase !== 'm52' || !this.g52 || this.g52.done) return { ok: false, reason: 'late' };
    if (msg.gid && msg.gid !== this.g52.id) return { ok: false, reason: 'stale' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: 'noplayer' };
    if (this.g52.subs[pid]) return { ok: false, reason: 'dup' };
    var score = Math.max(0, Math.min(9999, Math.round(Number(msg.score) || 0)));
    var tie = Number(msg.tie);
    this.g52.subs[pid] = {
      score: score, tie: isFinite(tie) ? tie : 1e9,
      detail: String(msg.detail == null ? '' : msg.detail).slice(0, 40)
    };
    var active = this.activePlayers(), done = 0;
    for (var i = 0; i < active.length; i++) if (this.g52.subs[active[i].pid]) done++;
    this.emit('m52sub', { t: 'm52sub', gid: this.g52.id, count: done, total: active.length, pid: pid, score: score });
    if (active.length > 0 && done >= active.length) this.endG52Soon(450);
    return { ok: true, score: score };
  };
  QE.checkAllG52 = function () {
    if (this.phase !== 'm52' || !this.g52 || this.g52.done) return;
    var active = this.activePlayers();
    if (!active.length) return;
    var done = 0;
    for (var i = 0; i < active.length; i++) if (this.g52.subs[active[i].pid]) done++;
    if (done >= active.length) this.endG52Soon(450);
  };
  QE.endG52Soon = function (delay) {
    if (!this.g52 || this.g52.endTimer || this.g52.done) return;
    var self = this;
    if (this.g52.timer) { clearTimeout(this.g52.timer); this.g52.timer = 0; }
    this.g52.endTimer = setTimeout(function () {
      if (self.g52) self.g52.endTimer = 0;
      if (self.phase === 'm52' && self.g52 && !self.g52.done) self.finishG52();
    }, delay || 450);
  };
  QE.finishG52 = function () {
    var g = this.g52;
    if (!g || g.done) return;
    g.done = true;
    if (g.timer) { clearTimeout(g.timer); g.timer = 0; }
    if (g.endTimer) { clearTimeout(g.endTimer); g.endTimer = 0; }
    var self = this;
    var entries = [];
    this.players.forEach(function (p) {
      var s = g.subs[p.pid];
      entries.push({
        pid: p.pid, nick: p.nick, avatar: p.avatar, score: s ? s.score : 0, tie: s ? s.tie : 1e9,
        submitted: !!s, detail: s && s.detail ? s.detail : '미제출'
      });
    });
    this.phase = 'm52Result';
    // 보너스 지급은 emitM52Result → payload 직후 반영되도록 여기서 직접 계산
    var payload = this.emitM52Result(g.id, entries, {});
    this.emit('m52Result', payload);
    g.nextTimer = setTimeout(function () {
      if (self.g52) self.g52.nextTimer = 0;
      if (self.phase === 'm52Result') self.afterG52Result();
    }, 5600);
    this._lastMiniResult = { id: g.id, payload: payload };
  };
  QE.afterG52Result = function () {
    if (this.phase !== 'm52Result') return;
    if (this.g52 && this.g52.nextTimer) clearTimeout(this.g52.nextTimer);
    var id = this.g52 ? this.g52.id : 'dice';
    this.g52 = null;
    this.afterMiniResult(id);
  };

  // ================= 6) 대폭발 31 게임 (턴제) =================
  QE.startC31Game = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    this.phase = 'c31';
    var now = Date.now();
    var ord = shuffle(this.activePlayers().slice());
    this.g31 = {
      n: 31, order: ord.map(function (p) { return p.pid; }), turn: 0, moves: [], moveCount: {},
      exploded: null, deadline: 0, timer: 0, nextTimer: 0, graceUntil: now + QS.M52_GRACE_MS,
      grace: true, graceTimer: 0, done: false
    };
    var self = this;
    this.g31.graceTimer = setTimeout(function () {
      if (self.phase !== 'c31' || !self.g31 || self.g31.done) return;
      self.g31.grace = false;
      self.c31EmitState();
    }, QS.M52_GRACE_MS);
    this.c31EmitState();
  };
  QE.c31Payload = function () {
    var g = this.g31, mm = this.miniMeta();
    var players = [];
    for (var i = 0; i < g.order.length; i++) {
      var p = this.players.get(g.order[i]);
      if (p) players.push({ pid: p.pid, nick: p.nick, avatar: p.avatar });
    }
    var turnPid = g.grace ? null : g.order[g.turn % Math.max(1, g.order.length)];
    var turnP = turnPid ? this.players.get(turnPid) : null;
    return {
      t: 'c31State', n: g.n, order: players, turnPid: turnPid,
      turnNick: turnP ? turnP.nick : '', turnNo: g.turn, deadline: g.deadline, grace: g.grace,
      graceUntil: g.graceUntil, moves: g.moves.slice(-10), exploded: g.exploded,
      round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    };
  };
  QE.c31EmitState = function () {
    var g = this.g31;
    if (!g || g.done) return;
    if (!g.grace) {
      g.deadline = Date.now() + 7000;
      var self = this;
      if (g.timer) clearTimeout(g.timer);
      var turnNo = g.turn;
      g.timer = setTimeout(function () {
        if (self.phase !== 'c31' || !self.g31 || self.g31.done || self.g31.grace || self.g31.turn !== turnNo) return;
        var pid = self.g31.order[self.g31.turn % self.g31.order.length];
        self.c31Take(pid, 1, true);
      }, 7000);
    }
    this.emit('c31State', this.c31Payload());
  };
  QE.c31Take = function (pid, take, auto) {
    var g = this.g31;
    if (this.phase !== 'c31' || !g || g.done || g.grace) return { ok: false, reason: '지금은 누를 수 없어요.' };
    var curPid = g.order[g.turn % g.order.length];
    if (pid !== curPid) return { ok: false, reason: '네 차례가 아니에요.' };
    take = Math.round(Number(take));
    if (!(take >= 1 && take <= 3)) return { ok: false, reason: '1~3만 고를 수 있어요.' };
    if (take > g.n) take = g.n;
    g.n -= take;
    g.moves.push({ pid: pid, take: take, n: g.n });
    g.moveCount[pid] = (g.moveCount[pid] || 0) + 1;
    if (g.timer) { clearTimeout(g.timer); g.timer = 0; }
    if (g.n <= 0) { g.exploded = pid; this.finishC31(); return { ok: true, exploded: true, n: 0 }; }
    g.turn++;
    this.c31EmitState();
    return { ok: true, n: g.n };
  };
  QE.c31CheckTurn = function () {
    var g = this.g31;
    if (this.phase !== 'c31' || !g || g.done) return;
    var curPid = g.order[g.turn % g.order.length];
    var p = this.players.get(curPid);
    if (!p || !p.connected) { this.c31Take(curPid, 1, true); }
  };
  QE.finishC31 = function () {
    var g = this.g31;
    if (!g || g.done) return;
    g.done = true;
    if (g.timer) { clearTimeout(g.timer); g.timer = 0; }
    if (g.graceTimer) { clearTimeout(g.graceTimer); g.graceTimer = 0; }
    var self = this;
    var entries = [];
    this.players.forEach(function (p) {
      var exploded = (g.exploded === p.pid);
      var mc = g.moveCount[p.pid] || 0;
      entries.push({
        pid: p.pid, nick: p.nick, avatar: p.avatar,
        score: exploded ? 0 : mc, tie: exploded ? 1e9 : -mc,
        detail: exploded ? '💥 폭발!' : (mc + '번 버팀'), meta: { exploded: exploded, moves: mc }
      });
    });
    // 폭발한 사람이 있으면 점수 0으로 보너스 제외
    entries.forEach(function (e) { e.submitted = !e.meta.exploded; });
    this.phase = 'c31Result';
    var payload = this.emitM52Result('count31', entries, { explodedPid: g.exploded, n0: 31, moves: g.moves.length });
    this.emit('m52Result', payload);
    g.nextTimer = setTimeout(function () {
      if (self.g31) self.g31.nextTimer = 0;
      if (self.phase === 'c31Result') { self.afterC31Result(); }
    }, 6000);
  };
  QE.afterC31Result = function () {
    if (this.phase !== 'c31Result') return;
    if (this.g31 && this.g31.nextTimer) clearTimeout(this.g31.nextTimer);
    this.g31 = null;
    this.afterMiniResult('count31');
  };

  // ================= 7) 가족 텔레파시 눈금 (Wavelength) =================
  QE.startWlGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    this.phase = 'wl';
    var now = Date.now();
    var prompts = shuffle((this.wavelength && this.wavelength.length ? this.wavelength : QS.WAVELENGTH).slice()).slice(0, 2);
    var ord = this.activePlayers().slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    this.wl = {
      r: 0, total: prompts.length, prompts: prompts, order: ord.map(function (p) { return p.pid; }),
      scores: {}, stage: 'idle', giverPid: null, center: 0, half: 0.7, clue: '', guesses: {},
      deadline: 0, timer: 0, nextTimer: 0, done: false, graceUntil: now + QS.M52_GRACE_MS
    };
    var self = this;
    this.wl.graceTimer = setTimeout(function () {
      if (self.phase !== 'wl' || !self.wl || self.wl.done) return;
      self.wlNextRound();
    }, QS.M52_GRACE_MS);
    this.wlEmitRound();
  };
  QE.wlEmitRound = function () {
    var w = this.wl, mm = this.miniMeta();
    var pr = w.prompts[w.r] || { left: '왼쪽', right: '오른쪽' };
    var giverPid = w.order[w.r % w.order.length];
    var gp = this.players.get(giverPid);
    this.emit('wlRound', {
      t: 'wlRound', round: w.r + 1, total: w.total, left: pr.left, right: pr.right,
      giver: gp ? { pid: gp.pid, nick: gp.nick, avatar: gp.avatar } : null,
      grace: true, graceUntil: w.graceUntil, stage: 'clue',
      ctxRound: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
  };
  QE.wlNextRound = function () {
    var w = this.wl;
    if (!w || w.done) return;
    w.r++;
    if (w.r > w.total) { this.finishWl(); return; }
    var pr = w.prompts[w.r - 1];
    w.giverPid = w.order[(w.r - 1) % w.order.length];
    w.center = Math.round((2.0 + Math.random() * 6.8) * 10) / 10;
    w.half = 0.7;
    w.clue = ''; w.guesses = {}; w.stage = 'clue';
    w.deadline = Date.now() + 18000;
    var self = this;
    if (w.timer) clearTimeout(w.timer);
    var lv = w.r;
    w.timer = setTimeout(function () {
      if (self.phase !== 'wl' || !self.wl || self.wl.r !== lv || self.wl.stage !== 'clue') return;
      // 시간 안에 힌트가 없으면 자동으로 '힌트 없음' 처리하고 추측 단계로
      self.wlClueFrom(w.giverPid, '(힌트 없음)', true);
    }, 18000);
    var mm = this.miniMeta();
    var gp = this.players.get(w.giverPid);
    this.emit('wlRound', {
      t: 'wlRound', round: w.r, total: w.total, left: pr.left, right: pr.right,
      giver: gp ? { pid: gp.pid, nick: gp.nick, avatar: gp.avatar } : null,
      grace: false, stage: 'clue', deadline: w.deadline,
      ctxRound: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
    if (gp) {
      this.emit('wlGiver', { t: 'wlGiver', pid: gp.pid, round: w.r, total: w.total, center: w.center, half: w.half, left: pr.left, right: pr.right, deadline: w.deadline, ctxRound: mm.round });
    }
  };
  QE.submitWlClue = function (pid, text) {
    var w = this.wl;
    if (this.phase !== 'wl' || !w || w.done || w.stage !== 'clue') return { ok: false, reason: '지금은 힌트를 낼 수 없어요.' };
    if (pid !== w.giverPid) return { ok: false, reason: '힌트를 내는 사람만 낼 수 있어요.' };
    var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 20);
    if (!t) return { ok: false, reason: '힌트를 입력해 주세요.' };
    this.wlClueFrom(pid, t, false);
    return { ok: true, clue: t };
  };
  QE.wlClueFrom = function (pid, text, auto) {
    var w = this.wl;
    if (!w || w.done || w.stage !== 'clue') return;
    w.clue = text; w.stage = 'guess'; w.guesses = {};
    w.deadline = Date.now() + 18000;
    if (w.timer) clearTimeout(w.timer);
    var self = this;
    var lv = w.r;
    w.timer = setTimeout(function () {
      if (self.phase !== 'wl' || !self.wl || self.wl.r !== lv || self.wl.stage !== 'guess') return;
      self.wlFinishRound();
    }, 18000);
    this.emit('wlClue', {
      t: 'wlClue', round: w.r, total: w.total, clue: w.clue, giverPid: pid, auto: !!auto,
      left: w.prompts[w.r - 1].left, right: w.prompts[w.r - 1].right, deadline: w.deadline, players: this.playerList()
    });
  };
  QE.submitWlGuess = function (pid, val) {
    var w = this.wl;
    if (this.phase !== 'wl' || !w || w.done || w.stage !== 'guess') return { ok: false, reason: '지금은 맞힐 수 없어요.' };
    if (pid === w.giverPid) return { ok: false, reason: '힌트를 낸 사람은 추측하지 않아요.' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: '플레이어를 찾을 수 없어요.' };
    if (w.guesses[pid]) return { ok: false, reason: '이미 제출했어요.' };
    val = Math.round(Number(val) * 10) / 10;
    if (!(val >= 1 && val <= 10)) return { ok: false, reason: '1~10 사이로 맞춰 주세요.' };
    w.guesses[pid] = val;
    var guessers = w.order.filter(function (x) { return x !== w.giverPid && self_alive(this, x); }, this);
    var done = 0;
    for (var i = 0; i < guessers.length; i++) if (w.guesses[guessers[i]] != null) done++;
    this.emit('wlAnswered', { t: 'wlAnswered', round: w.r, count: done, total: guessers.length, pid: pid });
    if (guessers.length > 0 && done >= guessers.length) {
      var self = this;
      if (w.timer) { clearTimeout(w.timer); w.timer = 0; }
      if (!w.nextTimer) {
        w.nextTimer = setTimeout(function () {
          if (self.wl) self.wl.nextTimer = 0;
          if (self.phase === 'wl' && self.wl === w && w.stage === 'guess') self.wlFinishRound();
        }, 350);
      }
    }
    return { ok: true, val: val };
  };
  function self_alive(eng, pid) { var p = eng.players.get(pid); return !!(p && p.connected); }
  QE.wlCheckAll = function () {
    var w = this.wl;
    if (this.phase !== 'wl' || !w || w.done || w.stage !== 'guess') return;
    var guessers = w.order.filter(function (x) { return x !== w.giverPid && self_alive(this, x); }, this);
    var done = 0;
    for (var i = 0; i < guessers.length; i++) if (w.guesses[guessers[i]] != null) done++;
    if (guessers.length > 0 && done >= guessers.length) {
      var self = this;
      if (w.timer) { clearTimeout(w.timer); w.timer = 0; }
      if (!w.nextTimer) {
        w.nextTimer = setTimeout(function () {
          if (self.wl) self.wl.nextTimer = 0;
          if (self.phase === 'wl' && self.wl === w && w.stage === 'guess') self.wlFinishRound();
        }, 350);
      }
    }
  };
  QE.wlScoreOf = function (val, center, half) {
    var dist = Math.abs(val - center);
    if (dist <= half + 0.001) return 100;
    return Math.max(0, Math.round(100 - (dist - half) * 60));
  };
  QE.wlFinishRound = function () {
    var w = this.wl;
    if (!w || w.done || w.stage === 'result') return;
    if (w.timer) { clearTimeout(w.timer); w.timer = 0; }
    if (w.nextTimer) { clearTimeout(w.nextTimer); w.nextTimer = 0; }
    w.stage = 'result';
    var self = this;
    var guesses = [], sum = 0, cnt = 0;
    for (var i = 0; i < w.order.length; i++) {
      var pid = w.order[i];
      if (pid === w.giverPid) continue;
      var p = this.players.get(pid);
      if (!p || !p.connected) continue;
      var v = w.guesses[pid];
      var sc = (v == null) ? 0 : this.wlScoreOf(v, w.center, w.half);
      w.scores[pid] = (w.scores[pid] || 0) + sc;
      guesses.push({ pid: pid, nick: p.nick, avatar: p.avatar, val: v == null ? null : v, score: sc, delta: (v == null ? null : Math.round(Math.abs(v - w.center) * 10) / 10) });
      sum += sc; cnt++;
    }
    var giverScore = cnt ? Math.round(sum / cnt) : 0;
    w.scores[w.giverPid] = (w.scores[w.giverPid] || 0) + giverScore;
    var gp = this.players.get(w.giverPid);
    var mm = this.miniMeta();
    guesses.sort(function (a, b) { return b.score - a.score; });
    this.emit('wlResult', {
      t: 'wlResult', round: w.r, total: w.total, center: w.center, half: w.half, clue: w.clue,
      left: w.prompts[w.r - 1].left, right: w.prompts[w.r - 1].right,
      guesses: guesses, giver: gp ? { pid: gp.pid, nick: gp.nick, avatar: gp.avatar, score: giverScore } : null,
      scores: w.scores, isLast: w.r >= w.total,
      ctxRound: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
    w.timer = setTimeout(function () {
      if (self.phase !== 'wl' || !self.wl) return;
      if (w.r >= w.total) self.finishWl(); else self.wlNextRound();
    }, 6500);
  };
  QE.finishWl = function () {
    var w = this.wl;
    if (!w || w.done) return;
    w.done = true;
    if (w.timer) { clearTimeout(w.timer); w.timer = 0; }
    if (w.graceTimer) { clearTimeout(w.graceTimer); w.graceTimer = 0; }
    var entries = [];
    var self = this;
    this.players.forEach(function (p) {
      var sc = w.scores[p.pid] || 0;
      entries.push({ pid: p.pid, nick: p.nick, avatar: p.avatar, score: sc, tie: -sc, detail: sc + '점' });
    });
    this.phase = 'm52Result';
    var payload = this.emitM52Result('wavelength', entries, {});
    this.emit('m52Result', payload);
    w.nextTimer = setTimeout(function () {
      if (self.wl) self.wl.nextTimer = 0;
      if (self.phase === 'm52Result') { self.afterWlResult(); }
    }, 5600);
  };
  QE.afterWlResult = function () {
    if (this.phase !== 'm52Result') return;
    if (this.wl && this.wl.nextTimer) clearTimeout(this.wl.nextTimer);
    this.wl = null;
    this.afterMiniResult('wavelength');
  };

  // ================= 8) 나만 아는 금기어 힌트 (Just One) =================
  QE.startJoGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    this.phase = 'jo';
    var now = Date.now();
    var words = shuffle((this.taboo && this.taboo.length ? this.taboo : QS.TABOO).slice()).slice(0, 2);
    var ord = this.activePlayers().slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    this.jo = {
      r: 0, total: words.length, items: words, order: ord.map(function (p) { return p.pid; }),
      guesserPid: null, hints: {}, stage: 'idle', scores: {}, options: [], ansIdx: 0,
      deadline: 0, timer: 0, nextTimer: 0, done: false, graceUntil: now + QS.M52_GRACE_MS
    };
    var self = this;
    this.jo.graceTimer = setTimeout(function () {
      if (self.phase !== 'jo' || !self.jo || self.jo.done) return;
      self.joNextRound();
    }, QS.M52_GRACE_MS);
    this.joEmitRound(true);
  };
  QE.joEmitRound = function (isGrace) {
    var j = this.jo, mm = this.miniMeta();
    var item = j.items[Math.max(0, j.r - 1)] || j.items[0];
    var gpid = j.guesserPid || j.order[(j.r || 1) - 1 < 0 ? 0 : (j.r - 1) % Math.max(1, j.order.length)];
    if (!isGrace) gpid = j.guesserPid;
    var gp = this.players.get(gpid);
    this.emit('joRound', {
      t: 'joRound', round: isGrace ? 0 : j.r, total: j.total, grace: !!isGrace, graceUntil: j.graceUntil,
      guesser: gp ? { pid: gp.pid, nick: gp.nick, avatar: gp.avatar } : null,
      wordLen: item.word.length, stage: 'clue', hintMs: 15000, deadline: j.deadline,
      ctxRound: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
  };
  QE.joNextRound = function () {
    var j = this.jo;
    if (!j || j.done) return;
    j.r++;
    if (j.r > j.total) { this.finishJo(); return; }
    var item = j.items[j.r - 1];
    j.guesserPid = j.order[(j.r - 1) % j.order.length];
    j.hints = {}; j.stage = 'hint';
    j.deadline = Date.now() + 18000;
    var self = this;
    if (j.timer) clearTimeout(j.timer);
    var lv = j.r;
    j.timer = setTimeout(function () {
      if (self.phase !== 'jo' || !self.jo || self.jo.r !== lv || self.jo.stage !== 'hint') return;
      self.joCloseHints();
    }, 18000);
    var mm = this.miniMeta();
    var gp = this.players.get(j.guesserPid);
    this.emit('joRound', {
      t: 'joRound', round: j.r, total: j.total, grace: false, stage: 'clue',
      guesser: gp ? { pid: gp.pid, nick: gp.nick, avatar: gp.avatar } : null,
      wordLen: item.word.length, hintMs: 18000, deadline: j.deadline,
      ctxRound: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
    // 제시어·금기어는 추측자 외 참가자 폰에만
    var ord = j.order;
    for (var i = 0; i < ord.length; i++) {
      if (ord[i] === j.guesserPid) continue;
      var p = this.players.get(ord[i]);
      if (p && p.connected) this.emit('joWord', { t: 'joWord', pid: ord[i], round: j.r, total: j.total, word: item.word, banned: item.banned.slice(), deadline: j.deadline, ctxRound: this.miniMeta().round });
    }
  };
  QE.submitJoHint = function (pid, text) {
    var j = this.jo;
    if (this.phase !== 'jo' || !j || j.done || j.stage !== 'hint') return { ok: false, reason: '지금은 힌트를 낼 수 없어요.' };
    if (pid === j.guesserPid) return { ok: false, reason: '추측자는 힌트를 낼 수 없어요.' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: '플레이어를 찾을 수 없어요.' };
    if (j.hints[pid]) return { ok: false, reason: '이미 제출했어요.' };
    var raw = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 20);
    if (!raw) return { ok: false, reason: '단어를 입력해 주세요.' };
    var word = raw.split(' ')[0].slice(0, 10);
    var item = j.items[j.r - 1];
    var norm = word.toLowerCase();
    var status = 'ok';
    if (norm === item.word.toLowerCase()) status = 'answer';
    else {
      for (var b = 0; b < item.banned.length; b++) {
        if (norm.indexOf(item.banned[b].toLowerCase()) >= 0) { status = 'banned'; break; }
      }
    }
    j.hints[pid] = { pid: pid, nick: p.nick, avatar: p.avatar, text: word, norm: norm, status: status };
    var hinters = this.joHinters();
    var done = 0;
    for (var i = 0; i < hinters.length; i++) if (j.hints[hinters[i]]) done++;
    this.emit('joAnswered', { t: 'joAnswered', round: j.r, count: done, total: hinters.length, pid: pid });
    if (hinters.length === 0 || done >= hinters.length) this.joCloseHints();
    return { ok: true };
  };
  QE.joHinters = function () {
    var j = this.jo, out = [];
    for (var i = 0; i < j.order.length; i++) {
      var pid = j.order[i];
      if (pid === j.guesserPid) continue;
      var p = this.players.get(pid);
      if (p && p.connected) out.push(pid);
    }
    return out;
  };
  QE.joCheckAll = function () {
    var j = this.jo;
    if (this.phase !== 'jo' || !j || j.done) return;
    if (j.stage === 'hint') {
      var hinters = this.joHinters(), done = 0;
      for (var i = 0; i < hinters.length; i++) if (j.hints[hinters[i]]) done++;
      if (hinters.length === 0 || done >= hinters.length) this.joCloseHints();
    }
  };
  QE.joCloseHints = function () {
    var j = this.jo;
    if (!j || j.done || j.stage !== 'hint') return;
    if (j.timer) { clearTimeout(j.timer); j.timer = 0; }
    j.stage = 'guess';
    var self = this;
    // 중복 단어 자동 삭제
    var counts = {};
    Object.keys(j.hints).forEach(function (pid) { var h = j.hints[pid]; if (h.status === 'ok') counts[h.norm] = (counts[h.norm] || 0) + 1; });
    var list = [];
    Object.keys(j.hints).forEach(function (pid) {
      var h = j.hints[pid];
      var st = h.status;
      if (st === 'ok' && counts[h.norm] > 1) st = 'dup';
      h.final = st;
      list.push({ pid: pid, nick: h.nick, avatar: h.avatar, text: h.text, status: st });
    });
    list.sort(function (a, b) { return (a.status === 'ok' ? 0 : 1) - (b.status === 'ok' ? 0 : 1); });
    var item = j.items[j.r - 1];
    var others = shuffle((this.taboo && this.taboo.length ? this.taboo : QS.TABOO).filter(function (t) { return t.word !== item.word; }).map(function (t) { return t.word; })).slice(0, 3);
    var opts = shuffle([item.word].concat(others));
    j.options = opts; j.ansIdx = opts.indexOf(item.word);
    j.deadline = Date.now() + 10000;
    var lv = j.r;
    j.timer = setTimeout(function () {
      if (self.phase !== 'jo' || !self.jo || self.jo.r !== lv || self.jo.stage !== 'guess') return;
      self.joPick(null, true);
    }, 10000);
    this.emit('joHints', {
      t: 'joHints', round: j.r, total: j.total, hints: list, guesserPid: j.guesserPid, deadline: j.deadline,
      stage: 'guess', wordLen: item.word.length, players: this.playerList()
    });
    var gp = this.players.get(j.guesserPid);
    if (gp && gp.connected) this.emit('joGuess', { t: 'joGuess', pid: gp.pid, round: j.r, total: j.total, options: opts.slice(), deadline: j.deadline, ctxRound: this.miniMeta().round });
  };
  QE.submitJoPick = function (pid, choice) {
    var j = this.jo;
    if (this.phase !== 'jo' || !j || j.done || j.stage !== 'guess') return { ok: false, reason: '지금은 고를 수 없어요.' };
    if (pid !== j.guesserPid) return { ok: false, reason: '추측자만 고를 수 있어요.' };
    choice = Math.round(Number(choice));
    if (!(choice >= 0 && choice <= 3)) return { ok: false, reason: '보기를 골라 주세요.' };
    this.joPick(choice, false);
    return { ok: true };
  };
  QE.joPick = function (choice, timeout) {
    var j = this.jo;
    if (!j || j.done || j.stage !== 'guess') return;
    if (j.timer) { clearTimeout(j.timer); j.timer = 0; }
    j.stage = 'result';
    var item = j.items[j.r - 1];
    var correct = (choice != null && choice === j.ansIdx);
    var gains = {};
    if (correct) {
      j.scores[j.guesserPid] = (j.scores[j.guesserPid] || 0) + 100; gains[j.guesserPid] = 100;
      Object.keys(j.hints).forEach(function (pid) {
        if (j.hints[pid].final === 'ok') {
          j.scores[pid] = (j.scores[pid] || 0) + 40; gains[pid] = 40;
        }
      });
    }
    var list = [];
    Object.keys(j.hints).forEach(function (pid) {
      var h = j.hints[pid];
      list.push({ pid: pid, nick: h.nick, avatar: h.avatar, text: h.text, status: h.final });
    });
    list.sort(function (a, b) { return (a.status === 'ok' ? 0 : 1) - (b.status === 'ok' ? 0 : 1); });
    var self = this;
    var gp = this.players.get(j.guesserPid);
    this.emit('joResult', {
      t: 'joResult', round: j.r, total: j.total, word: item.word, correct: correct, choice: choice == null ? null : choice,
      ansIdx: j.ansIdx, options: j.options.slice(), timeout: !!timeout,
      guesser: gp ? { pid: gp.pid, nick: gp.nick, avatar: gp.avatar } : null,
      hints: list, gains: gains, scores: j.scores, isLast: j.r >= j.total,
      ctxRound: this.miniMeta().round, test: this.miniMeta().test, nextRound: this.miniMeta().nextRound, players: this.playerList()
    });
    j.nextTimer = setTimeout(function () {
      if (self.phase !== 'jo' || !self.jo) return;
      if (j.r >= j.total) self.finishJo(); else self.joNextRound();
    }, 6500);
  };
  QE.finishJo = function () {
    var j = this.jo;
    if (!j || j.done) return;
    j.done = true;
    if (j.timer) { clearTimeout(j.timer); j.timer = 0; }
    if (j.graceTimer) { clearTimeout(j.graceTimer); j.graceTimer = 0; }
    var self = this;
    var entries = [];
    this.players.forEach(function (p) {
      var sc = j.scores[p.pid] || 0;
      entries.push({ pid: p.pid, nick: p.nick, avatar: p.avatar, score: sc, tie: -sc, detail: sc + '점' });
    });
    this.phase = 'm52Result';
    var payload = this.emitM52Result('justone', entries, {});
    this.emit('m52Result', payload);
    j.nextTimer = setTimeout(function () {
      if (self.jo) self.jo.nextTimer = 0;
      if (self.phase === 'm52Result') { self.afterJoResult(); }
    }, 5600);
  };
  QE.afterJoResult = function () {
    if (this.phase !== 'm52Result') return;
    if (this.jo && this.jo.nextTimer) clearTimeout(this.jo.nextTimer);
    this.jo = null;
    this.afterMiniResult('justone');
  };

  // ================= 9) 1초 소리 퀴즈 =================
  QE.startSnGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    this.phase = 'sn';
    var now = Date.now();
    var items = shuffle(QS.SNDQ.slice()).slice(0, 6).map(function (it) {
      var opts = shuffle(it.opts.slice());
      var ai = opts.indexOf(it.name); if (ai < 0) ai = 0;
      return { id: it.id, name: it.name, options: opts, ans: ai };
    });
    this.sn = {
      r: -1, total: items.length, items: items, answers: {}, scores: {}, done: false, stage: 'grace',
      deadline: 0, timer: 0, nextTimer: 0, graceUntil: now + QS.M52_GRACE_MS
    };
    var self = this;
    this.sn.graceTimer = setTimeout(function () {
      if (self.phase !== 'sn' || !self.sn || self.sn.done) return;
      self.snNextRound();
    }, QS.M52_GRACE_MS);
    var mm = this.miniMeta();
    this.emit('snGrace', { t: 'snGrace', graceUntil: this.sn.graceUntil, total: items.length, ctxRound: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList() });
  };
  QE.snNextRound = function () {
    var s = this.sn;
    if (!s || s.done) return;
    s.r++;
    if (s.r >= s.total) { this.finishSn(); return; }
    var it = s.items[s.r];
    s.stage = 'play';
    s.deadline = Date.now() + 4200;
    var self = this, lv = s.r;
    if (s.timer) clearTimeout(s.timer);
    s.timer = setTimeout(function () {
      if (self.phase !== 'sn' || !self.sn || self.sn.r !== lv || self.sn.stage !== 'play') return;
      self.snReveal();
    }, 4200);
    var mm = this.miniMeta();
    this.emit('snRound', {
      t: 'snRound', round: s.r + 1, total: s.total, sound: it.id, options: it.options.slice(), ms: 4200, deadline: s.deadline,
      ctxRound: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
  };
  QE.submitSn = function (pid, msg) {
    var s = this.sn;
    if (this.phase !== 'sn' || !s || s.done || s.stage !== 'play') return { ok: false, reason: '지금은 답할 수 없어요.' };
    if (Number(msg.round) !== s.r + 1) return { ok: false, reason: 'stale' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: 'noplayer' };
    if (s.answers[pid]) return { ok: false, reason: 'dup' };
    var choice = Math.round(Number(msg.choice));
    if (!(choice >= 0 && choice <= 3)) return { ok: false, reason: 'bad' };
    var it = s.items[s.r];
    var correct = (choice === it.ans);
    var pts = 0;
    if (correct) {
      var before = 0;
      this.players.forEach(function (pl) { var a = s.answers[pl.pid]; if (a && a.correct) before++; });
      pts = [100, 80, 60, 50][Math.min(before, 3)];
      s.scores[pid] = (s.scores[pid] || 0) + pts;
    }
    s.answers[pid] = { choice: choice, correct: correct, pts: pts, ms: Math.max(0, Math.round(Number(msg.ms) || 0)) };
    var active = this.activePlayers(), done = 0;
    for (var i = 0; i < active.length; i++) if (s.answers[active[i].pid]) done++;
    this.emit('snAnswered', { t: 'snAnswered', round: s.r + 1, count: done, total: active.length, pid: pid });
    if (active.length > 0 && done >= active.length) this.snEndSoon(250);
    return { ok: true, correct: correct, pts: pts };
  };
  QE.snCheckAll = function () {
    var s = this.sn;
    if (this.phase !== 'sn' || !s || s.done || s.stage !== 'play') return;
    var active = this.activePlayers(), done = 0;
    for (var i = 0; i < active.length; i++) if (s.answers[active[i].pid]) done++;
    if (active.length > 0 && done >= active.length) this.snEndSoon(250);
  };
  QE.snEndSoon = function (delay) {
    var s = this.sn;
    if (!s || s.nextTimer || s.stage !== 'play') return;
    var self = this;
    if (s.timer) { clearTimeout(s.timer); s.timer = 0; }
    s.nextTimer = setTimeout(function () {
      if (self.sn) self.sn.nextTimer = 0;
      if (self.phase === 'sn' && self.sn === s && s.stage === 'play') self.snReveal();
    }, delay || 250);
  };
  QE.snReveal = function () {
    var s = this.sn;
    if (!s || s.done || s.stage === 'reveal') return;
    if (s.timer) { clearTimeout(s.timer); s.timer = 0; }
    if (s.nextTimer) { clearTimeout(s.nextTimer); s.nextTimer = 0; }
    s.stage = 'reveal';
    var it = s.items[s.r];
    var self = this;
    var picks = [];
    this.players.forEach(function (p) {
      var a = s.answers[p.pid];
      picks.push({ pid: p.pid, nick: p.nick, avatar: p.avatar, choice: a ? a.choice : null, correct: !!(a && a.correct), pts: a ? a.pts : 0 });
    });
    picks.sort(function (a, b) { return b.pts - a.pts; });
    this.emit('snReveal', {
      t: 'snReveal', round: s.r + 1, total: s.total, ans: it.ans, name: it.name, sound: it.id,
      options: it.options.slice(), picks: picks, scores: s.scores, isLast: s.r + 1 >= s.total,
      ctxRound: this.miniMeta().round, test: this.miniMeta().test, nextRound: this.miniMeta().nextRound, players: this.playerList()
    });
    s.timer = setTimeout(function () {
      if (self.phase !== 'sn' || !self.sn || self.sn !== s) return;
      s.stage = 'between'; s.answers = {};
      self.snNextRound();
    }, 1700);
  };
  QE.finishSn = function () {
    var s = this.sn;
    if (!s || s.done) return;
    s.done = true;
    if (s.timer) { clearTimeout(s.timer); s.timer = 0; }
    if (s.graceTimer) { clearTimeout(s.graceTimer); s.graceTimer = 0; }
    var self = this;
    var entries = [];
    this.players.forEach(function (p) {
      var sc = s.scores[p.pid] || 0;
      entries.push({ pid: p.pid, nick: p.nick, avatar: p.avatar, score: sc, tie: -sc, detail: sc + '점' });
    });
    this.phase = 'm52Result';
    var payload = this.emitM52Result('sound1s', entries, {});
    this.emit('m52Result', payload);
    s.nextTimer = setTimeout(function () {
      if (self.sn) self.sn.nextTimer = 0;
      if (self.phase === 'm52Result') { self.afterSnResult(); }
    }, 5600);
  };
  QE.afterSnResult = function () {
    if (this.phase !== 'm52Result') return;
    if (this.sn && this.sn.nextTimer) clearTimeout(this.sn.nextTimer);
    this.sn = null;
    this.afterMiniResult('sound1s');
  };

  // ================= 10) 라우팅 · 아케이드(미니게임 천국) =================
  QE.startMinigame = function (id, ctx) {
    switch (id) {
      case 'dice': case 'blockpull': case 'burger': case 'mugunghwa': case 'mash': case 'zoomout':
        this.startG52(id, ctx); break;
      case 'count31': this.startC31Game(ctx); break;
      case 'wavelength': this.startWlGame(ctx); break;
      case 'justone': this.startJoGame(ctx); break;
      case 'sound1s': this.startSnGame(ctx); break;
      case 'mole': this.startMoleGame(ctx); break;
      case 'stop': this.startStopGame(ctx); break;
      case 'odd': this.startOddGame(ctx); break;
      case 'traffic': this.startTrafficGame(ctx); break;
      case 'simon': this.startSimonGame(ctx); break;
      case 'cup':
      default: this.startCupGame(ctx); break;
    }
  };
  QE.buildMiniPlan = function (pickedId) {
    var ids = (QS.MINI_ROT_IDS || QS.MINIGAME_IDS).slice();
    var rot = this.loadMiniRot() % ids.length;
    var rotated = ids.slice(rot).concat(ids.slice(0, rot));
    var plan = rotated.slice(0, 3);
    if (pickedId && ids.indexOf(pickedId) >= 0) {
      plan = [pickedId].concat(plan.filter(function (x) { return x !== pickedId; })).slice(0, 3);
      for (var i = 0; i < rotated.length && plan.length < 3; i++) if (plan.indexOf(rotated[i]) < 0) plan.push(rotated[i]);
    }
    this.saveMiniRot((rot + 1) % ids.length);
    return plan;
  };
  QE.afterMiniResult = function (id) {
    var ctx = this.miniCtx || {};
    if (this.mode === 'arcade') {
      this.miniCtx = null;
      this.phase = 'arcade';
      this.arcade = this.arcade || { played: [] };
      if (!ctx.test) this.arcade.played.push(id);
      this.emit('arcade', this.arcadePayload(id));
      return;
    }
    origAfterMiniResult.call(this, id);
  };
  QE.arcadePayload = function (lastId) {
    return {
      t: 'arcade', at: 'menu', lastId: lastId || null,
      played: this.arcade && this.arcade.played ? this.arcade.played.slice() : [],
      games: QS.MINIGAME_IDS.slice(), hostPid: this.hostPid, players: this.playerList()
    };
  };
  // 🎮 미니게임 천국 시작: 퀴즈 판 없이 미니게임만 골라서 연속 플레이
  QE.startArcade = function () {
    if (this.phase !== 'lobby') return false;
    this.clearAllTimers();
    this.resetPerGamePlayerState();
    this.mode = 'arcade';
    this.cfg = { mode: 'arcade' };
    this.rounds = []; this.seq = []; this.miniPlan = []; this.miniCtx = null;
    this.arcade = { played: [] };
    this.phase = 'arcade';
    this.emit('arcade', this.arcadePayload(null));
    return true;
  };
  QE.arcadePick = function (id) {
    if (this.mode !== 'arcade' || this.phase !== 'arcade') return { ok: false, reason: '미니게임 천국에서만 고를 수 있어요.' };
    var gid = (id && QS.MINIGAME_IDS.indexOf(id) >= 0) ? id : QS.MINIGAME_IDS[Math.floor(Math.random() * QS.MINIGAME_IDS.length)];
    this.startMinigame(gid, { round: 0, test: false, arcade: true });
    return { ok: true, id: gid };
  };
  QE.arcadeRandom = function () {
    if (this.mode !== 'arcade' || this.phase !== 'arcade') return { ok: false };
    var played = (this.arcade && this.arcade.played) || [];
    var cand = QS.MINIGAME_IDS.filter(function (x) { return played.indexOf(x) < 0; });
    if (!cand.length) cand = QS.MINIGAME_IDS.slice();
    return this.arcadePick(cand[Math.floor(Math.random() * cand.length)]);
  };
  QE.exitArcade = function () {
    if (this.mode !== 'arcade') return false;
    origRestart.call(this);
    return true;
  };

  // restart / clearAllTimers 확장
  QE.clearAllTimers = function () {
    origClearAllTimers.call(this);
    var self = this;
    ['g52', 'g31', 'wl', 'jo', 'sn'].forEach(function (k) {
      var st = self[k];
      if (!st) return;
      if (st.timer) clearTimeout(st.timer);
      if (st.turnTimer) clearTimeout(st.turnTimer);
      if (st.nextTimer) clearTimeout(st.nextTimer);
      if (st.graceTimer) clearTimeout(st.graceTimer);
      if (st.endTimer) clearTimeout(st.endTimer);
      if (st.timers && st.timers.length) { for (var i = 0; i < st.timers.length; i++) clearTimeout(st.timers[i]); }
      self[k] = null;
    });
    if (this.miniRoul) {
      if (this.miniRoul.timer) clearTimeout(this.miniRoul.timer);
      if (this.miniRoul.after) clearTimeout(this.miniRoul.after);
      this.miniRoul = null;
    }
  };
  QE.restart = function () {
    origRestart.call(this);
    this.g52 = null; this.g31 = null; this.wl = null; this.jo = null; this.sn = null; this.arcade = null; this.miniRoul = null; this.forcedMini = null;
  };

  // goNext 확장(결과 화면에서 수동 '다음' 클릭)
  QE.goNext = function () {
    if (this.phase === 'm52Result') {
      if (this.g52) { this.afterG52Result(); return; }
      if (this.wl) { this.afterWlResult(); return; }
      if (this.jo) { this.afterJoResult(); return; }
      if (this.sn) { this.afterSnResult(); return; }
    }
    if (this.phase === 'c31Result') { this.afterC31Result(); return; }
    origGoNext.call(this);
  };



  // ================= 11) 🎰 미니게임 룰렛 (라운드마다 1회 · 최근 중복 방지) =================
  QE.loadMiniRecent = function () {
    try {
      var a = JSON.parse(localStorage.getItem(QS.MINI_RECENT_KEY) || '[]');
      if (!Array.isArray(a)) return [];
      return a.filter(function (x) { return QS.MINIGAME_IDS.indexOf(x) >= 0; });
    } catch (e) { return []; }
  };
  QE.saveMiniRecent = function (arr) {
    try { localStorage.setItem(QS.MINI_RECENT_KEY, JSON.stringify(arr.slice(-QS.MINI_RECENT_MAX))); } catch (e) {}
  };
  QE.pickMiniRoulette = function () {
    var all = QS.MINIGAME_IDS.slice();
    var recent = this.loadMiniRecent();
    var pool = all.filter(function (id) { return recent.indexOf(id) < 0; });
    if (!pool.length) { recent = []; pool = all.slice(); }
    var picked;
    if (this.forcedMini && all.indexOf(this.forcedMini) >= 0) { picked = this.forcedMini; this.forcedMini = null; }
    else picked = pool[Math.floor(Math.random() * pool.length)];
    // 룰렛 칸 12개: 최근에 안 나온 게임들 위주로 채우고 최종 칸에 picked
    var n = 12;
    var slots = [];
    for (var i = 0; i < n; i++) slots.push(pool[Math.floor(Math.random() * pool.length)]);
    var finalIdx = Math.floor(Math.random() * n);
    slots[finalIdx] = picked;
    // 최근 목록 갱신(picked 맨 뒤로)
    recent = recent.filter(function (x) { return x !== picked; });
    recent.push(picked);
    this.saveMiniRecent(recent);
    return { picked: picked, slots: slots, finalIdx: finalIdx, recent: recent };
  };
  QE.startMiniRoulette = function (round) {
    this.clearTimers();
    if (this.miniRoul && this.miniRoul.timer) clearTimeout(this.miniRoul.timer);
    if (this.miniRoul && this.miniRoul.after) clearTimeout(this.miniRoul.after);
    this.phase = 'miniRoulette';
    var r = this.pickMiniRoulette();
    var def = QS.MINI58(r.picked) || {};
    var spinMs = 3600, holdMs = 2300;
    this.miniRoul = { round: round || 1, picked: r.picked, slots: r.slots, finalIdx: r.finalIdx, spinMs: spinMs, holdMs: holdMs, timer: 0, after: 0 };
    var self = this;
    var mm = this.miniMeta();
    var payload = {
      t: 'miniRoulette', round: round || 1, slots: r.slots.map(function (id) {
        var g = QS.MINI58(id) || {};
        return { id: id, icon: g.icon || '', name: g.name || id, img: g.img || '', sub: g.sub || '', bonus: g.bonus || '' };
      }),
      finalIdx: r.finalIdx, spinMs: spinMs, holdMs: holdMs,
      picked: { id: def.id || r.picked, icon: def.icon || '', name: def.name || r.picked, sub: def.sub || '', img: def.img || '', bonus: def.bonus || '' },
      ctxRound: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    };
    this.emit('miniRoulette', payload);
    this.miniRoul.timer = setTimeout(function () {
      if (self.phase !== 'miniRoulette' || !self.miniRoul) return;
      self.emit('miniRouletteResult', {
        t: 'miniRouletteResult', round: payload.round, idx: r.finalIdx, slots: payload.slots, picked: payload.picked,
        ctxRound: mm.round, test: mm.test, nextRound: mm.nextRound, players: self.playerList()
      });
    }, spinMs);
    this.miniRoul.after = setTimeout(function () {
      if (self.phase !== 'miniRoulette' || !self.miniRoul) return;
      var id = self.miniRoul.picked;
      var rnd = self.miniRoul.round;
      self.miniRoul = null;
      self.startMinigame(id, { round: rnd, test: false });
    }, spinMs + holdMs);
  };
  // 라운드 종료 → R1~R3: 🎰 미니게임 룰렛 / R4: 하극상 룰렛 → 미니게임 룰렛 → R5
  QE.endRound = function () {
    var rd = this.rounds[this.roundIndex - 1];
    if (!rd) { this.finish(); return; }
    rd.done = true;
    var best = null;
    this.players.forEach(function (p) {
      if (!best) { best = p; return; }
      if (p.roundGained > best.roundGained) best = p;
      else if (p.roundGained === best.roundGained && p.score > best.score) best = p;
    });
    if (best && best.roundGained > 0) rd.winner = { pid: best.pid, nick: best.nick, avatar: best.avatar, gained: best.roundGained };
    else rd.winner = null;
    if (this.roundIndex >= QS.BOARD_ROUNDS) { this.finish(); return; }
    if (this.roundIndex === 4) { this.startRoulette(); return; }
    this.startMiniRoulette(this.roundIndex);
  };
  QE.afterRouletteResult = function () {
    if (this.phase !== 'rouletteResult') return;
    if (this.roulette && this.roulette.nextTimer) clearTimeout(this.roulette.nextTimer);
    this.roulette = null;
    this.startMiniRoulette(4);
  };

  // ================= 10.5) 기존 2종에도 3-2-1 유예 적용 (신호등 · 사이먼) =================
  QE.startTrafficGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    this.phase = 'traffic';
    var now = Date.now(), grace = QS.M52_GRACE_MS, banner = QS.M52_BANNER_MS;
    var wait = Math.round(QS.TRAFFIC_MIN_MS + Math.random() * (QS.TRAFFIC_MAX_MS - QS.TRAFFIC_MIN_MS));
    var delay = banner + grace + wait;
    this.traffic = {
      delayMs: wait, graceMs: grace, greenAt: now + delay, deadline: now + delay + QS.TRAFFIC_WAIT_MS,
      results: {}, done: false, timers: [], nextTimer: 0
    };
    var self = this;
    var mm = this.miniMeta();
    this.emit('trafficStart', {
      t: 'trafficStart', delayMs: delay, graceMs: grace, bannerMs: banner, waitMs: QS.TRAFFIC_WAIT_MS, minMs: QS.TRAFFIC_MIN_MS, maxMs: QS.TRAFFIC_MAX_MS,
      round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
    this.traffic.timers.push(setTimeout(function () {
      if (self.phase === 'traffic' && self.traffic && !self.traffic.done) self.finishTrafficGame();
    }, delay + QS.TRAFFIC_WAIT_MS + 900));
  };

  QE.startSimonGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    this.phase = 'simon';
    var alive = {};
    this.activePlayers().forEach(function (p) { alive[p.pid] = true; });
    this.simon = {
      level: 0, seq: [], alive: alive, best: {}, clearedMs: {}, results: {}, responded: {},
      stage: 'idle', deadline: 0, levelStartAt: 0, done: false,
      timer: 0, showTimer: 0, endTimer: 0, nextTimer: 0
    };
    var self = this;
    var mm = this.miniMeta();
    this.emit('simonStart', { t: 'simonStart', graceMs: QS.M52_GRACE_MS, bannerMs: QS.M52_BANNER_MS, graceUntil: Date.now() + QS.M52_BANNER_MS + QS.M52_GRACE_MS, round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList() });
    this.simon.showTimer = setTimeout(function () {
      if (self.simon) self.simon.showTimer = 0;
      if (self.phase === 'simon' && self.simon && !self.simon.done) {
        if (!self.simonAliveList().length) { self.finishSimonGame(); return; }
        self.emitSimonLevel();
      }
    }, QS.M52_BANNER_MS + QS.M52_GRACE_MS + 450);
  };

  window.__qsEngine52Ready = true;
})();
