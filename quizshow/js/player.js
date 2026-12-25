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
      stop: $('#screen-stop'), roulette: $('#screen-roulette'), final: $('#screen-final'),
      cup: $('#screen-cup'), mole: $('#screen-mole'), addq: $('#screen-addq')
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
    hpBgmBtn: $('#hpBgmBtn'), hpSfxBtn: $('#hpSfxBtn'), hpRankBtn: $('#hpRankBtn'), hpCustomQBtn: $('#hpCustomQBtn'),
    hpTvState: $('#hpTvState'),
    aqBack: $('#aqBack'), aqTitle: $('#aqTitle'), aqState: $('#aqState'), aqNote: $('#aqNote'),
    aqQuestion: $('#aqQuestion'), aqOpt0: $('#aqOpt0'), aqOpt1: $('#aqOpt1'), aqOpt2: $('#aqOpt2'), aqOpt3: $('#aqOpt3'),
    aqAnswer: $('#aqAnswer'), aqExplain: $('#aqExplain'), aqImage: $('#aqImage'), aqPreview: $('#aqPreview'),
    aqSave: $('#aqSave'), aqMsg: $('#aqMsg'), aqList: $('#aqList'), aqCount: $('#aqCount'),
    aqPrivacy: $('#aqPrivacy'), aqPicClear: $('#aqPicClear'),
    aqTypeShort: $('#aqTypeShort'), aqTypeChoice: $('#aqTypeChoice'), aqShortBox: $('#aqShortBox'), aqChoiceBox: $('#aqChoiceBox'), aqAnswerText: $('#aqAnswerText'),
    hpClassicRow: $('#hpClassicRow'), hpCustomBox: $('#hpCustomBox'), hpPresets: $('#hpPresets'), hpCats: $('#hpCats'),
    hpStyleBoard: $('#hpStyleBoard'), hpStyleClassic: $('#hpStyleClassic'), hpCustomCountRow: $('#hpCustomCountRow'), hpDesc: $('#hpDesc'),
    bRoundChip: $('#bRoundChip'), bEmoji: $('#bEmoji'), bTitle: $('#bTitle'), bSub: $('#bSub'),
    bPickTimer: $('#bPickTimer'), pickBar: $('#pickBar'), pickSec: $('#pickSec'),
    pickOptions: $('#pickOptions'), pickConfirm: $('#pickConfirm'), bPickerNote: $('#bPickerNote'),
    qChip: $('#qChip'), qMultBadge: $('#qMultBadge'), qCat: $('#qCat'), qText: $('#qText'),
    qPhotoWrap: $('#qPhotoWrap'), qPhoto: $('#qPhoto'),
    shortBox: $('#shortBox'), shortInput: $('#shortInput'), shortSubmit: $('#shortSubmit'), shortRibbon: $('#shortRibbon'),
    qFigureNote: $('#qFigureNote'), doubleBadge: $('#doubleBadge'), hintBadge: $('#hintBadge'), shuffleBadge: $('#shuffleBadge'),
    qTimer: $('#qTimer'), qTimerNum: $('#qTimerNum'), qTimerBar: $('#qTimerBar'),
    choices: $('#choices'), items: $('#items'), itemNotice: $('#itemNotice'),
    itemFreeze: $('#itemFreeze'), itemFog: $('#itemFog'), itemDouble: $('#itemDouble'), itemFifty: $('#itemFifty'), itemShuffle: $('#itemShuffle'),
    fogOverlay: $('#fogOverlay'), fogCount: $('#fogCount'),
    freezeOverlay: $('#freezeOverlay'), freezeFrom: $('#freezeFrom'), freezeCount: $('#freezeCount'),
    submittedRibbon: $('#submittedRibbon'),
    rChip: $('#rChip'), rCat: $('#rCat'), rHero: $('#rHero'), rHeroPoints: $('#rHeroPoints'), rHeroSub: $('#rHeroSub'),
    rAnswer: $('#rAnswer'), rExplain: $('#rExplain'), rMeRank: $('#rMeRank'), rMeScore: $('#rMeScore'),
    rRanking: $('#rRanking'), hostNextBtn: $('#hostNextBtn'), rChoices: $('#rChoices'),
    cupPhoneTitle: $('#cupPhoneTitle'), cupPhoneSub: $('#cupPhoneSub'), cupPhoneGrid: $('#cupPhoneGrid'),
    cupPhoneResult: $('#cupPhoneResult'), cupPhoneNote: $('#cupPhoneNote'),
    moleTime: $('#moleTime'), moleScore: $('#moleScore'), moleGrid: $('#moleGrid'), molePhoneResult: $('#molePhoneResult'), molePhoneNote: $('#molePhoneNote'),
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
  var myText = null;   // v4.1: 단답형 내가 제출한 답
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
  var cupPickDeadline = 0, cupPickTimer = 0, cupPicked = false;
  var moleRunning = false, moleScore = 0, moleEndAt = 0, moleTickTimer = 0, moleSpawnTimer = 0, moleUpCells = [];
  var moleRunToken = 0;
  var stopTargetMs = QS.STOP_TARGET_MS;
  var rouletteOutcomes = [];
  var rouletteIndex = -1;
  var rouletteSpinTimer = 0;
  var rouletteIsSpinner = false;

  var timerRaf = 0, effectRaf = 0, toastTimer = 0, ackTimer = 0, pickRaf = 0, stopRaf = 0;
  var timerInt = 0;   // v4: 폰 문제 타이머 setInterval(100ms)
  var freezeEndAt = 0, fogEndAt = 0;

  // v4: TV 상태 동기화 (stateSeq·phase·qKey)
  var curState = { seq: 0, phase: '', qKey: '' };
  var lastSyncReq = 0;
  var STATE_TYPES = { lobby: 1, pick: 1, board: 1, question: 1, reveal: 1, stopStart: 1, stopResult: 1, roulette: 1, rouletteResult: 1, final: 1, cupStart: 1, cupPick: 1, cupResult: 1, moleStart: 1, moleResult: 1 };

  // v4: 내 문제 추가 화면 (QR addq=1 모드 또는 방장 폰 패널)
  var ADDQ_MODE = params.get('addq') === '1';
  var addq = { qr: false, pid: '', open: false, item: null, imageData: '', lists: [] };

  function sfx(name, opt) { try { if (QS.Audio) QS.Audio.sfx(name, opt); } catch (e) {} }

  // ---------------- 화면 전환 ----------------
  function showScreen(name) {
    phase = name;
    Object.keys(el.screens).forEach(function (k) {
      el.screens[k].classList.toggle('hidden', k !== name);
    });
  }

  function clearTimers() {
    if (timerRaf) { cancelAnimationFrame(timerRaf); timerRaf = 0; }
    if (timerInt) { clearInterval(timerInt); timerInt = 0; }
    if (pickRaf) { cancelAnimationFrame(pickRaf); pickRaf = 0; }
    if (stopRaf) { cancelAnimationFrame(stopRaf); stopRaf = 0; }
    if (shuffleTimer) { clearInterval(shuffleTimer); shuffleTimer = 0; }
    if (rouletteSpinTimer) { clearTimeout(rouletteSpinTimer); rouletteSpinTimer = 0; }
    if (cupPickTimer) { clearInterval(cupPickTimer); cupPickTimer = 0; }
    stopMoleLocal();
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
        getPid: function () { return me.pid; },
        getState: function () { return { seq: curState.seq, phase: curState.phase, qKey: curState.qKey, screen: phase }; },
        _stale: function () { curState.seq = -1; },   // E2E 전용: 폰 상태를 인위적으로 어긋나게 해 sync 회복을 점검
        getMole: function () { return { running: moleRunning, score: moleScore, time: el.moleTime ? el.moleTime.textContent : '' }; },
        getCup: function () { return { picked: cupPicked }; }
      };
    }
    // v4: TV 「✏️ 내 문제」 모달의 QR → play.html?room=XXXX&addq=1 (입장 없이 바로 내 문제 추가 화면)
    if (ADDQ_MODE) { startAddqQrMode(); return; }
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

    // v4: 방장 폰 TV 리모컨 (BGM/효과음 토글·랭킹 모달·내 문제 추가)
    if (el.hpBgmBtn) el.hpBgmBtn.addEventListener('click', function () { sendHostCtl({ action: 'tvctl', what: 'bgm' }); });
    if (el.hpSfxBtn) el.hpSfxBtn.addEventListener('click', function () { sendHostCtl({ action: 'tvctl', what: 'sfx' }); });
    if (el.hpRankBtn) el.hpRankBtn.addEventListener('click', function () { sendHostCtl({ action: 'tvctl', what: 'rank' }); });
    if (el.hpCustomQBtn) el.hpCustomQBtn.addEventListener('click', function () { openHostAddq(); });
    bindAddqForm();

    // v3: 꼴찌 분야 선택 확정
    el.pickConfirm.addEventListener('click', confirmPick);

    // v3: STOP / 룰렛
    el.stopBtn.addEventListener('click', onStopPress);
    el.rouletteSpinBtn.addEventListener('click', onRouletteSpin);
    el.cupPhoneGrid.addEventListener('click', function (e) {
      var bt = e.target && e.target.closest ? e.target.closest('.cup-pick-btn') : null;
      if (!bt) return;
      onCupPick(Number(bt.getAttribute('data-pick')));
    });
    el.moleGrid.addEventListener('pointerdown', function (e) {
      var cell = e.target && e.target.closest ? e.target.closest('.mole-cell') : null;
      if (!cell || !moleRunning) return;
      if (!cell.classList.contains('up')) return;
      e.preventDefault();
      cell.classList.remove('up');
      cell.classList.add('hit');
      setTimeout(function () { cell.classList.remove('hit'); }, 180);
      moleScore++;
      el.moleScore.textContent = String(moleScore);
      try { if (navigator.vibrate) navigator.vibrate(12); } catch (e2) {}
      sfx('select');
    });
    // v4.1: 단답형 입력 + 내 문제 형식 탭
    if (el.shortSubmit) el.shortSubmit.addEventListener('click', onShortSubmit);
    if (el.shortInput) el.shortInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); onShortSubmit(); } });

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
    if (msg.t === 'hb') { hideDisconnect(); onHb(msg); return; }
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

  // ---------------- v4: TV 상태 동기화 (stateSeq·phase·qKey) ----------------
  function noteState(msg) {
    if (typeof msg.stateSeq === 'number') {
      curState.seq = msg.stateSeq;
      curState.phase = msg.phase || '';
      curState.qKey = msg.qKey || '';
    }
  }
  function onHb(msg) {
    if (msg.t !== 'hb') return;
    if (typeof msg.stateSeq !== 'number') return;
    // hb 의 stateSeq 가 내가 마지막으로 그린 상태와 다르면 TV 현재 상태로 즉시 재동기화
    if (msg.stateSeq !== curState.seq || (msg.qKey && curState.qKey && msg.qKey !== curState.qKey) || (msg.phase && curState.phase && msg.phase !== curState.phase)) {
      requestSync();
    }
  }
  function requestSync() {
    var now = Date.now();
    if (now - lastSyncReq < 700) return;
    lastSyncReq = now;
    send({ t: 'sync', stateSeq: curState.seq, qKey: curState.qKey });
  }

  // ---------------- TV(호스트) 메시지 처리 ----------------
  function handleHostMessage(msg) {
    if (!msg || typeof msg !== 'object') return;
    hideDisconnect();
    if (msg.t === 'hb') { onHb(msg); return; }
    if (STATE_TYPES[msg.t]) noteState(msg);
    if (typeof msg.hostPid === 'string' || msg.hostPid === null) hostPid = msg.hostPid;
    switch (msg.t) {
      case 'lobby':
        players = msg.players || [];
        if (msg.cfg) cfg = msg.cfg;
        // v4: 방장 폰이 내 문제 화면(addq)에 있는 동안 다른 사람의 입장/퇴장 lobby 가 와도 화면을 닫지 않는다
        if (phase === 'addq') break;
        showLobby();
        break;
      case 'tvState':
        onTvState(msg);
        break;
      case 'addqAck':
        onAddqAck(msg);
        break;
      case 'addqList':
        onAddqList(msg);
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
      case 'cupStart':
        showCupStart(msg);
        break;
      case 'cupPick':
        showCupPick(msg);
        break;
      case 'cupResult':
        showCupResult(msg);
        break;
      case 'moleStart':
        showMoleStart(msg);
        break;
      case 'moleResult':
        showMoleResult(msg);
        break;
      case 'cupReject':
        cupPicked = false;
        setCupButtonsEnabled(true);
        toast(msg.reason || '지금은 고를 수 없어요.');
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
        return '<label class="hp-cat' + (checked ? ' on' : '') + '"><input type="checkbox" data-cat="' + QS.esc(c) + '"' + (checked ? ' checked' : '') + '>' +
          '<span>' + QS.esc(c) + '</span></label>';
      }).join('');
      el.hpStyleBoard.classList.toggle('sel', cfg.customStyle === 'board');
      el.hpStyleClassic.classList.toggle('sel', cfg.customStyle === 'classic');
      el.hpCustomCountRow.classList.toggle('hidden', cfg.customStyle !== 'classic');
      Array.prototype.forEach.call(el.hpCustomCountRow.querySelectorAll('.hp-count'), function (b) {
        b.classList.toggle('sel', Number(b.getAttribute('data-ccount')) === (cfg.customCount || 10));
      });
    }
    var n = cfg.cats ? cfg.cats.length : (cfgInfo.categories || []).length;
    if (m === 'board') el.hpDesc.textContent = '5라운드 보드 15문제 · 맞춘 순서 100/80/60/50점 · R1 뒤 야바위 컵 · R2 뒤 스톱 · R3 뒤 두더지 · R4 뒤 룰렛';
    else if (m === 'classic') el.hpDesc.textContent = '클래식 ' + (cfg.count || 10) + '문제 · 맞춘 순서 100/80/60/50점, 중간 ×2, 마지막 ×3 · 아이템 5종';
    else if (m === 'speedox') el.hpDesc.textContent = '⚡ 스피드 OX 20 · 5초 광속 O/X 20문제 · 맞춘 순서 100/80/60/50점 · 아이템 없음';
    else if (cfg.customStyle === 'classic') el.hpDesc.textContent = '커스텀 클래식 ' + (cfg.customCount || 10) + '문제 · 고른 ' + n + '분야에서 출제 · 맞춘 순서 차등 점수';
    else el.hpDesc.textContent = '커스텀 보드 15문제 · 고른 ' + n + '분야에서 R1~R5 출제 · 맞춘 순서 차등 점수';
    var active = activePlayers().length;
    el.hostStartBtn.disabled = active < 1;
    // v4: TV 현재 상태(BGM/효과음/랭킹/내 문제 수) 회신 요청
    sendHostCtl({ action: 'tvctl', what: 'status' });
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
      el.pickBar.style.width = (ratio * 100).toFixed(2) + '%';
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
      question: q.question, options: q.options || [], limitMs: q.limitMs,
      mode: q.mode || 'classic', round: q.round || 0, roundMult: q.roundMult || q.mult || 1,
      itemRound: q.itemRound !== false, inRoundNo: q.inRoundNo || (q.index + 1),
      inRoundOf: q.inRoundOf || q.total, hasFigure: !!q.hasFigure,
      type: q.type || '', images: (q.images && q.images.length) ? q.images.slice() : null,
      image: q.image || '', tensionMs: q.tensionMs || QS.TENSION_MS,
      hintRemove: (typeof q.hintRemove === 'number') ? q.hintRemove : -1
    };
    var rem = (typeof q.remainingMs === 'number') ? q.remainingMs : q.limitMs;
    curQ.deadline = performance.now() + rem;
    timeUp = false;
    answered = !!(q.you && q.you.answered);
    myChoice = (q.you && typeof q.you.choice === 'number') ? q.you.choice : null;
    myText = (q.you && typeof q.you.text === 'string') ? q.you.text : null;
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
      : ((curQ.mode === 'speedox') ? ('⚡ ' + (q.index + 1) + ' / ' + q.total) : ('문제 ' + (q.index + 1) + ' / ' + q.total));
    if (curQ.roundMult > 1) {
      el.qMultBadge.textContent = '×' + curQ.roundMult + '배';
      el.qMultBadge.classList.remove('hidden');
    } else {
      el.qMultBadge.classList.add('hidden');
    }
    el.qCat.textContent = q.category;
    // v5: 폰 문제 화면에는 문제 본문을 띄우지 않는다 (TV 화면을 보고 고르는 용도만)
    if (curQ.type === 'short') el.qText.textContent = '📺 TV 화면의 문제를 보고 정답을 입력하세요!';
    else if (curQ.type === 'ox') el.qText.textContent = '📺 TV 화면을 보고 O / X를 고르세요!';
    else if (curQ.type === 'quad_img') el.qText.textContent = '📺 TV 화면의 사진을 보고 고르세요!';
    else el.qText.textContent = '📺 TV 화면을 보고 고르세요!';

    // v4.1: 사진 문제(ox/quad_img)는 폰에도 사진 표시, 단답형은 입력창
    var isPhoto = (curQ.type === 'ox' && curQ.image) || curQ.type === 'quad_img';
    if (el.qPhotoWrap) {
      if (curQ.type === 'ox' && curQ.image) {
        el.qPhoto.src = curQ.image;
        el.qPhotoWrap.classList.remove('hidden');
      } else {
        el.qPhoto.removeAttribute('src');
        el.qPhotoWrap.classList.add('hidden');
      }
    }
    el.qFigureNote.classList.toggle('hidden', !(curQ.hasFigure && !isPhoto && curQ.type !== 'short'));
    el.hintBadge.classList.toggle('hidden', !(hintRemoved >= 0 && hintRemoved < 4));
    el.shuffleBadge.classList.add('hidden');

    if (curQ.type === 'short') {
      el.choices.innerHTML = '';
      el.choices.className = 'choices hidden';
      el.items.classList.add('hidden');
      el.itemNotice.classList.add('hidden');
      el.shortBox.classList.remove('hidden');
      el.shortInput.disabled = answered;
      el.shortInput.value = (answered && myText) ? myText : '';
      el.shortSubmit.disabled = answered;
      el.shortRibbon.classList.add('hidden');
      if (answered) {
        el.shortRibbon.textContent = '✅ 제출 완료! 내 답: ' + (myText || '');
        el.shortRibbon.classList.remove('hidden');
      }
    } else {
      el.items.classList.remove('hidden');
      if (el.shortBox) el.shortBox.classList.add('hidden');
      renderChoices();
      if (answered) markAnswered(myChoice);
      else el.submittedRibbon.classList.add('hidden');
    }

    updateDoubleBadge();
    updateItems();
    startPhoneTimer();
  }

  // v4.1: 보기 렌더링 — 단답형(입력창) / OX 빅버튼 2분할 / 4칸 사진 썸네일 / 기본 4지선다
  function renderChoices() {
    if (!curQ) return;
    if (curQ.type === 'short') return;
    if (curQ.type === 'ox') {
      el.choices.className = 'choices ox-choices';
      el.choices.innerHTML = '';
      [0, 1].forEach(function (origIdx) {
        var opt = curQ.options[origIdx] || (origIdx === 0 ? '⭕ O' : '❌ X');
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ox-btn ' + (origIdx === 0 ? 'ox-o' : 'ox-x');
        b.setAttribute('data-idx', String(origIdx));
        b.innerHTML = '<span class="ox-glyph">' + (origIdx === 0 ? 'O' : 'X') + '</span>' +
          '<span class="ox-sub">' + QS.esc(opt) + '</span>';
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
      return;
    }
    if (curQ.type === 'quad_img' && curQ.images) {
      el.choices.className = 'choices quad-choices';
      el.choices.innerHTML = '';
      curQ.images.forEach(function (src, origIdx) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'choice qc c' + origIdx;
        b.setAttribute('data-idx', String(origIdx));
        b.innerHTML = '<img class="qc-img" src="' + QS.esc(src) + '" alt="사진 ' + QS.LETTERS[origIdx] + '">' +
          '<span class="letter">' + QS.LETTERS[origIdx] + '</span>';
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
      return;
    }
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
    if (timerRaf) { cancelAnimationFrame(timerRaf); timerRaf = 0; }
    if (timerInt) { clearInterval(timerInt); timerInt = 0; }
    // v4: transform:scaleX 대신 width% 직접 대입 + setInterval(100ms) (TV와 같은 방식)
    var limit = Math.max(1, curQ ? curQ.limitMs : 1);
    var tick = function () {
      if (!curQ) return;
      var remaining = Math.max(0, curQ.deadline - performance.now());
      var ratio = Math.max(0, Math.min(1, remaining / limit));
      el.qTimerBar.style.width = (ratio * 100).toFixed(2) + '%';
      el.qTimerNum.textContent = Math.max(0, Math.ceil(remaining / 1000));
      el.qTimer.classList.toggle('warn', ratio <= 0.25);
      el.qTimer.classList.toggle('tense', remaining <= (curQ.tensionMs || QS.TENSION_MS) && remaining > 0);
      if (remaining <= 0) {
        if (timerInt) { clearInterval(timerInt); timerInt = 0; }
        if (!timeUp) { timeUp = true; onTimeUp(); }
      }
    };
    tick();
    timerInt = setInterval(tick, 100);
  }

  function onTimeUp() {
    if (phase !== 'question') return;
    if (!answered) {
      el.qTimerNum.textContent = '0';
      el.choices.classList.add('timeup');
      if (el.shortBox && curQ && curQ.type === 'short') { el.shortInput.disabled = true; el.shortSubmit.disabled = true; }
      toast('⏰ 시간 종료!');
    }
  }

  // v4.1: 단답형 제출 — 정답 1개(공백·대소문자 무시, 복수 허용답안은 TV가 판정)
  function onShortSubmit() {
    if (phase !== 'question' || !curQ || curQ.type !== 'short' || answered || timeUp) return;
    if (performance.now() < freezeEndAt) return;
    var v = el.shortInput ? el.shortInput.value.trim() : '';
    if (!v) { toast('정답을 입력해 주세요'); try { el.shortInput.focus(); } catch (e) {} return; }
    answered = true;
    myChoice = null;
    myText = v.slice(0, 60);
    el.shortInput.disabled = true;
    el.shortSubmit.disabled = true;
    el.shortRibbon.textContent = '✅ 제출 완료! 내 답: ' + myText;
    el.shortRibbon.classList.remove('hidden');
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e2) {}
    answerAckPending = true;
    answerRetry = 0;
    sendAnswerReq();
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
    if (curQ.type === 'short') send({ t: 'answer', qIndex: curQ.index, choice: null, text: myText || '' });
    else send({ t: 'answer', qIndex: curQ.index, choice: myChoice });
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
    if (curQ.type === 'short') { el.itemNotice.classList.add('hidden'); return; }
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
    if (curQ.type === 'ox' || curQ.type === 'quad_img' || curQ.type === 'short') return;   // v4.1: OX·4지선다 사진·단답형은 셔플 대상 아님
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

    var rtype = r.type || '';
    el.rChip.textContent = (r.mode === 'board')
      ? ('R' + r.round + ' · ' + (r.inRoundNo || 1) + '/' + (r.inRoundOf || 3))
      : ((r.mode === 'speedox') ? ('⚡ ' + (r.index + 1) + ' / ' + r.total) : ('문제 ' + (r.index + 1) + ' / ' + r.total));
    el.rCat.textContent = r.category || (curQ ? curQ.category : '');

    if (myRes && myRes.correct) {
      el.rHero.textContent = '🎉 정답!';
      el.rHero.className = 'r-hero good';
      el.rHeroPoints.textContent = '+' + QS.fmt(myRes.gained) + '점';
      el.rHeroPoints.classList.remove('zero');
      // v4.1: 맞춘 순서(등수) 배지 + 차등 점수 안내
      var ord = myRes.order || 1;
      var rankTxt = '정답 ' + ord + '등' + (ord === 1 ? '! 가장 먼저 맞혔어요' : (ord === 2 ? ' (+80 기준점)' : (ord === 3 ? ' (+60 기준점)' : ' (+50 기준점)')));
      var mlt = (myRes.mult || 1) * (myRes.double || 1);
      if (mlt > 1) {
        var parts = [];
        if ((myRes.mult || 1) > 1) parts.push((r.roundName ? r.roundName + ' ×' + myRes.mult : '×' + myRes.mult + '배'));
        if ((myRes.double || 1) > 1) parts.push('×2 점수권');
        el.rHeroSub.textContent = rankTxt + ' · 💰 ' + parts.join(' + ') + (parts.length > 1 ? ' → 총 ×' + mlt + '!' : ' 적용!');
      } else {
        el.rHeroSub.textContent = rankTxt;
      }
    } else {
      var missed = !myRes || (myRes.choice == null && !myRes.text);
      el.rHero.textContent = missed ? '⏰ 시간 초과!' : '😢 아쉬워요';
      el.rHero.className = 'r-hero bad';
      el.rHeroPoints.textContent = '+0점';
      el.rHeroPoints.classList.add('zero');
      el.rHeroSub.textContent = missed ? '다음 문제는 꼭 눌러요!' : ((rtype === 'short' && myRes.text) ? ('내 답: ' + myRes.text + ' — 다음엔 맞혀 봐요!') : '다음엔 맞혀 봐요!');
    }

    if (rtype === 'short') {
      el.rAnswer.innerHTML = '<span class="ra-text">' + QS.esc(r.optionText || r.answerText || '') + '</span>';
    } else if (rtype === 'quad_img') {
      el.rAnswer.innerHTML = '<span class="ra-letter c' + r.answer + '">' + QS.LETTERS[r.answer] + '</span>' +
        '<span class="ra-text">가짜 사진은 ' + QS.LETTERS[r.answer] + '번!</span>';
    } else {
      el.rAnswer.innerHTML = '<span class="ra-letter c' + r.answer + '">' + QS.LETTERS[r.answer] + '</span>' +
        '<span class="ra-text">' + QS.esc(r.optionText) + '</span>';
    }
    el.rExplain.textContent = r.explanation || '';

    // v5: 정답 공개 — 모든 참가자의 선택·미응답과 맞춘 순서(1·2·3등)를 폰에서도 표시
    if (el.rChoices) {
      var allRes = (r.results || []).slice();
      allRes.sort(function (a, b) {
        if (a.correct !== b.correct) return a.correct ? -1 : 1;
        if (a.correct && b.correct) return (a.order || 99) - (b.order || 99);
        var ap = (a.choice != null || (a.text != null && a.text !== '')) ? 0 : 1;
        var bp = (b.choice != null || (b.text != null && b.text !== '')) ? 0 : 1;
        return ap - bp;
      });
      el.rChoices.innerHTML = '<div class="rc-title">정답 공개 · 참가자 선택</div>' + allRes.map(function (x) {
        var picked = (x.choice != null) || (x.text != null && x.text !== '');
        var pickTxt = '—';
        if (rtype === 'short') pickTxt = (x.text != null && x.text !== '') ? ('“' + x.text + '”') : '—';
        else if (x.choice != null) pickTxt = (rtype === 'ox') ? (x.choice === 0 ? 'O' : 'X') : (QS.LETTERS[x.choice] || '—');
        var badge = x.correct ? ((x.order === 1 ? '🥇 ' : x.order === 2 ? '🥈 ' : x.order === 3 ? '🥉 ' : '') + (x.order || 1) + '등') : (picked ? '오답' : '미응답');
        var status = x.correct ? ('+' + QS.fmt(x.gained)) : (picked ? '오답' : '미응답');
        var cls = x.correct ? 'correct' : (picked ? 'wrong' : 'none');
        return '<div class="rc-row ' + cls + (x.pid === me.pid ? ' me' : '') + '" data-pid="' + QS.esc(x.pid) + '">' +
          '<span class="rc-badge">' + badge + '</span>' +
          '<span class="rc-av">' + QS.avatarHtml(x.avatar) + '</span>' +
          '<span class="rc-nick">' + QS.esc(x.nick) + '</span>' +
          '<span class="rc-pick">→ ' + QS.esc(pickTxt) + '</span>' +
          '<b class="rc-status">' + status + '</b></div>';
      }).join('');
    }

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
      else if (r.roundEnd) el.hostNextBtn.textContent = (r.mode === 'board' && r.round === 1) ? '🥤 야바위 컵 섞기 ▶' : (r.mode === 'board' && r.round === 2) ? '⏱ 눈치 7.00초 스톱 ▶' : (r.mode === 'board' && r.round === 3) ? '🐹 두더지 잡기 ▶' : (r.mode === 'board' && r.round === 4) ? '🎰 하극상 룰렛 ▶' : '🗺️ 다음 라운드 ▶';
      else el.hostNextBtn.textContent = '다음 문제 ▶';
    }

    sfx(myRes && myRes.correct ? 'correct' : 'wrong');

    answered = false; myChoice = null; myText = null; timeUp = false; curQ = null;
    doubleActive = false; fiftyRemoved = null; hintRemoved = -1;
  }

  // ---------------- v5: 야바위 컵 섞기 (폰 선택) ----------------
  function setCupButtonsEnabled(on) {
    var btns = el.cupPhoneGrid.querySelectorAll('.cup-pick-btn');
    for (var i = 0; i < btns.length; i++) btns[i].disabled = !on;
  }
  function resetCupButtons() {
    var btns = el.cupPhoneGrid.querySelectorAll('.cup-pick-btn');
    for (var i = 0; i < btns.length; i++) btns[i].classList.remove('sel');
  }
  function showCupStart(p) {
    clearTimers(); clearEffects(); hideSheet(); clearPick();
    showScreen('cup');
    cupPicked = false; cupPickDeadline = 0;
    el.cupPhoneTitle.textContent = '야바위 컵 섞기!';
    el.cupPhoneSub.textContent = 'TV를 보고 공이 어느 컵으로 갔는지 맞혀 보세요!';
    var n = p.cups || 3;
    var btns = el.cupPhoneGrid.querySelectorAll('.cup-pick-btn');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('hidden', i >= n);
    resetCupButtons();
    el.cupPhoneGrid.classList.add('hidden');
    setCupButtonsEnabled(false);
    el.cupPhoneResult.classList.add('hidden');
    el.cupPhoneResult.innerHTML = '';
    el.cupPhoneNote.textContent = 'TV에서 컵이 섞이고 있어요… 잠시만 기다려 주세요!';
    sfx('select');
  }
  function showCupPick(p) {
    if (phase !== 'cup') showScreen('cup');
    cupPicked = false;
    resetCupButtons();
    el.cupPhoneGrid.classList.remove('hidden');
    setCupButtonsEnabled(true);
    el.cupPhoneTitle.textContent = '몇 번 컵일까요?';
    el.cupPhoneSub.textContent = '공이 들어 있는 컵의 번호를 폰에서 누르세요!';
    var pickMs = p.pickMs || QS.CUP_PICK_MS;
    cupPickDeadline = performance.now() + pickMs;
    if (cupPickTimer) clearInterval(cupPickTimer);
    var tick = function () {
      var rem = Math.max(0, cupPickDeadline - performance.now());
      el.cupPhoneNote.textContent = '공이 든 컵의 번호를 누르세요! (' + Math.ceil(rem / 1000) + '초)';
      if (rem <= 0) {
        if (cupPickTimer) { clearInterval(cupPickTimer); cupPickTimer = 0; }
        if (!cupPicked) { setCupButtonsEnabled(false); el.cupPhoneNote.textContent = '⏰ 시간이 끝났어요!'; }
      }
    };
    tick();
    cupPickTimer = setInterval(tick, 200);
    sfx('pick');
  }
  function onCupPick(choice) {
    if (phase !== 'cup' || cupPicked) return;
    if (choice < 0 || choice > 2) return;
    cupPicked = true;
    setCupButtonsEnabled(false);
    var btns = el.cupPhoneGrid.querySelectorAll('.cup-pick-btn');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('sel', i === choice);
    if (cupPickTimer) { clearInterval(cupPickTimer); cupPickTimer = 0; }
    send({ t: 'cupPick', choice: choice });
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) {}
    el.cupPhoneNote.textContent = (choice + 1) + '번 컵 선택! 정답 발표를 기다려요…';
    sfx('select');
  }
  function showCupResult(d) {
    if (phase !== 'cup') showScreen('cup');
    if (cupPickTimer) { clearInterval(cupPickTimer); cupPickTimer = 0; }
    el.cupPhoneGrid.classList.add('hidden');
    var mine = null;
    (d.results || []).forEach(function (x) { if (x.pid === me.pid) mine = x; });
    var icon = '', label = '', detail = '';
    if (mine && mine.correct) {
      icon = '🎉'; label = '정답! +' + QS.fmt(mine.bonus || (d.bonus || 100)) + '점';
      detail = '정답은 ' + (d.answer + 1) + '번 컵!';
    } else if (mine && mine.pick != null) {
      icon = '😢'; label = '아쉬워요!'; detail = '내 선택 ' + (mine.pick + 1) + '번 · 정답은 ' + (d.answer + 1) + '번 컵!';
    } else {
      icon = '⏰'; label = '선택하지 못했어요'; detail = '정답은 ' + (d.answer + 1) + '번 컵!';
    }
    el.cupPhoneResult.innerHTML = '<span class="cpr-icon">' + icon + '</span><b class="cpr-label">' + QS.esc(label) + '</b>' +
      '<span class="cpr-detail">' + QS.esc(detail) + '</span>';
    el.cupPhoneResult.classList.remove('hidden');
    el.cupPhoneNote.textContent = '잠시 후 다음 분야 선택으로 이어져요!';
    sfx(mine && mine.correct ? 'correct' : 'wrong');
  }

  // ---------------- v5: 폰 10초 두더지 잡기 ----------------
  function stopMoleLocal() {
    moleRunning = false;
    moleRunToken++;
    if (moleTickTimer) { clearInterval(moleTickTimer); moleTickTimer = 0; }
    if (moleSpawnTimer) { clearTimeout(moleSpawnTimer); moleSpawnTimer = 0; }
  }
  function buildMoleGrid() {
    el.moleGrid.innerHTML = '';
    for (var i = 0; i < 9; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mole-cell';
      b.setAttribute('data-cell', String(i));
      b.innerHTML = '<span class="mole-hole"></span><span class="mole-mole">🐹</span>';
      el.moleGrid.appendChild(b);
    }
  }
  function spawnMoles(token) {
    if (!moleRunning || token !== moleRunToken) return;
    var cells = el.moleGrid.querySelectorAll('.mole-cell');
    var free = [];
    for (var i = 0; i < cells.length; i++) if (!cells[i].classList.contains('up')) free.push(cells[i]);
    var want = Math.random() < 0.45 ? 2 : 1;
    for (var k = 0; k < want && free.length; k++) {
      var idx = Math.floor(Math.random() * free.length);
      var cell = free.splice(idx, 1)[0];
      cell.classList.add('up');
      (function (c) {
        setTimeout(function () { if (c) c.classList.remove('up'); }, 680 + Math.random() * 260);
      })(cell);
    }
    moleSpawnTimer = setTimeout(function () { spawnMoles(token); }, 340 + Math.random() * 260);
  }
  function finishMoleLocal(token) {
    if (!moleRunning || token !== moleRunToken) return;
    stopMoleLocal();
    el.moleTime.textContent = '0';
    el.molePhoneNote.textContent = '점수 제출 완료! 결과를 기다려요… (+' + moleScore + '점)';
    try { if (navigator.vibrate) navigator.vibrate([30, 40, 30]); } catch (e) {}
    send({ t: 'moleScore', score: moleScore });
    sfx('bonus');
  }
  function showMoleStart(p) {
    clearTimers(); clearEffects(); hideSheet(); clearPick();
    showScreen('mole');
    stopMoleLocal();
    moleRunning = true;
    moleScore = 0;
    var ms = p.ms || QS.MOLE_MS;
    moleEndAt = performance.now() + ms;
    var token = ++moleRunToken;
    buildMoleGrid();
    el.moleScore.textContent = '0';
    el.moleTime.textContent = String(Math.ceil(ms / 1000));
    el.molePhoneResult.classList.add('hidden');
    el.molePhoneResult.innerHTML = '';
    el.molePhoneNote.textContent = '두더지가 올라오면 바로 터치! 10초 동안 최대한 많이 잡으세요!';
    spawnMoles(token);
    moleTickTimer = setInterval(function () {
      if (!moleRunning || token !== moleRunToken) return;
      var rem = Math.max(0, moleEndAt - performance.now());
      el.moleTime.textContent = String(Math.ceil(rem / 1000));
      if (rem <= 0) finishMoleLocal(token);
    }, 100);
    sfx('start');
  }
  function showMoleResult(d) {
    if (phase !== 'mole') showScreen('mole');
    stopMoleLocal();
    if (el.moleGrid) el.moleGrid.innerHTML = '';
    var mine = null;
    (d.results || []).forEach(function (x) { if (x.pid === me.pid) mine = x; });
    var rows = (d.results || []).map(function (x) {
      var medal = x.rank === 1 ? '🥇' : x.rank === 2 ? '🥈' : x.rank === 3 ? '🥉' : (x.rank + '등');
      return '<div class="mpr-row' + (x.pid === me.pid ? ' me' : '') + (x.bonus > 0 ? ' on' : '') + '">' +
        '<span class="mpr-rank">' + medal + '</span>' +
        '<span class="mpr-av">' + QS.avatarHtml(x.avatar) + '</span>' +
        '<span class="mpr-nick">' + QS.esc(x.nick) + '</span>' +
        '<span class="mpr-score">' + (x.submitted ? (x.score + '점') : '미제출') + '</span>' +
        '<b class="mpr-bonus">' + (x.bonus > 0 ? ('+' + QS.fmt(x.bonus)) : '+0') + '</b></div>';
    }).join('');
    var head = mine ? (mine.bonus > 0 ? ('🎉 ' + mine.rank + '등! 보너스 +' + QS.fmt(mine.bonus) + '점') : ('🐹 내 점수 ' + mine.score + '점 · 이번엔 보너스 없음')) : '🐹 두더지 잡기 결과';
    el.molePhoneResult.innerHTML = '<div class="mpr-head">' + QS.esc(head) + '</div>' + rows;
    el.molePhoneResult.classList.remove('hidden');
    el.molePhoneNote.textContent = '잠시 후 R4 분야 선택으로 이어져요!';
    sfx(mine && mine.bonus > 0 ? 'correct' : 'wrong');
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
      el.roulettePhoneNote.textContent = '8칸 룰렛 · 최대 변동폭 ±150점 · 결과는 모두에게 공개돼요';
    } else {
      el.roulettePhoneTitle.textContent = (p.spinner ? p.spinner.nick : '꼴찌') + '님이 룰렛을 돌리는 중…';
      el.roulettePhoneSub.textContent = '결과가 나오면 바로 보여 줄게요!';
      el.roulettePhoneNote.textContent = '8칸 룰렛 · 최대 변동폭 ±150점';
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

  // v4.1: 룰렛 스텝 간격 — 60ms부터 점점 느려져 280ms (TV와 같은 스케줄로 '띠-리-리-리- 띠링!' 동기화)
  function rouletteGaps(spinMs) {
    var gaps = [], acc = 0, d = 60;
    while (true) {
      var nd = Math.min(280, d);
      if (acc + nd > spinMs) break;
      gaps.push(nd);
      acc += nd;
      d += 16;
    }
    if (!gaps.length) { gaps.push(spinMs); return gaps; }
    var rem = spinMs - acc;
    if (rem > 0) gaps[gaps.length - 1] += rem;   // 남은 시간은 마지막 간격에 합쳐 '띠링!' 직전 한 박자로
    return gaps;
  }

  function showRouletteResult(d) {
    if (phase !== 'roulette' && phase !== 'rouletteResult') showScreen('roulette');
    if (d.outcomes) rouletteOutcomes = d.outcomes;
    el.rouletteSpinBtn.classList.add('hidden');
    rouletteIndex = d.index;
    var spinMs = d.spinMs || QS.ROULETTE_SPIN_MS;
    var gaps = rouletteGaps(spinMs), k = 0, n = gaps.length;
    var nOut = Math.max(1, rouletteOutcomes.length);
    if (rouletteSpinTimer) { clearTimeout(rouletteSpinTimer); rouletteSpinTimer = 0; }
    var step = function () {
      if (k >= n) {
        rouletteSpinTimer = 0;
        renderRouletteGrid(d.index);
        var o = d.outcome || {};
        var myDelta = (d.deltas && d.deltas[me.pid]) || 0;
        var detail = '';
        if (o.id === 'bonus150') detail = '꼴찌 +150점!';
        else if (o.id === 'bonus100') detail = '꼴찌 +100점!';
        else if (o.id === 'bonus50') detail = '꼴찌 +50점!';
        else if (o.id === 'next2') detail = '다음 문제를 맞히면 점수 2배!';
        else if (o.id === 'leaderMinus' && d.extra && d.extra.leader) detail = '1등 ' + d.extra.leader.nick + ' −100점!';
        else if (o.id === 'all50') detail = '모든 참가자 +50점!';
        else if (o.id === 'refill') detail = (d.extra && d.extra.refill) ? ((QS.ITEM_NAMES[d.extra.refill] || '아이템') + ' 1개 충전!') : '충전할 아이템이 없어요!';
        else if (o.id === 'blank') detail = '점수 변동 없음 — 다음엔 이기자!';
        el.roulettePhoneResult.innerHTML = '<span class="rrp-icon">' + (o.icon || '🎲') + '</span>' +
          '<b class="rrp-label">' + QS.esc(o.label || '') + '</b>' +
          '<span class="rrp-detail">' + QS.esc(detail) + '</span>' +
          (myDelta ? '<span class="rrp-delta ' + (myDelta > 0 ? 'plus' : 'minus') + '">내 점수 ' + (myDelta > 0 ? '+' : '') + myDelta + '점</span>' : '');
        el.roulettePhoneResult.classList.remove('hidden');
        el.roulettePhoneNote.textContent = '잠시 후 R5 파이널 분야 선택으로 이어져요!';
        sfx('rouletteWin');
        sfx(o.id === 'blank' ? 'wrong' : 'bonus');
        return;
      }
      var idx = ((d.index - (n - 1 - k)) % nOut + nOut) % nOut;
      renderRouletteGrid(idx);
      sfx('rouletteStep', { i: k });
      var wait = gaps[k]; k++;
      rouletteSpinTimer = setTimeout(step, wait);
    };
    step();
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

  // ================= v4: 방장 폰 TV 리모컨 상태 =================
  function onTvState(m) {
    if (el.hpBgmBtn) {
      el.hpBgmBtn.textContent = m.bgmOn ? '🎵 BGM ON' : '🔇 BGM OFF';
      el.hpBgmBtn.classList.toggle('off', !m.bgmOn);
    }
    if (el.hpSfxBtn) {
      el.hpSfxBtn.textContent = m.sfxOn ? '🔔 효과음 ON' : '🔇 효과음 OFF';
      el.hpSfxBtn.classList.toggle('off', !m.sfxOn);
    }
    if (el.hpRankBtn) el.hpRankBtn.textContent = m.rankOpen ? '🏆 랭킹 닫기' : '🏆 랭킹 열기';
    if (el.hpTvState) {
      el.hpTvState.textContent = '내 문제 ' + (m.customQCount || 0) + '개 · 출제 이력 ' + (m.seenCount || 0) + '개' +
        (m.rankOpen ? ' · 랭킹창 열림' : '');
    }
  }

  // ================= v4: ✏️ 내 문제 추가 (QR addq=1 · 방장 폰 패널) =================
  var aqType = 'short';   // v4.1: 기본값 단답형(정답 1개)
  function setAqType(t) {
    aqType = (t === 'choice') ? 'choice' : 'short';
    if (el.aqTypeShort) el.aqTypeShort.classList.toggle('sel', aqType === 'short');
    if (el.aqTypeChoice) el.aqTypeChoice.classList.toggle('sel', aqType === 'choice');
    if (el.aqShortBox) el.aqShortBox.classList.toggle('hidden', aqType !== 'short');
    if (el.aqChoiceBox) el.aqChoiceBox.classList.toggle('hidden', aqType !== 'choice');
  }
  function setAqMsg(text, kind) {
    if (!el.aqMsg) return;
    el.aqMsg.textContent = text || '';
    el.aqMsg.className = 'aq-msg' + (kind ? ' ' + kind : '');
  }
  function aqClearForm() {
    ['aqQuestion', 'aqOpt0', 'aqOpt1', 'aqOpt2', 'aqOpt3', 'aqExplain', 'aqAnswerText'].forEach(function (k) { if (el[k]) el[k].value = ''; });
    if (el.aqAnswer) el.aqAnswer.value = '0';
    if (el.aqImage) el.aqImage.value = '';
    if (el.aqPreview) { el.aqPreview.classList.add('hidden'); el.aqPreview.removeAttribute('src'); }
    addq.imageData = '';
  }
  function renderAqList(list) {
    addq.lists = Array.isArray(list) ? list : [];
    if (el.aqCount) el.aqCount.textContent = addq.lists.length + '개';
    if (!el.aqList) return;
    if (!addq.lists.length) {
      el.aqList.innerHTML = '<div class="aq-empty">아직 저장된 내 문제가 없어요.</div>';
      return;
    }
    el.aqList.innerHTML = addq.lists.map(function (q) {
      var ansLine = q.type === 'short'
        ? '정답: ' + QS.esc(q.answerText) + ' <small>(단답형)</small>'
        : '정답: ' + QS.LETTERS[q.answer] + ' · ' + QS.esc(q.options[q.answer]);
      return '<div class="aq-item"><div class="aq-item-q">' + QS.esc(q.question) + '</div>' +
        '<div class="aq-item-a">' + ansLine + '</div>' +
        '<button class="aq-del" type="button" data-id="' + QS.esc(q.id) + '">🗑 삭제</button></div>';
    }).join('');
  }
  function addqSend(msg) {
    if (addq.qr) {
      msg.pid = addq.pid;
      if (!addq.open || !addqNet.client) {
        setAqMsg('TV와 연결 중이에요… 잠시 후 다시 눌러 주세요.', 'warn');
        return false;
      }
      var txt = QS.pack(msg);
      if (txt == null) {
        setAqMsg('⚠ 보낼 내용이 너무 커요(사진 용량). 사진을 빼거나 더 작게 다시 시도해 주세요.', 'warn');
        return false;
      }
      return addqNet.client.publish(topics.toHost, txt);
    }
    msg.pid = me.pid;
    if (QS.pack(msg) == null) {
      setAqMsg('⚠ 보낼 내용이 너무 커요(사진 용량). 사진을 빼거나 더 작게 다시 시도해 주세요.', 'warn');
      return false;
    }
    return send(msg);
  }
  // v4: 420px JPEG dataURL 압축 — 공개 중계 PACK_LIMIT(48,000자) 안에 들어오도록 품질·크기를 자동으로 낮춰가며 맞춘다
  var AQ_IMG_MAX = 42000;
  function compressAqImage(img, maxDim, quality) {
    var w = img.width, h = img.height;
    var s = Math.min(1, maxDim / Math.max(w, h));
    var cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
    var cv = document.createElement('canvas');
    cv.width = cw; cv.height = ch;
    cv.getContext('2d').drawImage(img, 0, 0, cw, ch);
    return cv.toDataURL('image/jpeg', quality);
  }
  function fitAqImage(img) {
    var dims = [420, 320, 240];
    var quals = [0.72, 0.6, 0.5, 0.4, 0.3];
    var best = '';
    for (var di = 0; di < dims.length; di++) {
      for (var qi = 0; qi < quals.length; qi++) {
        var url = compressAqImage(img, dims[di], quals[qi]);
        if (!best || url.length < best.length) best = url;
        if (url.length <= AQ_IMG_MAX) return url;
      }
    }
    return best;
  }
  function handleAqImage(file) {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) { setAqMsg('사진은 6MB 이하만 넣을 수 있어요.', 'warn'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        try {
          var url = fitAqImage(img);
          if (url.length > AQ_IMG_MAX) {
            addq.imageData = '';
            el.aqPreview.classList.add('hidden');
            setAqMsg('사진이 너무 커서 보낼 수 없어요. 다른 사진을 써 주세요.', 'warn');
            return;
          }
          addq.imageData = url;
          el.aqPreview.src = url;
          el.aqPreview.classList.remove('hidden');
          setAqMsg('사진 첨부됨 (약 ' + Math.round(url.length / 1024) + 'KB · 420px JPEG) · TV에만 저장돼요.', 'ok');
        } catch (e) { setAqMsg('사진을 처리하지 못했어요.', 'warn'); }
      };
      img.onerror = function () { setAqMsg('사진을 읽지 못했어요.', 'warn'); };
      img.src = reader.result;
    };
    reader.onerror = function () { setAqMsg('파일을 읽지 못했어요.', 'warn'); };
    reader.readAsDataURL(file);
  }
  function submitAq() {
    var q = el.aqQuestion.value.replace(/\s+/g, ' ').trim();
    if (!q) { setAqMsg('질문을 입력해 주세요.', 'warn'); el.aqQuestion.focus(); return; }
    var item, explain = (el.aqExplain.value || '').trim().slice(0, 200);
    if (aqType === 'short') {
      // v4.1: 단답형 — 정답 1칸(+ 쉼표/슬래시로 복수 허용). 오답 보기 입력 불필요
      var ansTxt = (el.aqAnswerText && el.aqAnswerText.value || '').trim();
      if (!QS.CustomQ.splitAnswers(ansTxt).length) { setAqMsg('정답을 입력해 주세요.', 'warn'); if (el.aqAnswerText) el.aqAnswerText.focus(); return; }
      item = { type: 'short', question: q.slice(0, 200), answerText: ansTxt.slice(0, 120), explanation: explain };
    } else {
      var opts = [el.aqOpt0.value, el.aqOpt1.value, el.aqOpt2.value, el.aqOpt3.value].map(function (x) { return x.trim(); });
      var ans = Number(el.aqAnswer.value) || 0;
      if (opts.some(function (o) { return !o; })) { setAqMsg('보기 A·B·C·D를 모두 입력해 주세요.', 'warn'); return; }
      if (opts[0] === opts[1] || opts[0] === opts[2] || opts[0] === opts[3] || opts[1] === opts[2] || opts[1] === opts[3] || opts[2] === opts[3]) {
        setAqMsg('보기 4개는 서로 다른 내용이어야 해요.', 'warn'); return;
      }
      item = { question: q.slice(0, 200), options: opts, answer: ans, explanation: explain };
    }
    if (addq.imageData) item.image = addq.imageData;
    if (el.aqSave) el.aqSave.disabled = true;
    setAqMsg('📨 TV로 보내는 중…', '');
    addq.pending = true;
    var okSend = addqSend({ t: 'addq', item: item });
    if (!okSend) { addq.pending = false; if (el.aqSave) el.aqSave.disabled = false; return; }
    clearTimeout(addq.item);
    addq.item = setTimeout(function () {
      if (el.aqSave) el.aqSave.disabled = false;
      if (addq.pending) { addq.pending = false; setAqMsg('응답이 없어요. 다시 「TV로 저장」을 눌러 주세요.', 'warn'); }
    }, 1800);
  }
  function onAddqAck(m) {
    addq.pending = false;
    clearTimeout(addq.item);
    if (el.aqSave) el.aqSave.disabled = false;
    if (m && m.ok) {
      if (m.deleted) {
        setAqMsg('🗑 TV에서 삭제했어요!', 'ok');
        toast('🗑 TV에서 삭제됐어요!');
      } else {
        setAqMsg('✅ TV에 저장 완료!', 'ok');
        aqClearForm();
        toast('✅ TV에 저장 완료!', 2000);
      }
      if (m.list) renderAqList(m.list);
      else {
        // 목록이 안 왔으면 한 번 더 요청
        addqSend({ t: 'addqListReq' });
      }
    } else {
      setAqMsg('⚠ ' + ((m && m.reason) || '저장하지 못했어요.'), 'warn');
    }
  }
  function onAddqList(m) {
    if (m && m.list) renderAqList(m.list);
  }
  function bindAddqForm() {
    if (!el.aqQuestion || !el.aqSave || el.aqSave.__aqBound) return;
    el.aqSave.__aqBound = true;
    el.aqSave.addEventListener('click', submitAq);
    if (el.aqTypeShort) el.aqTypeShort.addEventListener('click', function () { setAqType('short'); });
    if (el.aqTypeChoice) el.aqTypeChoice.addEventListener('click', function () { setAqType('choice'); });
    setAqType(aqType);
    el.aqImage.addEventListener('change', function () { handleAqImage(el.aqImage.files && el.aqImage.files[0]); });
    if (el.aqPicClear) el.aqPicClear.addEventListener('click', function () {
      addq.imageData = ''; el.aqImage.value = ''; el.aqPreview.classList.add('hidden'); el.aqPreview.removeAttribute('src');
    });
    el.aqList.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.classList && t.classList.contains('aq-del')) {
        var id = t.getAttribute('data-id');
        if (id) addqSend({ t: 'addqDel', id: id });
      }
    });
    if (el.aqBack) el.aqBack.addEventListener('click', function () {
      if (addq.qr) return;
      showScreen('lobby');
      renderLobbyPanels();
    });
  }
  function openHostAddq() {
    if (!isHost()) return;
    addq.qr = false;
    bindAddqForm();
    showScreen('addq');
    if (el.aqTitle) el.aqTitle.textContent = '✏️ 우리집 내 문제 추가';
    if (el.aqBack) el.aqBack.classList.remove('hidden');
    if (el.aqState) el.aqState.textContent = '👑 방장 폰 · 여기서 「TV로 저장」을 누르면 거실 TV에 바로 저장돼요.';
    setAqMsg('', '');
    addqSend({ t: 'addqListReq' });
  }
  var addqNet = { client: null, gen: 0, idx: 0, open: false, timer: 0, failTimer: 0 };
  function startAddqQrMode() {
    addq.qr = true;
    addq.pid = QS.uid('aq');
    roomCode = QS.normalizeCode(params.get('room') || '');
    bindAddqForm();
    showScreen('addq');
    if (el.aqTitle) el.aqTitle.textContent = '✏️ 우리집 내 문제 추가';
    if (el.aqBack) el.aqBack.classList.add('hidden');
    if (params.has('debug')) window.__qsAddq = addq;
    if (roomCode.length !== 6) {
      if (el.aqState) el.aqState.textContent = '⚠ 방 코드가 없어요. TV 화면의 QR을 다시 찍어 주세요.';
      if (el.aqSave) el.aqSave.disabled = true;
      return;
    }
    topics = QS.topics(roomCode);
    if (el.aqState) el.aqState.textContent = '📡 TV에 연결하는 중…';
    addqConnect();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      if (!addqNet.open) addqConnect();
    });
  }
  function addqConnect() {
    addqNet.gen++;
    var g = addqNet.gen;
    clearTimeout(addqNet.timer); addqNet.timer = 0;
    clearTimeout(addqNet.failTimer); addqNet.failTimer = 0;
    if (addqNet.client) { try { addqNet.client.end(); } catch (e) {} addqNet.client = null; }
    addqNet.open = false; addq.open = false;
    var b = QS.BROKERS[addqNet.idx % QS.BROKERS.length];
    var client = new QS.Mqtt({
      url: b.url, user: b.user, pass: b.pass,
      clientId: 'qs-aq-' + QS.randId(8), keepalive: 30, connectTimeout: 5000,
      onConnect: function () {
        if (g !== addqNet.gen) return;
        addqNet.open = true; addq.open = true;
        client.subscribe(topics.toPlayer(addq.pid));
        if (el.aqState) el.aqState.textContent = '✅ TV에 연결됐어요. 문제를 적고 「TV로 저장」을 누르세요!';
        addqSend({ t: 'addqListReq' });
      },
      onMessage: function (topic, text) {
        if (g !== addqNet.gen) return;
        var m = QS.unpack(text);
        if (!m || !m.t) return;
        if (m.t === 'addqAck') onAddqAck(m);
        else if (m.t === 'addqList') onAddqList(m);
      },
      onClose: function () {
        if (g !== addqNet.gen) return;
        addqNet.open = false; addq.open = false;
        addqNet.idx++;
        if (phase === 'addq' && el.aqState) el.aqState.textContent = '⚠ 연결이 끊겨 다시 연결하는 중…';
        addqNet.timer = setTimeout(function () { if (g === addqNet.gen) addqConnect(); }, 400);
      }
    });
    addqNet.client = client;
    client.connect();
    addqNet.failTimer = setTimeout(function () {
      if (g === addqNet.gen && !addqNet.open) { addqNet.idx++; addqConnect(); }
    }, 6000);
  }

  init();
})();
