/* 우리집 퀴즈쇼 v3 - 게임 엔진 (TV 호스트가 권한을 가짐, ES5)
 *  - 모드: 'board'(5라운드 보드: 라운드당 3문제, R3 ×2 · R5 ×3, R2·R4 아이템전, 꼴찌 분야 선택)
 *          'classic'(선택한 문제 수 5/10/15/20, 중간 1문제 ×2 · 마지막 1문제 ×3, 전 문제 아이템 사용)
 *  - v3: 고정 점수(100/200/300 × ×2 점수권), 커스텀 카테고리 필터, 방장(hostPid),
 *        꼴찌 분야 선택 20초+확정(하이라이트), 눈치 7.00초 스톱(R2 뒤), 하극상 룰렛(R4 뒤 → R5 전),
 *        셔플 폭탄 아이템(5종), R5 전원 힌트, TV 직접 문제(우리집).
 *  - phase: lobby → question → reveal → (stop → stopResult →) (roulette → rouletteResult →) pick → board → question ... → final
 */
(function () {
  'use strict';
  var QS = window.QS;

  function QuizEngine(opts) {
    this.baseQuestions = opts.questions || [];
    this.oxBank = Array.isArray(opts.oxBank) ? opts.oxBank.slice() : [];   // v4.1: ⚡ 스피드 OX 20 문제 풀
    this.qLimitMs = 0;          // 문제별 제한시간(스피드 OX 5초)
    this.revealAutoNextMs = 0;  // 문제별 정답 공개 자동 전환(스피드 OX 2.2초)
    this.extra = [];
    this.all = this.baseQuestions.slice();
    this.limitMs = opts.timeLimitMs || QS.DEFAULT_LIMIT_MS;
    this.autoNextMs = opts.autoNextMs == null ? QS.AUTO_NEXT_MS : opts.autoNextMs;
    this.onEvent = opts.onEvent || function () {};

    this.players = new Map(); // pid -> { pid, nick, avatar, score, roundGained, combo, connected, isBot, order }
    this.phase = 'lobby';     // lobby | question | reveal | stop | stopResult | roulette | rouletteResult | pick | board | final
    this.mode = 'board';
    this.totalRounds = QS.DEFAULT_ROUNDS;   // v5.3: 보드 모드 총 라운드 수 (1~15)
    this.classicCount = 10;
    this.cfg = { mode: 'board', count: 10, cats: null };
    this.catPool = [];        // 이 판에서 출제 허용된 카테고리

    this.categories = [];
    this.refreshCategories();

    this.hostPid = null;      // v3: 첫 입장한 방장(폰 제어 권한)
    this._orderSeq = 0;

    this.rounds = [];     // board: { r, def, category, qs:[], qPtr, done, winner }
    this.seq = [];        // classic: 고른 문제 배열
    this.usedQ = {};
    this.qIndex = -1;
    this.roundIndex = 0;  // 진행 중(또는 방금 끝난) 라운드 번호 1..5
    this.curQ = null;
    this.curMeta = null;
    this.curOpts = [];        // v5: 이번 문제에 실제로 내보낸 보기(셔플 후)
    this.curAns = -1;         // v5: 셔플 후 정답 인덱스
    this.optOrder = null;     // v5: 셔플 순서(원본 인덱스 배열)
    this.pendingNextDoublePid = null; // v5: 룰렛 '다음 문제 ×2' 대상
    this.next2ActivePid = null;       // v5: 이번 문제에 ×2 적용할 pid
    this.cup = null;          // v5: 야바위 컵 섞기 상태
    this.mole = null;         // v5: 폰 두더지 잡기 상태
    this.odd = null;          // v5.1: 다른 그림 1개 찾기 상태
    this.traffic = null;      // v5.1: 신호등 반응속도 상태
    this.simon = null;        // v5.1: 순서 기억 (사이먼) 상태
    this.miniPlan = [];       // v5.1: 보드 R1·R2·R3 끝에 나올 미니게임 3종 (매 판 로테이션)
    this.miniCtx = null;      // v5.1: 진행 중인 미니게임의 문맥 { round, test }
    this._preTestScores = null;

    this.answers = new Map(); // pid -> { choice, elapsedMs, correct, base, mult, double, gained }
    this.used = { freeze: new Set(), fog: new Set(), double: new Set(), fifty: new Set(), shuffle: new Set() };
    this.doubleActive = {};   // pid -> true (이번 문제 ×2 점수권 사용)
    this.fiftyRemoved = {};   // pid -> [wrongIdx, wrongIdx] (50:50으로 지운 오답)
    this.pick = null;         // { round, pickerPid, candidates, deadline, timer, highlight }
    this.stop = null;         // v3: 눈치 7.00초 스톱 상태
    this.roulette = null;     // v3: 하극상 룰렛 상태
    this.r5Hint = false;      // v3: 룰렛 힌트 → R5 전원 오답 1개 제거
    this.revealAt = 0;
    this.qStartAt = 0;
    this.qDeadline = 0;

    this.roundTimer = null;
    this.endSoonTimer = null;
    this.nextTimer = null;
    this.boardTimer = null;

    // v4: 중복 출제 방지 이력(TV localStorage, 분야별 seen id)
    this.seenMap = {};
  }

  QuizEngine.prototype.emit = function (type, data) {
    this.onEvent(type, data || {});
  };

  // v4: 화면·방송 예외가 나도 엔진 진행(다음 타이머 등)이 끊기지 않도록 emit 을 보호
  QuizEngine.prototype.safeEmit = function (type, data) {
    try { this.emit(type, data); }
    catch (e) { try { console.error('[quizshow] emit 오류: ' + type, e); } catch (e2) {} }
  };

  // ---------- v4: 출제 이력 ----------
  QuizEngine.prototype.seenLoad = function () {
    this.seenMap = (QS.SeenQ ? QS.SeenQ.load() : {});
  };
  QuizEngine.prototype.seenHas = function (cat, id) {
    var a = this.seenMap[cat];
    return !!(a && a.indexOf(id) >= 0);
  };
  QuizEngine.prototype.seenMark = function (cat, id) {
    if (!this.seenMap[cat]) this.seenMap[cat] = [];
    if (this.seenMap[cat].indexOf(id) < 0) this.seenMap[cat].push(id);
  };
  QuizEngine.prototype.seenSave = function () {
    if (QS.SeenQ) QS.SeenQ.save(this.seenMap);
  };

  QuizEngine.prototype.refreshCategories = function () {
    this.categories = [];
    var seen = {};
    for (var i = 0; i < this.all.length; i++) {
      var c = this.all[i].category;
      if (c && !seen[c]) { seen[c] = true; this.categories.push(c); }
    }
  };

  // v3: TV 전용 내 문제(우리집)를 엔진 덱에 합친다
  QuizEngine.prototype.setExtraQuestions = function (list) {
    this.extra = (list || []).slice();
    this.all = this.baseQuestions.concat(this.extra);
    this.refreshCategories();
  };

  QuizEngine.prototype.total = function () {
    if (this.mode === 'board') return this.totalRounds * QS.BOARD_Q_PER_ROUND;
    return this.seq.length;
  };

  // v4.1: ⚡ 스피드 OX 20 문제 풀 — oxBank(주제별 O/X) + 가짜 찾기 사진 OX 문항
  QuizEngine.prototype.speedOxPool = function () {
    var out = [];
    (this.oxBank || []).forEach(function (q) {
      if (!q || typeof q.question !== 'string' || !q.question.trim()) return;
      out.push({
        id: String(q.id || ('ox-' + q.question)), category: String(q.topic || '상식'),
        type: 'ox', question: q.question,
        options: ['맞다', '아니다'],
        answer: Number(q.answer) === 1 ? 1 : 0, explanation: q.explanation || '',
        oxBank: true
      });
    });
    this.all.forEach(function (q) { if (q && q.type === 'ox') out.push(q); });
    return out;
  };
  QuizEngine.prototype.getPlayer = function (pid) { return this.players.get(pid); };

  QuizEngine.prototype.pub = function (p) {
    return {
      pid: p.pid, nick: p.nick, avatar: p.avatar, score: p.score, combo: p.combo || 0,
      connected: !!p.connected, isBot: !!p.isBot, isHost: p.pid === this.hostPid, order: p.order
    };
  };

  QuizEngine.prototype.playerList = function () {
    var self = this;
    return Array.from(this.players.values()).map(function (p) { return self.pub(p); });
  };

  QuizEngine.prototype.activePlayers = function () {
    return Array.from(this.players.values()).filter(function (p) { return p.connected; });
  };

  // v3: 첫 입장한 연결 참가자를 방장으로. 방장이 없거나 끊겼으면 먼저 입장한 사람이 승계
  QuizEngine.prototype.reassignHost = function () {
    var cur = this.hostPid ? this.players.get(this.hostPid) : null;
    if (cur && cur.connected && !cur.isBot) return this.hostPid;
    var best = null, bestBot = null;
    this.players.forEach(function (p) {
      if (!p.connected) return;
      if (p.isBot) { if (!bestBot || p.order < bestBot.order) bestBot = p; return; }
      if (!best || p.order < best.order) best = p;
    });
    var pick = best || bestBot;
    this.hostPid = pick ? pick.pid : null;
    return this.hostPid;
  };

  QuizEngine.prototype.clearTimers = function () {
    if (this.roundTimer) { clearTimeout(this.roundTimer); this.roundTimer = null; }
    if (this.endSoonTimer) { clearTimeout(this.endSoonTimer); this.endSoonTimer = null; }
    if (this.nextTimer) { clearTimeout(this.nextTimer); this.nextTimer = null; }
    if (this.boardTimer) { clearTimeout(this.boardTimer); this.boardTimer = null; }
  };

  QuizEngine.prototype.clearAllTimers = function () {
    this.clearTimers();
    if (this.pick && this.pick.timer) { clearTimeout(this.pick.timer); this.pick.timer = 0; }
    if (this.pick) this.pick = null;
    if (this.stop) {
      if (this.stop.timer) clearTimeout(this.stop.timer);
      if (this.stop.endTimer) clearTimeout(this.stop.endTimer);
      if (this.stop.nextTimer) clearTimeout(this.stop.nextTimer);
      this.stop = null;
    }
    if (this.roulette) {
      if (this.roulette.timer) clearTimeout(this.roulette.timer);
      if (this.roulette.nextTimer) clearTimeout(this.roulette.nextTimer);
      this.roulette = null;
    }
    if (this.cup) {
      if (this.cup.timer) clearTimeout(this.cup.timer);
      if (this.cup.pickTimer) clearTimeout(this.cup.pickTimer);
      if (this.cup.nextTimer) clearTimeout(this.cup.nextTimer);
      this.cup = null;
    }
    if (this.mole) {
      if (this.mole.timer) clearTimeout(this.mole.timer);
      if (this.mole.endTimer) clearTimeout(this.mole.endTimer);
      if (this.mole.nextTimer) clearTimeout(this.mole.nextTimer);
      this.mole = null;
    }
    if (this.odd) {
      if (this.odd.timers) for (var oi = 0; oi < this.odd.timers.length; oi++) clearTimeout(this.odd.timers[oi]);
      if (this.odd.nextTimer) clearTimeout(this.odd.nextTimer);
      this.odd = null;
    }
    if (this.traffic) {
      if (this.traffic.timers) for (var ti = 0; ti < this.traffic.timers.length; ti++) clearTimeout(this.traffic.timers[ti]);
      if (this.traffic.nextTimer) clearTimeout(this.traffic.nextTimer);
      this.traffic = null;
    }
    if (this.simon) {
      if (this.simon.timer) clearTimeout(this.simon.timer);
      if (this.simon.showTimer) clearTimeout(this.simon.showTimer);
      if (this.simon.endTimer) clearTimeout(this.simon.endTimer);
      if (this.simon.nextTimer) clearTimeout(this.simon.nextTimer);
      this.simon = null;
    }
    this.miniCtx = null;
  };

  // 입장 / 재접속(같은 pid면 점수·아이템 사용 기록 유지)
  // v5: 새 pid로 같은 닉네임이 다시 들어오면(재접속·아바타 변경) 기존 '유령' 엔트리를 병합해 1명당 1카드만 남긴다
  QuizEngine.prototype.addOrRestore = function (pid, nick, avatar) {
    var p = this.players.get(pid);
    this._lastMergedPid = null;
    if (p) {
      p.connected = true;
      if (nick) p.nick = nick;
      if (avatar) p.avatar = avatar;
    } else {
      var nim = String(nick || '').trim();
      var ghost = null;
      if (nim) {
        this.players.forEach(function (q) {
          if (q.pid === pid || q.isBot) return;
          if (String(q.nick || '').trim() !== nim) return;
          if (!ghost || !q.connected) ghost = q;
        });
      }
      if (ghost) {
        // 점수·아이템 사용 기록·방장 자리를 새 pid로 옮기고 기존 엔트리 삭제
        ghost.pid = pid;
        ghost.connected = true;
        if (avatar) ghost.avatar = avatar;
        this.players.delete(ghost.pid === pid ? '' : pid); // (no-op) 안전
        // Map 재구성: 기존 키 삭제 후 새 키로
        var oldPid = null;
        this.players.forEach(function (q, key) { if (q === ghost && key !== pid) oldPid = key; });
        if (oldPid) {
          this.players.delete(oldPid);
          this.players.set(pid, ghost);
          if (this.hostPid === oldPid) this.hostPid = pid;
          for (var k in this.used) if (this.used[k]) {
            if (this.used[k].has(oldPid)) { this.used[k].delete(oldPid); this.used[k].add(pid); }
          }
          if (this.doubleActive[oldPid]) { delete this.doubleActive[oldPid]; this.doubleActive[pid] = true; }
          if (this.fiftyRemoved[oldPid]) { this.fiftyRemoved[pid] = this.fiftyRemoved[oldPid]; delete this.fiftyRemoved[oldPid]; }
          if (this.pendingNextDoublePid === oldPid) this.pendingNextDoublePid = pid;
          if (this.hostPid === oldPid) this.hostPid = pid;
          this._lastMergedPid = oldPid;
        }
        p = ghost;
      } else {
        p = {
          pid: pid, nick: nick || '플레이어', avatar: avatar || QS.AVATARS[0],
          score: 0, roundGained: 0, connected: true, isBot: false, order: ++this._orderSeq
        };
        this.players.set(pid, p);
      }
    }
    if (!this.hostPid) this.hostPid = pid;
    if (this.phase === 'lobby') this.emit('lobby', { players: this.playerList() });
    return p;
  };

  // v3: 대기실에서 아바타 자유 변경
  QuizEngine.prototype.setAvatar = function (pid, avatar) {
    var p = this.players.get(pid);
    if (!p) return { ok: false, reason: '플레이어를 찾을 수 없어요.' };
    var a = QS.cleanAvatar(avatar);
    p.avatar = a;
    if (this.phase === 'lobby') this.emit('lobby', { players: this.playerList() });
    return { ok: true, avatar: a };
  };

  QuizEngine.prototype.setConnected = function (pid, connected) {
    var p = this.players.get(pid);
    if (!p) return;
    p.connected = !!connected;
    if (this.phase === 'lobby') {
      if (!connected) {
        this.players.delete(pid);
        for (var k in this.used) if (this.used[k]) this.used[k].delete(pid);
        delete this.doubleActive[pid];
        delete this.fiftyRemoved[pid];
        this.reassignHost();
        this.emit('lobby', { players: this.playerList() });
      }
      return;
    }
    if (!connected) {
      this.reassignHost();
      // 꼴찌가 분야를 고르는 중에 끊기면 TV가 즉시 자동 랜덤 선택
      if (this.phase === 'pick' && this.pick && pid === this.pick.pickerPid) {
        this.resolvePick(null, 'disconnect');
        return;
      }
      // 룰렛 스피너가 끊기면 자동 스핀
      if (this.phase === 'roulette' && this.roulette && this.roulette.spinner && pid === this.roulette.spinner.pid) {
        this.spinRoulette(pid, true);
        return;
      }
      // 게임 중 이탈: 기록은 남기고, 남은 인원이 모두 답했는지 확인
      this.checkAllAnswered();
      if (this.phase === 'stop' && this.stop && !this.stop.done) this.checkAllStopped();
      if (this.phase === 'cupPick' && this.cup && !this.cup.done) this.checkAllCup();
      if (this.phase === 'mole' && this.mole && !this.mole.done) this.checkAllMole();
      if (this.phase === 'odd' && this.odd && !this.odd.done) this.checkAllOdd();
      if (this.phase === 'traffic' && this.traffic && !this.traffic.done) this.checkAllTraffic();
      if (this.phase === 'simon' && this.simon && !this.simon.done) this.checkAllSimon();
    }
  };

  QuizEngine.prototype.resetPerGamePlayerState = function () {
    this.players.forEach(function (p) { p.score = 0; p.roundGained = 0; p.combo = 0; p.bestCombo = 0; });
    for (var k in this.used) if (this.used[k]) this.used[k].clear();
    this.doubleActive = {};
    this.fiftyRemoved = {};
    this.pendingNextDoublePid = null;
    this.next2ActivePid = null;
  };

  // 허용 카테고리 계산 (커스텀 체크박스)
  QuizEngine.prototype.computeCatPool = function () {
    var cats = this.categories.slice();
    if (this.cfg && Array.isArray(this.cfg.cats)) {
      var allow = {};
      this.cfg.cats.forEach(function (c) { allow[c] = true; });
      var filtered = cats.filter(function (c) { return allow[c]; });
      if (filtered.length) cats = filtered;
    }
    // 문제가 0개인 카테고리 제외
    var self = this;
    return cats.filter(function (c) {
      for (var i = 0; i < self.all.length; i++) if (self.all[i].category === c) return true;
      return false;
    });
  };

  QuizEngine.prototype.poolQuestions = function () {
    if (!this.catPool || !this.catPool.length) return this.all.slice();
    var allow = {};
    this.catPool.forEach(function (c) { allow[c] = true; });
    return this.all.filter(function (q) { return allow[q.category]; });
  };

  // ---------------- 시작 / 문제 진행 ----------------
  QuizEngine.prototype.startGame = function (opts) {
    if (this.phase !== 'lobby') return false;
    opts = opts || {};
    this.mode = (opts.mode === 'classic') ? 'classic' : (opts.mode === 'speedox' ? 'speedox' : 'board');
    this.classicCount = Math.round(Number(opts.count) || 10);
    this.totalRounds = QS.clampRounds(opts.rounds || QS.DEFAULT_ROUNDS);
    if (this.mode === 'board') QS.setRoundCount(this.totalRounds);
    this.cfg = {
      mode: opts.mode || 'board',
      count: this.classicCount,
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
    // v5.1: 보드 5라운드면 R1·R2·R3 끝 미니게임 3종을 풀(6종)에서 로테이션으로 계획
    this.miniPlan = [];
    if (this.mode === 'board') this.miniPlan = this.buildMiniPlan(opts.miniPick || null, this.totalRounds - 1);

    if (this.mode === 'speedox') {
      // v4.1: 번외 모드 ⚡ 스피드 OX 20 — 문제당 5초(스피드), 아이템 없음, 맞춘 순서 차등 점수
      var oxAll = this.speedOxPool();
      var oxN = Math.min(oxAll.length, QS.SPEED_OX_COUNT);
      var oxUnseen = QS.shuffle(oxAll.filter(function (q) { return !this.seenHas('OX', q.id); }, this));
      if (oxUnseen.length < oxN) {
        delete this.seenMap['OX'];
        oxUnseen = QS.shuffle(oxAll);
      }
      this.seq = oxUnseen.slice(0, oxN);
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
      // v4: 아직 안 본 문제를 최우선으로. 분야를 다 소진했으면 그 분야 이력만 초기화하고 다시 섞는다
      var poolAll = this.poolQuestions();
      var n = Math.min(poolAll.length, Math.max(1, this.classicCount));
      var unseen = QS.shuffle(poolAll.filter(function (q) { return !this.seenHas(q.category, q.id); }, this));
      if (unseen.length < n) {
        var seenCats = {};
        poolAll.forEach(function (q) { seenCats[q.category] = true; });
        for (var sc in seenCats) if (Object.prototype.hasOwnProperty.call(seenCats, sc)) delete this.seenMap[sc];
        unseen = QS.shuffle(poolAll);
      }
      this.seq = unseen.slice(0, n);
      for (var si = 0; si < this.seq.length; si++) this.seenMark(this.seq[si].category, this.seq[si].id);
      this.seenSave();
      this.nextQuestion();
    }
    return true;
  };

  // board: 라운드 r에 분야 cat의 문제 3개(안 쓴 문제 + v4: 안 본 문제 우선) 배정
  QuizEngine.prototype.assignRound = function (r, cat) {
    var rd = this.rounds[r - 1];
    rd.category = cat;
    var all = [], rest = [];
    for (var i = 0; i < this.all.length; i++) {
      var q = this.all[i];
      if (q.category !== cat) continue;
      all.push(q);
      if (!this.usedQ[q.id]) rest.push(q);
    }
    var unseen = rest.filter(function (q) { return !this.seenHas(cat, q.id); }, this);
    if (unseen.length < QS.BOARD_Q_PER_ROUND) {
      // 해당 분야 문제를 모두 본 상태 → 그 분야 출제 이력만 초기화하고 다시 섞는다
      delete this.seenMap[cat];
      unseen = rest.slice();
    }
    var pool = QS.shuffle(unseen).slice(0, QS.BOARD_Q_PER_ROUND);
    if (pool.length < QS.BOARD_Q_PER_ROUND) {
      // 이번 판에서 아직 안 쓴 문제로 빈자리를 채움(분야 문제 수가 3개 미만인 경우)
      var chosen = {};
      pool.forEach(function (q) { chosen[q.id] = true; });
      var fill = QS.shuffle(rest.filter(function (q) { return !chosen[q.id]; }));
      pool = pool.concat(fill.slice(0, QS.BOARD_Q_PER_ROUND - pool.length));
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

  // 클래식: 중간 1문제 ×2, 마지막 1문제 ×3
  QuizEngine.prototype.classicMult = function (i, n) {
    if (n >= 2 && i === n - 1) return 3;
    if (n >= 3 && i === Math.floor((n - 1) / 2)) return 2;
    return 1;
  };

  QuizEngine.prototype.nextQuestion = function () {
    this.clearTimers();
    var q, meta;
    this.qLimitMs = this.limitMs;
    if (this.mode === 'board') {
      var rd = this.rounds[this.roundIndex - 1];
      if (!rd) { this.finish(); return; }
      if (rd.qPtr >= rd.qs.length) { this.endRound(); return; }
      q = rd.qs[rd.qPtr++];
      this.qIndex++;
      meta = {
        mode: 'board', round: rd.r, roundMult: rd.def.mult, roundName: rd.def.name, roundIcon: rd.def.icon,
        itemRound: !!rd.def.item, mult: rd.def.mult,
        finalRound: !!(rd.def.final && this.totalRounds >= 2), totalRounds: this.totalRounds,
        inRoundNo: rd.qPtr, inRoundOf: rd.qs.length, roundCategory: rd.category
      };
    } else if (this.mode === 'speedox') {
      this.qIndex++;
      if (this.qIndex >= this.seq.length) { this.finish(); return; }
      q = this.seq[this.qIndex];
      this.qLimitMs = QS.SPEED_OX_MS;
      meta = {
        mode: 'speedox', round: 0, roundMult: 1, mult: 1, roundName: '⚡ 스피드 OX', roundIcon: '⚡',
        itemRound: false, inRoundNo: this.qIndex + 1, inRoundOf: this.seq.length, roundCategory: ''
      };
    } else {
      this.qIndex++;
      if (this.qIndex >= this.seq.length) { this.finish(); return; }
      q = this.seq[this.qIndex];
      var n = this.seq.length;
      var m = this.classicMult(this.qIndex, n);
      meta = {
        mode: 'classic', round: 0, roundMult: m, mult: m, roundName: '', roundIcon: '',
        itemRound: true, inRoundNo: this.qIndex + 1, inRoundOf: n, roundCategory: ''
      };
    }
    var qtype0 = q.type || 'choice';
    // v5: 단답형 제한시간 20초 (객관식 10초 유지). 스피드 OX는 5초 그대로
    if (qtype0 === 'short' && meta.mode !== 'speedox') this.qLimitMs = QS.SHORT_LIMIT_MS;
    // v5: 보기 순서 매번 셔플 (위치 의존 보기·OX·단답형·그림4칸은 제외)
    var fixedOrder = !!q.noShuffle || qtype0 === 'short' || qtype0 === 'ox' || qtype0 === 'quad_img';
    var opts0 = (q.options || []).slice();
    if (!fixedOrder && opts0.length === 4) {
      fixedOrder = /모두\s*정답|위\s*보기|위의\s*보기|보기\s*중|해당\s*없|이상\s*없|모두\s*고르/.test(opts0.join(' '));
    }
    if (!fixedOrder && opts0.length === 4) {
      var ord = QS.shuffle([0, 1, 2, 3]);
      this.optOrder = ord;
      this.curOpts = ord.map(function (i) { return opts0[i]; });
      this.curAns = ord.indexOf(q.answer);
    } else {
      this.optOrder = null;
      this.curOpts = opts0;
      this.curAns = q.answer;
    }
    // v5: 룰렛 '다음 문제 ×2' — 이번 문제에만 적용
    this.next2ActivePid = this.pendingNextDoublePid || null;
    this.pendingNextDoublePid = null;

    // v3: 하극상 룰렛 힌트 → 마지막 라운드 전 문제에서 오답 1개 제거
    var hintRemove = -1;
    if (this.r5Hint && meta.mode === 'board' && meta.round === this.totalRounds && this.totalRounds >= 2 && qtype0 !== 'short' && qtype0 !== 'ox' && qtype0 !== 'quad_img') {
      hintRemove = (this.curAns + 1 + (this.qIndex % 3)) % 4;
    }
    // v4.1: 단답형(내 문제)은 보기·힌트·아이템이 없으므로 아이템전 잠금
    if (qtype0 === 'short') meta.itemRound = false;
    meta.hintRemove = hintRemove;
    meta.tensionMs = (meta.mode === 'speedox') ? QS.SPEED_TENSION_MS : QS.TENSION_MS;
    meta.limitMs = this.qLimitMs;
    this.curQ = q;
    this.curMeta = meta;
    this.answers = new Map();
    this.doubleActive = {};
    this.fiftyRemoved = {};
    this.phase = 'question';
    this.qStartAt = Date.now();
    this.qDeadline = this.qStartAt + this.qLimitMs;

    var self = this;
    this.safeEmit('question', {
      index: this.qIndex, total: this.total(), category: q.category, question: q.question,
      options: this.curOpts.slice(), limitMs: this.qLimitMs, startAt: this.qStartAt, deadline: this.qDeadline,
      mode: meta.mode, round: meta.round, roundMult: meta.roundMult, mult: meta.mult,
      roundName: meta.roundName, roundIcon: meta.roundIcon, itemRound: meta.itemRound,
      inRoundNo: meta.inRoundNo, inRoundOf: meta.inRoundOf,
      finalRound: !!meta.finalRound, totalRounds: meta.mode === 'board' ? this.totalRounds : 0,
      type: q.type || '', images: q.images || null, tensionMs: meta.mode === 'speedox' ? QS.SPEED_TENSION_MS : QS.TENSION_MS,
      figureSvg: q.svg || '', image: q.image || '', silhouette: !!q.silhouette, poster: q.poster || null,
      hasFigure: !!(q.svg || q.image || (q.images && q.images.length)), hintRemove: hintRemove,
      optionShuffled: !!this.optOrder, optionOrder: this.optOrder,
      qId: q.id || '', qKey: this.currentQKey(),
      players: this.playerList()
    });

    this.roundTimer = setTimeout(function () {
      self.roundTimer = null;
      self.finishRound();
    }, this.qLimitMs);
  };

  // v4.1: choice = 0/1(ox) · 0~3(4지선다/quad_img) · short 는 text(문자열)로 정답 판정
  QuizEngine.prototype.submitAnswer = function (pid, qIndex, choice, text) {
    if (this.phase !== 'question' || qIndex !== this.qIndex) return { ok: false, reason: 'late' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: 'noplayer' };
    if (this.answers.has(pid)) return { ok: false, reason: 'dup' };

    var now = Date.now();
    if (now > this.qDeadline + 60) return { ok: false, reason: 'late' };

    var elapsed = now - this.qStartAt;
    if (elapsed < 0) elapsed = 0;
    if (elapsed > this.qLimitMs) elapsed = this.qLimitMs;

    var q = this.curQ;
    var qtype = q.type || 'choice';
    var correct = false, ansText = null;
    if (qtype === 'short') {
      // 단답형: 앞뒤·내부 공백 무시, 대소문자 무시, 쉼표/슬래시로 등록한 복수 허용답안 중 하나와 일치하면 정답
      if (typeof text !== 'string' || !text.trim()) return { ok: false, reason: 'bad' };
      var rawText = text.trim().slice(0, 60);
      var norm = QS.CustomQ.norm(rawText);
      if (!norm) return { ok: false, reason: 'bad' };
      var toks = q.answerText || [];
      for (var ti = 0; ti < toks.length; ti++) {
        if (QS.CustomQ.norm(toks[ti]) === norm) { correct = true; break; }
      }
      choice = null; ansText = rawText;
    } else {
      choice = Number(choice);
      var maxIdx = (qtype === 'ox') ? 1 : 3;
      if (!(choice >= 0 && choice <= maxIdx) || Math.floor(choice) !== choice) return { ok: false, reason: 'bad' };
      correct = choice === this.curAns;
    }

    // v4.1: 맞춘 순서(등수)별 고정 차등 점수 — 먼저 맞힌 사람부터 100/80/60/50 × 라운드 배수 × ×2 점수권
    var order = null, base = 0;
    if (correct) {
      var correctBefore = 0;
      this.answers.forEach(function (a) { if (a && a.correct) correctBefore++; });
      order = correctBefore + 1;
      base = QS.rankPoints(order);
    }
    var mult = this.curMeta ? (this.curMeta.roundMult || 1) : 1;
    var dbl = (correct && (this.doubleActive[pid] || this.next2ActivePid === pid)) ? 2 : 1;
    // v5.3: 연속 정답 콤보 — 2연속 +20 · 3연속 이상 +50 (라운드 배수·×2권과 무관한 고정 보너스), 오답이면 초기화
    var combo = 0, comboBonus = 0;
    if (correct) {
      p.combo = (p.combo || 0) + 1;
      combo = p.combo;
      comboBonus = combo === 2 ? 20 : (combo >= 3 ? 50 : 0);
      if (p.combo > (p.bestCombo || 0)) p.bestCombo = p.combo;
    } else {
      p.combo = 0;
    }
    var gained = base * mult * dbl + comboBonus;
    p.score += gained;
    p.roundGained += gained;

    this.answers.set(pid, {
      choice: choice, text: ansText, elapsedMs: elapsed, correct: correct, order: order,
      base: base, mult: mult, double: dbl, combo: combo, comboBonus: comboBonus, gained: gained
    });

    var active = this.activePlayers();
    var answeredCount = 0;
    for (var i = 0; i < active.length; i++) if (this.answers.has(active[i].pid)) answeredCount++;

    this.emit('answered', { count: answeredCount, total: active.length, pid: pid, choice: choice });

    if (active.length > 0 && answeredCount >= active.length) this.endRoundSoon(450);
    return { ok: true, correct: correct, order: order, gained: gained, base: base, mult: mult, double: dbl, combo: combo, comboBonus: comboBonus };
  };

  QuizEngine.prototype.checkAllAnswered = function () {
    if (this.phase !== 'question') return;
    var active = this.activePlayers();
    if (active.length === 0) return;
    var count = 0;
    for (var i = 0; i < active.length; i++) if (this.answers.has(active[i].pid)) count++;
    if (count >= active.length) this.endRoundSoon(450);
  };

  QuizEngine.prototype.endRoundSoon = function (delay) {
    if (this.endSoonTimer) return;
    var self = this;
    if (this.roundTimer) { clearTimeout(this.roundTimer); this.roundTimer = null; }
    this.endSoonTimer = setTimeout(function () {
      self.endSoonTimer = null;
      self.finishRound();
    }, delay);
  };

  QuizEngine.prototype.finishRound = function () {
    if (this.phase !== 'question') return;
    this.clearTimers();
    this.phase = 'reveal';
    this.revealAt = Date.now();

    var q = this.curQ;
    var meta = this.curMeta || { mode: this.mode, roundMult: 1, round: 0, itemRound: true, inRoundNo: 1, inRoundOf: 1 };
    var self = this;
    var results = Array.from(this.players.values()).map(function (p) {
      var a = self.answers.get(p.pid);
      return {
        pid: p.pid, nick: p.nick, avatar: p.avatar,
        choice: a ? a.choice : null,
        text: a && a.text ? a.text : null,
        correct: a ? a.correct : false,
        order: a ? (a.order || null) : null,
        base: a ? a.base : 0,
        mult: meta.roundMult || 1,
        double: a ? a.double : 1,
        combo: a ? (a.combo || 0) : 0,
        comboBonus: a ? (a.comboBonus || 0) : 0,
        gained: a ? a.gained : 0,
        elapsedMs: a ? a.elapsedMs : null,
        score: p.score,
        connected: !!p.connected,
        isBot: !!p.isBot
      };
    });
    var ranking = QS.rankPlayers(results.map(function (r) {
      return { pid: r.pid, nick: r.nick, avatar: r.avatar, score: r.score };
    }));

    var roundEnd = false, isLast = false;
    if (meta.mode === 'board') {
      var rd = this.rounds[this.roundIndex - 1];
      roundEnd = rd.qPtr >= rd.qs.length;
      isLast = roundEnd && this.roundIndex >= this.totalRounds;
    } else {
      isLast = this.qIndex >= this.seq.length - 1;
    }
    var autoNext = (meta.mode === 'speedox') ? QS.SPEED_REVEAL_MS : this.autoNextMs;
    this.revealAutoNextMs = autoNext;
    var isShort = q.type === 'short';
    var ansIdx = isShort ? -1 : this.curAns;
    var optionText = isShort ? (q.answerRaw || (q.answerText || []).join(' / ')) : (this.curOpts && this.curOpts[ansIdx] != null ? this.curOpts[ansIdx] : (q.options ? q.options[q.answer] : ''));

    this.emit('reveal', {
      index: this.qIndex, total: this.total(), answer: ansIdx, optionText: optionText, options: (this.curOpts || []).slice(),
      answerText: isShort ? optionText : '', type: q.type || '', images: q.images || null,
      explanation: q.explanation, results: results, ranking: ranking,
      autoNextMs: autoNext, isLast: isLast, roundEnd: roundEnd,
      mode: meta.mode, round: meta.round, roundMult: meta.roundMult, mult: meta.mult,
      roundName: meta.roundName || '', roundIcon: meta.roundIcon || '', itemRound: meta.itemRound,
      inRoundNo: meta.inRoundNo, inRoundOf: meta.inRoundOf, category: q.category,
      finalRound: !!meta.finalRound, totalRounds: meta.mode === 'board' ? this.totalRounds : 0,
      hasFigure: !!(q.svg || q.image || (q.images && q.images.length)), image: q.image || '', silhouette: !!q.silhouette,
      poster: q.poster || null,
      players: this.playerList()
    });

    if (autoNext > 0) {
      this.nextTimer = setTimeout(function () {
        self.nextTimer = null;
        if (self.phase === 'reveal') self.afterReveal();
      }, autoNext);
    }
  };

  // "다음 문제" / "다음 라운드" / "최종 결과 보기" / 미니게임 결과 후 진행 (수동 클릭)
  QuizEngine.prototype.goNext = function () {
    if (this.phase === 'reveal') {
      this.clearTimers();
      this.afterReveal();
      return;
    }
    if (this.phase === 'stopResult') { this.afterStopResult(); return; }
    if (this.phase === 'rouletteResult') { this.afterRouletteResult(); return; }
    if (this.phase === 'cupResult') { this.afterCupResult(); return; }
    if (this.phase === 'moleResult') { this.afterMoleResult(); return; }
    if (this.phase === 'oddResult') { this.afterOddResult(); return; }
    if (this.phase === 'trafficResult') { this.afterTrafficResult(); return; }
    if (this.phase === 'simonResult') { this.afterSimonResult(); return; }
  };

  QuizEngine.prototype.afterReveal = function () {
    if (this.phase !== 'reveal') return;
    this.clearTimers();
    if (this.mode === 'board') {
      var rd = this.rounds[this.roundIndex - 1];
      if (rd && rd.qPtr < rd.qs.length) this.nextQuestion();
      else this.endRound();
    } else {
      if (this.qIndex >= this.seq.length - 1) this.finish();
      else this.nextQuestion();
    }
  };

  // ---------------- 라운드 종료 → (R2 끝: 스톱 미니게임) / (R4 끝: 하극상 룰렛) → 꼴찌 분야 선택 → 보드 전환 ----------------
  QuizEngine.prototype.endRound = function () {
    var rd = this.rounds[this.roundIndex - 1];
    if (!rd) { this.finish(); return; }
    rd.done = true;
    var best = null;
    this.players.forEach(function (p) {
      if (!best) { best = p; return; }
      if (p.roundGained > best.roundGained) best = p;
      else if (p.roundGained === best.roundGained && p.score > best.score) best = p;
    });
    if (best && best.roundGained > 0) {
      rd.winner = { pid: best.pid, nick: best.nick, avatar: best.avatar, gained: best.roundGained };
    } else {
      rd.winner = null;
    }
    if (this.roundIndex >= this.totalRounds) { this.finish(); return; }
    // v5.1: R1·R2·R3 끝 → 로테이션 미니게임 (6종 풀: 컵·두더지·스톱·다른 그림·신호등·순서 기억)
    if (this.roundIndex >= 1 && this.roundIndex <= 3) {
      var gid = (this.miniPlan && this.miniPlan[this.roundIndex - 1]) || 'cup';
      this.startMinigame(gid, { round: this.roundIndex, test: false });
      return;
    }
    // R4가 끝나면 '하극상 룰렛' 1회 → 그다음 R5 분야 선택
    if (this.roundIndex === 4) { this.startRoulette(); return; }
    this.startPick(this.roundIndex + 1);
  };

  // ---------------- v5.1: 미니게임 로테이션 · 출격 · 결과 후 진행 ----------------
  QuizEngine.prototype.loadMiniRot = function () {
    try { return parseInt(localStorage.getItem(QS.MINI_ROT_KEY) || '0', 10) || 0; } catch (e) { return 0; }
  };
  QuizEngine.prototype.saveMiniRot = function (v) {
    try { localStorage.setItem(QS.MINI_ROT_KEY, String(v)); } catch (e) {}
  };
  QuizEngine.prototype.buildMiniPlan = function (pickedId, count) {
    var ids = QS.MINIGAME_IDS.slice();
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
  QuizEngine.prototype.miniMeta = function () {
    var c = this.miniCtx || { round: 0, test: false };
    return { round: c.round || 0, test: !!c.test, nextRound: c.test ? 0 : ((c.round || 1) + 1) };
  };
  QuizEngine.prototype.startMinigame = function (id, ctx) {
    switch (id) {
      case 'mole': this.startMoleGame(ctx); break;
      case 'stop': this.startStopGame(ctx); break;
      case 'odd': this.startOddGame(ctx); break;
      case 'traffic': this.startTrafficGame(ctx); break;
      case 'simon': this.startSimonGame(ctx); break;
      case 'cup':
      default: this.startCupGame(ctx); break;
    }
  };
  // 대기실에서 미니게임 바로 체험(테스트 출격): 끝나면 점수 복구 후 대기실로 복귀
  QuizEngine.prototype.startMiniTest = function (id) {
    if (this.phase !== 'lobby') return false;
    var gid = (id && QS.MINIGAME_IDS.indexOf(id) >= 0) ? id : QS.MINIGAME_IDS[Math.floor(Math.random() * QS.MINIGAME_IDS.length)];
    var self = this;
    this._preTestScores = {};
    this.players.forEach(function (p) { self._preTestScores[p.pid] = p.score; });
    this.startMinigame(gid, { round: 0, test: true });
    return gid;
  };
  QuizEngine.prototype.afterMiniResult = function (id) {
    var ctx = this.miniCtx || {};
    this.miniCtx = null;
    if (ctx.test) {
      var self = this;
      if (this._preTestScores) {
        this.players.forEach(function (p) { if (self._preTestScores[p.pid] != null) p.score = self._preTestScores[p.pid]; });
      }
      this._preTestScores = null;
      this.clearAllTimers();
      this.phase = 'lobby';
      this.emit('lobby', { players: this.playerList() });
      return;
    }
    this.startPick((ctx.round || 1) + 1);
  };

  // 꼴찌(누적 최하위, 동점 시 랜덤) + 후보 4개를 고른다
  QuizEngine.prototype.findLowest = function (pool) {
    var self = this;
    var list = (pool && pool.length) ? pool : Array.from(this.players.values()).filter(function (p) { return p.connected; });
    if (!list.length) list = Array.from(this.players.values());
    if (!list.length) return null;
    list.sort(function (a, b) {
      if (a.score !== b.score) return a.score - b.score;
      return String(a.pid) < String(b.pid) ? -1 : 1;
    });
    var minScore = list[0].score;
    var lowest = list.filter(function (p) { return p.score === minScore; });
    return lowest[Math.floor(Math.random() * lowest.length)];
  };

  QuizEngine.prototype.findLeader = function () {
    var self = this;
    var list = Array.from(this.players.values()).filter(function (p) { return p.connected; });
    if (!list.length) list = Array.from(this.players.values());
    if (!list.length) return null;
    list.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return String(a.pid) < String(b.pid) ? -1 : 1;
    });
    var top = list[0].score;
    var tops = list.filter(function (p) { return p.score === top; });
    return tops[Math.floor(Math.random() * tops.length)];
  };

  QuizEngine.prototype.roundInfo = function (r) {
    var d = QS.roundDef(r);
    if (!d) return null;
    return {
      r: d.r, mult: d.mult, itemRound: !!d.item, name: d.name, icon: d.icon,
      tag: QS.roundTag(r)
    };
  };

  QuizEngine.prototype.boardState = function (nextRound) {
    var rounds = this.rounds.map(function (rd) {
      var wr = rd.winner ? { pid: rd.winner.pid, nick: rd.winner.nick, avatar: rd.winner.avatar, gained: rd.winner.gained } : null;
      return {
        r: rd.r, category: rd.category || '', done: !!rd.done, winner: wr,
        mult: rd.def.mult, item: !!rd.def.item, name: rd.def.name, icon: rd.def.icon, tag: QS.roundTag(rd.r)
      };
    });
    return {
      mode: this.mode,
      currentRound: this.roundIndex,
      nextRound: nextRound || 0,
      rounds: rounds,
      players: this.playerList()
    };
  };

  QuizEngine.prototype.pickPayload = function (pick) {
    var picker = this.players.get(pick.pickerPid);
    return {
      t: 'pick', round: pick.round,
      picker: picker ? { pid: picker.pid, nick: picker.nick, avatar: picker.avatar } : null,
      candidates: pick.candidates.slice(),
      ms: QS.PICK_MS, deadline: pick.deadline,
      highlight: pick.highlight || null,
      roundInfo: this.roundInfo(pick.round),
      board: this.boardState(pick.round),
      players: this.playerList()
    };
  };

  QuizEngine.prototype.startPick = function (nextRound) {
    this.phase = 'pick';
    var picker = this.findLowest(null);
    if (!picker) { this.beginRound(nextRound); return; } // 참가자 0명(이론상) → 바로 진행

    var usedCats = {};
    for (var i = 0; i < this.roundIndex; i++) usedCats[this.rounds[i].category] = true;
    var allowed = (this.catPool && this.catPool.length) ? this.catPool : this.categories;
    var unused = allowed.filter(function (c) { return !usedCats[c]; });
    var choices = QS.shuffle(unused.length >= 4 ? unused : allowed).slice(0, 4);

    var self = this;
    this.pick = {
      round: nextRound, pickerPid: picker.pid, candidates: choices,
      deadline: Date.now() + QS.PICK_MS, timer: 0, highlight: null
    };
    this.pick.timer = setTimeout(function () {
      if (self.pick && self.pick.round === nextRound) self.resolvePick(null, 'timeout');
    }, QS.PICK_MS);

    this.emit('pick', this.pickPayload(this.pick));
  };

  // v3: 폰에서 후보를 누르면 하이라이트만 보낸다(확정 전)
  QuizEngine.prototype.pickHighlight = function (pid, cat) {
    if (this.phase !== 'pick' || !this.pick) return { ok: false, reason: '지금은 분야를 고를 수 없어요.' };
    if (pid !== this.pick.pickerPid) return { ok: false, reason: '분야를 고르는 차례가 아니에요.' };
    if (this.pick.candidates.indexOf(cat) < 0) return { ok: false, reason: '후보에 없는 분야예요.' };
    this.pick.highlight = cat;
    this.emit('pickHi', { cat: cat, pickerPid: pid, round: this.pick.round, deadline: this.pick.deadline, players: this.playerList() });
    return { ok: true };
  };

  QuizEngine.prototype.pickCategory = function (pid, cat) {
    if (this.phase !== 'pick' || !this.pick) return { ok: false, reason: '지금은 분야를 고를 수 없어요.' };
    if (pid !== this.pick.pickerPid) return { ok: false, reason: '분야를 고르는 차례가 아니에요.' };
    if (this.pick.candidates.indexOf(cat) < 0) return { ok: false, reason: '후보에 없는 분야예요.' };
    this.resolvePick(cat, 'manual');
    return { ok: true, category: cat };
  };

  // cat이 null이면 하이라이트(있으면) 또는 후보 중 랜덤. reason: 'manual' | 'timeout' | 'disconnect'
  QuizEngine.prototype.resolvePick = function (cat, reason) {
    var pick = this.pick;
    if (!pick) return;
    this.pick = null;
    clearTimeout(pick.timer);
    var auto = reason !== 'manual';
    if (!cat) {
      if (pick.highlight && pick.candidates.indexOf(pick.highlight) >= 0) cat = pick.highlight;
      else cat = pick.candidates[Math.floor(Math.random() * pick.candidates.length)];
    }
    var picker = this.players.get(pick.pickerPid);

    this.assignRound(pick.round, cat);
    this.phase = 'board';
    var self = this;
    this.emit('board', {
      round: pick.round, category: cat, auto: auto, reason: reason || 'manual',
      picker: picker ? { pid: picker.pid, nick: picker.nick, avatar: picker.avatar } : null,
      candidates: pick.candidates.slice(),
      ms: QS.BOARD_MS,
      roundInfo: this.roundInfo(pick.round),
      board: this.boardState(pick.round),
      players: this.playerList()
    });

    this.boardTimer = setTimeout(function () {
      self.boardTimer = null;
      if (self.phase !== 'board') return;
      self.beginRound(pick.round);
    }, QS.BOARD_MS);
  };

  QuizEngine.prototype.beginRound = function (r) {
    this.roundIndex = r;
    this.players.forEach(function (p) { p.roundGained = 0; });
    this.nextQuestion();
  };


  // ---------------- v5 보너스 미니게임 ①: 야바위 컵 섞기 (v5.1 아트 대개편 · 컵 3~4개) ----------------
  QuizEngine.prototype.cupPayload = function () {
    var mm = this.miniMeta();
    return {
      t: 'cupStart', cups: this.cup.n, ballStart: this.cup.ballStart, swaps: this.cup.swaps,
      revealMs: QS.CUP_REVEAL_MS, swapMs: QS.CUP_SWAP_MS, pickMs: QS.CUP_PICK_MS,
      round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    };
  };

  QuizEngine.prototype.startCupGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    // v5.1: 컵 3개 기본 → 슬롯이 뒤로 갈수록·랜덤으로 4개
    var slot = this.miniCtx.round || 1;
    var p4 = this.miniCtx.test ? 0.5 : (slot === 1 ? 0.35 : (slot === 2 ? 0.55 : 0.75));
    var n = (Math.random() < p4) ? QS.CUP_COUNT_MAX : QS.CUP_COUNT;
    var ball = Math.floor(Math.random() * n);
    var swaps = [];
    var prevKey = '';
    var swapCount = QS.CUP_SWAPS + (n > 3 ? 1 : 0);
    for (var i = 0; i < swapCount; i++) {
      var a = Math.floor(Math.random() * n), b = Math.floor(Math.random() * n);
      var guard = 0;
      while (b === a) { b = (b + 1) % n; guard++; if (guard > 6) break; }
      var key = Math.min(a, b) + '-' + Math.max(a, b);
      if (key === prevKey) { b = (a + 1) % n; if (b === a) b = (a + 2) % n; key = Math.min(a, b) + '-' + Math.max(a, b); }
      prevKey = key;
      swaps.push([a, b]);
    }
    var pos = ball;
    for (var j = 0; j < swaps.length; j++) {
      if (pos === swaps[j][0]) pos = swaps[j][1];
      else if (pos === swaps[j][1]) pos = swaps[j][0];
    }
    this.phase = 'cup';
    this.cup = {
      n: n, ballStart: ball, ball: pos, swaps: swaps, picks: {}, done: false, deadline: 0,
      timer: 0, pickTimer: 0, nextTimer: 0
    };
    var self = this;
    this.emit('cupStart', this.cupPayload());
    this.cup.timer = setTimeout(function () {
      self.cup && (self.cup.timer = 0);
      if (self.phase === 'cup' && self.cup && !self.cup.done) self.beginCupPick();
    }, QS.CUP_REVEAL_MS + swaps.length * QS.CUP_SWAP_MS + 350);
  };

  QuizEngine.prototype.beginCupPick = function () {
    if (!this.cup || this.cup.done) return;
    this.phase = 'cupPick';
    this.cup.deadline = Date.now() + QS.CUP_PICK_MS;
    var self = this;
    var mm = this.miniMeta();
    this.emit('cupPick', {
      t: 'cupPick', cups: this.cup.n, deadline: this.cup.deadline, pickMs: QS.CUP_PICK_MS,
      round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
    this.cup.pickTimer = setTimeout(function () {
      self.cup && (self.cup.pickTimer = 0);
      if (self.phase === 'cupPick' && self.cup && !self.cup.done) self.finishCupGame();
    }, QS.CUP_PICK_MS);
  };

  QuizEngine.prototype.submitCup = function (pid, choice) {
    if (this.phase !== 'cupPick' || !this.cup || this.cup.done) return { ok: false, reason: 'late' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: 'noplayer' };
    if (this.cup.picks[pid] != null) return { ok: false, reason: 'dup' };
    choice = Number(choice);
    if (!(choice >= 0 && choice < this.cup.n) || Math.floor(choice) !== choice) return { ok: false, reason: 'bad' };
    this.cup.picks[pid] = choice;
    var active = this.activePlayers(), done = 0;
    for (var i = 0; i < active.length; i++) if (this.cup.picks[active[i].pid] != null) done++;
    this.emit('cupAnswered', { count: done, total: active.length, pid: pid });
    if (active.length > 0 && done >= active.length) {
      var self = this;
      if (this.cup.pickTimer) { clearTimeout(this.cup.pickTimer); this.cup.pickTimer = 0; }
      if (!this.cup.nextTimer) {
        this.cup.nextTimer = setTimeout(function () {
          self.cup && (self.cup.nextTimer = 0);
          if (self.phase === 'cupPick' && self.cup && !self.cup.done) self.finishCupGame();
        }, 450);
      }
    }
    return { ok: true, choice: choice };
  };

  QuizEngine.prototype.checkAllCup = function () {
    if (this.phase !== 'cupPick' || !this.cup || this.cup.done) return;
    var active = this.activePlayers();
    if (!active.length) return;
    var done = 0;
    for (var i = 0; i < active.length; i++) if (this.cup.picks[active[i].pid] != null) done++;
    if (done >= active.length) {
      var self = this;
      if (this.cup.pickTimer) { clearTimeout(this.cup.pickTimer); this.cup.pickTimer = 0; }
      if (!this.cup.nextTimer) {
        this.cup.nextTimer = setTimeout(function () {
          self.cup && (self.cup.nextTimer = 0);
          if (self.phase === 'cupPick' && self.cup && !self.cup.done) self.finishCupGame();
        }, 450);
      }
    }
  };

  QuizEngine.prototype.cupResultsArray = function () {
    var self = this, ball = this.cup.ball, out = [];
    this.players.forEach(function (p) {
      var pick = self.cup.picks[p.pid];
      var has = pick != null;
      out.push({
        pid: p.pid, nick: p.nick, avatar: p.avatar, connected: !!p.connected, isBot: !!p.isBot,
        pick: has ? pick : null, correct: has && pick === ball,
        bonus: (has && pick === ball) ? QS.CUP_BONUS : 0, score: p.score
      });
    });
    out.sort(function (a, b) {
      if (a.correct !== b.correct) return a.correct ? -1 : 1;
      if (a.correct && b.correct) return String(a.pid) < String(b.pid) ? -1 : 1;
      if (a.pick != null && b.pick == null) return -1;
      if (a.pick == null && b.pick != null) return 1;
      return String(a.pid) < String(b.pid) ? -1 : 1;
    });
    return out;
  };

  QuizEngine.prototype.finishCupGame = function () {
    if (!this.cup || this.cup.done) return;
    this.cup.done = true;
    if (this.cup.timer) { clearTimeout(this.cup.timer); this.cup.timer = 0; }
    if (this.cup.pickTimer) { clearTimeout(this.cup.pickTimer); this.cup.pickTimer = 0; }
    if (this.cup.nextTimer) { clearTimeout(this.cup.nextTimer); this.cup.nextTimer = 0; }
    var self = this;
    // 보너스 지급
    this.players.forEach(function (p) {
      if (self.cup.picks[p.pid] === self.cup.ball) p.score += QS.CUP_BONUS;
    });
    var results = this.cupResultsArray();
    this.phase = 'cupResult';
    var mm = this.miniMeta();
    this.emit('cupResult', {
      t: 'cupResult', answer: this.cup.ball, cups: this.cup.n, results: results, bonus: QS.CUP_BONUS,
      autoNextMs: QS.CUP_RESULT_MS, round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
    this.cup.nextTimer = setTimeout(function () {
      self.cup && (self.cup.nextTimer = 0);
      if (self.phase === 'cupResult') self.afterCupResult();
    }, QS.CUP_RESULT_MS);
  };

  QuizEngine.prototype.afterCupResult = function () {
    if (this.phase !== 'cupResult') return;
    if (this.cup && this.cup.nextTimer) clearTimeout(this.cup.nextTimer);
    this.cup = null;
    this.afterMiniResult('cup');
  };

  // ---------------- v5 보너스 미니게임 ②: 폰 10초 두더지 잡기 (v5.1 정사각형 잔디밭·3종 캐릭터) ----------------
  QuizEngine.prototype.molePayload = function () {
    var mm = this.miniMeta();
    return {
      t: 'moleStart', ms: this.mole.ms, startAt: this.mole.startAt, endAt: this.mole.endAt,
      graceMs: QS.MOLE_GRACE_MS, bonusTable: QS.MOLE_BONUS.slice(), scores: QS.MOLE_SCORES,
      round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    };
  };

  QuizEngine.prototype.startMoleGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 3, test: false };
    this.phase = 'mole';
    var now = Date.now();
    this.mole = {
      ms: QS.MOLE_MS, startAt: now, endAt: now + QS.MOLE_MS, scores: {}, done: false,
      timer: 0, endTimer: 0, nextTimer: 0
    };
    var self = this;
    this.emit('moleStart', this.molePayload());
    this.mole.timer = setTimeout(function () {
      self.mole && (self.mole.timer = 0);
      if (self.phase === 'mole' && self.mole && !self.mole.done) self.finishMoleGame();
    }, QS.MOLE_MS + QS.MOLE_GRACE_MS);
  };

  QuizEngine.prototype.submitMole = function (pid, score) {
    if (this.phase !== 'mole' || !this.mole || this.mole.done) return { ok: false, reason: 'late' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: 'noplayer' };
    if (this.mole.scores[pid] != null) return { ok: false, reason: 'dup' };
    score = Math.max(0, Math.min(300, Math.round(Number(score) || 0)));
    this.mole.scores[pid] = score;
    var active = this.activePlayers(), done = 0;
    for (var i = 0; i < active.length; i++) if (this.mole.scores[active[i].pid] != null) done++;
    this.emit('moleScore', { t: 'moleScore', count: done, total: active.length, pid: pid, score: score });
    if (active.length > 0 && done >= active.length) this.endMoleSoon(500);
    return { ok: true, score: score };
  };

  QuizEngine.prototype.checkAllMole = function () {
    if (this.phase !== 'mole' || !this.mole || this.mole.done) return;
    var active = this.activePlayers();
    if (!active.length) return;
    var done = 0;
    for (var i = 0; i < active.length; i++) if (this.mole.scores[active[i].pid] != null) done++;
    if (done >= active.length) this.endMoleSoon(500);
  };

  QuizEngine.prototype.endMoleSoon = function (delay) {
    if (!this.mole || this.mole.endTimer || this.mole.done) return;
    var self = this;
    if (this.mole.timer) { clearTimeout(this.mole.timer); this.mole.timer = 0; }
    this.mole.endTimer = setTimeout(function () {
      self.mole && (self.mole.endTimer = 0);
      if (self.phase === 'mole' && self.mole && !self.mole.done) self.finishMoleGame();
    }, delay);
  };

  QuizEngine.prototype.finishMoleGame = function () {
    if (!this.mole || this.mole.done) return;
    this.mole.done = true;
    if (this.mole.timer) { clearTimeout(this.mole.timer); this.mole.timer = 0; }
    if (this.mole.endTimer) { clearTimeout(this.mole.endTimer); this.mole.endTimer = 0; }
    var self = this;
    var list = [];
    this.players.forEach(function (p) {
      var sc = self.mole.scores[p.pid];
      list.push({
        pid: p.pid, nick: p.nick, avatar: p.avatar, connected: !!p.connected, isBot: !!p.isBot,
        score: sc == null ? 0 : sc, submitted: sc != null, bonus: 0, rank: null, total: p.score
      });
    });
    list.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return String(a.pid) < String(b.pid) ? -1 : 1;
    });
    var prevScore = null, prevRank = 0;
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (prevScore === null || r.score !== prevScore) { prevRank = i + 1; prevScore = r.score; }
      r.rank = prevRank;
    }
    for (var j = 0; j < list.length; j++) {
      var rr = list[j];
      var b = rr.score > 0 ? (QS.MOLE_BONUS[Math.min(rr.rank - 1, QS.MOLE_BONUS.length - 1)] || 0) : 0;
      // 동점자는 같은 보너스 (등수 기준)
      rr.bonus = b;
      var pl = self.players.get(rr.pid);
      if (pl) { if (b) pl.score += b; rr.total = pl.score; }
    }
    this.phase = 'moleResult';
    var mm = this.miniMeta();
    this.emit('moleResult', {
      t: 'moleResult', results: list, bonusTable: QS.MOLE_BONUS.slice(), scores: QS.MOLE_SCORES,
      autoNextMs: QS.MOLE_RESULT_MS, round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
    this.mole.nextTimer = setTimeout(function () {
      self.mole && (self.mole.nextTimer = 0);
      if (self.phase === 'moleResult') self.afterMoleResult();
    }, QS.MOLE_RESULT_MS);
  };

  QuizEngine.prototype.afterMoleResult = function () {
    if (this.phase !== 'moleResult') return;
    if (this.mole && this.mole.nextTimer) clearTimeout(this.mole.nextTimer);
    this.mole = null;
    this.afterMiniResult('mole');
  };

  // ---------------- v3 미니게임: 눈치 7.00초 스톱 ----------------
  QuizEngine.prototype.stopPayload = function () {
    var mm = this.miniMeta();
    return {
      t: 'stopStart', targetMs: QS.STOP_TARGET_MS,
      startAt: this.stop.startAt, endAt: this.stop.endAt,
      collectMs: QS.STOP_COLLECT_MS, round: mm.round, test: mm.test, nextRound: mm.nextRound,
      players: this.playerList()
    };
  };

  QuizEngine.prototype.startStopGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 2, test: false };
    this.phase = 'stop';
    var now = Date.now();
    this.stop = {
      targetMs: QS.STOP_TARGET_MS, startAt: now,
      endAt: now + QS.STOP_TARGET_MS + QS.STOP_COLLECT_MS,
      results: {}, done: false, timer: 0, endTimer: 0, nextTimer: 0
    };
    var self = this;
    this.stop.timer = setTimeout(function () {
      if (self.phase === 'stop' && self.stop && !self.stop.done) self.finishStopGame();
    }, QS.STOP_TARGET_MS + QS.STOP_COLLECT_MS);
    this.emit('stopStart', this.stopPayload());
  };

  QuizEngine.prototype.submitStop = function (pid, elapsedMs) {
    if (this.phase !== 'stop' || !this.stop || this.stop.done) return { ok: false, reason: 'late' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: 'noplayer' };
    if (this.stop.results[pid]) return { ok: false, reason: 'dup' };
    var ms = Number(elapsedMs);
    if (!isFinite(ms) || ms < 0 || ms > 60000) return { ok: false, reason: 'bad' };
    this.stop.results[pid] = { elapsedMs: Math.round(ms) };
    var active = this.activePlayers();
    var done = 0;
    for (var i = 0; i < active.length; i++) if (this.stop.results[active[i].pid]) done++;
    this.emit('stopAnswered', { count: done, total: active.length, pid: pid });
    if (active.length > 0 && done >= active.length) this.endStopSoon(450);
    return { ok: true };
  };

  QuizEngine.prototype.checkAllStopped = function () {
    if (this.phase !== 'stop' || !this.stop || this.stop.done) return;
    var active = this.activePlayers();
    if (!active.length) return;
    var done = 0;
    for (var i = 0; i < active.length; i++) if (this.stop.results[active[i].pid]) done++;
    if (done >= active.length) this.endStopSoon(450);
  };

  QuizEngine.prototype.endStopSoon = function (delay) {
    if (!this.stop || this.stop.endTimer) return;
    var self = this;
    if (this.stop.timer) { clearTimeout(this.stop.timer); this.stop.timer = 0; }
    this.stop.endTimer = setTimeout(function () {
      if (self.stop) self.stop.endTimer = 0;
      if (self.phase === 'stop' && self.stop && !self.stop.done) self.finishStopGame();
    }, delay);
  };

  QuizEngine.prototype.finishStopGame = function () {
    if (!this.stop || this.stop.done) return;
    this.stop.done = true;
    if (this.stop.timer) { clearTimeout(this.stop.timer); this.stop.timer = 0; }
    if (this.stop.endTimer) { clearTimeout(this.stop.endTimer); this.stop.endTimer = 0; }

    var target = this.stop.targetMs;
    var self = this;
    var all = this.playerList();
    var pressed = [];
    var unpressed = [];
    all.forEach(function (p) {
      var r = self.stop.results[p.pid];
      if (r) {
        var diff = Math.abs(r.elapsedMs - target);
        pressed.push({ pid: p.pid, nick: p.nick, avatar: p.avatar, elapsedMs: r.elapsedMs, diffMs: diff });
      } else {
        unpressed.push({ pid: p.pid, nick: p.nick, avatar: p.avatar, elapsedMs: null, diffMs: null });
      }
    });
    pressed.sort(function (a, b) {
      if (a.diffMs !== b.diffMs) return a.diffMs - b.diffMs;
      return String(a.pid) < String(b.pid) ? -1 : 1;
    });
    var results = [];
    pressed.forEach(function (r, i) {
      var bonus = QS.STOP_BONUS[i] == null ? 0 : QS.STOP_BONUS[i];
      r.rank = i + 1;
      r.bonus = bonus;
      var pl = self.players.get(r.pid);
      if (pl && bonus) pl.score += bonus;
      r.score = pl ? pl.score : 0;
      results.push(r);
    });
    unpressed.forEach(function (r) {
      r.rank = null; r.bonus = 0;
      var pl = self.players.get(r.pid);
      r.score = pl ? pl.score : 0;
      results.push(r);
    });

    this.phase = 'stopResult';
    var mm2 = this.miniMeta();
    this.emit('stopResult', {
      targetMs: target, results: results,
      bonusTable: QS.STOP_BONUS.slice(), autoNextMs: QS.STOP_RESULT_MS,
      round: mm2.round, test: mm2.test, nextRound: mm2.nextRound,
      players: this.playerList()
    });
    this.stop.nextTimer = setTimeout(function () {
      self.stop && (self.stop.nextTimer = 0);
      if (self.phase === 'stopResult') self.afterStopResult();
    }, QS.STOP_RESULT_MS);
  };

  QuizEngine.prototype.afterStopResult = function () {
    if (this.phase !== 'stopResult') return;
    if (this.stop && this.stop.nextTimer) clearTimeout(this.stop.nextTimer);
    if (this.stop) this.stop = null;
    this.afterMiniResult('stop');
  };

  // ---------------- v5.1 미니게임 ④: 다른 그림 1개 찾기 (3단계 · 각자 폰 독립 그리드) ----------------
  QuizEngine.prototype.startOddGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    this.phase = 'odd';
    var now = Date.now();
    this.odd = { ms: QS.ODD_MS, startAt: now, endAt: now + QS.ODD_MS, results: {}, done: false, timers: [], nextTimer: 0 };
    var self = this;
    var mm = this.miniMeta();
    this.emit('oddStart', {
      t: 'oddStart', stages: QS.ODD_STAGES.slice(), ms: QS.ODD_MS, startAt: now, endAt: this.odd.endAt,
      graceMs: QS.ODD_GRACE_MS, bonusTable: QS.ODD_BONUS.slice(),
      round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
    this.odd.timers.push(setTimeout(function () {
      if (self.phase === 'odd' && self.odd && !self.odd.done) self.finishOddGame();
    }, QS.ODD_MS + QS.ODD_GRACE_MS));
  };

  QuizEngine.prototype.submitOdd = function (pid, msg) {
    msg = msg || {};
    if (this.phase !== 'odd' || !this.odd || this.odd.done) return { ok: false, reason: 'late' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: 'noplayer' };
    if (this.odd.results[pid]) return { ok: false, reason: 'dup' };
    var cleared = Math.max(0, Math.min(QS.ODD_STAGES.length, Math.round(Number(msg.cleared) || 0)));
    var elapsedMs = Math.max(0, Math.min(QS.ODD_MS + 3000, Math.round(Number(msg.elapsedMs) || 0)));
    var wrongs = Math.max(0, Math.min(999, Math.round(Number(msg.wrongs) || 0)));
    this.odd.results[pid] = { cleared: cleared, elapsedMs: elapsedMs, wrongs: wrongs };
    var active = this.activePlayers(), done = 0;
    for (var i = 0; i < active.length; i++) if (this.odd.results[active[i].pid]) done++;
    this.emit('oddAnswered', { t: 'oddAnswered', count: done, total: active.length, pid: pid, cleared: cleared });
    if (active.length > 0 && done >= active.length) this.endOddSoon(600);
    return { ok: true };
  };

  QuizEngine.prototype.checkAllOdd = function () {
    if (this.phase !== 'odd' || !this.odd || this.odd.done) return;
    var active = this.activePlayers();
    if (!active.length) return;
    var done = 0;
    for (var i = 0; i < active.length; i++) if (this.odd.results[active[i].pid]) done++;
    if (done >= active.length) this.endOddSoon(600);
  };

  QuizEngine.prototype.endOddSoon = function (delay) {
    if (!this.odd || this.odd.nextTimer || this.odd.done) return;
    var self = this;
    if (this.odd.timers) for (var i = 0; i < this.odd.timers.length; i++) clearTimeout(this.odd.timers[i]);
    this.odd.timers = [];
    this.odd.nextTimer = setTimeout(function () {
      if (self.odd) self.odd.nextTimer = 0;
      if (self.phase === 'odd' && self.odd && !self.odd.done) self.finishOddGame();
    }, delay);
  };

  QuizEngine.prototype.finishOddGame = function () {
    if (!this.odd || this.odd.done) return;
    this.odd.done = true;
    if (this.odd.timers) for (var i = 0; i < this.odd.timers.length; i++) clearTimeout(this.odd.timers[i]);
    this.odd.timers = [];
    if (this.odd.nextTimer) { clearTimeout(this.odd.nextTimer); this.odd.nextTimer = 0; }
    var self = this, maxSt = QS.ODD_STAGES.length;
    var list = [];
    this.players.forEach(function (p) {
      var r = self.odd.results[p.pid];
      list.push({
        pid: p.pid, nick: p.nick, avatar: p.avatar, connected: !!p.connected, isBot: !!p.isBot,
        cleared: r ? r.cleared : 0, elapsedMs: r ? r.elapsedMs : null, wrongs: r ? r.wrongs : 0,
        submitted: !!r, clearedAll: !!(r && r.cleared >= maxSt), rank: null, bonus: 0, total: p.score
      });
    });
    list.sort(function (a, b) {
      if (b.cleared !== a.cleared) return b.cleared - a.cleared;
      var ea = a.elapsedMs == null ? 1e12 : a.elapsedMs, eb = b.elapsedMs == null ? 1e12 : b.elapsedMs;
      if (ea !== eb) return ea - eb;
      return String(a.pid) < String(b.pid) ? -1 : 1;
    });
    var prevC = null, prevE = null, prevRank = 0;
    for (var k = 0; k < list.length; k++) {
      var it = list[k];
      if (prevC !== it.cleared || prevE !== it.elapsedMs) { prevRank = k + 1; prevC = it.cleared; prevE = it.elapsedMs; }
      it.rank = prevRank;
    }
    for (var j = 0; j < list.length; j++) {
      var r2 = list[j];
      var b = r2.cleared > 0 ? (QS.ODD_BONUS[Math.min(r2.rank - 1, QS.ODD_BONUS.length - 1)] || 0) : 0;
      r2.bonus = b;
      var pl = self.players.get(r2.pid);
      if (pl) { if (b) pl.score += b; r2.total = pl.score; }
    }
    this.phase = 'oddResult';
    var mm = this.miniMeta();
    this.emit('oddResult', {
      t: 'oddResult', results: list, bonusTable: QS.ODD_BONUS.slice(), stages: QS.ODD_STAGES.slice(),
      autoNextMs: QS.ODD_RESULT_MS, round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
    this.odd.nextTimer = setTimeout(function () {
      if (self.odd) self.odd.nextTimer = 0;
      if (self.phase === 'oddResult') self.afterOddResult();
    }, QS.ODD_RESULT_MS);
  };

  QuizEngine.prototype.afterOddResult = function () {
    if (this.phase !== 'oddResult') return;
    if (this.odd && this.odd.nextTimer) clearTimeout(this.odd.nextTimer);
    this.odd = null;
    this.afterMiniResult('odd');
  };

  // ---------------- v5.1 미니게임 ⑤: 신호등 반응속도 (빨강 대기 2~5초 → 초록! ms 단위) ----------------
  QuizEngine.prototype.startTrafficGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    this.phase = 'traffic';
    var now = Date.now();
    var delay = Math.round(QS.TRAFFIC_MIN_MS + Math.random() * (QS.TRAFFIC_MAX_MS - QS.TRAFFIC_MIN_MS));
    this.traffic = {
      delayMs: delay, greenAt: now + delay, deadline: now + delay + QS.TRAFFIC_WAIT_MS,
      results: {}, done: false, timers: [], nextTimer: 0
    };
    var self = this;
    var mm = this.miniMeta();
    this.emit('trafficStart', {
      t: 'trafficStart', delayMs: delay, waitMs: QS.TRAFFIC_WAIT_MS, minMs: QS.TRAFFIC_MIN_MS, maxMs: QS.TRAFFIC_MAX_MS,
      graceMs: 900, round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
    this.traffic.timers.push(setTimeout(function () {
      if (self.phase === 'traffic' && self.traffic && !self.traffic.done) self.finishTrafficGame();
    }, delay + QS.TRAFFIC_WAIT_MS + 900));
  };

  QuizEngine.prototype.submitTraffic = function (pid, msg) {
    msg = msg || {};
    if (this.phase !== 'traffic' || !this.traffic || this.traffic.done) return { ok: false, reason: 'late' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: 'noplayer' };
    if (this.traffic.results[pid]) return { ok: false, reason: 'dup' };
    var falseStart = !!msg.falseStart;
    var ms = null;
    if (!falseStart) {
      ms = Number(msg.ms);
      if (!isFinite(ms) || ms < 0) return { ok: false, reason: 'bad' };
      ms = Math.min(30000, Math.round(ms));
    }
    this.traffic.results[pid] = { falseStart: falseStart, ms: ms };
    var active = this.activePlayers(), done = 0;
    for (var i = 0; i < active.length; i++) if (this.traffic.results[active[i].pid]) done++;
    this.emit('trafficAnswered', { t: 'trafficAnswered', count: done, total: active.length, pid: pid, falseStart: falseStart, ms: ms });
    if (active.length > 0 && done >= active.length) this.endTrafficSoon(650);
    return { ok: true, ms: ms, falseStart: falseStart };
  };

  QuizEngine.prototype.checkAllTraffic = function () {
    if (this.phase !== 'traffic' || !this.traffic || this.traffic.done) return;
    var active = this.activePlayers();
    if (!active.length) return;
    var done = 0;
    for (var i = 0; i < active.length; i++) if (this.traffic.results[active[i].pid]) done++;
    if (done >= active.length) this.endTrafficSoon(650);
  };

  QuizEngine.prototype.endTrafficSoon = function (delay) {
    if (!this.traffic || this.traffic.nextTimer || this.traffic.done) return;
    var self = this;
    if (this.traffic.timers) for (var i = 0; i < this.traffic.timers.length; i++) clearTimeout(this.traffic.timers[i]);
    this.traffic.timers = [];
    this.traffic.nextTimer = setTimeout(function () {
      if (self.traffic) self.traffic.nextTimer = 0;
      if (self.phase === 'traffic' && self.traffic && !self.traffic.done) self.finishTrafficGame();
    }, delay);
  };

  QuizEngine.prototype.finishTrafficGame = function () {
    if (!this.traffic || this.traffic.done) return;
    this.traffic.done = true;
    if (this.traffic.timers) for (var i = 0; i < this.traffic.timers.length; i++) clearTimeout(this.traffic.timers[i]);
    this.traffic.timers = [];
    if (this.traffic.nextTimer) { clearTimeout(this.traffic.nextTimer); this.traffic.nextTimer = 0; }
    var self = this;
    var list = [];
    this.players.forEach(function (p) {
      var r = self.traffic.results[p.pid];
      var valid = !!(r && !r.falseStart && r.ms != null);
      list.push({
        pid: p.pid, nick: p.nick, avatar: p.avatar, connected: !!p.connected, isBot: !!p.isBot,
        ms: r ? r.ms : null, falseStart: !!(r && r.falseStart), submitted: !!r, valid: valid,
        rank: null, bonus: 0, total: p.score
      });
    });
    // 정렬: 유효 기록(빠른 순) → 부정출발 → 미응답
    function bucket(x) { return x.valid ? 0 : (x.falseStart ? 1 : 2); }
    list.sort(function (a, b) {
      var ba = bucket(a), bb = bucket(b);
      if (ba !== bb) return ba - bb;
      if (a.valid && b.valid && a.ms !== b.ms) return a.ms - b.ms;
      return String(a.pid) < String(b.pid) ? -1 : 1;
    });
    var prevMs = null, prevRank = 0, vrank = 0;
    for (var k = 0; k < list.length; k++) {
      var it = list[k];
      if (it.valid) {
        vrank++;
        if (prevMs === null || it.ms !== prevMs) { prevRank = vrank; prevMs = it.ms; }
        it.rank = prevRank;
      }
    }
    for (var j = 0; j < list.length; j++) {
      var r2 = list[j];
      var b = r2.valid ? (QS.TRAFFIC_BONUS[Math.min(r2.rank - 1, QS.TRAFFIC_BONUS.length - 1)] || 0) : 0;
      r2.bonus = b;
      var pl = self.players.get(r2.pid);
      if (pl) { if (b) pl.score += b; r2.total = pl.score; }
    }
    this.phase = 'trafficResult';
    var mm = this.miniMeta();
    this.emit('trafficResult', {
      t: 'trafficResult', results: list, bonusTable: QS.TRAFFIC_BONUS.slice(), delayMs: this.traffic.delayMs,
      autoNextMs: QS.TRAFFIC_RESULT_MS, round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
    this.traffic.nextTimer = setTimeout(function () {
      if (self.traffic) self.traffic.nextTimer = 0;
      if (self.phase === 'trafficResult') self.afterTrafficResult();
    }, QS.TRAFFIC_RESULT_MS);
  };

  QuizEngine.prototype.afterTrafficResult = function () {
    if (this.phase !== 'trafficResult') return;
    if (this.traffic && this.traffic.nextTimer) clearTimeout(this.traffic.nextTimer);
    this.traffic = null;
    this.afterMiniResult('traffic');
  };

  // ---------------- v5.1 미니게임 ⑥: 순서 기억 (사이먼) — 3칸→4칸→5칸… 성공할 때마다 단계 상승 ----------------
  QuizEngine.prototype.simonAliveList = function () {
    var out = [];
    if (!this.simon) return out;
    for (var pid in this.simon.alive) if (Object.prototype.hasOwnProperty.call(this.simon.alive, pid) && this.simon.alive[pid]) out.push(pid);
    return out;
  };

  QuizEngine.prototype.startSimonGame = function (ctx) {
    this.clearTimers();
    this.miniCtx = ctx || { round: 1, test: false };
    this.phase = 'simon';
    var alive = {};
    var act = this.activePlayers();
    act.forEach(function (p) { alive[p.pid] = true; });
    this.simon = {
      level: 0, seq: [], alive: alive, best: {}, clearedMs: {}, results: {}, responded: {},
      stage: 'idle', deadline: 0, levelStartAt: 0, done: false,
      timer: 0, showTimer: 0, endTimer: 0, nextTimer: 0
    };
    var self = this;
    var mm = this.miniMeta();
    this.emit('simonStart', { t: 'simonStart', round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList() });
    this.simon.showTimer = setTimeout(function () {
      if (self.simon) self.simon.showTimer = 0;
      if (self.phase === 'simon' && self.simon && !self.simon.done) {
        if (!self.simonAliveList().length) { self.finishSimonGame(); return; }
        self.emitSimonLevel();
      }
    }, 450);
  };

  QuizEngine.prototype.emitSimonLevel = function () {
    var s = this.simon;
    if (!s || s.done) return;
    s.level++;
    var len = Math.min(QS.SIMON_MAX_LEN, QS.SIMON_START_LEN + s.level - 1);
    // 클래식 사이먼: 앞 단계 순서에 새 색 1개를 이어 붙인다(같은 색 3연속만 피함)
    while (s.seq.length < len) {
      var c = Math.floor(Math.random() * 4), n = s.seq.length;
      if (n >= 2 && c === s.seq[n - 1] && c === s.seq[n - 2]) continue;
      s.seq.push(c);
    }
    s.seq = s.seq.slice(0, len);
    var seq = s.seq.slice(0, len);
    var showMs = QS.SIMON_LEAD_MS + len * (QS.SIMON_ON_MS + QS.SIMON_OFF_MS) + 260;
    var inputMs = QS.SIMON_INPUT_BASE_MS + len * QS.SIMON_INPUT_PER_MS;
    var now = Date.now();
    s.stage = 'show';
    s.responded = {};
    s.levelStartAt = now;
    s.deadline = now + showMs + inputMs;
    var self = this;
    var mm = this.miniMeta();
    var lv = s.level;
    this.emit('simonLevel', {
      t: 'simonLevel', level: s.level, len: len, seq: seq, onMs: QS.SIMON_ON_MS, offMs: QS.SIMON_OFF_MS,
      leadMs: QS.SIMON_LEAD_MS, showMs: showMs, inputMs: inputMs, deadline: s.deadline,
      alive: this.simonAliveList(), maxLen: QS.SIMON_MAX_LEN,
      round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
    if (s.timer) clearTimeout(s.timer);
    s.timer = setTimeout(function () {
      if (self.simon) self.simon.timer = 0;
      if (self.phase !== 'simon' || self.simon !== s || s.done || s.level !== lv) return;
      s.stage = 'input';
      self.emit('simonInput', { t: 'simonInput', level: s.level, inputMs: inputMs, deadline: s.deadline, alive: self.simonAliveList() });
    }, showMs);
    if (s.endTimer) clearTimeout(s.endTimer);
    s.endTimer = setTimeout(function () {
      if (self.simon) self.simon.endTimer = 0;
      if (self.phase !== 'simon' || self.simon !== s || s.done || s.level !== lv) return;
      if (s.stage !== 'input') return;
      var alive = self.simonAliveList();
      for (var i = 0; i < alive.length; i++) if (!s.responded[alive[i]]) s.responded[alive[i]] = { ok: false, timeout: true };
      var done = 0;
      for (var j = 0; j < alive.length; j++) if (s.responded[alive[j]]) done++;
      self.emit('simonAnswered', { t: 'simonAnswered', count: done, total: alive.length, pid: null, ok: false, level: s.level, timeout: true });
      self.endSimonLevelSoon(500);
    }, showMs + inputMs);
  };

  QuizEngine.prototype.submitSimon = function (pid, msg) {
    msg = msg || {};
    var s = this.simon;
    if (this.phase !== 'simon' || !s || s.done) return { ok: false, reason: 'late' };
    if (!s.alive[pid]) return { ok: false, reason: 'out' };
    if (Number(msg.level) !== s.level) return { ok: false, reason: 'stale' };
    if (s.responded[pid]) return { ok: false, reason: 'dup' };
    if (s.stage !== 'input') return { ok: false, reason: 'early' };
    var taps = Array.isArray(msg.taps) ? msg.taps.slice(0, 12) : [];
    var ok = taps.length === s.seq.length;
    for (var i = 0; ok && i < taps.length; i++) if (Number(taps[i]) !== s.seq[i]) ok = false;
    s.responded[pid] = { ok: !!ok, taps: taps };
    if (ok) {
      s.best[pid] = s.level;
      s.clearedMs[pid] = (s.clearedMs[pid] || 0) + Math.max(0, Date.now() - s.levelStartAt);
    }
    var alive = this.simonAliveList(), done = 0;
    for (var j = 0; j < alive.length; j++) if (s.responded[alive[j]]) done++;
    this.emit('simonAnswered', { t: 'simonAnswered', count: done, total: alive.length, pid: pid, ok: !!ok, level: s.level });
    if (alive.length > 0 && done >= alive.length) this.endSimonLevelSoon(900);
    return { ok: true, correct: !!ok, level: s.level };
  };

  QuizEngine.prototype.checkAllSimon = function () {
    var s = this.simon;
    if (this.phase !== 'simon' || !s || s.done) return;
    var alive = this.simonAliveList();
    if (!alive.length) return;
    var done = 0;
    for (var i = 0; i < alive.length; i++) if (s.responded[alive[i]]) done++;
    if (done >= alive.length) this.endSimonLevelSoon(900);
  };

  QuizEngine.prototype.endSimonLevelSoon = function (delay) {
    var s = this.simon;
    if (!s || s.nextTimer || s.done) return;
    var self = this;
    if (s.timer) { clearTimeout(s.timer); s.timer = 0; }
    if (s.endTimer) { clearTimeout(s.endTimer); s.endTimer = 0; }
    s.nextTimer = setTimeout(function () {
      if (self.simon) self.simon.nextTimer = 0;
      if (self.phase === 'simon' && self.simon === s && !s.done) self.evaluateSimonLevel();
    }, delay);
  };

  QuizEngine.prototype.evaluateSimonLevel = function () {
    var s = this.simon;
    if (!s || s.done) return;
    var alive = this.simonAliveList();
    var anyOk = false;
    for (var i = 0; i < alive.length; i++) {
      var r = s.responded[alive[i]];
      if (r && r.ok) anyOk = true;
      else {
        s.alive[alive[i]] = false;
        s.results[alive[i]] = { best: s.level - 1, clearedMs: s.clearedMs[alive[i]] || 0, out: true };
      }
    }
    if (anyOk && s.seq.length < QS.SIMON_MAX_LEN) { this.emitSimonLevel(); return; }
    this.finishSimonGame();
  };

  QuizEngine.prototype.finishSimonGame = function () {
    var s = this.simon;
    if (!s || s.done) return;
    s.done = true;
    if (s.timer) { clearTimeout(s.timer); s.timer = 0; }
    if (s.showTimer) { clearTimeout(s.showTimer); s.showTimer = 0; }
    if (s.endTimer) { clearTimeout(s.endTimer); s.endTimer = 0; }
    if (s.nextTimer) { clearTimeout(s.nextTimer); s.nextTimer = 0; }
    var self = this;
    var list = [];
    this.players.forEach(function (p) {
      var res = s.results[p.pid];
      var best = res ? res.best : (s.best[p.pid] || 0);
      var clearedMs = res ? res.clearedMs : (s.clearedMs[p.pid] || 0);
      list.push({
        pid: p.pid, nick: p.nick, avatar: p.avatar, connected: !!p.connected, isBot: !!p.isBot,
        best: best, clearedMs: clearedMs, out: !!(res && res.out), rank: null, bonus: 0, total: p.score
      });
    });
    list.sort(function (a, b) {
      if (b.best !== a.best) return b.best - a.best;
      if (a.best > 0 && a.clearedMs !== b.clearedMs) return a.clearedMs - b.clearedMs;
      return String(a.pid) < String(b.pid) ? -1 : 1;
    });
    var prevB = null, prevT = null, prevRank = 0;
    for (var k = 0; k < list.length; k++) {
      var it = list[k];
      var tk = it.best > 0 ? it.clearedMs : null;
      if (prevB !== it.best || prevT !== tk) { prevRank = k + 1; prevB = it.best; prevT = tk; }
      it.rank = prevRank;
    }
    for (var j = 0; j < list.length; j++) {
      var r2 = list[j];
      var b = r2.best > 0 ? (QS.SIMON_BONUS[Math.min(r2.rank - 1, QS.SIMON_BONUS.length - 1)] || 0) : 0;
      r2.bonus = b;
      var pl = self.players.get(r2.pid);
      if (pl) { if (b) pl.score += b; r2.total = pl.score; }
    }
    this.phase = 'simonResult';
    var mm = this.miniMeta();
    this.emit('simonResult', {
      t: 'simonResult', results: list, bonusTable: QS.SIMON_BONUS.slice(), levels: s.level,
      autoNextMs: QS.SIMON_RESULT_MS, round: mm.round, test: mm.test, nextRound: mm.nextRound, players: this.playerList()
    });
    this.simon.nextTimer = setTimeout(function () {
      if (self.simon) self.simon.nextTimer = 0;
      if (self.phase === 'simonResult') self.afterSimonResult();
    }, QS.SIMON_RESULT_MS);
  };

  QuizEngine.prototype.afterSimonResult = function () {
    if (this.phase !== 'simonResult') return;
    if (this.simon && this.simon.nextTimer) clearTimeout(this.simon.nextTimer);
    this.simon = null;
    this.afterMiniResult('simon');
  };

  // ---------------- v3 미니게임: 하극상 룰렛 (R5 직전) ----------------
  QuizEngine.prototype.roulettePayload = function () {
    return {
      t: 'roulette', spinner: this.roulette.spinner,
      outcomes: QS.ROULETTE.slice(), deadline: this.roulette.deadline,
      waitMs: QS.ROULETTE_WAIT_MS, spinMs: QS.ROULETTE_SPIN_MS,
      round: 5, players: this.playerList()
    };
  };

  QuizEngine.prototype.startRoulette = function () {
    var spinner = this.findLowest(null);
    if (!spinner) { this.startPick(this.totalRounds); return; }
    this.phase = 'roulette';
    this.roulette = {
      spinner: { pid: spinner.pid, nick: spinner.nick, avatar: spinner.avatar },
      deadline: Date.now() + QS.ROULETTE_WAIT_MS,
      result: null, timer: 0, nextTimer: 0
    };
    var self = this;
    this.roulette.timer = setTimeout(function () {
      if (self.phase === 'roulette' && self.roulette && !self.roulette.result) self.spinRoulette(spinner.pid, true);
    }, QS.ROULETTE_WAIT_MS);
    this.emit('roulette', this.roulettePayload());
  };

  QuizEngine.prototype.spinRoulette = function (pid, auto) {
    if (this.phase !== 'roulette' || !this.roulette || this.roulette.result) return { ok: false, reason: '지금은 돌릴 수 없어요.' };
    if (!auto && pid !== this.roulette.spinner.pid) return { ok: false, reason: '룰렛은 꼴찌만 돌릴 수 있어요.' };
    clearTimeout(this.roulette.timer);

    var idx = Math.floor(Math.random() * QS.ROULETTE.length);
    var outcome = QS.ROULETTE[idx];
    var deltas = {};
    var extra = {};
    var spinnerPid = this.roulette.spinner.pid;
    var sp = this.players.get(spinnerPid);

    var oid = outcome.id;
    if (oid === 'bonus150' || oid === 'bonus100' || oid === 'bonus50') {
      var amt = oid === 'bonus150' ? 150 : (oid === 'bonus100' ? 100 : 50);
      if (sp) { sp.score += amt; deltas[sp.pid] = amt; }
    } else if (oid === 'next2') {
      this.pendingNextDoublePid = spinnerPid;
      extra.next2 = true;
    } else if (oid === 'leaderMinus') {
      var leader = this.findLeader();
      if (leader) {
        leader.score = Math.max(0, leader.score - 100);
        deltas[leader.pid] = -100;
        extra.leader = { pid: leader.pid, nick: leader.nick, avatar: leader.avatar };
      }
    } else if (oid === 'all50') {
      this.players.forEach(function (p) {
        if (p.connected) { p.score += 50; deltas[p.pid] = 50; }
      });
    } else if (oid === 'refill') {
      var kinds = QS.shuffle(QS.ITEM_KINDS.slice());
      var refilled = null;
      for (var ki = 0; ki < kinds.length; ki++) {
        if (this.used[kinds[ki]] && this.used[kinds[ki]].has(spinnerPid)) {
          this.used[kinds[ki]].delete(spinnerPid);
          refilled = kinds[ki];
          break;
        }
      }
      extra.refill = refilled;
    }
    /* blank: 점수 변동 없음 */

    this.roulette.result = { index: idx, outcome: outcome, deltas: deltas, extra: extra };
    this.phase = 'rouletteResult';
    var self = this;
    this.emit('rouletteResult', {
      spinner: this.roulette.spinner, index: idx, outcome: outcome,
      deltas: deltas, extra: extra, auto: !!auto, r5Hint: this.r5Hint,
      spinMs: QS.ROULETTE_SPIN_MS, autoNextMs: QS.ROULETTE_RESULT_MS,
      outcomes: QS.ROULETTE.slice(), players: this.playerList()
    });
    this.roulette.nextTimer = setTimeout(function () {
      if (self.roulette) self.roulette.nextTimer = 0;
      if (self.phase === 'rouletteResult') self.afterRouletteResult();
    }, QS.ROULETTE_SPIN_MS + QS.ROULETTE_RESULT_MS);
    return { ok: true, index: idx, outcome: outcome };
  };

  QuizEngine.prototype.afterRouletteResult = function () {
    if (this.phase !== 'rouletteResult') return;
    if (this.roulette && this.roulette.nextTimer) clearTimeout(this.roulette.nextTimer);
    this.roulette = null;
    this.startPick(this.totalRounds);
  };

  // v4: 현재 문제의 qKey (라운드·문제번호·문제id) — TV·폰 동기화 기준
  QuizEngine.prototype.currentQKey = function () {
    var q = this.curQ, m = this.curMeta;
    if (!q || !m) return '';
    var id = q.id || '';
    if (m.mode === 'board') return 'R' + m.round + '-Q' + m.inRoundNo + '-' + id;
    return 'C' + (this.qIndex + 1) + '-' + id;
  };

  QuizEngine.prototype.finish = function () {
    this.clearAllTimers();
    this.phase = 'final';
    var ranking = QS.rankPlayers(this.playerList());
    this.emit('final', {
      ranking: ranking,
      mode: this.mode,
      modeLabel: this.mode === 'board' ? (this.totalRounds + '라운드 보드') : (this.mode === 'speedox' ? '⚡ 스피드 OX 20' : ('클래식 ' + this.seq.length + '문제')),
      totalQuestions: this.total(),
      totalRounds: this.totalRounds,
      players: ranking
    });
  };

  // 새 게임: 점수·아이템 초기화 후 대기실로
  QuizEngine.prototype.restart = function () {
    this.clearAllTimers();
    this.phase = 'lobby';
    this.qIndex = -1;
    this.roundIndex = 0;
    this.curQ = null;
    this.curMeta = null;
    this.answers = new Map();
    this.rounds = [];
    this.seq = [];
    this.usedQ = {};
    this.r5Hint = false;
    this.pendingNextDoublePid = null;
    this.next2ActivePid = null;
    this.curOpts = []; this.curAns = -1; this.optOrder = null;
    this.cup = null; this.mole = null; this.odd = null; this.traffic = null; this.simon = null;
    this.miniCtx = null; this.miniPlan = []; this._preTestScores = null;
    for (var k in this.used) if (this.used[k]) this.used[k].clear();
    this.doubleActive = {};
    this.fiftyRemoved = {};
    this.players.forEach(function (p) { p.score = 0; p.roundGained = 0; p.combo = 0; p.bestCombo = 0; });
    this.reassignHost();
    this.emit('lobby', { players: this.playerList() });
  };

  QuizEngine.prototype.hasUsed = function (pid, kind) {
    return this.used[kind] ? this.used[kind].has(pid) : false;
  };

  QuizEngine.prototype.usedOf = function (pid) {
    return {
      freeze: this.hasUsed(pid, 'freeze'), fog: this.hasUsed(pid, 'fog'),
      double: this.hasUsed(pid, 'double'), fifty: this.hasUsed(pid, 'fifty'),
      shuffle: this.hasUsed(pid, 'shuffle')
    };
  };

  QuizEngine.prototype.isItemRoundNow = function () {
    return !!(this.phase === 'question' && this.curMeta && this.curMeta.itemRound && this.curQ && this.curQ.type !== 'short');
  };

  // 아이템 사용 검증(TV 호스트가 권한 보유): 아이템전 라운드인지, 중복 사용 아닌지, 대상이 유효한지
  QuizEngine.prototype.useItem = function (fromPid, kind, targetPid) {
    if (this.phase !== 'question' || !this.curQ) return { ok: false, reason: '문제 풀이 중에만 쓸 수 있어요.' };
    if (this.curQ.type === 'short') return { ok: false, reason: '단답형 문제에서는 아이템을 쓸 수 없어요.' };
    if (!this.used[kind] || QS.ITEM_KINDS.indexOf(kind) < 0) return { ok: false, reason: '알 수 없는 아이템이에요.' };
    if (!this.curMeta || !this.curMeta.itemRound) {
      return { ok: false, reason: '아이템전 라운드에서만 쓸 수 있어요.' };
    }
    var from = this.players.get(fromPid);
    if (!from || !from.connected) return { ok: false, reason: '플레이어를 찾을 수 없어요.' };
    if (this.used[kind].has(fromPid)) return { ok: false, reason: '이미 사용했어요.' };

    var data, dur;
    if (kind === 'freeze' || kind === 'fog' || kind === 'shuffle') {
      var to = this.players.get(targetPid);
      if (!to || !to.connected) return { ok: false, reason: '대상을 찾을 수 없어요.' };
      if (fromPid === targetPid) return { ok: false, reason: '자기 자신에게는 쓸 수 없어요.' };
      dur = kind === 'freeze' ? QS.FREEZE_MS : (kind === 'fog' ? QS.FOG_MS : QS.SHUFFLE_MS);
      data = {
        kind: kind, fromPid: from.pid, fromNick: from.nick, fromAvatar: from.avatar,
        toPid: to.pid, toNick: to.nick, toAvatar: to.avatar, durationMs: dur
      };
    } else {
      // ×2 점수권 / 50:50 은 자신에게만: 이미 답을 낸 뒤에는 쓸 수 없다
      if (this.answers.has(fromPid)) return { ok: false, reason: '이미 답을 제출했어요.' };
      if (kind === 'double') {
        this.doubleActive[fromPid] = true;
        data = {
          kind: 'double', fromPid: from.pid, fromNick: from.nick, fromAvatar: from.avatar,
          toPid: from.pid, toNick: from.nick, toAvatar: from.avatar, durationMs: 0,
          mult: this.curMeta.roundMult || 1
        };
      } else {
        var q = this.curQ;
        var optsNow = (this.curOpts && this.curOpts.length) ? this.curOpts : (q.options || []);
        var wrongs = [];
        for (var i = 0; i < optsNow.length; i++) if (i !== this.curAns) wrongs.push(i);
        wrongs = QS.shuffle(wrongs).slice(0, 2);
        wrongs.sort(function (a, b) { return a - b; });
        this.fiftyRemoved[fromPid] = wrongs;
        data = {
          kind: 'fifty', fromPid: from.pid, fromNick: from.nick, fromAvatar: from.avatar,
          toPid: from.pid, toNick: from.nick, toAvatar: from.avatar, durationMs: 0,
          remove: wrongs
        };
      }
    }
    this.used[kind].add(fromPid);
    this.emit('itemUsed', data);
    return { ok: true, data: data };
  };

  window.QuizEngine = QuizEngine;
})();
