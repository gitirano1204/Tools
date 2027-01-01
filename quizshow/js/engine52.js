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
    this.totalRounds = QS.clampRounds(opts.rounds || QS.DEFAULT_ROUNDS);
    this.cfg = {
      mode: opts.mode || 'board', count: this.classicCount, rounds: this.totalRounds,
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
    this.g52Live = {};
    this.miniPlan = [];
    this.forcedMini = (opts.miniPick && QS.MINIGAME_IDS.indexOf(opts.miniPick) >= 0) ? opts.miniPick : null;
    if (this.mode === 'board') {
      QS.setRoundCount(this.totalRounds);
      this.miniPlan = this.buildMiniPlan(opts.miniPick || null, this.totalRounds - 1);
    }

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
      for (var r = 1; r <= this.totalRounds; r++) {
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
      if (this.phase === 'bombtoss' && this.gbt && !this.gbt.done) this.btCheckTurn();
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
      t: 'moleStart', ms: this.mole.ms, startAt: this.mole.startAt, endAt: this.mole.endAt, sentAt: this.mole.sentAt || Date.now(),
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
      ms: QS.MOLE_MS, graceMs: grace, bannerMs: banner, sentAt: now, startAt: now + banner + grace, endAt: now + banner + grace + QS.MOLE_MS,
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

  // ================= 3) 숨은 그림 찾기 60초 시간제 (v5.4: 배경 3장 · 그림마다 숨은 물건 5개) =================
  QE.oddPayload = function () {
    var mm = this.miniMeta();
    var tn = Date.now();
    return {
      t: 'oddStart', ms: this.odd.ms, graceMs: this.odd.graceMs, bannerMs: this.odd.bannerMs || 0, startAt: this.odd.startAt, endAt: this.odd.endAt,
      sentAt: tn, remainingMs: Math.max(0, this.odd.endAt - tn),   // v5.5: 재접속 폰도 남은 시간만 받아 로컬 시계로 정렬
      boards: this.odd.boards.slice(), foundPer: QS.HID_FOUND_PER, bonusTable: QS.ODD_BONUS.slice(),
      round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList(),
      rules: { boards: this.odd.boards.length, foundPer: QS.HID_FOUND_PER }
    };
  };
  QE.startOddGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    this.phase = 'odd';
    var now = Date.now(), grace = QS.M52_GRACE_MS, banner = QS.M52_BANNER_MS;
    this.odd = {
      ms: QS.HID_MS, graceMs: grace, bannerMs: banner, sentAt: now, startAt: now + banner + grace, endAt: now + banner + grace + QS.HID_MS,
      boards: QS.hiddenOrder(), results: {}, progress: {}, done: false, timers: [], nextTimer: 0
    };
    var self = this;
    this.emit('oddStart', this.oddPayload());
    this.odd.timers.push(setTimeout(function () {
      if (self.phase === 'odd' && self.odd && !self.odd.done) self.finishOddGame();
    }, banner + grace + QS.HID_MS + 1400));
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
    var boards = Math.max(0, Math.min(QS.HID_BOARDS_N, Math.round(Number(msg.boards) || 0)));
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
    msg = msg || {};
    var board = Math.max(0, Math.min(QS.HID_BOARDS_N - 1, Math.round(Number(msg.board) || 0)));
    var item = (msg.item == null) ? -1 : Math.max(0, Math.min(QS.HID_FOUND_PER - 1, Math.round(Number(msg.item) || 0)));
    this.odd.progress[pid] = { found: Math.max(0, Math.round(Number(msg.found) || 0)), score: Math.max(0, Math.round(Number(msg.score) || 0)), board: board, item: item };
    var pr = this.odd.progress[pid];
    this.emit('oddProg', { t: 'oddProg', pid: pid, found: pr.found, score: pr.score, board: pr.board, item: pr.item });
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
      t: 'oddResult', gid: 'odd', title: '숨은 그림 찾기', results: list, bonusTable: QS.ODD_BONUS.slice(),
      boards: this.odd.boards.slice(), autoNextMs: QS.HID_RESULT_MS, round: mm.round, test: mm.test, nextRound: mm.nextRound,
      players: this.playerList()
    });
    this.odd.nextTimer = setTimeout(function () {
      if (self.odd) self.odd.nextTimer = 0;
      if (self.phase === 'oddResult') self.afterOddResult();
    }, QS.HID_RESULT_MS);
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

  // ================= 5) 자체 완결형 M52 (dice·blockpull·mash·zoomout + v5.4 신규 stroop·hilow·numtouch·compare·pairmatch) =================
  QE.g52Data = function (id) {
    var seed = (Math.floor(Math.random() * 1e9) + 1) % 2147483647;
    if (id === 'dice') return { seed: seed, data: QS.m52DiceData(seed), durMs: 12000 };
    if (id === 'blockpull') return { seed: seed, data: QS.m52BlockData(seed), durMs: 15000 };
    if (id === 'mash') return { seed: seed, data: { durMs: 10000 }, durMs: 10000 };
    // v5.4 신규 5종 (폰 완결형 · 지연 영향 최소화)
    if (id === 'stroop') { var sd = QS.m52StroopData(seed); return { seed: seed, data: sd, durMs: sd.durMs }; }
    if (id === 'hilow') { var hd = QS.m52HilowData(seed); return { seed: seed, data: hd, durMs: hd.durMs }; }
    if (id === 'numtouch') { var nd = QS.m52NumtouchData(); return { seed: seed, data: nd, durMs: nd.durMs }; }
    if (id === 'compare') { var cd = QS.m52CompareData(seed); return { seed: seed, data: cd, durMs: cd.durMs }; }
    if (id === 'pairmatch') { var pd = QS.m52PairmatchData(); return { seed: seed, data: pd, durMs: pd.durMs }; }
    // v5.7 신규 2종 (폰 완결형)
    if (id === 'montage') { var md = QS.m52MontageData(seed); return { seed: seed, data: md, durMs: md.durMs }; }
    if (id === 'receipt') { var rdta = QS.m52ReceiptData(seed); return { seed: seed, data: rdta, durMs: rdta.durMs }; }
    if (id === 'zoomout') {
      // v5.3: 포켓몬 사진 + 사물·음식·동물 이미지(assets/zoomout)를 섞어 4지선다 5문항
      var rounds = [];
      var usedNames = {};
      var items = (QS.ZOOM_ITEMS || []).slice();
      var re = QS.rngFrom ? QS.rngFrom(seed) : function () { return Math.random(); };
      // v5.3 (#92095): 포켓몬은 20% 이하(5문항 중 0~1문항, 가끔 깜짝 등장) · 나머지 80%+ 는 사물·음식·동물
      var wantObj = (re() < 0.55) ? 5 : 4;
      var objSeen = (this.seenMap['ZOOM-OBJ'] || []);
      var objFresh = shuffle(items.filter(function (it) { return objSeen.indexOf(it.id) < 0; }));
      var objPick = (objFresh.length >= wantObj ? objFresh : shuffle(items)).slice(0, wantObj);
      for (var oi = 0; oi < objPick.length; oi++) {
        var it = objPick[oi];
        var others = shuffle(items.filter(function (x) { return x.id !== it.id; }).map(function (x) { return x.name; })).slice(0, 3);
        var optsO = shuffle([it.name].concat(others));
        rounds.push({ src: it.src, options: optsO, ans: optsO.indexOf(it.name), name: it.name, kind: 'object' });
        usedNames[it.name] = true;
        if (!this.seenMap['ZOOM-OBJ']) this.seenMap['ZOOM-OBJ'] = [];
        this.seenMap['ZOOM-OBJ'].push(it.id);
      }
      this.seenMap['ZOOM-OBJ'] = (this.seenMap['ZOOM-OBJ'] || []).slice(-24);
      var pool = this.all.filter(function (q) {
        return q.category === '포켓몬' && q.image && q.options && q.options.length === 4 && typeof q.answer === 'number'
          && q.answer >= 0 && q.answer <= 3 && String(q.image).indexOf('trap_') < 0;
      });
      var arr = shuffle(pool);
      var arrSeen = (this.seenMap['포켓몬-ZOOM'] || []);
      var fresh = arr.filter(function (q) { return arrSeen.indexOf(q.id) < 0; });
      var pickFrom = fresh.length >= (5 - rounds.length) ? fresh : arr;
      for (var i = 0; rounds.length < 5 && i < pickFrom.length; i++) {
        var q = pickFrom[i];
        if (usedNames[q.options[q.answer]]) continue;
        rounds.push({ src: q.image, options: q.options.slice(), ans: q.answer, name: q.options[q.answer], kind: 'pokemon' });
        usedNames[q.options[q.answer]] = true;
        if (!this.seenMap['포켓몬-ZOOM']) this.seenMap['포켓몬-ZOOM'] = [];
        this.seenMap['포켓몬-ZOOM'].push(q.id);
      }
      this.seenMap['포켓몬-ZOOM'] = (this.seenMap['포켓몬-ZOOM'] || []).slice(-140);
      // 5문항이 안 채워지면 사물 픽으로 채운다
      while (rounds.length < 5 && items.length) {
        var it2 = items[Math.floor(Math.random() * items.length)];
        if (usedNames[it2.name]) continue;
        var others2 = shuffle(items.filter(function (x) { return x.id !== it2.id; }).map(function (x) { return x.name; })).slice(0, 3);
        var opts2 = shuffle([it2.name].concat(others2));
        rounds.push({ src: it2.src, options: opts2, ans: opts2.indexOf(it2.name), name: it2.name, kind: 'object' });
        usedNames[it2.name] = true;
      }
      rounds = shuffle(rounds);
      this.seenSave();
      return { seed: seed, data: { rounds: rounds, zoomMs: 7000, gapMs: 800, roundMs: 7800 }, durMs: 39200 };
    }
    return { seed: seed, data: {}, durMs: 10000 };
  };

  QE.g52Payload = function () {
    var g = this.g52, mm = this.miniMeta();
    var tn = Date.now();
    // v5.7: QS.M52 에 없는 폰 완결형 신규 게임(몽타주·영수증)은 QS.MINIGAME_MAP 에서 이름·아이콘을 가져온다
    var def = QS.M52[g.id] || QS.MINIGAME_MAP[g.id] || {};
    return {
      t: 'm52Start', gid: g.id, icon: def.icon || '', name: def.name || g.id,
      sub: def.sub || '', seed: g.seed, data: g.data,
      graceMs: g.graceMs, bannerMs: g.bannerMs || 0, startAt: g.startAt, endAt: g.endAt, durMs: g.durMs,
      sentAt: tn, remainingMs: Math.max(0, g.endAt - tn),   // v5.5: 기기 시계 오차 제거 — 남은 시간만 내려 로컬 기준으로 정렬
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
    this.g52Live = {};
    this.g52 = {
      id: id, def: QS.M52[id], seed: gd.seed, data: gd.data, durMs: gd.durMs, graceMs: grace, bannerMs: banner, sentAt: now,
      startAt: now + banner + grace, endAt: now + banner + grace + gd.durMs, subs: {}, done: false,
      timer: 0, endTimer: 0, nextTimer: 0, arcade: !!(ctx && ctx.arcade)
    };
    var self = this;
    this.emit('m52Start', this.g52Payload());
    // v5.3: 종료 후 3.2초 수집 창 — 폰 자동 제출의 네트워크 지연에도 '미제출 +0'이 나오지 않게 한다
    this.g52.timer = setTimeout(function () {
      if (self.g52) self.g52.timer = 0;
      if (self.phase === 'm52' && self.g52 && !self.g52.done) self.finishG52();
    }, banner + grace + gd.durMs + 3200);
  };
  // v5.3: 폰이 보내는 실시간 진행 점수 — 종료 시 최종 제출이 늦거나 유실돼도 이 값으로 결과를 채운다
  QE.noteG52Progress = function (pid, msg) {
    var g = this.g52;
    if (!g || g.done) return;
    if (msg && msg.gid && msg.gid !== g.id) return;
    var p = this.players.get(pid);
    if (!p || !p.connected) return;
    var score = Math.max(0, Math.min(9999, Math.round(Number(msg.score) || 0)));
    var tie = Number(msg.tie);
    this.g52Live[pid] = {
      score: score, tie: isFinite(tie) ? tie : 1e9,
      detail: String(msg.detail == null ? ('실시간 ' + score + '점') : msg.detail).slice(0, 40),
      submitted: false, live: true
    };
  };
  // v5.3: 제출 허용 — 진행 중이면 정상 제출, 이미 결과로 넘어갔어도 같은 게임이면 받아 둔다
  QE.submitG52 = function (pid, msg) {
    if (!this.g52) return { ok: false, reason: 'late' };
    if (msg.gid && msg.gid !== this.g52.id) return { ok: false, reason: 'stale' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: 'noplayer' };
    if (this.g52.subs[pid]) return { ok: false, reason: 'dup' };
    if (this.phase !== 'm52' || this.g52.done) {
      // 결과 계산 뒤 도착한 제출은 버린다(이미 화면에 반영됨) — 대신 실시간 진행 점수(m52prog)로 이미 채워져 있다
      return { ok: false, reason: 'late' };
    }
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
    var live = this.g52Live || {};
    this.players.forEach(function (p) {
      var s = g.subs[p.pid] || live[p.pid];
      var off = (p.connected === false);   // v5.5: 접속이 끊긴 플레이어는 '연결 끊김'으로 구분 표시
      entries.push({
        pid: p.pid, nick: p.nick, avatar: p.avatar, score: s ? s.score : 0, tie: s ? s.tie : 1e9,
        connected: !off, submitted: !!s, detail: s && s.detail ? s.detail : (off ? '연결 끊김' : '미제출')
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
    this.g52Live = {};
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
    var tn = Date.now();
    return {
      t: 'c31State', n: g.n, order: players, turnPid: turnPid,
      turnNick: turnP ? turnP.nick : '', turnNo: g.turn, deadline: g.deadline,
      turnMs: g.grace ? 0 : (g.turnMs || 7000), remainingMs: g.grace ? 0 : Math.max(0, g.deadline - tn),
      sentAt: tn, startAt: g.grace ? g.graceUntil : tn,   // v5.5: 상대 남은 시간 기준 — 기기 시계 오차 제거
      grace: g.grace,
      graceUntil: g.graceUntil, graceMs: QS.M52_GRACE_MS, bannerMs: 0, moves: g.moves.slice(-10), exploded: g.exploded,
      round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    };
  };
  // v5.5: 대폭발 31 가변 턴 타이머 — 초반 5초, 폭탄이 가까워질수록(n<=10) 7~8초로 여유를 준다
  QE.c31TurnMs = function (n) {
    if (n <= 3) return 8000;
    if (n <= 6) return 7500;
    if (n <= 10) return 7000;
    return 5000;
  };
  QE.c31EmitState = function () {
    var g = this.g31;
    if (!g || g.done) return;
    if (!g.grace) {
      var turnMs = this.c31TurnMs(g.n);
      g.turnMs = turnMs;
      g.deadline = Date.now() + turnMs;
      var self = this;
      if (g.timer) clearTimeout(g.timer);
      var turnNo = g.turn;
      g.timer = setTimeout(function () {
        if (self.phase !== 'c31' || !self.g31 || self.g31.done || self.g31.grace || self.g31.turn !== turnNo) return;
        var pid = self.g31.order[self.g31.turn % self.g31.order.length];
        self.c31Take(pid, 1, true);
      }, turnMs);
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

  // ================= 9.5) v5.7 💣 폭탄 단어 토스 (턴제 · 랜덤 타이머) =================
  //  TV에 주제만 크게 띄우고, 보유자는 단어를 '입으로' 외친 뒤 폰의 [패스!] 버튼으로 다음 사람에게 넘긴다.
  //  · 턴 순서(order)는 시작할 때 랜덤, 보유자(turn)도 랜덤 — 넘길 때마다 turn++
  //  · 랜덤 심지 시간(fuseMs) 뒤 폭발 → 그 순간 보유자가 폭발(점수 0 · 보너스 없음)
  //  · 중복·오답 판정은 가족끼리 구두 — 방장 폰의 '다음 사람으로'(force) 안전장치만 둔다
  QE.startBombToss = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    this.phase = 'bombtoss';
    var now = Date.now();
    var ord = shuffle(this.activePlayers().slice());
    var fuseMs = (ctx && ctx.fuseMs) ? Math.max(200, Math.round(ctx.fuseMs)) : QS.bombFuseMs(ord.length, Math.random);
    var startAt = now + QS.M52_GRACE_MS;
    var topic = QS.BOMB_TOPICS[Math.floor(Math.random() * QS.BOMB_TOPICS.length)];
    this.gbt = {
      topic: topic, fuseMs: fuseMs, startAt: startAt, deathAt: startAt + fuseMs,
      order: ord.map(function (p) { return p.pid; }), turn: ord.length ? Math.floor(Math.random() * ord.length) : 0,
      passes: {}, totalPasses: 0, moves: [], exploded: null,
      grace: true, graceUntil: startAt, graceTimer: 0, deathTimer: 0, nextTimer: 0, done: false
    };
    var self = this;
    this.gbt.graceTimer = setTimeout(function () {
      if (self.phase !== 'bombtoss' || !self.gbt || self.gbt.done) return;
      self.gbt.grace = false;
      self.gbt.graceTimer = 0;
      self.btCheckTurn();
      self.btStartFuse();
    }, QS.M52_GRACE_MS);
    this.btEmitState();
  };
  QE.btHolder = function () {
    var g = this.gbt;
    if (!g || !g.order.length) return null;
    return g.order[g.turn % g.order.length];
  };
  QE.btPayload = function () {
    var g = this.gbt, mm = this.miniMeta();
    var tn = Date.now();
    var order = [];
    for (var i = 0; i < g.order.length; i++) {
      var p = this.players.get(g.order[i]);
      if (p) order.push({ pid: p.pid, nick: p.nick, avatar: p.avatar });
    }
    var holderPid = this.btHolder();
    var hp = holderPid ? this.players.get(holderPid) : null;
    return {
      t: 'btState', topic: { t: g.topic.t, e: g.topic.e }, order: order, turnNo: g.turn,
      holderPid: holderPid, holderNick: hp ? hp.nick : '', holderAvatar: hp ? hp.avatar : '',
      passes: g.passes, totalPasses: g.totalPasses, fuseMs: g.fuseMs,
      grace: g.grace, graceUntil: g.graceUntil, graceMs: QS.M52_GRACE_MS, bannerMs: 0,
      deathAt: g.deathAt, remainingMs: g.grace ? 0 : Math.max(0, g.deathAt - tn), sentAt: tn,
      startAt: g.grace ? g.graceUntil : tn,
      exploded: g.exploded,
      round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    };
  };
  QE.btEmitState = function () {
    if (!this.gbt || this.gbt.done) return;
    this.emit('btState', this.btPayload());
  };
  QE.btStartFuse = function () {
    var g = this.gbt;
    if (!g || g.done) return;
    var self = this;
    if (g.deathTimer) clearTimeout(g.deathTimer);
    g.deathTimer = setTimeout(function () {
      g.deathTimer = 0;
      if (self.phase !== 'bombtoss' || !self.gbt || self.gbt.done) return;
      self.btExplode();
    }, Math.max(0, g.deathAt - Date.now()));
    this.btEmitState();
  };
  // 폰의 [패스!] (force=false, 현재 보유자만) · 방장 폰의 '다음 사람으로' (force=true, 방장만)
  QE.btPass = function (pid, force) {
    var g = this.gbt;
    if (this.phase !== 'bombtoss' || !g || g.done) return { ok: false, reason: '지금은 넘길 수 없어요.' };
    if (g.grace) return { ok: false, reason: '곧 시작해요! 3·2·1 뒤에 누르세요.' };
    if (!g.order.length) return { ok: false, reason: '참가자가 없어요.' };
    var holder = this.btHolder();
    if (force) {
      if (pid !== this.hostPid) return { ok: false, reason: '방장만 다음 사람으로 넘길 수 있어요.' };
    } else if (pid !== holder) {
      return { ok: false, reason: '네 차례가 아니에요.' };
    }
    if (Date.now() >= g.deathAt) { this.btExplode(); return { ok: false, reason: '펑! 이미 터졌어요.' }; }
    g.passes[holder] = (g.passes[holder] || 0) + 1;
    g.totalPasses++;
    g.turn++;
    g.moves.push({ from: holder, to: this.btHolder(), forced: !!force });
    if (g.moves.length > 40) g.moves.shift();
    this.btEmitState();
    return { ok: true, holderPid: this.btHolder() };
  };
  // 보유자가 접속을 끊었으면 자동으로 다음 사람에게 넘긴다
  QE.btCheckTurn = function () {
    var g = this.gbt;
    if (this.phase !== 'bombtoss' || !g || g.done || g.grace) return;
    var holder = this.btHolder();
    if (!holder) return;
    var p = this.players.get(holder);
    if (!p || !p.connected) {
      g.turn++;
      g.moves.push({ from: holder, to: this.btHolder(), forced: true });
      if (g.moves.length > 40) g.moves.shift();
      this.btEmitState();
    }
  };
  QE.btExplode = function () {
    var g = this.gbt;
    if (!g || g.done) return;
    g.exploded = this.btHolder();
    this.finishBombToss();
  };
  QE.finishBombToss = function () {
    var g = this.gbt;
    if (!g || g.done) return;
    g.done = true;
    if (g.graceTimer) { clearTimeout(g.graceTimer); g.graceTimer = 0; }
    if (g.deathTimer) { clearTimeout(g.deathTimer); g.deathTimer = 0; }
    var self = this;
    var entries = [];
    this.players.forEach(function (p) {
      var exploded = (g.exploded === p.pid);
      var mc = g.passes[p.pid] || 0;
      entries.push({
        pid: p.pid, nick: p.nick, avatar: p.avatar,
        score: exploded ? 0 : mc, tie: exploded ? 1e9 : -mc,
        detail: exploded ? '💥 폭발!' : (mc + '번 넘김'), meta: { exploded: exploded, passes: mc }
      });
    });
    // 폭발한 사람은 탈락(점수 0 · 보너스 제외)
    entries.forEach(function (e) { e.submitted = !e.meta.exploded; });
    this.phase = 'btResult';
    var payload = this.emitM52Result('bombtoss', entries, { explodedPid: g.exploded, topic: g.topic, totalPasses: g.totalPasses });
    this.emit('m52Result', payload);
    g.nextTimer = setTimeout(function () {
      if (self.gbt) self.gbt.nextTimer = 0;
      if (self.phase === 'btResult') self.afterBombTossResult();
    }, 6000);
  };
  QE.afterBombTossResult = function () {
    if (this.phase !== 'btResult') return;
    if (this.gbt && this.gbt.nextTimer) clearTimeout(this.gbt.nextTimer);
    this.gbt = null;
    this.afterMiniResult('bombtoss');
  };

  // ================= 10) 라우팅 · 아케이드(미니게임 천국) =================
  QE.startMinigame = function (id, ctx) {
    switch (id) {
      case 'dice': case 'blockpull': case 'mash': case 'zoomout':
      case 'stroop': case 'hilow': case 'numtouch': case 'compare': case 'pairmatch':
      case 'montage': case 'receipt':
        this.startG52(id, ctx); break;
      case 'count31': this.startC31Game(ctx); break;
      case 'bombtoss': this.startBombToss(ctx); break;
      case 'mole': this.startMoleGame(ctx); break;
      case 'stop': this.startStopGame(ctx); break;
      case 'odd': this.startOddGame(ctx); break;
      case 'traffic': this.startTrafficGame(ctx); break;
      case 'simon': this.startSimonGame(ctx); break;
      case 'cup':
      default: this.startCupGame(ctx); break;
    }
  };
  QE.buildMiniPlan = function (pickedId, count) {
    var ids = (QS.MINI_ROT_IDS || QS.MINIGAME_IDS).slice();
    var n = Math.max(0, Math.min(ids.length, count == null ? 3 : Math.round(count)));
    var rot = this.loadMiniRot() % ids.length;
    var rotated = ids.slice(rot).concat(ids.slice(0, rot));
    var plan = rotated.slice(0, n);
    if (pickedId && ids.indexOf(pickedId) >= 0 && n > 0) {
      plan = [pickedId].concat(plan.filter(function (x) { return x !== pickedId; })).slice(0, n);
      for (var i = 0; i < rotated.length && plan.length < n; i++) if (plan.indexOf(rotated[i]) < 0) plan.push(rotated[i]);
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
  // v5.3: 미니게임 진행 중 '← 나가기 / 목록으로' — 엔진 상태를 즉시 정리하고 대기실·천국 메뉴·다음 단계로 복귀
  QE.abortMinigame = function () {
    var p = this.phase;
    var inMini = ['m52', 'm52Result', 'c31', 'c31Result', 'bombtoss', 'btResult', 'cup', 'cupPick', 'cupResult', 'mole', 'moleResult',
      'odd', 'oddResult', 'traffic', 'trafficResult', 'simon', 'simonResult', 'stop', 'stopResult', 'miniRoulette'];
    if (inMini.indexOf(p) < 0) return false;
    var ctx = this.miniCtx || {};
    var roulRound = (this.miniRoul && this.miniRoul.round) || 0;
    var wasArcade = (this.mode === 'arcade');
    var testCtx = !!ctx.test;
    var self = this;
    this.clearAllTimers();   // g52·g31·sn·cup·mole·odd·traffic·simon·stop·miniRoul + miniCtx 정리
    this.miniCtx = null;
    this.miniRoul = null;
    this.g52 = null; this.g31 = null; this.gbt = null; this.g52Live = {};
    this.arcade = this.arcade || { played: [] };
    if (wasArcade) {
      this.phase = 'arcade';
      this.emit('arcade', this.arcadePayload(null));
      return true;
    }
    if (testCtx) {
      if (this._preTestScores) {
        this.players.forEach(function (pl) { if (self._preTestScores[pl.pid] != null) pl.score = self._preTestScores[pl.pid]; });
      }
      this._preTestScores = null;
      this.phase = 'lobby';
      this.emit('lobby', { players: this.playerList() });
      return true;
    }
    if (this.mode !== 'board' || !this.rounds.length) {
      this.phase = 'lobby';
      this.emit('lobby', { players: this.playerList() });
      return true;
    }
    var baseRound = (p === 'miniRoulette' && roulRound) ? roulRound : (ctx.round || this.roundIndex || 1);
    var nextRound = baseRound + 1;
    if (nextRound > this.totalRounds) { this.finish(); return true; }
    this.startPick(nextRound);
    return true;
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
    this.rounds = []; this.seq = []; this.miniPlan = []; this.miniCtx = null; this.g52Live = {};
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
    ['g52', 'g31', 'gbt'].forEach(function (k) {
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
    this.g52 = null; this.g31 = null; this.gbt = null; this.arcade = null; this.miniRoul = null; this.forcedMini = null; this.g52Live = {};
  };

  // goNext 확장(결과 화면에서 수동 '다음' 클릭)
  QE.goNext = function () {
    if (this.phase === 'm52Result') {
      if (this.g52) { this.afterG52Result(); return; }
    }
    if (this.phase === 'c31Result') { this.afterC31Result(); return; }
    if (this.phase === 'btResult') { this.afterBombTossResult(); return; }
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
    var all = QS.MINIGAME_IDS.slice();   // v5.7: 19종 풀
    var recent = this.loadMiniRecent();
    // 최근에 안 나온 게임을 앞으로, 최근에 나온 게임을 뒤로 → 셔플 후 앞 12칸 = 12칸 무중복
    var fresh = [], stale = [];
    for (var a = 0; a < all.length; a++) (recent.indexOf(all[a]) < 0 ? fresh : stale).push(all[a]);
    fresh = shuffle(fresh); stale = shuffle(stale);
    var ordered = fresh.concat(stale);
    var n = Math.min(12, ordered.length);
    var slots = ordered.slice(0, n);                    // 서로 다른 게임 n개 (중복 0)
    var picked;
    if (this.forcedMini && all.indexOf(this.forcedMini) >= 0) { picked = this.forcedMini; this.forcedMini = null; }
    else {
      var pickPool = fresh.length ? fresh : ordered;    // 최근 안 나온 게임 우선
      picked = pickPool[Math.floor(Math.random() * pickPool.length)];
    }
    var finalIdx = Math.floor(Math.random() * n);
    var at = slots.indexOf(picked);
    if (at < 0) slots[finalIdx] = picked;               // 12칸 밖이면 최종 칸을 picked 로 교체(여전히 무중복)
    else if (at !== finalIdx) { var tmp = slots[finalIdx]; slots[finalIdx] = picked; slots[at] = tmp; }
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
    if (this.roundIndex >= this.totalRounds) { this.finish(); return; }
    // v5.3: 마지막 라운드 직전(총 라운드 - 1) → 하극상 룰렛 → 미니게임 룰렛 → 마지막 라운드
    if (this.totalRounds >= 2 && this.roundIndex === this.totalRounds - 1) { this.startRoulette(); return; }
    this.startMiniRoulette(this.roundIndex);
  };
  QE.afterRouletteResult = function () {
    if (this.phase !== 'rouletteResult') return;
    if (this.roulette && this.roulette.nextTimer) clearTimeout(this.roulette.nextTimer);
    this.roulette = null;
    this.startMiniRoulette(Math.max(1, this.totalRounds - 1));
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
      sentAt: now, startAt: now + banner + grace,   // v5.5: 폰 로컬 시계 기준 정렬용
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
    var snNow = Date.now();
    this.emit('simonStart', { t: 'simonStart', graceMs: QS.M52_GRACE_MS, bannerMs: QS.M52_BANNER_MS, sentAt: snNow, startAt: snNow + QS.M52_BANNER_MS + QS.M52_GRACE_MS, graceUntil: snNow + QS.M52_BANNER_MS + QS.M52_GRACE_MS, round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList() });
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
