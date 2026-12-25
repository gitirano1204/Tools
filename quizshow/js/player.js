/* 우리집 퀴즈쇼 - 폰 버저 (게스트) */
(function () {
  'use strict';
  var QS = window.QS;
  function $(s) { return document.querySelector(s); }
  var params = new URLSearchParams(location.search);
  var DEMO = params.has('demo');

  var el = {
    screens: {
      join: $('#screen-join'), connect: $('#screen-connect'), lobby: $('#screen-lobby'),
      question: $('#screen-question'), reveal: $('#screen-reveal'), final: $('#screen-final')
    },
    joinDemoNote: $('#joinDemoNote'), joinCodeRow: $('#joinCodeRow'), joinCode: $('#joinCode'),
    nick: $('#nickInput'), avatarGrid: $('#avatarGrid'), joinBtn: $('#joinBtn'), joinMsg: $('#joinMsg'),
    connectSpin: $('#connectSpin'), connectTitle: $('#connectTitle'), connectText: $('#connectText'),
    connectErrBox: $('#connectErrBox'), connectErrText: $('#connectErrText'),
    reconnectBtn: $('#reconnectBtn'), backBtn: $('#backBtn'),
    lobbyMe: $('#lobbyMe'), lobbyCount: $('#lobbyCount'),
    qChip: $('#qChip'), qCat: $('#qCat'), qText: $('#qText'),
    qTimer: $('#qTimer'), qTimerNum: $('#qTimerNum'), qTimerBar: $('#qTimerBar'),
    choices: $('#choices'), items: $('#items'),
    itemFreeze: $('#itemFreeze'), itemFog: $('#itemFog'),
    fogOverlay: $('#fogOverlay'), fogCount: $('#fogCount'),
    freezeOverlay: $('#freezeOverlay'), freezeFrom: $('#freezeFrom'), freezeCount: $('#freezeCount'),
    submittedRibbon: $('#submittedRibbon'),
    rChip: $('#rChip'), rCat: $('#rCat'), rHero: $('#rHero'), rHeroPoints: $('#rHeroPoints'), rHeroSub: $('#rHeroSub'),
    rAnswer: $('#rAnswer'), rExplain: $('#rExplain'), rMeRank: $('#rMeRank'), rMeScore: $('#rMeScore'),
    rRanking: $('#rRanking'),
    fMe: $('#fMe'), fRanking: $('#fRanking'),
    sheetBackdrop: $('#sheetBackdrop'), sheetTitle: $('#sheetTitle'), sheetList: $('#sheetList'), sheetCancel: $('#sheetCancel'),
    discBanner: $('#discBanner'), discRetry: $('#discRetry'),
    toast: $('#toast')
  };

  // ---------------- 상태 ----------------
  var roomCode = '';
  var me = { pid: '', nick: '', avatar: QS.AVATARS[0] };
  var selectedAvatar = QS.AVATARS[0];
  var phase = 'join';
  var curQ = null;            // { index,total,category,question,options,limitMs,deadline }
  var answered = false;
  var myChoice = null;
  var used = { freeze: false, fog: false };
  var players = [];
  var timeUp = false;
  var pendingItemKind = null;
  var sheetKind = null;

  // 연결 상태(link)·토픽·send 등은 아래 '연결' 섹션에서 선언한다.

  var timerRaf = 0, effectRaf = 0, toastTimer = 0, ackTimer = 0;
  var freezeEndAt = 0, fogEndAt = 0;

  // ---------------- 화면 전환 ----------------
  function showScreen(name) {
    phase = name;
    Object.keys(el.screens).forEach(function (k) {
      el.screens[k].classList.toggle('hidden', k !== name);
    });
  }

  function clearTimers() {
    if (timerRaf) { cancelAnimationFrame(timerRaf); timerRaf = 0; }
  }

  function toast(text, ms) {
    el.toast.textContent = text;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove('show'); }, ms || 2200);
  }

  // ---------------- 입장 화면 ----------------
  function buildAvatarGrid() {
    el.avatarGrid.innerHTML = '';
    QS.AVATARS.forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'avatar-btn';
      b.textContent = a;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', '아바타 ' + a);
      b.addEventListener('click', function () { selectAvatar(a); });
      el.avatarGrid.appendChild(b);
    });
    selectAvatar(selectedAvatar);
  }

  function selectAvatar(a) {
    selectedAvatar = QS.cleanAvatar(a);
    Array.prototype.forEach.call(el.avatarGrid.children, function (b) {
      var on = b.textContent === selectedAvatar;
      b.classList.toggle('sel', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  function init() {
    send = guestSend;
    buildAvatarGrid();
    if (DEMO) {
      roomCode = 'DEMO';
      el.joinCodeRow.classList.add('hidden');
      el.joinDemoNote.classList.remove('hidden');
    } else {
      roomCode = QS.normalizeCode(params.get('room') || '');
      if (roomCode) el.joinCode.value = roomCode;
      el.joinCode.addEventListener('input', function () {
        el.joinCode.value = el.joinCode.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      });
      el.joinCode.addEventListener('keydown', function (e) { if (e.key === 'Enter') onJoin(); });
    }
    try {
      var sn = localStorage.getItem('qs-nick');
      if (sn) el.nick.value = sn;
      var sa = localStorage.getItem('qs-avatar');
      if (sa && QS.AVATARS.indexOf(sa) >= 0) selectAvatar(sa);
    } catch (e) {}

    el.nick.addEventListener('keydown', function (e) { if (e.key === 'Enter') onJoin(); });
    el.joinBtn.addEventListener('click', onJoin);
    el.reconnectBtn.addEventListener('click', function () { showScreen('connect'); setBusy(); connect(); });
    el.backBtn.addEventListener('click', function () { cleanupNet(); showScreen('join'); });
    el.discRetry.addEventListener('click', function () { hideDisconnect(); connect(); });
    el.itemFreeze.addEventListener('click', function () { openSheet('freeze'); });
    el.itemFog.addEventListener('click', function () { openSheet('fog'); });
    el.sheetCancel.addEventListener('click', hideSheet);
    el.sheetBackdrop.addEventListener('click', function (e) { if (e.target === el.sheetBackdrop) hideSheet(); });

    // 폰이 잠겨 탭이 백그라운드로 가면 타이머·하트비트가 느려진다 → 다시 보이면 즉시 연결·하트비트 복구
    document.addEventListener('visibilitychange', function () {
      if (document.hidden || DEMO) return;
      if (!me.pid || !link.watch) return; // 입장 전이거나 연결 시도 중이 아님
      if (!link.open) {
        if (phase === 'connect') openBroker(link.idx);
        else connect();
      } else {
        sendPing();
      }
    });
    window.addEventListener('pagehide', function () {
      if (DEMO) return;
      try { if (link.open) relaySend({ t: 'bye', pid: me.pid }); } catch (e) {}
      try { if (link.client) link.client.end(); } catch (e2) {}
    });
  }

  function onJoin() {
    el.joinMsg.textContent = '';
    if (!DEMO) {
      roomCode = QS.normalizeCode(el.joinCode.value);
      if (roomCode.length !== 6) { el.joinMsg.textContent = 'TV 화면에 있는 6자리 방 코드를 확인해 주세요.'; el.joinCode.focus(); return; }
    }
    var rawNick = el.nick.value.trim();
    if (!rawNick) { el.joinMsg.textContent = '닉네임을 입력해 주세요.'; el.nick.focus(); return; }

    me.nick = QS.cleanNick(rawNick);
    me.avatar = selectedAvatar;
    try { localStorage.setItem('qs-nick', me.nick); localStorage.setItem('qs-avatar', me.avatar); } catch (e) {}

    var key = 'qs-pid-' + (DEMO ? 'demo' : roomCode);
    var pid = '';
    try { pid = sessionStorage.getItem(key) || ''; } catch (e) {}
    if (!pid) { pid = QS.uid('p'); try { sessionStorage.setItem(key, pid); } catch (e) {} }
    me.pid = pid;
    topics = QS.topics(roomCode);
    if (params.has('debug')) window.__qsLink = link; // 연결 점검용(?debug=1일 때만)

    showScreen('connect');
    setBusy();
    connect();
  }

  // ---------------- 연결 (WSS 중계 · MQTT over WebSocket) ----------------
  function setBusy() {
    el.connectSpin.classList.remove('hidden');
    el.connectErrBox.classList.add('hidden');
    el.connectTitle.classList.remove('hidden');
    el.connectTitle.textContent = 'TV에 연결하는 중…';
    el.connectText.classList.remove('hidden');
    el.connectText.textContent = '잠시만 기다려 주세요';
  }

  // link: 중계 브로커 연결 상태
  //  searching = true  : TV의 응답(lobby/question/reveal/final)을 기다리는 중 → 1.4초 간격 hello 재시도
  //  searching = false : TV 하트비트(hb)를 받고 있는 '연결됨' 상태
  var link = {
    client: null, gen: 0, idx: 0, open: false, openAt: 0, startAt: 0,
    searching: false, hostAt: 0, deadline: 0, hello: 0, watch: 0, ping: 0,
    lastStateSeq: 0
  };
  var topics = null;
  var send = function () {};
  var demoListenersReady = false;

  function connectFailed(msg) {
    cleanupNet();
    el.connectSpin.classList.add('hidden');
    el.connectTitle.textContent = '연결하지 못했어요';
    el.connectText.textContent = '';
    el.connectErrText.textContent = msg || '알 수 없는 오류가 발생했어요.';
    el.connectErrBox.classList.remove('hidden');
  }

  function cleanupNet() {
    link.gen++;
    clearTimeout(link.deadline); link.deadline = 0;
    clearTimeout(link.hello); link.hello = 0;
    clearInterval(link.watch); link.watch = 0;
    clearInterval(link.ping); link.ping = 0;
    if (link.client) { try { link.client.end(); } catch (e) {} link.client = null; }
    link.open = false;
    link.searching = false;
  }

  function relaySend(msg) {
    if (!link.client || !link.open) return false;
    return link.client.publish(topics.toHost, QS.pack(msg));
  }

  // 폰 → TV 메시지에는 항상 pid를 싣는다. (데모 모드에서는 iframe postMessage)
  function guestSend(msg) {
    msg.pid = me.pid;
    if (DEMO) {
      try { window.parent.postMessage({ source: 'qs-guest', msg: msg }, '*'); } catch (e) {}
      return true;
    }
    return relaySend(msg);
  }

  function sendHelloNow() {
    if (!link.open) return;
    relaySend({ t: 'hello', pid: me.pid, nick: me.nick, avatar: me.avatar });
  }

  // TV의 상태 응답이 올 때까지 1.4초 간격으로 hello를 다시 보낸다(최대 12초는 connect의 deadline이 관리).
  function helloLoop() {
    clearTimeout(link.hello); link.hello = 0;
    if (DEMO || !link.searching) return;
    sendHelloNow();
    link.hello = setTimeout(helloLoop, 1400);
  }

  // 폰 하트비트: TV가 '연결 중'인 폰을 살아 있는지 판단하는 신호(2.5초 간격)
  function sendPing() {
    if (DEMO || !link.open) return;
    relaySend({ t: 'ping', pid: me.pid, nick: me.nick, avatar: me.avatar });
  }

  function connect() {
    if (DEMO) { cleanupNet(); connectDemo(); return; }
    cleanupNet();
    hideDisconnect();
    link.lastStateSeq = 0;
    link.hostAt = 0;
    link.searching = true;
    link.deadline = setTimeout(function () {
      link.deadline = 0;
      if (link.searching && phase === 'connect') {
        connectFailed('TV 화면에 연결하지 못했어요. 방 코드와 인터넷 연결을 확인해 주세요.');
      }
    }, 12000);
    link.watch = setInterval(netWatch, 400);
    link.ping = setInterval(sendPing, 2500);
    openBroker(link.idx);
    helloLoop();
  }

  // 브로커 하나에 접속해 to-players · to-player/{pid} 를 구독한다.
  function openBroker(idx) {
    link.gen++;
    var g = link.gen;
    if (link.client) { try { link.client.end(); } catch (e) {} link.client = null; }
    link.open = false;
    link.openAt = 0;
    link.startAt = Date.now();
    link.idx = ((idx % QS.BROKERS.length) + QS.BROKERS.length) % QS.BROKERS.length;
    var b = QS.BROKERS[link.idx];
    var client = new QS.Mqtt({
      url: b.url, user: b.user, pass: b.pass,
      clientId: 'qs-p-' + String(me.pid || 'p').slice(-10) + '-' + QS.randId(4),
      keepalive: 30, connectTimeout: 5000,
      onConnect: function () {
        if (g !== link.gen) return;
        link.open = true;
        link.openAt = Date.now();
        client.subscribe(topics.toPlayers);
        client.subscribe(topics.toPlayer(me.pid));
        sendHelloNow(); // 연결되면 바로 hello — 응답이 없으면 helloLoop가 재시도
      },
      onMessage: function (topic, text) {
        if (g !== link.gen) return;
        onRelayMessage(topic, text);
      },
      onClose: function () {
        if (g !== link.gen) return;
        link.open = false;
        if (link.searching) return; // 아직 찾는 중이면 netWatch가 다음 브로커로 넘긴다
        // TV와 연결돼 있던 중 끊김 → 배너를 띄우고 같은 브로커로 자동 재연결
        showDisconnect();
        link.searching = true;
        link.hostAt = 0;
        openBroker(link.idx);
        helloLoop();
      }
    });
    link.client = client;
    client.connect();
  }

  function nextBroker() { openBroker(link.idx + 1); }

  // 400ms 마다: 브로커 연결 실패·TV 무응답이면 다음 브로커로, TV 하트비트가 끊기면 다시 찾기
  function netWatch() {
    if (DEMO) return;
    var now = Date.now();
    if (link.searching) {
      if (link.open) {
        if (now - link.openAt > 4000) nextBroker();     // 브로커는 붙었는데 TV 응답이 없음 → 다른 브로커
      } else if (now - link.startAt > 5500) {
        nextBroker();                                    // 연결 자체가 안 됨 → 다른 브로커
      }
      return;
    }
    if (!link.open) {
      showDisconnect();
      link.searching = true;
      openBroker(link.idx);
      helloLoop();
      return;
    }
    if (link.hostAt && now - link.hostAt > 7000) {
      // TV 하트비트가 7초 넘게 끊김 → TV가 다른 브로커로 옮겼거나 꺼짐
      showDisconnect();
      link.searching = true;
      link.hostAt = 0;
      nextBroker();
      helloLoop();
    }
  }

  // TV(호스트)가 보낸 메시지: 하트비트·순서 보호 후 공통 처리로 넘긴다.
  function onRelayMessage(topic, text) {
    var msg = QS.unpack(text);
    if (!msg || !msg.t) return;
    link.hostAt = Date.now();
    if (msg.t === 'hb') { hideDisconnect(); return; }
    var isState = (msg.t === 'lobby' || msg.t === 'question' || msg.t === 'reveal' || msg.t === 'final');
    if (isState) {
      // 브로커가 토픽 간 순서를 바꿔 보내도(예: TBMQ) 오래된 상태로 되돌아가지 않게 일련번호(_s)로 막는다
      if (typeof msg._s === 'number') {
        if (msg._s < link.lastStateSeq) return;
        link.lastStateSeq = msg._s;
      }
      link.searching = false;
      clearTimeout(link.hello); link.hello = 0;
      clearTimeout(link.deadline); link.deadline = 0;
    }
    handleHostMessage(msg);
  }

  function connectDemo() {
    if (!demoListenersReady) {
      window.addEventListener('message', function (e) {
        var d = e.data;
        if (!d || d.source !== 'qs-host') return;
        if (d.msg) handleHostMessage(d.msg);
      });
      demoListenersReady = true;
    }
    send = guestSend;
    try {
      window.parent.postMessage({ source: 'qs-guest', hello: { pid: me.pid, nick: me.nick, avatar: me.avatar } }, '*');
    } catch (e) {}
    clearTimeout(link.deadline);
    link.deadline = setTimeout(function () {
      link.deadline = 0;
      if (phase === 'connect') connectFailed('TV 화면과 연결하지 못했어요. TV 화면의 데모 버튼으로 다시 열어 주세요.');
    }, 6000);
  }

  function showDisconnect() { if (!DEMO) el.discBanner.classList.remove('hidden'); }
  function hideDisconnect() { el.discBanner.classList.add('hidden'); }

  // ---------------- TV(호스트) 메시지 처리 ----------------
  function handleHostMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    hideDisconnect();
    switch (msg.t) {
      case 'lobby':
        players = msg.players || [];
        showLobby();
        break;
      case 'question':
        players = msg.players || players;
        showQuestion(msg);
        break;
      case 'reveal':
        players = msg.players || players;
        showReveal(msg);
        break;
      case 'final':
        showFinal(msg);
        break;
      case 'effect':
        applyEffect(msg);
        break;
      case 'itemUsedAck':
        onItemAck(msg);
        break;
      case 'itemReject':
        onItemReject(msg);
        break;
      case 'item':
        onItemBroadcast(msg);
        break;
      case 'answerResult':
        answerAckPending = false;
        clearTimeout(answerRetryTimer);
        if (msg.ok === false) {
          toast((msg.reason === 'late' || msg.reason === 'timeout') ? '⏰ 시간이 끝나 제출되지 않았어요!' : '제출하지 못했어요 😥');
        }
        break;
      case 'answerAck':
        answerAckPending = false;
        clearTimeout(answerRetryTimer);
        break;
      case 'full':
        connectFailed(msg.reason || '방이 가득 찼어요.');
        break;
      case 'answered':
      default:
        break;
    }
  }

  // ---------------- 대기실 ----------------
  function showLobby() {
    clearTimers(); clearEffects(); hideSheet();
    answered = false; myChoice = null; curQ = null; timeUp = false;
    pendingItemKind = null; itemReq = null;
    answerAckPending = false; clearTimeout(answerRetryTimer);
    used = { freeze: false, fog: false };
    showScreen('lobby');
    el.lobbyMe.innerHTML = '<span class="mc-av">' + QS.esc(me.avatar) + '</span><span>' + QS.esc(me.nick) + '</span>';
    var active = (players || []).filter(function (p) { return p.connected; }).length;
    el.lobbyCount.textContent = active ? '현재 ' + active + '명이 대기 중이에요' : '';
  }

  // ---------------- 문제 화면 ----------------
  function showQuestion(q) {
    clearTimers(); clearEffects(); hideSheet();
    answerAckPending = false; clearTimeout(answerRetryTimer); itemReq = null;
    showScreen('question');

    curQ = {
      index: q.index, total: q.total, category: q.category,
      question: q.question, options: q.options, limitMs: q.limitMs
    };
    var rem = (typeof q.remainingMs === 'number') ? q.remainingMs : q.limitMs;
    curQ.deadline = performance.now() + rem;
    timeUp = false;
    answered = !!(q.you && q.you.answered);
    myChoice = (q.you && typeof q.you.choice === 'number') ? q.you.choice : null;
    if (q.you && q.you.used) used = { freeze: !!q.you.used.freeze, fog: !!q.you.used.fog };

    el.qChip.textContent = '문제 ' + (q.index + 1) + ' / ' + q.total;
    el.qCat.textContent = q.category;
    el.qText.textContent = q.question;

    el.choices.className = 'choices';
    el.choices.innerHTML = '';
    q.options.forEach(function (opt, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice c' + i;
      b.innerHTML = '<span class="letter">' + QS.LETTERS[i] + '</span><span class="ctext">' + QS.esc(opt) + '</span>';
      b.addEventListener('click', function () { onChoose(i); });
      el.choices.appendChild(b);
    });

    if (answered) markAnswered(myChoice);
    else el.submittedRibbon.classList.add('hidden');

    updateItems();
    startPhoneTimer();
  }

  function startPhoneTimer() {
    cancelAnimationFrame(timerRaf);
    var tick = function () {
      if (!curQ) return;
      var remaining = Math.max(0, curQ.deadline - performance.now());
      var ratio = Math.max(0, Math.min(1, remaining / curQ.limitMs));
      el.qTimerBar.style.transform = 'scaleX(' + ratio + ')';
      el.qTimerNum.textContent = Math.ceil(remaining / 1000);
      el.qTimer.classList.toggle('warn', ratio <= 0.25);
      if (remaining > 16) { timerRaf = requestAnimationFrame(tick); }
      else if (!timeUp) { timeUp = true; onTimeUp(); }
    };
    tick();
  }

  function onTimeUp() {
    if (phase !== 'question') return;
    if (!answered) {
      el.qTimerNum.textContent = '0';
      el.choices.classList.add('timeup');
      toast('⏰ 시간 종료!');
    }
  }

  function onChoose(i) {
    if (phase !== 'question' || !curQ || answered || timeUp) return;
    if (performance.now() < freezeEndAt) return; // 얼었어요
    answered = true;
    myChoice = i;
    markAnswered(i);
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) {}
    answerAckPending = true;
    answerRetry = 0;
    sendAnswerReq();
  }

  // 답안 전송: TV의 answerAck(또는 answerResult)가 올 때까지 1.1초 간격으로 최대 3번 보낸다.
  // (공개 MQTT 브로커 QoS 0에서 드물게 유실되는 경우를 앱 층에서 메운다. TV는 중복 답안을 정상 접수로 회신)
  var answerAckPending = false, answerRetry = 0, answerRetryTimer = 0, answerQIndex = -1;

  function sendAnswerReq() {
    if (!answerAckPending || !curQ || phase !== 'question') return;
    answerQIndex = curQ.index;
    send({ t: 'answer', qIndex: curQ.index, choice: myChoice });
    clearTimeout(answerRetryTimer);
    answerRetryTimer = setTimeout(function () {
      if (!answerAckPending || phase !== 'question' || !curQ || curQ.index !== answerQIndex) return;
      answerRetry++;
      if (answerRetry >= 3) { answerAckPending = false; return; }
      sendAnswerReq();
    }, 1100);
  }

  function markAnswered(i) {
    el.choices.classList.add('answered');
    Array.prototype.forEach.call(el.choices.children, function (b, k) {
      b.classList.toggle('selected', k === i);
      b.classList.toggle('dim', k !== i);
    });
    if (i == null) { el.submittedRibbon.classList.add('hidden'); return; }
    el.submittedRibbon.textContent = '✅ 제출 완료! 정답 공개를 기다리는 중…';
    el.submittedRibbon.classList.remove('hidden');
  }

  // ---------------- 방해 아이템 ----------------
  function renderItemBtn(btn, kind, icon, label) {
    var isUsed = !!used[kind];
    btn.disabled = isUsed || phase !== 'question' || pendingItemKind !== null;
    btn.classList.toggle('used', isUsed);
    btn.innerHTML = '<span class="it-ic">' + icon + '</span><span class="it-label">' + label + '</span>' +
      '<span class="it-cnt">' + (isUsed ? '사용함' : '1회') + '</span>';
  }

  function updateItems() {
    renderItemBtn(el.itemFreeze, 'freeze', '❄️', '얼리기 3초');
    renderItemBtn(el.itemFog, 'fog', '🌫️', '안개 4초');
  }

  function openSheet(kind) {
    if (phase !== 'question' || used[kind] || pendingItemKind) return;
    if (performance.now() < freezeEndAt) return;
    var others = (players || []).filter(function (p) { return p.pid !== me.pid && p.connected !== false; });
    if (!others.length) { toast('함께하는 친구가 없어 쏠 수 없어요 😅'); return; }
    sheetKind = kind;
    el.sheetTitle.textContent = kind === 'freeze' ? '❄️ 누구를 얼릴까요? (3초 정지)' : '🌫️ 누구에게 안개를 뿌릴까요? (4초 가림)';
    el.sheetList.innerHTML = '';
    others.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sheet-item';
      b.innerHTML = '<span class="si-av">' + QS.esc(p.avatar) + '</span><span class="si-nick">' + QS.esc(p.nick) + '</span><span class="si-go">발사!</span>';
      b.addEventListener('click', function () { fireItem(kind, p.pid); });
      el.sheetList.appendChild(b);
    });
    el.sheetBackdrop.classList.add('open');
    el.sheetBackdrop.setAttribute('aria-hidden', 'false');
  }

  function hideSheet() {
    el.sheetBackdrop.classList.remove('open');
    el.sheetBackdrop.setAttribute('aria-hidden', 'true');
    sheetKind = null;
  }

  // 아이템 요청: 고유 reqId를 붙여 보내고, 응답(itemUsedAck/itemReject)이 없으면 1.2초 간격으로 최대 3번 재전송.
  // TV는 같은 reqId가 다시 오면 이미 처리한 결과를 그대로 다시 보낸다.
  var itemReq = null;

  function fireItem(kind, targetPid) {
    hideSheet();
    if (used[kind] || pendingItemKind) return;
    pendingItemKind = kind;
    itemReq = { id: 'r' + Date.now().toString(36) + QS.randId(3), kind: kind, targetPid: targetPid, tries: 0 };
    updateItems();
    toast('🎯 발사 중…');
    sendItemReq();
  }

  function sendItemReq() {
    if (!itemReq) return;
    itemReq.tries++;
    send({ t: 'item', kind: itemReq.kind, targetPid: itemReq.targetPid, reqId: itemReq.id });
    clearTimeout(ackTimer);
    ackTimer = setTimeout(function () {
      if (!itemReq || pendingItemKind !== itemReq.kind) return;
      if (itemReq.tries < 3) { sendItemReq(); return; }
      itemReq = null; pendingItemKind = null; updateItems(); toast('응답이 없어요. 다시 눌러 주세요.');
    }, 1200);
  }

  function onItemAck(m) {
    clearTimeout(ackTimer);
    itemReq = null;
    pendingItemKind = null;
    used[m.kind] = true;
    updateItems();
    toast((m.kind === 'freeze' ? '🧊 ' : '🌫️ ') + (m.toNick || '상대') + '에게 명중!');
    try { if (navigator.vibrate) navigator.vibrate([30, 30]); } catch (e) {}
  }

  function onItemReject(m) {
    clearTimeout(ackTimer);
    itemReq = null;
    pendingItemKind = null;
    updateItems();
    toast(m.reason || '지금은 쓸 수 없어요');
  }

  function onItemBroadcast(m) {
    if (m.fromPid === me.pid || m.toPid === me.pid) return;
    toast((m.kind === 'freeze' ? '❄️ ' : '🌫️ ') + m.fromNick + ' → ' + m.toNick, 1800);
  }

  // ---------------- 효과(얼리기 / 안개) ----------------
  function applyEffect(m) {
    if (phase !== 'question' || !curQ) return;
    var dur = m.durationMs || (m.kind === 'freeze' ? QS.FREEZE_MS : QS.FOG_MS);
    var endAt = performance.now() + dur;
    if (m.kind === 'freeze') {
      freezeEndAt = Math.max(freezeEndAt, endAt);
      el.freezeFrom.textContent = (m.fromNick || '누군가') + '의 얼리기!';
      el.freezeOverlay.classList.remove('hidden');
      toast('🧊 ' + (m.fromNick || '누군가') + '가 나를 얼렸어요!');
    } else if (m.kind === 'fog') {
      fogEndAt = Math.max(fogEndAt, endAt);
      el.fogOverlay.classList.remove('hidden');
      toast('🌫️ ' + (m.fromNick || '누군가') + '가 안개를 뿌렸어요!');
    } else return;
    try { if (navigator.vibrate) navigator.vibrate([30, 40, 30]); } catch (e) {}
    runEffectLoop();
  }

  function runEffectLoop() {
    cancelAnimationFrame(effectRaf);
    var tick = function () {
      var now = performance.now();
      var fRem = freezeEndAt - now;
      if (fRem > 0) {
        el.freezeOverlay.classList.remove('hidden');
        el.freezeCount.textContent = Math.ceil(fRem / 1000);
        el.choices.classList.add('frozen');
        el.items.classList.add('frozen');
      } else if (!el.freezeOverlay.classList.contains('hidden')) {
        el.freezeOverlay.classList.add('hidden');
        el.choices.classList.remove('frozen');
        el.items.classList.remove('frozen');
      }
      var gRem = fogEndAt - now;
      if (gRem > 0) {
        el.fogOverlay.classList.remove('hidden');
        el.fogCount.textContent = Math.ceil(gRem / 1000);
      } else if (!el.fogOverlay.classList.contains('hidden')) {
        el.fogOverlay.classList.add('hidden');
      }
      if (fRem > 0 || gRem > 0) effectRaf = requestAnimationFrame(tick);
      else effectRaf = 0;
    };
    tick();
  }

  function clearEffects() {
    cancelAnimationFrame(effectRaf); effectRaf = 0;
    freezeEndAt = 0; fogEndAt = 0;
    el.freezeOverlay.classList.add('hidden');
    el.fogOverlay.classList.add('hidden');
    el.choices.classList.remove('frozen');
    el.items.classList.remove('frozen');
    el.submittedRibbon.classList.add('hidden');
  }

  // ---------------- 정답 공개 ----------------
  function showReveal(r) {
    clearTimers(); clearEffects(); hideSheet();
    answerAckPending = false; clearTimeout(answerRetryTimer); itemReq = null; pendingItemKind = null;
    showScreen('reveal');

    var myRes = null;
    (r.results || []).forEach(function (x) { if (x.pid === me.pid) myRes = x; });
    var myRank = null;
    (r.ranking || []).forEach(function (x) { if (x.pid === me.pid) myRank = x; });

    el.rChip.textContent = '문제 ' + (r.index + 1) + ' / ' + r.total;
    el.rCat.textContent = r.category || (curQ ? curQ.category : '');

    if (myRes && myRes.correct) {
      el.rHero.textContent = '🎉 정답!';
      el.rHero.className = 'r-hero good';
      el.rHeroPoints.textContent = '+' + QS.fmt(myRes.gained) + '점';
      el.rHeroPoints.classList.remove('zero');
      el.rHeroSub.textContent = '빠르게 맞힐수록 점수가 커져요!';
    } else {
      var missed = !myRes || myRes.choice == null;
      el.rHero.textContent = missed ? '⏰ 시간 초과!' : '😢 아쉬워요';
      el.rHero.className = 'r-hero bad';
      el.rHeroPoints.textContent = '+0점';
      el.rHeroPoints.classList.add('zero');
      el.rHeroSub.textContent = missed ? '다음 문제는 꼭 눌러요!' : '다음엔 맞혀 봐요!';
    }

    el.rAnswer.innerHTML = '<span class="ra-letter c' + r.answer + '">' + QS.LETTERS[r.answer] + '</span>' +
      '<span class="ra-text">' + QS.esc(r.optionText) + '</span>';
    el.rExplain.textContent = r.explanation || '';

    el.rMeRank.textContent = (myRank ? myRank.rank : '-') + '위';
    el.rMeScore.textContent = QS.fmt(myRank ? myRank.score : (myRes ? myRes.score : 0)) + '점';
    el.rRanking.innerHTML = (r.ranking || []).slice(0, 8).map(function (p) {
      return QS.rankRowHtml(p, p.pid === me.pid);
    }).join('');

    answered = false; myChoice = null; timeUp = false; curQ = null;
  }

  // ---------------- 최종 결과 ----------------
  function showFinal(f) {
    clearTimers(); clearEffects(); hideSheet();
    answerAckPending = false; clearTimeout(answerRetryTimer); itemReq = null; pendingItemKind = null;
    showScreen('final');
    var rk = f.ranking || [];
    var myRank = null;
    rk.forEach(function (x) { if (x.pid === me.pid) myRank = x; });
    var rank = myRank ? myRank.rank : '-';
    var head = rank === 1 ? '🏆 우승!' : (rank <= 3 ? '🎉 ' + rank + '위!' : rank + '위');
    el.fMe.innerHTML = '<div class="fm-rank">' + head + '</div>' +
      '<div class="fm-sub">' + QS.esc(me.avatar) + ' ' + QS.esc(me.nick) + ' · ' + QS.fmt(myRank ? myRank.score : 0) + '점</div>';
    el.fRanking.innerHTML = rk.map(function (p) { return QS.rankRowHtml(p, p.pid === me.pid); }).join('');
  }

  init();
})();
