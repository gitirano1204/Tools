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
  var TTS_FALLBACK = {
    start: '신영네 파티! 지금부터 게임을 시작합니다!',
    lookphone: '폰 화면을 보세요!',
    count321: '셋, 둘, 하나!',
    correct: '정답입니다!',
    wrong: '땡! 아쉽습니다!',
    comeback: '역전 기회!',
    win: '우승을 축하합니다!'
  };
  function say(key, opt) {
    var A = QS.Audio;
    var played = false;
    try { if (A && A.voice) played = A.voice(key, opt); } catch (e) {}
    if (played) return true;
    // 폴백: 브라우저 TTS (켜져 있고 한국어 음성이 있을 때)
    if (H && H.TTS && H.TTS.enabled && H.TTS.canUse()) {
      try { H.TTS.speak(TTS_FALLBACK[key] || ''); } catch (e2) {}
      return true;
    }
    return false;
  }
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
  function tvGrace(until, sub, onDone) {
    var el = H.el;
    if (!el.tvGrace) { if (onDone) onDone(); return; }
    clearInterval(st.graceTick);
    clearTimeout(st.graceTimer);
    el.tvGrace.classList.remove('hidden');
    el.tvGrace.classList.remove('counting');
    if (el.tgSub) el.tgSub.textContent = sub || '곧 시작합니다!';
    var last = '';
    var said = false;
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
        // 게임명·규칙 배너 단계 (아직 카운트다운 전)
        if (el.tgNum) el.tgNum.textContent = '';
        el.tvGrace.classList.remove('counting');
        if (el.tgSub && sub) el.tgSub.textContent = sub;
        return;
      }
      if (!said) { said = true; el.tvGrace.classList.add('counting'); say('lookphone'); }
      var n = String(Math.max(1, Math.min(3, Math.ceil(rem / 1000))));
      if (n !== last) {
        last = n;
        if (el.tgNum) { el.tgNum.textContent = n; el.tgNum.classList.remove('pop'); void el.tgNum.offsetWidth; el.tgNum.classList.add('pop'); }
        sfx('countdown', { n: Number(n) });
        if (n === '3') say('count321');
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
    say('comeback');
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
      say('start');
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
      var d = p.data;
      var colors = ['block_red.png', 'block_green.png', 'block_blue.png'];
      var names = ['🔴 빨강', '🟢 초록', '🔵 파랑'];
      var tower = '';
      for (var i = 0; i < 9; i++) {
        var c = d.seq[i];
        tower += '<div class="tb-block tb-' + c + '">' + (i === 0 ? '<img src="assets/v52/' + colors[c] + '" alt=""><b>' + names[c] + '</b>' : '') + '</div>';
      }
      H.el.g52Stage.innerHTML =
        '<div class="tv-block">' +
        '<div class="tv-block-left"><div class="tb-timer">맨 아래 블럭과 <b>같은 색 버튼</b>을 연타!</div>' +
        '<div class="tb-tower">' + tower + '</div></div>' +
        '<div class="tv-block-right"><div class="tb-big" id="tbCur"><img src="assets/v52/' + colors[d.seq[0]] + '" alt=""></div>' +
        '<div class="tb-flow" id="tbFlow"></div>' +
        '<div class="tb-rule">같은 색만 +10 · 5콤보마다 +10 보너스!</div></div>' +
        '</div><div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div>';
      var flow = '';
      for (var j = 0; j < 24; j++) flow += '<i class="tbf tb-' + d.seq[j % d.seq.length] + '" style="animation-delay:' + (j * 40) + 'ms"></i>';
      var fEl = $('#tbFlow'); if (fEl) fEl.innerHTML = flow;
    }
  };

  TVG.burger = {
    start: function (p) {
      var d = p.data, g = st.g52;
      var names = ['패티', '양상추', '치즈'];
      var imgs = ['patty.png', 'lettuce.png', 'cheese.png'];
      function stackHtml(seq, hide) {
        var h = '<div class="tbu-bun"><img src="assets/v52/bun_top.png" alt=""></div>';
        for (var i = 0; i < seq.length; i++) {
          h += '<div class="tbu-ing tbu-' + seq[i] + '" style="animation-delay:' + (i * 110) + 'ms">' +
            (hide ? '?' : '<img src="assets/v52/' + imgs[seq[i]] + '" alt="">') + '</div>';
        }
        h += '<div class="tbu-bun tbu-bottom"></div>';
        return h;
      }
      H.el.g52Stage.innerHTML =
        '<div class="tv-burger"><div class="tv-bu-title">🍔 견본 햄버거 재료 순서를 기억해! <span id="tbuState"></span></div>' +
        '<div class="tbu-board" id="tbuBoard"></div>' +
        '<div class="tbu-legend"><span>🔴 빨강 = 패티</span><span>🟢 초록 = 양상추</span><span>🔵 파랑 = 치즈</span></div>' +
        '</div><div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div>';
      clearInterval(g.tick);
      g.tick = setInterval(function () {
        if (!st.g52 || st.g52.gid !== 'burger') return;
        var e = now() - g.startAt;
        if (e < 0) return;
        var acc = 0, r = -1, inR = 0;
        for (var i = 0; i < d.rounds.length; i++) {
          var rlen = d.showMs + d.rounds[i].seq.length * d.perMs + 500;
          if (e < acc + rlen) { r = i; inR = e - acc; break; }
          acc += rlen;
        }
        var board = $('#tbuBoard'), stt = $('#tbuState');
        if (!board) return;
        if (r < 0) { board.innerHTML = ''; if (stt) stt.textContent = '끝!'; return; }
        var seq = d.rounds[r].seq;
        var show = inR < d.showMs;
        var key = r + (show ? 's' : 'i');
        if (board.getAttribute('data-key') !== key) {
          board.setAttribute('data-key', key);
          board.innerHTML = stackHtml(seq, !show);
          if (stt) stt.textContent = show ? ('라운드 ' + (r + 1) + ' · 견본 보기!') : ('라운드 ' + (r + 1) + ' · 폰으로 입력!');
          sfx(show ? 'whoosh' : 'select');
        }
      }, 120);
    }
  };

  TVG.mugunghwa = {
    start: function (p) {
      var d = p.data, g = st.g52;
      H.el.g52Stage.innerHTML =
        '<div class="tv-mug"><div class="tm-stage"><img id="tmGuard" class="tm-guard" src="assets/v52/guard_away.png" alt="">' +
        '<div class="tm-status" id="tmStatus">🌺 보초가 등 돌렸어요! 달려!!</div></div>' +
        '<div class="tm-side"><img class="tm-flower" src="assets/v52/mugunghwa.png" alt="">' +
        '<div class="tm-rule"><b>초록 진행도 100%</b>면 탈출!<br>보초가 돌아섰을 때 누르면 <b>원점!</b></div>' +
        '<div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div></div></div>';
      clearInterval(g.tick);
      g.tick = setInterval(function () {
        if (!st.g52 || st.g52.gid !== 'mugunghwa') return;
        var e = now() - g.startAt;
        if (e < 0) return;
        var acc = 0, away = false;
        for (var i = 0; i < d.segs.length; i++) {
          if (e < acc + d.segs[i].ms) { away = d.segs[i].away; break; }
          acc += d.segs[i].ms;
        }
        var gd = $('#tmGuard'), stt = $('#tmStatus');
        if (gd) {
          var want = away ? 'assets/v52/guard_away.png' : 'assets/v52/guard_turn.png';
          if (gd.getAttribute('src') !== want) {
            gd.setAttribute('src', want);
            gd.classList.remove('flip'); void gd.offsetWidth; gd.classList.add('flip');
            sfx(away ? 'pop' : 'buzz');
          }
        }
        if (stt) {
          stt.textContent = away ? '🌺 보초가 등 돌렸어요! 지금 달려!!' : '👀 보초가 돌아봤다! 멈춰!!';
          stt.className = 'tm-status' + (away ? ' go' : ' stop');
        }
      }, 100);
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
      return '<div class="g52-res-row r' + r.rank + (r.bonus > 0 ? ' on' : '') + '">' +
        '<span class="g52r-rank">' + medal + '</span><span class="g52r-av">' + QS.avatarHtml(r.avatar) + '</span>' +
        '<span class="g52r-nick">' + esc(r.nick) + '</span><span class="g52r-det">' + esc(r.detail || '') + '</span>' +
        '<b class="g52r-bonus">' + (r.bonus > 0 ? ('+' + QS.fmt(r.bonus)) : '+0') + '</b>' +
        '<span class="g52r-total">' + QS.fmt(r.total) + '</span></div>';
    }).join('');
    el.g52Stage.innerHTML = '<div class="g52-res"><div class="g52-res-head"><span class="g52-res-icon">' + (d.icon || '🏆') + '</span> ' +
      esc(d.title || '') + ' 결과 <small>1등 +150 · 2등 +100 · 3등 +50</small></div><div class="g52-res-list">' + rows + '</div>' +
      '<p class="g52-res-next">' + (d.test ? '잠시 후 대기실로 돌아가요' : (d.arcade ? '잠시 후 미니게임 천국으로 돌아가요!' : '잠시 후 다음 단계로 이어져요')) + '… <button type="button" class="pill-btn" id="g52NextBtn">다음 ▶</button></p></div>';
    var nb = $('#g52NextBtn'); if (nb) nb.addEventListener('click', function () { var e = eng(); if (e) e.goNext(); });
    var top = (d.results || [])[0];
    sfx('fanfare'); sfx('applause');
    H.renderScorebar(eng().playerList());
    if (top) say('correct');
  }

  // ----- 틀린그림찾기 60초 TV -----
  function fdBoardHtml(board, reveal, found) {
    var circles = '';
    (board.diffs || []).forEach(function (df, i) {
      if (reveal || found) circles += '<circle cx="' + df.x + '" cy="' + df.y + '" r="' + df.r + '" fill="none" stroke="#ffe066" stroke-width="5" stroke-dasharray="8 6"/>';
    });
    return '<div class="fd-pair"><figure class="fd-fig"><figcaption>원본</figcaption><svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" class="fd-svg">' + board.baseSvg + circles + '</svg></figure>' +
      '<figure class="fd-fig mod"><figcaption>바뀐 그림</figcaption><svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" class="fd-svg">' + board.modSvg + circles + '</svg></figure></div>';
  }
  function renderOddStart(p) {
    var el = H.el;
    st.lastOdd = p; st.lastOddResult = null; st.oddProg = {};
    H.beginState('odd', 'ODD52');
    H.showScene('g52');
    el.g52Chip.textContent = p.test ? '🎮 대기실 체험' : (p.round ? ('🎁 R' + p.round + ' 보너스 미니게임') : '🎮 미니게임');
    el.g52Cat.textContent = '🔎 틀린그림찾기 60초';
    if (el.g52Timer) el.g52Timer.textContent = '';
    var boards = p.seeds.map(function (s) { return QS.fdBuildBoard(s); });
    el.g52Stage.innerHTML =
      '<div class="tv-fd"><div class="fd-head"><b>🔎 바뀐 그림에서 다른 곳 <i>5곳</i>을 찾아라!</b>' +
      '<span class="fd-rule">정답 <b>+3초</b>·콤보 보너스 / 오답 <b>−2초</b> · <b>60초</b> 시간제</span>' +
      '<span class="fd-timer"><i id="fdTime">60</i>초</span></div>' +
      '<div class="fd-board" id="fdBoard">' + fdBoardHtml(boards[0], false, false) + '</div>' +
      '<div class="g52-prog" id="g52ProgBox">' + progHtml(p.players) + '</div></div>';
    var startAt = p.startAt, endAt = p.endAt;
    var lastB = -1;
    clearInterval(st.tick);
    st.tick = setInterval(function () {
      if (!st.lastOdd) return;
      var rem = Math.max(0, endAt - now());
      var tEl = $('#fdTime'); if (tEl) tEl.textContent = String(Math.ceil(rem / 1000));
      var e = now() - startAt;
      if (e < 0) return;
      var idx = Math.floor(e / 7000) % boards.length;
      if (idx !== lastB) {
        lastB = idx; st.oddBoardIdx = idx;
        var bd = $('#fdBoard');
        if (bd) bd.innerHTML = fdBoardHtml(boards[idx], false, false);
      }
    }, 120);
    sfx('start'); bgm('mini');
    tvGrace(p.startAt, '틀린그림찾기 60초!', function () { });
  }
  function renderOddResult(d) {
    st.lastOddResult = d;
    clearInterval(st.tick); st.tick = 0;
    clearInterval(st.oddCycle); st.oddCycle = 0;
    H.showScene('g52');
    H.el.g52Cat.textContent = '🔎 틀린그림찾기 60초 · 결과';
    var rows = (d.results || []).map(function (r) {
      var medal = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : (r.rank + '등');
      return '<div class="g52-res-row r' + r.rank + (r.bonus > 0 ? ' on' : '') + '"><span class="g52r-rank">' + medal + '</span>' +
        '<span class="g52r-av">' + QS.avatarHtml(r.avatar) + '</span><span class="g52r-nick">' + esc(r.nick) + '</span>' +
        '<span class="g52r-det">' + esc(r.detail || '') + (r.wrongs ? (' · 오답 ' + r.wrongs) : '') + '</span>' +
        '<b class="g52r-bonus">' + (r.bonus > 0 ? ('+' + QS.fmt(r.bonus)) : '+0') + '</b>' +
        '<span class="g52r-total">' + QS.fmt(r.total) + '</span></div>';
    }).join('');
    var b0 = QS.fdBuildBoard((d.seeds || [1])[0]);
    H.el.g52Stage.innerHTML = '<div class="g52-res fd-res"><div class="g52-res-head">🔎 틀린그림찾기 60초 결과</div><div class="g52-res-list">' + rows + '</div>' +
      '<div class="fd-res-board">' + fdBoardHtml(b0, true) + '</div></div>';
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
    tvGrace(p.startAt, '두더지 잡기! 10초!', function () { el.moleHint.textContent = '각자 폰 화면에서 두더지를 잡는 중…'; el.moleCount.textContent = '10'; });
  }

  // ================= 엔진 이벤트 =================
  function onEngineEvent(type, data) {
    switch (type) {
      case 'arcade':
        st.lastArcade = data;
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
        tvGrace(data.startAt, (data.icon || '🎮') + ' ' + (data.name || data.gid) + ' — ' + (data.sub || ''), function () { });
        return true;
      }
      case 'm52sub':
        setProg(data.pid, data.score, ('응답 ' + data.count + '/' + data.total));
        sfx('pop');
        return true;
      case 'm52Result':
        st.lastM52Result = data;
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
        tvGrace(now() + (data.bannerMs || 0) + QS.M52_GRACE_MS, '⚡ 신호등 반응속도 — 빨간불이면 기다리고, 초록불에 가장 빨리 누르세요!', function () { });
        return false;
      case 'simonStart':
        tvGrace(now() + (data.bannerMs || 0) + QS.M52_GRACE_MS, '🎵 순서 기억 — 빛과 소리 순서를 따라 폰에서 누르세요!', function () { });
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
        if (e.phase === 'm52' && st.g52) {
          var sc = Math.max(0, Math.round(Number(msg.score) || 0));
          setProg(pid, sc);
          if (msg.extra) setProg(pid, sc, String(msg.extra).slice(0, 16));
        }
        break;
      }
      case 'odd': {
        e.submitOdd(pid, { score: msg.score, found: msg.found, wrongs: msg.wrongs, boards: msg.boards });
        break;
      }
      case 'oddProgress': {
        e.oddProgress(pid, { found: msg.found, score: msg.score });
        break;
      }
      case 'c31take': {
        var cr = e.c31Take(pid, msg.take);
        if (!cr.ok) sendTo(pid, { t: 'c31Reject', reason: cr.reason || '지금은 누를 수 없어요.' });
        break;
      }
      case 'wlClue': {
        var wr = e.submitWlClue(pid, msg.text);
        if (!wr.ok) sendTo(pid, { t: 'wlReject', reason: wr.reason || '힌트를 낼 수 없어요.' });
        break;
      }
      case 'wlGuess': {
        var wg = e.submitWlGuess(pid, msg.val);
        sendTo(pid, { t: 'wlAck', ok: wg.ok, reason: wg.reason || '', val: wg.val });
        break;
      }
      case 'joHint': {
        var jr = e.submitJoHint(pid, msg.text);
        sendTo(pid, { t: 'joAck', ok: jr.ok, reason: jr.reason || '' });
        break;
      }
      case 'joPick': {
        var jp = e.submitJoPick(pid, msg.choice);
        if (!jp.ok) sendTo(pid, { t: 'joAck', ok: false, reason: jp.reason || '' });
        break;
      }
      case 'snAnswer': {
        var sr = e.submitSn(pid, msg);
        if (!sr.ok && sr.reason !== 'dup') sendTo(pid, { t: 'snAck', ok: false, reason: sr.reason || '' });
        else if (sr.ok) sendTo(pid, { t: 'snAck', ok: true, correct: sr.correct, pts: sr.pts, round: msg.round });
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
      unlockAll(); say('start'); sfx('start');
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
    return false;
  }

  // 재접속 폰에 현재 상태 재전송
  function onSendState(pid) {
    var e = eng();
    if (!e) return false;
    if (e.phase === 'arcade' && st.lastArcade) { sendTo(pid, e.arcadePayload(null)); return true; }
    if (e.phase === 'm52' && st.lastM52) { sendTo(pid, st.lastM52); return true; }
    if (e.phase === 'm52Result' && st.lastM52Result) { sendTo(pid, st.lastM52Result); return true; }
    if (e.phase === 'odd' && e.oddPayload) { sendTo(pid, e.oddPayload()); return true; }
    if (e.phase === 'oddResult' && st.lastOddResult) { sendTo(pid, st.lastOddResult); return true; }
    if (e.phase === 'mole' && st.lastMole) { sendTo(pid, st.lastMole); return true; }
    if (e.phase === 'c31' && e.g31) { sendTo(pid, e.c31Payload()); return true; }
    if (e.phase === 'wl' && e.wl && e.wlPayload) { sendTo(pid, e.wlPayload()); return true; }
    if (e.phase === 'jo' && e.jo && e.joPayload) { sendTo(pid, e.joPayload()); return true; }
    if (e.phase === 'sn' && e.sn && e.snPayload) { sendTo(pid, e.snPayload()); return true; }
    return false;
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
      var t = $('#c31Timer'); if (t) t.textContent = Math.ceil(rem / 1000) + '초';
    }, 150);
  }
  function tvC31StartGrace() {
    var el = H.el;
    H.showScene('g52');
    el.g52Chip.textContent = '💣 대폭발 31';
    el.g52Cat.textContent = '💣 대폭발 31';
    el.g52Stage.innerHTML = '<div class="tv-c31 intro"><div class="c31-bomb big"><img src="assets/v52/bomb.png" alt=""></div>' +
      '<div class="c31-intro-t">31에서 시작! 차례마다 <b>1~3</b>을 빼고 패스!<br><b>0에 걸리면 폭발💥</b></div></div>';
  }
  function wlScaleSvg(center, half, guesses, reveal) {
    var ticks = '';
    for (var i = 1; i <= 10; i++) {
      var x = 40 + (i - 1) * 80;
      ticks += '<line x1="' + x + '" y1="' + (reveal ? 150 : 120) + '" x2="' + x + '" y2="200" stroke="rgba(255,255,255,.55)" stroke-width="3"/>' +
        '<text x="' + x + '" y="232" text-anchor="middle" class="wl-tick-t">' + i + '</text>';
    }
    var band = reveal ? ('<rect x="' + (40 + (center - half - 1) * 80) + '" y="150" width="' + (half * 2 * 80) + '" height="50" rx="8" fill="rgba(255,224,102,.55)" stroke="#ffe066" stroke-width="3"/>') : '';
    var marks = '';
    (guesses || []).forEach(function (g, i) {
      if (g.val == null) return;
      var x = 40 + (g.val - 1) * 80;
      var yy = 64 - (i % 2) * 30;
      marks += '<g class="wl-mark"><line x1="' + x + '" y1="' + (yy + 6) + '" x2="' + x + '" y2="160" stroke="#fff" stroke-width="3" stroke-dasharray="6 5"/>' +
        '<circle cx="' + x + '" cy="175" r="13" fill="#7c3aed" stroke="#fff" stroke-width="5"/>' +
        '<rect x="' + (x - 86) + '" y="' + (yy - 24) + '" width="172" height="34" rx="17" fill="rgba(124,58,237,.92)" stroke="#fff" stroke-width="2"/>' +
        '<text x="' + x + '" y="' + (yy - 1) + '" text-anchor="middle" class="wl-mark-t">' + esc(g.nick) + ' · ' + g.val + ' · +' + g.score + '</text></g>';
    });
    return '<svg viewBox="0 0 820 270" class="wl-scale">' + ticks + band + '<line x1="40" y1="175" x2="760" y2="175" stroke="#fff" stroke-width="8" stroke-linecap="round"/>' + marks + '</svg>';
  }
  function tvWlRound(d) {
    st.wl = d;
    H.showScene('g52');
    H.el.g52Chip.textContent = '📏 가족 텔레파시 눈금 ' + (d.round ? (d.round + ' / ' + d.total) : '');
    H.el.g52Cat.textContent = '📏 가족 텔레파시 눈금';
    H.el.g52Stage.innerHTML = '<div class="tv-wl"><div class="wl-poles"><span class="wl-left">' + esc(d.left) + '</span>' +
      '<span class="wl-giver">히트를 내는 사람: <b>' + esc(d.giver ? d.giver.nick : '?') + '</b></span>' +
      '<span class="wl-right">' + esc(d.right) + '</span></div>' +
      '<div class="wl-mid" id="wlMid">' + wlScaleSvg(0, 0, [], false) + '</div>' +
      '<div class="wl-status" id="wlStatus">' + (d.giver ? esc(d.giver.nick) : '') + '님이 폰에서 힌트를 입력하는 중…</div></div>';
    if (d.grace) tvGrace(d.graceUntil || (now() + QS.M52_GRACE_MS), '📏 가족 텔레파시 눈금 — 힌트를 듣고 1~10 다이얼을 맞혀라!', function () { });
  }
  function tvWlClue(d) {
    var mid = $('#wlMid'), stt = $('#wlStatus');
    if (stt) stt.innerHTML = '💡 힌트: <b class="wl-clue">“' + esc(d.clue) + '”</b> — 폰 다이얼을 <b>1~10</b>으로 맞혀라!';
  }
  function tvWlResult(d) {
    var mid = $('#wlMid'), stt = $('#wlStatus');
    if (mid) mid.innerHTML = wlScaleSvg(d.center, d.half, d.guesses, true);
    if (stt) stt.innerHTML = '🎯 정답 구간 <b>' + (d.center - d.half).toFixed(1) + ' ~ ' + (d.center + d.half).toFixed(1) + '</b> · 힌트 “' + esc(d.clue) + '” · ' +
      (d.giver ? ('힌트 점수 ' + d.giver.score) : '');
    sfx('correct');
  }
  function tvJoRound(d) {
    st.jo = d;
    H.showScene('g52');
    H.el.g52Chip.textContent = '🚫 나만 아는 금기어 힌트 ' + (d.round ? (d.round + ' / ' + d.total) : '');
    H.el.g52Cat.textContent = '🚫 나만 아는 금기어 힌트';
    H.el.g52Stage.innerHTML = '<div class="tv-jo"><div class="jo-word">❓ ' + new Array(d.wordLen + 1).join('O ') + '<small>(' + d.wordLen + '글자)</small></div>' +
      '<div class="jo-guesser">추측자: <b>' + esc(d.guesser ? d.guesser.nick : '?') + '</b> — 제시어는 추측자만 빼고 폰으로 몰래!</div>' +
      '<div class="jo-hints" id="joHints"></div>' +
      '<div class="jo-status" id="joStatus">각자 금기어를 피해 1단어 힌트를 입력하는 중…</div></div>';
    if (d.grace) tvGrace(d.graceUntil || (now() + QS.M52_GRACE_MS), '🚫 금기어 힌트 — 제시어를 몰래 보고 1단어 힌트!', function () { });
  }
  function tvJoHints(d) {
    var box = $('#joHints'), stt = $('#joStatus');
    if (box) box.innerHTML = (d.hints || []).map(function (h) {
      var cls = h.status === 'ok' ? 'ok' : (h.status === 'dup' ? 'dup' : 'ban');
      var tag = h.status === 'ok' ? '' : (h.status === 'dup' ? ' 중복 삭제' : ' 금기어!');
      return '<div class="jo-hint ' + cls + '"><span>' + QS.avatarHtml(h.avatar) + '</span><b>' + esc(h.text) + '</b><small>' + esc(h.nick) + tag + '</small></div>';
    }).join('');
    if (stt) stt.innerHTML = '💡 남은 힌트로 <b>' + esc(d.guesser ? d.guesser.nick : '추측자') + '</b>님이 추측 중…';
    sfx('pop');
  }
  function tvJoResult(d) {
    var stt = $('#joStatus'), box = $('#joHints');
    if (box) box.innerHTML = (d.hints || []).map(function (h) {
      var cls = h.status === 'ok' ? 'ok' : (h.status === 'dup' ? 'dup' : 'ban');
      var tag = h.status === 'ok' ? '' : (h.status === 'dup' ? ' 중복 삭제' : ' 금기어!');
      return '<div class="jo-hint ' + cls + '"><span>' + QS.avatarHtml(h.avatar) + '</span><b>' + esc(h.text) + '</b><small>' + esc(h.nick) + tag + '</small></div>';
    }).join('');
    if (stt) stt.innerHTML = (d.correct ? '🎉 정답! 제시어는 <b>' + esc(d.word) + '</b>' : '💥 아쉽다! 제시어는 <b>' + esc(d.word) + '</b>') +
      (d.correct ? ' — 추측자 +100 · 살아남은 힌트 +40' : '');
    var wd = $('.jo-word'); if (wd) wd.innerHTML = '🔤 ' + esc(d.word);
    sfx(d.correct ? 'correct' : 'wrong');
  }
  function tvSnRound(d) {
    st.sn = d;
    H.showScene('g52');
    H.el.g52Chip.textContent = '🔊 1초 소리 퀴즈 ' + d.round + '/' + d.total;
    H.el.g52Cat.textContent = '🔊 1초 소리 퀴즈';
    H.el.g52Stage.innerHTML = '<div class="tv-sn"><div class="sn-speaker"><img src="assets/v52/icon_sound.png" alt=""></div>' +
      '<div class="sn-opts">' + d.options.map(function (o, i) { return '<div class="sn-opt" data-i="' + i + '"><span>' + QS.LETTERS[i] + '</span>' + esc(o) + '</div>'; }).join('') + '</div>' +
      '<div class="sn-timer"><i id="snTime">4</i>초</div>' +
      '<div class="g52-prog" id="g52ProgBox">' + progHtml(d.players) + '</div></div>';
    try { QS.Audio.playSfx('sound_' + d.sound); } catch (e) {}
    if (st.tick) clearInterval(st.tick);
    st.tick = setInterval(function () {
      var rem = Math.max(0, d.deadline - now());
      var t = $('#snTime'); if (t) t.textContent = Math.ceil(rem / 1000);
    }, 120);
  }
  function tvSnReveal(d) {
    var opts = document.querySelectorAll('.tv-sn .sn-opt');
    for (var i = 0; i < opts.length; i++) opts[i].classList.toggle('ok', i === d.ans);
    var t = $('#snTime'); if (t) t.parentNode.innerHTML = '정답: <b>' + esc(d.name) + '</b>';
    sfx('correct');
  }

  // 훅: 엔진 이벤트 중 위 TV 미니게임용 이벤트를 여기서 처리
  function handleExtraEngineEvent(type, data) {
    switch (type) {
      case 'c31State':
        if (data.grace) { tvC31StartGrace(); tvGrace(data.graceUntil, '💣 대폭발 31 — 1~3씩 빼고 0에 걸리면 폭발!', function () { var e = eng(); if (e && e.g31 && e.c31Payload) tvC31(e.c31Payload()); }); bc(data); return true; }
        tvC31(data); bc(data); return true;
      case 'wlRound': tvWlRound(data); bc(data); return true;
      case 'wlGiver': sendTo(data.pid, data); return true;
      case 'wlClue': tvWlClue(data); bc(data); return true;
      case 'wlAnswered': bc({ t: 'wlAnswered', count: data.count, total: data.total }); return true;
      case 'wlResult': tvWlResult(data); bc(data); return true;
      case 'joRound': tvJoRound(data); bc(data); return true;
      case 'joWord': sendTo(data.pid, data); return true;
      case 'joAnswered': bc({ t: 'joAnswered', count: data.count, total: data.total }); return true;
      case 'joHints': tvJoHints(data); bc(data); return true;
      case 'joGuess': sendTo(data.pid, data); return true;
      case 'joResult': tvJoResult(data); bc(data); return true;
      case 'snGrace': bc(data); return true;
      case 'snRound': tvSnRound(data); bc(data); return true;
      case 'snAnswered': bc({ t: 'snAnswered', count: data.count, total: data.total }); return true;
      case 'snReveal': tvSnReveal(data); bc(data); return true;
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
    if (p === 'm52Result' || p === 'c31Result') e.goNext();
  }
  function reset() {
    st.lastM52 = null; st.lastM52Result = null; st.lastArcade = null; st.lastOdd = null; st.lastOddResult = null; st.lastMole = null;
    st.g52 = null; st.wl = null; st.jo = null; st.sn = null; st.lastMRoul = null;
    for (var i = 0; i < (st.mRoulTick || []).length; i++) clearTimeout(st.mRoulTick[i]);
    st.mRoulTick = [];
    clearInterval(st.tick); st.tick = 0;
    clearInterval(st.graceTick); st.graceTick = 0;
    if (H && H.el && H.el.tvGrace) H.el.tvGrace.classList.add('hidden');
  }

  QS.Host52 = {
    init: init,
    reset: reset,
    unlockAll: unlockAll,
    say: say,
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
