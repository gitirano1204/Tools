/* 신영네 파티 v5.2 — 폰 리모컨 확장 (player52.js)
 *  - ▲ 삼각형 3색 오락실 버튼 컨트롤러 (위 초록 · 아래왼쪽 빨강 · 아래오른쪽 파랑)
 *  - 신규 미니게임 10종 폰 화면 + 틀린그림찾기 60초 + 3-2-1 유예 오버레이
 *  - 🎮 미니게임 천국 메뉴/결과
 */
(function () {
  'use strict';
  var QS = window.QS;
  if (!QS) return;
  function PH() { return QS.PlayerHooks; }
  function $(s) { return document.querySelector(s); }
  function esc(s) { return QS.esc(s); }
  function now() { return Date.now(); }
  function send(m) { try { PH().send(m); } catch (e) {} }
  function sfx(n, o) { try { PH().sfx(n, o); } catch (e) {} }
  function toast(t, ms) { try { PH().toast(t, ms); } catch (e) {} }
  function me() { return PH().me(); }

  var cur = null;            // 현재 미니게임 컨트롤러 { onCtl, onTap, cleanup }
  var timers = [];
  var grace = { tick: 0, until: 0 };
  var lastM52Result = null;

  function addTimer(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function addInt(fn, ms) { var id = setInterval(fn, ms); timers.push(id); return id; }
  function clearGame() {
    for (var i = 0; i < timers.length; i++) { clearTimeout(timers[i]); clearInterval(timers[i]); }
    timers = [];
    if (cur && cur.cleanup) { try { cur.cleanup(); } catch (e) {} }
    cur = null;
  }
  function stage() { return $('#m52Stage'); }
  function showM52(chip, html) {
    PH().showScreen('m52');
    if (chip != null) $('#m52Chip').textContent = chip;
    var s = stage(); s.innerHTML = html;
    $('#m52Timer').textContent = '';
  }
  function setTimerTxt(t) { var e = $('#m52Timer'); if (e) e.textContent = t; }

  // ================= 3-2-1 유예 오버레이 (폰) =================
  function graceOverlay(until, sub, onDone) {
    var box = $('#pGrace');
    if (!box) { if (onDone) onDone(); return; }
    clearInterval(grace.tick);
    box.classList.remove('hidden');
    box.classList.remove('counting');
    $('#pGraceSub').textContent = sub || '곧 시작합니다!';
    var last = '';
    var tick = function () {
      var rem = until - now();
      if (rem <= 0) {
        clearInterval(grace.tick); grace.tick = 0;
        box.classList.add('hidden');
        QS.vib(60); sfx('go');
        if (onDone) onDone();
        return;
      }
      var el = $('#pGraceNum');
      if (rem > QS.M52_GRACE_MS) {
        box.classList.remove('counting');
        el.textContent = '🎮';
        return;
      }
      box.classList.add('counting');
      var n = String(Math.max(1, Math.min(3, Math.ceil(rem / 1000))));
      if (n !== last) {
        last = n;
        el.textContent = n;
        el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
        QS.vib(35); sfx('countdown', { n: Number(n) });
      }
    };
    tick();
    grace.tick = setInterval(tick, 50);
  }
  function hideGrace() { clearInterval(grace.tick); grace.tick = 0; var b = $('#pGrace'); if (b) b.classList.add('hidden'); }

  // ================= 3색 버튼 (▲ 삼각형) 탭 처리 =================
  function ripple(btn, ev) {
    try {
      var r = document.createElement('span');
      r.className = 'ctl-ripple';
      var rect = btn.getBoundingClientRect();
      r.style.left = ((ev.clientX || rect.left + rect.width / 2) - rect.left) + 'px';
      r.style.top = ((ev.clientY || rect.top + rect.height / 2) - rect.top) + 'px';
      btn.appendChild(r);
      setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 380);
    } catch (e) {}
  }
  function pressFx(btn) {
    if (!btn) return;
    btn.classList.add('pressed');
    setTimeout(function () { btn.classList.remove('pressed'); }, 110);
  }

  // ================= v5.3: TV 주시 + 폰 최소 컨트롤러 (8종) =================
  //  폰은 시선을 TV에 둔 채 누를 수 있는 버튼 패드만 띄운다. 모든 게임에서 진행 점수를 실시간(m52prog)으로 보내
  //  종료 시점에 최종 제출이 늦거나 유실돼도 결과가 '미제출 +0'이 되지 않게 한다.
  var progLast = 0;
  function sendProg(gid, score, tie, detail, force) {
    var tn = now();
    if (!force && tn - progLast < 250) return;
    progLast = tn;
    send({ t: 'm52prog', gid: gid, score: Math.round(score), tie: tie, detail: detail || '' });
  }
  function submitScore(gid, score, tie, detail) {
    send({ t: 'm52sub', gid: gid, score: Math.round(score), tie: tie, detail: detail || '' });
  }
  function tvHint(txt) { return '<div class="tvhint">📺 ' + txt + '</div>'; }
  // A·B·C·D 4지 선택 패드 (초고속 줌아웃 · 1초 소리 퀴즈)
  function choicePadHtml(labels) {
    labels = labels || ['A', 'B', 'C', 'D'];
    var h = '<div class="c4-pad">';
    for (var i = 0; i < 4; i++) h += '<button type="button" class="c4-btn c4-' + i + '" data-ctl="' + i + '"><b>' + labels[i] + '</b></button>';
    h += '</div>';
    return h;
  }
  // 폰 로컬 기준 시작/종료 시각 — 기기 시계 오차와 네트워크 지연에 영향받지 않는다
  function timing(p) {
    var recv = now();
    var sent = Number(p.sentAt) || 0;
    var lead = (p.bannerMs || 0) + (p.graceMs == null ? QS.M52_GRACE_MS : p.graceMs);
    var localStart = (sent && p.startAt) ? (recv + (p.startAt - sent)) : (recv + lead);
    if (localStart < recv - 400) localStart = recv;   // 이미 시작된 뒤 받은 경우(재접속) 즉시 시작
    return { startAt: localStart, endAt: localStart + (p.durMs || 0) };
  }
  function localStartFrom(msg) {
    var recv = now();
    var lead = (msg.bannerMs || 0) + (msg.graceMs == null ? QS.M52_GRACE_MS : msg.graceMs);
    return recv + lead;
  }
  function waitScreen(ico, txt, sub) {
    showM52(null, '<div class="g52-wait ctl-wait"><div class="gw-ico">' + ico + '</div><div class="gw-t">' + txt + '</div>' +
      (sub ? '<div class="gw-s">' + sub + '</div>' : '') + '</div>');
  }

  var G = {};   // gid → 폰 컨트롤러 시작 함수

  // 1) 🎲 주사위 놀이 — TV: 3주사위 / 폰: ▲ 3색 버튼만
  G.dice = function (p) {
    var d = p.data, tm = timing(p);
    var res = { score: 0, ok: 0, ms: 0, round: -1, done: false };
    waitScreen('🎲', '주사위를 굴리는 중…', 'TV의 가장 큰 주사위 눈을 찾아 버튼을 누르세요!');
    cur = {
      onCtl: function (idx) {
        if (res.done) return;
        var e = now() - tm.startAt;
        if (e < 0) return;
        var r = Math.floor(e / d.roundMs);
        if (r >= d.rounds.length) return;
        var inR = e - r * d.roundMs;
        if (inR < d.rollMs) return;             // 굴리는 중에는 무시
        if (res.round === r) return;            // 이번 라운드 이미 눌렀다
        res.round = r;
        var round = d.rounds[r];
        var fb = $('#dcFb');
        if (idx === round.max) {
          var gain = 10 + round.mx;
          res.score += gain; res.ok++;
          if (fb) { fb.textContent = '+' + gain; fb.className = 'dc-fb show good'; }
          sfx('diceGood'); QS.vib(25);
        } else {
          res.ms += 4000;
          if (fb) { fb.textContent = '땡!'; fb.className = 'dc-fb show bad'; }
          sfx('diceBad'); QS.vib([30, 25, 30]);
        }
        updatePadScore();
        sendProg('dice', res.score, res.ms, res.ok + '/' + d.rounds.length + ' 정답', true);
      }
    };
    function updatePadScore() {
      var sc = $('#dcScore'); if (sc) sc.textContent = res.score;
      var rd = $('#dcRound'); if (rd) rd.textContent = '점수 ' + res.score + ' · ' + res.ok + '정답';
    }
    function playFrom() {
      showM52(null, '<div class="ctl-wrap dc-wrap"><div class="ctl-head"><b class="ctl-score" id="dcScore">0</b><span id="dcRound">TV를 보세요</span></div>' +
        tvHint('가장 큰 주사위 눈의 위치 버튼! 🟢위 · 🔴왼쪽 · 🔵오른쪽') +
        '<div class="dc-fb" id="dcFb"></div>' +
        QS.ctlPadHtml({ 0: '위', 1: '왼쪽', 2: '오른쪽' }) + '</div>');
      addInt(function () {
        if (res.done) return;
        var e = now() - tm.startAt;
        if (e < 0) return;
        if (e >= d.rounds.length * d.roundMs) {
          res.done = true; clearGame();
          submitScore('dice', res.score, res.ms, res.ok + '/' + d.rounds.length + ' 정답');
          waitScreen('🎲', '제출 완료! 결과를 기다려요…', '점수 <b>' + res.score + '</b>');
        }
      }, 120);
    }
    graceOverlay(tm.startAt, '주사위 놀이!', playFrom);
  };

  // 2) 🧱 블럭 빼내기 — TV에 뜬 블록 색과 같은 버튼 연타 / 폰: ▲ 3색 버튼 + 색깔 외치기
  G.blockpull = function (p) {
    var d = p.data, tm = timing(p);
    var blockMs = d.blockMs || 500;
    var seq = d.seq || [];
    var COLKEY = ['block_red', 'block_green', 'block_blue'];   // 0=빨강 1=초록 2=파랑
    var CTL2COL = [1, 0, 2];                                   // 0=초록 1=빨강 2=파랑
    var s = { score: 0, ok: 0, combo: 0, bestCombo: 0, lock: 0, lastBi: -1, done: false };
    waitScreen('🧱', '블럭을 준비하는 중…', 'TV에 뜬 블록과 같은 색 버튼을 누르세요!');
    cur = {
      onCtl: function (idx) {
        if (s.done) return;
        var ci = CTL2COL[idx];
        // 색깔 외치기 — AudioBuffer 캐시로 0ms 지연 재생 (연타해도 밀리지 않는다)
        try { if (QS.Audio && QS.Audio.sayFast) QS.Audio.sayFast(COLKEY[ci]); } catch (e) {}
        if (now() < s.lock) return;
        var e = now() - tm.startAt;
        if (e < 0 || e >= seq.length * blockMs) return;
        var bi = Math.floor(e / blockMs);
        var fb = $('#bpFb');
        if (ci === seq[bi]) {
          if (s.lastBi === bi) return;   // 한 블록은 한 번만 점수 (연타 방지)
          s.lastBi = bi;
          s.ok++; s.combo++; s.score += 10;
          if (s.combo > s.bestCombo) s.bestCombo = s.combo;
          sfx('blockHit', { c: ci }); QS.vib(10);
          if (fb) { fb.textContent = '+' + (s.combo >= 5 && s.combo % 5 === 0 ? '10 🔥' : '10'); fb.className = 'dc-fb show good'; }
          if (s.combo > 0 && s.combo % 5 === 0) sfx('comboUp', { n: s.combo / 5 });
        } else {
          s.combo = 0; s.lock = now() + 260;
          sfx('blockMiss'); QS.vib(30);
          if (fb) { fb.textContent = '땡!'; fb.className = 'dc-fb show bad'; }
        }
        var sc = $('#bpScore'); if (sc) sc.textContent = s.score;
        var cb = $('#bpCombo'); if (cb) cb.textContent = s.combo >= 2 ? ('🔥 ' + s.combo + '콤보') : '';
        sendProg('blockpull', s.score, -s.ok, s.ok + '블럭 · 최고 ' + s.bestCombo + '콤보');
      }
    };
    function playFrom() {
      showM52(null, '<div class="ctl-wrap bp-wrap"><div class="ctl-head"><b class="ctl-score" id="bpScore">0</b><span id="bpCombo"></span></div>' +
        tvHint('TV에 뜬 블록과 <b>같은 색</b> 버튼을 연타! 🟢초록 · 🔴빨강 · 🔵파랑') +
        '<div class="dc-fb" id="bpFb"></div>' +
        QS.ctlPadHtml({ 0: '초록', 1: '빨강', 2: '파랑' }) + '</div>');
      // 색깔 음성 3종을 미리 버퍼로 받아 둔다(0ms 재생)
      try { if (QS.Audio && QS.Audio.preloadVoices) QS.Audio.preloadVoices(['block_red', 'block_green', 'block_blue']); } catch (e) {}
      addInt(function () {
        if (s.done) return;
        var rem = Math.max(0, tm.endAt - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        if (rem <= 0) {
          s.done = true; clearGame();
          submitScore('blockpull', s.score, -s.ok, s.ok + '블럭 · 최고 ' + s.bestCombo + '콤보');
          sendProg('blockpull', s.score, -s.ok, s.ok + '블럭 · 최고 ' + s.bestCombo + '콤보', true);
          waitScreen('🧱', '제출 완료! 결과를 기다려요…', '점수 <b>' + s.score + '</b> · ' + s.ok + '블럭');
        }
      }, 100);
    }
    graceOverlay(tm.startAt, '블럭 빼내기!', playFrom);
  };

  // 3) 🍔 햄버거 쌓기 — TV: 견본 햄버거 / 폰: ▲ 3색 버튼만 (초록=양상추 · 빨강=패티 · 파랑=치즈)
  G.burger = function (p) {
    var d = p.data, tm = timing(p);
    var CTL2COL = [1, 0, 2];
    var s = { round: -1, ptr: 0, score: 0, phase: '', rEnd: 0, done: false, locked: false, doneCount: 0 };
    waitScreen('🍔', '햄버거를 준비하는 중…', 'TV의 견본 햄버거 순서를 기억하세요!');
    cur = {
      onCtl: function (idx) {
        if (s.done || s.locked || s.phase !== 'input' || s.round < 0) return;
        var seq = d.rounds[s.round].seq;
        var ci = CTL2COL[idx];
        var slot = $('#buSlot' + s.ptr);
        if (ci === seq[s.ptr]) {
          s.ptr++; sfx('burgerPick'); QS.vib(12);
          if (slot) { slot.className = 'bu-slot ok bu-' + ci; slot.textContent = (ci === 0 ? '패티' : ci === 1 ? '양상추' : '치즈'); }
          var nx = $('#buSlot' + s.ptr); if (nx) nx.classList.add('cur');
          if (s.ptr >= seq.length) {
            var rem = Math.max(0, s.rEnd - now());
            var gain = seq.length * 10 + Math.ceil(rem / 1000) * 2;
            s.score += gain; s.locked = true; s.doneCount++;
            sfx('burgerDone'); QS.vib(40);
            var fb = $('#buFb'); if (fb) { fb.textContent = '🎉 완성! +' + gain; fb.className = 'bu-fb good'; }
            sendProg('burger', s.score, -s.score, s.doneCount + '개 완성', true);
          }
        } else {
          s.locked = true; sfx('burgerFail'); QS.vib([40, 30, 40]);
          if (slot) { slot.className = 'bu-slot bad'; slot.textContent = '✕'; }
          var fb2 = $('#buFb'); if (fb2) { fb2.textContent = '❌ 순서가 달라요! 다음 라운드에 도전!'; fb2.className = 'bu-fb bad'; }
        }
      }
    };
    function padHtml() {
      return QS.ctlPadHtml({ 0: '양상추', 1: '패티', 2: '치즈' });
    }
    function renderShell(r, seqLen) {
      var slots = '';
      for (var j = 0; j < seqLen; j++) slots += '<div class="bu-slot' + (j === 0 ? ' cur' : '') + '" id="buSlot' + j + '">' + (j + 1) + '</div>';
      stage().innerHTML = '<div class="ctl-wrap bu-wrap"><div class="ctl-head"><b class="ctl-score" id="buScore">' + s.score + '</b><span id="buState">라운드 ' + (r + 1) + ' / ' + d.rounds.length + '</span></div>' +
        '<div class="bu-slots">' + slots + '</div><div class="bu-fb" id="buFb"></div>' + padHtml() + '</div>';
    }
    function playFrom() {
      addInt(function () {
        if (s.done) return;
        var e = now() - tm.startAt;
        if (e < 0) return;
        var acc = 0, r = -1, inR = 0;
        for (var i = 0; i < d.rounds.length; i++) {
          var rlen = d.showMs + d.rounds[i].seq.length * d.perMs + 500;
          if (e < acc + rlen) { r = i; inR = e - acc; break; }
          acc += rlen;
        }
        if (r < 0) {
          s.done = true; clearGame();
          submitScore('burger', s.score, -s.score, s.doneCount + '/' + d.rounds.length + ' 완성');
          waitScreen('🍔', '제출 완료! 결과를 기다려요…', '점수 <b>' + s.score + '</b>');
          return;
        }
        var seq = d.rounds[r].seq;
        var show = inR < d.showMs;
        if (r !== s.round) {
          s.round = r; s.ptr = 0; s.locked = false; s.phase = show ? 'show' : 'input';
          s.rEnd = tm.startAt + acc + d.showMs + seq.length * d.perMs;
          renderShell(r, seq.length);
        }
        if (s.phase === 'show' && !show) {
          s.phase = 'input';
          var stt = $('#buState'); if (stt) stt.textContent = '라운드 ' + (r + 1) + ' / ' + d.rounds.length + ' · 폰으로 입력!';
          sfx('burgerShow');
        }
        if (s.phase === 'show') {
          var stt2 = $('#buState'); if (stt2) stt2.textContent = '라운드 ' + (r + 1) + ' / ' + d.rounds.length + ' · 👀 TV 견본을 기억!';
        }
        var rl = Math.max(0, s.rEnd - now());
        setTimerTxt('⏱ ' + Math.ceil(rl / 1000) + '초');
        var sc = $('#buScore'); if (sc) sc.textContent = s.score;
      }, 80);
    }
    graceOverlay(tm.startAt, '햄버거 쌓기!', playFrom);
  };

  // 4) 🌺 무궁화 탈출 — TV: 보초 / 폰: ▲ 3색 버튼 (보초가 등 돌렸을 때 연타)
  G.mugunghwa = function (p) {
    var d = p.data, tm = timing(p);
    var s = { progress: 0, wrongs: 0, freeze: 0, done: false, taps: 0 };
    function segAt(e) { var acc = 0; for (var i = 0; i < d.segs.length; i++) { if (e < acc + d.segs[i].ms) return d.segs[i].away; acc += d.segs[i].ms; } return false; }
    waitScreen('🌺', '보초가 보는 중…', 'TV의 보초를 보고, 등 돌렸을 때 버튼을 누르세요!');
    cur = {
      onCtl: function () {
        if (s.done) return;
        var e = now() - tm.startAt;
        if (e < 0) return;
        if (now() < s.freeze) return;
        if (segAt(e)) {
          s.progress = Math.min(100, s.progress + 2); s.taps++;
          sfx('blockHit', { c: 1 }); QS.vib(8);
          if (s.progress >= 100) { finish(true); return; }
        } else {
          s.progress = 0; s.wrongs++; s.freeze = now() + 1200;
          sfx('mugCatch'); QS.vib([60, 40, 60]);
          var st = $('#mgStatus'); if (st) { st.textContent = '🚨 잡혔다! 원점!'; st.className = 'mg-status caught'; }
        }
        var bar = $('#mgBar'); if (bar) bar.style.width = s.progress + '%';
        var pct = $('#mgPct'); if (pct) pct.textContent = s.progress + '%';
        sendProg('mugunghwa', s.progress >= 100 ? 100 : s.progress, s.wrongs, s.progress + '%', s.progress === 0);
      }
    };
    var finished = false;
    function finish(escaped) {
      if (finished) return; finished = true; s.done = true;
      var rem = Math.max(0, tm.endAt - now());
      var score = (escaped || s.progress >= 100) ? (100 + Math.ceil(rem / 1000) * 4) : s.progress;
      clearGame();
      submitScore('mugunghwa', score, s.wrongs, (s.progress >= 100 ? '🎉 탈출!' : s.progress + '%') + (s.wrongs ? (' · 잡힘 ' + s.wrongs) : ''));
      waitScreen('🌺', (s.progress >= 100 ? '🎉 무궁화 탈출 성공!' : '시간 종료!'), '점수 <b>' + score + '</b>');
    }
    function playFrom() {
      showM52(null, '<div class="ctl-wrap mg-wrap" id="mgWrap"><div class="ctl-head"><b class="ctl-score" id="mgPct">0%</b><span id="mgStatus" class="mg-status">TV를 보세요!</span></div>' +
        '<div class="mg-bar"><i id="mgBar" style="width:0%"></i></div>' +
        tvHint('보초가 <b>등 돌렸을 때만</b> 연타! 돌아보면 멈춰!') +
        QS.ctlPadHtml({ 0: '달려!', 1: '달려!', 2: '달려!' }) + '</div>');
      addInt(function () {
        if (s.done) return;
        var e = now() - tm.startAt;
        if (e < 0) return;
        if (e >= d.durMs) { finish(false); return; }
        if (now() < s.freeze) { var st2 = $('#mgStatus'); if (st2) st2.textContent = '🧊 얼었어요… (' + Math.ceil((s.freeze - now()) / 1000) + ')'; }
        setTimerTxt('⏱ ' + Math.max(0, Math.ceil((tm.endAt - now()) / 1000)) + '초');
        var bar = $('#mgBar'); if (bar) bar.style.width = s.progress + '%';
      }, 80);
    }
    graceOverlay(tm.startAt, '무궁화 탈출!', playFrom);
  };

  // 5) ✏️ 샤프심 연타 — TV: 연필·실시간 점수 / 폰: ▲ 3색 버튼 + 내 점수
  G.mash = function (p) {
    var tm = timing(p);
    var s = { score: 0, taps: 0, last: -1, done: false };
    waitScreen('✏️', '샤프심을 챙기는 중…', '10초 동안 TV를 보며 3색 버튼을 최대한 빨리!');
    cur = {
      onCtl: function (idx) {
        if (s.done) return;
        s.taps++;
        var gain = (s.last === idx) ? 1 : 2;
        s.last = idx; s.score += gain;
        if (s.taps % 10 === 0) { s.score += 5; sfx('comboUp', { n: s.taps / 10 }); } else sfx('pencilTap', { n: s.taps });
        QS.vib(8);
        var sc = $('#msScore'); if (sc) sc.textContent = s.score;
        var pn = $('#msPencil'); if (pn) { pn.classList.remove('jab'); void pn.offsetWidth; pn.classList.add('jab'); }
        sendProg('mash', s.score, -s.taps, s.taps + '타', s.taps % 5 === 0);
      }
    };
    function playFrom() {
      showM52(null, '<div class="ctl-wrap ms-wrap"><div class="ctl-head"><b class="ctl-score"><span id="msScore">0</span><small>점</small></b><span id="msTaps">0타</span></div>' +
        tvHint('10초 광클 연타! 다른 색으로 이어 치면 <b>+2</b> · 10번마다 <b>+5</b>') +
        QS.ctlPadHtml({ 0: '연타!', 1: '연타!', 2: '연타!' }) + '</div>');
      addInt(function () {
        if (s.done) return;
        var rem = Math.max(0, tm.endAt - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        var tp = $('#msTaps'); if (tp) tp.textContent = s.taps + '타';
        if (rem <= 0) {
          s.done = true; clearGame();
          submitScore('mash', s.score, -s.taps, s.taps + '번 연타');
          sendProg('mash', s.score, -s.taps, s.taps + '번 연타', true);
          waitScreen('✏️', '제출 완료! 결과를 기다려요…', '점수 <b>' + s.score + '</b> · ' + s.taps + '타');
        }
      }, 100);
      addInt(function () { if (!s.done) sendProg('mash', s.score, -s.taps, s.taps + '타', true); }, 700);
    }
    graceOverlay(tm.startAt, '샤프심 연타!', playFrom);
  };

  // 6) 🔍 초고속 줌아웃 — TV: 확대→줌아웃 사진 + 4지선다 / 폰: A·B·C·D 버튼만
  G.zoomout = function (p) {
    var d = p.data, tm = timing(p);
    var s = { round: -1, score: 0, ok: 0, locked: false, done: false, roundStart: 0 };
    waitScreen('🔍', '확대경을 준비하는 중…', 'TV 사진이 점점 작아져요. 정체를 맞혀 보세요!');
    cur = {
      onCtl: function (idx) {
        if (s.done || s.locked || s.round < 0) return;
        var r = s.round;
        if (r >= d.rounds.length) return;
        s.locked = true;
        var ms = Math.max(0, now() - s.roundStart);
        var rd = d.rounds[r];
        var fb = $('#zoFb');
        if (idx === rd.ans) {
          var pts = Math.max(40, Math.round(100 - 60 * (ms / d.zoomMs)));
          s.score += pts; s.ok++;
          if (fb) { fb.textContent = '🎉 정답! +' + pts; fb.className = 'dc-fb show good'; }
          sfx('zoomAnswer'); QS.vib(30);
        } else {
          if (fb) { fb.textContent = '❌ 오답! 정답은 ' + rd.name; fb.className = 'dc-fb show bad'; }
          sfx('wrong'); QS.vib([30, 30, 30]);
        }
        var sc = $('#zoScore'); if (sc) sc.textContent = s.score;
        sendProg('zoomout', s.score, -s.ok, s.ok + '/' + d.rounds.length + ' 정답', true);
      }
    };
    function playFrom() {
      showM52(null, '<div class="ctl-wrap zo-wrap"><div class="ctl-head"><b class="ctl-score" id="zoScore">0</b><span id="zoRound">1 / ' + d.rounds.length + '</span></div>' +
        tvHint('TV의 사진과 보기를 보고 <b>A·B·C·D</b> 버튼을 누르세요!') +
        '<div class="dc-fb" id="zoFb"></div>' + choicePadHtml(['A', 'B', 'C', 'D']) + '</div>');
      addInt(function () {
        if (s.done) return;
        var e = now() - tm.startAt;
        if (e < 0) return;
        var r = Math.floor(e / d.roundMs);
        if (r >= d.rounds.length) {
          s.done = true; clearGame();
          submitScore('zoomout', s.score, -s.ok, s.ok + '/' + d.rounds.length + ' 정답');
          waitScreen('🔍', '제출 완료! 결과를 기다려요…', '점수 <b>' + s.score + '</b>');
          return;
        }
        var inR = e - r * d.roundMs;
        if (r !== s.round) {
          s.round = r; s.locked = false; s.roundStart = tm.startAt + r * d.roundMs;
          var rdEl = $('#zoRound'); if (rdEl) rdEl.textContent = (r + 1) + ' / ' + d.rounds.length;
          var fb = $('#zoFb'); if (fb) fb.className = 'dc-fb';
        }
        setTimerTxt('⏱ ' + Math.ceil(Math.max(0, d.zoomMs - inR) / 1000) + '초');
      }, 70);
    }
    graceOverlay(tm.startAt, '초고속 줌아웃!', playFrom);
  };

  // ================= 7) 대폭발 31 =================
  function showC31(d) {
    clearGame();
    if (d.grace) {
      showM52((d.ctxRound ? ('🎁 R' + d.ctxRound + ' 보너스 미니게임') : '🎮 미니게임') + ' · 💣 대폭발 31',
        '<div class="g52-wait"><div class="gw-ico">💣</div><div class="gw-t">대폭발 31!</div><div class="gw-s">31에서 시작해 1~3씩 빼요. <b>0에 걸리면 폭발!</b></div></div>');
      graceOverlay(localStartFrom(d), '대폭발 31!', function () { });
      return;
    }
    var myTurn = d.turnPid === me().pid;
    var moves = (d.moves || []).slice(-6).map(function (m) {
      var p = null; (d.order || []).forEach(function (x) { if (x.pid === m.pid) p = x; });
      return '<span class="c31-mv">' + esc(p ? p.nick : '?') + ' −' + m.take + '</span>';
    }).join('');
    showM52((d.ctxRound ? ('🎁 R' + d.ctxRound + ' 보너스 미니게임') : '🎮 미니게임') + ' · 💣 대폭발 31',
      '<div class="c31p-wrap' + (myTurn ? ' myturn' : '') + '"><div class="c31p-num">' + d.n + '</div>' +
      '<div class="c31p-turn">' + (myTurn ? '🔥 <b>내 차례!</b> 1~3을 빼세요!' : '<b>' + esc(d.turnNick) + '</b>님 차례… 기다리는 중') + '</div>' +
      '<div class="c31p-moves">' + moves + '</div>' +
      (myTurn ? QS.ctlPadHtml({ 0: '−1', 1: '−2', 2: '−3' }) : '<div class="c31p-wait"><img src="assets/v52/bomb.png" alt=""></div>') + '</div>');
    cur = {
      onCtl: function (idx) {
        if (!myTurn) return;
        send({ t: 'c31take', take: idx + 1 });
      }
    };
    if (d.deadline) {
      addInt(function () {
        var rem = Math.max(0, d.deadline - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
      }, 150);
    }
  }

  // ================= 10) 1초 소리 퀴즈 =================
  function showSnGrace(d) {
    clearGame();
    showM52((d.ctxRound ? ('🎁 R' + d.ctxRound + ' 보너스 미니게임') : '🎮 미니게임') + ' · 🔊 1초 소리 퀴즈', '<div class="g52-wait"><div class="gw-ico">🔊</div><div class="gw-t">1초 소리 퀴즈!</div><div class="gw-s">소리를 듣고 가장 빨리 4지선다 터치!</div></div>');
    graceOverlay(localStartFrom(d), '1초 소리 퀴즈!', function () { });
  }
  function showSnRound(d) {
    // v5.3: TV 주시 — 소리와 보기 글자는 TV에만, 폰은 A·B·C·D 버튼만
    clearGame();
    showM52('🔊 1초 소리 퀴즈 ' + d.round + ' / ' + d.total, '<div class="ctl-wrap sn-wrap"><div class="ctl-head"><b class="ctl-score">' + d.round + ' / ' + d.total + '</b><span id="snTime">4초</span></div>' +
      tvHint('TV에서 소리를 듣고 보기를 확인한 뒤 <b>A·B·C·D</b> 버튼을 누르세요!') +
      '<div class="dc-fb" id="snFb"></div>' + choicePadHtml(['A', 'B', 'C', 'D']) + '</div>');
    var answered = false, started = now();
    try { QS.Audio.playSfx('sound_' + d.sound); } catch (e) {}
    QS.vib(30);
    cur = {
      onCtl: function (idx) {
        if (answered) return;
        answered = true;
        send({ t: 'snAnswer', round: d.round, choice: idx, ms: now() - started });
        var fb = $('#snFb'); if (fb) { fb.textContent = QS.LETTERS[idx] + ' 선택!'; fb.className = 'dc-fb show'; }
      }
    };
    addInt(function () {
      var rem = Math.max(0, d.deadline - now());
      var t = $('#snTime'); if (t) t.textContent = Math.ceil(rem / 1000) + '초';
    }, 120);
  }
  function onSnAck(m) {
    var fb = $('#snFb');
    if (fb) { fb.textContent = m.ok ? (m.correct ? ('🎉 정답! +' + m.pts) : '땡! 오답이에요') : (m.reason || ''); fb.className = 'sn-fb ' + (m.ok ? (m.correct ? 'good' : 'bad') : ''); }
    if (m.ok) { sfx(m.correct ? 'correct' : 'wrong'); QS.vib(m.correct ? 40 : 25); }
  }
  function showSnReveal(d) {
    var opts = document.querySelectorAll('.sn-wrap .c4-btn');
    for (var i = 0; i < opts.length; i++) { opts[i].classList.add(i === d.ans ? 'ok' : 'dim'); opts[i].disabled = true; }
    var fb = $('#snFb'); if (fb) { fb.textContent = '정답: ' + d.name; fb.className = 'dc-fb show good'; }
  }

  // ================= 틀린그림찾기 60초 (폰) =================
  function showOdd52Start(p) {
    clearGame();
    var boards = (p.seeds || []).map(function (s) { return QS.fdBuildBoard(s); });
    var s = { idx: 0, found: [], score: 0, combo: 0, bestCombo: 0, wrongs: 0, totalFound: 0, boardsDone: 0, deadline: p.endAt, done: false, lock: 0 };
    var timerId = 0;
    function boardNow() { return boards[s.idx % boards.length]; }
    function renderBoard() {
      var b = boardNow();
      var foundCircles = s.found.map(function (i) { var d = b.diffs[i]; return '<circle cx="' + d.x + '" cy="' + d.y + '" r="' + d.r + '" fill="rgba(255,224,102,.25)" stroke="#ffe066" stroke-width="5"/>'; }).join('');
      stage().innerHTML = '<div class="fd-wrap"><div class="fd-head"><b>🔎 다른 곳 5곳!</b><span class="fd-boardno">그림 ' + (s.boardsDone + 1) + '</span></div>' +
        '<div class="fd-pair-p"><figure class="fd-mini-fig"><figcaption>원본</figcaption><svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" class="fd-mini">' + b.baseSvg + '</svg></figure>' +
        '<div class="fd-main-wrap"><figcaption>바뀐 그림 — 다른 곳을 탭!</figcaption><svg id="fdMain" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" class="fd-main">' + b.modSvg + '<g id="fdMarks">' + foundCircles + '</g></svg>' +
        '<span class="fd-pop" id="fdPop"></span></div></div>' +
        '<div class="fd-status"><span id="fdFound">0/5</span><span id="fdCombo"></span><span id="fdScore">0점</span></div>' +
        '<div class="fd-hint">정답 <b>+3초</b> · 오답 <b>−2초</b></div></div>';
      var svg = $('#fdMain');
      svg.addEventListener('pointerdown', onTap);
      $('#m52Chip').textContent = (p.arcade ? '🎮 천국 · ' : (p.round ? ('🎁 R' + p.round + ' 보너스 미니게임') : '🎮 미니게임')) + ' · 🔎 틀린그림찾기 60초';
      renderStatus();
    }
    function renderStatus() {
      var f = $('#fdFound'); if (f) f.textContent = s.found.length + '/5';
      var c = $('#fdCombo'); if (c) c.textContent = s.combo >= 2 ? ('🔥 ' + s.combo + '콤보') : '';
      var sc = $('#fdScore'); if (sc) sc.textContent = s.score + '점';
    }
    function onTap(ev) {
      if (s.done) return;
      if (now() - p.startAt < 0) return;
      if (now() < s.lock) return;
      var svg = $('#fdMain');
      var rect = svg.getBoundingClientRect();
      var x = (ev.clientX - rect.left) / rect.width * 400;
      var y = (ev.clientY - rect.top) / rect.height * 300;
      var b = boardNow();
      for (var i = 0; i < b.diffs.length; i++) {
        if (s.found.indexOf(i) >= 0) continue;
        var d = b.diffs[i];
        var dx = x - d.x, dy = y - d.y;
        if (dx * dx + dy * dy <= d.r * d.r) {
          s.found.push(i); s.combo++; s.totalFound++;
          if (s.combo > s.bestCombo) s.bestCombo = s.combo;
          var gain = 10 + Math.min(5, s.combo) * 5;
          s.score += gain;
          s.deadline += QS.ODD_ADD_MS;
          var marks = $('#fdMarks');
          if (marks) marks.innerHTML += '<circle cx="' + d.x + '" cy="' + d.y + '" r="' + d.r + '" fill="rgba(255,224,102,.25)" stroke="#ffe066" stroke-width="5"/>';
          var pop = $('#fdPop'); if (pop) { pop.textContent = '+' + gain + ' · +3초' + (d.label ? (' ' + d.label) : ''); pop.className = 'fd-pop show good'; }
          sfx(s.combo >= 2 ? 'comboUp' : 'oddRight', { n: s.combo }); QS.vib(25);
          send({ t: 'oddProgress', found: s.totalFound, score: s.score });
          renderStatus();
          if (s.found.length >= 5) {
            s.score += 30; s.boardsDone++; s.found = []; s.combo = 0;
            s.lock = now() + 450;
            var pop2 = $('#fdPop'); if (pop2) { pop2.textContent = '🎉 5곳 완성! 보너스 +30'; pop2.className = 'fd-pop show good'; }
            sfx('bonus');
            if (s.boardsDone >= boards.length) { finish(true); return; }
            addTimer(function () { if (!s.done) { s.idx++; renderBoard(); } }, 450);
          }
          return;
        }
      }
      // 오답
      s.wrongs++; s.combo = 0; s.deadline -= QS.ODD_WRONG_MS; s.lock = now() + 220;
      var pop3 = $('#fdPop'); if (pop3) { pop3.textContent = '❌ −2초'; pop3.className = 'fd-pop show bad'; }
      sfx('wrong'); QS.vib([30, 30, 30]);
      var mw = $('.fd-main-wrap'); if (mw) { mw.classList.remove('shake'); void mw.offsetWidth; mw.classList.add('shake'); }
      renderStatus();
    }
    var finished = false;
    function finish(timedOut) {
      if (finished) return; finished = true; s.done = true;
      clearGame();
      send({ t: 'odd', score: s.score, found: s.totalFound, wrongs: s.wrongs, boards: s.boardsDone });
      stage().innerHTML = '<div class="g52-wait"><div class="gw-ico">🔎</div><div class="gw-t">' + (timedOut ? '🎉 그림 완주!' : '시간 종료!') + '</div>' +
        '<div class="gw-s">찾은 곳 <b>' + s.totalFound + '</b> · 점수 <b>' + s.score + '</b></div></div>';
      setTimerTxt('');
    }
    function playFrom() {
      renderBoard();
      timerId = addInt(function () {
        if (s.done) return;
        var rem = Math.max(0, s.deadline - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        if (rem <= 0) finish(false);
      }, 100);
      addTimer(function () { if (!s.done) finish(false); }, QS.ODD_MS + 2000);
    }
    PH().showScreen('m52');
    graceOverlay(p.startAt, '틀린그림찾기 60초!', playFrom);
  }
  function showOdd52Result(d) {
    clearGame();
    showM52Result({ gid: 'odd', icon: '🔎', title: '틀린그림찾기 60초', results: d.results, round: d.round, test: d.test, nextRound: d.nextRound, bonusTable: d.bonusTable });
  }

  // ================= 공용 결과 화면 =================
  function showM52Result(d) {
    clearGame();
    lastM52Result = d;
    var mine = null;
    (d.results || []).forEach(function (x) { if (x.pid === me().pid) mine = x; });
    var rows = (d.results || []).map(function (x) {
      var medal = x.rank === 1 ? '🥇' : x.rank === 2 ? '🥈' : x.rank === 3 ? '🥉' : (x.rank + '등');
      return '<div class="mpr-row' + (x.pid === me().pid ? ' me' : '') + (x.bonus > 0 ? ' on' : '') + '">' +
        '<span class="mpr-rank">' + medal + '</span><span class="mpr-av">' + QS.avatarHtml(x.avatar) + '</span>' +
        '<span class="mpr-nick">' + esc(x.nick) + '</span><span class="mpr-score">' + esc(x.detail || (x.score + '점')) + '</span>' +
        '<b class="mpr-bonus">' + (x.bonus > 0 ? ('+' + QS.fmt(x.bonus)) : '+0') + '</b></div>';
    }).join('');
    var head = mine ? (mine.bonus > 0 ? ('🎉 ' + mine.rank + '등! 보너스 +' + QS.fmt(mine.bonus) + '점') : ((d.icon || '🎮') + ' 내 점수 ' + mine.score + '점 · 이번엔 보너스 없음')) : ((d.icon || '🎮') + ' 결과');
    showM52((d.icon || '🎮') + ' ' + (d.title || '') + ' 결과', '<div class="m52-res-wrap"><div class="m52-res-head">' + esc(head) + '</div><div class="m52-res-list">' + rows + '</div>' +
      '<p class="m52-res-note">' + (d.test ? '잠시 후 대기실로 돌아가요!' : (d.arcade ? '잠시 후 미니게임 천국으로 돌아가요!' : ('잠시 후 R' + (d.nextRound || 2) + ' 분야 선택으로 이어져요!'))) + '</p></div>');
    sfx(mine && mine.bonus > 0 ? 'correct' : 'select');
  }


  // ================= 🎰 미니게임 룰렛 (폰) =================
  var mrTimers = [];
  function clearMrTimers() { for (var i = 0; i < mrTimers.length; i++) clearTimeout(mrTimers[i]); mrTimers = []; }
  function showMiniRoulette(p) {
    clearGame(); clearMrTimers();
    var cells = p.slots.map(function (g, i) {
      return '<div class="mr-cell" data-i="' + i + '"><span class="mr-ico"><img src="' + esc(g.img || '') + '" alt=""></span><b>' + esc(g.name) + '</b></div>';
    }).join('');
    showM52('🎰 R' + p.round + ' 보너스 미니게임 룰렛!', '<div class="mr-wrap"><div class="mr-title">🎰 룰렛 도는 중…</div><div class="mr-grid" id="mrGridP">' + cells + '</div></div>');
    var cellsEl = $$('#mrGridP .mr-cell');
    var S = 24 + ((p.finalIdx - 24 % 12 + 12) % 12) + 12, spinMs = p.spinMs || 3600, lastIdx = -1;
    for (var i = 0; i <= S; i++) {
      (function (i) {
        var f = i / S, t = spinMs * (1 - Math.sqrt(Math.max(0, 1 - f)));
        mrTimers.push(setTimeout(function () {
          var idx = i % 12;
          if (lastIdx >= 0 && cellsEl[lastIdx]) cellsEl[lastIdx].classList.remove('hot');
          if (cellsEl[idx]) cellsEl[idx].classList.add('hot');
          lastIdx = idx;
          if (i % 2 === 0) sfx('rouletteStep', { i: i });
        }, t));
      })(i);
    }
    var hide = function () { var b = $('#pGrace'); if (b) b.classList.add('hidden'); };
    hide();
  }
  function showMiniRouletteResult(d) {
    clearMrTimers();
    var pick = d.picked || {};
    sfx('rouletteWin'); QS.vib([40, 30, 60]);
    showM52('🎰 미니게임 룰렛 결과', '<div class="mr-res"><div class="mr-res-ico"><img src="' + esc(pick.img || '') + '" alt=""></div>' +
      '<div class="mr-res-name">' + esc(pick.icon + ' ' + pick.name) + '</div><div class="mr-res-sub">' + esc(pick.sub || '') + '</div>' +
      '<div class="mr-res-next">📱 곧 3-2-1 뒤에 시작해요!</div></div>');
  }

  // ================= 🎮 미니게임 천국 (폰) =================
  function showArcade(d) {
    clearGame();
    var myPid = me().pid;
    var isHost = PH().hostPid() === myPid;
    var players = QS.rankPlayers(d.players || PH().players());
    var lastRes = lastM52Result;
    var cards = QS.MINIGAMES.map(function (g) {
      return '<button type="button" class="arcp-card' + (isHost ? '' : ' off') + '" data-arcp="' + g.id + '"' + (isHost ? '' : ' disabled') + '>' +
        '<span class="arcp-img"><img src="' + esc(g.img || '') + '" alt=""></span><b>' + g.icon + ' ' + esc(g.name) + '</b><small>' + esc(g.sub) + '</small></button>';
    }).join('');
    var scores = players.map(function (p) {
      return '<div class="arcp-sc' + (p.pid === myPid ? ' me' : '') + '"><span>' + (p.rank === 1 ? '🥇' : p.rank) + '</span>' + QS.avatarHtml(p.avatar) + '<b>' + esc(p.nick) + '</b><i>' + QS.fmt(p.score) + '</i></div>';
    }).join('');
    PH().showScreen('arc');
    try { PH().setMiniExit(true, true); } catch (e0) {}
    $('#arcSub').textContent = isHost ? '👑 방장 폰 — 게임을 골라 바로 출격!' : '방장이 게임을 고르는 중… TV를 봐 주세요!';
    var lastHtml = '';
    if (lastRes && lastRes.gid) {
      var mine = null; (lastRes.results || []).forEach(function (x) { if (x.pid === myPid) mine = x; });
      lastHtml = '<div class="arcp-last">직전: ' + (lastRes.icon || '') + ' ' + esc(lastRes.title || '') + (mine ? (' — 내 ' + mine.rank + '등 +' + QS.fmt(mine.bonus)) : '') + '</div>';
    }
    $('#arcBody').innerHTML =
      '<div class="arcp-panel">' + lastHtml +
      '<div class="arcp-scoreboard"><span>🏆 천국 점수판</span>' + scores + '</div>' +
      (isHost ? '<div class="arcp-actions"><button type="button" class="btn btn-arcade arcp-random" id="arcpRandom">🎲 랜덤 출격</button>' +
        '<button type="button" class="btn btn-ghost btn-small" id="arcpExit">↩ 대기실로 나가기</button></div>' : '') +
      '<div class="arcp-grid">' + cards + '</div></div>';
    var rb = $('#arcpRandom'); if (rb) rb.addEventListener('click', function () { PH().sendHostCtl({ action: 'arcadeRandom' }); sfx('select'); });
    var eb = $('#arcpExit'); if (eb) eb.addEventListener('click', function () { PH().sendHostCtl({ action: 'exitArcade' }); });
    $$('.arcp-card').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!isHost) return;
        PH().sendHostCtl({ action: 'arcadePick', id: b.getAttribute('data-arcp') });
        sfx('select'); QS.vib(15);
      });
    });
  }

  // ================= m52Start 라우팅 =================
  function onM52Start(p) {
    clearGame();
    lastM52Result = null;
    try { PH().setMiniExit(!!p.arcade, !!p.arcade); } catch (e0) {}
    var g = G[p.gid];
    if (!g) {
      showM52('🎮 ' + (p.name || p.gid), '<div class="g52-wait"><div class="gw-ico">🎮</div><div class="gw-t">준비 중…</div></div>');
      return;
    }
    try { g(p); } catch (e) { try { console.error('[player52] g52 start', e); } catch (e2) {} }
  }

  // ================= 메시지 인터셉트 =================
  function intercept(msg) {
    switch (msg.t) {
      case 'm52Start': onM52Start(msg); return true;
      case 'm52Result': showM52Result(msg); return true;
      case 'oddStart': showOdd52Start(msg); return true;
      case 'oddResult': showOdd52Result(msg); return true;
      case 'oddAnswered': case 'oddProg': return true;
      case 'miniRoulette': showMiniRoulette(msg); return true;
      case 'miniRouletteResult': showMiniRouletteResult(msg); return true;
      // 두더지: player.js showMoleStart 가 자체 카운트다운(#moleGrace)을 그리므로 여기서 pGrace 를 겹쳐 띄우지 않는다(먹통 원인 제거)
      case 'moleStart': hideGrace(); return false;
      case 'trafficStart': graceOverlay(localStartFrom(msg), '⚡ 신호등 반응속도 — TV의 초록불에 가장 빨리!', null); return false;
      case 'simonStart': graceOverlay(localStartFrom(msg), '🎵 순서 기억 — TV의 빛·소리 순서를 따라 누르세요!', null); return false;
      case 'arcade': showArcade(msg); return true;
      case 'c31State': showC31(msg); return true;
      case 'c31Reject': toast(msg.reason || '지금은 누를 수 없어요.'); return true;
      case 'snGrace': showSnGrace(msg); return true;
      case 'snRound': showSnRound(msg); return true;
      case 'snAnswered': return true;
      case 'snReveal': showSnReveal(msg); return true;
      case 'snAck': onSnAck(msg); return true;
      default: return false;
    }
  }

  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  // 3색 버튼 pointerdown 위임 (멀티터치·즉각 반응)
  function bindStage() {
    var el = $('#m52Stage');
    if (!el || el.__b52) return;
    el.__b52 = true;
    el.addEventListener('pointerdown', function (ev) {
      var t = ev.target;
      while (t && t !== el && !(t.getAttribute && t.getAttribute('data-ctl') != null)) t = t.parentNode;
      if (!t || t === el) return;
      ev.preventDefault();
      if (t.disabled || el.classList.contains('is-disabled')) return;
      var idx = Number(t.getAttribute('data-ctl'));
      ripple(t, ev); pressFx(t); QS.vib(12);
      sfx('hit', { f: 360 + idx * 110 });
      if (cur && cur.onCtl) { try { cur.onCtl(idx); } catch (e) {} }
    });
    window.addEventListener('blur', hideGrace);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindStage);
  else bindStage();

  QS.Player52 = { intercept: intercept, bindStage: bindStage };
})();
