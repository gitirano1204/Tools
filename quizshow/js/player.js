/* 우리집 퀴즈쇼 v3 - 폰 버저 (개인 선택 + 방장 폰 제어 + 스톱 미니게임 + 룰렛 + 셔플 폭탄) */
(function () {
  'use strict';
  var QS = window.QS;
  function $(s) { return document.querySelector(s); }
  var params = new URLSearchParams(location.search);
  var DEMO = params.has('demo');

  var el = {
    screens: {
      join: $('#screen-join'), connect: $('#screen-connect'), lobby: $('#screen-lobby'),
      board: $('#screen-board'), question: $('#screen-question'), reveal: $('#screen-reveal'),
      stop: $('#screen-stop'), roulette: $('#screen-roulette'), final: $('#screen-final')
    },
    joinDemoNote: $('#joinDemoNote'), joinCodeRow: $('#joinCodeRow'), joinCode: $('#joinCode'),
    nick: $('#nickInput'), avatarGrid: $('#avatarGrid'), joinBtn: $('#joinBtn'), joinMsg: $('#joinMsg'),
    connectSpin: $('#connectSpin'), connectTitle: $('#connectTitle'), connectText: $('#connectText'),
    connectErrBox: $('#connectErrBox'), connectErrText: $('#connectErrText'),
    reconnectBtn: $('#reconnectBtn'), backBtn: $('#backBtn'),
    lobbyEmoji: $('#lobbyEmoji'), lobbyTitle: $('#lobbyTitle'), lobbySub: $('#lobbySub'),
    lobbyMe: $('#lobbyMe'), lobbyCount: $('#lobbyCount'),
    lobbyAvatarBtn: $('#lobbyAvatarBtn'), lobbyAvatarPick: $('#lobbyAvatarPick'), lobbyAvatarGrid: $('#lobbyAvatarGrid'),
    hostPanel: $('#hostPanel'), guestPanel: $('#guestPanel'), hostStartBtn: $('#hostStartBtn'),
    hpClassicRow: $('#hpClassicRow'), hpCustomBox: $('#hpCustomBox'), hpPresets: $('#hpPresets'), hpCats: $('#hpCats'),
    hpStyleBoard: $('#hpStyleBoard'), hpStyleClassic: $('#hpStyleClassic'), hpCustomCountRow: $('#hpCustomCountRow'), hpDesc: $('#hpDesc'),
    bRoundChip: $('#bRoundChip'), bEmoji: $('#bEmoji'), bTitle: $('#bTitle'), bSub: $('#bSub'),
    bPickTimer: $('#bPickTimer'), pickBar: $('#pickBar'), pickSec: $('#pickSec'),
    pickOptions: $('#pickOptions'), pickConfirm: $('#pickConfirm'), bPickerNote: $('#bPickerNote'),
    qChip: $('#qChip'), qMultBadge: $('#qMultBadge'), qCat: $('#qCat'), qText: $('#qText'),
    qFigureNote: $('#qFigureNote'), doubleBadge: $('#doubleBadge'), hintBadge: $('#hintBadge'), shuffleBadge: $('#shuffleBadge'),
    qTimer: $('#qTimer'), qTimerNum: $('#qTimerNum'), qTimerBar: $('#qTimerBar'),
    choices: $('#choices'), items: $('#items'), itemNotice: $('#itemNotice'),
    itemFreeze: $('#itemFreeze'), itemFog: $('#itemFog'), itemDouble: $('#itemDouble'), itemFifty: $('#itemFifty'), itemShuffle: $('#itemShuffle'),
    fogOverlay: $('#fogOverlay'), fogCount: $('#fogCount'),
    freezeOverlay: $('#freezeOverlay'), freezeFrom: $('#freezeFrom'), freezeCount: $('#freezeCount'),
    submittedRibbon: $('#submittedRibbon'),
    rChip: $('#rChip'), rCat: $('#rCat'), rHero: $('#rHero'), rHeroPoints: $('#rHeroPoints'), rHeroSub: $('#rHeroSub'),
    rAnswer: $('#rAnswer'), rExplain: $('#rExplain'), rMeRank: $('#rMeRank'), rMeScore: $('#rMeScore'),
    rRanking: $('#rRanking'), hostNextBtn: $('#hostNextBtn'),
    stopBigClock: $('#stopBigClock'), stopBtn: $('#stopBtn'), stopNote: $('#stopNote'), stopResultList: $('#stopResultList'),
    roulettePhoneTitle: $('#roulettePhoneTitle'), roulettePhoneSub: $('#roulettePhoneSub'),
    roulettePhoneGrid: $('#roulettePhoneGrid'), rouletteSpinBtn: $('#rouletteSpinBtn'),
    roulettePhoneResult: $('#roulettePhoneResult'), roulettePhoneNote: $('#roulettePhoneNote'),
    fMe: $('#fMe'), fRanking: $('#fRanking'), hostRestartBtn: $('#hostRestartBtn'), finalGuestNote: $('#finalGuestNote'), finalHint: $('#finalHint'),
    sheetBackdrop: $('#sheetBackdrop'), sheetTitle: $('#sheetTitle'), sheetList: $('#sheetList'), sheetCancel: $('#sheetCancel'),
    discBanner: $('#discBanner'), discRetry: $('#discRetry'),
    toast: $('#toast')
  };

  // ---------------- 상태 ----------------
  var roomCode = '';
  var me = { pid: '', nick: '', avatar: QS.AVATARS[0] };
  var selectedAvatar = QS.AVATARS[0];
  var phase = 'join';
  var curQ = null;
  var answered = false;
  var myChoice = null;
  var used = { freeze: false, fog: false, double: false, fifty: false, shuffle: false };
  var doubleActive = false;
  var fiftyRemoved = null;
  var hintRemoved = -1;
  var players = [];
  var timeUp = false;
  var pendingItemKind = null;
  var sheetKind = null;
  var pickSent = false;
  var pickHighlight = null;
  var pickCandidates = [];
  var pickDeadline = 0;
  var pickTotal = QS.PICK_MS;

  // v3: 방장·방 규칙 상태
  var hostPid = null;
  var cfg = { mode: 'board', count: 10, customStyle: 'board', customCount: 10, cats: null };
  var cfgInfo = { categories: [], counts: {}, presets: QS.PRESETS, customQCount: 0, customCat: QS.CUSTOMQ_CAT };

  // v3: 셔플 폭탄
  var choiceOrder = [0, 1, 2, 3];
  var shuffleUntil = 0;
  var shuffleTimer = 0;

  // v3: 스톱 미니게임 / 룰렛
  var stopStartAt = 0;
  var stopActive = false;
  var stopPressed = false;
  var stopTargetMs = QS.STOP_TARGET_MS;
  var rouletteOutcomes = [];
  var rouletteIndex = -1;
  var rouletteSpinTimer = 0;
  var rouletteIsSpinner = false;

  var timerRaf = 0, effectRaf = 0, toastTimer = 0, ackTimer = 0, pickRaf = 0, stopRaf = 0;
  var freezeEndAt = 0, fogEndAt = 0;

  function sfx(name) { try { if (QS.Audio) QS.Audio.sfx(name); } catch (e) {} }

  // ---------------- 화면 전환 ----------------
  function showScreen(name) {
    phase = name;
    Object.keys(el.screens).forEach(function (k) {
      el.screens[k].classList.toggle('hidden', k !== name);
    });
  }

  function clearTimers() {
    if (timerRaf) { cancelAnimationFrame(timerRaf); timerRaf = 0; }
    if (pickRaf) { cancelAnimationFrame(pickRaf); pickRaf = 0; }
    if (stopRaf) { cancelAnimationFrame(stopRaf); stopRaf = 0; }
    if (shuffleTimer) { clearInterval(shuffleTimer); shuffleTimer = 0; }
    if (rouletteSpinTimer) { clearTimeout(rouletteSpinTimer); rouletteSpinTimer = 0; }
  }

  function toast(text, ms) {
    el.toast.textContent = text;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove('show'); }, ms || 2200);
  }

  function isHost() { return !!me.pid && hostPid === me.pid; }
  function activePlayers() { return (players || []).filter(function (p) { return p.connected !== false; }); }

  // ---------------- 아바타 그리드 ----------------
  function fillAvatarGrid(box, current) {
    box.innerHTML = '';
    QS.AVATARS.forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'avatar-btn';
      b.setAttribute('data-avatar', a);
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-label', '포켓몬 아바타 ' + a);
      b.innerHTML = QS.avatarHtml(a);
      b.addEventListener('click', function () { onAvatarPick(a); });
      box.appendChild(b);
    });
    markAvatarGrid(box, current);
  }

  function markAvatarGrid(box, current) {
    Array.prototype.forEach.call(box.children, function (b) {
      var on = b.getAttribute('data-avatar') === current;
      b.classList.toggle('sel', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  function selectAvatar(a) {
    selectedAvatar = QS.cleanAvatar(a);
    markAvatarGrid(el.avatarGrid, selectedAvatar);
  }

  function onAvatarPick(a) {
    selectedAvatar = QS.cleanAvatar(a);
    markAvatarGrid(el.avatarGrid, selectedAvatar);
    if (phase === 'join') return;
    // v3: 대기실에서도 아바타 자유 변경
    if (phase === 'lobby') {
      markAvatarGrid(el.lobbyAvatarGrid, selectedAvatar);
      me.avatar = selectedAvatar;
      renderMeChip();
      send({ t: 'avatar', avatar: selectedAvatar });
      sfx('select');
      try { localStorage.setItem('qs-avatar', selectedAvatar); } catch (e) {}
    }
  }

  function renderMeChip() {
    el.lobbyMe.innerHTML = '<span class="mc-av">' + QS.avatarHtml(me.avatar) + '</span><span>' + QS.esc(me.nick) + '</span>';
  }

  function init() {
    send = guestSend;
    if (params.has('debug')) {
      window.__qsPlayer = {
        getCfg: function () { return { mode: cfg.mode, count: cfg.count, customStyle: cfg.customStyle, customCount: cfg.customCount, cats: cfg.cats ? cfg.cats.slice() : null }; },
        getHostPid: function () { return hostPid; },
        getPid: function () { return me.pid; }
      };
    }
    fillAvatarGrid(el.avatarGrid, selectedAvatar);
    fillAvatarGrid(el.lobbyAvatarGrid, selectedAvatar);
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
      if (sa && QS.AVATARS.indexOf(sa) >= 0) { selectAvatar(sa); markAvatarGrid(el.lobbyAvatarGrid, selectedAvatar); }
    } catch (e) {}

    el.nick.addEventListener('keydown', function (e) { if (e.key === 'Enter') onJoin(); });
    el.joinBtn.addEventListener('click', onJoin);
    el.reconnectBtn.addEventListener('click', function () { showScreen('connect'); setBusy(); connect(); });
    el.backBtn.addEventListener('click', function () { cleanupNet(); showScreen('join'); });
    el.discRetry.addEventListener('click', function () { hideDisconnect(); connect(); });
    el.itemFreeze.addEventListener('click', function () { openSheet('freeze'); });
    el.itemFog.addEventListener('click', function () { openSheet('fog'); });
    el.itemShuffle.addEventListener('click', function () { openSheet('shuffle'); });
    el.itemDouble.addEventListener('click', function () { fireItem('double', null); });
    el.itemFifty.addEventListener('click', function () { fireItem('fifty', null); });
    el.sheetCancel.addEventListener('click', hideSheet);
    el.sheetBackdrop.addEventListener('click', function (e) { if (e.target === el.sheetBackdrop) hideSheet(); });

    // v3: 대기실 아바타 변경 토글
    el.lobbyAvatarBtn.addEventListener('click', function () {
      el.lobbyAvatarPick.classList.toggle('hidden');
      if (!el.lobbyAvatarPick.classList.contains('hidden')) {
        el.lobbyAvatarPick.scrollIntoView({ block: 'nearest' });
      }
    });

    // v3: 방장 폰 제어
    el.hostStartBtn.addEventListener('click', function () {
      if (el.hostStartBtn.disabled) return;
      sendHostCtl({ action: 'start' });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.hp-mode-btn'), function (b) {
      b.addEventListener('click', function () { sendHostCtl({ action: 'cfg', cfg: { mode: b.getAttribute('data-mode') } }); });
    });
    Array.prototype.forEach.call(el.hpClassicRow.querySelectorAll('.hp-count'), function (b) {
      b.addEventListener('click', function () {
        sendHostCtl({ action: 'cfg', cfg: { mode: 'classic', count: Number(b.getAttribute('data-count')) || 10 } });
      });
    });
    el.hpPresets.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== el.hpPresets && !(t.getAttribute && t.getAttribute('data-preset'))) t = t.parentNode;
      if (!t || !t.getAttribute) return;
      sendHostCtl({ action: 'cfg', cfg: { preset: t.getAttribute('data-preset') } });
      sfx('select');
    });
    el.hpCats.addEventListener('change', function (e) {
      var cb = e.target;
      if (!cb || !cb.getAttribute) return;
      var cat = cb.getAttribute('data-cat');
      if (!cat) return;
      // v3: 현재 체크박스 DOM 상태 전체를 읽어 보낸다(중간 lobbyCfg 유실에도 누적 반영)
      var all = cfgInfo.categories.slice();
      var boxes = el.hpCats.querySelectorAll('input[data-cat]');
      var cur = [];
      for (var i = 0; i < boxes.length; i++) if (boxes[i].checked) cur.push(boxes[i].getAttribute('data-cat'));
      if (!cur.length) { cur = all.slice(); cb.checked = true; toast('최소 1개 분야는 골라야 해요!', 1500); }
      cur = all.filter(function (c) { return cur.indexOf(c) >= 0; });
      sendHostCtl({ action: 'cfg', cfg: { cats: cur } });
    });
    el.hpStyleBoard.addEventListener('click', function () { sendHostCtl({ action: 'cfg', cfg: { customStyle: 'board' } }); });
    el.hpStyleClassic.addEventListener('click', function () { sendHostCtl({ action: 'cfg', cfg: { customStyle: 'classic' } }); });
    Array.prototype.forEach.call(el.hpCustomCountRow.querySelectorAll('.hp-count'), function (b) {
      b.addEventListener('click', function () {
        sendHostCtl({ action: 'cfg', cfg: { customStyle: 'classic', customCount: Number(b.getAttribute('data-ccount')) || 10 } });
      });
    });
    el.hostNextBtn.addEventListener('click', function () { sendHostCtl({ action: 'next' }); });
    el.hostRestartBtn.addEventListener('click', function () { sendHostCtl({ action: 'restart' }); });

    // v3: 꼴찌 분야 선택 확정
    el.pickConfirm.addEventListener('click', confirmPick);

    // v3: STOP / 룰렛
    el.stopBtn.addEventListener('click', onStopPress);
    el.rouletteSpinBtn.addEventListener('click', onRouletteSpin);

    document.addEventListener('visibilitychange', function () {
      if (document.hidden || DEMO) return;
      if (!me.pid || !link.watch) return;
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

  function sendHostCtl(payload) {
    payload.t = 'hostCtl';
    send(payload);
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
    if (params.has('debug')) window.__qsLink = link;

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

  function helloLoop() {
    clearTimeout(link.hello); link.hello = 0;
    if (DEMO || !link.searching) return;
    sendHelloNow();
    link.hello = setTimeout(helloLoop, 1400);
  }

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
        sendHelloNow();
      },
      onMessage: function (topic, text) {
        if (g !== link.gen) return;
        onRelayMessage(topic, text);
      },
      onClose: function () {
        if (g !== link.gen) return;
        link.open = false;
        if (link.searching) return;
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

  function netWatch() {
    if (DEMO) return;
    var now = Date.now();
    if (link.searching) {
      if (link.open) {
        if (now - link.openAt > 4000) nextBroker();
      } else if (now - link.startAt > 5500) {
        nextBroker();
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
      showDisconnect();
      link.searching = true;
      link.hostAt = 0;
      nextBroker();
      helloLoop();
    }
  }

  function onRelayMessage(topic, text) {
    var msg = QS.unpack(text);
    if (!msg || !msg.t) return;
    link.hostAt = Date.now();
    if (msg.t === 'hb') { hideDisconnect(); return; }
    var isState = (msg.t === 'lobby' || msg.t === 'lobbyCfg' || msg.t === 'question' || msg.t === 'reveal' || msg.t === 'final' ||
                   msg.t === 'pick' || msg.t === 'pickHi' || msg.t === 'board' ||
                   msg.t === 'stopStart' || msg.t === 'stopResult' || msg.t === 'roulette' || msg.t === 'rouletteResult');
    if (isState) {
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
    if (typeof msg.hostPid === 'string' || msg.hostPid === null) hostPid = msg.hostPid;
    switch (msg.t) {
      case 'lobby':
        players = msg.players || [];
        if (msg.cfg) cfg = msg.cfg;
        showLobby();
        break;
      case 'lobbyCfg':
        applyLobbyCfg(msg);
        break;
      case 'pick':
        showBoardPick(msg);
        break;
      case 'pickHi':
        onPickHiBroadcast(msg);
        break;
      case 'board':
        showBoardReady(msg);
        break;
      case 'pickReject':
        pickSent = false;
        setPickButtonsEnabled(true);
        if (el.pickConfirm) el.pickConfirm.disabled = !pickHighlight;
        toast(msg.reason || '지금은 고를 수 없어요. 다시 골라 주세요.');
        break;
      case 'question':
        players = msg.players || players;
        showQuestion(msg);
        break;
      case 'reveal':
        players = msg.players || players;
        showReveal(msg);
        break;
      case 'stopStart':
        players = msg.players || players;
        showStopStart(msg);
        break;
      case 'stopResult':
        showStopResult(msg);
        break;
      case 'roulette':
        players = msg.players || players;
        showRoulette(msg);
        break;
      case 'rouletteResult':
        showRouletteResult(msg);
        break;
      case 'rouletteReject':
        el.rouletteSpinBtn.disabled = false;
        toast(msg.reason || '지금은 돌릴 수 없어요.');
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
      case 'avatarAck':
        if (msg.ok === false) toast(msg.reason || '지금은 아바타를 바꿀 수 없어요.');
        break;
      case 'hostReject':
        toast(msg.reason || '방장만 바꿀 수 있어요.');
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
    clearTimers(); clearEffects(); hideSheet(); clearPick();
    answered = false; myChoice = null; curQ = null; timeUp = false;
    pendingItemKind = null; itemReq = null;
    answerAckPending = false; clearTimeout(answerRetryTimer);
    used = { freeze: false, fog: false, double: false, fifty: false, shuffle: false };
    doubleActive = false; fiftyRemoved = null; hintRemoved = -1;
    el.lobbyAvatarPick.classList.add('hidden');
    showScreen('lobby');
    renderMeChip();
    renderLobbyPanels();
  }

  function applyLobbyCfg(msg) {
    if (msg.cfg) cfg = msg.cfg;
    if (Array.isArray(msg.categories)) cfgInfo.categories = msg.categories.slice();
    if (msg.counts && typeof msg.counts === 'object') cfgInfo.counts = msg.counts;
    if (Array.isArray(msg.presets)) cfgInfo.presets = msg.presets;
    if (msg.customQCount != null) cfgInfo.customQCount = msg.customQCount;
    if (msg.customCat) cfgInfo.customCat = msg.customCat;
    if (msg.players) players = msg.players;
    if (phase === 'lobby') renderLobbyPanels();
    if (phase === 'final') renderFinalHostUI();
  }

  function renderLobbyPanels() {
    var host = isHost();
    var active = activePlayers().length;

    el.lobbyEmoji.textContent = host ? '👑' : '📺';
    el.lobbyTitle.textContent = host ? '방장 폰이에요!' : '대기 중…';
    el.lobbySub.textContent = host
      ? '아래에서 게임 모드와 분야를 고르고 게임을 시작하세요. (TV 리모컨 없이도 OK!)'
      : '방장(TV 또는 첫 입장 폰)이 게임을 시작하면 자동으로 넘어가요.';
    el.lobbyCount.textContent = active ? '현재 ' + active + '명 대기 중' : '';
    markAvatarGrid(el.lobbyAvatarGrid, selectedAvatar);

    el.hostPanel.classList.toggle('hidden', !host);
    el.guestPanel.classList.toggle('hidden', host);
    if (host) renderHostPanel();
  }

  function renderHostPanel() {
    var m = cfg.mode || 'board';
    Array.prototype.forEach.call(document.querySelectorAll('.hp-mode-btn'), function (b) {
      b.classList.toggle('sel', b.getAttribute('data-mode') === m);
    });
    el.hpClassicRow.classList.toggle('hidden', m !== 'classic');
    el.hpCustomBox.classList.toggle('hidden', m !== 'custom');
    Array.prototype.forEach.call(el.hpClassicRow.querySelectorAll('.hp-count'), function (b) {
      b.classList.toggle('sel', Number(b.getAttribute('data-count')) === (cfg.count || 10));
    });
    if (m === 'custom') {
      var cats = cfgInfo.categories || [];
      var all = cfg.cats === null || !cfg.cats;
      el.hpPresets.innerHTML = (cfgInfo.presets || QS.PRESETS).map(function (ps) {
        var on = false;
        if (all) on = !ps.cats;
        else if (ps.cats) {
          var f = ps.cats.filter(function (x) { return cats.indexOf(x) >= 0; });
          on = f.length > 0 && f.length === (cfg.cats || []).length && f.every(function (x) { return cfg.cats.indexOf(x) >= 0; });
        }
        return '<button type="button" class="hp-preset' + (on ? ' sel' : '') + '" data-preset="' + ps.id + '">' + ps.icon + ' ' + QS.esc(ps.name) + '</button>';
      }).join('');
      el.hpCats.innerHTML = cats.map(function (c) {
        var checked = all || (cfg.cats || []).indexOf(c) >= 0;
        var cnt = (cfgInfo.counts && cfgInfo.counts[c]) || 0;
        return '<label class="hp-cat' + (checked ? ' on' : '') + '"><input type="checkbox" data-cat="' + QS.esc(c) + '"' + (checked ? ' checked' : '') + '>' +
          '<span>' + QS.esc(c) + ' <small>' + cnt + '</small></span></label>';
      }).join('');
      el.hpStyleBoard.classList.toggle('sel', cfg.customStyle === 'board');
      el.hpStyleClassic.classList.toggle('sel', cfg.customStyle === 'classic');
      el.hpCustomCountRow.classList.toggle('hidden', cfg.customStyle !== 'classic');
      Array.prototype.forEach.call(el.hpCustomCountRow.querySelectorAll('.hp-count'), function (b) {
        b.classList.toggle('sel', Number(b.getAttribute('data-ccount')) === (cfg.customCount || 10));
      });
    }
    var n = cfg.cats ? cfg.cats.length : (cfgInfo.categories || []).length;
    if (m === 'board') el.hpDesc.textContent = '5라운드 보드 15문제 · 정답 100 / 찬스 ×2 200 / 파이널 ×3 300점 · R2 뒤 스톱 미니게임 · R4 뒤 하극상 룰렛';
    else if (m === 'classic') el.hpDesc.textContent = '클래식 ' + (cfg.count || 10) + '문제 · 정답 100점, 중간 ×2(200점), 마지막 ×3(300점) · 아이템 5종';
    else if (cfg.customStyle === 'classic') el.hpDesc.textContent = '커스텀 클래식 ' + (cfg.customCount || 10) + '문제 · 고른 ' + n + '분야에서 출제';
    else el.hpDesc.textContent = '커스텀 보드 15문제 · 고른 ' + n + '분야에서 R1~R5 출제';
    var active = activePlayers().length;
    el.hostStartBtn.disabled = active < 1;
  }

  // ---------------- 스테이지 보드: 꼴찌 분야 선택(20초 + 확정) / 라운드 이동 ----------------
  function clearPick() {
    if (pickRaf) { cancelAnimationFrame(pickRaf); pickRaf = 0; }
    pickSent = false;
    pickHighlight = null;
    pickCandidates = [];
    pickDeadline = 0;
  }

  function setPickButtonsEnabled(on) {
    Array.prototype.forEach.call(el.pickOptions.children, function (b) {
      b.disabled = !on;
    });
  }

  function showBoardPick(p) {
    clearTimers(); clearEffects(); hideSheet(); clearPick();
    showScreen('board');
    el.bRoundChip.textContent = 'R' + p.round + ' 입장 · ' + (p.roundInfo ? String(p.roundInfo.tag).replace(/^R\d+\s*/, '') : '');
    var isPicker = !!(p.picker && p.picker.pid === me.pid);
    pickCandidates = (p.candidates || []).slice();
    pickHighlight = p.highlight || null;
    el.bPickTimer.classList.add('hidden');
    el.bPickerNote.textContent = '';
    el.pickConfirm.classList.add('hidden');
    el.pickConfirm.disabled = true;
    el.pickConfirm.textContent = '✅ 확정!';
    if (isPicker) {
      el.bEmoji.textContent = '🎯';
      el.bTitle.textContent = '다음 분야를 골라요!';
      el.bSub.textContent = '20초 안에 고르세요! 하나를 누르면 하이라이트되고, 아래 「확정」 버튼을 눌러야 최종 결정돼요.';
      el.pickOptions.classList.remove('hidden');
      renderPickOptions();
      el.pickConfirm.classList.remove('hidden');
      el.pickConfirm.disabled = !pickHighlight;
      el.bPickTimer.classList.remove('hidden');
      var ms = p.ms || QS.PICK_MS;
      pickTotal = ms;
      var rem = (typeof p.deadline === 'number') ? (p.deadline - Date.now()) : ms;
      if (!(rem > 0) || rem > ms) rem = ms;
      pickDeadline = performance.now() + rem;
      sfx('pick');
      startPickCountdown();
    } else {
      el.bEmoji.textContent = '👀';
      el.bTitle.textContent = (p.picker ? p.picker.nick : '꼴찌') + '님이 분야를 고르는 중…';
      el.bSub.textContent = pickHighlight ? ('지금 \'' + pickHighlight + '\' 선택 중… 확정을 기다려요 (최대 20초)') : 'TV 화면을 보면서 기다려 주세요 (최대 20초)';
      el.pickOptions.classList.add('hidden');
      el.pickOptions.innerHTML = '';
      el.bPickTimer.classList.add('hidden');
    }
  }

  function renderPickOptions() {
    el.pickOptions.innerHTML = '';
    pickCandidates.forEach(function (cat) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pick-opt' + (pickHighlight === cat ? ' sel' : '');
      b.textContent = cat;
      b.disabled = pickSent;
      b.addEventListener('click', function () { onPickHighlight(cat); });
      el.pickOptions.appendChild(b);
    });
  }

  // v3: 후보를 누르면 '하이라이트'만 (확정 버튼을 따로 눌러야 최종 결정)
  function onPickHighlight(cat) {
    if (pickSent || phase !== 'board') return;
    pickHighlight = cat;
    renderPickOptions();
    el.pickConfirm.disabled = false;
    el.bPickerNote.textContent = '\'' + cat + '\' 선택됨 — 아래 「확정」 버튼을 눌러 주세요!';
    sfx('select');
    try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {}
    send({ t: 'pickHi', cat: cat });
  }

  function onPickHiBroadcast(m) {
    if (phase !== 'board' || !pickCandidates.length) return;
    pickHighlight = m.cat;
    var isPicker = (m.pickerPid === me.pid);
    if (isPicker) {
      renderPickOptions();
      el.pickConfirm.disabled = pickSent;
      el.bPickerNote.textContent = '\'' + m.cat + '\' 선택됨 — 「확정」 버튼을 눌러 주세요!';
    } else {
      el.bSub.textContent = '지금 \'' + m.cat + '\' 선택 중… 확정을 기다려요';
    }
  }

  function confirmPick() {
    if (pickSent || phase !== 'board' || !pickHighlight) return;
    pickSent = true;
    setPickButtonsEnabled(false);
    el.pickConfirm.disabled = true;
    el.pickConfirm.textContent = '✅ 확정됨!';
    el.bPickerNote.textContent = '✅ ' + pickHighlight + ' 확정! 곧 시작해요';
    sfx('pick');
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) {}
    send({ t: 'pick', cat: pickHighlight });
  }

  function startPickCountdown() {
    if (pickRaf) cancelAnimationFrame(pickRaf);
    var tick = function () {
      if (phase !== 'board') { pickRaf = 0; return; }
      var rem = Math.max(0, pickDeadline - performance.now());
      var ratio = Math.max(0, Math.min(1, rem / pickTotal));
      el.pickBar.style.transform = 'scaleX(' + ratio + ')';
      el.pickSec.textContent = Math.ceil(rem / 1000);
      if (rem > 20 && !pickSent) {
        pickRaf = requestAnimationFrame(tick);
      } else {
        pickRaf = 0;
        if (rem <= 20 && !pickSent) {
          el.bPickerNote.textContent = '⏰ 시간 종료! ' + (pickHighlight ? ('\'' + pickHighlight + '\'으로 자동 확정돼요…') : '랜덤으로 자동 선택돼요…');
          el.pickConfirm.disabled = true;
          setPickButtonsEnabled(false);
        }
      }
    };
    tick();
  }

  function showBoardReady(b) {
    clearTimers(); clearEffects(); hideSheet(); clearPick();
    showScreen('board');
    el.bRoundChip.textContent = 'R' + b.round + ' 시작 준비!';
    el.bEmoji.textContent = '🚀';
    el.bTitle.textContent = '분야: ' + b.category + (b.auto ? ' (자동 선택)' : '');
    el.bSub.textContent = '곧 문제가 시작돼요! TV 화면을 봐 주세요.';
    el.pickOptions.classList.add('hidden');
    el.pickOptions.innerHTML = '';
    el.pickConfirm.classList.add('hidden');
    el.bPickTimer.classList.add('hidden');
    el.bPickerNote.textContent = '';
  }

  // ---------------- 문제 화면 ----------------
  function showQuestion(q) {
    clearTimers(); clearEffects(); hideSheet(); clearPick();
    answerAckPending = false; clearTimeout(answerRetryTimer); itemReq = null;
    showScreen('question');

    curQ = {
      index: q.index, total: q.total, category: q.category,
      question: q.question, options: q.options, limitMs: q.limitMs,
      mode: q.mode || 'classic', round: q.round || 0, roundMult: q.roundMult || q.mult || 1,
      itemRound: q.itemRound !== false, inRoundNo: q.inRoundNo || (q.index + 1),
      inRoundOf: q.inRoundOf || q.total, hasFigure: !!q.hasFigure,
      hintRemove: (typeof q.hintRemove === 'number') ? q.hintRemove : -1
    };
    var rem = (typeof q.remainingMs === 'number') ? q.remainingMs : q.limitMs;
    curQ.deadline = performance.now() + rem;
    timeUp = false;
    answered = !!(q.you && q.you.answered);
    myChoice = (q.you && typeof q.you.choice === 'number') ? q.you.choice : null;
    doubleActive = !!(q.you && q.you.doubleActive);
    fiftyRemoved = (q.you && q.you.fiftyRemoved) ? q.you.fiftyRemoved.slice() : null;
    hintRemoved = curQ.hintRemove;
    if (q.you && q.you.used) {
      used = {
        freeze: !!q.you.used.freeze, fog: !!q.you.used.fog,
        double: !!q.you.used.double, fifty: !!q.you.used.fifty,
        shuffle: !!q.you.used.shuffle
      };
    } else {
      used = { freeze: false, fog: false, double: false, fifty: false, shuffle: false };
    }
    choiceOrder = [0, 1, 2, 3];

    el.qChip.textContent = (curQ.mode === 'board')
      ? ('R' + curQ.round + ' · ' + curQ.inRoundNo + '/' + curQ.inRoundOf)
      : ('문제 ' + (q.index + 1) + ' / ' + q.total);
    if (curQ.roundMult > 1) {
      el.qMultBadge.textContent = '×' + curQ.roundMult + '배';
      el.qMultBadge.classList.remove('hidden');
    } else {
      el.qMultBadge.classList.add('hidden');
    }
    el.qCat.textContent = q.category;
    el.qText.textContent = q.question;
    el.qFigureNote.classList.toggle('hidden', !curQ.hasFigure);
    el.hintBadge.classList.toggle('hidden', !(hintRemoved >= 0 && hintRemoved < 4));
    el.shuffleBadge.classList.add('hidden');

    renderChoices();
    if (answered) markAnswered(myChoice);
    else el.submittedRibbon.classList.add('hidden');

    updateDoubleBadge();
    updateItems();
    startPhoneTimer();
  }

  // v3: 셔플 폭탄으로 순서가 바뀌어도 각 보기의 번호/색/텍스트는 함께 이동한다
  function renderChoices() {
    if (!curQ) return;
    el.choices.className = 'choices';
    el.choices.innerHTML = '';
    choiceOrder.forEach(function (origIdx) {
      var opt = curQ.options[origIdx];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice c' + origIdx;
      b.setAttribute('data-idx', String(origIdx));
      b.innerHTML = '<span class="letter">' + QS.LETTERS[origIdx] + '</span><span class="ctext">' + QS.esc(opt) + '</span>';
      b.addEventListener('click', function () { onChoose(origIdx); });
      el.choices.appendChild(b);
    });
    applyBlocked();
    if (answered) {
      el.choices.classList.add('answered');
      Array.prototype.forEach.call(el.choices.children, function (bt) {
        var k = Number(bt.getAttribute('data-idx'));
        bt.classList.toggle('selected', k === myChoice);
        bt.classList.toggle('dim', k !== myChoice);
      });
    }
  }

  function applyBlocked() {
    var removed = (fiftyRemoved || []).slice();
    if (hintRemoved >= 0) removed.push(hintRemoved);
    if (!removed.length) return;
    Array.prototype.forEach.call(el.choices.children, function (b) {
      var k = Number(b.getAttribute('data-idx'));
      if (removed.indexOf(k) >= 0) {
        b.classList.add('removed');
        b.disabled = true;
      }
    });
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
    if (fiftyRemoved && fiftyRemoved.indexOf(i) >= 0) return; // 50:50으로 지운 오답
    if (hintRemoved === i) return; // 룰렛 힌트로 지운 오답
    answered = true;
    myChoice = i;
    stopShuffle();
    markAnswered(i);
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) {}
    answerAckPending = true;
    answerRetry = 0;
    sendAnswerReq();
  }

  var answerAckPending = false, answerRetry = 0, answerRetryTimer = 0, answerQIndex = -1;

  function sendAnswerReq() {
    if (!answerAckPending || !curQ || phase !== 'question') return;
    answerQIndex = curQ.index;
    send({ t: 'answer', qIndex: curQ.index, choice: myChoice });
    clearTimeout(answerRetryTimer);
    answerRetryTimer = setTimeout(function () {
      if (!answerAckPending || phase !== 'question' || !curQ || curQ.index !== answerQIndex) return;
      answerRetry++;
      if (answerRetry >= 8) { answerAckPending = false; return; }
      sendAnswerReq();
    }, 1100);
  }

  function markAnswered(i) {
    el.choices.classList.add('answered');
    Array.prototype.forEach.call(el.choices.children, function (b) {
      var k = Number(b.getAttribute('data-idx'));
      b.classList.toggle('selected', k === i);
      b.classList.toggle('dim', k !== i);
    });
    if (i == null) { el.submittedRibbon.classList.add('hidden'); return; }
    el.submittedRibbon.textContent = '✅ 제출 완료! 정답 공개를 기다리는 중…';
    el.submittedRibbon.classList.remove('hidden');
  }

  // ---------------- 아이템 5종 (R2·R4 아이템전 라운드에서만) ----------------
  function itemRoundActive() { return !!(curQ && curQ.itemRound); }

  function updateDoubleBadge() {
    if (!curQ || !doubleActive) { el.doubleBadge.classList.add('hidden'); return; }
    var total = (curQ.roundMult || 1) * 2;
    el.doubleBadge.textContent = '×2 점수권 ON! 맞히면 ' + (100 * total) + '점 (' + (curQ.roundMult > 1 ? ('×' + curQ.roundMult + ' × 2') : '100 × 2') + ')';
    el.doubleBadge.classList.remove('hidden');
  }

  function renderItemBtn(btn, kind, icon, label) {
    var isUsed = !!used[kind];
    var locked = !itemRoundActive();
    var selfBlocked = answered && (kind === 'double' || kind === 'fifty');
    btn.disabled = isUsed || locked || selfBlocked || phase !== 'question' || pendingItemKind !== null;
    btn.classList.toggle('used', isUsed);
    btn.classList.toggle('locked', locked && !isUsed);
    var cnt = isUsed ? '사용함' : (locked ? '잠금' : '1회');
    btn.innerHTML = '<span class="it-ic">' + icon + '</span><span class="it-label">' + label + '</span>' +
      '<span class="it-cnt">' + cnt + '</span>';
  }

  function updateItems() {
    renderItemBtn(el.itemFreeze, 'freeze', '❄️', '얼리기');
    renderItemBtn(el.itemFog, 'fog', '🌫️', '안개');
    renderItemBtn(el.itemDouble, 'double', '✖️2', '×2 점수');
    renderItemBtn(el.itemFifty, 'fifty', '➗', '50:50');
    renderItemBtn(el.itemShuffle, 'shuffle', '🔀', '셔플');
    var locked = !itemRoundActive();
    if (!curQ) { el.itemNotice.classList.add('hidden'); return; }
    el.itemNotice.classList.remove('hidden');
    el.itemNotice.classList.toggle('on', !locked);
    if (locked) {
      el.itemNotice.textContent = '🔒 아이템전: R2·R4에서만 사용 가능';
    } else if (curQ.mode === 'classic') {
      el.itemNotice.textContent = '⚡ 아이템전! 이번 문제에서 5종 아이템 사용 가능';
    } else {
      el.itemNotice.textContent = '⚡ 아이템전! 5종 아이템을 각 1회씩 쓸 수 있어요';
    }
  }

  function openSheet(kind) {
    if (phase !== 'question' || used[kind] || pendingItemKind) return;
    if (kind !== 'freeze' && kind !== 'fog' && kind !== 'shuffle') return;
    if (!itemRoundActive()) { toast('아이템전 라운드(R2·R4)에서만 쓸 수 있어요'); return; }
    if (performance.now() < freezeEndAt) return;
    var others = (players || []).filter(function (p) { return p.pid !== me.pid && p.connected !== false; });
    if (!others.length) { toast('함께하는 친구가 없어 쏠 수 없어요 😅'); return; }
    sheetKind = kind;
    el.sheetTitle.textContent = kind === 'freeze' ? '❄️ 누구를 얼릴까요? (3초 정지)'
      : kind === 'fog' ? '🌫️ 누구에게 안개를 뿌릴까요? (4초 가림)'
      : '🔀 누구에게 셔플 폭탄을 던질까요? (8초 동안 2초마다 보기 뒤섞임)';
    el.sheetList.innerHTML = '';
    others.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sheet-item';
      b.innerHTML = '<span class="si-av">' + QS.avatarHtml(p.avatar) + '</span><span class="si-nick">' + QS.esc(p.nick) + '</span><span class="si-go">발사!</span>';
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

  var itemReq = null;

  function fireItem(kind, targetPid) {
    hideSheet();
    if (phase !== 'question' || !curQ) return;
    if (used[kind] || pendingItemKind) return;
    if (!itemRoundActive()) { toast('아이템전 라운드(R2·R4)에서만 쓸 수 있어요'); return; }
    if (answered && (kind === 'double' || kind === 'fifty')) { toast('이미 답을 제출했어요'); return; }
    if (kind === 'freeze' || kind === 'fog' || kind === 'shuffle') {
      if (!targetPid) return;
    }
    pendingItemKind = kind;
    itemReq = { id: 'r' + Date.now().toString(36) + QS.randId(3), kind: kind, targetPid: targetPid || null, tries: 0 };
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
    if (m.kind === 'double') {
      doubleActive = true;
      updateDoubleBadge();
      sfx('itemDouble');
      toast('✖️2 점수권 사용! 이번 문제를 맞히면 점수가 2배!');
    } else if (m.kind === 'fifty') {
      fiftyRemoved = (m.remove || []).slice();
      applyBlocked();
      sfx('itemFifty');
      toast('50:50 적용! 오답 2개를 지웠어요');
    } else if (m.kind === 'shuffle') {
      sfx('itemShuffle');
      toast('🔀 ' + (m.toNick || '상대') + '에게 셔플 폭탄 명중!');
    } else {
      sfx(m.kind === 'freeze' ? 'itemFreeze' : 'itemFog');
      toast((m.kind === 'freeze' ? '🧊 ' : '🌫️ ') + (m.toNick || '상대') + '에게 명중!');
    }
    updateItems();
    try { if (navigator.vibrate) navigator.vibrate([30, 30]); } catch (e) {}
  }

  function onItemReject(m) {
    clearTimeout(ackTimer);
    itemReq = null;
    pendingItemKind = null;
    updateItems();
    if (!DEMO) link.lastStateSeq = link.lastStateSeq; // no-op
    toast(m.reason || '지금은 쓸 수 없어요');
  }

  function onItemBroadcast(m) {
    if (m.fromPid === me.pid || m.toPid === me.pid) return;
    var msg;
    if (m.kind === 'freeze') msg = '❄️ ' + m.fromNick + ' → ' + m.toNick;
    else if (m.kind === 'fog') msg = '🌫️ ' + m.fromNick + ' → ' + m.toNick;
    else if (m.kind === 'shuffle') msg = '🔀 ' + m.fromNick + ' → ' + m.toNick;
    else if (m.kind === 'double') msg = '✖️2 점수권 ' + m.fromNick + ' 사용!';
    else msg = '➗ 50:50 ' + m.fromNick + ' 사용!';
    toast(msg, 1800);
  }

  // ---------------- 효과(얼리기 / 안개 / 셔플 폭탄) ----------------
  function applyEffect(m) {
    if (phase !== 'question' || !curQ) return;
    var dur = m.durationMs || (m.kind === 'freeze' ? QS.FREEZE_MS : (m.kind === 'fog' ? QS.FOG_MS : QS.SHUFFLE_MS));
    var endAt = performance.now() + dur;
    if (m.kind === 'freeze') {
      freezeEndAt = Math.max(freezeEndAt, endAt);
      el.freezeFrom.textContent = (m.fromNick || '누군가') + '의 얼리기!';
      el.freezeOverlay.classList.remove('hidden');
      sfx('itemFreeze');
      toast('🧊 ' + (m.fromNick || '누군가') + '가 나를 얼렸어요!');
    } else if (m.kind === 'fog') {
      fogEndAt = Math.max(fogEndAt, endAt);
      el.fogOverlay.classList.remove('hidden');
      sfx('itemFog');
      toast('🌫️ ' + (m.fromNick || '누군가') + '가 안개를 뿌렸어요!');
    } else if (m.kind === 'shuffle') {
      startShuffle(endAt, m.fromNick);
    } else return;
    try { if (navigator.vibrate) navigator.vibrate([30, 40, 30]); } catch (e) {}
    runEffectLoop();
  }

  // v3: 8초 동안 2초마다 A/B/C/D 보기 위치를 뒤섞는다 (번호·색·텍스트가 함께 이동)
  function startShuffle(endAt, fromNick) {
    stopShuffle();
    shuffleUntil = endAt;
    el.shuffleBadge.classList.remove('hidden');
    toast('🔀 ' + (fromNick || '누군가') + '의 셔플 폭탄! 보기 위치가 2초마다 바뀌어요!', 2400);
    sfx('itemShuffle');
    shuffleTimer = setInterval(function () {
      if (phase !== 'question' || !curQ || performance.now() > shuffleUntil || answered) { stopShuffle(); return; }
      doShuffle();
    }, QS.SHUFFLE_EVERY);
  }

  function doShuffle() {
    if (!curQ) return;
    var next = choiceOrder.slice();
    if (next.length < 2) return;
    var guard = 0;
    do {
      next = QS.shuffle(next);
      var same = true;
      for (var i = 0; i < next.length; i++) if (next[i] !== choiceOrder[i]) { same = false; break; }
      guard++;
    } while (same && guard < 8);
    choiceOrder = next;
    renderChoices();
    sfx('itemShuffle');
    try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {}
  }

  function stopShuffle() {
    if (shuffleTimer) { clearInterval(shuffleTimer); shuffleTimer = 0; }
    shuffleUntil = 0;
    if (el.shuffleBadge) el.shuffleBadge.classList.add('hidden');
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
      if (freezeEndAt - now > 0 || fogEndAt - now > 0) effectRaf = requestAnimationFrame(tick);
      else effectRaf = 0;
    };
    tick();
  }

  function clearEffects() {
    cancelAnimationFrame(effectRaf); effectRaf = 0;
    freezeEndAt = 0; fogEndAt = 0;
    stopShuffle();
    el.freezeOverlay.classList.add('hidden');
    el.fogOverlay.classList.add('hidden');
    el.choices.classList.remove('frozen');
    el.items.classList.remove('frozen');
    el.submittedRibbon.classList.add('hidden');
  }

  // ---------------- 정답 공개 ----------------
  function showReveal(r) {
    clearTimers(); clearEffects(); hideSheet(); clearPick();
    answerAckPending = false; clearTimeout(answerRetryTimer); itemReq = null; pendingItemKind = null;
    showScreen('reveal');

    var myRes = null;
    (r.results || []).forEach(function (x) { if (x.pid === me.pid) myRes = x; });
    var myRank = null;
    (r.ranking || []).forEach(function (x) { if (x.pid === me.pid) myRank = x; });

    el.rChip.textContent = (r.mode === 'board')
      ? ('R' + r.round + ' · ' + (r.inRoundNo || 1) + '/' + (r.inRoundOf || 3))
      : ('문제 ' + (r.index + 1) + ' / ' + r.total);
    el.rCat.textContent = r.category || (curQ ? curQ.category : '');

    if (myRes && myRes.correct) {
      el.rHero.textContent = '🎉 정답!';
      el.rHero.className = 'r-hero good';
      el.rHeroPoints.textContent = '+' + QS.fmt(myRes.gained) + '점';
      el.rHeroPoints.classList.remove('zero');
      var mlt = (myRes.mult || 1) * (myRes.double || 1);
      if (mlt > 1) {
        var parts = [];
        if ((myRes.mult || 1) > 1) parts.push((r.roundName ? r.roundName + ' ×' + myRes.mult : '×' + myRes.mult + '배'));
        if ((myRes.double || 1) > 1) parts.push('×2 점수권');
        el.rHeroSub.textContent = '💰 ' + parts.join(' + ') + (parts.length > 1 ? ' → 총 ×' + mlt + '!' : ' 적용!');
      } else {
        el.rHeroSub.textContent = '정답! 기본 100점을 받았어요.';
      }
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

    // v3: 방장 폰 '다음' 버튼
    var host = isHost();
    el.hostNextBtn.classList.toggle('hidden', !host);
    if (host) {
      if (r.isLast) el.hostNextBtn.textContent = '🏆 최종 결과 보기 ▶';
      else if (r.roundEnd) el.hostNextBtn.textContent = (r.mode === 'board' && r.round === 2) ? '⏱ 눈치 7.00초 스톱 ▶' : (r.mode === 'board' && r.round === 4) ? '🎰 하극상 룰렛 ▶' : '🗺️ 다음 라운드 ▶';
      else el.hostNextBtn.textContent = '다음 문제 ▶';
    }

    sfx(myRes && myRes.correct ? 'correct' : 'wrong');

    answered = false; myChoice = null; timeUp = false; curQ = null;
    doubleActive = false; fiftyRemoved = null; hintRemoved = -1;
  }

  // ---------------- v3: 눈치 7.00초 스톱 ----------------
  function showStopStart(p) {
    clearTimers(); clearEffects(); hideSheet(); clearPick();
    showScreen('stop');
    stopTargetMs = p.targetMs || QS.STOP_TARGET_MS;
    stopPressed = false;
    stopActive = true;
    stopStartAt = performance.now();
    el.stopBigClock.textContent = '0.00';
    el.stopBigClock.className = 'stop-big-clock';
    el.stopBtn.disabled = false;
    el.stopBtn.classList.remove('hidden');
    el.stopBtn.classList.remove('pressed');
    el.stopBtn.textContent = 'STOP!';
    el.stopNote.textContent = '버튼이 나타났어요! 정확히 7.00초에 누르세요!';
    el.stopResultList.classList.add('hidden');
    el.stopResultList.innerHTML = '';
    sfx('stopGo');
    try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) {}
    runStopClock();
  }

  function runStopClock() {
    cancelAnimationFrame(stopRaf);
    var tick = function () {
      if (phase !== 'stop') { stopRaf = 0; return; }
      if (!stopPressed) {
        var sec = (performance.now() - stopStartAt) / 1000;
        el.stopBigClock.textContent = sec.toFixed(2);
        el.stopBigClock.className = 'stop-big-clock' + (sec > 7 ? ' over' : '');
        if (sec > 12) { stopRaf = 0; return; }
        stopRaf = requestAnimationFrame(tick);
      } else { stopRaf = 0; }
    };
    tick();
  }

  function onStopPress() {
    if (phase !== 'stop' || !stopActive || stopPressed) return;
    var elapsed = performance.now() - stopStartAt;
    stopPressed = true;
    stopActive = false;
    el.stopBtn.disabled = true;
    el.stopBtn.classList.add('pressed');
    el.stopBtn.textContent = '✅ ' + (elapsed / 1000).toFixed(2) + '초!';
    el.stopBigClock.textContent = (elapsed / 1000).toFixed(2);
    el.stopBigClock.className = 'stop-big-clock pressed';
    el.stopNote.textContent = '결과를 기다리는 중…';
    sfx('select');
    try { if (navigator.vibrate) navigator.vibrate([30, 30, 60]); } catch (e) {}
    send({ t: 'stop', elapsedMs: Math.round(elapsed) });
  }

  function showStopResult(d) {
    if (phase !== 'stop' && phase !== 'stopResult') showScreen('stop');
    stopActive = false;
    if (!stopPressed) {
      el.stopBtn.disabled = true;
      el.stopBtn.classList.add('hidden');
      el.stopNote.textContent = '응답하지 못했어요 (0점)';
    } else {
      el.stopNote.textContent = '결과가 나왔어요!';
    }
    var myR = null;
    (d.results || []).forEach(function (r) { if (r.pid === me.pid) myR = r; });
    var html = '<div class="sr-title">🎯 목표 7.00초 결과</div><div class="sr-list">';
    (d.results || []).forEach(function (r) {
      var medal = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : (r.rank ? r.rank + '위' : '—');
      html += '<div class="sr-row' + (r.pid === me.pid ? ' me' : '') + '">' +
        '<span class="sr-rank">' + medal + '</span>' +
        '<span class="sr-av">' + QS.avatarHtml(r.avatar) + '</span>' +
        '<span class="sr-nick">' + QS.esc(r.nick) + '</span>' +
        '<span class="sr-time">' + (r.elapsedMs == null ? '—' : (r.elapsedMs / 1000).toFixed(2) + '초') + '</span>' +
        '<b class="sr-bonus">' + (r.bonus ? '+' + r.bonus : '+0') + '</b></div>';
    });
    html += '</div>';
    if (myR) {
      html += '<div class="sr-me">' + (myR.rank ? ((myR.elapsedMs / 1000).toFixed(2) + '초 · ±' + (myR.diffMs / 1000).toFixed(2) + '초 → ' + myR.rank + '등 ' + (myR.bonus ? '+' + myR.bonus + '점!' : '+0점')) : '미응답 → +0점') + '</div>';
    }
    el.stopResultList.innerHTML = html;
    el.stopResultList.classList.remove('hidden');
    sfx(myR && myR.bonus ? 'bonus' : 'wrong');
  }

  // ---------------- v3: 하극상 룰렛 ----------------
  function renderRouletteGrid(highlight) {
    el.roulettePhoneGrid.innerHTML = rouletteOutcomes.map(function (o, i) {
      return '<div class="rlp-card' + (highlight === i ? ' on' : '') + '" data-idx="' + i + '">' +
        '<span class="rlp-icon">' + o.icon + '</span>' +
        '<span class="rlp-label">' + QS.esc(o.label) + '</span></div>';
    }).join('');
  }

  function showRoulette(p) {
    clearTimers(); clearEffects(); hideSheet(); clearPick();
    showScreen('roulette');
    rouletteOutcomes = p.outcomes || QS.ROULETTE;
    rouletteIndex = -1;
    rouletteIsSpinner = !!(p.spinner && p.spinner.pid === me.pid && !p.auto);
    renderRouletteGrid(-1);
    el.roulettePhoneResult.classList.add('hidden');
    el.roulettePhoneResult.innerHTML = '';
    el.rouletteSpinBtn.classList.toggle('hidden', !rouletteIsSpinner);
    el.rouletteSpinBtn.disabled = false;
    if (rouletteIsSpinner) {
      el.roulettePhoneTitle.textContent = '꼴찌의 반란! 룰렛을 돌려요!';
      el.roulettePhoneSub.textContent = '아래 버튼을 눌러 룰렛을 돌리세요! (20초 안에 안 돌리면 자동으로 돌아가요)';
      el.roulettePhoneNote.textContent = '최대 변동폭 ±100점 · 결과는 모두에게 공개돼요';
    } else {
      el.roulettePhoneTitle.textContent = (p.spinner ? p.spinner.nick : '꼴찌') + '님이 룰렛을 돌리는 중…';
      el.roulettePhoneSub.textContent = '결과가 나오면 바로 보여 줄게요!';
      el.roulettePhoneNote.textContent = '최대 변동폭 ±100점';
    }
    sfx('pick');
  }

  function onRouletteSpin() {
    if (phase !== 'roulette' || !rouletteIsSpinner) return;
    el.rouletteSpinBtn.disabled = true;
    el.roulettePhoneNote.textContent = '🎰 룰렛 회전 중…';
    try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) {}
    send({ t: 'rouletteSpin' });
  }

  function showRouletteResult(d) {
    if (phase !== 'roulette' && phase !== 'rouletteResult') showScreen('roulette');
    if (d.outcomes) rouletteOutcomes = d.outcomes;
    el.rouletteSpinBtn.classList.add('hidden');
    rouletteIndex = d.index;
    var spinMs = d.spinMs || QS.ROULETTE_SPIN_MS;
    var t0 = Date.now();
    if (rouletteSpinTimer) clearInterval(rouletteSpinTimer);
    sfx('roulette');
    rouletteSpinTimer = setInterval(function () {
      var passed = Date.now() - t0;
      if (passed >= spinMs) {
        clearInterval(rouletteSpinTimer); rouletteSpinTimer = 0;
        renderRouletteGrid(d.index);
        var o = d.outcome || {};
        var myDelta = (d.deltas && d.deltas[me.pid]) || 0;
        var detail = '';
        if (o.id === 'give' && d.extra && d.extra.leader) detail = '꼴찌 −100점 → 1등 ' + d.extra.leader.nick + ' +100점';
        else if (o.id === 'bonus') detail = '꼴찌 +100점!';
        else if (o.id === 'hint') detail = 'R5 파이널 전 문제에서 오답 1개가 사라져요!';
        else if (o.id === 'blank') detail = '점수 변동 없음 — 다음엔 이기자!';
        el.roulettePhoneResult.innerHTML = '<span class="rrp-icon">' + (o.icon || '🎲') + '</span>' +
          '<b class="rrp-label">' + QS.esc(o.label || '') + '</b>' +
          '<span class="rrp-detail">' + QS.esc(detail) + '</span>' +
          (myDelta ? '<span class="rrp-delta ' + (myDelta > 0 ? 'plus' : 'minus') + '">내 점수 ' + (myDelta > 0 ? '+' : '') + myDelta + '점</span>' : '');
        el.roulettePhoneResult.classList.remove('hidden');
        el.roulettePhoneNote.textContent = '잠시 후 R5 파이널 분야 선택으로 이어져요!';
        sfx(o.id === 'blank' ? 'wrong' : 'bonus');
        return;
      }
      var fake = Math.floor(Date.now() / Math.max(70, 300 - Math.floor(passed / spinMs * 220))) % Math.max(1, rouletteOutcomes.length);
      renderRouletteGrid(fake);
    }, 90);
  }

  // ---------------- 최종 결과 ----------------
  function renderFinalHostUI() {
    var host = isHost();
    el.hostRestartBtn.classList.toggle('hidden', !host);
    el.finalGuestNote.classList.toggle('hidden', host);
    el.finalHint.classList.toggle('hidden', !host);
    el.finalHint.textContent = '방장이 ‘새 게임 시작’을 누르면 대기실로 돌아가요.';
  }

  function showFinal(f) {
    clearTimers(); clearEffects(); hideSheet(); clearPick();
    answerAckPending = false; clearTimeout(answerRetryTimer); itemReq = null; pendingItemKind = null;
    if (typeof f.hostPid === 'string' || f.hostPid === null) hostPid = f.hostPid;
    showScreen('final');
    var rk = f.ranking || [];
    var myRank = null;
    rk.forEach(function (x) { if (x.pid === me.pid) myRank = x; });
    var rank = myRank ? myRank.rank : '-';
    var head = rank === 1 ? '🏆 우승!' : (rank <= 3 ? '🎉 ' + rank + '위!' : rank + '위');
    el.fMe.innerHTML = '<div class="fm-rank">' + head + '</div>' +
      '<div class="fm-sub">' + QS.avatarHtml(me.avatar) + ' ' + QS.esc(me.nick) + ' · ' + QS.fmt(myRank ? myRank.score : 0) + '점</div>';
    el.fRanking.innerHTML = rk.map(function (p) { return QS.rankRowHtml(p, p.pid === me.pid); }).join('');
    renderFinalHostUI();
  }

  init();
})();
