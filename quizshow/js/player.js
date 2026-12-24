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

  var peer = null;
  var conn = null;
  var connTimer = 0;
  var attemptOpen = false;
  var send = function () {};
  var demoListenersReady = false;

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
    el.backBtn.addEventListener('click', function () { cleanupPeer(); showScreen('join'); });
    el.discRetry.addEventListener('click', function () { hideDisconnect(); connect(); });
    el.itemFreeze.addEventListener('click', function () { openSheet('freeze'); });
    el.itemFog.addEventListener('click', function () { openSheet('fog'); });
    el.sheetCancel.addEventListener('click', hideSheet);
    el.sheetBackdrop.addEventListener('click', function (e) { if (e.target === el.sheetBackdrop) hideSheet(); });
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

    showScreen('connect');
    setBusy();
    connect();
  }

  // ---------------- 연결 ----------------
  function setBusy() {
    el.connectSpin.classList.remove('hidden');
    el.connectErrBox.classList.add('hidden');
    el.connectTitle.classList.remove('hidden');
    el.connectTitle.textContent = 'TV에 연결하는 중…';
    el.connectText.classList.remove('hidden');
    el.connectText.textContent = '잠시만 기다려 주세요';
  }

  function connectFailed(msg) {
    clearTimeout(connTimer);
    cleanupPeer();
    el.connectSpin.classList.add('hidden');
    el.connectTitle.textContent = '연결하지 못했어요';
    el.connectText.textContent = '';
    el.connectErrText.textContent = msg || '알 수 없는 오류가 발생했어요.';
    el.connectErrBox.classList.remove('hidden');
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { s.remove(); reject(new Error('script load failed')); };
      document.head.appendChild(s);
    });
  }

  function ensurePeerLib() {
    if (window.Peer) return Promise.resolve(true);
    return loadScript('lib/peerjs.min.js').catch(function () {}).then(function () {
      if (window.Peer) return true;
      return loadScript('https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js').catch(function () {}).then(function () {
        return !!window.Peer;
      });
    });
  }

  function cleanupPeer() {
    try { if (conn) conn.close(); } catch (e) {}
    try { if (peer) peer.destroy(); } catch (e) {}
    conn = null; peer = null;
  }

  function connect() {
    clearTimeout(connTimer);
    if (DEMO) { connectDemo(); return; }

    ensurePeerLib().then(function (ok) {
      if (!ok) { connectFailed('연결 라이브러리를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); return; }
      cleanupPeer();
      attemptOpen = false;
      try { peer = new window.Peer({ debug: 0 }); }
      catch (e) { connectFailed('연결을 시작하지 못했어요.'); return; }

      connTimer = setTimeout(function () {
        if (!attemptOpen) connectFailed('TV 화면에 연결하지 못했어요. 방 코드와 인터넷 연결을 확인해 주세요.');
      }, 12000);

      peer.on('open', function () {
        if (!peer) return;
        try { conn = peer.connect(QS.ID_PREFIX + roomCode, { reliable: true }); }
        catch (e) { connectFailed('연결을 시작하지 못했어요.'); return; }

        conn.on('open', function () {
          attemptOpen = true;
          clearTimeout(connTimer);
          send = function (msg) { try { conn.send(msg); } catch (e) {} };
          send({ t: 'hello', pid: me.pid, nick: me.nick, avatar: me.avatar });
          hideDisconnect();
        });
        conn.on('data', function (m) { handleHostMessage(m); });
        conn.on('close', function () { if (attemptOpen) showDisconnect(); });
        conn.on('error', function () {
          if (!attemptOpen) connectFailed('TV와 연결하지 못했어요. 방 코드를 확인해 주세요.');
          else showDisconnect();
        });
      });

      peer.on('error', function (err) {
        if (attemptOpen) { showDisconnect(); return; }
        var type = err && err.type;
        if (type === 'peer-unavailable') connectFailed('TV를 찾을 수 없어요. TV 화면의 6자리 방 코드를 다시 확인해 주세요.');
        else if (type === 'network' || type === 'server-error' || type === 'socket-error' || type === 'socket-closed') {
          connectFailed('연결 서버에 접속하지 못했어요. 인터넷 연결을 확인해 주세요.');
        } else connectFailed('연결 오류가 발생했어요. (' + (type || '알 수 없음') + ')');
      });

      peer.on('disconnected', function () {
        if (phase !== 'join' && phase !== 'connect' && peer) { try { peer.reconnect(); } catch (e) {} }
      });
    });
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
    send = function (msg) {
      try { window.parent.postMessage({ source: 'qs-guest', msg: msg }, '*'); } catch (e) {}
    };
    try {
      window.parent.postMessage({ source: 'qs-guest', hello: { pid: me.pid, nick: me.nick, avatar: me.avatar } }, '*');
    } catch (e) {}
    clearTimeout(connTimer);
    connTimer = setTimeout(function () {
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
        clearTimeout(connTimer);
        players = msg.players || [];
        showLobby();
        break;
      case 'question':
        clearTimeout(connTimer);
        players = msg.players || players;
        showQuestion(msg);
        break;
      case 'reveal':
        clearTimeout(connTimer);
        players = msg.players || players;
        showReveal(msg);
        break;
      case 'final':
        clearTimeout(connTimer);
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
        if (msg.ok === false) {
          toast((msg.reason === 'late' || msg.reason === 'timeout') ? '⏰ 시간이 끝나 제출되지 않았어요!' : '제출하지 못했어요 😥');
        }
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
    pendingItemKind = null;
    used = { freeze: false, fog: false };
    showScreen('lobby');
    el.lobbyMe.innerHTML = '<span class="mc-av">' + QS.esc(me.avatar) + '</span><span>' + QS.esc(me.nick) + '</span>';
    var active = (players || []).filter(function (p) { return p.connected; }).length;
    el.lobbyCount.textContent = active ? '현재 ' + active + '명이 대기 중이에요' : '';
  }

  // ---------------- 문제 화면 ----------------
  function showQuestion(q) {
    clearTimers(); clearEffects(); hideSheet();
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
    send({ t: 'answer', qIndex: curQ.index, choice: i });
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

  function fireItem(kind, targetPid) {
    hideSheet();
    if (used[kind] || pendingItemKind) return;
    pendingItemKind = kind;
    updateItems();
    send({ t: 'item', kind: kind, targetPid: targetPid });
    toast('🎯 발사 중…');
    clearTimeout(ackTimer);
    ackTimer = setTimeout(function () {
      if (pendingItemKind) { pendingItemKind = null; updateItems(); toast('응답이 없어요. 다시 눌러 주세요.'); }
    }, 4000);
  }

  function onItemAck(m) {
    clearTimeout(ackTimer);
    pendingItemKind = null;
    used[m.kind] = true;
    updateItems();
    toast((m.kind === 'freeze' ? '🧊 ' : '🌫️ ') + (m.toNick || '상대') + '에게 명중!');
    try { if (navigator.vibrate) navigator.vibrate([30, 30]); } catch (e) {}
  }

  function onItemReject(m) {
    clearTimeout(ackTimer);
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
