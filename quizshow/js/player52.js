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
    var tm = $('#m52Timer');
    if (tm) { tm.textContent = ''; tm.classList.remove('urgent'); }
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
  // v5.5: 호스트가 내려준 remainingMs(남은 시간)를 우선 사용 — 기기 시계가 달라도 TV와 같은 시점에 끝난다
  function timing(p) {
    var recv = now();
    var sent = Number(p.sentAt) || 0;
    var lead = (p.bannerMs || 0) + (p.graceMs == null ? QS.M52_GRACE_MS : p.graceMs);
    var dur = Number(p.durMs) || 0;
    var rem = Number(p.remainingMs);
    if (p.remainingMs != null && isFinite(rem) && dur > 0) {
      rem = Math.max(0, rem);
      var elapsed = dur - rem;          // 아직 유예·배너 중이면 음수
      return { startAt: recv - elapsed, endAt: recv + rem };
    }
    var localStart = (sent && p.startAt) ? (recv + (p.startAt - sent)) : (recv + lead);
    if (localStart < recv - 400) localStart = recv;   // 이미 시작된 뒤 받은 경우(재접속) 즉시 시작
    return { startAt: localStart, endAt: localStart + dur };
  }
  // v5.5: 유예 시작 시각 — sentAt/startAt(호스트 기준 쌍)이 있으면 남은 유예만 반영하고, 없으면 배너+유예를 그대로
  function localStartFrom(msg) {
    var recv = now();
    var sent = Number(msg.sentAt) || 0;
    if (sent) {
      var stAt = Number(msg.startAt) || Number(msg.graceUntil) || 0;
      if (stAt) {
        var ls = recv + (stAt - sent);
        if (ls < recv - 400) ls = recv;   // 이미 유예가 끝난 뒤(재접속) 즉시 시작
        return ls;
      }
    }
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
    // v5.5: −1/−2/−3 버튼은 차례가 아니어도 자리를 고정하고 비활성으로만 표시
    var pad = QS.ctlPadHtml({ 0: '−1', 1: '−2', 2: '−3' });
    if (!myTurn) pad = pad.replace(/<button /g, '<button disabled aria-disabled="true" ');
    showM52((d.ctxRound ? ('🎁 R' + d.ctxRound + ' 보너스 미니게임') : '🎮 미니게임') + ' · 💣 대폭발 31',
      '<div class="c31p-wrap' + (myTurn ? ' myturn' : ' waiting') + '"><div class="c31p-num">' + d.n + '</div>' +
      '<div class="c31p-turn">' + (myTurn ? '🔥 <b>내 차례!</b> 1~3을 빼세요!' : '<b>' + esc(d.turnNick) + '</b>님 차례… 기다리는 중') + '</div>' +
      '<div class="c31p-moves">' + moves + '</div>' + pad + '</div>');
    var sent = false;   // v5.6: 연타로 두 번째 c31take(→ c31Reject)가 나가지 않게 1회만 전송
    cur = {
      onCtl: function (idx) {
        if (!myTurn || sent) return;
        sent = true;
        send({ t: 'c31take', take: idx + 1 });
        // v5.6: 버튼을 즉시 비활성해 연타를 막는다
        var btns = document.querySelectorAll('#m52Stage .ctl-btn');
        for (var bi = 0; bi < btns.length; bi++) { btns[bi].disabled = true; btns[bi].setAttribute('aria-disabled', 'true'); }
      }
    };
    // v5.5: 호스트가 내려준 남은 시간(remainingMs) 기준 — 기기 시계 오차 제거 + 3초 이하 빨간 강조
    var recv = now();
    var turnEnd = (d.remainingMs != null) ? (recv + Math.max(0, Number(d.remainingMs) || 0)) : (Number(d.deadline) || 0);
    if (turnEnd) {
      addInt(function () {
        var rem = Math.max(0, turnEnd - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        var tEl = $('#m52Timer');
        if (tEl) tEl.classList.toggle('urgent', rem > 0 && rem <= 3000);
      }, 150);
    }
  }

  // v5.4: 미니게임 칩 문구 (천국·보너스 라운드·일반 공통)
  function m52ChipText(p, name) {
    return (p.arcade ? '🎮 천국 · ' : (p.round ? ('🎁 R' + p.round + ' 보너스 미니게임') : '🎮 미니게임')) + ' · ' + name;
  }
  function setChip(txt) { var c = $('#m52Chip'); if (c) c.textContent = txt; }

  // ================= v5.4 신규 5종 (폰 완결형 · 지연 영향 최소화) =================

  // 7) 🎨 스트룹 색깔 속이기 — 글자가 칠해진 '잉크 색' 버튼(▲ 3색)을 누른다
  G.stroop = function (p) {
    var d = p.data, tm = timing(p);
    var s = { score: 0, ok: 0, combo: 0, best: 0, lastIdx: -1, lock: 0, done: false };
    var COL = ['#22c55e', '#ef4444', '#3b82f6'];
    var NAME = ['초록', '빨강', '파랑'];
    waitScreen('🎨', '색깔 속이기 준비…', '글자의 뜻이 아니라 글자에 칠해진 색을 누르세요!');
    cur = {
      onCtl: function (idx) {
        if (s.done) return;
        var e = now() - tm.startAt;
        if (e < 0 || e >= d.items.length * d.itemMs) return;
        if (now() < s.lock) return;
        var i = Math.floor(e / d.itemMs);
        if (i === s.lastIdx) return;
        s.lastIdx = i;
        var it = d.items[i], fb = $('#stFb');
        if (idx === it.c) {
          s.ok++; s.combo++; if (s.combo > s.best) s.best = s.combo;
          var gain = 10 + Math.min(10, (s.combo - 1) * 2);
          s.score += gain;
          sfx(s.combo >= 3 ? 'comboUp' : 'stroopTap', { n: s.combo }); QS.vib(10);
          if (fb) { fb.textContent = '+' + gain + (s.combo >= 2 ? (' 🔥' + s.combo) : ''); fb.className = 'dc-fb show good'; }
          if (s.combo >= 3 && s.combo % 3 === 0) sfx('comboFanfare', { n: s.combo });
        } else {
          s.combo = 0; s.lock = now() + 160;
          sfx('stroopWrong'); QS.vib(25);
          if (fb) { fb.textContent = '땡! 그건 ' + NAME[it.c] + '!'; fb.className = 'dc-fb show bad'; }
        }
        var sc = $('#stScore'); if (sc) sc.textContent = s.score;
        var cb = $('#stCombo'); if (cb) cb.textContent = s.combo >= 2 ? ('🔥 ' + s.combo + '콤보') : '';
        sendProg('stroop', s.score, -s.ok, s.ok + '정답 · 최고 ' + s.best + '콤보');
      }
    };
    var shown = -1;
    function setWord(i) {
      if (i === shown) return;
      shown = i;
      if (i < 0 || i >= d.items.length) return;
      var it = d.items[i], w = $('#stWord');
      if (w) { w.textContent = NAME[it.w]; w.style.color = COL[it.c]; w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop'); }
    }
    function playFrom() {
      setChip(m52ChipText(p, '🎨 스트룹 색깔 속이기'));
      showM52(null, '<div class="ctl-wrap st-wrap"><div class="ctl-head"><b class="ctl-score" id="stScore">0</b><span id="stCombo"></span></div>' +
        tvHint('글자 <b>뜻</b> 말고 <b>칠해진 색</b> 버튼을 누르세요! 🟢초록 · 🔴빨강 · 🔵파랑') +
        '<div class="st-board"><div class="st-word" id="stWord">준비</div></div>' +
        '<div class="dc-fb" id="stFb"></div>' +
        QS.ctlPadHtml({ 0: '초록', 1: '빨강', 2: '파랑' }) + '</div>');
      addInt(function () {
        if (s.done) return;
        var e = now() - tm.startAt;
        if (e < 0) return;
        setWord(Math.floor(e / d.itemMs));
      }, 40);
      addInt(function () {
        if (s.done) return;
        var rem = Math.max(0, tm.endAt - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        if (rem <= 0) {
          s.done = true; clearGame();
          var det = s.ok + '정답 · 최고 ' + s.best + '콤보';
          submitScore('stroop', s.score, -s.ok, det);
          sendProg('stroop', s.score, -s.ok, det, true);
          waitScreen('🎨', '제출 완료! 결과를 기다려요…', '점수 <b>' + s.score + '</b> · ' + s.ok + '정답');
        }
      }, 100);
    }
    graceOverlay(tm.startAt, '스트룹 색깔 속이기!', playFrom);
  };

  // 8) 🃏 하이로우 UP/DOWN — 1~13 카드, 다음 카드가 높을까(UP) 낮을까(DOWN)
  G.hilow = function (p) {
    var d = p.data, tm = timing(p);
    var rounds = d.cards.length - 1;
    var s = { score: 0, ok: 0, combo: 0, best: 0, answered: -1, round: -1, done: false };
    waitScreen('🃏', '카드를 섞는 중…', '다음 카드가 더 높으면 UP, 더 낮으면 DOWN!');
    cur = {
      onCtl: function (idx) {
        if (s.done || idx > 1) return;
        var e = now() - tm.startAt;
        if (e < 0 || e >= d.roundMs * rounds) return;
        var r = Math.floor(e / d.roundMs), inR = e - r * d.roundMs;
        if (inR >= d.guessMs) return;              // 공개 구간엔 입력 무시
        if (s.answered === r) return;
        s.answered = r;
        var prev = d.cards[r], next = d.cards[r + 1];
        var ans = next > prev ? 0 : 1;
        var fb = $('#hlFb');
        sfx(idx === 0 ? 'hilowUp' : 'hilowDown');
        if (idx === ans) {
          s.ok++; s.combo++; if (s.combo > s.best) s.best = s.combo;
          var gain = 10 + Math.min(10, (s.combo - 1) * 2);
          s.score += gain;
          sfx('hilowGood', { n: s.combo }); QS.vib(12);
          if (fb) { fb.textContent = '+' + gain + (s.combo >= 2 ? (' 🔥' + s.combo) : ''); fb.className = 'dc-fb show good'; }
        } else {
          s.combo = 0;
          sfx('hilowBad'); QS.vib(25);
          if (fb) { fb.textContent = '땡!'; fb.className = 'dc-fb show bad'; }
        }
        var sc = $('#hlScore'); if (sc) sc.textContent = s.score;
        var cb = $('#hlCombo'); if (cb) cb.textContent = s.combo >= 2 ? ('🔥 ' + s.combo + '콤보') : '';
        sendProg('hilow', s.score, -s.ok, s.ok + '/' + rounds + ' 정답 · 최고 ' + s.best);
      }
    };
    function playFrom() {
      setChip(m52ChipText(p, '🃏 하이로우 UP/DOWN'));
      showM52(null, '<div class="ctl-wrap hl-wrap"><div class="ctl-head"><b class="ctl-score" id="hlScore">0</b><span id="hlCombo"></span></div>' +
        tvHint('<b>지금 카드</b>보다 다음 카드가 높으면 <b>▲ UP</b>, 낮으면 <b>▼ DOWN</b>!') +
        '<div class="hl-stage"><div class="hl-card" id="hlCard"><small>지금 카드</small><b id="hlNum">7</b></div><div class="hl-arrow" id="hlArrow">?</div></div>' +
        '<div class="dc-fb" id="hlFb"></div>' +
        '<div class="hl-btns"><button type="button" class="hl-btn hl-up" data-ctl="0"><b>▲ UP</b><small>더 높다</small></button>' +
        '<button type="button" class="hl-btn hl-down" data-ctl="1"><b>▼ DOWN</b><small>더 낮다</small></button></div></div>');
      addInt(function () {
        if (s.done) return;
        var e = now() - tm.startAt;
        if (e < 0) return;
        var r = Math.floor(e / d.roundMs);
        if (r >= rounds) return;
        var inR = e - r * d.roundMs;
        if (r !== s.round) {
          s.round = r;
          var n = $('#hlNum'); if (n) n.textContent = d.cards[r];
          var card = $('#hlCard'); if (card) { card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop'); }
          var ar = $('#hlArrow'); if (ar) { ar.textContent = '?'; ar.className = 'hl-arrow'; ar.removeAttribute('data-rev'); }
          var fb = $('#hlFb'); if (fb) fb.className = 'dc-fb';
        }
        var ar2 = $('#hlArrow');
        if (inR >= d.guessMs) {
          var nx = d.cards[r + 1], up = nx > d.cards[r];
          if (ar2 && ar2.getAttribute('data-rev') !== String(r)) {
            ar2.setAttribute('data-rev', String(r));
            ar2.textContent = '→ ' + nx + (up ? ' ▲' : ' ▼');
            ar2.className = 'hl-arrow show ' + (up ? 'up' : 'down');
            sfx(up ? 'hilowUp' : 'hilowDown');
          }
        }
      }, 80);
      addInt(function () {
        if (s.done) return;
        var rem = Math.max(0, tm.endAt - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        if (rem <= 0) {
          s.done = true; clearGame();
          var det = s.ok + '/' + rounds + ' 정답 · 최고 ' + s.best + '콤보';
          submitScore('hilow', s.score, -s.ok, det);
          sendProg('hilow', s.score, -s.ok, det, true);
          waitScreen('🃏', '제출 완료! 결과를 기다려요…', '점수 <b>' + s.score + '</b>');
        }
      }, 100);
    }
    graceOverlay(tm.startAt, '하이로우 UP/DOWN!', playFrom);
  };

  // 9) 🔢 1→12 숫자 터치 — 4×3 격자에 섞인 1~12를 순서대로 가장 빨리 (폰 단독 완결형)
  G.numtouch = function (p) {
    var d = p.data, tm = timing(p);
    var s = { next: 1, wrongs: 0, t0: 0, done: false };
    waitScreen('🔢', '숫자를 섞는 중…', '1부터 12까지 순서대로 가장 빨리 터치하세요!');
    function finish(allDone) {
      if (s.done) return; s.done = true;
      var ms = s.t0 ? (now() - s.t0) : (d.durMs || 45000);
      clearGame();
      var score, det, tie;
      if (allDone) {
        score = Math.max(10, Math.round(200 - ms / 100 - s.wrongs * 5));
        tie = ms;
        det = '완료 ' + (ms / 1000).toFixed(1) + '초' + (s.wrongs ? (' · 실수 ' + s.wrongs) : '');
      } else {
        score = Math.max(0, (s.next - 1) * 8);
        tie = 1e9;
        det = '시간 종료 · ' + (s.next - 1) + '/12';
      }
      submitScore('numtouch', score, tie, det);
      sendProg('numtouch', score, tie, det, true);
      waitScreen('🔢', allDone ? '🎉 완료!' : '시간 종료!', det + ' · 점수 <b>' + score + '</b>');
    }
    function playFrom() {
      var cells = '';
      for (var i = 0; i < 12; i++) cells += '<button type="button" class="nt-cell" data-nt="' + d.nums[i] + '">' + d.nums[i] + '</button>';
      setChip(m52ChipText(p, '1→12 숫자 터치'));
      showM52(null, '<div class="ctl-wrap nt-wrap"><div class="ctl-head"><b class="ctl-score" id="ntNext">1</b><span id="ntInfo">다음 숫자를 터치!</span></div>' +
        tvHint('1 → 12 순서대로! 잘못 누르면 실수 <b>+1</b> · 완료 시간으로 순위!') +
        '<div class="dc-fb" id="ntFb"></div>' +
        '<div class="nt-grid" id="ntGrid">' + cells + '</div></div>');
      var root = $('#ntGrid');
      if (root) root.addEventListener('pointerdown', function (ev) {
        var t = ev.target;
        while (t && t !== root && !(t.getAttribute && t.getAttribute('data-nt') != null)) t = t.parentNode;
        if (!t || t === root || s.done) return;
        ev.preventDefault();
        var v = Number(t.getAttribute('data-nt'));
        var fb = $('#ntFb');
        if (!s.t0) s.t0 = now();
        if (v === s.next) {
          t.classList.add('ok');
          s.next++;
          sfx('numTap', { n: s.next - 1 }); QS.vib(8);
          if (fb) { fb.textContent = s.next <= 12 ? ('다음: ' + s.next) : '🎉 완료!'; fb.className = 'dc-fb show good'; }
          var nx = $('#ntNext'); if (nx) nx.textContent = s.next <= 12 ? String(s.next) : '✓';
          var el = now() - s.t0;
          sendProg('numtouch', Math.max(0, Math.round(200 - el / 100)), el, (s.next - 1) + '/12');
          if (s.next > 12) { sfx('numDone'); QS.vib([30, 30, 50]); finish(true); }
        } else {
          s.wrongs++;
          t.classList.remove('bad'); void t.offsetWidth; t.classList.add('bad');
          sfx('numBad'); QS.vib(20);
          if (fb) { fb.textContent = '❌ 순서는 ' + s.next + '!'; fb.className = 'dc-fb show bad'; }
        }
      });
      addInt(function () {
        if (s.done) return;
        var rem = Math.max(0, tm.endAt - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        if (rem <= 0) finish(false);
      }, 100);
    }
    graceOverlay(tm.startAt, '1→12 숫자 터치!', playFrom);
  };

  // 10) ⚖️ 초고속 대소 비교 — 두 수식 중 더 큰 쪽(왼쪽 data-ctl=0 · 오른쪽 data-ctl=1)
  G.compare = function (p) {
    var d = p.data, tm = timing(p);
    var s = { idx: 0, score: 0, ok: 0, combo: 0, best: 0, done: false };
    waitScreen('⚖️', '수식을 준비하는 중…', '두 수식 중 더 큰 쪽을 빠르게 누르세요!');
    cur = {
      onCtl: function (idx) {
        if (s.done || idx > 1) return;
        var it = d.items[s.idx % d.items.length];
        var fb = $('#cmpFb');
        if (idx === it.a) {
          s.ok++; s.combo++; if (s.combo > s.best) s.best = s.combo;
          var gain = 10 + Math.min(10, (s.combo - 1) * 2);
          s.score += gain;
          sfx('cmpGood', { n: s.combo }); QS.vib(8);
          if (fb) { fb.textContent = '+' + gain + (s.combo >= 2 ? (' 🔥' + s.combo) : ''); fb.className = 'dc-fb show good'; }
          if (s.combo >= 3 && s.combo % 3 === 0) sfx('comboFanfare', { n: s.combo });
        } else {
          s.combo = 0;
          sfx('cmpBad'); QS.vib(20);
          if (fb) { fb.textContent = '땡!'; fb.className = 'dc-fb show bad'; }
        }
        s.idx++;
        var nx = d.items[s.idx % d.items.length];
        var L = $('#cmpL'), R = $('#cmpR');
        if (L) L.textContent = nx.l;
        if (R) R.textContent = nx.r;
        var sc = $('#cmpScore'); if (sc) sc.textContent = s.score;
        var cb = $('#cmpCombo'); if (cb) cb.textContent = s.combo >= 2 ? ('🔥 ' + s.combo + '콤보') : '';
        sendProg('compare', s.score, -s.ok, s.ok + '정답 · 최고 ' + s.best + '콤보');
      }
    };
    function playFrom() {
      var first = d.items[0];
      setChip(m52ChipText(p, '⚖️ 초고속 대소 비교'));
      showM52(null, '<div class="ctl-wrap cmp-wrap"><div class="ctl-head"><b class="ctl-score" id="cmpScore">0</b><span id="cmpCombo"></span></div>' +
        tvHint('두 수식 중 <b>더 큰 쪽</b>을 누르세요! 맞히면 콤보 보너스!') +
        '<div class="dc-fb" id="cmpFb"></div>' +
        '<div class="cmp-items"><button type="button" class="cmp-side cmp-l" data-ctl="0" id="cmpL">' + esc(first.l) + '</button>' +
        '<span class="cmp-vs">VS</span>' +
        '<button type="button" class="cmp-side cmp-r" data-ctl="1" id="cmpR">' + esc(first.r) + '</button></div></div>');
      addInt(function () {
        if (s.done) return;
        var rem = Math.max(0, tm.endAt - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        if (rem <= 0) {
          s.done = true; clearGame();
          var det = s.ok + '정답 · 최고 ' + s.best + '콤보';
          submitScore('compare', s.score, -s.ok, det);
          sendProg('compare', s.score, -s.ok, det, true);
          waitScreen('⚖️', '제출 완료! 결과를 기다려요…', '점수 <b>' + s.score + '</b>');
        }
      }, 100);
    }
    graceOverlay(tm.startAt, '초고속 대소 비교!', playFrom);
  };

  // 11) 🎴 짝 맞추기 카드 — 4×3(6쌍) 카드를 뒤집어 같은 그림 짝 찾기 (폰 단독 완결형)
  G.pairmatch = function (p) {
    var d = p.data, tm = timing(p);
    var s = { open: [], matched: {}, flips: 0, pairs: 0, t0: 0, lock: 0, done: false };
    waitScreen('🎴', '카드를 섞는 중…', '카드를 뒤집어 같은 그림 6쌍을 가장 빨리 찾으세요!');
    function finish(allDone) {
      if (s.done) return; s.done = true;
      var ms = s.t0 ? (now() - s.t0) : (d.durMs || 60000);
      clearGame();
      var score, tie, det;
      if (allDone) {
        score = Math.max(10, Math.round(200 - ms / 150 - Math.max(0, s.flips - 12) * 2));
        tie = ms;
        det = '완료 ' + (ms / 1000).toFixed(1) + '초 · ' + s.flips + '번 뒤집기';
      } else {
        score = s.pairs * 10; tie = 1e9;
        det = '시간 종료 · ' + s.pairs + '/6쌍';
      }
      submitScore('pairmatch', score, tie, det);
      sendProg('pairmatch', score, tie, det, true);
      waitScreen('🎴', allDone ? '🎉 6쌍 완성!' : '시간 종료!', det + ' · 점수 <b>' + score + '</b>');
    }
    function faceHtml(ci) {
      var c = QS.PAIR_CARDS[ci] || { em: '❓', src: '' };
      return '<img class="pm-img" src="' + esc(c.src) + '" alt="" draggable="false" onerror="this.style.display=&quot;none&quot;;this.parentNode.className+=\' noimg\'"><span class="pm-em">' + (c.em || '❓') + '</span>';
    }
    function playFrom() {
      var cells = '';
      for (var i = 0; i < 12; i++) {
        cells += '<button type="button" class="pm-card p' + d.deck[i] + '" data-pm="' + i + '"><span class="pm-inner"><span class="pm-back">?</span><span class="pm-face">' + faceHtml(d.deck[i]) + '</span></span></button>';
      }
      setChip(m52ChipText(p, '🎴 짝 맞추기 카드'));
      showM52(null, '<div class="ctl-wrap pm-wrap"><div class="ctl-head"><b class="ctl-score" id="pmPairs">0/6</b><span id="pmInfo">짝을 찾아라!</span></div>' +
        tvHint('카드 2장을 뒤집어 <b>같은 그림</b>이면 짝! 6쌍을 모두 찾으면 완료!') +
        '<div class="dc-fb" id="pmFb"></div>' +
        '<div class="pm-grid" id="pmGrid">' + cells + '</div></div>');
      var root = $('#pmGrid');
      if (root) root.addEventListener('pointerdown', function (ev) {
        var t = ev.target;
        while (t && t !== root && !(t.getAttribute && t.getAttribute('data-pm') != null)) t = t.parentNode;
        if (!t || t === root || s.done || now() < s.lock) return;
        ev.preventDefault();
        var i = Number(t.getAttribute('data-pm'));
        if (s.matched[i] || s.open.indexOf(i) >= 0) return;
        if (!s.t0) s.t0 = now();
        s.flips++;
        if (s.open.length === 0) {
          s.open = [i]; t.classList.add('open'); sfx('cardFlip'); QS.vib(8);
          return;
        }
        var a = s.open[0];
        s.open.push(i); t.classList.add('open'); sfx('cardFlip'); QS.vib(8);
        var fb = $('#pmFb');
        if (d.deck[a] === d.deck[i]) {
          s.matched[a] = true; s.matched[i] = true; s.pairs++; s.open = [];
          var ca = root.querySelector('[data-pm="' + a + '"]'), cb = root.querySelector('[data-pm="' + i + '"]');
          if (ca) ca.classList.add('matched'); if (cb) cb.classList.add('matched');
          sfx('cardMatch', { n: s.pairs }); QS.vib(20);
          var pp = $('#pmPairs'); if (pp) pp.textContent = s.pairs + '/6';
          if (fb) { fb.textContent = '짝! ' + s.pairs + '/6'; fb.className = 'dc-fb show good'; }
          sendProg('pairmatch', s.pairs * 10, s.flips, s.pairs + '/6쌍');
          if (s.pairs >= 6) { sfx('numDone'); QS.vib([30, 30, 50]); finish(true); }
        } else {
          s.lock = now() + 700;
          sfx('cardMiss');
          if (fb) { fb.textContent = '다른 그림!'; fb.className = 'dc-fb show bad'; }
          var x = s.open.slice();
          addTimer(function () {
            if (s.done) return;
            for (var k = 0; k < x.length; k++) { var el = root.querySelector('[data-pm="' + x[k] + '"]'); if (el) el.classList.remove('open'); }
            s.open = []; s.lock = 0;
            var fb2 = $('#pmFb'); if (fb2) fb2.className = 'dc-fb';
          }, 700);
        }
      });
      addInt(function () {
        if (s.done) return;
        var rem = Math.max(0, tm.endAt - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        if (rem <= 0) finish(false);
      }, 100);
    }
    graceOverlay(tm.startAt, '짝 맞추기 카드!', playFrom);
  };

  // ================= v5.7 신규 3종 (폰) =================
  function numFmt(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }

  // 12) 🕵️ 도둑 잡아라! 몽타주 수배 — 폰 완결형 · 30초 (2×3 카드 6명 중 수배 특징 3가지와 똑같은 진짜 도둑 검거)
  G.montage = function (p) {
    var d = p.data, tm = timing(p);
    var rounds = d.rounds || [];
    var s = { ri: 0, score: 0, caught: 0, wrongs: 0, combo: 0, best: 0, lock: 0, t0: 0, done: false };
    waitScreen('🕵️', '몽타주 수배 전단을 붙이는 중…', '수배 특징 3가지와 똑같은 용의자를 6명 중에서 찾으세요!');
    function finish(allDone) {
      if (s.done) return; s.done = true;
      var ms = s.t0 ? (now() - s.t0) : d.durMs;
      clearGame();
      var score = s.score;
      if (allDone) score += Math.max(0, Math.ceil((tm.endAt - now()) / 1000)) * 5;
      var tie = allDone ? ms : 1e9;
      var det = allDone ? ('전원 검거 ' + (ms / 1000).toFixed(1) + '초') : ('검거 ' + s.caught + '/' + rounds.length);
      if (s.wrongs) det += ' · 오인 ' + s.wrongs;
      submitScore('montage', score, tie, det);
      sendProg('montage', score, tie, det, true);
      waitScreen('🕵️', allDone ? '🎉 전원 검거!' : '⏰ 시간 종료!', det + ' · 점수 <b>' + score + '</b>');
    }
    function clueHtml(rd) {
      var w = QS.montageWords(rd.thief);
      return '<span class="mg-chip mg-chip-h">' + esc(w[0]) + '</span>' +
        '<span class="mg-chip mg-chip-g">' + esc(w[1]) + '</span>' +
        '<span class="mg-chip mg-chip-b">' + esc(w[2]) + '</span>';
    }
    function renderRound() {
      var rd = rounds[s.ri];
      if (!rd) { finish(true); return; }
      var cards = '';
      for (var i = 0; i < rd.suspects.length; i++) {
        cards += '<button type="button" class="mg-card" data-mg="' + i + '">' + QS.montageSvg(rd.suspects[i]) + '</button>';
      }
      stage().innerHTML = '<div class="mg-wrap">' +
        '<div class="mg-clue"><span class="mg-clue-l">🕵️ 수배 특징</span><div class="mg-clue-row" id="mgClue">' + clueHtml(rd) + '</div></div>' +
        '<div class="mg-head"><span class="mg-ri" id="mgRi">' + (s.ri + 1) + ' / ' + rounds.length + '</span><b class="ctl-score" id="mgScore">' + s.score + '</b></div>' +
        '<div class="dc-fb" id="mgFb"></div>' +
        '<div class="mg-grid" id="mgGrid">' + cards + '</div></div>';
      var root = $('#mgGrid');
      if (root) root.addEventListener('pointerdown', function (ev) {
        if (s.done || now() < s.lock) return;
        var t = ev.target;
        while (t && t !== root && !(t.getAttribute && t.getAttribute('data-mg') != null)) t = t.parentNode;
        if (!t || t === root) return;
        ev.preventDefault();
        var idx = Number(t.getAttribute('data-mg'));
        var cur = rounds[s.ri];
        if (!cur) return;
        var fb = $('#mgFb');
        if (!s.t0) s.t0 = now();
        if (idx === cur.ans) {
          // 진짜 도둑 검거!
          s.caught++; s.combo++; if (s.combo > s.best) s.best = s.combo;
          var gain = 20 + Math.min(10, (s.combo - 1) * 2);
          s.score += gain;
          t.classList.add('ok');
          sfx(s.combo >= 3 ? 'comboFanfare' : 'hiddenFound', { n: s.combo }); QS.vib(20);
          if (fb) { fb.textContent = '✅ 검거! +' + gain + (s.combo >= 2 ? (' 🔥' + s.combo) : ''); fb.className = 'dc-fb show good'; }
          var scOk = $('#mgScore'); if (scOk) scOk.textContent = s.score;
          sendProg('montage', s.score, -s.caught, s.caught + '명 검거', true);
          s.ri++;
          addTimer(function () {
            if (s.done) return;
            if (s.ri >= rounds.length) { finish(true); return; }
            renderRound();
          }, 320);
        } else {
          // 시민 오인 체포 — 감점 + 짧은 잠김(1.5초)
          s.wrongs++; s.combo = 0; s.score = Math.max(0, s.score - 10); s.lock = now() + 1500;
          t.classList.remove('bad'); void t.offsetWidth; t.classList.add('bad');
          sfx('wrong'); QS.vib([30, 30, 30]);
          if (fb) { fb.textContent = '❌ 시민이에요! −10 · 잠깐 잠김'; fb.className = 'dc-fb show bad'; }
          var sc = $('#mgScore'); if (sc) sc.textContent = s.score;
          sendProg('montage', s.score, 1e9, '오인 ' + s.wrongs, true);
        }
      });
    }
    function playFrom() {
      setChip(m52ChipText(p, '🕵️ 도둑 잡아라! 몽타주 수배'));
      renderRound();
      addInt(function () {
        if (s.done) return;
        var rem = Math.max(0, tm.endAt - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        if (rem <= 0) finish(false);
      }, 100);
    }
    graceOverlay(tm.startAt, '도둑 잡아라! 몽타주 수배', playFrom);
  };

  // 13) 🧾 가짜 영수증 잡아라! — 폰 완결형 · 40초 (영수증 5줄 중 계산이 틀린 딱 1줄 찾기 · 오답 2초 잠김)
  G.receipt = function (p) {
    var d = p.data, tm = timing(p);
    var rounds = d.rounds || [];
    var s = { ri: 0, score: 0, caught: 0, wrongs: 0, combo: 0, best: 0, lock: 0, t0: 0, done: false };
    waitScreen('🧾', '영수증을 뽑는 중…', '5줄 중 계산이 틀린 딱 1줄을 가장 빨리 찾으세요!');
    function finish(allDone) {
      if (s.done) return; s.done = true;
      var ms = s.t0 ? (now() - s.t0) : d.durMs;
      clearGame();
      var score = s.score;
      if (allDone) score += Math.max(0, Math.ceil((tm.endAt - now()) / 1000)) * 8;
      var tie = allDone ? ms : 1e9;
      var det = allDone ? ('전부 찾음 ' + (ms / 1000).toFixed(1) + '초') : ('정답 ' + s.caught + '/' + rounds.length);
      if (s.wrongs) det += ' · 오답 ' + s.wrongs;
      submitScore('receipt', score, tie, det);
      sendProg('receipt', score, tie, det, true);
      waitScreen('🧾', allDone ? '🎉 가짜 영수증 전부 검거!' : '⏰ 시간 종료!', det + ' · 점수 <b>' + score + '</b>');
    }
    function lineHtml(l, i) {
      return '<button type="button" class="rc-line" data-rc="' + i + '">' +
        '<span class="rc-name">' + esc(l.name) + '</span>' +
        '<span class="rc-calc">' + l.qty + '개 × ' + numFmt(l.unit) + '원 = <b>' + numFmt(l.amt) + '원</b></span></button>';
    }
    function totalHtml(rd) {
      var parts = [];
      for (var i = 0; i < rd.lines.length; i++) parts.push(numFmt(rd.lines[i].amt));
      return '<button type="button" class="rc-line rc-total" data-rc="4">' +
        '<span class="rc-name">합계</span>' +
        '<span class="rc-calc">' + parts.join(' + ') + ' = <b>' + numFmt(rd.total) + '원</b></span></button>';
    }
    function renderRound() {
      var rd = rounds[s.ri];
      if (!rd) { finish(true); return; }
      var lines = '';
      for (var i = 0; i < rd.lines.length; i++) lines += lineHtml(rd.lines[i], i);
      stage().innerHTML = '<div class="rc-wrap">' +
        '<div class="ctl-head"><b class="ctl-score" id="rcScore">' + s.score + '</b><span id="rcInfo">' + (s.ri + 1) + ' / ' + rounds.length + ' · 틀린 1줄을 찾아라!</span></div>' +
        '<div class="dc-fb" id="rcFb"></div>' +
        '<div class="rc-paper" id="rcPaper"><div class="rc-title">🧾 영수증 — 계산이 틀린 딱 1줄!</div>' + lines + totalHtml(rd) + '</div></div>';
      var root = $('#rcPaper');
      if (root) root.addEventListener('pointerdown', function (ev) {
        if (s.done || now() < s.lock) return;
        var t = ev.target;
        while (t && t !== root && !(t.getAttribute && t.getAttribute('data-rc') != null)) t = t.parentNode;
        if (!t || t === root) return;
        ev.preventDefault();
        var idx = Number(t.getAttribute('data-rc'));
        var cur = rounds[s.ri];
        if (!cur) return;
        var fb = $('#rcFb');
        if (!s.t0) s.t0 = now();
        if (idx === cur.wrong) {
          // 가짜 영수증 찾음!
          s.caught++; s.combo++; if (s.combo > s.best) s.best = s.combo;
          var gain = 20 + Math.min(10, (s.combo - 1) * 2);
          s.score += gain;
          t.classList.add('ok');
          sfx(s.combo >= 3 ? 'comboFanfare' : 'correct', { n: s.combo }); QS.vib(20);
          if (fb) { fb.textContent = '✅ 정답! +' + gain + (s.combo >= 2 ? (' 🔥' + s.combo) : ''); fb.className = 'dc-fb show good'; }
          var scOkR = $('#rcScore'); if (scOkR) scOkR.textContent = s.score;
          sendProg('receipt', s.score, -s.caught, s.caught + '개 정답', true);
          s.ri++;
          addTimer(function () {
            if (s.done) return;
            if (s.ri >= rounds.length) { finish(true); return; }
            renderRound();
          }, 360);
        } else {
          // 오답 — 2초 잠김
          s.wrongs++; s.combo = 0; s.lock = now() + 2000;
          t.classList.remove('bad'); void t.offsetWidth; t.classList.add('bad');
          sfx('wrong'); QS.vib([30, 30, 30]);
          if (fb) { fb.textContent = '❌ 그 줄은 계산이 맞아요! 2초 잠김'; fb.className = 'dc-fb show bad'; }
          sendProg('receipt', s.score, 1e9, '오답 ' + s.wrongs, true);
        }
      });
    }
    function playFrom() {
      setChip(m52ChipText(p, '🧾 가짜 영수증 잡아라!'));
      renderRound();
      addInt(function () {
        if (s.done) return;
        var rem = Math.max(0, tm.endAt - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        if (rem <= 0) finish(false);
      }, 100);
    }
    graceOverlay(tm.startAt, '가짜 영수증 잡아라!', playFrom);
  };

  // 14) 💣 폭탄 단어 토스 (턴제 · 랜덤 타이머) — 주제에 맞는 단어를 입으로 외치고 '패스!' 버튼으로 넘기기
  function showBtState(d) {
    clearGame();
    var chipBase = (d.round ? ('🎁 R' + d.round + ' 보너스 미니게임') : (d.arcade ? '🎮 천국' : '🎮 미니게임'));
    if (d.grace) {
      showM52(chipBase + ' · 💣 폭탄 단어 토스',
        '<div class="g52-wait"><div class="gw-ico">💣</div><div class="gw-t">폭탄 단어 토스!</div>' +
        '<div class="gw-s">주제에 맞는 단어를 입으로 외치고,<br>폰의 <b>패스!</b> 버튼으로 다음 사람에게 넘기세요!</div></div>');
      graceOverlay(localStartFrom(d), '폭탄 단어 토스!', function () { });
      return;
    }
    var myPid = me().pid;
    var isHost = PH().hostPid() === myPid;
    var myTurn = d.holderPid === myPid;
    var topic = d.topic || { t: '', e: '💣' };
    var order = d.order || [];
    var orderHtml = order.map(function (o) {
      var on = o.pid === d.holderPid;
      return '<span class="bt-od' + (on ? ' on' : '') + (o.pid === myPid ? ' me' : '') + '">' + QS.avatarHtml(o.avatar) + '<b>' + esc(o.nick) + '</b></span>';
    }).join('');
    var html = '<div class="bt-wrap' + (myTurn ? ' myturn' : ' waiting') + '">' +
      '<div class="bt-topic"><span class="bt-topic-e">' + esc(topic.e) + '</span><b class="bt-topic-t">' + esc(topic.t) + '</b></div>' +
      '<div class="bt-order">' + orderHtml + '</div>' +
      '<div class="bt-holder">' + (myTurn ? '🔥 <b>내가 폭탄을 들고 있어요!</b><br>단어를 외쳤으면 <b>패스!</b> 를 누르세요!' : '<b>' + esc(d.holderNick) + '</b>님이 폭탄을 들고 있어요…</div>') +
      '<div class="bt-bomb"><img src="assets/v52/bomb.png" alt=""></div>' +
      '<button type="button" class="bt-pass" id="btPass"' + (myTurn ? '' : ' disabled aria-disabled="true"') + '><b>패스!</b><small>다음 사람에게 넘기기 ➡️</small></button>' +
      (isHost ? '<button type="button" class="bt-force" id="btForce">👑 방장: 다음 사람으로</button>' : '') +
      '</div>';
    showM52(chipBase + ' · 💣 폭탄 단어 토스', html);
    var passed = false;
    var pb = $('#btPass');
    if (pb) pb.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      if (!myTurn || passed || pb.disabled) return;
      passed = true; pb.disabled = true; pb.classList.add('pressed');
      QS.vib(25); sfx('c31Pass');
      send({ t: 'btPass' });
    });
    var fbtn = $('#btForce');
    if (fbtn) fbtn.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      sfx('select'); PH().sendHostCtl({ action: 'btForce' });
    });
    if (myTurn) { QS.vib([50, 40, 50]); sfx('bombTick', { n: 6 }); }
  }

  // ================= 숨은 그림 찾기 60초 (폰) — v5.4: 배경 3장 · 그림마다 숨은 물건 5개 =================
  function showOdd52Start(p) {
    clearGame();
    var ids = p.boards || [];
    var boards = [];
    for (var bi = 0; bi < ids.length; bi++) boards.push(QS.hiddenBoard(ids[bi]));
    if (!boards.length) boards.push(QS.hiddenBoard('board1'));
    var recv = now();
    var ms = p.ms || QS.HID_MS;
    var localStart, localEnd;
    var prem = Number(p.remainingMs);
    if (p.remainingMs != null && isFinite(prem)) {
      // v5.5: 남은 시간 기준 — 재접속 후에도 TV와 같은 시점에 끝난다
      prem = Math.max(0, prem);
      localEnd = recv + prem;
      localStart = recv + prem - ms;   // 아직 배너·유예 중이면 미래 시각
    } else {
      localStart = (p.sentAt && p.startAt) ? (recv + (p.startAt - p.sentAt)) : (recv + (p.bannerMs || 0) + (p.graceMs == null ? QS.M52_GRACE_MS : p.graceMs));
      if (localStart < recv - 400) localStart = recv;
      localEnd = localStart + ms;
    }
    var s = { bi: 0, found: [], score: 0, combo: 0, best: 0, wrongs: 0, totalFound: 0, boardsDone: 0, done: false, lock: 0 };
    function boardNow() { return boards[s.bi % boards.length]; }
    function markerHtml(it, isNew) {
      return '<span class="hid-mark' + (isNew ? ' pop' : '') + '" style="left:' + it.x + '%;top:' + it.y + '%;width:' + (it.r * 2) + '%;"><i>✓</i><em>' + esc(it.name) + '</em></span>';
    }
    function namesList() {
      var b = boardNow(), out = [];
      for (var i = 0; i < b.items.length; i++) out.push(s.found.indexOf(i) >= 0 ? ('✅' + esc(b.items[i].name)) : esc(b.items[i].name));
      return out.join(' · ');
    }
    function renderStatus() {
      var f = $('#hidFound'); if (f) f.textContent = s.found.length + '/' + boardNow().items.length;
      var sc = $('#hidScore'); if (sc) sc.textContent = s.score + '점';
      var bn = $('#hidBoardNo'); if (bn) bn.textContent = '그림 ' + (s.bi + 1) + ' / ' + boards.length;
      var h = $('#hidHint'); if (h) h.innerHTML = esc(boardNow().name) + ' — 찾을 물건: ' + namesList();
    }
    function onTap(ev) {
      if (s.done) return;
      if (now() < localStart || now() > localEnd) return;
      if (now() < s.lock) return;
      var canvas = $('#hidCanvas'); if (!canvas) return;
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var px = (ev.clientX - rect.left) / rect.width * 100;   // 가로 %
      var py = (ev.clientY - rect.top) / rect.height * 100;   // 세로 %
      var b = boardNow();
      for (var i = 0; i < b.items.length; i++) {
        if (s.found.indexOf(i) >= 0) continue;
        var it = b.items[i];
        var dx = (px - it.x) * rect.width / 100, dy = (py - it.y) * rect.height / 100;
        var rr = it.r * rect.width / 100;
        if (dx * dx + dy * dy <= rr * rr) {
          s.found.push(i); s.combo++; s.totalFound++;
          if (s.combo > s.best) s.best = s.combo;
          var gain = QS.HID_FOUND_GAIN + Math.min(10, (s.combo - 1) * 2);
          s.score += gain;
          var marks = $('#hidMarks');
          if (marks) marks.innerHTML += markerHtml(it, true);
          sfx(s.combo >= 3 ? 'comboFanfare' : 'hiddenFound', { n: s.combo }); QS.vib(25);
          send({ t: 'oddProgress', found: s.totalFound, score: s.score, board: s.bi, item: i });
          renderStatus();
          if (s.found.length >= b.items.length) {
            s.score += QS.HID_BOARD_BONUS; s.boardsDone++; s.found = []; s.combo = 0;
            s.lock = now() + 900;
            sfx('bonus'); QS.vib([20, 30, 40]);
            var h = $('#hidHint'); if (h) h.innerHTML = '🎉 <b>' + esc(b.name) + '</b> 완성! +' + QS.HID_BOARD_BONUS + '점';
            send({ t: 'oddProgress', found: s.totalFound, score: s.score, board: s.bi, item: null });
            if (s.boardsDone >= boards.length) { finish(true); return; }
            addTimer(function () { if (!s.done) { s.bi++; s.found = []; renderBoard(); } }, 900);
          }
          return;
        }
      }
      // 오답 — 흔들림 + 오답 SFX
      s.wrongs++; s.combo = 0; s.lock = now() + 240;
      sfx('hiddenMiss'); QS.vib([25, 25]);
      var cv = $('#hidCanvas'); if (cv) { cv.classList.remove('shake'); void cv.offsetWidth; cv.classList.add('shake'); }
      var hh = $('#hidHint'); if (hh) hh.innerHTML = '❌ 거기엔 없어요! 다시 찾아보세요';
      send({ t: 'oddProgress', found: s.totalFound, score: s.score, board: s.bi, item: null });
    }
    function renderBoard() {
      var b = boardNow();
      var marks = '';
      for (var i = 0; i < s.found.length; i++) marks += markerHtml(b.items[s.found[i]], false);
      stage().innerHTML = '<div class="hid-wrap">' +
        '<div class="hid-head"><b>🔎 숨은 그림 찾기</b><span class="hid-boardno" id="hidBoardNo">그림 ' + (s.bi + 1) + ' / ' + boards.length + '</span>' +
        '<span class="hid-found" id="hidFound">' + s.found.length + '/' + b.items.length + '</span><span class="hid-score" id="hidScore">' + s.score + '점</span></div>' +
        '<div class="hid-canvas" id="hidCanvas"><img class="hid-img" id="hidImg" src="' + esc(b.src) + '" alt="' + esc(b.name) + '" draggable="false">' +
        '<div class="hid-marks" id="hidMarks">' + marks + '</div></div>' +
        '<div class="hid-hint" id="hidHint">' + esc(b.name) + ' — 찾을 물건: ' + namesList() + '</div></div>';
      var canvas = $('#hidCanvas');
      var img = $('#hidImg');
      if (img) {
        var applyAR = function () { if (canvas && img.naturalWidth) canvas.style.aspectRatio = img.naturalWidth + ' / ' + img.naturalHeight; };
        img.addEventListener('load', applyAR);
        if (img.complete && img.naturalWidth) applyAR();
      }
      if (canvas) canvas.addEventListener('pointerdown', onTap);
      setChip(m52ChipText(p, '🔎 숨은 그림 찾기'));
      renderStatus();
    }
    var finished = false;
    function finish(allDone) {
      if (finished) return; finished = true; s.done = true;
      clearGame();
      send({ t: 'odd', score: s.score, found: s.totalFound, wrongs: s.wrongs, boards: s.boardsDone });
      stage().innerHTML = '<div class="g52-wait"><div class="gw-ico">🔎</div><div class="gw-t">' + (allDone ? '🎉 그림 모두 완주!' : '시간 종료!') + '</div>' +
        '<div class="gw-s">찾은 물건 <b>' + s.totalFound + '</b> · 점수 <b>' + s.score + '</b></div></div>';
      setTimerTxt('');
    }
    function playFrom() {
      renderBoard();
      addInt(function () {
        if (s.done) return;
        var rem = Math.max(0, localEnd - now());
        setTimerTxt('⏱ ' + Math.ceil(rem / 1000) + '초');
        if (rem <= 0) finish(false);
      }, 100);
      addTimer(function () { if (!s.done) finish(false); }, Math.max(0, localEnd - now()) + 2500);
    }
    PH().showScreen('m52');
    graceOverlay(localStart, '숨은 그림 찾기 60초!', playFrom);
  }
  function showOdd52Result(d) {
    clearGame();
    showM52Result({ gid: 'odd', icon: '🔎', title: '숨은 그림 찾기', results: d.results, round: d.round, test: d.test, nextRound: d.nextRound, bonusTable: d.bonusTable });
  }

  // ================= 공용 결과 화면 =================
  function showM52Result(d) {
    clearGame();
    lastM52Result = d;
    var mine = null;
    (d.results || []).forEach(function (x) { if (x.pid === me().pid) mine = x; });
    var rows = (d.results || []).map(function (x) {
      var medal = x.rank === 1 ? '🥇' : x.rank === 2 ? '🥈' : x.rank === 3 ? '🥉' : (x.rank + '등');
      return '<div class="mpr-row' + (x.pid === me().pid ? ' me' : '') + (x.bonus > 0 ? ' on' : '') + (x.connected === false ? ' off' : '') + '">' +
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
      case 'btState': showBtState(msg); return true;
      case 'btReject': toast(msg.reason || '지금은 넘길 수 없어요.'); return true;
      case 'm52Ack': {
        // v5.5: 제출이 거절된 이유를 폰에 보여준다 (host52 onGuest m52sub 응답 짝)
        if (msg.ok === false) {
          var rsn = msg.reason || 'late';
          var atxt = rsn === 'dup' ? '이미 제출했어요!'
            : (rsn === 'late' || rsn === 'stale') ? '제출이 조금 늦었어요 — 실시간 점수로 결과에 반영돼요!'
            : rsn === 'noplayer' ? '연결이 끊겨 제출을 받지 못했어요. 다시 입장해 주세요.'
            : '제출을 받지 못했어요.';
          toast('⚠️ ' + atxt, 2400);
        }
        return true;
      }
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
