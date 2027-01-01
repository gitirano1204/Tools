/* 신영네 파티 v5.2 — TV 호스트 확장 (host52.js)
 *  - 신규 미니게임 10종 TV 무대 + 틀린그림찾기 60초 + 두더지 3-2-1
 *  - 🎮 미니게임 천국(아케이드) 메뉴
 *  - TV→폰 시선 전환 '📱 폰 화면을 보세요!' 3-2-1 유예 오버레이
 *  - 🎙️ 사회자 목소리: 기본 MC MP3 / 가족 목소리 녹음(IndexedDB) / TTS 폴백 + 녹음 모달
 */
(function () {
  'use strict';
  var QS = window.QS;
  if (!QS) return;
  var H = null;        // hooks from host.js
  function $(s) { return document.querySelector(s); }
  function esc(s) { return QS.esc(s); }
  function now() { return Date.now(); }

  var st = {
    lastM52: null, lastM52Result: null, lastArcade: null, lastOdd: null, lastOddResult: null, lastMole: null,
    g52: null, tick: 0, graceTimer: 0, graceTick: 0, oddBoardIdx: 0, oddCycle: 0, oddProg: {},
    voiceRec: null, voiceKey: null, voiceRecTimer: 0, voiceMsg: ''
  };

  function eng() { return H ? H.engine() : null; }
  function sfx(n, o) { try { if (H) H.sfx(n, o); } catch (e) {} }
  function bgm(n) { try { if (H) H.bgm(n); } catch (e) {} }
  function bc(msg) { try { if (H) H.broadcast(msg); } catch (e) {} }
  function sendTo(pid, msg) { try { if (H) H.sendTo(pid, msg); } catch (e) {} }

  // ================= 🔊 사회자 음성 (MC MP3 / 가족 녹음 / TTS 폴백) =================
  // MC 멘트 폴백 문구는 audio.js 의 보이스 카탈로그(MC_LABELS)에서 그대로 가져온다
  function ttsText(key) {
    try { if (QS.Audio && QS.Audio.voiceLabel) return QS.Audio.voiceLabel(key) || ''; } catch (e) {}
    return '';
  }
  var lastSay = { key: '', at: 0 };
  function say(key, opt) {
    var A = QS.Audio;
    if (!key) return false;
    // 같은 멘트가 0.8초 안에 중복 재생되지 않게
    var tn = now();
    if (lastSay.key === key && tn - lastSay.at < 800) return false;
    lastSay.key = key; lastSay.at = tn;
    var played = false;
    try { if (A && A.voice) played = A.voice(key, opt); } catch (e) {}
    if (played) return true;
    // 폴백: 브라우저 TTS (켜져 있고 한국어 음성이 있을 때)
    if (H && H.TTS && H.TTS.enabled && H.TTS.canUse()) {
      try { H.TTS.speak(ttsText(key)); } catch (e2) {}
      return true;
    }
    return false;
  }
  function sayOne(keys) {
    if (!keys || !keys.length) return false;
    var k = keys[Math.floor(Math.random() * keys.length)];
    return say(k);
  }
  // 미니게임별 MC 멘트 (TV 주시 + 폰 컨트롤러 게임들)
  var GAME_VOICE = {
    dice: ['game_dice'], blockpull: ['game_block'],
    count31: ['game_bomb', 'bomb1'], mash: ['game_pencil'], zoomout: ['game_zoomout'],
    cup: ['game_cup'], mole: ['game_mole'], odd: ['mini_start'], traffic: ['game_traffic'], simon: ['game_simon'], stop: ['game_stop'],
    montage: ['mini_start', 'mstart1'], receipt: ['mini_start', 'mstart1'], bombtoss: ['bomb1', 'bomb2']
  };
  function unlockAll() {
    try { if (QS.Audio && QS.Audio.unlock) QS.Audio.unlock(); } catch (e) {}
    // speechSynthesis 언락: 첫 사용자 제스처에서 무음 발화로 잠금 해제
    try {
      if (window.speechSynthesis) {
        window.speechSynthesis.resume && window.speechSynthesis.resume();
        var u = new SpeechSynthesisUtterance(' ');
        u.volume = 0; u.lang = 'ko-KR';
        window.speechSynthesis.speak(u);
      }
    } catch (e2) {}
    if (H && H.TTS) { try { H.TTS.init(); } catch (e3) {} }
  }

  // ================= ⏱ 3-2-1 유예 오버레이 (TV) =================
  function tvGrace(until, sub, onDone, voiceKey) {
    var el = H.el;
    if (!el.tvGrace) { if (onDone) onDone(); return; }
    clearInterval(st.graceTick);
    clearTimeout(st.graceTimer);
    el.tvGrace.classList.remove('hidden');
    el.tvGrace.classList.remove('counting');
    if (el.tgSub) el.tgSub.textContent = sub || '곧 시작합니다!';
    var last = '';
    var saidBanner = false, saidCount = false;
    var tick = function () {
      var rem = until - now();
      if (rem <= 0) {
        clearInterval(st.graceTick); st.graceTick = 0;
        el.tvGrace.classList.add('hidden');
        sfx('go');
        if (onDone) onDone();
        return;
      }
      if (rem > QS.M52_GRACE_MS) {
        // 게임명·규칙 배너 단계 (아직 카운트다운 전) — 이때 게임 멘트를 말한다
        if (el.tgNum) el.tgNum.textContent = '';
        el.tvGrace.classList.remove('counting');
        if (el.tgSub && sub) el.tgSub.textContent = sub;
        if (!saidBanner) { saidBanner = true; sayOne(voiceKey && voiceKey.length ? voiceKey : ['lookphone']); }
        return;
      }
      if (!saidCount) { saidCount = true; el.tvGrace.classList.add('counting'); say('count321'); }
      var n = String(Math.max(1, Math.min(3, Math.ceil(rem / 1000))));
      if (n !== last) {
        last = n;
        if (el.tgNum) { el.tgNum.textContent = n; el.tgNum.classList.remove('pop'); void el.tgNum.offsetWidth; el.tgNum.classList.add('pop'); }
        sfx('countdown', { n: Number(n) });
      }
    };
    tick();
    st.graceTick = setInterval(tick, 60);
  }

  // ================= 🎰 미니게임 룰렛 (TV) =================
  function tvMiniRoulette(p) {
    var el = H.el;
    st.lastMRoul = p; st.mRoulTick = [];
    H.beginState('miniRoulette', 'MROUL-R' + p.round);
    H.showScene('g52');
    el.g52Chip.textContent = '🎰 R' + p.round + ' 보너스 미니게임 룰렛!';
    el.g52Cat.textContent = '🎰 미니게임 룰렛';
    if (el.g52Timer) el.g52Timer.textContent = '';
    var cells = p.slots.map(function (g, i) {
      return '<div class="mr-cell" data-i="' + i + '"><span class="mr-ico"><img src="' + esc(g.img || '') + '" alt=""></span><b class="mr-name">' + esc(g.name) + '</b></div>';
    }).join('');
    el.g52Stage.innerHTML = '<div class="mr-wrap"><div class="mr-title">🎰 보너스 미니게임 룰렛!</div>' +
      '<div class="mr-sub">어떤 미니게임이 걸릴까요?! 최근에 나온 게임은 안 나와요!</div>' +
      '<div class="mr-grid" id="mrGrid">' + cells + '</div>' +
      '<div class="mr-hint" id="mrHint">돌아가는 룰렛을 지켜보세요…</div></div>';
    var grid = $('#mrGrid');
    var cellsEl = grid ? grid.querySelectorAll('.mr-cell') : [];
    var S = 24 + p.finalIdx + (p.finalIdx === 0 ? 12 : 0) + 12;  // 여러 바퀴 뒤 finalIdx 착지
    S = 24 + ((p.finalIdx - 24 % 12 + 12) % 12) + 12;           // S % 12 === finalIdx 보장
    var spinMs = p.spinMs || 3600;
    var lastIdx = -1;
    for (var i = 0; i <= S; i++) {
      (function (i) {
        var f = i / S;
        var t = spinMs * (1 - Math.sqrt(Math.max(0, 1 - f)));
        st.mRoulTick.push(setTimeout(function () {
          if (!st.lastMRoul || st.lastMRoul !== p) return;
          var idx = i % 12;
          if (lastIdx >= 0 && cellsEl[lastIdx]) cellsEl[lastIdx].classList.remove('hot');
          if (cellsEl[idx]) cellsEl[idx].classList.add('hot');
          lastIdx = idx;
          sfx('rouletteStep', { i: i });
        }, t));
      })(i);
    }
    sfx('round');
    bgm('mini');
    sayOne(['rlt1', 'rlt2']);
  }
  function tvMiniRouletteResult(d) {
    var el = H.el;
    for (var i = 0; i < st.mRoulTick.length; i++) clearTimeout(st.mRoulTick[i]);
    st.mRoulTick = [];
    var grid = $('#mrGrid');
    if (grid) {
      var cellsEl = grid.querySelectorAll('.mr-cell');
      for (var j = 0; j < cellsEl.length; j++) { cellsEl[j].classList.remove('hot'); cellsEl[j].classList.toggle('win', j === d.idx); }
    }
    var hint = $('#mrHint');
    if (hint) hint.innerHTML = '🎉 <b>' + esc(d.picked.icon) + ' ' + esc(d.picked.name) + '</b> 당첨!!';
    el.g52Stage.insertAdjacentHTML('beforeend',
      '<div class="mr-banner" id="mrBanner"><span class="mr-b-ico"><img src="' + esc(d.picked.img || '') + '" alt=""></span>' +
      '<div class="mr-b-txt"><b>' + esc(d.picked.icon) + ' ' + esc(d.picked.name) + '</b><small>' + esc(d.picked.sub || '') + '</small>' +
      '<em>잠시 후 폰 화면을 보세요! 3-2-1 뒤 시작!</em></div></div>');
    sfx('rouletteWin'); sfx('fanfare'); sfx('applause');
    say('roulette_win');
    try { launchFx('🎉'); } catch (e) {}
  }
  function launchFx(sym) {
    var layer = document.getElementById('fxLayer');
    if (!layer) return;
    var chars = ['🎉', '✨', '🎊', '⭐', '💫', '🪅'];
    for (var i = 0; i < 26; i++) {
      var s = document.createElement('span');
      s.className = 'fx-piece';
      s.textContent = (Math.random() < 0.5 ? sym : chars[Math.floor(Math.random() * chars.length)]);
      s.style.left = (Math.random() * 100) + '%';
      s.style.animationDelay = (Math.random() * 0.25) + 's';
      s.style.fontSize = (18 + Math.random() * 26) + 'px';
      layer.appendChild(s);
      (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2200); })(s);
    }
  }

  // ================= 🎙️ 목소리 설정 모달 =================
  function voiceModalOpen() {
    var m = $('#voiceModal');
    if (!m) return;
    renderVoiceGrid();
    syncVoiceToggles();
    m.classList.remove('hidden');
  }
  function voiceModalClose() { var m = $('#voiceModal'); if (m) m.classList.add('hidden'); stopRec(); }
  function syncVoiceToggles() {
    var A = QS.Audio;
    var onB = $('#voiceOnBtn');
    if (onB && A) { onB.textContent = A.voiceOn ? '🔊 ON' : '🔇 OFF'; onB.classList.toggle('off', !A.voiceOn); }
    var sl = $('#bgmVol'), vv = $('#bgmVolVal');
    if (sl && A) { sl.value = String(Math.round((A.vol == null ? 1 : A.vol) * 100)); if (vv) vv.textContent = sl.value + '%'; }
  }
  function renderVoiceGrid() {
    var box = $('#voiceGrid');
    if (!box) return;
    var A = QS.Audio;
    var keys = A && A.voiceKeys ? A.voiceKeys() : [];
    box.innerHTML = keys.map(function (k) {
      var has = A.voiceHas ? A.voiceHas(k) : false;
      var rec = st.voiceKey === k;
      return '<div class="vrow' + (has ? ' custom' : '') + (rec ? ' rec' : '') + '" data-vkey="' + k + '">' +
        '<div class="vrow-top"><b class="vrow-label">' + esc(A.voiceLabel(k)) + '</b>' +
        '<span class="vrow-badge">' + (rec ? '● 녹음 중…' : (has ? '🎙 가족 녹음' : '기본 MC 음성')) + '</span></div>' +
        '<div class="vrow-btns">' +
        (rec
          ? '<button type="button" class="pill-btn danger vstop" data-vact="stop">■ 녹음 끝내기</button>'
          : '<button type="button" class="pill-btn primary vrec" data-vact="rec">🎙 녹음</button>') +
        '<button type="button" class="pill-btn" data-vact="play"' + (rec ? ' disabled' : '') + '>▶ 듣기</button>' +
        '<button type="button" class="pill-btn ghost" data-vact="reset"' + (has && !rec ? '' : ' disabled') + '>↺ 기본으로</button>' +
        '</div></div>';
    }).join('');
    var msg = $('#voiceMsg');
    if (msg) msg.textContent = st.voiceMsg || '';
  }
  function stopRec() {
    if (st.voiceRec && st.voiceRec.state === 'recording') { try { st.voiceRec.stop(); } catch (e) {} }
    if (st.voiceRecTimer) { clearTimeout(st.voiceRecTimer); st.voiceRecTimer = 0; }
  }
  function startRec(key) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      st.voiceMsg = '이 브라우저/기기는 녹음을 지원하지 않아요. (기본 MC 음성은 그대로 재생돼요)';
      renderVoiceGrid(); return;
    }
    stopRec();
    st.voiceMsg = '🎙 마이크 권한을 허용해 주세요…';
    renderVoiceGrid();
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var chunks = [];
      var mr = new MediaRecorder(stream);
      st.voiceRec = mr;
      mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = function () {
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        st.voiceRec = null;
        if (!chunks.length) { st.voiceKey = null; st.voiceMsg = '녹음이 비어 있어요. 다시 시도해 주세요.'; renderVoiceGrid(); return; }
        var blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        var k = st.voiceKey;
        st.voiceKey = null;
        if (k && QS.Audio && QS.Audio.voiceSet) {
          QS.Audio.voiceSet(k, blob, function (ok) {
            st.voiceMsg = ok ? ('✅ 「' + QS.Audio.voiceLabel(k) + '」 가족 목소리를 저장했어요! 이제 기본 음성 대신 재생돼요.') : '저장하지 못했어요.';
            renderVoiceGrid();
          });
        }
        renderVoiceGrid();
      };
      st.voiceKey = key;
      st.voiceMsg = '● 녹음 중… (최대 6초, 다 말하면 녹음 끝내기)';
      mr.start();
      st.voiceRecTimer = setTimeout(function () { stopRec(); }, 6000);
      renderVoiceGrid();
    }).catch(function () {
      st.voiceKey = null;
      st.voiceMsg = '마이크 권한이 거부됐어요. 브라우저 주소창의 마이크 권한을 허용해 주세요.';
      renderVoiceGrid();
    });
  }
  function bindVoiceModal() {
    var m = $('#voiceModal');
    if (H.el.voiceBtn) H.el.voiceBtn.addEventListener('click', voiceModalOpen);
    var cl = $('#voiceClose');
    if (cl) cl.addEventListener('click', voiceModalClose);
    if (m) m.addEventListener('click', function (e) { if (e.target === m) voiceModalClose(); });
    var onB = $('#voiceOnBtn');
    if (onB) onB.addEventListener('click', function () {
      var A = QS.Audio; if (!A) return;
      A.setVoiceOn(!A.voiceOn); syncVoiceToggles();
      if (A.voiceOn) say('correct');
    });
    var sl = $('#bgmVol');
    if (sl) sl.addEventListener('input', function () {
      if (QS.Audio && QS.Audio.setVolume) QS.Audio.setVolume(Number(sl.value) / 100);
      var vv = $('#bgmVolVal'); if (vv) vv.textContent = sl.value + '%';
    });
    var grid = $('#voiceGrid');
    if (grid) grid.addEventListener('click', function (e) {
      var b = e.target;
      while (b && b !== grid && !(b.getAttribute && b.getAttribute('data-vact'))) b = b.parentNode;
      if (!b || b === grid) return;
      var row = b; while (row && row !== grid && !(row.getAttribute && row.getAttribute('data-vkey'))) row = row.parentNode;
      var key = row ? row.getAttribute('data-vkey') : null;
      var act = b.getAttribute('data-vact');
      if (!key) return;
      var A = QS.Audio;
      if (act === 'rec') startRec(key);
      else if (act === 'stop') stopRec();
      else if (act === 'play') { if (A && A.voice) { A.voice(key); } }
      else if (act === 'reset') {
        st.voiceMsg = '↺「' + A.voiceLabel(key) + '」 기본 MC 음성으로 되돌렸어요.';
        A.voiceClear(key, function () { renderVoiceGrid(); });
      }
    });
  }

  // ================= 🎮 미니게임 천국 =================
  function arcadePayload() {
    var e = eng();
    return e.arcadePayload ? e.arcadePayload(null) : { t: 'arcade', at: 'menu', games: QS.MINIGAME_IDS, players: e.playerList() };
  }
  function renderArcade(d) {
    var e = eng();
    var body = H.el.arcadeBody;
    if (!body) return;
    var players = QS.rankPlayers(d.players || e.playerList());
    var scoreHtml = players.length ? players.map(function (p) {
      var medal = p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : p.rank;
      return '<div class="arc-sc r' + p.rank + '"><span class="arc-sc-rk">' + medal + '</span>' + QS.avatarHtml(p.avatar) + '<span class="arc-sc-nick">' + esc(p.nick) + '</span><b>' + QS.fmt(p.score) + '</b></div>';
    }).join('') : '<div class="arc-empty">폰으로 입장하면 점수가 여기에 쌓여요!</div>';
    var cards = QS.MINIGAMES.map(function (g) {
      var played = (d.played || []).indexOf(g.id) >= 0;
      return '<button type="button" class="arc-card' + (played ? ' played' : '') + '" data-arc="' + g.id + '">' +
        '<span class="arc-card-img"><img src="' + esc(g.img || '') + '" alt=""></span>' +
        '<b class="arc-card-name">' + g.icon + ' ' + esc(g.name) + '</b>' +
        '<small class="arc-card-sub">' + esc(g.sub) + '</small>' +
        '<span class="arc-card-bonus">+' + esc(g.bonus) + '</span>' +
        (played ? '<span class="arc-card-done">✓ 플레이</span>' : '') +
        '</button>';
    }).join('');
    body.innerHTML =
      '<div class="arc-hero"><div class="arc-hero-txt"><b>🎮 미니게임 천국</b><small>퀴즈 없이 미니게임만 골라서 연속 플레이! · 카드를 누르거나 방장 폰에서 골라요</small></div>' +
      '<button type="button" class="big-btn primary arc-random" id="arcRandomBtn">🎲 랜덤 출격</button></div>' +
      '<div class="arc-grid">' + cards + '</div>' +
      '<div class="arc-scores"><span class="arc-scores-t">🏆 천국 점수판</span>' + scoreHtml + '</div>';
    var rb = $('#arcRandomBtn');
    if (rb) rb.addEventListener('click', function () { unlockAll(); e.arcadeRandom(); });
  }
  function bindArcade() {
    if (H.el.arcadeBtn) H.el.arcadeBtn.addEventListener('click', function () {
      var e = eng(); if (!e || e.phase !== 'lobby') return;
      unlockAll();
      sayOne(['mini_intro', 'start']);
      sfx('start');
      e.startArcade();
    });
    if (H.el.arcadeExitBtn) H.el.arcadeExitBtn.addEventListener('click', function () {
      var e = eng(); if (!e) return;
      if (e.mode === 'arcade') e.exitArcade();
    });
    if (H.el.arcadeBody) H.el.arcadeBody.addEventListener('click', function (ev) {
      var t = ev.target;
      while (t && t !== H.el.arcadeBody && !(t.getAttribute && t.getAttribute('data-arc'))) t = t.parentNode;
      if (!t || t === H.el.arcadeBody) return;
      var e = eng(); if (!e || e.mode !== 'arcade' || e.phase !== 'arcade') return;
      unlockAll();
      e.arcadePick(t.getAttribute('data-arc'));
    });
  }

  // ================= 진행 바 공용 =================
  function progHtml(players, prog) {
    return (players || []).map(function (p) {
      var v = prog && prog[p.pid] ? prog[p.pid] : null;
      var label = v == null ? '—' : (v.score + '점');
      return '<div class="gprog-row" data-pid="' + esc(p.pid) + '"><span class="gprog-av">' + QS.avatarHtml(p.avatar) + '</span>' +
        '<span class="gprog-nick">' + esc(p.nick) + '</span><b class="gprog-val">' + esc(label) + '</b></div>';
    }).join('');
  }
  function setProg(pid, score, extra) {
    var box = $('#g52ProgBox');
    if (!box) return;
    var row = box.querySelector('.gprog-row[data-pid="' + pid + '"]');
    if (!row) return;
    var v = row.querySelector('.gprog-val');
    if (v) v.textContent = (score != null ? (score + '점') : '—') + (extra ? (' ' + extra) : '');
  }

  // ================= 신규 미니게임 TV 무대 =================
  var TVG = {};   // gid -> { start(p) }

  TVG.dice = {
    start: function (p) {
      var d = p.data, g = st.g52;
      H.el.g52Stage.innerHTML =
        '<div class="tv-dice">' +
        '<div class="tv-dice-title">🎲 주사위를 굴려라! <b>가장 큰 눈</b>의 위치 버튼을 눌러라!</div>' +
        '<div class="tv-dice-board">' +
        '<div class="td-slot td-top"><span class="td-hint">🟢 초록</span><div class="td-die" id="tdDie0"></div></div>' +
        '<div class="td-slot td-bl"><span class="td-hint">🔴 빨강</span><div class="td-die" id="tdDie1"></div></div>' +
        '<div class="td-slot td-br"><span class="td-hint">🔵 파랑</span><div class="td-die" id="tdDie2"></div></div>' +
        '</div>' +
        '<div class="tv-dice-info"><span id="tdRound">1 / ' + d.rounds.length + '</span><span id="tdMsg">주사위 굴리는 중…</span></div>' +
        '</div><div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div>';
      var lastR = -1, lastPhase = '';
      clearInterval(g.tick);
      g.tick = setInterval(function () {
        if (!st.g52 || st.g52.gid !== 'dice') return;
        var e = now() - g.startAt;
        if (e < 0) return;
        var r = Math.floor(e / d.roundMs);
        if (r >= d.rounds.length) { var rr = $('#tdRound'); if (rr) rr.textContent = d.rounds.length + ' / ' + d.rounds.length; return; }
        var inR = e - r * d.roundMs;
        var rolling = inR < d.rollMs;
        var round = d.rounds[r];
        if (r !== lastR) { lastR = r; var rEl = $('#tdRound'); if (rEl) rEl.textContent = (r + 1) + ' / ' + d.rounds.length; }
        if (rolling) {
          if (lastPhase !== 'roll' + r) { lastPhase = 'roll' + r; sfx('whoosh'); }
          for (var i = 0; i < 3; i++) {
            var el = $('#tdDie' + i);
            if (el) el.innerHTML = QS.diceFaceSvg(1 + Math.floor(Math.random() * 9));
          }
          var m0 = $('#tdMsg'); if (m0) m0.textContent = '🎲 주사위 굴리는 중…';
        } else {
          if (lastPhase !== 'show' + r) {
            lastPhase = 'show' + r;
            for (var j = 0; j < 3; j++) { var e2 = $('#tdDie' + j); if (e2) e2.innerHTML = QS.diceFaceSvg(round.d[j]); }
            var m1 = $('#tdMsg'); if (m1) m1.textContent = '👉 가장 큰 눈의 위치 버튼!';
            sfx('pop');
            var big = $('#tdDie' + round.max);
            if (big) big.classList.add('win');
            for (var k = 0; k < 3; k++) if (k !== round.max) { var o = $('#tdDie' + k); if (o) o.classList.remove('win'); }
          }
        }
      }, 90);
    }
  };

  TVG.blockpull = {
    start: function (p) {
      var d = p.data, g = st.g52;
      var colors = ['block_red.png', 'block_green.png', 'block_blue.png'];
      var names = ['🔴 빨강', '🟢 초록', '🔵 파랑'];
      var blockMs = d.blockMs || 500;
      var seq = d.seq || [];
      H.el.g52Stage.innerHTML =
        '<div class="tv-block">' +
        '<div class="tv-block-main"><div class="tb-title">🧱 TV에 뜬 블록과 <b>같은 색 버튼</b>을 눌러라!</div>' +
        '<div class="tb-now" id="tbNow"><img id="tbNowImg" src="assets/v52/' + colors[seq[0] || 0] + '" alt=""><b id="tbNowName">' + names[seq[0] || 0] + '</b></div>' +
        '<div class="tb-prog"><i id="tbBar"></i></div>' +
        '<div class="tb-next" id="tbNext"></div></div>' +
        '<div class="tb-side"><div class="tb-rule">✅ 같은 색 +10 · ❌ 틀리면 잠깐 정지!<br>15초 동안 최대한 많이!<br><b>폰은 색 버튼만!</b></div>' +
        '<div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div></div>' +
        '</div>';
      var lastIdx = -1;
      clearInterval(g.tick);
      g.tick = setInterval(function () {
        if (!st.g52 || st.g52.gid !== 'blockpull') return;
        var e = now() - g.startAt;
        if (e < 0) return;
        var idx = Math.floor(e / blockMs);
        if (idx >= seq.length) { var bar0 = $('#tbBar'); if (bar0) bar0.style.width = '0%'; return; }
        if (idx !== lastIdx) {
          lastIdx = idx;
          var c = seq[idx];
          var img = $('#tbNowImg'), nm = $('#tbNowName'), bx = $('#tbNow');
          if (img) img.src = 'assets/v52/' + colors[c];
          if (nm) nm.textContent = names[c];
          if (bx) { bx.className = 'tb-now tb-' + c + ' pop'; void bx.offsetWidth; }
          var nx = '';
          for (var k = 1; k <= 6 && idx + k < seq.length; k++) nx += '<i class="tb-nx tb-' + seq[idx + k] + '"><img src="assets/v52/' + colors[seq[idx + k]] + '" alt=""></i>';
          var nxEl = $('#tbNext'); if (nxEl) nxEl.innerHTML = nx;
        }
        var bar = $('#tbBar'); if (bar) bar.style.width = Math.min(100, ((e % blockMs) / blockMs) * 100).toFixed(1) + '%';
      }, 40);
    }
  };

  TVG.mash = {
    start: function (p) {
      H.el.g52Stage.innerHTML =
        '<div class="tv-mash"><div class="tms-pencil" id="tmsPencil"><img src="assets/v52/pencil.png" alt=""></div>' +
        '<div class="tms-mid"><div class="tms-title">✏️ 3색 버튼 광클 연타! <b>10초</b></div>' +
        '<div class="tms-rule">다른 색으로 이어 치면 <b>+2</b> · 같은 색은 +1 · 10번마다 <b>+5</b>!</div>' +
        '<div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div></div></div>';
    }
  };

  TVG.zoomout = {
    start: function (p) {
      var d = p.data, g = st.g52;
      H.el.g52Stage.innerHTML =
        '<div class="tv-zoom"><div class="tz-left"><div class="tz-round" id="tzRound">1 / ' + d.rounds.length + '</div>' +
        '<div class="tz-frame"><img id="tzImg" class="tz-img" src="" alt="확대 문제"></div></div>' +
        '<div class="tz-right"><div class="tz-q">무지개 포켓몬은 누구일까요?</div><div class="tz-opts" id="tzOpts"></div>' +
        '<div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div></div></div>';
      var lastR = -1;
      clearInterval(g.tick);
      g.tick = setInterval(function () {
        if (!st.g52 || st.g52.gid !== 'zoomout') return;
        var e = now() - g.startAt;
        if (e < 0) return;
        var r = Math.floor(e / d.roundMs);
        var img = $('#tzImg'), rEl = $('#tzRound'), opts = $('#tzOpts');
        if (!img) return;
        if (r >= d.rounds.length) return;
        var round = d.rounds[r];
        var inR = e - r * d.roundMs;
        if (r !== lastR) {
          lastR = r;
          img.src = round.src;
          img.style.transformOrigin = (30 + Math.floor(Math.random() * 40)) + '% ' + (30 + Math.floor(Math.random() * 40)) + '%';
          rEl.textContent = (r + 1) + ' / ' + d.rounds.length;
          opts.innerHTML = round.options.map(function (o, i) { return '<div class="tzo"><span>' + QS.LETTERS[i] + '</span>' + esc(o) + '</div>'; }).join('');
          sfx('whoosh');
        }
        var t = Math.min(1, inR / d.zoomMs);
        var scale = 12 - 11 * t;
        img.style.transform = 'scale(' + scale.toFixed(2) + ')';
        img.style.filter = t < 0.75 ? 'pixelate(1)' : 'none';
        img.classList.toggle('reveal', inR >= d.zoomMs);
        if (inR >= d.zoomMs && !opts.getAttribute('data-rev')) {
          opts.setAttribute('data-rev', '1');
          opts.querySelectorAll('.tzo')[round.ans].classList.add('ok');
          sfx('correct');
        } else if (inR < d.zoomMs) opts.removeAttribute('data-rev');
      }, 80);
    }
  };

  // ================= v5.4 신규 5종 TV 무대 =================
  TVG.stroop = {
    start: function (p) {
      var d = p.data, g = st.g52;
      var COL = ['#22c55e', '#ef4444', '#3b82f6'];
      var NAME = ['초록', '빨강', '파랑'];
      H.el.g52Stage.innerHTML =
        '<div class="tv-stroop"><div class="tv-st-title">🎨 글자 <b>뜻</b> 말고 <b>칠해진 색</b>을 눌러라!</div>' +
        '<div class="tv-st-word" id="tvStWord">준비</div>' +
        '<div class="tv-st-colors"><span class="stc stc-g">🟢 초록</span><span class="stc stc-r">🔴 빨강</span><span class="stc stc-b">🔵 파랑</span></div>' +
        '<div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div></div>';
      var lastI = -1;
      clearInterval(g.tick);
      g.tick = setInterval(function () {
        if (!st.g52 || st.g52.gid !== 'stroop') return;
        var e = now() - g.startAt;
        if (e < 0) return;
        var i = Math.floor(e / d.itemMs);
        if (i !== lastI && i < d.items.length) {
          lastI = i;
          var it = d.items[i], w = $('#tvStWord');
          if (w) { w.textContent = NAME[it.w]; w.style.color = COL[it.c]; w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop'); }
        }
      }, 60);
    }
  };
  TVG.hilow = {
    start: function (p) {
      var d = p.data, g = st.g52;
      var rounds = d.cards.length - 1;
      H.el.g52Stage.innerHTML =
        '<div class="tv-hilow"><div class="tv-hl-title">🃏 다음 카드가 <b>높으면 UP</b>, <b>낮으면 DOWN</b>!</div>' +
        '<div class="tv-hl-row"><div class="tv-hl-card" id="tvHlCur"><small>지금 카드</small><b id="tvHlNum">7</b></div>' +
        '<div class="tv-hl-arrow" id="tvHlArrow">?</div>' +
        '<div class="tv-hl-card next" id="tvHlNext"><small>다음 카드</small><b id="tvHlNextNum">?</b></div></div>' +
        '<div class="tv-hl-round" id="tvHlRound">1 / ' + rounds + '</div>' +
        '<div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div></div>';
      var lastR = -1, lastRev = -1;
      clearInterval(g.tick);
      g.tick = setInterval(function () {
        if (!st.g52 || st.g52.gid !== 'hilow') return;
        var e = now() - g.startAt;
        if (e < 0) return;
        var r = Math.floor(e / d.roundMs);
        if (r >= rounds) return;
        var inR = e - r * d.roundMs;
        if (r !== lastR) {
          lastR = r; lastRev = -1;
          var n = $('#tvHlNum'); if (n) n.textContent = d.cards[r];
          var nx = $('#tvHlNextNum'); if (nx) nx.textContent = '?';
          var ar = $('#tvHlArrow'); if (ar) { ar.textContent = '?'; ar.className = 'tv-hl-arrow'; }
          var rd = $('#tvHlRound'); if (rd) rd.textContent = (r + 1) + ' / ' + rounds;
        }
        if (inR >= d.guessMs && lastRev !== r) {
          lastRev = r;
          var next = d.cards[r + 1], up = next > d.cards[r];
          var nx2 = $('#tvHlNextNum'); if (nx2) nx2.textContent = next;
          var ar2 = $('#tvHlArrow'); if (ar2) { ar2.textContent = up ? '▲ UP' : '▼ DOWN'; ar2.className = 'tv-hl-arrow show ' + (up ? 'up' : 'down'); }
        }
      }, 80);
    }
  };
  TVG.numtouch = {
    start: function (p) {
      var cells = '';
      for (var i = 1; i <= 12; i++) cells += '<span>' + i + '</span>';
      H.el.g52Stage.innerHTML =
        '<div class="tv-numt"><div class="tv-nt-title">🔢 1 → 12 숫자 터치!</div>' +
        '<div class="tv-nt-sub">폰에서 <b>1부터 12까지 순서대로</b> 가장 빨리! 완료 시간으로 순위를 가려요</div>' +
        '<div class="tv-nt-grid">' + cells + '</div>' +
        '<div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div></div>';
    }
  };
  TVG.compare = {
    start: function (p) {
      var d = p.data, g = st.g52;
      H.el.g52Stage.innerHTML =
        '<div class="tv-cmp"><div class="tv-cmp-title">⚖️ 두 수식 중 <b>더 큰 쪽</b>을 골라라!</div>' +
        '<div class="tv-cmp-row"><span class="tv-cmp-box" id="tvCmpL"></span><b class="tv-cmp-vs">VS</b><span class="tv-cmp-box" id="tvCmpR"></span></div>' +
        '<div class="tv-cmp-sub">맞히면 콤보 보너스! <b>15초</b> 동안 최대한 많이!</div>' +
        '<div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div></div>';
      var idx = 0;
      var show = function () {
        var it = d.items[idx % d.items.length];
        var L = $('#tvCmpL'), R = $('#tvCmpR');
        if (L) L.textContent = it.l;
        if (R) R.textContent = it.r;
      };
      show();
      clearInterval(g.tick);
      g.tick = setInterval(function () { if (!st.g52 || st.g52.gid !== 'compare') return; idx++; show(); }, 1600);
    }
  };
  TVG.pairmatch = {
    start: function (p) {
      var cards = QS.PAIR_CARDS.map(function (c) {
        return '<div class="tv-pm-card"><img src="' + esc(c.src) + '" alt="" onerror="this.style.display=&quot;none&quot;;this.parentNode.className+=\' noimg\'"><b>' + esc(c.name) + '</b></div>';
      }).join('');
      H.el.g52Stage.innerHTML =
        '<div class="tv-pairm"><div class="tv-pm-title">🎴 같은 그림 <b>6쌍</b>을 가장 빨리 찾아라!</div>' +
        '<div class="tv-pm-cards">' + cards + '</div>' +
        '<div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div></div>';
    }
  };

  // ================= v5.7 신규 3종 TV 무대 (몽타주 · 영수증 · 폭탄 단어 토스) =================
  TVG.montage = {
    start: function (p) {
      H.el.g52Stage.innerHTML =
        '<div class="tv-mg"><div class="tv-mg-title">🕵️ 도둑 잡아라! <b>몽타주 수배</b></div>' +
        '<div class="tv-mg-sub">📱 <b>폰 화면</b>에 뜬 <b>수배 특징 3가지</b>와 똑같은 용의자를 <b>6명</b> 중에서 찾아 터치!<br>오인 체포하면 <b>−10점</b>·잠깐 잠김 · <b>30초</b> 동안 최대한 많이 검거!</div>' +
        '<div class="tv-mg-feats"><div class="tv-mg-feat"><span>🧢</span>모자</div><div class="tv-mg-feat"><span>👓</span>안경</div><div class="tv-mg-feat"><span>👜</span>가방</div></div>' +
        '<div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div></div>';
    }
  };
  TVG.receipt = {
    start: function (p) {
      H.el.g52Stage.innerHTML =
        '<div class="tv-rc"><div class="tv-rc-title">🧾 가짜 영수증 <b>잡아라!</b></div>' +
        '<div class="tv-rc-paper"><b>🧾 영수증 예시 — 계산이 틀린 줄이 가짜!</b>' +
        '<div class="tv-rc-row"><em>사과</em><span>3개 × 1,000원 = 3,000원</span></div>' +
        '<div class="tv-rc-row q"><em>빵</em><span>4개 × 1,200원 = 5,800원 ❌</span></div>' +
        '<div class="tv-rc-row"><em>우유</em><span>2개 × 1,500원 = 3,000원</span></div>' +
        '</div>' +
        '<div class="tv-rc-sub">📱 <b>폰</b>의 영수증 <b>5줄</b> 중 <b>계산이 틀린 딱 1줄</b>을 가장 빨리 터치!<br>맞히면 다음 영수증 · 오답이면 <b>2초 잠김</b> · <b>40초</b>!</div>' +
        '<div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div></div>';
    }
  };

  function renderM52Result(d) {
    var el = H.el;
    clearInterval(st.tick);
    st.tick = 0;
    H.showScene('g52');
    el.g52Chip.textContent = d.arcade ? '🎮 미니게임 천국' : (d.round ? ('🎁 R' + d.round + ' 보너스 미니게임') : '🎮 미니게임');
    el.g52Cat.textContent = (d.icon || '🏆') + ' ' + (d.title || '결과');
    if (el.g52Timer) el.g52Timer.textContent = '';
    var rows = (d.results || []).map(function (r) {
      var medal = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : (r.rank + '등');
      return '<div class="g52-res-row r' + r.rank + (r.bonus > 0 ? ' on' : '') + (r.connected === false ? ' off' : '') + '">' +
        '<span class="g52r-rank">' + medal + '</span><span class="g52r-av">' + QS.avatarHtml(r.avatar) + '</span>' +
        '<span class="g52r-nick">' + esc(r.nick) + '</span><span class="g52r-det">' + esc(r.detail || '') + '</span>' +
        '<b class="g52r-bonus">' + (r.bonus > 0 ? ('+' + QS.fmt(r.bonus)) : '+0') + '</b>' +
        '<span class="g52r-total">' + QS.fmt(r.total) + '</span></div>';
    }).join('');
    var boom = '';
    if (d.explodedPid) {
      var bnick = ''; (d.results || []).forEach(function (r) { if (r.pid === d.explodedPid) bnick = r.nick; });
      boom = '<div class="g52-boom">💥 펑! <b>' + esc(bnick) + '</b> 폭발!</div>';
    }
    el.g52Stage.innerHTML = '<div class="g52-res"><div class="g52-res-head"><span class="g52-res-icon">' + (d.icon || '🏆') + '</span> ' +
      esc(d.title || '') + ' 결과 <small>1등 +150 · 2등 +100 · 3등 +50</small></div>' + boom + '<div class="g52-res-list">' + rows + '</div>' +
      '<p class="g52-res-next">' + (d.test ? '잠시 후 대기실로 돌아가요' : (d.arcade ? '잠시 후 미니게임 천국으로 돌아가요!' : '잠시 후 다음 단계로 이어져요')) + '… <button type="button" class="pill-btn" id="g52NextBtn">다음 ▶</button></p></div>';
    var nb = $('#g52NextBtn'); if (nb) nb.addEventListener('click', function () { var e = eng(); if (e) e.goNext(); });
    var top = (d.results || [])[0];
    if (d.explodedPid) { sfx('explosion'); sfx('applause'); }
    else { sfx('fanfare'); sfx('applause'); }
    H.renderScorebar(eng().playerList());
    if (top && top.bonus > 0) sayOne(['mini_win', 'corr1', 'corr2']); else say('correct');
  }

  // ----- 숨은 그림 찾기 60초 TV (v5.4: 배경 3장 · 그림마다 숨은 물건 5개) -----
  function hidBoardHtml(board) {
    return '<div class="tv-hid-canvas"><img class="tv-hid-img" src="' + esc(board.src) + '" alt="' + esc(board.name) + '" onerror="this.style.display=&quot;none&quot;;this.parentNode.classList.add(\'noimg\')"></div>';
  }
  function hidItemsHtml(board) {
    var out = [];
    for (var i = 0; i < board.items.length; i++) out.push('<span class="tv-hid-item">' + esc(board.items[i].name) + '</span>');
    return '<span class="tv-hid-items-t">찾을 물건</span> ' + out.join('');
  }
  function switchHidBoard(bi) {
    var ids = (st.lastOdd && st.lastOdd.boards) || [];
    if (!ids.length) return;
    var b2 = QS.hiddenBoard(ids[bi % ids.length]);
    var box = $('#tvHidBoard'); if (box) box.innerHTML = hidBoardHtml(b2);
    var its = $('#tvHidItems'); if (its) its.innerHTML = hidItemsHtml(b2);
  }
  function renderOddStart(p) {
    var el = H.el;
    st.lastOdd = p; st.lastOddResult = null; st.oddProg = {}; st.oddB = 0;
    var ids = p.boards || [];
    var first = QS.hiddenBoard(ids[0] || 'board1');
    H.beginState('odd', 'HID52');
    H.showScene('g52');
    el.g52Chip.textContent = p.test ? '🎮 대기실 체험' : (p.round ? ('🎁 R' + p.round + ' 보너스 미니게임') : '🎮 미니게임');
    el.g52Cat.textContent = '🔎 숨은 그림 찾기';
    if (el.g52Timer) el.g52Timer.textContent = '';
    el.g52Stage.innerHTML =
      '<div class="tv-hid"><div class="tv-hid-head"><b>🔎 그림 속에 숨은 물건 <i>5개</i>를 찾아라!</b>' +
      '<span class="tv-hid-rule">그림 <b>' + ids.length + '장</b> · <b>60초</b> 시간제 · 다 찾으면 다음 그림!</span>' +
      '<span class="tv-hid-timer"><i id="hidTime">60</i>초</span></div>' +
      '<div class="tv-hid-board" id="tvHidBoard">' + hidBoardHtml(first) + '</div>' +
      '<div class="tv-hid-items" id="tvHidItems">' + hidItemsHtml(first) + '</div>' +
      '<div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div></div>';
    var endAt = p.endAt;
    clearInterval(st.tick);
    st.tick = setInterval(function () {
      if (!st.lastOdd) return;
      var rem = Math.max(0, endAt - now());
      var tEl = $('#hidTime'); if (tEl) tEl.textContent = String(Math.ceil(rem / 1000));
    }, 120);
    sfx('start'); bgm('mini');
    tvGrace(p.startAt, '숨은 그림 찾기 60초!', function () { }, GAME_VOICE.odd);
  }
  function renderOddResult(d) {
    st.lastOddResult = d;
    clearInterval(st.tick); st.tick = 0;
    H.showScene('g52');
    H.el.g52Cat.textContent = '🔎 숨은 그림 찾기 · 결과';
    var rows = (d.results || []).map(function (r) {
      var medal = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : (r.rank + '등');
      return '<div class="g52-res-row r' + r.rank + (r.bonus > 0 ? ' on' : '') + '"><span class="g52r-rank">' + medal + '</span>' +
        '<span class="g52r-av">' + QS.avatarHtml(r.avatar) + '</span><span class="g52r-nick">' + esc(r.nick) + '</span>' +
        '<span class="g52r-det">' + esc(r.detail || '') + (r.wrongs ? (' · 오답 ' + r.wrongs) : '') + '</span>' +
        '<b class="g52r-bonus">' + (r.bonus > 0 ? ('+' + QS.fmt(r.bonus)) : '+0') + '</b>' +
        '<span class="g52r-total">' + QS.fmt(r.total) + '</span></div>';
    }).join('');
    H.el.g52Stage.innerHTML = '<div class="g52-res"><div class="g52-res-head">🔎 숨은 그림 찾기 결과</div><div class="g52-res-list">' + rows + '</div></div>';
    sfx('fanfare'); sfx('applause');
    H.renderScorebar(eng().playerList());
  }

  // ================= 3-2-1 유예가 붙는 두더지 TV =================
  function handleMoleStart(p) {
    var el = H.el;
    st.lastMole = p;
    H.beginState('mole', 'R3-MOLE');
    try {
      H.showScene('mole');
      el.moleRoundChip.textContent = H.miniChipText('🐹', p);
      el.moleResultBox.classList.add('hidden');
      el.moleResultBox.innerHTML = '';
      el.moleHint.textContent = '📱 각자 폰 화면에서 두더지를 잡아요!';
      H.el.moleCount.textContent = '10';
      var dots = $('#moleDots'); if (dots) dots.innerHTML = '';
      clearInterval(st.tick);
      st.tick = setInterval(function () {
        var rem = Math.max(0, p.endAt - now());
        el.moleCount.textContent = String(Math.ceil(rem / 1000));
        if (rem <= 0) { clearInterval(st.tick); st.tick = 0; }
      }, 150);
    } catch (e) { }
    bc(p);
    sfx('start');
    bgm('mini');
    tvGrace(p.startAt, '두더지 잡기! 10초!', function () { el.moleHint.textContent = '각자 폰 화면에서 두더지를 잡는 중…'; el.moleCount.textContent = '10'; }, GAME_VOICE.mole);
  }

  // ================= 엔진 이벤트 =================
  function onEngineEvent(type, data) {
    switch (type) {
      case 'arcade':
        st.lastArcade = data;
        if (st.tick) { clearInterval(st.tick); st.tick = 0; }   // v5.6: 씬 전환 시 진행 타이머 정리
        H.beginState('arcade', 'ARCADE');
        H.showScene('arcade');
        renderArcade(data);
        bgm('mini');
        sfx('round');
        bc(data);
        return true;
      case 'miniRoulette':
        tvMiniRoulette(data);
        bc(data);
        return true;
      case 'miniRouletteResult':
        tvMiniRouletteResult(data);
        bc(data);
        return true;
      case 'm52Start': {
        var g = eng();
        st.g52 = { gid: data.gid, startAt: data.startAt, endAt: data.endAt, data: data.data, tick: 0 };
        st.lastM52 = data; st.lastM52Result = null;
        H.beginState('m52', 'M52-' + data.gid);
        H.showScene('g52');
        H.el.g52Chip.textContent = data.test ? '🎮 대기실 체험' : (data.arcade ? '🎮 미니게임 천국' : (data.round ? ('🎁 R' + data.round + ' 보너스 미니게임') : '🎮 미니게임'));
        H.el.g52Cat.textContent = (data.icon || '🎮') + ' ' + (data.name || data.gid);
        if (H.el.g52Timer) H.el.g52Timer.textContent = '';
        H.el.g52Stage.innerHTML = '';
        var tgd = TVG[data.gid];
        try { if (tgd) tgd.start(data); } catch (e) { try { console.error('[host52] g52 render', e); } catch (e2) {} }
        clearInterval(st.tick);
        st.tick = setInterval(function () {
          if (!st.g52) return;
          var rem = Math.max(0, st.g52.endAt - now());
          if (H.el.g52Timer) H.el.g52Timer.textContent = '⏱ ' + Math.ceil(rem / 1000) + '초';
        }, 200);
        bc(data);
        sfx('start'); bgm('mini');
        tvGrace(data.startAt, (data.icon || '🎮') + ' ' + (data.name || data.gid) + ' — ' + (data.sub || ''), function () { }, GAME_VOICE[data.gid] || ['mini_start']);
        return true;
      }
      case 'm52sub':
        setProg(data.pid, data.score, ('응답 ' + data.count + '/' + data.total));
        sfx('pop');
        return true;
      case 'm52Result':
        st.lastM52Result = data;
        if (st.tick) clearInterval(st.tick);   // v5.5: 결과 화면 전환 시 진행 타이머 정리
        st.tick = 0;
        H.beginState('m52Result', 'M52RES-' + data.gid);
        renderM52Result(data);
        bc(data);
        return true;
      case 'oddStart':
        renderOddStart(data);
        bc(data);
        return true;
      case 'oddAnswered':
        bc({ t: 'oddAnswered', count: data.count, total: data.total });
        return true;
      case 'oddProg':
        st.oddProg[data.pid] = data;
        setProg(data.pid, data.score, ('찾음 ' + data.found));
        if (data.board != null && data.board !== st.oddB) { st.oddB = data.board; switchHidBoard(data.board); }
        return true;
      case 'oddResult':
        H.beginState('oddResult', 'ODDRES');
        renderOddResult(data);
        bc(data);
        return true;
      case 'moleStart':
        handleMoleStart(data);
        return true;
      case 'moleResult':
        st.lastMole = null;
        return false;
      case 'trafficStart':
        tvGrace(now() + (data.bannerMs || 0) + QS.M52_GRACE_MS, '⚡ 신호등 반응속도 — TV의 빨간불이면 기다리고, 초록불에 가장 빨리 누르세요!', function () { }, GAME_VOICE.traffic);
        return false;
      case 'simonStart':
        tvGrace(now() + (data.bannerMs || 0) + QS.M52_GRACE_MS, '🎵 순서 기억 — TV의 빛·소리 순서를 따라 폰에서 누르세요!', function () { }, GAME_VOICE.simon);
        return false;
      default:
        return false;
    }
  }

  // ================= 폰 메시지 =================
  function onGuest(pid, msg) {
    var e = eng();
    switch (msg.t) {
      case 'm52sub': {
        var r = e.submitG52(pid, { gid: msg.gid, score: msg.score, tie: msg.tie, detail: msg.detail });
        if (!r.ok) sendTo(pid, { t: 'm52Ack', ok: false, reason: r.reason || 'late' });
        break;
      }
      case 'm52prog': {
        if (e.g52 && !e.g52.done) {
          // v5.3: 실시간 점수를 엔진에 저장 → 종료 시 최종 제출이 늦어도 이 값으로 집계(미제출 +0 방지)
          e.noteG52Progress(pid, msg);
          if (e.phase === 'm52' && st.g52) {
            var sc = Math.max(0, Math.round(Number(msg.score) || 0));
            setProg(pid, sc, msg.detail ? String(msg.detail).slice(0, 22) : '');
          }
        }
        break;
      }
      case 'odd': {
        e.submitOdd(pid, { score: msg.score, found: msg.found, wrongs: msg.wrongs, boards: msg.boards });
        break;
      }
      case 'oddProgress': {
        e.oddProgress(pid, { found: msg.found, score: msg.score, board: msg.board, item: msg.item });
        break;
      }
      case 'c31take': {
        var cr = e.c31Take(pid, msg.take);
        if (!cr.ok) sendTo(pid, { t: 'c31Reject', reason: cr.reason || '지금은 누를 수 없어요.' });
        break;
      }
      case 'btPass': {
        var br = e.btPass(pid, false);
        if (!br.ok) sendTo(pid, { t: 'btReject', reason: br.reason || '지금은 넘길 수 없어요.' });
        break;
      }
      default: return false;
    }
    return true;
  }

  function onHostCtl(pid, msg) {
    var e = eng();
    if (!e) return false;
    if (e.hostPid !== pid) return false;
    var act = String(msg.action || '');
    if (act === 'arcade') {
      if (e.phase !== 'lobby') return true;
      unlockAll(); sayOne(['mini_intro', 'start']); sfx('start');
      e.startArcade();
      return true;
    }
    if (act === 'arcadePick') {
      unlockAll();
      var res = e.arcadePick(msg.id);
      if (!res.ok) sendTo(pid, { t: 'hostReject', reason: res.reason || '미니게임 천국에서만 고를 수 있어요.' });
      return true;
    }
    if (act === 'arcadeRandom') { unlockAll(); e.arcadeRandom(); return true; }
    if (act === 'exitArcade') { if (e.mode === 'arcade') e.exitArcade(); return true; }
    if (act === 'btForce') {
      // v5.7: 폭탄 단어 토스 — 방장 안전장치. 보유자가 버티면 방장이 대신 다음 사람으로 넘긴다
      var fr = e.btPass(pid, true);
      if (!fr.ok) sendTo(pid, { t: 'btReject', reason: fr.reason || '지금은 넘길 수 없어요.' });
      return true;
    }
    if (act === 'miniExit') {
      // v5.3: 폰 방장의 '↩ 나가기' — 천국 메뉴/대기실/다음 단계로
      if (e.mode === 'arcade' && e.phase === 'arcade') { e.exitArcade(); return true; }
      var okExit = false;
      try { okExit = e.abortMinigame(); } catch (err) { okExit = false; }
      if (!okExit && e.mode === 'arcade') e.exitArcade();
      return true;
    }
    return false;
  }

  // 재접속 폰에 현재 상태 재전송
  function onSendState(pid) {
    var e = eng();
    if (!e) return false;
    if (e.phase === 'arcade' && st.lastArcade) { sendTo(pid, e.arcadePayload(null)); return true; }
    if (e.phase === 'm52' && st.lastM52) {
      // v5.5: 재접속 폰에도 '지금 기준' 남은 시간으로 다시 내려준다 — 3-2-1 유예를 처음부터 재실행하지 않게
      var tn = now();
      var g52 = e.g52 || {};
      var endAt = Number(g52.endAt || st.g52 && st.g52.endAt || st.lastM52.endAt) || 0;
      var startAt = Number(g52.startAt || st.lastM52.startAt) || 0;
      var graceLeft = Math.max(0, startAt - tn);
      var refreshed = {};
      for (var mk in st.lastM52) if (Object.prototype.hasOwnProperty.call(st.lastM52, mk)) refreshed[mk] = st.lastM52[mk];
      refreshed.sentAt = tn;
      refreshed.startAt = tn + graceLeft;
      refreshed.remainingMs = Math.max(0, endAt - tn);
      sendTo(pid, refreshed);
      return true;
    }
    if (e.phase === 'm52Result' && st.lastM52Result) { sendTo(pid, st.lastM52Result); return true; }
    if (e.phase === 'odd' && e.oddPayload) { sendTo(pid, e.oddPayload()); return true; }
    if (e.phase === 'oddResult' && st.lastOddResult) { sendTo(pid, st.lastOddResult); return true; }
    if (e.phase === 'mole' && st.lastMole) {
      // v5.6: 재접속 폰에도 '지금 기준' 남은 시간으로 다시 내려준다 — 유예·본게임을 처음부터 재실행하지 않게
      var mtn = now();
      var mo = e.mole || {};
      var mEnd = Number(mo.endAt || st.lastMole.endAt) || 0;
      var mStart = Number(mo.startAt || st.lastMole.startAt) || 0;
      var mLeft = Math.max(0, mEnd - mtn);
      var mGraceLeft = Math.max(0, mStart - mtn);
      var mRef = {};
      for (var mk2 in st.lastMole) if (Object.prototype.hasOwnProperty.call(st.lastMole, mk2)) mRef[mk2] = st.lastMole[mk2];
      mRef.sentAt = mtn;
      mRef.startAt = mtn + mGraceLeft;
      mRef.endAt = mtn + mLeft;
      mRef.remainingMs = mLeft;
      sendTo(pid, mRef);
      return true;
    }
    if (e.phase === 'c31' && e.g31) { sendTo(pid, e.c31Payload()); return true; }
    if (e.phase === 'bombtoss' && e.gbt) { sendTo(pid, e.btPayload()); return true; }
    return false;
  }

  // ================= v5.7 💣 폭탄 단어 토스 (TV) =================
  //  유예: 주제 + 규칙 + 3-2-1 → 본 게임: TV에 주제만 크게, 폭탄·보유자 프로필 떨림(남은 시간은 숫자로 숨김)
  function tvBombTossIntro(d) {
    var el = H.el;
    if (st.tick) { clearInterval(st.tick); st.tick = 0; }
    H.beginState('bombtoss', 'BT');
    H.showScene('g52');
    el.g52Chip.textContent = d.test ? '🎮 대기실 체험' : (d.round ? ('🎁 R' + d.round + ' 보너스 미니게임') : '🎮 미니게임');
    el.g52Cat.textContent = '💣 폭탄 단어 토스';
    if (el.g52Timer) el.g52Timer.textContent = '';
    var tp = d.topic || { t: '', e: '💣' };
    el.g52Stage.innerHTML = '<div class="tv-bt intro"><div class="tv-bt-topic"><span class="tv-bt-e">' + esc(tp.e) + '</span><b>' + esc(tp.t) + '</b><span class="tv-bt-topic-l">주제</span></div>' +
      '<div class="tv-bt-bomb"><img src="assets/v52/bomb.png" alt=""></div>' +
      '<div class="tv-bt-rule">💣 <b>폭탄 단어 토스</b> — 주제에 맞는 단어를 <b>입으로</b> 외치고, 폰의 <b>패스!</b> 버튼으로 다음 사람에게 넘기세요!<br>새는 랜덤! 💥 <b>터지는 순간 폭탄을 들고 있던 사람이 탈락!</b></div></div>';
    tvGrace(d.graceUntil, '💣 폭탄 단어 토스 — 주제에 맞는 단어를 외치고 폰의 패스! 로 넘기세요!', function () { }, GAME_VOICE.bombtoss);
  }
  function tvBombToss(d) {
    var el = H.el;
    if (st.tick) { clearInterval(st.tick); st.tick = 0; }
    H.showScene('g52');
    el.g52Chip.textContent = d.test ? '🎮 대기실 체험' : (d.round ? ('🎁 R' + d.round + ' 보너스 미니게임') : '🎮 미니게임');
    el.g52Cat.textContent = '💣 폭탄 단어 토스';
    if (el.g52Timer) el.g52Timer.textContent = '';
    var tp = d.topic || { t: '', e: '💣' };
    var prog = {};
    (d.players || []).forEach(function (p) { prog[p.pid] = { score: (d.passes && d.passes[p.pid]) || 0 }; });
    el.g52Stage.innerHTML =
      '<div class="tv-bt" id="tvBt">' +
        '<div class="tv-bt-topic"><span class="tv-bt-e">' + esc(tp.e) + '</span><b>' + esc(tp.t) + '</b><span class="tv-bt-topic-l">주제</span></div>' +
        '<div class="tv-bt-mid">' +
          '<div class="tv-bt-bomb"><img src="assets/v52/bomb.png" alt=""></div>' +
          '<div class="tv-bt-holder"><div class="tv-bt-av">' + QS.avatarHtml(d.holderAvatar) + '</div>' +
          '<div class="tv-bt-name">' + esc(d.holderNick || '') + '</div><div class="tv-bt-say">단어를 외쳐라! 🗣️</div></div>' +
        '</div>' +
        '<div class="tv-bt-rule">💬 주제에 맞는 단어를 <b>입으로</b> 외치고 → 폰의 <b>패스!</b> 로 다음 사람에게!<br>같은 단어·틀린 단어는 <b>가족끼리 구두로</b> 판정 · 💥 <b>터지면 폭탄을 든 사람이 탈락!</b></div>' +
        '<div class="tv-bt-bar">📦 지금까지 넘긴 횟수 <b>' + (d.totalPasses || 0) + '</b>번</div>' +
        '<div class="g52-prog" id="g52ProgBox">' + progHtml(d.players || [], prog) + '</div>' +
      '</div>';
    // 긴장 연출: 남은 심지 시간(비공개)에 따라 폭탄·보유자 떨림과 심장 소리를 점점 빠르게
    var endLocal = now() + Math.max(0, Number(d.remainingMs) || 0);
    var fuse = Math.max(1000, Number(d.fuseMs) || 10000);
    var nextBeat = 0, beats = 0;
    st.tick = setInterval(function () {
      var box = $('#tvBt');
      if (!box) return;
      var rem = Math.max(0, endLocal - now());
      var p = Math.max(0, Math.min(1, 1 - rem / fuse));
      var lv = p < 0.4 ? '' : (p < 0.7 ? 'lv1' : (p < 0.88 ? 'lv2' : 'lv3'));
      var cls = 'tv-bt' + (lv ? ' ' + lv : '');
      if (box.className !== cls) box.className = cls;
      var tn = now();
      if (tn >= nextBeat) {
        nextBeat = tn + Math.max(170, 820 - 640 * p);
        beats++;
        sfx(beats % 2 === 0 ? 'heartbeat' : 'bombTick', { n: beats });
      }
    }, 100);
    sfx('bomb');
    bgm('mini');
  }

  // ----- 31게임 / 텔레파시 눈금 / 금기어 힌트 / 1초 소리 퀴즈 : TV 렌더 -----
  function tvC31(d) {
    var el = H.el;
    if (d.grace) return;
    H.showScene('g52');
    el.g52Cat.textContent = '💣 대폭발 31';
    var moves = (d.moves || []).map(function (m) {
      var p = null; (d.players || []).forEach(function (x) { if (x.pid === m.pid) p = x; });
      return '<span class="c31-mv">' + esc(p ? p.nick : '?') + ' −' + m.take + '</span>';
    }).join('');
    var turnP = null; (d.players || []).forEach(function (x) { if (x.pid === d.turnPid) turnP = x; });
    el.g52Stage.innerHTML =
      '<div class="tv-c31"><div class="c31-num" id="c31Num">' + d.n + '</div>' +
      '<div class="c31-bomb"><img src="assets/v52/bomb.png" alt=""></div>' +
      '<div class="c31-turn"><span class="c31-turn-av">' + (turnP ? QS.avatarHtml(turnP.avatar) : '') + '</span>' +
      '<b id="c31TurnName">' + esc(d.turnNick || '') + '</b>님 차례! <span class="c31-timer" id="c31Timer"></span></div>' +
      '<div class="c31-rule">폰에서 <b>−1 · −2 · −3</b> 버튼을 누르세요! <b>0에 걸리면 펑💥</b></div>' +
      '<div class="c31-moves">' + moves + '</div></div>';
    if (st.tick) clearInterval(st.tick);
    st.tick = setInterval(function () {
      var rem = Math.max(0, d.deadline - now());
      var t = $('#c31Timer');
      if (t) {
        var txt = Math.ceil(rem / 1000) + '초';
        if (t.textContent !== txt) t.textContent = txt;
        // v5.5: 3초 이하 빨간 긴박 강조
        var urgent = rem > 0 && rem <= 3000;
        if (t.classList.contains('urgent') !== urgent) t.classList.toggle('urgent', urgent);
      }
    }, 150);
  }
  function tvC31StartGrace() {
    var el = H.el;
    if (st.tick) { clearInterval(st.tick); st.tick = 0; }   // v5.6: 유예 진입 시 이전 타이머 정리
    H.showScene('g52');
    el.g52Chip.textContent = '💣 대폭발 31';
    el.g52Cat.textContent = '💣 대폭발 31';
    el.g52Stage.innerHTML = '<div class="tv-c31 intro"><div class="c31-bomb big"><img src="assets/v52/bomb.png" alt=""></div>' +
      '<div class="c31-intro-t">31에서 시작! 차례마다 <b>1~3</b>을 빼고 패스!<br><b>0에 걸리면 폭발💥</b></div></div>';
  }
  // 훅: 엔진 이벤트 중 위 TV 미니게임용 이벤트를 여기서 처리
  function handleExtraEngineEvent(type, data) {
    switch (type) {
      case 'c31State':
        // v5.6: 유예 종료 뒤 tvC31 렌더는 engine52 graceTimer의 c31State(grace=false) 단일 경로로만 — tvGrace 콜백과의 이중 렌더/타이머 중첩 제거
        if (data.grace) { tvC31StartGrace(); tvGrace(data.graceUntil, '💣 대폭발 31 — 1~3씩 빼고 0에 걸리면 폭발!', function () { }); bc(data); return true; }
        tvC31(data); bc(data); return true;
      case 'btState':
        // v5.7: 폭탄 단어 토스 — 유예(주제 공개+3·2·1) 뒤 본 게임은 btState(grace=false) 단일 경로로 렌더
        if (data.grace) { tvBombTossIntro(data); bc(data); return true; }
        tvBombToss(data); bc(data); return true;
      default: return false;
    }
  }

  // ================= init / reset =================
  function init(hooks) {
    H = hooks;
    try { document.documentElement.classList.add('v52'); } catch (e) {}
    bindArcade();
    bindVoiceModal();
    var nb = $('#nextBtn');
    if (nb) nb.addEventListener('click', onNextClick);
    if (QS.Audio && QS.Audio.voiceLoad) QS.Audio.voiceLoad();
  }
  function onNextClick() {
    var e = eng();
    if (!e) return;
    var p = e.phase;
    if (p === 'm52Result' || p === 'c31Result' || p === 'btResult') e.goNext();
  }
  function reset() {
    st.lastM52 = null; st.lastM52Result = null; st.lastArcade = null; st.lastOdd = null; st.lastOddResult = null; st.lastMole = null;
    st.g52 = null; st.sn = null; st.lastMRoul = null;
    for (var i = 0; i < (st.mRoulTick || []).length; i++) clearTimeout(st.mRoulTick[i]);
    st.mRoulTick = [];
    clearInterval(st.tick); st.tick = 0;
    clearInterval(st.graceTick); st.graceTick = 0;
    clearTimeout(st.graceTimer); st.graceTimer = 0;
    if (H && H.el && H.el.tvGrace) H.el.tvGrace.classList.add('hidden');
  }

  QS.Host52 = {
    init: init,
    reset: reset,
    unlockAll: unlockAll,
    say: say,
    sayOne: sayOne,
    onEngineEvent: function (type, data) {
      if (onEngineEvent(type, data)) return true;
      if (handleExtraEngineEvent(type, data)) return true;
      return false;
    },
    onGuest: onGuest,
    onHostCtl: onHostCtl,
    onSendState: onSendState,
    onNextClick: onNextClick,
    voiceModalOpen: voiceModalOpen
  };
})();
