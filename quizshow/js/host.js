/* 우리집 퀴즈쇼 - TV 호스트 (WSS 중계 호스트 + 데모 모드) */
(function () {
  'use strict';
  var QS = window.QS;
  var params = new URLSearchParams(location.search);
  var DEMO = params.has('demo');

  function $(sel) { return document.querySelector(sel); }

  var el = {
    ttsBtn: $('#ttsBtn'), exitBtn: $('#exitBtn'),
    scenes: {
      loading: $('#scene-loading'), error: $('#scene-error'), lobby: $('#scene-lobby'),
      question: $('#scene-question'), reveal: $('#scene-reveal'), final: $('#scene-final')
    },
    errorTitle: $('#errorTitle'), errorText: $('#errorText'), errorRetry: $('#errorRetry'),
    roomCode: $('#roomCode'), roomCodeRow: $('#roomCodeRow'), joinUrl: $('#joinUrl'),
    lobbyStatus: $('#lobbyStatus'), retryConnBtn: $('#retryConnBtn'), lobbyNote: $('#lobbyNote'),
    qrBox: $('#qrBox'), qrWrap: $('.lobby-qr'),
    playerCount: $('#playerCount'), playerCards: $('#playerCards'),
    startBtn: $('#startBtn'), startHint: $('#startHint'),
    qProgress: $('#qProgress'), qCategory: $('#qCategory'), qText: $('#qText'), qOptions: $('#qOptions'),
    qTimerWrap: $('#qTimerWrap'), qTimerBar: $('#qTimerBar'), qSeconds: $('#qSeconds'),
    answeredDots: $('#answeredDots'), answeredCount: $('#answeredCount'),
    rProgress: $('#rProgress'), rCategory: $('#rCategory'), rText: $('#rText'), rOptions: $('#rOptions'),
    rExplain: $('#rExplain'), rAnswerers: $('#rAnswerers'), nextBtn: $('#nextBtn'),
    autoNextBar: $('#autoNextBar'), autoNextHint: $('#autoNextHint'), rRanking: $('#rRanking'),
    podium: $('#podium'), finalRanking: $('#finalRanking'), restartBtn: $('#restartBtn'),
    tvToast: $('#tvToast'), phoneDock: $('#phoneDock'), phoneSlot: $('#phoneSlot')
  };

  // ---------------- 상태 ----------------
  var deck = null;
  var engine = null;
  var code = '';
  var currentScene = 'loading';
  var currentQuestion = null; // { index,total,category,question,options,limitMs,deadline }
  var revealData = null;

  var timerRaf = 0;
  var autoRaf = 0;
  var toastTimer = 0;

  // ---------------- TTS 사회자 ----------------
  var TTS = {
    enabled: true,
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
  }

  function showScene(name) {
    cancelTimers();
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
  //  WebRTC/PeerJS를 쓰지 않아 NAT·방화벽·스마트 TV 브라우저에서도 같은 경로로 붙는다.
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
    // host.html 이 아니라 같은 폴더의 랜딩(?room=CODE → play.html 로 이동) 주소를 QR에 담는다
    var base = location.origin + location.pathname.replace(/[^/]*$/, '');
    var url = base + '?room=' + code;
    el.joinUrl.textContent = url;
    renderQR(el.qrBox, url);
  }

  // 메시지 순서 보호용 일련번호: 폰은 상태 메시지(lobby/question/reveal/final)의 _s가 더 오래되면 무시한다.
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

  // hello / 재접속: 닉네임·아바타로 입장(또는 복구) 후 현재 상태(lobby/question/reveal/final)를 바로 회신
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
    if (!wasHere) tvToast('🟢 ' + nick + ' 입장!', 1600);

    sendState(pid);

    // 게임 중 입장/재접속 시 TV 화면의 인원 표시 갱신
    if (engine.phase === 'question' && currentQuestion) refreshAnswered();
    else if (engine.phase === 'lobby') renderLobby(engine.playerList());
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
      // 게임 중 오프라인 처리된 플레이어가 살아 돌아옴
      conns.set(pid, { pid: pid, open: true, send: makeConnSend(pid) });
      seen[pid] = Date.now();
      engine.setConnected(pid, true);
      if (engine.phase === 'lobby') renderLobby(engine.playerList());
      else { sendState(pid); if (engine.phase === 'question') refreshAnswered(); }
      return;
    }
    // 대기실에서 정리(삭제)된 뒤 돌아온 폰 → ping에 실린 닉네임·아바타로 다시 입장
    if (msg.nick != null) onHello(pid, msg);
  }

  function refreshAnswered() {
    if (engine.phase !== 'question' || !currentQuestion) return;
    var active = engine.activePlayers();
    var done = 0;
    active.forEach(function (p) { if (engine.answers.has(p.pid)) done++; });
    updateAnswered(done, active.length);
  }

  var itemAckMemo = {}; // pid|kind -> { reqId, ack } : 같은 요청이 재전송되면 같은 성공 응답을 다시 보낸다

  function handleGuestMessage(pid, msg) {
    switch (msg.t) {
      case 'answer': {
        var r = engine.submitAnswer(pid, msg.qIndex, msg.choice);
        if (r.ok || r.reason === 'dup') {
          // 접수 확인. 폰은 일정 시간 확인이 없으면 같은 답안을 다시 보낸다.
          sendTo(pid, { t: 'answerAck', qIndex: msg.qIndex, choice: msg.choice, dup: r.reason === 'dup' });
        } else {
          sendTo(pid, { t: 'answerResult', ok: false, qIndex: msg.qIndex, reason: r.reason || 'fail' });
        }
        break;
      }
      case 'item': {
        var reqId = String(msg.reqId == null ? '' : msg.reqId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
        var memoKey = pid + '|' + msg.kind;
        if (reqId && itemAckMemo[memoKey] && itemAckMemo[memoKey].reqId === reqId) {
          sendTo(pid, itemAckMemo[memoKey].ack); // 이미 처리한 요청의 재전송 → 같은 성공 응답
          break;
        }
        var res = engine.useItem(pid, msg.kind, msg.targetPid);
        if (res.ok) {
          var tgt = engine.getPlayer(msg.targetPid);
          if (reqId) itemAckMemo[memoKey] = {
            reqId: reqId,
            ack: {
              t: 'itemUsedAck', kind: msg.kind, toPid: msg.targetPid, toNick: tgt ? tgt.nick : '',
              durationMs: msg.kind === 'freeze' ? QS.FREEZE_MS : QS.FOG_MS
            }
          };
        } else {
          sendTo(pid, { t: 'itemReject', kind: msg.kind, targetPid: msg.targetPid, reqId: reqId, reason: res.reason || '사용할 수 없어요.' });
        }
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
    var used = { freeze: engine.hasUsed(pid, 'freeze'), fog: engine.hasUsed(pid, 'fog') };
    var players = engine.playerList();

    if (engine.phase === 'lobby') {
      sendTo(pid, { t: 'lobby', players: players });
      return;
    }
    if (engine.phase === 'question' && currentQuestion) {
      var a = engine.answers.get(pid);
      var active = engine.activePlayers();
      var done = 0;
      active.forEach(function (x) { if (engine.answers.has(x.pid)) done++; });
      sendTo(pid, {
        t: 'question', index: currentQuestion.index, total: currentQuestion.total,
        category: currentQuestion.category, question: currentQuestion.question,
        options: currentQuestion.options, limitMs: currentQuestion.limitMs,
        remainingMs: Math.max(0, currentQuestion.deadline - Date.now()),
        players: players,
        you: { used: used, answered: !!a, choice: a ? a.choice : null }
      });
      return;
    }
    if (engine.phase === 'reveal' && revealData) {
      var myRes = null;
      revealData.results.forEach(function (r) { if (r.pid === pid) myRes = r; });
      sendTo(pid, {
        t: 'reveal', index: revealData.index, total: revealData.total, answer: revealData.answer,
        optionText: revealData.optionText, explanation: revealData.explanation,
        category: currentQuestion ? currentQuestion.category : '',
        results: revealData.results, ranking: QS.rankPlayers(players), isLast: revealData.isLast,
        autoNextMs: Math.max(0, engine.autoNextMs - (Date.now() - engine.revealAt)),
        players: players, you: { used: used }
      });
      return;
    }
    if (engine.phase === 'final') {
      sendTo(pid, { t: 'final', ranking: QS.rankPlayers(players) });
    }
  }

  // ================= 데모 모드 (폰 iframe + 봇 3명) =================
  var demoConn = null;
  var demoFrame = null;
  var demoBots = [];
  var botTimers = [];
  var botEffects = new Map();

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
      } else if (d.msg) {
        if (!demoConn) return;
        handleGuestMessage(demoConn.__pid, d.msg);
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
      { pid: 'bot_minsu', nick: '봇 민수', avatar: '🦊', acc: 0.6 },
      { pid: 'bot_jisu', nick: '봇 지수', avatar: '🐼', acc: 0.7 },
      { pid: 'bot_hyunwoo', nick: '봇 현우', avatar: '🐯', acc: 0.45 }
    ];
    demoBots.forEach(function (b) {
      var p = engine.addOrRestore(b.pid, b.nick, b.avatar);
      p.isBot = true;
    });
    renderLobby(engine.playerList());
  }

  function scheduleBots(qd) {
    clearBotTimers();
    var q = engine.questions[qd.index];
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
          // 얼었다: 풀린 뒤에 답한다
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

    // 봇 아이템 사용 (각 1회, 문제마다 확률)
    demoBots.forEach(function (b) {
      ['freeze', 'fog'].forEach(function (kind) {
        if (engine.hasUsed(b.pid, kind)) return;
        if (Math.random() > 0.45) return;
        var delay = 3500 + Math.random() * Math.max(1000, engine.limitMs - 9000);
        var t = setTimeout(function () {
          if (engine.phase !== 'question' || engine.qIndex !== qd.index) return;
          if (engine.hasUsed(b.pid, kind)) return;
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
      // 안개에 가려 보기가 안 보임 → 대충 찍기
      var q = engine.questions[qIndex];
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
        break;

      case 'question': {
        currentQuestion = data;
        if (DEMO) botEffects.clear();
        showScene('question');
        renderQuestion(data);
        broadcast({
          t: 'question', index: data.index, total: data.total, category: data.category,
          question: data.question, options: data.options, limitMs: data.limitMs,
          players: engine.playerList()
        });
        TTS.speak('문제 ' + (data.index + 1) + '번. ' + data.question);
        if (DEMO) scheduleBots(data);
        break;
      }

      case 'answered':
        updateAnswered(data.count, data.total);
        broadcast({ t: 'answered', count: data.count, total: data.total });
        break;

      case 'reveal': {
        revealData = data;
        if (DEMO) { clearBotTimers(); botEffects.clear(); }
        showScene('reveal');
        renderReveal(data);
        broadcast({
          t: 'reveal', index: data.index, total: data.total, answer: data.answer,
          optionText: data.optionText, explanation: data.explanation,
          category: data.category || (currentQuestion ? currentQuestion.category : ''),
          results: data.results, ranking: data.ranking, isLast: data.isLast,
          autoNextMs: data.autoNextMs, players: engine.playerList()
        });
        TTS.speak('정답은 ' + QS.LETTERS[data.answer] + ', ' + data.optionText + '! ' + data.explanation);
        break;
      }

      case 'final':
        if (DEMO) { clearBotTimers(); botEffects.clear(); }
        showScene('final');
        renderFinal(data);
        broadcast({ t: 'final', ranking: data.ranking });
        TTS.speak('게임 종료! 우승자는 ' + (data.ranking[0] ? data.ranking[0].nick : '없음') + '입니다. 축하합니다!');
        break;

      case 'itemUsed':
        handleItemUsed(data);
        break;

      default: break;
    }
  }

  function handleItemUsed(d) {
    var label = d.kind === 'freeze' ? '❄️ 얼리기' : '🌫️ 안개';
    tvToast(label + '  ' + d.fromNick + ' → ' + d.toNick, 2200);
    broadcast({ t: 'item', fromPid: d.fromPid, fromNick: d.fromNick, toPid: d.toPid, toNick: d.toNick, kind: d.kind });
    sendTo(d.fromPid, { t: 'itemUsedAck', kind: d.kind, toPid: d.toPid, toNick: d.toNick, durationMs: d.durationMs });
    if (DEMO && isBotPid(d.toPid)) {
      botEffects.set(d.toPid, { kind: d.kind, until: Date.now() + d.durationMs });
    } else {
      sendTo(d.toPid, { t: 'effect', kind: d.kind, fromNick: d.fromNick, fromAvatar: d.fromAvatar, durationMs: d.durationMs });
    }
  }

  // ================= TV 렌더링 =================
  function renderLobby(players) {
    var active = players.filter(function (p) { return p.connected; });
    el.playerCount.textContent = active.length + '명';

    if (players.length === 0) {
      el.playerCards.innerHTML = '<div class="empty-players">' +
        (DEMO ? '오른쪽 폰 화면에서 입장해 보세요!' : '아직 참가자가 없어요. 폰으로 QR을 찍어 입장해 주세요!') + '</div>';
    } else {
      el.playerCards.innerHTML = players.map(function (p) {
        return '<div class="player-card' + (p.connected ? '' : ' off') + '">' +
          '<div class="pc-av">' + QS.esc(p.avatar) + '</div>' +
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

  function renderQuestion(d) {
    el.qProgress.textContent = '문제 ' + (d.index + 1) + ' / ' + d.total;
    el.qCategory.textContent = d.category;
    el.qText.textContent = d.question;
    el.qOptions.innerHTML = d.options.map(function (opt, i) { return optHtml(opt, i, null); }).join('');
    updateAnswered(0, engine.activePlayers().length);
    startHostTimer(d.deadline, d.limitMs);
  }

  function startHostTimer(endAt, limitMs) {
    cancelTimers();
    var tick = function () {
      var remaining = Math.max(0, endAt - Date.now());
      var ratio = Math.max(0, Math.min(1, remaining / limitMs));
      el.qTimerBar.style.transform = 'scaleX(' + ratio + ')';
      el.qSeconds.textContent = Math.ceil(remaining / 1000);
      el.qTimerWrap.classList.toggle('warn', ratio <= 0.25);
      if (remaining > 16) timerRaf = requestAnimationFrame(tick);
      else timerRaf = 0;
    };
    tick();
  }

  function renderRanking(target, ranking, max) {
    target.innerHTML = (ranking || []).slice(0, max).map(function (p) {
      return QS.rankRowHtml(p, false);
    }).join('');
  }

  function renderReveal(d) {
    var q = currentQuestion || { category: '', question: '', options: [] };
    el.rProgress.textContent = '문제 ' + (d.index + 1) + ' / ' + d.total;
    el.rCategory.textContent = q.category;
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
          return '<span class="ans-chip"><span class="ac-av">' + QS.esc(w.avatar) + '</span>' +
            QS.esc(w.nick) + ' <b>+' + QS.fmt(w.gained) + '</b></span>';
        }).join('') + '</div>';
    }

    renderRanking(el.rRanking, d.ranking, 12);

    el.nextBtn.textContent = d.isLast ? '🏆 최종 결과 보기' : '다음 문제 ▶';

    var secs = Math.round(d.autoNextMs / 1000);
    el.autoNextHint.textContent = secs > 0
      ? secs + '초 후 자동으로 ' + (d.isLast ? '최종 결과' : '다음 문제') + '로 넘어가요'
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

  function renderFinal(d) {
    var rk = d.ranking || [];
    var order = [1, 0, 2];
    var cls = ['second', 'first', 'third'];
    var medals = ['🥈', '🥇', '🥉'];
    el.podium.innerHTML = '';
    order.forEach(function (idx, k) {
      var p = rk[idx];
      var col = document.createElement('div');
      col.className = 'podium-col ' + cls[k];
      if (p) {
        col.innerHTML = '<div class="pod-medal">' + medals[k] + '</div>' +
          '<div class="pod-av">' + QS.esc(p.avatar) + '</div>' +
          '<div class="pod-nick">' + QS.esc(p.nick) + '</div>' +
          '<div class="pod-score">' + QS.fmt(p.score) + '점</div>' +
          '<div class="pod-block"><span>' + p.rank + '</span></div>';
      } else {
        col.innerHTML = '<div class="pod-av empty-av">👤</div><div class="pod-nick">—</div>' +
          '<div class="pod-block"><span> </span></div>';
      }
      el.podium.appendChild(col);
    });

    el.finalRanking.innerHTML = rk.map(function (p) {
      var label = p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : (p.rank + '위');
      return '<li class="final-row r' + p.rank + '"><span class="rk">' + label + '</span>' +
        '<span class="rav">' + QS.esc(p.avatar) + '</span>' +
        '<span class="rnick">' + QS.esc(p.nick) + '</span>' +
        '<span class="rscore">' + QS.fmt(p.score) + '점</span></li>';
    }).join('');

    launchConfetti();
  }

  function launchConfetti() {
    var box = $('#confetti');
    if (!box) return;
    box.innerHTML = '';
    var colors = ['#ff4d6d', '#ffd166', '#06d6a0', '#118ab2', '#ef476f', '#8338ec', '#fb8500'];
    for (var i = 0; i < 70; i++) {
      var s = document.createElement('i');
      s.style.left = (Math.random() * 100) + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * 2.4) + 's';
      s.style.animationDuration = (2.6 + Math.random() * 2.2) + 's';
      box.appendChild(s);
    }
  }

  // ================= 이벤트 바인딩 & 부팅 =================
  function bindEvents() {
    el.ttsBtn.addEventListener('click', function () {
      TTS.init();
      TTS.enabled = !TTS.enabled;
      if (!TTS.enabled) TTS.stop();
      updateTtsBtn();
      tvToast(TTS.enabled ? '🔊 음성 사회자 켬' : '🔇 음성 사회자 끔', 1200);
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
      engine.startGame();
    });

    el.nextBtn.addEventListener('click', function () { engine.goNext(); });

    el.restartBtn.addEventListener('click', function () {
      if (DEMO) { clearBotTimers(); botEffects.clear(); }
      engine.restart();
    });

    window.addEventListener('beforeunload', function () {
      try { if (hostNet.client) hostNet.client.end(); } catch (e) {}
      TTS.stop();
    });
  }

  function boot() {
    TTS.init();
    updateTtsBtn();
    showScene('loading');
    loadDeck().then(function (d) {
      deck = d;
      engine = new QuizEngine({
        questions: deck.questions,
        timeLimitMs: deck.timeLimitMs,
        onEvent: handleEngineEvent
      });
      if (DEMO) window.__qsDemoEngine = engine; // 데모 모드 점검용
      if (params.has('debug')) window.__qsNet = hostNet; // 연결 점검용(?debug=1일 때만)
      // 헤더 타이틀 반영
      if (deck.title) document.title = deck.title + ' · TV 호스트';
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
    }).catch(function (err) {
      showError('문제 덱을 불러오지 못했어요', (err && err.message ? err.message : '알 수 없는 오류') + ' — questions.json 파일을 확인해 주세요.');
    });
  }

  bindEvents();
  boot();
})();
