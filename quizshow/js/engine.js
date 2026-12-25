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

    this.players = new Map(); // pid -> { pid, nick, avatar, score, roundGained, connected, isBot, order }
    this.phase = 'lobby';     // lobby | question | reveal | stop | stopResult | roulette | rouletteResult | pick | board | final
    this.mode = 'board';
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
    if (this.mode === 'board') return QS.BOARD_ROUNDS * QS.BOARD_Q_PER_ROUND;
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
      pid: p.pid, nick: p.nick, avatar: p.avatar, score: p.score,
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
    }
  };

  QuizEngine.prototype.resetPerGamePlayerState = function () {
    this.players.forEach(function (p) { p.score = 0; p.roundGained = 0; });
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
      for (var r = 1; r <= QS.BOARD_ROUNDS; r++) {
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

    // v3: 하극상 룰렛 힌트 → R5(파이널 라운드) 전 문제에서 오답 1개 제거
    var hintRemove = -1;
    if (this.r5Hint && meta.mode === 'board' && meta.round === 5 && qtype0 !== 'short' && qtype0 !== 'ox' && qtype0 !== 'quad_img') {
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
      type: q.type || '', images: q.images || null, tensionMs: meta.mode === 'speedox' ? QS.SPEED_TENSION_MS : QS.TENSION_MS,
      figureSvg: q.svg || '', image: q.image || '', silhouette: !!q.silhouette,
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
    var gained = base * mult * dbl;
    p.score += gained;
    p.roundGained += gained;

    this.answers.set(pid, {
      choice: choice, text: ansText, elapsedMs: elapsed, correct: correct, order: order,
      base: base, mult: mult, double: dbl, gained: gained
    });

    var active = this.activePlayers();
    var answeredCount = 0;
    for (var i = 0; i < active.length; i++) if (this.answers.has(active[i].pid)) answeredCount++;

    this.emit('answered', { count: answeredCount, total: active.length, pid: pid, choice: choice });

    if (active.length > 0 && answeredCount >= active.length) this.endRoundSoon(450);
    return { ok: true, correct: correct, order: order, gained: gained, base: base, mult: mult, double: dbl };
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
      isLast = roundEnd && this.roundIndex >= QS.BOARD_ROUNDS;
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
      hasFigure: !!(q.svg || q.image || (q.images && q.images.length)), image: q.image || '', silhouette: !!q.silhouette,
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
    if (this.roundIndex >= QS.BOARD_ROUNDS) { this.finish(); return; }
    // v5: R1이 끝나면 '야바위 컵 섞기' 보너스 미니게임
    if (this.roundIndex === 1) { this.startCupGame(); return; }
    // v3: R2가 끝나면 '눈치 7.00초 스톱' 미니게임 1회
    if (this.roundIndex === 2) { this.startStopGame(); return; }
    // v5: R3이 끝나면 '폰 10초 두더지 잡기' 보너스 미니게임
    if (this.roundIndex === 3) { this.startMoleGame(); return; }
    // v3: R4가 끝나면 '하극상 룰렛' 1회 → 그다음 R5 분야 선택
    if (this.roundIndex === 4) { this.startRoulette(); return; }
    this.startPick(this.roundIndex + 1);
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


  // ---------------- v5 보너스 미니게임 ①: 야바위 컵 섞기 (R1 끝) ----------------
  QuizEngine.prototype.cupPayload = function () {
    return {
      t: 'cupStart', cups: this.cup.n, ballStart: this.cup.ballStart, swaps: this.cup.swaps,
      revealMs: QS.CUP_REVEAL_MS, swapMs: QS.CUP_SWAP_MS, pickMs: QS.CUP_PICK_MS,
      round: 1, players: this.playerList()
    };
  };

  QuizEngine.prototype.startCupGame = function () {
    this.clearTimers();
    var n = QS.CUP_COUNT || 3;
    var ball = Math.floor(Math.random() * n);
    var swaps = [];
    var prevKey = '';
    for (var i = 0; i < QS.CUP_SWAPS; i++) {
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
    this.emit('cupPick', {
      t: 'cupPick', cups: this.cup.n, deadline: this.cup.deadline, pickMs: QS.CUP_PICK_MS,
      round: 1, players: this.playerList()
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
    this.emit('cupResult', {
      t: 'cupResult', answer: this.cup.ball, cups: this.cup.n, results: results, bonus: QS.CUP_BONUS,
      autoNextMs: QS.CUP_RESULT_MS, round: 1, players: this.playerList()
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
    this.startPick(2);
  };

  // ---------------- v5 보너스 미니게임 ②: 폰 10초 두더지 잡기 (R3 끝) ----------------
  QuizEngine.prototype.molePayload = function () {
    return {
      t: 'moleStart', ms: this.mole.ms, startAt: this.mole.startAt, endAt: this.mole.endAt,
      graceMs: QS.MOLE_GRACE_MS, bonusTable: QS.MOLE_BONUS.slice(), round: 3, players: this.playerList()
    };
  };

  QuizEngine.prototype.startMoleGame = function () {
    this.clearTimers();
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
    this.emit('moleResult', {
      t: 'moleResult', results: list, bonusTable: QS.MOLE_BONUS.slice(),
      autoNextMs: QS.MOLE_RESULT_MS, round: 3, players: this.playerList()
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
    this.startPick(4);
  };

  // ---------------- v3 미니게임: 눈치 7.00초 스톱 ----------------
  QuizEngine.prototype.stopPayload = function () {
    return {
      t: 'stopStart', targetMs: QS.STOP_TARGET_MS,
      startAt: this.stop.startAt, endAt: this.stop.endAt,
      collectMs: QS.STOP_COLLECT_MS, round: 2,
      players: this.playerList()
    };
  };

  QuizEngine.prototype.startStopGame = function () {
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
    this.emit('stopResult', {
      targetMs: target, results: results,
      bonusTable: QS.STOP_BONUS.slice(), autoNextMs: QS.STOP_RESULT_MS,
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
    this.startPick(3);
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
    if (!spinner) { this.startPick(5); return; }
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
    this.startPick(5);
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
      modeLabel: this.mode === 'board' ? '5라운드 보드' : (this.mode === 'speedox' ? '⚡ 스피드 OX 20' : ('클래식 ' + this.seq.length + '문제')),
      totalQuestions: this.total(),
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
    this.cup = null; this.mole = null;
    for (var k in this.used) if (this.used[k]) this.used[k].clear();
    this.doubleActive = {};
    this.fiftyRemoved = {};
    this.players.forEach(function (p) { p.score = 0; p.roundGained = 0; });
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
