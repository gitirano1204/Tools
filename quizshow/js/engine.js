/* 우리집 퀴즈쇼 - 게임 엔진 (TV 호스트가 권한을 가짐) */
(function () {
  'use strict';
  var QS = window.QS;

  function QuizEngine(opts) {
    this.questions = opts.questions || [];
    this.limitMs = opts.timeLimitMs || QS.DEFAULT_LIMIT_MS;
    this.autoNextMs = opts.autoNextMs == null ? QS.AUTO_NEXT_MS : opts.autoNextMs;
    this.onEvent = opts.onEvent || function () {};

    this.players = new Map(); // pid -> { pid, nick, avatar, score, connected, isBot }
    this.phase = 'lobby';     // lobby | question | reveal | final
    this.qIndex = -1;
    this.qStartAt = 0;
    this.qDeadline = 0;
    this.answers = new Map(); // pid -> { choice, elapsedMs, correct, gained }
    this.used = { freeze: new Set(), fog: new Set() };
    this.revealAt = 0;

    this.roundTimer = null;
    this.endSoonTimer = null;
    this.nextTimer = null;
  }

  QuizEngine.prototype.emit = function (type, data) {
    this.onEvent(type, data || {});
  };

  QuizEngine.prototype.total = function () { return this.questions.length; };
  QuizEngine.prototype.getPlayer = function (pid) { return this.players.get(pid); };

  QuizEngine.prototype.pub = function (p) {
    return { pid: p.pid, nick: p.nick, avatar: p.avatar, score: p.score, connected: !!p.connected, isBot: !!p.isBot };
  };

  QuizEngine.prototype.playerList = function () {
    var self = this;
    return Array.from(this.players.values()).map(function (p) { return self.pub(p); });
  };

  QuizEngine.prototype.activePlayers = function () {
    return Array.from(this.players.values()).filter(function (p) { return p.connected; });
  };

  QuizEngine.prototype.clearTimers = function () {
    if (this.roundTimer) { clearTimeout(this.roundTimer); this.roundTimer = null; }
    if (this.endSoonTimer) { clearTimeout(this.endSoonTimer); this.endSoonTimer = null; }
    if (this.nextTimer) { clearTimeout(this.nextTimer); this.nextTimer = null; }
  };

  // 입장 / 재접속(같은 pid면 점수·아이템 사용 기록 유지)
  QuizEngine.prototype.addOrRestore = function (pid, nick, avatar) {
    var p = this.players.get(pid);
    if (p) {
      p.connected = true;
      if (nick) p.nick = nick;
      if (avatar) p.avatar = avatar;
    } else {
      p = { pid: pid, nick: nick || '플레이어', avatar: avatar || QS.AVATARS[0], score: 0, connected: true, isBot: false };
      this.players.set(pid, p);
    }
    if (this.phase === 'lobby') this.emit('lobby', { players: this.playerList() });
    return p;
  };

  QuizEngine.prototype.setConnected = function (pid, connected) {
    var p = this.players.get(pid);
    if (!p) return;
    p.connected = !!connected;
    if (this.phase === 'lobby') {
      if (!connected) {
        this.players.delete(pid);
        this.used.freeze.delete(pid);
        this.used.fog.delete(pid);
        this.emit('lobby', { players: this.playerList() });
      }
    } else if (!connected) {
      // 게임 중 이탈: 기록은 남기고, 남은 인원이 모두 답했는지 확인
      this.checkAllAnswered();
    }
  };

  QuizEngine.prototype.startGame = function () {
    if (this.phase !== 'lobby') return false;
    var self = this;
    this.players.forEach(function (p) { p.score = 0; });
    this.used.freeze.clear();
    this.used.fog.clear();
    this.qIndex = -1;
    this.answers = new Map();
    this.nextQuestion();
    return true;
  };

  QuizEngine.prototype.nextQuestion = function () {
    this.clearTimers();
    this.qIndex += 1;
    if (this.qIndex >= this.questions.length) { this.finish(); return; }

    var q = this.questions[this.qIndex];
    var self = this;
    this.answers = new Map();
    this.phase = 'question';
    this.qStartAt = Date.now();
    this.qDeadline = this.qStartAt + this.limitMs;

    this.emit('question', {
      index: this.qIndex,
      total: this.total(),
      category: q.category,
      question: q.question,
      options: q.options.slice(),
      limitMs: this.limitMs,
      startAt: this.qStartAt,
      deadline: this.qDeadline
    });

    this.roundTimer = setTimeout(function () {
      self.roundTimer = null;
      self.finishRound();
    }, this.limitMs);
  };

  QuizEngine.prototype.submitAnswer = function (pid, qIndex, choice) {
    if (this.phase !== 'question' || qIndex !== this.qIndex) return { ok: false, reason: 'late' };
    var p = this.players.get(pid);
    if (!p || !p.connected) return { ok: false, reason: 'noplayer' };
    if (this.answers.has(pid)) return { ok: false, reason: 'dup' };
    choice = Number(choice);
    if (!(choice >= 0 && choice <= 3) || Math.floor(choice) !== choice) return { ok: false, reason: 'bad' };

    var now = Date.now();
    if (now > this.qDeadline + 60) return { ok: false, reason: 'late' };

    var elapsed = now - this.qStartAt;
    if (elapsed < 0) elapsed = 0;
    if (elapsed > this.limitMs) elapsed = this.limitMs;

    var q = this.questions[this.qIndex];
    var correct = choice === q.answer;
    var gained = QS.calcScore(correct, elapsed, this.limitMs);
    p.score += gained;

    this.answers.set(pid, { choice: choice, elapsedMs: elapsed, correct: correct, gained: gained });

    var active = this.activePlayers();
    var answeredCount = 0;
    for (var i = 0; i < active.length; i++) if (this.answers.has(active[i].pid)) answeredCount++;

    this.emit('answered', { count: answeredCount, total: active.length, pid: pid, choice: choice });

    if (active.length > 0 && answeredCount >= active.length) this.endRoundSoon(450);
    return { ok: true, correct: correct, gained: gained };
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

    var q = this.questions[this.qIndex];
    var self = this;
    var results = Array.from(this.players.values()).map(function (p) {
      var a = self.answers.get(p.pid);
      return {
        pid: p.pid, nick: p.nick, avatar: p.avatar,
        choice: a ? a.choice : null,
        correct: a ? a.correct : false,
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
    var isLast = this.qIndex >= this.total() - 1;

    this.emit('reveal', {
      index: this.qIndex,
      total: this.total(),
      answer: q.answer,
      optionText: q.options[q.answer],
      explanation: q.explanation,
      results: results,
      ranking: ranking,
      autoNextMs: this.autoNextMs,
      isLast: isLast
    });

    if (this.autoNextMs > 0) {
      this.nextTimer = setTimeout(function () {
        self.nextTimer = null;
        if (self.phase === 'reveal') self.nextQuestion();
      }, this.autoNextMs);
    }
  };

  // "다음 문제" / "최종 결과 보기" 수동 클릭
  QuizEngine.prototype.goNext = function () {
    if (this.phase !== 'reveal') return;
    this.clearTimers();
    this.nextQuestion();
  };

  QuizEngine.prototype.finish = function () {
    this.clearTimers();
    this.phase = 'final';
    var ranking = QS.rankPlayers(this.playerList());
    this.emit('final', { ranking: ranking });
  };

  // 새 게임: 점수·아이템 초기화 후 대기실로
  QuizEngine.prototype.restart = function () {
    this.clearTimers();
    this.phase = 'lobby';
    this.qIndex = -1;
    this.answers = new Map();
    this.used.freeze.clear();
    this.used.fog.clear();
    var self = this;
    this.players.forEach(function (p) { p.score = 0; });
    this.emit('lobby', { players: this.playerList() });
  };

  QuizEngine.prototype.hasUsed = function (pid, kind) {
    return this.used[kind] ? this.used[kind].has(pid) : false;
  };

  // 방해 아이템 발사: 문제 풀이 중에만, 1인 1회씩
  QuizEngine.prototype.useItem = function (fromPid, kind, targetPid) {
    if (this.phase !== 'question') return { ok: false, reason: '문제 풀이 중에만 쓸 수 있어요.' };
    if (kind !== 'freeze' && kind !== 'fog') return { ok: false, reason: '알 수 없는 아이템이에요.' };
    var from = this.players.get(fromPid);
    var to = this.players.get(targetPid);
    if (!from || !from.connected) return { ok: false, reason: '플레이어를 찾을 수 없어요.' };
    if (!to || !to.connected) return { ok: false, reason: '대상을 찾을 수 없어요.' };
    if (fromPid === targetPid) return { ok: false, reason: '자기 자신에게는 쓸 수 없어요.' };
    if (this.used[kind].has(fromPid)) return { ok: false, reason: '이미 사용했어요.' };

    this.used[kind].add(fromPid);
    var durationMs = kind === 'freeze' ? QS.FREEZE_MS : QS.FOG_MS;
    this.emit('itemUsed', {
      fromPid: fromPid, fromNick: from.nick, fromAvatar: from.avatar,
      toPid: targetPid, toNick: to.nick, toAvatar: to.avatar,
      kind: kind, durationMs: durationMs
    });
    return { ok: true };
  };

  window.QuizEngine = QuizEngine;
})();
