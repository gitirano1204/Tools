/* 우리집 퀴즈쇼 v2 - TV 호스트 (WSS 중계 호스트 + 데모 모드 + 스테이지 보드 + Web Audio + 명예의 전당) */
(function () {
  'use strict';
  var QS = window.QS;
  var params = new URLSearchParams(location.search);
  var DEMO = params.has('demo');

  function $(sel) { return document.querySelector(sel); }

  var el = {
    bgmBtn: $('#bgmBtn'), sfxBtn: $('#sfxBtn'), ttsBtn: $('#ttsBtn'), rankBtn: $('#rankBtn'), exitBtn: $('#exitBtn'),
    scenes: {
      loading: $('#scene-loading'), error: $('#scene-error'), lobby: $('#scene-lobby'),
      board: $('#scene-board'), question: $('#scene-question'), reveal: $('#scene-reveal'), final: $('#scene-final')
    },
    errorTitle: $('#errorTitle'), errorText: $('#errorText'), errorRetry: $('#errorRetry'),
    roomCode: $('#roomCode'), roomCodeRow: $('#roomCodeRow'), joinUrl: $('#joinUrl'),
    lobbyStatus: $('#lobbyStatus'), retryConnBtn: $('#retryConnBtn'), lobbyNote: $('#lobbyNote'),
    qrBox: $('#qrBox'), qrWrap: $('.lobby-qr'),
    playerCount: $('#playerCount'), playerCards: $('#playerCards'),
    startBtn: $('#startBtn'), startHint: $('#startHint'), lobbyRankBtn: $('#lobbyRankBtn'),
    modeBoard: $('#modeBoard'), modeClassic: $('#modeClassic'), classicCountRow: $('#classicCountRow'), modeDesc: $('#modeDesc'),
    boardChip: $('#boardChip'), boardMsg: $('#boardMsg'), boardCount: $('#boardCount'),
    stageBoard: $('#stageBoard'), stageNodes: $('#stageNodes'), stagePins: $('#stagePins'), boardNextInfo: $('#boardNextInfo'),
    qProgress: $('#qProgress'), qRoundChip: $('#qRoundChip'), qCategory: $('#qCategory'), qItemBadge: $('#qItemBadge'),
    qText: $('#qText'), qFigure: $('#qFigure'), qOptions: $('#qOptions'),
    qTimerWrap: $('#qTimerWrap'), qTimerBar: $('#qTimerBar'), qSeconds: $('#qSeconds'),
    answeredDots: $('#answeredDots'), answeredCount: $('#answeredCount'),
    multFlash: $('#multFlash'), mfIcon: $('#mfIcon'), mfText: $('#mfText'), mfSub: $('#mfSub'),
    rProgress: $('#rProgress'), rRoundChip: $('#rRoundChip'), rCategory: $('#rCategory'), rMultBadge: $('#rMultBadge'),
    rText: $('#rText'), rOptions: $('#rOptions'),
    rExplain: $('#rExplain'), rAnswerers: $('#rAnswerers'), nextBtn: $('#nextBtn'),
    autoNextBar: $('#autoNextBar'), autoNextHint: $('#autoNextHint'), rRanking: $('#rRanking'),
    pod2: $('#pod2'), pod3: $('#pod3'), champion: $('#champion'), champAv: $('#champAv'), champNick: $('#champNick'),
    champScore: $('#champScore'), finalRanking: $('#finalRanking'), finalMode: $('#finalMode'),
    finalRankBtn: $('#finalRankBtn'), restartBtn: $('#restartBtn'),
    rankModal: $('#rankModal'), rankTabTop: $('#rankTabTop'), rankTabWins: $('#rankTabWins'), rankClose: $('#rankClose'),
    rankBody: $('#rankBody'), rankReset: $('#rankReset'),
    revealPop: $('#revealPop'), popImg: $('#popImg'), popCap: $('#popCap'),
    tvToast: $('#tvToast'), phoneDock: $('#phoneDock'), phoneSlot: $('#phoneSlot')
  };

  // ---------------- 상태 ----------------
  var deck = null;
  var engine = null;
  var code = '';
  var currentScene = 'loading';
  var currentQuestion = null; // question 이벤트 데이터
  var revealData = null;
  var lastPickData = null;    // 폰에 보낸 pick 메시지(재접속용)
  var lastBoardData = null;   // 폰에 보낸 board 메시지(재접속용)
  var boardMsgDeadline = 0;

  var modeState = { mode: 'board', count: 10 };

  var timerRaf = 0;
  var autoRaf = 0;
  var boardRaf = 0;
  var toastTimer = 0;
  var multFlashTimer = 0;
  var popTimer = 0;

  // ---------------- TTS 사회자 (기본 OFF: BGM·효과음과 충돌 방지) ----------------
  var TTS = {
    enabled: false,
    voice: null,
    supported: ('speechSynthesis' in window) && (typeof SpeechSynthesisUtterance !== 'undefined'),
    token: 0,
    init: function () {
      if (!this.supported) return;
      var self = this;
      var pick = function () {
        try {
          var vs = window.speechSynthesis.getVoices() || [];
          self.voice = vs.find(function (v) { return v.lang === 'ko-KR'; }) ||
            vs.find(function (v) { return String(v.lang || '').toLowerCase().indexOf('ko') === 0; }) || null;
        } catch (e) {}
      };
      pick();
      try { window.speechSynthesis.addEventListener('voiceschanged', pick); } catch (e) {}
    },
    speak: function (text) {
      if (!this.supported || !this.enabled || !text) return;
      var self = this;
      var myToken = ++this.token;
      try {
        window.speechSynthesis.cancel();
        setTimeout(function () {
          if (myToken !== self.token || !self.enabled) return;
          try {
            var u = new SpeechSynthesisUtterance(text);
            u.lang = 'ko-KR';
            if (self.voice) u.voice = self.voice;
            u.rate = 1.0; u.pitch = 1.05; u.volume = 1;
            window.speechSynthesis.speak(u);
          } catch (e) {}
        }, 60);
      } catch (e) {}
    },
    stop: function () {
      if (!this.supported) return;
      this.token++;
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  };

  function updateTtsBtn() {
    if (!TTS.supported) {
      el.ttsBtn.textContent = '🔇 음성 미지원';
      el.ttsBtn.classList.add('off');
      el.ttsBtn.disabled = true;
      return;
    }
    el.ttsBtn.textContent = TTS.enabled ? '🔊 음성 ON' : '🔇 음성 OFF';
    el.ttsBtn.classList.toggle('off', !TTS.enabled);
    el.ttsBtn.setAttribute('aria-pressed', TTS.enabled ? 'true' : 'false');
  }

  function updateAudioBtns() {
    var A = QS.Audio;
    if (!A) return;
    el.bgmBtn.textContent = A.bgmOn ? '🎵 BGM ON' : '🔇 BGM OFF';
    el.bgmBtn.classList.toggle('off', !A.bgmOn);
    el.bgmBtn.setAttribute('aria-pressed', A.bgmOn ? 'true' : 'false');
    el.sfxBtn.textContent = A.sfxOn ? '🔔 효과음 ON' : '🔇 효과음 OFF';
    el.sfxBtn.classList.toggle('off', !A.sfxOn);
    el.sfxBtn.setAttribute('aria-pressed', A.sfxOn ? 'true' : 'false');
    if (!A.supported) {
      el.bgmBtn.disabled = true; el.sfxBtn.disabled = true;
    }
  }

  function sfx(name, opt) { if (QS.Audio) QS.Audio.sfx(name, opt); }
  function bgm(name) { if (QS.Audio) QS.Audio.bgm(name); }
  function stopTension() { if (QS.Audio) QS.Audio.stopTension(); }

  // ---------------- 공용 UI ----------------
  function tvToast(text, ms) {
    el.tvToast.textContent = text;
    el.tvToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.tvToast.classList.remove('show'); }, ms || 2000);
  }

  function cancelTimers() {
    if (timerRaf) { cancelAnimationFrame(timerRaf); timerRaf = 0; }
    if (autoRaf) { cancelAnimationFrame(autoRaf); autoRaf = 0; }
    if (boardRaf) { cancelAnimationFrame(boardRaf); boardRaf = 0; }
    clearTimeout(multFlashTimer); multFlashTimer = 0;
    clearTimeout(popTimer); popTimer = 0;
  }

  function showScene(name) {
    if (name !== 'question') stopTension();
    cancelTimers();
    if (name !== 'question') el.multFlash.classList.add('hidden');
    if (name !== 'reveal') el.revealPop.classList.add('hidden');
    Object.keys(el.scenes).forEach(function (k) {
      el.scenes[k].classList.toggle('hidden', k !== name);
    });
    currentScene = name;
  }

  function showError(title, text) {
    el.errorTitle.textContent = title || '문제가 생겼어요';
    el.errorText.textContent = text || '';
    showScene('error');
  }

  // ---------------- QR ----------------
  function renderQR(box, text) {
    box.innerHTML = '';
    if (typeof window.qrcode !== 'function') { box.textContent = 'QR 라이브러리 없음'; return; }
    try {
      var qr = window.qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      var n = qr.getModuleCount();
      var d = '';
      for (var r = 0; r < n; r++) {
        for (var c = 0; c < n; c++) {
          if (qr.isDark(r, c)) d += 'M' + c + ',' + r + 'h1v1h-1z';
        }
      }
      var quiet = 2;
      var size = n + quiet * 2;
      box.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" shape-rendering="crispEdges" role="img" aria-label="접속 QR 코드">' +
        '<rect width="' + size + '" height="' + size + '" rx="1" fill="#ffffff"/>' +
        '<path transform="translate(' + quiet + ',' + quiet + ')" d="' + d + '" fill="#14213d"/></svg>';
    } catch (e) {
      box.textContent = 'QR 생성 실패';
    }
  }

  // ---------------- 문제 덱 ----------------
  function loadDeck() {
    return fetch('questions.json', { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('questions.json 응답 오류 (HTTP ' + res.status + ')');
      return res.json().catch(function () { throw new Error('questions.json 형식이 올바른 JSON이 아니에요.'); });
    }, function () {
      throw new Error('네트워크 오류로 questions.json을 읽지 못했어요.');
    }).then(function (data) {
      var qs = data && data.questions;
      if (!Array.isArray(qs) || qs.length === 0) throw new Error('questions.json에 "questions" 배열이 비어 있어요.');
      qs.forEach(function (q, i) {
        var n = i + 1;
        if (!q || typeof q.question !== 'string' || !q.question.trim()) throw new Error(n + '번 문제에 question(문제)이 없어요.');
        if (!Array.isArray(q.options) || q.options.length !== 4 || q.options.some(function (o) { return typeof o !== 'string' || !o.trim(); })) {
          throw new Error(n + '번 문제의 options는 4개의 보기여야 해요.');
        }
        if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) throw new Error(n + '번 문제의 answer는 0~3 사이 숫자여야 해요.');
        if (typeof q.explanation !== 'string') q.explanation = '';
        if (typeof q.category !== 'string' || !q.category) q.category = '퀴즈';
        if (typeof q.svg !== 'string' || q.svg.indexOf('<svg') !== 0 || q.svg.indexOf('</svg>') < 0) delete q.svg;
        if (typeof q.image !== 'string' || !q.image.trim()) delete q.image;
        else q.silhouette = !!q.silhouette;
      });
      var sec = Number(data.timeLimitSec);
      if (!(sec > 2)) sec = 20;
      sec = Math.min(120, sec);
      return { title: data.title || '우리집 퀴즈쇼', questions: qs, timeLimitMs: Math.round(sec * 1000) };
    });
  }

  // ================= 네트워크 (WSS 중계 · MQTT over WebSocket) =================
  //  TV(호스트)는 공개 MQTT 브로커(wss://)에 붙어 pickle-qs-v1/{방코드}/to-host 를 구독하고
  //  폰들에는 to-players(전체 브로드캐스트) · to-player/{pid}(특정 폰) 토픽으로 보낸다.
  var conns = new Map();       // pid -> 가상 연결 객체 { pid, open, send }
  var seen = {};               // pid -> 마지막 수신 시각 (하트비트 감지)
  var hostNet = {
    client: null, gen: 0, ready: false, brokerIdx: 0, tries: 0,
    timer: 0, hbTimer: 0, watchTimer: 0, seq: 0
  };
  var topics = null;

  function setLobbyStatus(text, kind) {
    var box = el.lobbyStatus;
    box.className = 'lobby-status' + (kind ? ' ' + kind : '');
    box.textContent = '';
    if (kind === 'busy') {
      var sp = document.createElement('span');
      sp.className = 'spinner small';
      box.appendChild(sp);
    }
    box.appendChild(document.createTextNode(text));
  }

  function showRetry() { el.retryConnBtn.classList.remove('hidden'); }
  function hideRetry() { el.retryConnBtn.classList.add('hidden'); }

  function updateJoinInfo() {
    el.roomCode.textContent = code;
    var base = location.origin + location.pathname.replace(/[^/]*$/, '');
    var url = base + '?room=' + code;
    el.joinUrl.textContent = url;
    renderQR(el.qrBox, url);
  }

  // 메시지 순서 보호용 일련번호: 폰은 상태 메시지(lobby/question/reveal/final/pick/board)의 _s가 더 오래되면 무시한다.
  function stamp(msg) {
    hostNet.seq++;
    msg._s = hostNet.seq;
    return msg;
  }

  function publishTopic(topic, msg) {
    if (!hostNet.client || !hostNet.ready) return false;
    var text = QS.pack(stamp(msg));
    if (!text) return false;
    return hostNet.client.publish(topic, text);
  }

  function handleHostFail(msg) {
    hostNet.ready = false;
    if (hostNet.client) { try { hostNet.client.end(); } catch (e) {} hostNet.client = null; }
    stopHostHeartbeat();
    if (currentScene === 'lobby') setLobbyStatus(msg, 'err');
    showRetry();
  }

  // ---- 중계 브로커 연결 (실패하면 다음 브로커로 폴백, 3개 모두 실패하면 재시도 버튼) ----
  function connectHostNet() {
    if (DEMO) return;
    hostNet.gen++;
    var g = hostNet.gen;
    clearTimeout(hostNet.timer); hostNet.timer = 0;
    if (hostNet.client) { try { hostNet.client.end(); } catch (e) {} hostNet.client = null; }
    hostNet.ready = false;
    stopHostHeartbeat();
    hideRetry();

    var b = QS.BROKERS[hostNet.brokerIdx % QS.BROKERS.length];
    setLobbyStatus('중계 서버에 연결하는 중… (' + b.label + ')', 'busy');

    var gotOpen = false;
    var client = new QS.Mqtt({
      url: b.url, user: b.user, pass: b.pass,
      clientId: 'qs-host-' + code + '-' + QS.randId(4),
      keepalive: 30, connectTimeout: 6000,
      onConnect: function () {
        if (g !== hostNet.gen) return;
        gotOpen = true;
        hostNet.ready = true;
        hostNet.tries = 0;
        client.subscribe(topics.toHost);
        startHostHeartbeat();
        setLobbyStatus('✅ 중계 서버 연결됨 · 폰으로 접속해 주세요.', 'ok');
        hideRetry();
        if (engine) renderLobby(engine.playerList());
      },
      onMessage: function (topic, text) {
        if (g !== hostNet.gen) return;
        onHostRelayMessage(topic, text);
      },
      onClose: function () {
        if (g !== hostNet.gen) return;
        hostNet.ready = false;
        stopHostHeartbeat();
        hostNet.tries++;
        if (hostNet.tries >= QS.BROKERS.length) {
          hostNet.tries = 0;
          handleHostFail(gotOpen
            ? '중계 서버와의 연결이 끊어졌어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.'
            : '중계 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.');
          return;
        }
        hostNet.brokerIdx = (hostNet.brokerIdx + 1) % QS.BROKERS.length;
        if (gotOpen) setLobbyStatus('⚠ 중계 서버 연결이 끊겨 다시 연결하는 중… (' + QS.BROKERS[hostNet.brokerIdx].label + ')', 'warn');
        hostNet.timer = setTimeout(function () { if (g === hostNet.gen) connectHostNet(); }, gotOpen ? 300 : 80);
      }
    });
    hostNet.client = client;
    client.connect();
  }

  // TV가 살아 있음을 알리는 하트비트(2초 간격). 폰은 이 신호가 끊기면 연결 끊김 배너를 띄운다.
  function startHostHeartbeat() {
    stopHostHeartbeat();
    var beat = function () {
      if (!hostNet.client || !hostNet.ready) return;
      publishTopic(topics.toPlayers, { t: 'hb', ts: Date.now() });
    };
    beat();
    hostNet.hbTimer = setInterval(beat, 2000);
  }
  function stopHostHeartbeat() {
    if (hostNet.hbTimer) { clearInterval(hostNet.hbTimer); hostNet.hbTimer = 0; }
  }

  // 폰이 9초 넘게 아무 신호(ping·hello·answer·item)도 없으면 오프라인으로 정리
  function startPresenceWatch() {
    if (hostNet.watchTimer) return;
    hostNet.watchTimer = setInterval(function () {
      if (DEMO || !engine || engine.phase === 'final') return;
      var now = Date.now();
      var changed = false;
      conns.forEach(function (c, pid) {
        if (now - (seen[pid] || 0) > 9000) {
          conns.delete(pid);
          delete seen[pid];
          engine.setConnected(pid, false);
          changed = true;
        }
      });
      if (changed && engine.phase === 'question') refreshAnswered();
      else if (changed && engine.phase === 'lobby') renderLobby(engine.playerList());
    }, 1500);
  }

  function onHostRelayMessage(topic, text) {
    var msg = QS.unpack(text);
    if (!msg || !msg.t) return;
    var pid = String(msg.pid == null ? '' : msg.pid).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    if (!pid) return;
    if (msg.t === 'hello') { onHello(pid, msg); return; }
    if (msg.t === 'ping') { onPing(pid, msg); return; }
    if (!conns.has(pid)) return; // 모르는 피어의 답안·아이템은 무시
    seen[pid] = Date.now();
    handleGuestMessage(pid, msg);
  }

  // hello / 재접속: 닉네임·아바타로 입장(또는 복구) 후 현재 상태를 바로 회신
  function onHello(pid, msg) {
    if (!pid) return;
    var nick = QS.cleanNick(msg.nick);
    var avatar = QS.cleanAvatar(msg.avatar);

    if (!DEMO) {
      if (!conns.has(pid) && conns.size >= QS.MAX_PLAYERS) {
        sendTo(pid, { t: 'full', reason: '방이 가득 찼어요 (최대 ' + QS.MAX_PLAYERS + '명).' });
        return;
      }
    }

    var prev = engine.getPlayer(pid);
    var wasHere = conns.has(pid) && prev && prev.connected;
    conns.set(pid, { pid: pid, open: true, send: makeConnSend(pid) });
    seen[pid] = Date.now();

    engine.addOrRestore(pid, nick, avatar);
    if (!wasHere) { tvToast('🟢 ' + nick + ' 입장!', 1600); sfx('join'); }

    sendState(pid);

    if (engine.phase === 'question' && currentQuestion) {
      refreshAnswered();
      sendTo(pid, { t: 'answered', count: countAnswered(), total: engine.activePlayers().length });
    } else if (engine.phase === 'lobby') renderLobby(engine.playerList());
  }

  function makeConnSend(pid) {
    return function (m) { sendTo(pid, m); };
  }

  // 폰 하트비트(2.5초 간격). 호스트가 오프라인으로 정리한 폰이 돌아오면 다시 입장 처리한다.
  function onPing(pid, msg) {
    var p = engine.getPlayer(pid);
    if (p && conns.has(pid)) {
      seen[pid] = Date.now();
      if (p.connected === false) {
        engine.setConnected(pid, true);
        if (engine.phase === 'lobby') renderLobby(engine.playerList());
        else { sendState(pid); if (engine.phase === 'question') refreshAnswered(); }
      }
      return;
    }
    if (p && !conns.has(pid)) {
      conns.set(pid, { pid: pid, open: true, send: makeConnSend(pid) });
      seen[pid] = Date.now();
      engine.setConnected(pid, true);
      if (engine.phase === 'lobby') renderLobby(engine.playerList());
      else { sendState(pid); if (engine.phase === 'question') refreshAnswered(); }
      return;
    }
    if (msg.nick != null) onHello(pid, msg);
  }

  function countAnswered() {
    var active = engine.activePlayers();
    var done = 0;
    active.forEach(function (p) { if (engine.answers.has(p.pid)) done++; });
    return done;
  }

  function refreshAnswered() {
    if (engine.phase !== 'question' || !currentQuestion) return;
    updateAnswered(countAnswered(), engine.activePlayers().length);
  }

  var itemAckMemo = {}; // pid|kind -> { reqId, ack } : 같은 요청이 재전송되면 같은 성공 응답을 다시 보낸다

  function handleGuestMessage(pid, msg) {
    switch (msg.t) {
      case 'answer': {
        var r = engine.submitAnswer(pid, msg.qIndex, msg.choice);
        if (r.ok || r.reason === 'dup') {
          sendTo(pid, { t: 'answerAck', qIndex: msg.qIndex, choice: msg.choice, dup: r.reason === 'dup' });
        } else {
          sendTo(pid, { t: 'answerResult', ok: false, qIndex: msg.qIndex, reason: r.reason || 'fail' });
        }
        break;
      }
      case 'item': {
        var reqId = String(msg.reqId == null ? '' : msg.reqId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
        var memoKey = pid + '|' + String(msg.kind);
        if (reqId && itemAckMemo[memoKey] && itemAckMemo[memoKey].reqId === reqId) {
          sendTo(pid, itemAckMemo[memoKey].ack);
          break;
        }
        var res = engine.useItem(pid, msg.kind, msg.targetPid);
        if (res.ok && res.data) {
          var d = res.data;
          var ack = { t: 'itemUsedAck', kind: d.kind, toPid: d.toPid, toNick: d.toNick, durationMs: d.durationMs };
          if (d.kind === 'fifty') ack.remove = d.remove;
          if (d.kind === 'double') ack.mult = d.mult;
          if (reqId) itemAckMemo[memoKey] = { reqId: reqId, ack: ack };
        } else {
          sendTo(pid, { t: 'itemReject', kind: msg.kind, targetPid: msg.targetPid, reqId: reqId, reason: res.reason || '사용할 수 없어요.' });
        }
        break;
      }
      case 'pick': {
        var pr = engine.pickCategory(pid, String(msg.cat == null ? '' : msg.cat));
        if (!pr.ok) sendTo(pid, { t: 'pickReject', reason: pr.reason || '지금은 선택할 수 없어요.' });
        break;
      }
      case 'bye': {
        if (conns.has(pid)) {
          conns.delete(pid);
          delete seen[pid];
          engine.setConnected(pid, false);
          if (engine.phase === 'lobby') renderLobby(engine.playerList());
          else if (engine.phase === 'question') refreshAnswered();
        }
        break;
      }
      default: break;
    }
  }

  function sendTo(pid, msg) {
    if (!pid) return;
    if (DEMO) {
      if (demoConn && pid === demoConn.__pid) postToPhone(msg);
      return;
    }
    publishTopic(topics.toPlayer(pid), msg);
  }

  function broadcast(msg) {
    if (DEMO) { postToPhone(msg); return; }
    publishTopic(topics.toPlayers, msg);
  }

  function sendState(pid) {
    var p = engine.getPlayer(pid);
    if (!p) return;
    var used = engine.usedOf(pid);
    var players = engine.playerList();

    if (engine.phase === 'lobby') {
      sendTo(pid, { t: 'lobby', players: players });
      return;
    }
    if (engine.phase === 'pick' && engine.pick) {
      sendTo(pid, engine.pickPayload(engine.pick));
      return;
    }
    if (engine.phase === 'board' && lastBoardData) {
      var bd = {};
      for (var bk in lastBoardData) if (Object.prototype.hasOwnProperty.call(lastBoardData, bk)) bd[bk] = lastBoardData[bk];
      bd.ms = Math.max(0, (lastBoardData._at ? (lastBoardData._at + lastBoardData.ms) : Date.now()) - Date.now());
      delete bd._at;
      sendTo(pid, bd);
      return;
    }
    if (engine.phase === 'question' && currentQuestion) {
      var a = engine.answers.get(pid);
      sendTo(pid, {
        t: 'question', index: currentQuestion.index, total: currentQuestion.total,
        category: currentQuestion.category, question: currentQuestion.question,
        options: currentQuestion.options, limitMs: currentQuestion.limitMs,
        remainingMs: Math.max(0, currentQuestion.deadline - Date.now()),
        mode: currentQuestion.mode, round: currentQuestion.round, roundMult: currentQuestion.roundMult,
        mult: currentQuestion.mult, roundName: currentQuestion.roundName, roundIcon: currentQuestion.roundIcon,
        itemRound: currentQuestion.itemRound, inRoundNo: currentQuestion.inRoundNo, inRoundOf: currentQuestion.inRoundOf,
        hasFigure: !!currentQuestion.hasFigure, image: currentQuestion.image || '', silhouette: !!currentQuestion.silhouette,
        players: players,
        you: {
          used: used, answered: !!a, choice: a ? a.choice : null,
          doubleActive: !!engine.doubleActive[pid],
          fiftyRemoved: engine.fiftyRemoved[pid] || null
        }
      });
      return;
    }
    if (engine.phase === 'reveal' && revealData) {
      sendTo(pid, {
        t: 'reveal', index: revealData.index, total: revealData.total, answer: revealData.answer,
        optionText: revealData.optionText, explanation: revealData.explanation,
        category: revealData.category || (currentQuestion ? currentQuestion.category : ''),
        results: revealData.results, ranking: QS.rankPlayers(players), isLast: revealData.isLast,
        roundEnd: revealData.roundEnd, mode: revealData.mode, round: revealData.round,
        roundMult: revealData.roundMult, roundName: revealData.roundName, roundIcon: revealData.roundIcon,
        itemRound: revealData.itemRound, inRoundNo: revealData.inRoundNo, inRoundOf: revealData.inRoundOf,
        autoNextMs: Math.max(0, engine.autoNextMs - (Date.now() - engine.revealAt)),
        players: players, you: { used: used }
      });
      return;
    }
    if (engine.phase === 'final') {
      sendTo(pid, { t: 'final', ranking: QS.rankPlayers(players), mode: engine.mode,
        modeLabel: engine.mode === 'board' ? '5라운드 보드' : ('클래식 ' + engine.seq.length + '문제') });
    }
  }

  // ================= 데모 모드 (폰 iframe + 봇 3명) =================
  var demoConn = null;
  var demoFrame = null;
  var demoBots = [];
  var botTimers = [];
  var botEffects = new Map();
  var demoPickTimer = 0;

  function postToPhone(msg) {
    if (!demoFrame || !demoFrame.contentWindow) return;
    try { demoFrame.contentWindow.postMessage({ source: 'qs-host', msg: msg }, '*'); } catch (e) {}
  }

  function isBotPid(pid) {
    for (var i = 0; i < demoBots.length; i++) if (demoBots[i].pid === pid) return true;
    return false;
  }

  function clearBotTimers() {
    botTimers.forEach(function (t) { clearTimeout(t); });
    botTimers = [];
    if (demoPickTimer) { clearTimeout(demoPickTimer); demoPickTimer = 0; }
  }

  function setupDemo() {
    document.body.classList.add('demo');
    el.phoneDock.classList.remove('hidden');
    demoFrame = document.createElement('iframe');
    demoFrame.className = 'phone-frame';
    demoFrame.src = 'play.html?demo=1';
    demoFrame.title = '내 폰 미리보기';
    el.phoneSlot.appendChild(demoFrame);

    window.addEventListener('message', function (e) {
      var d = e.data;
      if (!d || d.source !== 'qs-guest') return;
      if (d.hello) {
        if (!demoConn) demoConn = { pid: null, open: true, send: function (m) { postToPhone(m); }, close: function () {} };
        demoConn.__pid = String(d.hello.pid == null ? '' : d.hello.pid).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || QS.uid('p');
        onHello(demoConn.__pid, d.hello);
      } else {
        if (!demoConn) return;
        if (d.msg) {
          seen[demoConn.__pid] = Date.now();
          handleGuestMessage(demoConn.__pid, d.msg);
        }
      }
    });

    el.qrWrap.classList.add('hidden');
    el.roomCodeRow.classList.add('hidden');
    el.joinUrl.classList.add('hidden');
    var kicker = document.querySelector('.kicker');
    if (kicker) kicker.textContent = '🎮 데모 연습 모드 — TV 화면과 폰 화면을 한 화면에서 같이 체험해요';
    el.lobbyNote.textContent = '데모 모드예요. 오른쪽 폰 화면에서 닉네임을 정해 입장하면 봇 3명과 함께 연습 게임을 할 수 있어요.';
    setLobbyStatus('✅ 데모 모드 · 봇 3명 대기 중', 'ok');
    hideRetry();

    demoBots = [
      { pid: 'bot_minsu', nick: '봇 민수', avatar: 'pikachu', acc: 0.6 },
      { pid: 'bot_jisu', nick: '봇 지수', avatar: 'eevee', acc: 0.7 },
      { pid: 'bot_hyunwoo', nick: '봇 현우', avatar: 'charizard', acc: 0.45 }
    ];
    demoBots.forEach(function (b) {
      var p = engine.addOrRestore(b.pid, b.nick, b.avatar);
      p.isBot = true;
    });
    renderLobby(engine.playerList());
  }

  function scheduleBots(qd) {
    clearBotTimers();
    var q = engine.curQ;
    if (!q) return;
    demoBots.forEach(function (b) {
      if (!engine.getPlayer(b.pid) || !engine.getPlayer(b.pid).connected) return;
      var maxDelay = Math.max(3000, engine.limitMs - 2500);
      var delay = 2200 + Math.random() * (maxDelay - 2200);
      var wantCorrect = Math.random() < b.acc;
      var choice;
      if (wantCorrect) choice = q.answer;
      else { do { choice = Math.floor(Math.random() * 4); } while (choice === q.answer); }

      var t = setTimeout(function () {
        if (engine.phase !== 'question' || engine.qIndex !== qd.index) return;
        var eff = botEffects.get(b.pid);
        if (eff && eff.until > Date.now() && eff.kind === 'freeze') {
          var retry = setTimeout(function () {
            if (engine.phase !== 'question' || engine.qIndex !== qd.index) return;
            submitBot(b, qd.index, choice, false);
          }, Math.max(200, eff.until - Date.now() + 200));
          botTimers.push(retry);
          return;
        }
        var fogged = !!(eff && eff.until > Date.now() && eff.kind === 'fog');
        submitBot(b, qd.index, choice, fogged);
      }, delay);
      botTimers.push(t);
    });

    // 봇 아이템 사용 (아이템전 라운드에서만, 각 1회)
    if (!engine.isItemRoundNow()) return;
    demoBots.forEach(function (b) {
      ['freeze', 'fog'].forEach(function (kind) {
        if (engine.hasUsed(b.pid, kind)) return;
        if (Math.random() > 0.45) return;
        var delay = 3500 + Math.random() * Math.max(1000, engine.limitMs - 9000);
        var t = setTimeout(function () {
          if (engine.phase !== 'question' || engine.qIndex !== qd.index) return;
          if (engine.hasUsed(b.pid, kind)) return;
          if (!engine.isItemRoundNow()) return;
          var targets = engine.activePlayers().filter(function (p) { return p.pid !== b.pid; });
          if (!targets.length) return;
          var target = targets[Math.floor(Math.random() * targets.length)];
          engine.useItem(b.pid, kind, target.pid);
        }, delay);
        botTimers.push(t);
      });
    });
  }

  function submitBot(b, qIndex, choice, fogged) {
    if (engine.phase !== 'question' || engine.qIndex !== qIndex) return;
    var c = choice;
    if (fogged && Math.random() < 0.7) {
      var q = engine.curQ;
      c = Math.floor(Math.random() * 4);
      if (c === q.answer && Math.random() < 0.85) c = (c + 1 + Math.floor(Math.random() * 3)) % 4;
    }
    engine.submitAnswer(b.pid, qIndex, c);
  }

  // ================= 엔진 이벤트 =================
  function handleEngineEvent(type, data) {
    switch (type) {
      case 'lobby':
        TTS.stop();
        clearBotTimers();
        botEffects.clear();
        itemAckMemo = {};
        showScene('lobby');
        renderLobby(data.players || engine.playerList());
        broadcast({ t: 'lobby', players: data.players || engine.playerList() });
        bgm('lobby');
        break;

      case 'pick':
        handlePickEvent(data);
        break;

      case 'board':
        handleBoardEvent(data);
        break;

      case 'question': {
        currentQuestion = data;
        if (DEMO) botEffects.clear();
        showScene('question');
        renderQuestion(data);
        broadcast({
          t: 'question', index: data.index, total: data.total, category: data.category,
          question: data.question, options: data.options, limitMs: data.limitMs,
          mode: data.mode, round: data.round, roundMult: data.roundMult, mult: data.mult,
          roundName: data.roundName, roundIcon: data.roundIcon, itemRound: data.itemRound,
          inRoundNo: data.inRoundNo, inRoundOf: data.inRoundOf,
          hasFigure: !!data.hasFigure, image: data.image || '', silhouette: !!data.silhouette,
          players: engine.playerList()
        });
        bgm('question');
        if (data.roundMult > 1) sfx('gold');
        if (DEMO) scheduleBots(data);
        if (TTS.enabled) TTS.speak('문제 ' + (data.index + 1) + '번. ' + data.question);
        break;
      }

      case 'answered':
        updateAnswered(data.count, data.total);
        broadcast({ t: 'answered', count: data.count, total: data.total });
        break;

      case 'reveal': {
        revealData = data;
        stopTension();
        if (DEMO) { clearBotTimers(); botEffects.clear(); }
        showScene('reveal');
        renderReveal(data);
        broadcast({
          t: 'reveal', index: data.index, total: data.total, answer: data.answer,
          optionText: data.optionText, explanation: data.explanation,
          category: data.category || (currentQuestion ? currentQuestion.category : ''),
          results: data.results, ranking: data.ranking, isLast: data.isLast,
          roundEnd: data.roundEnd, mode: data.mode, round: data.round, roundMult: data.roundMult,
          roundName: data.roundName, roundIcon: data.roundIcon, itemRound: data.itemRound,
          inRoundNo: data.inRoundNo, inRoundOf: data.inRoundOf,
          autoNextMs: data.autoNextMs, players: engine.playerList()
        });
        (function () {
          var anyCorrect = false;
          (data.results || []).forEach(function (r) { if (r.correct) anyCorrect = true; });
          sfx(anyCorrect ? 'correct' : 'wrong');
        })();
        bgm(null);
        if (TTS.enabled) TTS.speak('정답은 ' + QS.LETTERS[data.answer] + ', ' + data.optionText + '! ' + data.explanation);
        break;
      }

      case 'final':
        if (DEMO) { clearBotTimers(); botEffects.clear(); }
        showScene('final');
        renderFinal(data);
        broadcast({
          t: 'final', ranking: data.ranking, mode: data.mode, modeLabel: data.modeLabel
        });
        sfx('win');
        bgm('result');
        if (TTS.enabled) TTS.speak('게임 종료! 우승자는 ' + (data.ranking[0] ? data.ranking[0].nick : '없음') + '입니다. 축하합니다!');
        break;

      case 'itemUsed':
        handleItemUsed(data);
        break;

      default: break;
    }
  }

  function handlePickEvent(p) {
    if (DEMO) clearBotTimers();
    showScene('board');
    lastPickData = {
      t: 'pick', round: p.round, picker: p.picker, candidates: p.candidates,
      ms: p.ms, deadline: p.deadline, roundInfo: p.roundInfo
    };
    var pickerPid = p.picker ? p.picker.pid : null;
    renderBoard(p.board, { nextRound: p.round, animate: true, pickerPid: pickerPid });
    el.boardChip.textContent = p.roundInfo ? ('R' + p.round + ' 입장 준비 · ' + p.roundInfo.tag.replace(/^R\d+\s*/, '')) : ('R' + p.round + ' 입장 준비');
    el.boardNextInfo.textContent = boardRoundFootText(p.round);
    bgm('board');
    sfx('round');
    broadcast(lastPickData);

    // 꼴찌 선택 카운트다운 (TV에도 "OO님이 다음 분야를 고르는 중… (5초)")
    var nick = p.picker ? p.picker.nick : '';
    startBoardCountdown(p.deadline, function (sec) {
      el.boardMsg.textContent = nick + '님이 다음 분야를 고르는 중… (' + sec + '초)';
      el.boardCount.textContent = sec > 0 ? '⏱ ' + sec : '⏱ 0';
    });

    if (DEMO && p.picker && isBotPid(p.picker.pid)) {
      // 데모: 봇이 꼴찌면 2초쯤 뒤 스스로 고른다
      demoPickTimer = setTimeout(function () {
        demoPickTimer = 0;
        if (engine.phase !== 'pick' || !engine.pick) return;
        var cands = engine.pick.candidates || [];
        if (!cands.length) return;
        engine.pickCategory(engine.pick.pickerPid, cands[Math.floor(Math.random() * cands.length)]);
      }, 2000);
    }
  }

  function handleBoardEvent(d) {
    if (boardRaf) { cancelAnimationFrame(boardRaf); boardRaf = 0; } // 꼴찌 카운트다운 문구 덮어쓰기 중지
    lastBoardData = {
      t: 'board', round: d.round, category: d.category, auto: d.auto, picker: d.picker,
      roundInfo: d.roundInfo, ms: d.ms, _at: Date.now()
    };
    if (currentScene !== 'board') showScene('board');
    renderBoard(d.board, { nextRound: d.round, animate: false, pickerPid: null });
    el.boardChip.textContent = 'R' + d.round + ' 시작 준비 완료!';
    el.boardMsg.textContent = '분야: ' + d.category + (d.auto ? ' (자동 선택)' : '') + ' — 곧 시작합니다!';
    el.boardCount.textContent = '';
    el.boardNextInfo.textContent = boardRoundFootText(d.round);
    sfx('pick');
    broadcast(lastBoardData);
  }

  function startBoardCountdown(deadline, onTick) {
    boardMsgDeadline = deadline;
    if (boardRaf) { cancelAnimationFrame(boardRaf); boardRaf = 0; }
    var tick = function () {
      if (!engine || engine.phase !== 'pick') { boardRaf = 0; return; }
      var rem = Math.max(0, boardMsgDeadline - Date.now());
      var sec = Math.ceil(rem / 1000);
      onTick(sec);
      if (rem > 30) boardRaf = requestAnimationFrame(tick);
      else boardRaf = 0;
    };
    tick();
  }

  function handleItemUsed(d) {
    var label = d.kind === 'freeze' ? '❄️ 얼리기' : d.kind === 'fog' ? '🌫️ 안개' : d.kind === 'double' ? '✖️2 점수권' : '➗ 50:50 반반';
    if (d.kind === 'freeze' || d.kind === 'fog') tvToast(label + '  ' + d.fromNick + ' → ' + d.toNick, 2200);
    else tvToast(label + '  ' + d.fromNick + ' 사용!', 2200);
    sfx('item' + d.kind.charAt(0).toUpperCase() + d.kind.slice(1)); // itemFreeze / itemFog / itemDouble / itemFifty

    broadcast({ t: 'item', kind: d.kind, fromPid: d.fromPid, fromNick: d.fromNick, toPid: d.toPid, toNick: d.toNick });

    var ack = { t: 'itemUsedAck', kind: d.kind, toPid: d.toPid, toNick: d.toNick, durationMs: d.durationMs };
    if (d.kind === 'fifty') ack.remove = d.remove;
    if (d.kind === 'double') ack.mult = d.mult;
    sendTo(d.fromPid, ack);

    if (d.kind !== 'freeze' && d.kind !== 'fog') return;
    if (DEMO && isBotPid(d.toPid)) {
      botEffects.set(d.toPid, { kind: d.kind, until: Date.now() + d.durationMs });
    } else {
      sendTo(d.toPid, { t: 'effect', kind: d.kind, fromNick: d.fromNick, fromAvatar: d.fromAvatar, durationMs: d.durationMs });
    }
  }

  // ================= TV 렌더링: 대기실 =================
  function renderLobby(players) {
    var active = players.filter(function (p) { return p.connected; });
    el.playerCount.textContent = active.length + '명';

    if (players.length === 0) {
      el.playerCards.innerHTML = '<div class="empty-players">' +
        (DEMO ? '오른쪽 폰 화면에서 입장해 보세요!' : '아직 참가자가 없어요. 폰으로 QR을 찍어 입장해 주세요!') + '</div>';
    } else {
      el.playerCards.innerHTML = players.map(function (p) {
        return '<div class="player-card' + (p.connected ? '' : ' off') + '">' +
          '<div class="pc-av">' + QS.avatarHtml(p.avatar) + '</div>' +
          '<div class="pc-nick">' + QS.esc(p.nick) + '</div>' +
          (p.isBot ? '<span class="pc-bot">봇</span>' : '') +
          '</div>';
      }).join('');
    }

    var canStart = DEMO ? !!demoConn : (active.length >= 1 && hostNet.ready);
    el.startBtn.disabled = !canStart;

    if (DEMO) {
      el.startHint.textContent = demoConn ? active.length + '명 참가 중! 준비됐으면 게임을 시작하세요.' : '오른쪽 폰 화면에서 입장하면 게임을 시작할 수 있어요.';
    } else if (!hostNet.ready) {
      el.startHint.textContent = '중계 서버에 연결되면 게임을 시작할 수 있어요.';
    } else if (active.length >= 1) {
      el.startHint.textContent = active.length + '명 참가 중! 준비됐으면 게임을 시작하세요.';
    } else {
      el.startHint.textContent = '최소 1명이 접속하면 시작할 수 있어요.';
    }
  }

  function updateModeUi() {
    var isBoard = modeState.mode === 'board';
    el.modeBoard.classList.toggle('sel', isBoard);
    el.modeClassic.classList.toggle('sel', !isBoard);
    el.modeBoard.setAttribute('aria-checked', isBoard ? 'true' : 'false');
    el.modeClassic.setAttribute('aria-checked', isBoard ? 'false' : 'true');
    el.classicCountRow.classList.toggle('hidden', isBoard);
    Array.prototype.forEach.call(el.classicCountRow.children, function (b) {
      b.classList.toggle('sel', Number(b.getAttribute('data-count')) === modeState.count);
    });
    el.modeDesc.textContent = isBoard
      ? 'R1 기본 → R2 ⚡아이템전 → R3 💰찬스 ×2 → R4 ⚡아이템전 → R5 🔥파이널 ×3 · 라운드마다 꼴찌가 다음 분야 선택'
      : '클래식 ' + modeState.count + '문제 · 중간 1문제 ×2배, 마지막 1문제 ×3배 · 전 문제 아이템 4종 사용 가능';
  }

  function updateAnswered(count, total) {
    el.answeredCount.textContent = '응답 ' + count + ' / ' + total;
    var html = '';
    for (var i = 0; i < total; i++) html += '<i class="' + (i < count ? 'on' : '') + '"></i>';
    el.answeredDots.innerHTML = html;
  }

  function optHtml(opt, i, state) {
    var cls = 'opt c' + i;
    if (state === 'correct') cls += ' correct';
    else if (state === 'wrong') cls += ' wrong';
    return '<div class="' + cls + '"><span class="opt-letter">' + QS.LETTERS[i] + '</span>' +
      '<span class="opt-text">' + QS.esc(opt) + '</span></div>';
  }

  // ================= TV 렌더링: 스테이지 보드 =================
  function boardRoundFootText(r) {
    var d = QS.roundDef(r);
    if (!d) return '';
    if (d.item && d.mult > 1) return d.icon + ' ' + d.name + ' 라운드 ×' + d.mult + '배 · ⚡ 아이템전';
    if (d.mult > 1) return d.icon + ' ' + d.name + ' 라운드! 정답 점수 ×' + d.mult + '배 (최대 ' + QS.fmt(1000 * d.mult) + '점)';
    if (d.item) return '⚡ 아이템전 라운드! 아이템 4종(얼리기·안개·×2 점수권·50:50) 사용 가능';
    return '🎲 기본 라운드 (×1배) · 아이템 잠금';
  }

  function nodeBodyHtml(rd, isNext) {
    if (rd.done) {
      var w = rd.winner;
      return '<div class="node-stamp">' +
        '<div class="stamp-cat">' + QS.esc(rd.category) + '</div>' +
        (w
          ? '<div class="stamp-winner">' + QS.avatarHtml(w.avatar, 'stamp-av') + '<b>' + QS.esc(w.nick) + '</b></div>' +
            '<div class="stamp-score">+' + QS.fmt(w.gained) + '점</div>'
          : '<div class="stamp-none">정답자 없음</div>') +
        '</div>';
    }
    if (isNext) {
      return rd.category
        ? '<div class="node-next-cat">분야: ' + QS.esc(rd.category) + '</div>'
        : '<div class="node-next">다음 분야 선택 중…</div>';
    }
    return '<div class="node-locked">🔒</div>';
  }

  function renderBoard(board, opts) {
    opts = opts || {};
    var nextRound = opts.nextRound || board.nextRound || 0;
    var html = '';
    board.rounds.forEach(function (rd) {
      var isNext = rd.r === nextRound;
      var cls = 'stage-node r' + rd.r + (rd.done ? ' done' : '') + (isNext ? ' next' : '') + (!rd.done && !isNext ? ' locked' : '');
      var tag = rd.icon + ' ' + rd.name + (rd.mult > 1 ? ' ×' + rd.mult : '') + (rd.item && rd.icon !== '⚡' ? ' ⚡' : '');
      html += '<div class="' + cls + '" data-r="' + rd.r + '">' +
        '<div class="node-top"><span class="node-r">R' + rd.r + '</span><span class="node-tag">' + QS.esc(tag) + '</span></div>' +
        '<div class="node-body">' + nodeBodyHtml(rd, isNext) + '</div>' +
        '</div>';
    });
    el.stageNodes.innerHTML = html;

    // 보드에 핀(캐릭터) 배치: 방금 끝난 라운드 → 다음 라운드로 부드럽게 이동
    var players = (board.players || []).filter(function (p) { return p.connected; });
    el.stagePins.innerHTML = '';
    if (!players.length) return;
    var sRect = el.stageBoard.getBoundingClientRect();
    function centerOf(r) {
      var n = el.stageNodes.querySelector('.stage-node.r' + r);
      if (!n) return sRect.width / 2;
      var b = n.getBoundingClientRect();
      return (b.left + b.width / 2) - sRect.left;
    }
    var fromRound = opts.animate ? (nextRound - 1) : (nextRound || board.currentRound);
    var toRound = nextRound || board.currentRound;
    if (fromRound < 1) fromRound = 1;
    if (toRound < 1) toRound = 1;
    var fromX = centerOf(fromRound);
    var toX = centerOf(toRound);
    var pinSize = Math.max(44, Math.min(92, sRect.width * 0.047));
    var slot = pinSize + 6;

    players.forEach(function (p, i) {
      var offset = (i - (players.length - 1) / 2) * slot;
      var pin = document.createElement('div');
      pin.className = 'stage-pin' + (opts.pickerPid && p.pid === opts.pickerPid ? ' picker' : '');
      pin.innerHTML = '<div class="pin-bubble" style="width:' + Math.round(pinSize) + 'px;height:' + Math.round(pinSize) + 'px">' +
        QS.avatarHtml(p.avatar, 'pin-img') + '</div>' +
        '<span class="pin-nick">' + QS.esc(p.nick) + '</span>';
      pin.style.left = (fromX + offset) + 'px';
      el.stagePins.appendChild(pin);
      if (opts.animate && fromX !== toX) {
        pin.style.transitionDelay = (i * 70) + 'ms';
        setTimeout(function () { pin.style.left = (toX + offset) + 'px'; }, 80);
      } else {
        pin.style.left = (toX + offset) + 'px';
      }
    });
  }

  // ================= TV 렌더링: 문제 =================
  function showMultFlash(d) {
    el.multFlash.classList.add('hidden');
    var icon, text, sub;
    if (d.roundMult > 1) {
      icon = d.roundMult === 3 ? '🔥' : '💰';
      if (d.mode === 'board') {
        text = d.roundName + ' 라운드 ×' + d.roundMult + '배!';
        sub = d.roundMult === 3 ? '파이널! 정답이면 최대 3,000점 · ×2 점수권과 겹치면 ×6!' : '찬스! 정답이면 최대 2,000점 · ×2 점수권과 겹치면 ×4!';
      } else {
        text = (d.roundMult === 3 ? '파이널 문제 ×3배!' : '찬스 문제 ×2배!');
        sub = '정답이면 최대 ' + QS.fmt(1000 * d.roundMult) + '점!';
      }
    } else if (d.itemRound && d.mode === 'board') {
      icon = '⚡';
      text = '아이템전 라운드!';
      sub = '아이템 4종(얼리기·안개·×2 점수권·50:50) 사용 가능!';
    } else {
      return;
    }
    el.mfIcon.textContent = icon;
    el.mfText.textContent = text;
    el.mfSub.textContent = sub;
    el.multFlash.classList.remove('hidden');
    el.multFlash.classList.remove('play');
    void el.multFlash.offsetWidth; // 애니메이션 재시작
    el.multFlash.classList.add('play');
    clearTimeout(multFlashTimer);
    multFlashTimer = setTimeout(function () {
      el.multFlash.classList.add('hidden');
      el.multFlash.classList.remove('play');
    }, 1900);
  }

  function renderQuestion(d) {
    var isBoard = d.mode === 'board';
    el.qProgress.textContent = isBoard
      ? ('R' + d.round + ' · 문제 ' + d.inRoundNo + ' / ' + d.inRoundOf)
      : ('문제 ' + (d.index + 1) + ' / ' + d.total);

    if (isBoard) el.qRoundChip.textContent = QS.roundTag(d.round);
    else el.qRoundChip.textContent = d.roundMult === 3 ? '🔥 파이널 문제 ×3배' : d.roundMult === 2 ? '💰 찬스 문제 ×2배' : '🎯 클래식';
    el.qRoundChip.className = 'q-round' + (d.roundMult > 1 ? ' gold' : '') + (d.itemRound ? ' item' : '');

    el.qCategory.textContent = d.category;
    el.qItemBadge.classList.toggle('hidden', !d.itemRound);
    el.qText.textContent = d.question;

    // 그림 문제: 인라인 SVG(수학) 또는 포켓몬 실루엣 이미지(filter: brightness(0))
    var fig = '';
    if (d.figureSvg) fig = d.figureSvg;
    else if (d.image) {
      fig = '<img class="q-fig-img' + (d.silhouette ? ' silhouette' : '') + '" src="' + QS.esc(d.image) + '" alt="문제 그림">';
    }
    el.qFigure.innerHTML = fig;
    el.qFigure.classList.toggle('hidden', !fig);
    el.scenes.question.classList.toggle('has-fig', !!fig);

    el.qOptions.innerHTML = d.options.map(function (opt, i) { return optHtml(opt, i, null); }).join('');
    updateAnswered(0, engine.activePlayers().length);
    showMultFlash(d);
    startHostTimer(d.deadline, d.limitMs);
  }

  function startHostTimer(endAt, limitMs) {
    cancelTimers();
    var tenseTriggered = false;
    var tick = function () {
      var remaining = Math.max(0, endAt - Date.now());
      var ratio = Math.max(0, Math.min(1, remaining / limitMs));
      el.qTimerBar.style.transform = 'scaleX(' + ratio + ')';
      el.qSeconds.textContent = Math.ceil(remaining / 1000);
      el.qTimerWrap.classList.toggle('warn', ratio <= 0.25);
      if (!tenseTriggered && remaining <= 5000 && remaining > 0) {
        tenseTriggered = true;
        bgm('tense');
        if (QS.Audio) QS.Audio.startTension();
      }
      if (remaining > 16) timerRaf = requestAnimationFrame(tick);
      else { timerRaf = 0; if (remaining <= 16) el.qSeconds.textContent = '0'; }
    };
    tick();
  }

  function renderRanking(target, ranking, max) {
    target.innerHTML = (ranking || []).slice(0, max).map(function (p) {
      return QS.rankRowHtml(p, false);
    }).join('');
  }

  // 정답 공개 "짠!" 오버레이: 실루엣 → 풀컬러 / 수학 도형·쌓기나무 다시 보기
  function renderRevealPop(d) {
    var q = currentQuestion || {};
    var html = '';
    if (q.image) html = '<img class="pop-img" src="' + QS.esc(q.image) + '" alt="정답 그림">';
    else if (q.figureSvg) html = q.figureSvg;
    if (!html) { el.revealPop.classList.add('hidden'); return; }
    el.popImg.innerHTML = html;
    el.popCap.textContent = '짠! 정답은 ' + QS.LETTERS[d.answer] + ' · ' + d.optionText;
    el.revealPop.classList.remove('hidden');
    el.revealPop.classList.remove('play');
    void el.revealPop.offsetWidth;
    el.revealPop.classList.add('play');
    clearTimeout(popTimer);
    popTimer = setTimeout(function () {
      popTimer = 0;
      el.revealPop.classList.add('hidden');
      el.revealPop.classList.remove('play');
    }, 3000);
  }

  function renderReveal(d) {
    var q = currentQuestion || { category: '', question: '', options: [] };
    renderRevealPop(d);
    var isBoard = d.mode === 'board';
    el.rProgress.textContent = isBoard
      ? ('R' + d.round + ' · 문제 ' + d.inRoundNo + ' / ' + d.inRoundOf)
      : ('문제 ' + (d.index + 1) + ' / ' + d.total);

    if (isBoard) el.rRoundChip.textContent = QS.roundTag(d.round);
    else el.rRoundChip.textContent = d.roundMult === 3 ? '🔥 파이널 문제 ×3배' : d.roundMult === 2 ? '💰 찬스 문제 ×2배' : '🎯 클래식';
    el.rRoundChip.className = 'q-round' + (d.roundMult > 1 ? ' gold' : '') + (d.itemRound ? ' item' : '');
    el.rCategory.textContent = q.category;

    if (d.roundMult > 1) {
      el.rMultBadge.classList.remove('hidden');
      el.rMultBadge.textContent = (d.roundMult === 3 ? '🔥 ×3배 파이널!' : '💰 ×2배 찬스!') + ' 정답 점수에 적용됨';
    } else {
      el.rMultBadge.classList.add('hidden');
    }

    el.rText.textContent = q.question;

    el.rOptions.innerHTML = q.options.map(function (opt, i) {
      return optHtml(opt, i, i === d.answer ? 'correct' : 'wrong');
    }).join('');

    el.rExplain.textContent = d.explanation || '';

    var winners = (d.results || []).filter(function (r) { return r.correct; })
      .sort(function (a, b) { return b.gained - a.gained; });
    if (winners.length === 0) {
      el.rAnswerers.innerHTML = '<div class="ans-title">이번 문제 정답자</div><div class="ans-empty">아무도 못 맞혔어요! 😱</div>';
    } else {
      el.rAnswerers.innerHTML = '<div class="ans-title">이번 문제 정답자</div><div class="ans-chips">' +
        winners.map(function (w) {
          var tag = '';
          if (w.mult > 1) tag += ' <i class="ac-mult">×' + w.mult + '</i>';
          if (w.double > 1) tag += ' <i class="ac-mult dbl">×2 점수권</i>';
          return '<span class="ans-chip' + (w.mult > 1 ? ' gold' : '') + '"><span class="ac-av">' + QS.avatarHtml(w.avatar) + '</span>' +
            QS.esc(w.nick) + tag + ' <b>+' + QS.fmt(w.gained) + '</b></span>';
        }).join('') + '</div>';
    }

    renderRanking(el.rRanking, d.ranking, 12);

    el.nextBtn.textContent = d.isLast ? '🏆 최종 결과 보기' : (d.roundEnd ? '🗺️ 다음 라운드 ▶' : '다음 문제 ▶');

    var secs = Math.round(d.autoNextMs / 1000);
    el.autoNextHint.textContent = secs > 0
      ? secs + '초 후 자동으로 ' + (d.isLast ? '최종 결과' : (d.roundEnd ? '스테이지 보드' : '다음 문제')) + '로 넘어가요'
      : '';

    if (autoRaf) { cancelAnimationFrame(autoRaf); autoRaf = 0; }
    var bar = el.autoNextBar;
    if (d.autoNextMs > 0) {
      var start = performance.now(), dur = d.autoNextMs;
      var tick = function () {
        var rem = Math.max(0, dur - (performance.now() - start));
        bar.style.transform = 'scaleX(' + (rem / dur) + ')';
        if (rem > 16) autoRaf = requestAnimationFrame(tick); else autoRaf = 0;
      };
      tick();
    } else {
      bar.style.transform = 'scaleX(0)';
    }
  }

  // ================= TV 렌더링: 최종 결과 (우승 세레머니) =================
  function podiumSideHtml(p, cls, medal) {
    if (!p) return '<div class="side-card empty"><div class="side-av">👤</div><div class="side-nick">—</div></div>';
    return '<div class="side-card ' + cls + '">' +
      '<div class="side-medal">' + medal + '</div>' +
      '<div class="side-av">' + QS.avatarHtml(p.avatar) + '</div>' +
      '<div class="side-nick">' + QS.esc(p.nick) + '</div>' +
      '<div class="side-score">' + QS.fmt(p.score) + '점</div>' +
      '</div>';
  }

  function renderFinal(d) {
    var rk = d.ranking || [];
    var champ = rk[0] || null;

    if (champ) {
      el.champAv.innerHTML = QS.avatarHtml(champ.avatar);
      el.champNick.innerHTML = QS.esc(champ.nick) + ' <em>빡!</em>';
      el.champScore.textContent = QS.fmt(champ.score) + '점';
    } else {
      el.champAv.innerHTML = '👤';
      el.champNick.textContent = '—';
      el.champScore.textContent = '0점';
    }
    el.pod2.innerHTML = podiumSideHtml(rk[1], 'second', '🥈');
    el.pod3.innerHTML = podiumSideHtml(rk[2], 'third', '🥉');

    el.finalRanking.innerHTML = rk.map(function (p) {
      var label = p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : (p.rank + '위');
      return '<li class="final-row r' + p.rank + '"><span class="rk">' + label + '</span>' +
        '<span class="rav">' + QS.avatarHtml(p.avatar) + '</span>' +
        '<span class="rnick">' + QS.esc(p.nick) + '</span>' +
        '<span class="rscore">' + QS.fmt(p.score) + '점</span></li>';
    }).join('');

    el.finalMode.textContent = '🎮 ' + (d.modeLabel || (d.mode === 'board' ? '5라운드 보드' : '클래식'));

    // 명예의 전당 저장 (데모 연습은 기록하지 않음) — 새 게임 후에도 유지
    if (!DEMO) {
      try { QS.Hall.addGame(rk, d.modeLabel || ''); } catch (e) {}
    }
    launchConfetti();
  }

  function launchConfetti() {
    var box = $('#confetti');
    if (!box) return;
    box.innerHTML = '';
    var colors = ['#ff4d6d', '#ffd166', '#06d6a0', '#118ab2', '#ef476f', '#8338ec', '#fb8500', '#fbbf24'];
    for (var i = 0; i < 90; i++) {
      var s = document.createElement('i');
      s.style.left = (Math.random() * 100) + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * 2.6) + 's';
      s.style.animationDuration = (2.4 + Math.random() * 2.4) + 's';
      s.style.width = (0.5 + Math.random() * 0.6) + 'vw';
      s.style.height = (1.1 + Math.random() * 0.9) + 'vw';
      box.appendChild(s);
    }
  }

  // ================= 🏆 명예의 전당 모달 =================
  var rankTab = 'top';

  function openRankModal(tab) {
    if (tab) rankTab = tab;
    el.rankModal.classList.remove('hidden');
    renderRankModal();
  }
  function closeRankModal() { el.rankModal.classList.add('hidden'); }

  function renderRankModal() {
    var hall = QS.Hall.load();
    el.rankTabTop.classList.toggle('sel', rankTab === 'top');
    el.rankTabWins.classList.toggle('sel', rankTab === 'wins');
    var html = '';
    if (rankTab === 'top') {
      if (!hall.top.length) {
        html = '<div class="rank-empty">아직 기록이 없어요.<br>게임을 마치면 최고 점수가 여기에 저장돼요!</div>';
      } else {
        html = '<ol class="hall-list">' + hall.top.map(function (e, i) {
          var medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1);
          return '<li class="hall-row' + (i === 0 ? ' first' : '') + '">' +
            '<span class="hall-rank">' + medal + '</span>' +
            '<span class="hall-av">' + QS.avatarHtml(e.avatar) + '</span>' +
            '<span class="hall-nick">' + QS.esc(e.nick) + '</span>' +
            '<span class="hall-mode">' + QS.esc(e.mode || '') + '</span>' +
            '<span class="hall-date">' + QS.esc(e.date || '') + '</span>' +
            '<b class="hall-score">' + QS.fmt(e.score) + '점</b>' +
            '</li>';
        }).join('') + '</ol>';
      }
    } else {
      if (!hall.wins.length) {
        html = '<div class="rank-empty">아직 우승 기록이 없어요.<br>우승자가 나오면 여기에 횟수가 쌓여요!</div>';
      } else {
        html = '<ol class="hall-list">' + hall.wins.map(function (e, i) {
          var medal = i === 0 ? '👑' : (i + 1);
          return '<li class="hall-row' + (i === 0 ? ' first' : '') + '">' +
            '<span class="hall-rank">' + medal + '</span>' +
            '<span class="hall-av">' + QS.avatarHtml(e.avatar) + '</span>' +
            '<span class="hall-nick">' + QS.esc(e.nick) + '</span>' +
            '<b class="hall-wins">🏆 ' + e.wins + '회 우승</b>' +
            '<span class="hall-best">최고 ' + QS.fmt(e.best) + '점</span>' +
            '</li>';
        }).join('') + '</ol>';
      }
    }
    el.rankBody.innerHTML = html;
  }

  // ================= 이벤트 바인딩 & 부팅 =================
  function bindEvents() {
    el.bgmBtn.addEventListener('click', function () {
      if (!QS.Audio) return;
      QS.Audio.setBgm(!QS.Audio.bgmOn);
      updateAudioBtns();
      tvToast(QS.Audio.bgmOn ? '🎵 BGM 켬' : '🔇 BGM 끔', 1200);
    });

    el.sfxBtn.addEventListener('click', function () {
      if (!QS.Audio) return;
      QS.Audio.setSfx(!QS.Audio.sfxOn);
      updateAudioBtns();
      if (QS.Audio.sfxOn) QS.Audio.sfx('select');
      tvToast(QS.Audio.sfxOn ? '🔔 효과음 켬' : '🔇 효과음 끔', 1200);
    });

    el.ttsBtn.addEventListener('click', function () {
      TTS.init();
      TTS.enabled = !TTS.enabled;
      if (!TTS.enabled) TTS.stop();
      updateTtsBtn();
      tvToast(TTS.enabled ? '🔊 음성 사회자 켬' : '🔇 음성 사회자 끔', 1200);
    });

    el.rankBtn.addEventListener('click', function () { openRankModal(); });
    el.lobbyRankBtn.addEventListener('click', function () { openRankModal(); });
    el.finalRankBtn.addEventListener('click', function () { openRankModal(); });
    el.rankClose.addEventListener('click', closeRankModal);
    el.rankModal.addEventListener('click', function (e) { if (e.target === el.rankModal) closeRankModal(); });
    el.rankTabTop.addEventListener('click', function () { rankTab = 'top'; renderRankModal(); });
    el.rankTabWins.addEventListener('click', function () { rankTab = 'wins'; renderRankModal(); });
    el.rankReset.addEventListener('click', function () {
      if (!window.confirm('명예의 전당 기록을 모두 지울까요? 되돌릴 수 없어요.')) return;
      QS.Hall.clear();
      renderRankModal();
      tvToast('🗑 명예의 전당 기록을 지웠어요', 1600);
    });

    el.modeBoard.addEventListener('click', function () { modeState.mode = 'board'; updateModeUi(); });
    el.modeClassic.addEventListener('click', function () { modeState.mode = 'classic'; updateModeUi(); });
    Array.prototype.forEach.call(el.classicCountRow.children, function (b) {
      b.addEventListener('click', function () {
        modeState.mode = 'classic';
        modeState.count = Number(b.getAttribute('data-count')) || 10;
        updateModeUi();
      });
    });

    el.exitBtn.addEventListener('click', function () {
      if (engine && engine.phase !== 'lobby' && engine.phase !== 'final') {
        if (!window.confirm('게임을 나가고 처음 화면으로 돌아갈까요?')) return;
      }
      location.href = 'index.html';
    });

    el.retryConnBtn.addEventListener('click', function () {
      if (DEMO) return;
      hostNet.tries = 0;
      hostNet.brokerIdx = (hostNet.brokerIdx + 1) % QS.BROKERS.length;
      connectHostNet();
    });

    el.errorRetry.addEventListener('click', function () { boot(); });

    el.startBtn.addEventListener('click', function () {
      if (el.startBtn.disabled) return;
      TTS.init();
      if (QS.Audio) QS.Audio.unlock();
      sfx('start');
      engine.startGame({ mode: modeState.mode, count: modeState.count });
    });

    el.nextBtn.addEventListener('click', function () { engine.goNext(); });

    el.restartBtn.addEventListener('click', function () {
      if (DEMO) { clearBotTimers(); botEffects.clear(); }
      engine.restart();
    });

    window.addEventListener('beforeunload', function () {
      try { if (hostNet.client) hostNet.client.end(); } catch (e) {}
      TTS.stop();
      stopTension();
    });
  }

  function boot() {
    TTS.init();
    updateTtsBtn();
    updateAudioBtns();
    showScene('loading');
    loadDeck().then(function (d) {
      deck = d;
      engine = new QuizEngine({
        questions: deck.questions,
        timeLimitMs: deck.timeLimitMs,
        onEvent: handleEngineEvent
      });
      if (DEMO) window.__qsDemoEngine = engine; // 데모 모드 점검용
      if (params.has('debug')) {
        window.__qsEngine = engine;   // 점검용(?debug=1일 때만)
        window.__qsNet = hostNet;
        window.__qsAudio = QS.Audio;
        window.__qsHall = QS.Hall;
        window.__qsHost = { modeState: modeState };
      }
      if (deck.title) document.title = deck.title + ' · TV 호스트';
      updateModeUi();
      if (DEMO) {
        showScene('lobby');
        setupDemo();
      } else {
        showScene('lobby');
        code = QS.genCode();
        topics = QS.topics(code);
        updateJoinInfo();
        renderLobby(engine.playerList());
        startPresenceWatch();
        connectHostNet();
      }
      bgm('lobby');
    }).catch(function (err) {
      showError('문제 덱을 불러오지 못했어요', (err && err.message ? err.message : '알 수 없는 오류') + ' — questions.json 파일을 확인해 주세요.');
    });
  }

  bindEvents();
  boot();
})();
