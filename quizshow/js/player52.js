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

  // ================= 신규 미니게임 10종 =================
  var G = {};

  // 1) 주사위 놀이
  G.dice = function (p) {
    var d = p.data;
    showM52((p.arcade ? '🎮 천국 · ' : '') + '🎲 주사위 놀이', '<div class="g52-wait"><div class="gw-ico">🎲</div><div class="gw-t">주사위를 준비하는 중…</div></div>');
    var res = { score: 0, ok: 0, ms: 0, answered: false, round: -1, phase: '' };
    var timing = 0;
    cur = {
      onCtl: function (idx) {
        if (!res.answered || res.phase !== 'show' || res.round < 0) return;
        res.answered = false;
        var round = d.rounds[res.round];
        var el = $('#dcDie' + idx);
        if (idx === round.max) {
          var gain = 10 + round.mx;
          res.score += gain; res.ok++;
          res.ms += Math.max(0, now() - timing);
          if (el) el.classList.add('good');
          sfx('comboUp', { n: res.ok }); QS.vib(25);
          var fb = $('#dcFb'); if (fb) { fb.textContent = '+' + gain; fb.className = 'dc-fb show good'; }
        } else {
          res.ms += 4000;
          if (el) el.classList.add('bad');
          sfx('buzz'); QS.vib([30, 25, 30]);
          var fb2 = $('#dcFb'); if (fb2) { fb2.textContent = '땡!'; fb2.className = 'dc-fb show bad'; }
          var good = $('#dcDie' + round.max); if (good) good.classList.add('good');
        }
      }
    };
    function playFrom() {
      showM52(null, '<div class="dc-wrap"><div class="dc-round" id="dcRound">1 / ' + d.rounds.length + '</div>' +
        '<div class="dc-board"><div class="dc-slot top"><span>🟢 위</span><div class="dc-die" id="dcDie0"></div></div>' +
        '<div class="dc-slot bl"><span>🔴 왼쪽</span><div class="dc-die" id="dcDie1"></div></div>' +
        '<div class="dc-slot br"><span>🔵 오른쪽</span><div class="dc-die" id="dcDie2"></div></div>' +
        '<div class="dc-fb" id="dcFb"></div></div>' +
        '<div class="dc-score">점수 <b id="dcScore">0</b></div>' + QS.ctlPadHtml({ 0: '위', 1: '왼쪽', 2: '오른쪽' }) + '</div>');
      var startAt = p.startAt;
      addInt(function () {
        var e = now() - startAt;
        if (e < 0) return;
        var r = Math.floor(e / d.roundMs);
        if (r >= d.rounds.length) {
          var timerEl = $('#dcRound'); if (timerEl) timerEl.textContent = d.rounds.length + ' / ' + d.rounds.length;
          finishDice(); return;
        }
        var inR = e - r * d.roundMs;
        if (r !== res.round) {
          res.round = r; res.answered = true; res.phase = 'roll';
          var els = [0, 1, 2].map(function (i) { return $('#dcDie' + i); });
          els.forEach(function (x) { if (x) { x.className = 'dc-die'; x.innerHTML = ''; } });
          var rd = $('#dcRound'); if (rd) rd.textContent = (r + 1) + ' / ' + d.rounds.length;
          var fb = $('#dcFb'); if (fb) fb.className = 'dc-fb';
        }
        var round = d.rounds[r];
        if (inR < d.rollMs) {
          for (var i = 0; i < 3; i++) { var x = $('#dcDie' + i); if (x) x.innerHTML = QS.diceFaceSvg(1 + Math.floor(Math.random() * 9)); }
          var msg = document.querySelector('.dc-slot.top span'); if (msg) msg.textContent = '🎲 굴리는 중…';
        } else {
          if (res.phase === 'roll') {
            res.phase = 'show'; timing = now();
            for (var j = 0; j < 3; j++) { var y = $('#dcDie' + j); if (y) y.innerHTML = QS.diceFaceSvg(round.d[j]); }
            sfx('pop'); QS.vib(15);
          }
        }
      }, 70);
    }
    var finished = false;
    function finishDice() {
      if (finished) return; finished = true;
      clearGame();
      send({ t: 'm52sub', gid: 'dice', score: res.score, tie: res.ms, detail: res.ok + '/' + d.rounds.length + ' 정답' });
      stage().innerHTML = '<div class="g52-wait"><div class="gw-ico">🎲</div><div class="gw-t">제출 완료! 결과를 기다려요…</div><div class="gw-s">점수 <b>' + res.score + '</b></div></div>';
    }
    graceOverlay(p.startAt, '주사위 놀이!', playFrom);
  };

  // 2) 블럭 빼내기
  G.blockpull = function (p) {
    var d = p.data;
    var names = ['빨강', '초록', '파랑'];
    showM52((p.arcade ? '🎮 천국 · ' : '') + '🧱 블럭 빼내기', '<div class="g52-wait"><div class="gw-ico">🧱</div><div class="gw-t">블럭을 준비하는 중…</div></div>');
    var s = { i: 0, score: 0, combo: 0, bestCombo: 0, lock: 0, done: false };
    function renderTarget() {
      var c = d.seq[Math.min(s.i, d.seq.length - 1)];
      var next = '';
      for (var k = 1; k <= 4; k++) {
        var cc = d.seq[Math.min(s.i + k, d.seq.length - 1)];
        next += '<i class="bp-next bp-' + cc + '"></i>';
      }
      var t = $('#bpTarget'); if (t) { t.className = 'bp-target bp-' + c; t.innerHTML = '<img src="assets/v52/' + ['block_red.png', 'block_green.png', 'block_blue.png'][c] + '" alt=""><b>' + names[c] + '</b>'; }
      var nx = $('#bpNext'); if (nx) nx.innerHTML = next;
      var sc = $('#bpScore'); if (sc) sc.textContent = s.score;
      var cb = $('#bpCombo'); if (cb) cb.textContent = s.combo >= 2 ? ('🔥 ' + s.combo + '콤보!') : '';
    }
    cur = {
      onCtl: function (idx) {
        if (s.done || now() < s.lock) return;
        var c = d.seq[Math.min(s.i, d.seq.length - 1)];
        if ([1, 0, 2][idx] === c) {   // ctl0=초록(color1) · ctl1=빨강(color0) · ctl2=파랑(color2)
          s.i++; s.combo++; s.score += 10;
          if (s.combo > s.bestCombo) s.bestCombo = s.combo;
          if (s.combo % 5 === 0) { s.score += 10; sfx('comboUp', { n: s.combo / 5 }); } else sfx('hit', { f: 520 + (s.combo % 5) * 60 });
          QS.vib(10);
          renderTarget();
          var t = $('#bpTarget'); if (t) { t.classList.remove('punch'); void t.offsetWidth; t.classList.add('punch'); }
        } else {
          s.combo = 0; s.lock = now() + 200;
          sfx('buzz'); QS.vib(30);
          var sc = $('#bpScore'); if (sc) { sc.classList.add('shake'); setTimeout(function () { sc.classList.remove('shake'); }, 260); }
          renderTarget();
        }
      }
    };
    function playFrom() {
      showM52(null, '<div class="bp-wrap"><div class="bp-head"><span>맨 아래 블럭과 <b>같은 색</b> 연타!</span><b id="bpScore">0</b></div>' +
        '<div class="bp-flow" id="bpNext"></div>' +
        '<div class="bp-target bp-0" id="bpTarget"></div>' +
        '<div class="bp-combo" id="bpCombo"></div>' +
        QS.ctlPadHtml({ 0: '초록', 1: '빨강', 2: '파랑' }) + '</div>');
      renderTarget();
      var timerId = addInt(function () {
        if (s.done) return;
        var rem = Math.max(0, p.endAt - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        if (rem <= 0) {
          s.done = true; clearGame();
          send({ t: 'm52sub', gid: 'blockpull', score: s.score, tie: -s.i, detail: s.i + '블럭 · 최고 ' + s.bestCombo + '콤보' });
          stage().innerHTML = '<div class="g52-wait"><div class="gw-ico">🧱</div><div class="gw-t">제출 완료! 결과를 기다려요…</div><div class="gw-s">점수 <b>' + s.score + '</b> · ' + s.i + '블럭</div></div>';
        }
      }, 100);
    }
    graceOverlay(p.startAt, '블럭 빼내기!', playFrom);
  };

  // 3) 햄버거 쌓기
  G.burger = function (p) {
    var d = p.data;
    var ing = ['patty.png', 'lettuce.png', 'cheese.png'];
    var iname = ['패티', '양상추', '치즈'];
    showM52((p.arcade ? '🎮 천국 · ' : '') + '🍔 햄버거 쌓기', '<div class="g52-wait"><div class="gw-ico">🍔</div><div class="gw-t">햄버거를 준비하는 중…</div></div>');
    var s = { round: -1, ptr: 0, score: 0, phase: '', rStart: 0, done: false, locked: false };
    cur = {
      onCtl: function (idx) {
        if (s.done || s.locked || s.phase !== 'input' || s.round < 0) return;
        var seq = d.rounds[s.round].seq;
        var slot = $('#buSlot' + s.ptr);
        if ([1, 0, 2][idx] === seq[s.ptr]) {   // ctl0=초록(양상추) · ctl1=빨강(패티) · ctl2=파랑(치즈)
          s.ptr++; sfx('hit', { f: 460 + s.ptr * 60 }); QS.vib(12);
          if (slot) { var col = [1, 0, 2][idx]; slot.className = 'bu-slot ok bu-' + col; slot.innerHTML = '<img src="assets/v52/' + ing[col] + '" alt="">'; }
          var nx = $('#buSlot' + s.ptr); if (nx) nx.classList.add('cur');
          if (s.ptr >= seq.length) {
            var rem = Math.max(0, s.rEnd - now());
            var gain = seq.length * 10 + Math.ceil(rem / 1000) * 2;
            s.score += gain; s.locked = true;
            sfx('correct'); QS.vib(40);
            var fb = $('#buFb'); if (fb) { fb.textContent = '🎉 완성! +' + gain; fb.className = 'bu-fb good'; }
          }
        } else {
          s.locked = true; sfx('wrong'); QS.vib([40, 30, 40]);
          if (slot) { slot.className = 'bu-slot bad'; slot.textContent = '✕'; }
          var fb2 = $('#buFb'); if (fb2) { fb2.textContent = '❌ 순서가 달라요!'; fb2.className = 'bu-fb bad'; }
        }
      }
    };
    function renderRound(r) {
      var seq = d.rounds[r].seq;
      var stack = '<div class="bu-bun"><img src="assets/v52/bun_top.png" alt=""></div>';
      for (var i = 0; i < seq.length; i++) stack += '<div class="bu-ing bu-' + seq[i] + '" style="animation-delay:' + (i * 120) + 'ms"><img src="assets/v52/' + ing[seq[i]] + '" alt=""><b>' + iname[seq[i]] + '</b></div>';
      stack += '<div class="bu-bun bu-bottom"></div>';
      var slots = '';
      for (var j = 0; j < seq.length; j++) slots += '<div class="bu-slot' + (j === 0 ? ' cur' : '') + '" id="buSlot' + j + '">' + (j + 1) + '</div>';
      stage().innerHTML = '<div class="bu-wrap"><div class="bu-round">라운드 ' + (r + 1) + ' / ' + d.rounds.length + '</div>' +
        '<div class="bu-show" id="buShow"><div class="bu-sample">' + stack + '</div><div class="bu-memo">이 순서를 기억해!</div></div>' +
        '<div class="bu-input hidden" id="buInput"><div class="bu-slots">' + slots + '</div><div class="bu-fb" id="buFb"></div>' +
        '<div class="bu-pad">' + QS.ctlPadHtml({ 0: '양상추', 1: '패티', 2: '치즈' }) + '</div></div>' +
        '<div class="bu-score">점수 <b id="buScore">' + s.score + '</b></div></div>';
    }
    function playFrom() {
      var startAt = p.startAt;
      addInt(function () {
        if (s.done) return;
        var e = now() - startAt;
        if (e < 0) return;
        var acc = 0, r = -1, inR = 0;
        for (var i = 0; i < d.rounds.length; i++) {
          var rlen = d.showMs + d.rounds[i].seq.length * d.perMs + 600;
          if (e < acc + rlen) { r = i; inR = e - acc; break; }
          acc += rlen;
        }
        if (r < 0) {
          s.done = true; clearGame();
          send({ t: 'm52sub', gid: 'burger', score: s.score, tie: -s.score, detail: s.score + '점' });
          stage().innerHTML = '<div class="g52-wait"><div class="gw-ico">🍔</div><div class="gw-t">제출 완료! 결과를 기다려요…</div><div class="gw-s">점수 <b>' + s.score + '</b></div></div>';
          return;
        }
        var seq = d.rounds[r].seq;
        var show = inR < d.showMs;
        if (r !== s.round) {
          s.round = r; s.ptr = 0; s.locked = false; s.phase = show ? 'show' : 'input';
          s.rStart = startAt + acc; s.rEnd = s.rStart + d.showMs + seq.length * d.perMs;
          renderRound(r);
        }
        if (s.phase === 'show' && !show) {
          s.phase = 'input';
          var a = $('#buShow'), b = $('#buInput');
          if (a) a.classList.add('hidden');
          if (b) b.classList.remove('hidden');
          sfx('select');
        }
        var rl = Math.max(0, (s.rEnd) - now());
        setTimerTxt('⏱ ' + Math.ceil(rl / 1000) + '초');
        var sc = $('#buScore'); if (sc) sc.textContent = s.score;
      }, 80);
    }
    graceOverlay(p.startAt, '햄버거 쌓기!', playFrom);
  };

  // 4) 무궁화 탈출
  G.mugunghwa = function (p) {
    var d = p.data;
    showM52((p.arcade ? '🎮 천국 · ' : '') + '🌺 무궁화 탈출', '<div class="g52-wait"><div class="gw-ico">🌺</div><div class="gw-t">보초가 보는 중…</div></div>');
    var s = { progress: 0, wrongs: 0, freeze: 0, done: false, away: true, taps: 0 };
    function segAt(e) { var acc = 0; for (var i = 0; i < d.segs.length; i++) { if (e < acc + d.segs[i].ms) return d.segs[i].away; acc += d.segs[i].ms; } return false; }
    cur = {
      onCtl: function () {
        if (s.done) return;
        if (now() < s.freeze) return;
        if (s.away) {
          s.progress = Math.min(100, s.progress + 2); s.taps++;
          sfx('hit', { f: 380 + s.progress * 6 }); QS.vib(8);
          if (s.progress >= 100) { finish(); }
        } else {
          s.progress = 0; s.wrongs++; s.freeze = now() + 1200;
          sfx('buzz'); QS.vib([60, 40, 60]);
          var st = $('#mgStatus'); if (st) { st.textContent = '🚨 잡혔다! 원점!'; st.className = 'mg-status caught'; }
          var w = $('#mgWrap'); if (w) { w.classList.remove('caught'); void w.offsetWidth; w.classList.add('caught'); }
        }
      }
    };
    var finished = false;
    function finish() {
      if (finished) return; finished = true; s.done = true;
      var rem = Math.max(0, p.endAt - now());
      var score = s.progress >= 100 ? (100 + Math.ceil(rem / 1000) * 4) : s.progress;
      clearGame();
      send({ t: 'm52sub', gid: 'mugunghwa', score: score, tie: s.wrongs, detail: (s.progress >= 100 ? '🎉 탈출!' : s.progress + '%') + (s.wrongs ? (' · 잡힘 ' + s.wrongs) : '') });
      stage().innerHTML = '<div class="g52-wait"><div class="gw-ico">🌺</div><div class="gw-t">' + (s.progress >= 100 ? '🎉 무궁화 탈출 성공!' : '시간 종료!') + '</div><div class="gw-s">점수 <b>' + score + '</b></div></div>';
    }
    function playFrom() {
      showM52(null, '<div class="mg-wrap" id="mgWrap"><div class="mg-guard-box"><img id="mgGuard" class="mg-guard" src="assets/v52/guard_away.png" alt=""></div>' +
        '<div class="mg-status" id="mgStatus">보초가 등 돌렸어요! 달려!!</div>' +
        '<div class="mg-bar"><i id="mgBar" style="width:0%"></i><b id="mgPct">0%</b></div>' +
        QS.ctlPadHtml({ 0: '달려!', 1: '달려!', 2: '달려!' }) + '</div>');
      addInt(function () {
        if (s.done) return;
        var e = now() - p.startAt;
        if (e < 0) return;
        if (e >= d.durMs) { finish(); return; }
        var aw = segAt(e);
        if (aw !== s.away) {
          s.away = aw;
          var gd = $('#mgGuard'); if (gd) gd.src = aw ? 'assets/v52/guard_away.png' : 'assets/v52/guard_turn.png';
          var st = $('#mgStatus'); if (st && now() >= s.freeze) { st.textContent = aw ? '🌺 보초가 등 돌렸어요! 달려!!' : '👀 멈춰!! 보초가 돌아봤다!'; st.className = 'mg-status' + (aw ? ' go' : ' stop'); }
          if (!aw) { sfx('buzz'); QS.vib(30); } else { sfx('pop'); }
        }
        if (now() < s.freeze) { var st2 = $('#mgStatus'); if (st2) { st2.textContent = '🧊 얼었어요… (' + Math.ceil((s.freeze - now()) / 1000) + ')'; } }
        var bar = $('#mgBar'); if (bar) bar.style.width = s.progress + '%';
        var pct = $('#mgPct'); if (pct) pct.textContent = s.progress + '%';
        setTimerTxt('⏱ ' + Math.max(0, Math.ceil((p.endAt - now()) / 1000)) + '초');
      }, 60);
    }
    graceOverlay(p.startAt, '무궁화 탈출!', playFrom);
  };

  // 5) 샤프심 연타
  G.mash = function (p) {
    showM52((p.arcade ? '🎮 천국 · ' : '') + '✏️ 샤프심 연타', '<div class="g52-wait"><div class="gw-ico">✏️</div><div class="gw-t">샤프심을 챙기는 중…</div></div>');
    var s = { score: 0, taps: 0, last: -1, done: false };
    var progTimer = 0;
    cur = {
      onCtl: function (idx) {
        if (s.done) return;
        s.taps++;
        var gain = (s.last === idx) ? 1 : 2;
        s.last = idx; s.score += gain;
        if (s.taps % 10 === 0) { s.score += 5; sfx('comboUp', { n: s.taps / 10 }); } else sfx('hit', { f: 420 + idx * 140 });
        QS.vib(8);
        var sc = $('#msScore'); if (sc) sc.textContent = s.score;
        var pn = $('#msPencil'); if (pn) { pn.classList.remove('jab'); void pn.offsetWidth; pn.classList.add('jab'); }
      }
    };
    function playFrom() {
      showM52(null, '<div class="ms-wrap"><div class="ms-top"><img class="ms-pencil" id="msPencil" src="assets/v52/pencil.png" alt=""><div class="ms-score"><b id="msScore">0</b><small>타!</small></div></div>' +
        '<div class="ms-rule">다른 색 이어 치면 <b>+2</b> · 10번마다 <b>+5</b>!</div>' + QS.ctlPadHtml({ 0: '연타!', 1: '연타!', 2: '연타!' }) + '</div>');
      addInt(function () {
        if (s.done) return;
        var rem = Math.max(0, p.endAt - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        if (rem <= 0) {
          s.done = true; clearGame();
          send({ t: 'm52sub', gid: 'mash', score: s.score, tie: -s.taps, detail: s.taps + '번 연타' });
          stage().innerHTML = '<div class="g52-wait"><div class="gw-ico">✏️</div><div class="gw-t">제출 완료! 결과를 기다려요…</div><div class="gw-s">점수 <b>' + s.score + '</b> · ' + s.taps + '타</div></div>';
        }
      }, 100);
      addInt(function () {
        if (s.done) return;
        send({ t: 'm52prog', gid: 'mash', score: s.score, extra: s.taps + '타' });
      }, 500);
    }
    graceOverlay(p.startAt, '샤프심 연타!', playFrom);
  };

  // 6) 초고속 줌아웃
  G.zoomout = function (p) {
    var d = p.data;
    showM52((p.arcade ? '🎮 천국 · ' : '') + '🔍 초고속 줌아웃', '<div class="g52-wait"><div class="gw-ico">🔍</div><div class="gw-t">확대경을 준비하는 중…</div></div>');
    var s = { round: -1, score: 0, picked: -1, roundStart: 0, locked: false, done: false, ok: 0 };
    function renderRound(r) {
      var rd = d.rounds[r];
      stage().innerHTML = '<div class="zo-wrap"><div class="zo-round">라운드 ' + (r + 1) + ' / ' + d.rounds.length + '</div>' +
        '<div class="zo-imgbox"><img id="zoImg" class="zo-img" src="' + esc(rd.src) + '" alt="무엇일까요?"></div>' +
        '<div class="zo-opts">' + rd.options.map(function (o, i) {
          return '<button type="button" class="zo-opt" data-zo="' + i + '"><span>' + QS.LETTERS[i] + '</span>' + esc(o) + '</button>';
        }).join('') + '</div><div class="zo-fb" id="zoFb"></div></div>';
      $$('.zo-opt').forEach(function (b) {
        b.addEventListener('click', function () {
          if (s.locked || s.round < 0) return;
          var idx = Number(b.getAttribute('data-zo'));
          s.locked = true; s.picked = idx;
          var ms = Math.max(0, now() - s.roundStart);
          var rd2 = d.rounds[s.round];
          if (idx === rd2.ans) {
            var pts = Math.max(40, Math.round(100 - 60 * (ms / d.zoomMs)));
            s.score += pts; s.ok++;
            b.classList.add('ok'); sfx('correct'); QS.vib(30);
            var fb = $('#zoFb'); if (fb) { fb.textContent = '🎉 정답! +' + pts; fb.className = 'zo-fb good'; }
          } else {
            b.classList.add('bad'); sfx('wrong'); QS.vib([30, 30, 30]);
            $$('.zo-opt')[rd2.ans].classList.add('ok');
            var fb2 = $('#zoFb'); if (fb2) { fb2.textContent = '❌ 정답은 ' + rd2.name; fb2.className = 'zo-fb bad'; }
          }
        });
      });
    }
    function playFrom() {
      addInt(function () {
        if (s.done) return;
        var e = now() - p.startAt;
        if (e < 0) return;
        var r = Math.floor(e / d.roundMs);
        if (r >= d.rounds.length) {
          s.done = true; clearGame();
          send({ t: 'm52sub', gid: 'zoomout', score: s.score, tie: -s.ok, detail: s.ok + '/' + d.rounds.length + ' 정답' });
          stage().innerHTML = '<div class="g52-wait"><div class="gw-ico">🔍</div><div class="gw-t">제출 완료! 결과를 기다려요…</div><div class="gw-s">점수 <b>' + s.score + '</b></div></div>';
          return;
        }
        var inR = e - r * d.roundMs;
        if (r !== s.round) {
          s.round = r; s.locked = false; s.picked = -1; s.roundStart = p.startAt + r * d.roundMs;
          renderRound(r);
        }
        var img = $('#zoImg');
        if (img) {
          var t = Math.min(1, inR / d.zoomMs);
          img.style.transform = 'scale(' + (10 - 9 * t).toFixed(2) + ')';
        }
        setTimerTxt('⏱ ' + Math.ceil(Math.max(0, d.zoomMs - inR) / 1000) + '초');
      }, 70);
    }
    graceOverlay(p.startAt, '초고속 줌아웃!', playFrom);
  };

  // ================= 7) 대폭발 31 =================
  function showC31(d) {
    clearGame();
    if (d.grace) {
      showM52((d.ctxRound ? ('🎁 R' + d.ctxRound + ' 보너스 미니게임') : '🎮 미니게임') + ' · 💣 대폭발 31',
        '<div class="g52-wait"><div class="gw-ico">💣</div><div class="gw-t">대폭발 31!</div><div class="gw-s">31에서 시작해 1~3씩 빼요. <b>0에 걸리면 폭발!</b></div></div>');
      graceOverlay(d.graceUntil, '대폭발 31!', function () { });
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

  // ================= 8) 가족 텔레파시 눈금 =================
  function wlChip(d) {
    return (d.ctxRound ? ('🎁 R' + d.ctxRound + ' 보너스 미니게임') : '🎮 미니게임') + ' · 📏 가족 텔레파시 눈금' + (d.round ? (' ' + d.round + '/' + d.total) : '');
  }
  function showWlRound(d) {
    clearGame();
    var isGiver = d.giver && d.giver.pid === me().pid;
    showM52(wlChip(d), '<div class="wl-wrap"><div class="wl-poles"><b>' + esc(d.left) + '</b><span>↔</span><b>' + esc(d.right) + '</b></div>' +
      '<div class="wl-role">' + (d.grace ? '곧 시작합니다…' : (isGiver ? '🎯 내가 힌트를 내는 차례!' : '💡 <b>' + esc(d.giver ? d.giver.nick : '?') + '</b>님이 힌트를 내는 중…')) + '</div>' +
      '<div class="wl-wait">' + (d.grace ? '📱 폰 화면을 보세요!' : (isGiver ? '잠시 뒤 목표 구간이 열려요!' : '힌트를 기다리는 중…')) + '</div></div>');
    if (d.grace) graceOverlay(d.graceUntil, '가족 텔레파시 눈금!', function () { });
    cur = {
      onTap: function (val) {
        if (isGiver) return;
        send({ t: 'wlGuess', val: val });
      }
    };
  }
  function showWlGiver(d) {
    clearGame();
    showM52(wlChip(d) + ' · 힌트', '<div class="wl-g-wrap"><div class="wl-poles"><b>' + esc(d.left) + '</b><span>↔</span><b>' + esc(d.right) + '</b></div>' +
      '<div class="wl-target-box"><small>🎯 우리 가족이 맞힐 목표 구간 (1~10)</small><b>' + (d.center - d.half).toFixed(1) + ' ~ ' + (d.center + d.half).toFixed(1) + '</b>' +
      '<i>가운데 = ' + d.center.toFixed(1) + '</i></div>' +
      '<div class="wl-ask">이 구간을 떠올리게 하는 <b>한마디 힌트</b>를 적어 주세요!</div>' +
      '<div class="wl-input-row"><input id="wlInput" class="input wl-input" type="text" maxlength="20" placeholder="예: 주말 아침 9시" autocomplete="off">' +
      '<button type="button" class="btn btn-primary wl-send" id="wlSend">힌트 내기</button></div></div>');
    var inp = $('#wlInput'), btn = $('#wlSend');
    var done = false;
    function go() {
      if (done) return;
      var v = (inp.value || '').trim();
      if (!v) { toast('힌트를 입력해 주세요.'); return; }
      done = true; btn.disabled = true;
      send({ t: 'wlClue', text: v });
      btn.textContent = '냈어요!';
    }
    btn.addEventListener('click', go);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 200);
  }
  function showWlClue(d) {
    clearGame();
    var isGiver = d.giverPid === me().pid;
    var guessers = PH().players().filter(function (p) { return p.connected !== false && p.pid !== d.giverPid; }).length;
    if (!isGiver) {
      showM52(wlChip(d) + ' · 추측', '<div class="wl-c-wrap"><div class="wl-poles"><b>' + esc(d.left) + '</b><span>↔</span><b>' + esc(d.right) + '</b></div>' +
        '<div class="wl-clue">💬 “' + esc(d.clue) + '”</div>' +
        '<div class="wl-dial-val"><b id="wlVal">5.5</b><small> / 10</small></div>' +
        '<input id="wlRange" class="wl-range" type="range" min="1" max="10" step="0.1" value="5.5">' +
        '<div class="wl-scale-lr"><span>' + esc(d.left) + '</span><span>' + esc(d.right) + '</span></div>' +
        '<button type="button" class="btn btn-primary wl-confirm" id="wlConfirm">✅ 이 위치로 확정!</button><div class="wl-fb" id="wlFb"></div></div>');
      var rng = $('#wlRange'), val = $('#wlVal'), cf = $('#wlConfirm');
      rng.addEventListener('input', function () { val.textContent = Number(rng.value).toFixed(1); sfx('select'); });
      cf.addEventListener('click', function () {
        cf.disabled = true;
        send({ t: 'wlGuess', val: Number(rng.value) });
        var fb = $('#wlFb'); if (fb) fb.textContent = '제출 중…';
      });
      cur = { onCtl: function () {} };
    } else {
      showM52(wlChip(d) + ' · 힌트 완료', '<div class="wl-c-wrap"><div class="wl-poles"><b>' + esc(d.left) + '</b><span>↔</span><b>' + esc(d.right) + '</b></div>' +
        '<div class="wl-clue">💬 “' + esc(d.clue) + '”</div><div class="wl-wait">우리 가족이 다이얼을 맞추는 중… 결과를 기다려요!</div></div>');
    }
    addInt(function () {
      if (!d.deadline) return;
      setTimerTxt('⏱ ' + Math.max(0, Math.ceil((d.deadline - now()) / 1000)) + '초');
    }, 200);
  }
  function onWlAck(m) {
    var cf = $('#wlConfirm'), fb = $('#wlFb');
    if (m.ok) { if (fb) fb.textContent = '✅ 제출! (' + Number(m.val).toFixed(1) + ') 결과를 기다려요'; }
    else { if (cf) cf.disabled = false; if (fb) fb.textContent = m.reason || '다시 시도해 주세요'; toast(m.reason || '다시 시도해 주세요'); }
  }
  function showWlResult(d) {
    clearGame();
    var mine = null;
    (d.guesses || []).forEach(function (g) { if (g.pid === me().pid) mine = g; });
    var isGiver = d.giver && d.giver.pid === me().pid;
    var line = isGiver ? ('🎯 힌트 점수 <b>+' + (d.giver ? d.giver.score : 0) + '</b>')
      : (mine ? (mine.val == null ? '😢 시간 초과 (0점)' : ('내 선택 <b>' + mine.val + '</b> → <b>+' + mine.score + '점</b>')) : '');
    showM52(wlChip(d) + ' · 결과', '<div class="wl-wrap"><div class="wl-poles"><b>' + esc(d.left) + '</b><span>↔</span><b>' + esc(d.right) + '</b></div>' +
      '<div class="wl-target-box"><small>🎯 정답 구간</small><b>' + (d.center - d.half).toFixed(1) + ' ~ ' + (d.center + d.half).toFixed(1) + '</b></div>' +
      '<div class="wl-res-me">' + line + '</div>' +
      '<div class="wl-res-list">' + (d.guesses || []).map(function (g) {
        return '<div class="wl-res-row' + (g.pid === me().pid ? ' me' : '') + '"><span>' + QS.avatarHtml(g.avatar) + '</span><b>' + esc(g.nick) + '</b><i>' + (g.val == null ? '—' : g.val) + '</i><em>+' + g.score + '</em></div>';
      }).join('') + '</div><div class="wl-wait">' + (d.isLast ? '최종 결과를 계산 중…' : '다음 라운드 준비 중…') + '</div></div>');
    sfx('correct');
  }

  // ================= 9) 나만 아는 금기어 힌트 =================
  function joChip(d) {
    return (d.ctxRound ? ('🎁 R' + d.ctxRound + ' 보너스 미니게임') : '🎮 미니게임') + ' · 🚫 금기어 힌트' + (d.round ? (' ' + d.round + '/' + d.total) : '');
  }
  function showJoRound(d) {
    clearGame();
    var isGuesser = d.guesser && d.guesser.pid === me().pid;
    showM52(joChip(d), '<div class="jo-wrap"><div class="jo-word-len">❓ ' + new Array((d.wordLen || 3) + 1).join('O ') + '<small>(' + (d.wordLen || 3) + '글자)</small></div>' +
      '<div class="jo-role">' + (d.grace ? '곧 시작합니다…' : (isGuesser ? '🕵️ 오늘의 추측자는 <b>나</b>! 다른 사람이 힌트를 내요' : '📝 제시어가 곧 열려요…')) + '</div>' +
      '<div class="wl-wait">' + (d.grace ? '📱 폰 화면을 보세요!' : (isGuesser ? '힌트를 기다리는 중…' : '잠시만요!')) + '</div></div>');
    if (d.grace) graceOverlay(d.graceUntil, '금기어 힌트!', function () { });
  }
  function showJoWord(d) {
    clearGame();
    showM52(null, '<div class="jo-wrap"><div class="jo-secret-box"><small>🔒 나만 보는 제시어</small><b>' + esc(d.word) + '</b></div>' +
      '<div class="jo-banned"><small>🚫 금기어 (이 단어가 들어가면 실격!)</small><div>' + d.banned.map(function (b) { return '<i>' + esc(b) + '</i>'; }).join('') + '</div></div>' +
      '<div class="jo-ask">제시어를 떠올리게 하는 <b>1단어 힌트</b>를 적어 주세요!</div>' +
      '<div class="wl-input-row"><input id="joInput" class="input wl-input" type="text" maxlength="10" placeholder="한 단어만!" autocomplete="off">' +
      '<button type="button" class="btn btn-primary wl-send" id="joSend">힌트 내기</button></div><div class="wl-fb" id="joFb"></div></div>');
    var inp = $('#joInput'), btn = $('#joSend'), sent = false;
    function go() {
      if (sent) return;
      var v = (inp.value || '').trim();
      if (!v) { toast('단어를 입력해 주세요.'); return; }
      sent = true; btn.disabled = true;
      send({ t: 'joHint', text: v });
      var fb = $('#joFb'); if (fb) fb.textContent = '제출 중…';
      addTimer(function () { if (sent) { btn.disabled = false; sent = false; } }, 2500);
    }
    btn.addEventListener('click', go);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 200);
  }
  function onJoAck(m) {
    var fb = $('#joFb'), btn = $('#joSend');
    if (m.ok) { if (fb) fb.textContent = '✅ 힌트를 냈어요! 중복이면 자동 삭제돼요'; if (btn) { btn.textContent = '냈어요!'; btn.disabled = true; } }
    else {
      if (fb) fb.textContent = (m.reason || '') + ' 다시 시도해 주세요';
      toast(m.reason || '다시 시도해 주세요');
      if (btn) { btn.disabled = false; btn.textContent = '힌트 내기'; }
      var inp2 = $('#joInput'); if (inp2) { /* 재제출 가능하도록 player52 상태 초기화 */ }
    }
  }
  function joHintsHtml(list) {
    return (list || []).map(function (h) {
      var cls = h.status === 'ok' ? 'ok' : (h.status === 'dup' ? 'dup' : 'ban');
      var tag = h.status === 'ok' ? '' : (h.status === 'dup' ? '중복 삭제' : '금기어!');
      return '<div class="jo-hint ' + cls + '"><span>' + QS.avatarHtml(h.avatar) + '</span><b>' + esc(h.text) + '</b><small>' + esc(h.nick) + (tag ? (' · ' + tag) : '') + '</small></div>';
    }).join('');
  }
  var lastJoHints = [];
  function showJoHints(d) {
    lastJoHints = d.hints || [];
    var isGuesser = d.guesserPid === me().pid;
    if (isGuesser) {
      showM52(joChip(d) + ' · 추측', '<div class="jo-wrap"><div class="jo-ask">💡 남은 힌트를 보고 제시어를 고르세요!</div><div class="jo-hints" id="joHintsBox">' + joHintsHtml(d.hints) + '</div><div class="wl-wait">잠시 뒤 보기가 열려요…</div></div>');
    } else {
      var box = $('#joHintsBox');
      if (box) box.innerHTML = joHintsHtml(d.hints);
      else showM52(joChip(d), '<div class="jo-wrap"><div class="jo-ask">💡 힌트 공개!</div><div class="jo-hints" id="joHintsBox">' + joHintsHtml(d.hints) + '</div><div class="wl-wait">추측자가 고르는 중…</div></div>');
    }
    sfx('pop');
  }
  function showJoGuess(d) {
    clearGame();
    showM52(joChip(d) + ' · 추측', '<div class="jo-wrap"><div class="jo-ask">🕵️ 네가 추측자! 제시어는 무엇일까?</div>' +
      (lastJoHints.length ? ('<div class="jo-hints">' + joHintsHtml(lastJoHints) + '</div>') : '') + '<div class="jo-opts">' +
      d.options.map(function (o, i) { return '<button type="button" class="jo-opt" data-jo="' + i + '"><span>' + QS.LETTERS[i] + '</span>' + esc(o) + '</button>'; }).join('') + '</div>' +
      '<div class="wl-fb" id="joPickFb"></div></div>');
    $$('.jo-opt').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.disabled) return;
        $$('.jo-opt').forEach(function (x) { x.disabled = true; });
        b.classList.add('picked');
        send({ t: 'joPick', choice: Number(b.getAttribute('data-jo')) });
        var fb = $('#joPickFb'); if (fb) fb.textContent = '제출!';
      });
    });
  }
  function showJoResult(d) {
    clearGame();
    lastJoHints = d.hints || [];
    var mine = d.guesser && d.guesser.pid === me().pid;
    showM52(joChip(d) + ' · 결과', '<div class="jo-wrap"><div class="jo-result ' + (d.correct ? 'good' : 'bad') + '">' +
      (d.correct ? '🎉 정답!' : '💥 아쉽다!') + ' 제시어는 <b>' + esc(d.word) + '</b></div>' +
      '<div class="jo-hints">' + joHintsHtml(d.hints) + '</div>' +
      '<div class="wl-wait">' + (d.correct ? (mine ? '추측자 +100점!' : '살아남은 힌트 +40점!') : '이번 라운드 점수 없음') + '</div></div>');
    sfx(d.correct ? 'correct' : 'wrong');
  }

  // ================= 10) 1초 소리 퀴즈 =================
  function showSnGrace(d) {
    clearGame();
    showM52((d.ctxRound ? ('🎁 R' + d.ctxRound + ' 보너스 미니게임') : '🎮 미니게임') + ' · 🔊 1초 소리 퀴즈', '<div class="g52-wait"><div class="gw-ico">🔊</div><div class="gw-t">1초 소리 퀴즈!</div><div class="gw-s">소리를 듣고 가장 빨리 4지선다 터치!</div></div>');
    graceOverlay(d.graceUntil, '1초 소리 퀴즈!', function () { });
  }
  function showSnRound(d) {
    clearGame();
    showM52('🔊 1초 소리 퀴즈 ' + d.round + ' / ' + d.total, '<div class="sn-wrap"><div class="sn-head"><b>🔊 ' + d.round + ' / ' + d.total + '</b><span id="snTime">4초</span></div>' +
      '<div class="sn-speaker"><img id="snSpeaker" src="assets/v52/icon_sound.png" alt=""></div>' +
      '<div class="sn-opts">' + d.options.map(function (o, i) {
        return '<button type="button" class="sn-opt" data-sn="' + i + '"><span>' + QS.LETTERS[i] + '</span>' + esc(o) + '</button>';
      }).join('') + '</div><div class="sn-fb" id="snFb"></div></div>');
    var answered = false, started = now();
    try { QS.Audio.playSfx('sound_' + d.sound); } catch (e) {}
    var sp = $('#snSpeaker'); if (sp) { sp.classList.add('play'); }
    QS.vib(30);
    $$('.sn-opt').forEach(function (b) {
      b.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        $$('.sn-opt').forEach(function (x) { x.disabled = true; });
        b.classList.add('picked');
        send({ t: 'snAnswer', round: d.round, choice: Number(b.getAttribute('data-sn')), ms: now() - started });
      });
    });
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
    var opts = document.querySelectorAll('.sn-wrap .sn-opt');
    for (var i = 0; i < opts.length; i++) { opts[i].classList.add(i === d.ans ? 'ok' : 'dim'); opts[i].disabled = true; }
    var fb = $('#snFb'); if (fb) { fb.textContent = '정답: ' + d.name; fb.className = 'sn-fb good'; }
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
      case 'moleStart': graceOverlay(msg.startAt, '🐹 두더지 잡기 — 올라오면 바로 터치!', null); return false;
      case 'trafficStart': graceOverlay(now() + (msg.bannerMs || 0) + QS.M52_GRACE_MS, '⚡ 신호등 반응속도 — 초록불에 가장 빨리!', null); return false;
      case 'simonStart': graceOverlay(msg.graceUntil || (now() + (msg.bannerMs || 0) + QS.M52_GRACE_MS), '🎵 순서 기억 — 빛·소리 순서를 따라 누르세요!', null); return false;
      case 'arcade': showArcade(msg); return true;
      case 'c31State': showC31(msg); return true;
      case 'c31Reject': toast(msg.reason || '지금은 누를 수 없어요.'); return true;
      case 'wlRound': showWlRound(msg); return true;
      case 'wlGiver': showWlGiver(msg); return true;
      case 'wlClue': showWlClue(msg); return true;
      case 'wlAck': onWlAck(msg); return true;
      case 'wlReject': toast(msg.reason || '다시 시도해 주세요.'); return true;
      case 'wlAnswered': return true;
      case 'wlResult': showWlResult(msg); return true;
      case 'joRound': showJoRound(msg); return true;
      case 'joWord': showJoWord(msg); return true;
      case 'joAnswered': return true;
      case 'joHints': showJoHints(msg); return true;
      case 'joGuess': showJoGuess(msg); return true;
      case 'joAck': onJoAck(msg); return true;
      case 'joResult': showJoResult(msg); return true;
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
