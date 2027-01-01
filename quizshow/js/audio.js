/* 우리집 퀴즈쇼 v5 - 오디오 엔진 (ES5)
 *  - BGM: 실제 게임쇼 루프 MP3(assets/audio/bgm_lobby.mp3 · bgm_question.mp3) 우선 재생,
 *         로드 실패 시 풍성한 Web Audio 신스 BGM(화음·베이스·드럼·벨 아르페지오)으로 자동 폴백.
 *  - v4.1: MP3 <audio> 엘리먼트의 playbackRate 를 절대 바꾸지 않는다(1.0 고정 — 삼성 Tizen 미디어 파이프라인 멈춤·무음 원인 제거).
 *  - 막판 5초(스피드 OX는 3초): 볼륨 덕킹(0.35)만 + 500ms 마다 가벼운 우드블록 '똑! 딱!' (틱당 오실레이터 1~2개)
 *  - 룰렛: SFX.rouletteStep({i}) (띠-리-리-리-) / SFX.rouletteWin() (띠링!)
 *  - QS.Audio.unlock() : 첫 사용자 클릭·터치 때 호출(브라우저 autoplay 정책 대응)
 *  - QS.Audio.sfx(name, opt) / QS.Audio.bgm(name) / QS.Audio.setSfx(on) / QS.Audio.setBgm(on)
 */
(function () {
  'use strict';
  var QS = window.QS;
  if (!QS) return;

  var AC = window.AudioContext || window.webkitAudioContext || null;

  // v5.2: 상황별 5트랙 BGM (45~50초 MP3 · 트랙 전환 페이드)
  var TRACKS = {
    lobby: 'assets/audio/v52/bgm_lobby.mp3',
    board: 'assets/audio/v52/bgm_lobby.mp3',
    quiz: 'assets/audio/v52/bgm_quiz.mp3',
    question: 'assets/audio/v52/bgm_quiz.mp3',
    tense: 'assets/audio/v52/bgm_final.mp3',
    mini: 'assets/audio/v52/bgm_mini.mp3',
    speed: 'assets/audio/v52/bgm_mini.mp3',
    final: 'assets/audio/v52/bgm_final.mp3',
    result: 'assets/audio/v52/bgm_result.mp3'
  };
  // v5.4: Pixabay 실효과음 MP3 (assets/audio/sfx) — unlock 때 AudioBuffer 로 프리로드,
  //       아직 로드 전이거나 실패하면 아래 SFX{} 합성음으로 자동 폴백(무음 없음).
  // v5.7: 기본 전자음 10종을 OpenGameArt CC0 효과음으로 교체 (assets/audio/v57/ — 출처·라이선스: assets/audio/v57/CREDITS.md)
  //       click·select / pick·pop / correct / wrong / coin·goldMole / bonus·gold / fanfare(라운드 클리어) / start·roundStart / bombTick / bomb·explosion
  //       · 파일이 없거나 프리로드 전이라도 SFX{} 합성음 / 기존 Pixabay 파일로 그대로 동작
  var SFX_V57 = 'assets/audio/v57/';
  var SFX_FILES = {
    // --- v5.7 CC0 기본 전자음 10종 ---
    click: SFX_V57 + 'cc0_click.mp3',
    select: SFX_V57 + 'cc0_click.mp3',
    pick: SFX_V57 + 'cc0_pick.mp3',
    pop: SFX_V57 + 'cc0_pick.mp3',
    correct: SFX_V57 + 'cc0_correct.mp3',
    wrong: SFX_V57 + 'cc0_wrong.mp3',
    blockMiss: SFX_V57 + 'cc0_wrong.mp3',
    trafficFalse: SFX_V57 + 'cc0_wrong.mp3',
    coin: SFX_V57 + 'cc0_coin.mp3',
    goldMole: SFX_V57 + 'cc0_coin.mp3',
    bonus: SFX_V57 + 'cc0_bonus.mp3',
    gold: SFX_V57 + 'cc0_bonus.mp3',
    fanfare: SFX_V57 + 'cc0_roundclear.mp3',
    start: SFX_V57 + 'cc0_start.mp3',
    roundStart: SFX_V57 + 'cc0_start.mp3',
    bombTick: SFX_V57 + 'cc0_bombtick.mp3',
    bomb: SFX_V57 + 'cc0_explode.mp3',
    explosion: SFX_V57 + 'cc0_explode.mp3',
    // --- v5.4 Pixabay 실효과음 (유지) ---
    win: 'assets/audio/sfx/win.mp3',
    applause: 'assets/audio/sfx/applause.mp3',
    countdown: 'assets/audio/sfx/countdown.mp3',
    go: 'assets/audio/sfx/go.mp3',
    rouletteStep: 'assets/audio/sfx/roulette_step.mp3',
    rouletteWin: 'assets/audio/sfx/roulette_win.mp3',
    hammer: 'assets/audio/sfx/hammer.mp3',
    diceRoll: 'assets/audio/sfx/dice_roll.mp3',
    blockHit: 'assets/audio/sfx/block_hit.mp3',
    burgerPick: 'assets/audio/sfx/burger_pick.mp3',
    burgerDone: 'assets/audio/sfx/burger_done.mp3',
    cupShuffle: 'assets/audio/sfx/cup_shuffle.mp3',
    pencilBreak: 'assets/audio/sfx/pencil_break.mp3',
    trafficGo: 'assets/audio/sfx/traffic_go.mp3'
  };
  var BASE_VOL = 0.72;
  // v5.3: MC 멘트 70종 (tts CLI 생성 · assets/audio/v53) — @보라 대본 30줄 + 게임별 멘트 + 블럭 3색 음성
  var MC_V53 = {
    // 오프닝 · 기본
    start: '게임 시작!', open1: '자, 신영네 파티 시작합니다!', open2: '오늘 우승은 누가 가져갈까요?',
    lookphone: '폰 화면을 보세요!', count321: '셋, 둘, 하나!',
    // 문제 출제
    round_start: '라운드 시작!', round_item: '아이템전 라운드!', round_chance: '찬스 라운드!', round_final2x: '마지막 라운드! 점수 두 배! 역전 찬스!', final2x_b: '마지막 라운드, 점수 두 배 찬스입니다!',
    q1: '다음 문제 나갑니다!', q2: '이거 맞히면 분위기 확 바뀝니다!',
    timeup: '시간 종료!', timewarn: '시간 얼마 안 남았어요!', all_answered: '모두 답했습니다!', all1: '전원 완료! 다들 빠르네요!', all2: '모두 제출했습니다!',
    // 정답 · 오답
    correct: '정답입니다!', corr1: '정답입니다! 이걸 맞히네요!', corr2: '딩동댕! 속도가 장난 아니에요!',
    wrong: '땡! 아쉽습니다!', wr1: '아쉽습니다! 조금만 더 생각해 보세요!', wr2: '땡! 한 번 더 가볼까요?',
    // 분야 선택 · 보드
    pick_lowest: '꼴찌가 다음 분야를 고릅니다!', board_next: '다음 라운드로 출발!',
    // 룰렛 · 미니게임 천국
    mini_intro: '미니게임 천국!', roulette_spin: '룰렛! 돌려라!', rlt1: '룰렛 돌립니다! 행운은 누구에게?', rlt2: '멈춰라, 멈춰라! 어디에 설까요?',
    roulette_win: '룰렛 당첨! 바로 시작합니다!', mini_start: '미니게임 시작!', mstart1: '미니게임 시작! 손가락 준비하세요!', mstart2: '지금부터 진짜 승부입니다!',
    mini_win: '일등입니다! 축하합니다!',
    // 역전 · 우승 · 마무리
    comeback: '역전 기회!', come1: '역전입니다! 순위가 뒤집혔어요!', come2: '마지막에 이렇게 뒤집네요!',
    elim1: '아쉽게 탈락입니다!', elim2: '여기서 한 분이 떨어집니다!', tie: '동점입니다! 한 문제로 갈리겠네요!',
    win: '우승을 축하합니다!', fwin1: '최종 우승입니다! 오늘의 주인공이에요!', fwin2: '축하합니다! 우승 트로피는 당신 거예요!',
    closing: '오늘 파티 여기까지, 다들 수고하셨습니다!', again: '같은 멤버로 한 판 더!', again_b: '같은 멤버로 바로 재시작합니다!',
    // 콤보
    combo2: '연속 정답! 불타오릅니다!', combo3: '삼연속 정답! 무적입니다!', combo_b: '연속 정답 콤보! 불이 붙었어요!',
    // 미니게임별
    game_dice: '주사위를 굴려라!', game_block: '블록 빼내기! 같은 색 블록!', game_burger: '햄버거 쌓기! 견본 순서를 기억해라!',
    game_mugunghwa: '무궁화 꽃이 피었습니다!', game_bomb: '대폭발 삼십일!', game_pencil: '샤프심 연타!', game_zoomout: '초고속 줌아웃!',
    game_cup: '야바위! 공은 어디로?', game_traffic: '신호등 반응속도!', game_simon: '순서 기억!', game_mole: '두더지를 잡아라!',
    game_odd: '틀린 그림 찾기!', game_stop: '눈치 칠 점 영영초!', game_sound: '일초 소리 퀴즈!',
    mug1: '무궁화꽃이 피었습니다, 움직이면 탈락이에요!', mug2: '자, 멈추세요! 누가 움직였을까요?',
    bomb1: '폭탄이 넘어갑니다, 빨리 넘기세요!', bomb2: '터지기 직전이에요, 서두르세요!',
    // 블럭 빼내기 3색 음성
    block_red: '빨강!', block_green: '초록!', block_blue: '파랑!'
  };
  var MC_FILES = {};
  var MC_LABELS = {};
  (function () {
    for (var k in MC_V53) if (Object.prototype.hasOwnProperty.call(MC_V53, k)) {
      MC_FILES[k] = 'assets/audio/v53/mc_' + k + '.mp3';
      MC_LABELS[k] = MC_V53[k];
    }
  })();

  var A = {
    supported: !!AC,
    ctx: null,
    master: null,
    sfxBus: null,
    bgmBus: null,
    noiseBuf: null,
    unlocked: false,
    sfxOn: true,
    bgmOn: true,
    bgmName: null,       // 원하는 BGM 이름(꺼져 있어도 기억)
    playing: null,       // 실제 재생 중인 이름
    mode: 'off',         // 'mp3' | 'synth' | 'off'
    vol: 1.0,            // v5.2: BGM 볼륨(0~1)
    fadeTimer: 0,
    voiceOn: true,       // v5.3: MC 멘트(기본 MP3 + 가족 녹음) ON/OFF — 기본 ON
    voiceVol: 1.0,       // v5.3: MC 음성 볼륨(0~1)
    sfxVol: 1.0,         // v5.3: 효과음 볼륨(0~1)
    voiceBus: null,      // v5.3: AudioBuffer 음성 버스
    bufCache: {},        // v5.3: 즉시 재생용 AudioBuffer 캐시 (블럭 3색 음성 등)
    sfxBufCache: {},     // v5.4: Pixabay 효과음 MP3 AudioBuffer 캐시 (url -> AudioBuffer)
    sfxBufBad: {},       // v5.4: 효과음 MP3 로드 실패 표시
    sfxPreloaded: false,
    vel: null,           // MC 멘트 재생용 <audio>
    voiceCustom: {},     // key -> blob
    voiceLoading: false,
    el: null,            // <audio> 엘리먼트
    elSrc: '',
    mp3Bad: {},
    ducked: false,
    schedTimer: 0,
    nextStepAt: 0,
    step: 0,
    tension: { active: false, startAt: 0, nextAt: 0, count: 0, timer: 0, intervalMs: 500, ticks: 0, thumps: 0 }
  };

  function nowSec() { return A.ctx ? A.ctx.currentTime : 0; }
  function midi(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function ensureCtx() {
    if (!A.supported) return false;
    if (A.ctx) return true;
    try {
      A.ctx = new AC();
      A.master = A.ctx.createGain();
      A.master.gain.value = 1.0;
      A.master.connect(A.ctx.destination);
      A.sfxBus = A.ctx.createGain();
      A.sfxBus.gain.value = 1.15;      // v3: 효과음 버스 볼륨업
      A.sfxBus.connect(A.master);
      A.bgmBus = A.ctx.createGain();
      A.bgmBus.gain.value = 0.7;
      A.bgmBus.connect(A.master);
      A.voiceBus = A.ctx.createGain();
      A.voiceBus.gain.value = 1.0;
      A.voiceBus.connect(A.master);
      return true;
    } catch (e) {
      A.ctx = null;
      return false;
    }
  }

  function ensureAudioEl() {
    if (A.el) return A.el;
    try {
      A.el = new Audio();
      A.el.loop = true;
      A.el.preload = 'auto';
      A.el.volume = BASE_VOL;
      A.el.addEventListener('error', function () {
        if (A.elSrc) A.mp3Bad[A.elSrc] = true;
        // MP3 실패 → 지금 재생 중이던 이름을 신스로 폴백
        if (A.playing && A.mode === 'mp3') {
          var nm = A.playing;
          A.playing = null; A.mode = 'off';
          startSynth(nm);
        }
      });
    } catch (e) { A.el = null; }
    return A.el;
  }

  // ---------- v5.4: Pixabay 실효과음 MP3 프리로드/재생 (실패 시 기존 합성음 SFX 로 자동 폴백) ----------
  function preloadSfx() {
    if (!A.supported || !A.ctx || A.sfxPreloaded) return;
    A.sfxPreloaded = true;
    var seen = {};
    for (var k in SFX_FILES) if (Object.prototype.hasOwnProperty.call(SFX_FILES, k)) {
      var u = SFX_FILES[k];
      if (seen[u]) continue;
      seen[u] = true;
      (function (url) {
        try {
          if (typeof fetch !== 'function') { A.sfxBufBad[url] = true; return; }
          fetch(url).then(function (r) {
            if (!r || r.ok === false) throw new Error('http');
            return r.arrayBuffer();
          }).then(function (ab) {
            return new Promise(function (res, rej) {
              try { A.ctx.decodeAudioData(ab, function (buf) { res(buf); }, function (e) { rej(e); }); }
              catch (e) { rej(e); }
            });
          }).then(function (buf) {
            if (buf) A.sfxBufCache[url] = buf;
          }).catch(function () { A.sfxBufBad[url] = true; });
        } catch (e) { A.sfxBufBad[url] = true; }
      })(u);
    }
  }
  function playSfxBuffer(name) {
    var url = SFX_FILES[name];
    if (!url || !A.ctx) return false;
    var buf = A.sfxBufCache[url];
    if (!buf) return false;
    try {
      var src = A.ctx.createBufferSource();
      src.buffer = buf;
      // 볼륨은 sfxBus(1.15 × sfxVol)에서 조절 · 재생 속도는 1.0 고정
      var g = A.ctx.createGain();
      g.gain.value = 1.0;
      src.connect(g);
      g.connect(A.sfxBus || A.master || A.ctx.destination);
      src.onended = function () { try { src.disconnect(); g.disconnect(); } catch (e) {} };
      src.start(0);
      return true;
    } catch (e) { return false; }
  }

  function unlock() {
    if (!ensureCtx()) return;
    A.unlocked = true;
    preloadSfx();
    try {
      if (A.ctx.state === 'suspended' && A.ctx.resume) {
        var pr = A.ctx.resume();
        if (pr && pr.catch) pr.catch(function () {});
      }
    } catch (e) {}
    if (A.bgmOn && A.bgmName && A.playing !== A.bgmName) startBgm(A.bgmName);
    else if (A.bgmOn && A.bgmName && A.mode === 'mp3' && A.el && A.el.paused) {
      try {
        var p2 = A.el.play();
        if (p2 && p2.catch) p2.catch(function () { mp3PlayBlocked(A.bgmName, A.elSrc); });
      } catch (e2) { mp3PlayBlocked(A.bgmName, A.elSrc); }
    }
  }

  function bindUnlock() {
    if (A._bound) return;
    A._bound = true;
    var fn = function () { unlock(); };
    var evs = ['click', 'touchstart', 'keydown', 'pointerdown'];
    for (var i = 0; i < evs.length; i++) {
      try { window.addEventListener(evs[i], fn, true); } catch (e) {}
    }
  }

  // ---------- 기본 발음 ----------
  function tone(opts) {
    if (!A.ctx) return;
    var ctx = A.ctx;
    var t0 = (opts.t == null ? ctx.currentTime : opts.t);
    var f = opts.f;
    if (opts.m != null) f = midi(opts.m);
    var dur = opts.dur || 0.12;
    var vol = opts.vol == null ? 0.12 : opts.vol;
    var type = opts.type || 'sine';
    var bus = opts.bus || A.sfxBus;
    if (!bus) return;
    try {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, f), t0);
      if (opts.to != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.015, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(bus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
      osc.onended = function () { try { osc.disconnect(); g.disconnect(); } catch (e) {} };
    } catch (e) {}
  }

  function noise(opts) {
    if (!A.ctx) return;
    var ctx = A.ctx;
    try {
      if (!A.noiseBuf) {
        var len = Math.floor(ctx.sampleRate * 0.6);
        var buf = ctx.createBuffer(1, len, ctx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        A.noiseBuf = buf;
      }
      var t0 = (opts.t == null ? ctx.currentTime : opts.t);
      var dur = opts.dur || 0.25;
      var bus = opts.bus || A.sfxBus;
      if (!bus) return;
      var src = ctx.createBufferSource();
      src.buffer = A.noiseBuf;
      src.loop = true;
      var filt = ctx.createBiquadFilter();
      filt.type = opts.filter || 'lowpass';
      filt.frequency.setValueAtTime(opts.freq || 900, t0);
      if (opts.Q != null && filt.Q) filt.Q.value = opts.Q;
      if (opts.to != null) filt.frequency.exponentialRampToValueAtTime(Math.max(40, opts.to), t0 + dur);
      var g = ctx.createGain();
      var vol = opts.vol == null ? 0.1 : opts.vol;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.03, dur * 0.3));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filt); filt.connect(g); g.connect(bus);
      src.start(t0);
      src.stop(t0 + dur + 0.03);
      src.onended = function () { try { src.disconnect(); filt.disconnect(); g.disconnect(); } catch (e) {} };
    } catch (e) {}
  }

  // 드럼 발음 (신스 BGM + 효과음 공용)
  function kick(t, vol, bus) {
    tone({ f: 140, to: 45, t: t, dur: 0.16, type: 'sine', vol: vol == null ? 0.2 : vol, bus: bus || A.sfxBus });
  }
  function snare(t, vol, bus) {
    noise({ t: t, dur: 0.13, freq: 1800, vol: vol == null ? 0.12 : vol, filter: 'bandpass', Q: 0.8, bus: bus || A.sfxBus });
    tone({ f: 220, to: 160, t: t, dur: 0.08, type: 'triangle', vol: (vol == null ? 0.12 : vol) * 0.6, bus: bus || A.sfxBus });
  }
  function hat(t, vol, bus) {
    noise({ t: t, dur: 0.035, freq: 8000, vol: vol == null ? 0.05 : vol, filter: 'highpass', bus: bus || A.sfxBus });
  }

  // ---------- 효과음 ----------
  function seq(notes, type, vol, step, opt) {
    if (!A.ctx) return;
    var t = (opt && opt.t != null) ? opt.t : A.ctx.currentTime;
    var bus = (opt && opt.bus) || A.sfxBus;
    var gap = step || 0.09;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      var m = (typeof n === 'number') ? n : n[0];
      var d = (typeof n === 'number') ? gap * 1.1 : n[1];
      tone({ m: m, t: t, dur: d, type: type, vol: vol, bus: bus });
      t += (typeof n === 'number') ? gap : d;
    }
  }

  var SFX = {
    join: function () {
      seq([84, 91], 'sine', 0.16, 0.085);
    },
    start: function () {
      var t = nowSec();
      seq([72, 76, 79, 84], 'triangle', 0.2, 0.1, { t: t });
      [72, 76, 79, 84].forEach(function (m) { tone({ m: m, t: t + 0.42, dur: 0.5, type: 'triangle', vol: 0.1 }); });
      kick(t + 0.42, 0.2);
      noise({ t: t + 0.42, dur: 0.35, freq: 5000, vol: 0.05, filter: 'highpass' });
    },
    round: function () {
      var t = nowSec();
      [67, 72, 76, 79].forEach(function (m, i) { tone({ m: m, t: t + i * 0.09, dur: 0.11, type: 'triangle', vol: 0.19 }); });
    },
    correct: function () {
      var t = nowSec();
      tone({ m: 84, t: t, dur: 0.12, type: 'sine', vol: 0.22 });
      tone({ m: 88, t: t + 0.1, dur: 0.12, type: 'sine', vol: 0.22 });
      tone({ m: 91, t: t + 0.2, dur: 0.32, type: 'triangle', vol: 0.22 });
      tone({ m: 96, t: t + 0.2, dur: 0.32, type: 'sine', vol: 0.12 });
    },
    wrong: function () {
      var t = nowSec();
      tone({ f: 180, to: 100, t: t, dur: 0.36, type: 'sawtooth', vol: 0.17 });
      tone({ f: 90, to: 65, t: t + 0.05, dur: 0.34, type: 'square', vol: 0.09 });
    },
    itemFreeze: function () {
      var t = nowSec();
      [96, 91, 88, 84].forEach(function (m, i) { tone({ m: m, t: t + i * 0.045, dur: 0.1, type: 'sine', vol: 0.17 }); });
      noise({ t: t, dur: 0.22, freq: 6000, to: 2500, vol: 0.06, filter: 'highpass' });
    },
    itemFog: function () {
      var t = nowSec();
      noise({ t: t, dur: 0.42, freq: 300, to: 1200, vol: 0.13, filter: 'lowpass' });
      tone({ m: 55, to: 45, t: t, dur: 0.4, type: 'sine', vol: 0.11 });
    },
    itemDouble: function () {
      var t = nowSec();
      [84, 88, 91, 96].forEach(function (m, i) { tone({ m: m, t: t + i * 0.055, dur: 0.1, type: 'triangle', vol: 0.19 }); });
      tone({ m: 96, t: t + 0.24, dur: 0.22, type: 'sine', vol: 0.14 });
    },
    itemFifty: function () {
      var t = nowSec();
      tone({ m: 79, t: t, dur: 0.12, type: 'square', vol: 0.12 });
      tone({ m: 76, t: t + 0.13, dur: 0.16, type: 'square', vol: 0.12 });
    },
    itemShuffle: function () {
      var t = nowSec();
      for (var i = 0; i < 5; i++) {
        tone({ m: 84 - (i % 2) * 5 + i, t: t + i * 0.05, dur: 0.06, type: 'square', vol: 0.12 });
        noise({ t: t + i * 0.05, dur: 0.04, freq: 3500, vol: 0.06, filter: 'bandpass', Q: 1.2 });
      }
    },
    // v4.1: 가벼운 똑! 딱! 우드블록 — 틱당 오실레이터 1~2개만 (기존 초당 20+개 폭주 제거)
    tick: function (opt) {
      var t = nowSec();
      var n = (opt && opt.n) || 0;
      var hi = (n % 2 === 0);
      tone({ f: hi ? 1480 : 1040, to: hi ? 980 : 660, t: t, dur: 0.055, type: 'square', vol: 0.24 });
    },
    // v4.1: 틱에 곁들이는 아주 가벼운 한 박자 심장박동 (오실레이터 1개)
    thump: function () {
      var t = nowSec();
      tone({ f: 98, to: 54, t: t, dur: 0.13, type: 'sine', vol: 0.36 });
    },
    // v4.1: 룰렛 칸 이동 틱 — '띠-리-리-리-' 경쾌한 교대 사각파 (한 칸당 오실레이터 1개, 소리 크게)
    rouletteStep: function (opt) {
      if (!A.ctx) return;
      var t = nowSec();
      var n = (opt && opt.i) || 0;
      var hi = (n % 2 === 0);
      tone({ f: hi ? 1175 : 880, to: hi ? 1175 : 880, t: t, dur: 0.05, type: 'square', vol: 0.3 });
      if (n % 4 === 3) tone({ f: hi ? 1568 : 1175, t: t + 0.032, dur: 0.04, type: 'square', vol: 0.26 });
    },
    // v4.1: 룰렛 당첨 — '띠링!' 밝은 2화음 차임 + 짧은 팡파레
    rouletteWin: function () {
      if (!A.ctx) return;
      var t = nowSec();
      tone({ m: 88, t: t, dur: 0.16, type: 'sine', vol: 0.34 });
      tone({ m: 95, t: t + 0.09, dur: 0.55, type: 'sine', vol: 0.34 });
      tone({ m: 100, t: t + 0.09, dur: 0.45, type: 'triangle', vol: 0.2 });
      tone({ m: 84, t: t + 0.34, dur: 0.12, type: 'triangle', vol: 0.24 });
      tone({ m: 88, t: t + 0.44, dur: 0.12, type: 'triangle', vol: 0.24 });
      tone({ m: 91, t: t + 0.54, dur: 0.12, type: 'triangle', vol: 0.24 });
      tone({ m: 95, t: t + 0.64, dur: 0.5, type: 'triangle', vol: 0.26 });
    },
    heartbeat: function () {
      var t = nowSec();
      tone({ f: 105, to: 52, t: t, dur: 0.13, type: 'sine', vol: 0.46 });
      tone({ f: 92, to: 48, t: t + 0.16, dur: 0.13, type: 'sine', vol: 0.32 });
    },
    tensionBeep: function (opt) {
      var t = nowSec();
      var n = (opt && opt.n) || 0;
      var f = 620 + Math.min(14, n) * 55;
      tone({ f: f, to: f * 1.12, t: t, dur: 0.1, type: 'sawtooth', vol: 0.2 });
    },
    gold: function () {
      var t = nowSec();
      seq([72, 76, 79, 84, 88, 91], 'triangle', 0.19, 0.06, { t: t });
      [84, 88, 91, 96].forEach(function (m) { tone({ m: m, t: t + 0.4, dur: 0.45, type: 'triangle', vol: 0.1 }); });
      noise({ t: t + 0.38, dur: 0.4, freq: 6500, vol: 0.05, filter: 'highpass' });
    },
    win: function () {
      var t = nowSec();
      seq([72, 76, 79, 84], 'triangle', 0.22, 0.11, { t: t });
      seq([79, 84], 'triangle', 0.2, 0.1, { t: t + 0.5 });
      [72, 76, 79, 84, 88].forEach(function (m) { tone({ m: m, t: t + 0.75, dur: 0.5, type: 'triangle', vol: 0.12 }); });
      [84, 88, 91, 96].forEach(function (m, i) { tone({ m: m, t: t + 1.3 + i * 0.12, dur: 0.28, type: 'sine', vol: 0.17 }); });
      tone({ m: 96, t: t + 1.85, dur: 0.9, type: 'triangle', vol: 0.15 });
      [84, 88, 91, 96].forEach(function (m) { tone({ m: m, t: t + 1.85, dur: 0.9, type: 'sine', vol: 0.08 }); });
      noise({ t: t + 1.82, dur: 0.8, freq: 7000, vol: 0.07, filter: 'highpass' });
      kick(t, 0.22); kick(t + 0.5, 0.2); kick(t + 0.75, 0.24); kick(t + 1.85, 0.26);
    },
    pick: function () {
      seq([79, 84], 'triangle', 0.18, 0.08);
    },
    select: function () {
      tone({ m: 84, t: nowSec(), dur: 0.07, type: 'triangle', vol: 0.16 });
    },
    bonus: function () {
      var t = nowSec();
      seq([84, 88, 91, 96], 'triangle', 0.2, 0.075, { t: t });
      tone({ m: 96, t: t + 0.32, dur: 0.35, type: 'sine', vol: 0.16 });
    },
    stopGo: function () {
      var t = nowSec();
      tone({ f: 660, t: t, dur: 0.1, type: 'square', vol: 0.2 });
      tone({ f: 990, t: t + 0.12, dur: 0.22, type: 'square', vol: 0.2 });
    },
    roulette: function () {
      var t = nowSec();
      for (var i = 0; i < 16; i++) {
        tone({ f: 900 - i * 25, t: t + i * 0.16, dur: 0.035, type: 'square', vol: 0.12 - i * 0.004 });
      }
    },
    // ---------------- v5.1 미니게임 전용 효과음 ----------------
    // 뿅망치 퐁! (일반 두더지 +10)
    hammer: function () {
      var t = nowSec();
      tone({ f: 620, to: 150, t: t, dur: 0.14, type: 'sine', vol: 0.34 });
      tone({ f: 930, to: 320, t: t, dur: 0.07, type: 'triangle', vol: 0.18 });
      noise({ t: t, dur: 0.06, freq: 2200, vol: 0.08, filter: 'bandpass', Q: 1.4 });
    },
    // 황금 두더지 띠링! (+20)
    goldMole: function () {
      var t = nowSec();
      tone({ m: 96, t: t, dur: 0.13, type: 'sine', vol: 0.3 });
      tone({ m: 103, t: t + 0.07, dur: 0.3, type: 'sine', vol: 0.28 });
      tone({ m: 108, t: t + 0.07, dur: 0.24, type: 'triangle', vol: 0.14 });
      noise({ t: t + 0.04, dur: 0.22, freq: 7000, vol: 0.045, filter: 'highpass' });
    },
    // 폭탄 펑! (−10)
    bomb: function () {
      var t = nowSec();
      noise({ t: t, dur: 0.34, freq: 900, to: 120, vol: 0.32, filter: 'lowpass' });
      tone({ f: 140, to: 42, t: t, dur: 0.36, type: 'sawtooth', vol: 0.22 });
      kick(t, 0.26);
    },
    // 신호등 삐—! (초록불)
    trafficGo: function () {
      var t = nowSec();
      tone({ f: 880, to: 880, t: t, dur: 0.42, type: 'square', vol: 0.24 });
      tone({ f: 1320, to: 1320, t: t, dur: 0.42, type: 'triangle', vol: 0.12 });
    },
    // 신호등 빨간불 대기 틱 (짧은 낮은 삑)
    trafficRed: function () {
      var t = nowSec();
      tone({ f: 330, to: 330, t: t, dur: 0.08, type: 'square', vol: 0.12 });
    },
    // 사이먼 4음계 — 도(C5)·미(E5)·솔(G5)·도↑(C6)
    simon0: function () { tone2(72, 'sine'); },
    simon1: function () { tone2(76, 'sine'); },
    simon2: function () { tone2(79, 'sine'); },
    simon3: function () { tone2(84, 'sine'); },
    // 다른 그림 찾기: 정답 카드 톡!
    oddRight: function () {
      var t = nowSec();
      tone({ m: 88, t: t, dur: 0.09, type: 'triangle', vol: 0.22 });
      tone({ m: 93, t: t + 0.06, dur: 0.16, type: 'sine', vol: 0.2 });
    },
    // 콤보(연타) 상승 블립
    combo: function (opt) {
      var t = nowSec();
      var n = Math.min(8, (opt && opt.n) || 0);
      var f = 660 * Math.pow(1.09, n);
      tone({ f: f, to: f * 1.3, t: t, dur: 0.07, type: 'triangle', vol: 0.2 });
    },
    // ---------------- v5.2: 파티 사운드 대개편 ----------------
    // 카운트다운 '삐-' (3·2·1)
    countdown: function (opt) {
      var t = nowSec();
      var n = (opt && opt.n) || 3;
      var f = n <= 1 ? 990 : 660;
      tone({ f: f, t: t, dur: 0.16, type: 'square', vol: 0.24 });
      tone({ f: f * 2, t: t, dur: 0.1, type: 'sine', vol: 0.1 });
    },
    // 출발 '뿌-!' (GO)
    go: function () {
      var t = nowSec();
      tone({ f: 880, to: 1760, t: t, dur: 0.3, type: 'square', vol: 0.26 });
      tone({ f: 1320, t: t, dur: 0.25, type: 'triangle', vol: 0.14 });
      noise({ t: t, dur: 0.25, freq: 6000, to: 9000, vol: 0.06, filter: 'highpass' });
    },
    // 콤보 상승음 (연속 정답)
    comboUp: function (opt) {
      var t = nowSec();
      var n = Math.min(10, (opt && opt.n) || 1);
      var base = 72 + Math.min(12, n * 2);
      tone({ m: base, t: t, dur: 0.09, type: 'triangle', vol: 0.22 });
      tone({ m: base + 4, t: t + 0.07, dur: 0.12, type: 'sine', vol: 0.2 });
      tone({ m: base + 7, t: t + 0.14, dur: 0.2, type: 'triangle', vol: 0.18 });
    },
    // 버튼 타격음 (오락실 버튼 '튼!')
    hit: function (opt) {
      var t = nowSec();
      var f = (opt && opt.f) || 520;
      tone({ f: f, to: f * 0.45, t: t, dur: 0.07, type: 'square', vol: 0.2 });
      noise({ t: t, dur: 0.04, freq: 3000, vol: 0.06, filter: 'bandpass', Q: 1.2 });
    },
    // 짧은 팡파레 (정답·1등)
    fanfare: function () {
      var t = nowSec();
      [72, 76, 79, 84].forEach(function (m, i) { tone({ m: m, t: t + i * 0.075, dur: 0.14, type: 'triangle', vol: 0.24 }); });
      [76, 79, 84, 88].forEach(function (m) { tone({ m: m, t: t + 0.32, dur: 0.5, type: 'triangle', vol: 0.13 }); });
      noise({ t: t + 0.3, dur: 0.5, freq: 7000, vol: 0.05, filter: 'highpass' });
      kick(t + 0.32, 0.22);
    },
    // 환호·박수 (노이즈 버스트 여러 겹)
    applause: function () {
      var t = nowSec();
      for (var i = 0; i < 9; i++) {
        noise({ t: t + i * 0.055 + Math.random() * 0.02, dur: 0.12, freq: 1400 + Math.random() * 1600, vol: 0.09, filter: 'bandpass', Q: 0.7 });
      }
      noise({ t: t, dur: 0.9, freq: 2600, vol: 0.05, filter: 'bandpass', Q: 0.5 });
    },
    // 폭발 '펑!' (31 게임)
    explosion: function () {
      var t = nowSec();
      noise({ t: t, dur: 0.7, freq: 1200, to: 60, vol: 0.42, filter: 'lowpass' });
      tone({ f: 160, to: 32, t: t, dur: 0.7, type: 'sawtooth', vol: 0.3 });
      kick(t, 0.35); kick(t + 0.06, 0.25);
    },
    // 띠용 오답 응징음
    buzz: function () {
      var t = nowSec();
      tone({ f: 150, to: 80, t: t, dur: 0.42, type: 'sawtooth', vol: 0.2 });
      tone({ f: 110, to: 70, t: t + 0.08, dur: 0.3, type: 'square', vol: 0.1 });
    },
    coin: function () {
      var t = nowSec();
      tone({ m: 88, t: t, dur: 0.08, type: 'square', vol: 0.2 });
      tone({ m: 95, t: t + 0.08, dur: 0.28, type: 'square', vol: 0.18 });
    },
    whoosh: function () {
      var t = nowSec();
      noise({ t: t, dur: 0.22, freq: 400, to: 4200, vol: 0.1, filter: 'bandpass', Q: 0.8 });
    },
    pop: function () {
      var t = nowSec();
      tone({ f: 760, to: 300, t: t, dur: 0.08, type: 'sine', vol: 0.22 });
    },
    // ---- 1초 소리 퀴즈 전용 효과음 (sound1s) ----
    sound_phone: function () {
      var t = nowSec();
      for (var i = 0; i < 2; i++) {
        var s = t + i * 0.5;
        for (var k = 0; k < 10; k++) tone({ f: (k % 2 ? 1180 : 1040), t: s + k * 0.035, dur: 0.03, type: 'square', vol: 0.2 });
      }
    },
    sound_siren: function () {
      var t = nowSec();
      for (var i = 0; i < 4; i++) tone({ f: i % 2 ? 640 : 980, to: i % 2 ? 980 : 640, t: t + i * 0.22, dur: 0.22, type: 'sawtooth', vol: 0.2 });
    },
    sound_horn: function () {
      var t = nowSec();
      tone({ f: 392, t: t, dur: 0.55, type: 'square', vol: 0.22 });
      tone({ f: 494, t: t, dur: 0.55, type: 'sawtooth', vol: 0.14 });
    },
    sound_heartbeat: function () {
      var t = nowSec();
      tone({ f: 80, to: 45, t: t, dur: 0.16, type: 'sine', vol: 0.5 });
      tone({ f: 70, to: 40, t: t + 0.2, dur: 0.16, type: 'sine', vol: 0.36 });
      tone({ f: 80, to: 45, t: t + 0.62, dur: 0.16, type: 'sine', vol: 0.46 });
      tone({ f: 70, to: 40, t: t + 0.82, dur: 0.16, type: 'sine', vol: 0.32 });
    },
    sound_thunder: function () {
      var t = nowSec();
      noise({ t: t, dur: 0.9, freq: 600, to: 70, vol: 0.4, filter: 'lowpass' });
      tone({ f: 70, to: 30, t: t, dur: 0.8, type: 'sawtooth', vol: 0.22 });
    },
    sound_rain: function () {
      var t = nowSec();
      noise({ t: t, dur: 1.0, freq: 4200, vol: 0.2, filter: 'bandpass', Q: 0.5 });
      noise({ t: t, dur: 1.0, freq: 1800, vol: 0.12, filter: 'lowpass' });
    },
    sound_bell: function () {
      var t = nowSec();
      for (var i = 0; i < 3; i++) { tone({ f: 1046, t: t + i * 0.32, dur: 0.5, type: 'sine', vol: 0.26 }); tone({ f: 1568, t: t + i * 0.32, dur: 0.3, type: 'triangle', vol: 0.1 }); }
    },
    sound_alarm: function () {
      var t = nowSec();
      for (var i = 0; i < 8; i++) tone({ f: 880, t: t + i * 0.12, dur: 0.06, type: 'square', vol: 0.18 });
    },
    sound_robot: function () {
      var t = nowSec();
      for (var i = 0; i < 6; i++) tone({ f: 220 + (i % 3) * 340, to: 180 + (i % 3) * 420, t: t + i * 0.13, dur: 0.11, type: 'sawtooth', vol: 0.18 });
    },
    sound_beep: function () {
      var t = nowSec();
      tone({ f: 1800, t: t, dur: 0.14, type: 'square', vol: 0.2 });
      tone({ f: 1800, t: t + 0.28, dur: 0.14, type: 'square', vol: 0.2 });
      tone({ f: 2400, t: t + 0.56, dur: 0.3, type: 'square', vol: 0.16 });
    },
    sound_drop: function () {
      var t = nowSec();
      for (var i = 0; i < 3; i++) tone({ f: 1200 - i * 200, to: 2400, t: t + i * 0.26, dur: 0.14, type: 'sine', vol: 0.28 });
    },
    sound_firework: function () {
      var t = nowSec();
      tone({ f: 1200, to: 200, t: t, dur: 0.2, type: 'sine', vol: 0.16 });
      noise({ t: t + 0.12, dur: 0.75, freq: 2000, to: 200, vol: 0.32, filter: 'lowpass' });
      for (var i = 0; i < 5; i++) noise({ t: t + 0.3 + i * 0.09, dur: 0.05, freq: 5000, vol: 0.1, filter: 'highpass' });
    },
    // ================= v5.3: 미니게임 액션별 구별되는 효과음 =================
    click: function () { var t = nowSec(); tone({ f: 880, to: 660, t: t, dur: 0.045, type: 'triangle', vol: 0.18 }); },
    // 🎲 주사위 굴리기 / 착지
    diceRoll: function () {
      var t = nowSec();
      for (var i = 0; i < 6; i++) {
        noise({ t: t + i * 0.07, dur: 0.05, freq: 2600 + i * 300, vol: 0.16, filter: 'bandpass', Q: 2.2 });
        tone({ f: 360 + i * 70, to: 220, t: t + i * 0.07, dur: 0.04, type: 'square', vol: 0.08 });
      }
    },
    diceLand: function () {
      var t = nowSec();
      tone({ f: 420, to: 140, t: t, dur: 0.1, type: 'triangle', vol: 0.28 });
      noise({ t: t, dur: 0.06, freq: 1800, vol: 0.14, filter: 'bandpass', Q: 1.5 });
      tone({ f: 700, to: 300, t: t + 0.07, dur: 0.07, type: 'square', vol: 0.14 });
    },
    diceGood: function () { var t = nowSec(); tone({ m: 88, t: t, dur: 0.1, type: 'triangle', vol: 0.26 }); tone({ m: 95, t: t + 0.07, dur: 0.26, type: 'sine', vol: 0.24 }); },
    diceBad: function () { var t = nowSec(); tone({ f: 220, to: 120, t: t, dur: 0.22, type: 'sawtooth', vol: 0.18 }); },
    // 🧱 블럭 빼내기
    blockHit: function (opt) {
      var t = nowSec();
      var c = (opt && opt.c) || 0;
      var f = [300, 420, 560][c] || 420;
      tone({ f: f, to: f * 0.55, t: t, dur: 0.07, type: 'square', vol: 0.2 });
      noise({ t: t, dur: 0.045, freq: 2400 + c * 500, vol: 0.09, filter: 'bandpass', Q: 1.4 });
    },
    blockMiss: function () { var t = nowSec(); tone({ f: 180, to: 90, t: t, dur: 0.18, type: 'sawtooth', vol: 0.17 }); },
    // 🍔 햄버거 쌓기
    burgerShow: function () { var t = nowSec(); [72, 76, 79].forEach(function (m, i) { tone({ m: m, t: t + i * 0.08, dur: 0.14, type: 'triangle', vol: 0.2 }); }); },
    burgerPick: function () { var t = nowSec(); tone({ f: 560, to: 760, t: t, dur: 0.06, type: 'triangle', vol: 0.2 }); },
    burgerDone: function () { var t = nowSec(); [76, 79, 84, 88].forEach(function (m, i) { tone({ m: m, t: t + i * 0.06, dur: 0.16, type: 'triangle', vol: 0.22 }); }); noise({ t: t + 0.2, dur: 0.25, freq: 6000, vol: 0.05, filter: 'highpass' }); },
    burgerFail: function () { var t = nowSec(); tone({ f: 200, to: 110, t: t, dur: 0.26, type: 'square', vol: 0.16 }); },
    // 🌺 무궁화 탈출
    mugAway: function () { var t = nowSec(); tone({ m: 79, t: t, dur: 0.08, type: 'triangle', vol: 0.2 }); tone({ m: 84, t: t + 0.08, dur: 0.12, type: 'triangle', vol: 0.22 }); },
    mugTurn: function () { var t = nowSec(); tone({ f: 660, to: 440, t: t, dur: 0.12, type: 'square', vol: 0.22 }); tone({ f: 440, t: t + 0.13, dur: 0.1, type: 'square', vol: 0.16 }); },
    mugCatch: function () { var t = nowSec(); noise({ t: t, dur: 0.3, freq: 700, to: 100, vol: 0.3, filter: 'lowpass' }); tone({ f: 160, to: 60, t: t, dur: 0.35, type: 'sawtooth', vol: 0.24 }); },
    // 💣 대폭발 31
    bombTick: function (opt) {
      var t = nowSec(); var n = (opt && opt.n) || 0;
      var f = 1200 + Math.min(8, n) * 120;
      tone({ f: f, to: f * 0.8, t: t, dur: 0.035, type: 'square', vol: 0.26 });
    },
    c31Pass: function () { var t = nowSec(); tone({ f: 520, to: 700, t: t, dur: 0.08, type: 'triangle', vol: 0.2 }); noise({ t: t, dur: 0.05, freq: 2400, vol: 0.07, filter: 'highpass' }); },
    // ✏️ 샤프심 연타
    pencilTap: function (opt) {
      var t = nowSec(); var n = (opt && opt.n) || 0;
      var f = 900 + (n % 6) * 110;
      tone({ f: f, to: f * 0.7, t: t, dur: 0.03, type: 'square', vol: 0.2 });
      noise({ t: t, dur: 0.025, freq: 4200, vol: 0.1, filter: 'highpass' });
    },
    pencilBreak: function () { var t = nowSec(); noise({ t: t, dur: 0.12, freq: 3200, to: 600, vol: 0.26, filter: 'bandpass', Q: 1.2 }); tone({ f: 700, to: 180, t: t, dur: 0.14, type: 'sawtooth', vol: 0.18 }); },
    // ⚡ 신호등 반응속도
    trafficReady: function (opt) { var t = nowSec(); var n = (opt && opt.n) || 0; tone({ f: 440, t: t, dur: 0.09, type: 'square', vol: 0.16 + Math.min(4, n) * 0.02 }); },
    trafficFalse: function () { var t = nowSec(); tone({ f: 240, to: 110, t: t, dur: 0.34, type: 'sawtooth', vol: 0.22 }); noise({ t: t, dur: 0.2, freq: 600, vol: 0.16, filter: 'lowpass' }); },
    // 🥤 야바위 컵
    cupShuffle: function (opt) { var t = nowSec(); var d = (opt && opt.d) || 0; noise({ t: t, dur: 0.26, freq: 700 + (d % 3) * 260, to: 2400, vol: 0.13, filter: 'bandpass', Q: 1.1 }); tone({ f: 300 + (d % 4) * 60, to: 520, t: t, dur: 0.2, type: 'triangle', vol: 0.1 }); },
    cupReveal: function () { var t = nowSec(); [84, 88, 91, 96].forEach(function (m, i) { tone({ m: m, t: t + i * 0.045, dur: 0.1, type: 'sine', vol: 0.18 }); }); },
    cupWin: function () { var t = nowSec(); [84, 88, 91, 96, 100].forEach(function (m, i) { tone({ m: m, t: t + i * 0.06, dur: 0.14, type: 'triangle', vol: 0.22 }); }); },
    cupLose: function () { var t = nowSec(); tone({ f: 260, to: 140, t: t, dur: 0.3, type: 'square', vol: 0.17 }); },
    // ⏱ 눈치 스톱
    stopTick: function () { var t = nowSec(); tone({ f: 1500, to: 1200, t: t, dur: 0.025, type: 'square', vol: 0.14 }); },
    stopHit: function () { var t = nowSec(); tone({ m: 88, t: t, dur: 0.1, type: 'sine', vol: 0.26 }); tone({ m: 93, t: t + 0.08, dur: 0.26, type: 'triangle', vol: 0.2 }); },
    // 🔍 초고속 줌아웃
    zoomOut: function () { var t = nowSec(); tone({ f: 1400, to: 420, t: t, dur: 0.5, type: 'sine', vol: 0.14 }); noise({ t: t, dur: 0.45, freq: 4200, to: 500, vol: 0.08, filter: 'bandpass', Q: 0.8 }); },
    zoomAnswer: function () { var t = nowSec(); tone({ f: 620, to: 920, t: t, dur: 0.12, type: 'triangle', vol: 0.2 }); },
    // 🔥 콤보 불꽃 · 최종 라운드 팡파레 · 라운드 시작 · 시간 종료
    comboFlame: function (opt) {
      var t = nowSec(); var n = (opt && opt.n) || 2;
      noise({ t: t, dur: 0.24, freq: 600, to: 5200, vol: 0.12, filter: 'bandpass', Q: 0.8 });
      [72, 76, 79, 84].forEach(function (m, i) { tone({ m: m + Math.min(5, n), t: t + i * 0.055, dur: 0.16, type: 'triangle', vol: 0.22 }); });
    },
    finalBanner: function () {
      var t = nowSec();
      [67, 72, 76, 79, 84].forEach(function (m, i) { tone({ m: m, t: t + i * 0.075, dur: 0.2, type: 'triangle', vol: 0.24 }); });
      [72, 79, 84, 91].forEach(function (m) { tone({ m: m, t: t + 0.42, dur: 0.6, type: 'sawtooth', vol: 0.1 }); tone({ m: m, t: t + 0.42, dur: 0.6, type: 'triangle', vol: 0.16 }); });
      kick(t + 0.42, 0.28); kick(t + 0.42, 0.2);
      noise({ t: t + 0.42, dur: 0.6, freq: 6500, vol: 0.06, filter: 'highpass' });
    },
    roundStart: function () { var t = nowSec(); [76, 79, 84].forEach(function (m, i) { tone({ m: m, t: t + i * 0.07, dur: 0.14, type: 'triangle', vol: 0.2 }); }); },
    timeUp: function () { var t = nowSec(); tone({ f: 330, t: t, dur: 0.2, type: 'square', vol: 0.24 }); tone({ f: 247, t: t + 0.22, dur: 0.34, type: 'square', vol: 0.24 }); },
    // ================= v5.4: 신규 5종 · 숨은 그림 찾기 전용 효과음 =================
    // 🎨 스트룹 색깔 속이기 — 콤보마다 피치가 올라가는 톡 · 오답 부저
    stroopTap: function (opt) {
      var t = nowSec(); var n = Math.min(12, (opt && opt.n) || 1);
      var f = 460 * Math.pow(1.06, n);
      tone({ f: f, to: f * 1.25, t: t, dur: 0.055, type: 'triangle', vol: 0.2 });
      tone({ f: f * 2, t: t, dur: 0.04, type: 'square', vol: 0.06 });
    },
    stroopWrong: function () { var t = nowSec(); tone({ f: 200, to: 95, t: t, dur: 0.22, type: 'sawtooth', vol: 0.18 }); },
    // 🃏 하이로우 — UP(상승) / DOWN(하강) 선택음 · 정답 · 오답
    hilowUp: function () { var t = nowSec(); tone({ m: 72, t: t, dur: 0.06, type: 'square', vol: 0.16 }); tone({ m: 79, t: t + 0.05, dur: 0.09, type: 'square', vol: 0.16 }); },
    hilowDown: function () { var t = nowSec(); tone({ m: 79, t: t, dur: 0.06, type: 'square', vol: 0.16 }); tone({ m: 72, t: t + 0.05, dur: 0.09, type: 'square', vol: 0.16 }); },
    hilowGood: function (opt) {
      var t = nowSec(); var n = Math.min(10, (opt && opt.n) || 1);
      var base = 72 + Math.min(12, (n - 1) * 2);
      tone({ m: base, t: t, dur: 0.08, type: 'triangle', vol: 0.22 });
      tone({ m: base + 7, t: t + 0.06, dur: 0.14, type: 'sine', vol: 0.2 });
    },
    hilowBad: function () { var t = nowSec(); tone({ f: 240, to: 130, t: t, dur: 0.16, type: 'square', vol: 0.15 }); },
    // 🔢 1→12 숫자 터치 — 순서마다 상승 피치 · 완료 팡
    numTap: function (opt) {
      var t = nowSec(); var n = Math.min(12, (opt && opt.n) || 1);
      var f = 380 + n * 38;
      tone({ f: f, to: f * 1.2, t: t, dur: 0.045, type: 'triangle', vol: 0.2 });
      noise({ t: t, dur: 0.02, freq: 3600, vol: 0.05, filter: 'highpass' });
    },
    numBad: function () { var t = nowSec(); tone({ f: 150, to: 110, t: t, dur: 0.13, type: 'square', vol: 0.16 }); },
    numDone: function () { var t = nowSec(); [72, 76, 79, 84, 88].forEach(function (m, i) { tone({ m: m, t: t + i * 0.055, dur: 0.15, type: 'triangle', vol: 0.24 }); }); noise({ t: t + 0.2, dur: 0.25, freq: 6500, vol: 0.05, filter: 'highpass' }); },
    // ⚖️ 초고속 대소 비교
    cmpGood: function (opt) {
      var t = nowSec(); var n = Math.min(10, (opt && opt.n) || 1);
      var base = 74 + Math.min(12, (n - 1) * 2);
      tone({ m: base, t: t, dur: 0.06, type: 'square', vol: 0.15 });
      tone({ m: base + 5, t: t + 0.045, dur: 0.12, type: 'triangle', vol: 0.2 });
    },
    cmpBad: function () { var t = nowSec(); tone({ f: 210, to: 120, t: t, dur: 0.18, type: 'sawtooth', vol: 0.16 }); },
    // 🎴 짝 맞추기 — 카드 뒤집기 / 짝 성공 / 짝 실패
    cardFlip: function () { var t = nowSec(); noise({ t: t, dur: 0.06, freq: 2400, to: 5200, vol: 0.14, filter: 'bandpass', Q: 1.2 }); tone({ f: 620, to: 380, t: t, dur: 0.05, type: 'triangle', vol: 0.16 }); },
    cardMatch: function (opt) {
      var t = nowSec(); var n = Math.min(6, (opt && opt.n) || 1);
      var base = 84 + (n - 1) * 2;
      tone({ m: base, t: t, dur: 0.1, type: 'triangle', vol: 0.24 });
      tone({ m: base + 5, t: t + 0.09, dur: 0.22, type: 'sine', vol: 0.22 });
    },
    cardMiss: function () { var t = nowSec(); tone({ f: 300, to: 200, t: t, dur: 0.09, type: 'square', vol: 0.14 }); tone({ f: 240, to: 170, t: t + 0.11, dur: 0.1, type: 'square', vol: 0.13 }); },
    // 🔎 숨은 그림 찾기 — 발견 반짝임(콤보 피치 상승) · 오답
    hiddenFound: function (opt) {
      var t = nowSec(); var n = Math.min(8, (opt && opt.n) || 1);
      var k = Math.min(8, (n - 1) * 2);
      var notes = [96 + k, 100 + k, 103 + k];
      notes.forEach(function (m, i) { tone({ m: m, t: t + i * 0.05, dur: 0.12, type: 'sine', vol: 0.22 }); });
      noise({ t: t, dur: 0.28, freq: 7000, vol: 0.06, filter: 'highpass' });
      tone({ m: notes[0] - 12, t: t, dur: 0.16, type: 'triangle', vol: 0.14 });
    },
    hiddenMiss: function () { var t = nowSec(); tone({ f: 230, to: 140, t: t, dur: 0.2, type: 'square', vol: 0.16 }); noise({ t: t, dur: 0.08, freq: 900, vol: 0.08, filter: 'lowpass' }); },
    // 🎉 콤보 팡파레 (3콤보 이상 강조)
    comboFanfare: function (opt) {
      var t = nowSec(); var n = Math.min(12, (opt && opt.n) || 3);
      var base = 76 + Math.min(6, n);
      [base, base + 4, base + 7, base + 12].forEach(function (m, i) { tone({ m: m, t: t + i * 0.05, dur: 0.14, type: 'triangle', vol: 0.22 }); });
      kick(t + 0.16, 0.18);
    }
  };
  // v5.4: 짧은 간격으로 겹쳐 재생되면 깨지는 효과음은 최소 간격(ms)을 둔다 — 예: 야바위 컵 섞기
  var SFX_COOLDOWN = { cupShuffle: 170 };
  var sfxLastAt = {};
  function sfxThrottled(name) {
    var cd = SFX_COOLDOWN[name] || 0;
    if (!cd) return false;
    var tn = Date.now();
    if (sfxLastAt[name] && tn - sfxLastAt[name] < cd) return true;
    sfxLastAt[name] = tn;
    return false;
  }
  // v5.1: 사이먼 4음계 도움 함수 (midi → 주파수, 살짝 긴 여운)
  function tone2(midi, type) {
    if (!A.ctx) return;
    var t = nowSec();
    var f = 440 * Math.pow(2, (midi - 69) / 12);
    tone({ f: f, t: t, dur: 0.42, type: type || 'sine', vol: 0.3 });
    tone({ f: f * 2, t: t, dur: 0.22, type: 'triangle', vol: 0.08 });
  }

  // ---------- 풍성한 신스 BGM (MP3 폴백 · ES5) ----------
  // 각 곡: bpm, steps(8분음표 기준), chords: 코드 진행 [[루트midi, [3음반음? ...]]...] 을 직접 패턴으로 전개
  //  mel(주선율) / arp(벨 아르페지오) / bass / kick / snare / hat: [ [step, midi?, durSteps?] ... ]
  var SONGS = {
    lobby: {
      bpm: 120, steps: 32,
      mel: [[0, 72], [2, 76], [4, 79], [6, 84], [8, 79], [10, 76], [12, 74], [14, 76],
            [16, 72], [18, 76], [20, 79], [22, 81], [24, 84], [26, 81], [28, 79], [30, 76]],
      arp: [[1, 79], [3, 84], [5, 88], [7, 84], [9, 81], [11, 84], [13, 88], [15, 81],
            [17, 84], [19, 88], [21, 91], [23, 88], [25, 84], [27, 88], [29, 91], [31, 88]],
      bass: [[0, 48], [2, 48], [4, 55], [6, 48], [8, 45], [10, 45], [12, 52], [14, 45],
             [16, 41], [18, 41], [20, 48], [22, 41], [24, 43], [26, 43], [28, 50], [30, 55]],
      kick: [0, 8, 16, 24],
      snare: [4, 12, 20, 28],
      hat: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30]
    },
    board: {
      bpm: 112, steps: 32,
      mel: [[0, 67], [2, 67], [4, 72], [6, 67], [8, 71], [10, 71], [12, 74], [14, 71],
            [16, 69], [18, 69], [20, 72], [22, 69], [24, 74], [26, 76], [28, 79], [30, 76]],
      arp: [[2, 76], [6, 79], [10, 79], [14, 83], [18, 76], [22, 79], [26, 81], [30, 83]],
      bass: [[0, 48], [4, 48], [8, 43], [12, 43], [16, 45], [20, 45], [24, 50], [28, 55]],
      kick: [0, 8, 16, 24],
      snare: [4, 12, 20, 28],
      hat: [2, 6, 10, 14, 18, 22, 26, 30]
    },
    question: {
      bpm: 100, steps: 16,
      mel: [[0, 69], [4, 72], [8, 76], [12, 72]],
      arp: [[1, 76], [3, 69], [5, 72], [7, 69], [9, 72], [11, 69], [13, 76], [15, 72]],
      bass: [[0, 45], [2, 45], [4, 52], [6, 45], [8, 48], [10, 48], [12, 55], [14, 52]],
      kick: [0, 8],
      snare: [4, 12],
      hat: [2, 6, 10, 14]
    },
    tense: {
      bpm: 150, steps: 16,
      mel: [[0, 76], [2, 79], [4, 81], [6, 84], [8, 76], [10, 79], [12, 84], [14, 88]],
      arp: [[1, 88], [3, 84], [5, 88], [7, 84], [9, 88], [11, 84], [13, 88], [15, 91]],
      bass: [[0, 45], [1, 57], [2, 45], [3, 57], [4, 45], [5, 57], [6, 45], [7, 57],
             [8, 48], [9, 60], [10, 48], [11, 60], [12, 52], [13, 64], [14, 52], [15, 64]],
      kick: [0, 4, 8, 12],
      snare: [2, 6, 10, 14],
      hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
    },
    result: {
      bpm: 122, steps: 32,
      mel: [[0, 72], [2, 74], [4, 76], [6, 77], [8, 79], [10, 81], [12, 83], [14, 84],
            [16, 84], [18, 81], [20, 79], [22, 76], [24, 79], [26, 84], [28, 88], [30, 84]],
      arp: [[1, 84], [3, 88], [5, 91], [7, 88], [9, 84], [11, 88], [13, 91], [15, 96],
            [17, 84], [19, 88], [21, 91], [23, 88], [25, 84], [27, 88], [29, 91], [31, 96]],
      bass: [[0, 48], [4, 48], [8, 41], [12, 43], [16, 48], [20, 45], [24, 41], [28, 43]],
      kick: [0, 8, 16, 24],
      snare: [4, 12, 20, 28],
      hat: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30]
    },
    // v5: Web Audio 합성 멀티 패턴 BGM 3종 — MP3 2트랙과는 다른 멜로디·코드·리듬
    // ① 업비트 아케이드 (빠르고 경쾌한 칩튠 풍, C–G–Am–F)
    arcade: {
      bpm: 156, steps: 32,
      mel: [[0, 76], [1, 79], [2, 84], [4, 83], [6, 79], [8, 74], [9, 79], [10, 83], [12, 86], [14, 83],
            [16, 81], [17, 84], [18, 88], [20, 86], [22, 84], [24, 81], [26, 77], [28, 81], [30, 84]],
      arp: [[0, 88], [2, 84], [3, 91], [6, 86], [8, 83], [10, 86], [12, 91], [15, 88],
            [16, 93], [18, 88], [19, 96], [22, 91], [24, 89], [26, 93], [28, 96], [30, 93]],
      bass: [[0, 48], [2, 48], [4, 55], [6, 48], [8, 43], [10, 43], [12, 50], [14, 43],
             [16, 45], [18, 45], [20, 52], [22, 45], [24, 41], [26, 41], [28, 48], [30, 53]],
      kick: [0, 4, 8, 12, 16, 20, 24, 28],
      snare: [4, 12, 20, 28],
      hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31]
    },
    // ② 긴장 퀴즈 쇼 (A단조 · 쫄깃한 스타카토 아르페지오와 박수 리듬)
    quizshow: {
      bpm: 126, steps: 32,
      mel: [[0, 69], [2, 72], [4, 76], [6, 74], [8, 72], [10, 69], [12, 68], [14, 71],
            [16, 69], [18, 72], [20, 77], [22, 76], [24, 74], [26, 72], [28, 71], [30, 68]],
      arp: [[0, 81], [1, 76], [2, 81], [3, 76], [4, 84], [5, 81], [6, 84], [7, 81],
            [8, 76], [9, 79], [10, 76], [11, 79], [12, 83], [13, 79], [14, 83], [15, 79],
            [16, 81], [17, 76], [18, 81], [19, 76], [20, 86], [21, 81], [22, 86], [23, 81],
            [24, 77], [25, 81], [26, 77], [27, 81], [28, 84], [29, 79], [30, 84], [31, 79]],
      bass: [[0, 45], [4, 45], [8, 40], [12, 40], [16, 45], [20, 52], [24, 41], [28, 48]],
      kick: [0, 6, 8, 16, 22, 24],
      snare: [4, 12, 20, 28],
      hat: [2, 3, 10, 11, 18, 19, 26, 27]
    },
    // ③ 펑키 파티 (E7–A7–D7–B7 · 싱커페이션 베이스 + 펑키 기타 스트럼)
    funkparty: {
      bpm: 114, steps: 32,
      mel: [[0, 64], [1, 68], [2, 71], [4, 74], [6, 71], [8, 69], [10, 73], [12, 76], [14, 73],
            [16, 66], [18, 69], [20, 72], [22, 74], [24, 71], [25, 75], [26, 78], [28, 83], [30, 78]],
      arp: [[3, 76], [5, 80], [7, 76], [9, 81], [11, 76], [13, 84], [15, 81], [17, 78], [19, 81], [21, 82], [23, 86], [25, 88], [27, 83], [29, 86], [31, 90]],
      bass: [[0, 40], [2, 52], [3, 40], [5, 43], [7, 52], [8, 45], [10, 57], [11, 45], [13, 49], [15, 57],
             [16, 50], [18, 62], [19, 50], [21, 54], [23, 62], [24, 47], [26, 59], [27, 51], [29, 54], [31, 59]],
      kick: [0, 3, 8, 11, 16, 19, 24, 27],
      snare: [4, 12, 20, 28],
      hat: [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14, 16, 17, 18, 20, 21, 22, 24, 25, 26, 28, 29, 30]
    }
  };

  function evAt(list, step) {
    for (var i = 0; i < list.length; i++) if (list[i] === step) return true;
    return false;
  }

  function playStep(song, step, t) {
    var stepDur = 30 / song.bpm; // 8분음표 길이(초)
    var i, ev, d;
    for (i = 0; i < song.mel.length; i++) {
      ev = song.mel[i];
      if (ev[0] === step) {
        d = (ev[2] || 1.6) * stepDur;
        tone({ m: ev[1], t: t, dur: d, type: 'triangle', vol: 0.085, bus: A.bgmBus });
        tone({ m: ev[1] + 12, t: t, dur: d * 0.7, type: 'sine', vol: 0.03, bus: A.bgmBus });
      }
    }
    for (i = 0; i < song.arp.length; i++) {
      ev = song.arp[i];
      if (ev[0] === step) {
        d = (ev[2] || 0.6) * stepDur;
        tone({ m: ev[1], t: t, dur: d, type: 'sine', vol: 0.045, bus: A.bgmBus });
      }
    }
    for (i = 0; i < song.bass.length; i++) {
      ev = song.bass[i];
      if (ev[0] === step) {
        d = (ev[2] || 1.5) * stepDur;
        tone({ m: ev[1], t: t, dur: d, type: 'triangle', vol: 0.11, bus: A.bgmBus });
      }
    }
    if (evAt(song.kick, step)) kick(t, 0.16, A.bgmBus);
    if (evAt(song.snare, step)) snare(t, 0.075, A.bgmBus);
    if (evAt(song.hat, step)) hat(t, 0.035, A.bgmBus);
  }

  function stopScheduler() {
    if (A.schedTimer) { clearInterval(A.schedTimer); A.schedTimer = 0; }
    if (!A.el && A.mode === 'synth') A.playing = null;
  }

  function stopSynth() {
    if (A.schedTimer) { clearInterval(A.schedTimer); A.schedTimer = 0; }
    if (A.mode === 'synth') { A.mode = 'off'; A.playing = null; }
  }

  function stopMp3() {
    if (A.el) {
      try { A.el.pause(); } catch (e) {}
    }
    if (A.mode === 'mp3') { A.mode = 'off'; A.playing = null; }
  }

  function startSynth(name) {
    var song = SONGS[name] || SONGS.lobby;
    if (!A.ctx || !A.unlocked || !A.bgmOn) return;
    if (A.schedTimer) { clearInterval(A.schedTimer); A.schedTimer = 0; }
    A.mode = 'synth';
    A.playing = name;
    A.step = 0;
    var stepDur = 30 / song.bpm;
    A.nextStepAt = A.ctx.currentTime + 0.08;
    var tick = function () {
      if (!A.ctx || A.mode !== 'synth' || A.playing !== name) return;
      try {
        var horizon = A.ctx.currentTime + 0.22;
        var guard = 0;
        while (A.nextStepAt < horizon && guard < 16) {
          playStep(song, A.step, A.nextStepAt);
          A.nextStepAt += stepDur;
          A.step = (A.step + 1) % song.steps;
          guard++;
        }
      } catch (e) {}
    };
    A.schedTimer = setInterval(tick, 55);
    tick();
  }

  // ---------------- v5.3: 3단 사운드 설정 (BGM / 효과음 / MC 음성 · localStorage 유지 · 기본 전부 ON) ----------------
  var SET_KEY = 'qs-audio-v1';
  function loadAudioSettings() {
    try {
      var raw = localStorage.getItem(SET_KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return;
      if (d.bgmOn === false) A.bgmOn = false;
      if (d.sfxOn === false) A.sfxOn = false;
      if (d.voiceOn === false) A.voiceOn = false;
      if (typeof d.bgmVol === 'number' && isFinite(d.bgmVol)) A.vol = Math.max(0, Math.min(1, d.bgmVol));
      if (typeof d.sfxVol === 'number' && isFinite(d.sfxVol)) A.sfxVol = Math.max(0, Math.min(1, d.sfxVol));
      if (typeof d.voiceVol === 'number' && isFinite(d.voiceVol)) A.voiceVol = Math.max(0, Math.min(1, d.voiceVol));
    } catch (e) {}
  }
  function saveAudioSettings() {
    try {
      localStorage.setItem(SET_KEY, JSON.stringify({
        bgmOn: !!A.bgmOn, sfxOn: !!A.sfxOn, voiceOn: !!A.voiceOn,
        bgmVol: A.vol == null ? 1 : A.vol, sfxVol: A.sfxVol == null ? 1 : A.sfxVol, voiceVol: A.voiceVol == null ? 1 : A.voiceVol
      }));
    } catch (e) {}
  }
  var bgmDuckIv = 0;
  function applyBgmLevel() {
    var duck = A.ducked ? 0.35 : 1;   // v4.1: 텐션은 볼륨 덕킹(0.35)만 — playbackRate 변경 없음
    var lvl = Math.max(0, Math.min(1, BASE_VOL * (A.vol == null ? 1 : A.vol) * duck));
    if (A.mode === 'mp3' && A.el) {
      try { if (!A._fading) A.el.volume = lvl; } catch (e) {}
      // v4.1: A.el.playbackRate 는 건드리지 않는다 (1.0 고정 — Tizen 멈춤·무음 방지)
    }
    if (A.bgmBus) A.bgmBus.gain.value = 0.7 * duck * (A.vol == null ? 1 : A.vol);
    if (A.sfxBus) A.sfxBus.gain.value = 1.15 * (A.sfxVol == null ? 1 : A.sfxVol);
    if (A.voiceBus) A.voiceBus.gain.value = (A.voiceVol == null ? 1 : A.voiceVol);
  }
  // MC 음성이 나오는 동안만 BGM을 살짝 눌러 준다(던킹) → 끝나면 원복
  function duckForVoice(on, ms) {
    if (on) {
      A._voiceDuck = true;
      try { applyBgmLevel(); } catch (e) {}
      if (bgmDuckIv) clearTimeout(bgmDuckIv);
      bgmDuckIv = setTimeout(function () { duckForVoice(false); }, ms || 6000);
    } else {
      A._voiceDuck = false;
      if (bgmDuckIv) { clearTimeout(bgmDuckIv); bgmDuckIv = 0; }
      try { applyBgmLevel(); } catch (e2) {}
    }
  }
  A.setVolume = function (v) {
    v = Number(v);
    if (!isFinite(v)) v = 1;
    A.vol = Math.max(0, Math.min(1, v));
    applyBgmLevel(); saveAudioSettings();
    return A.vol;
  };
  A.setSfxVol = function (v) { v = Number(v); if (!isFinite(v)) v = 1; A.sfxVol = Math.max(0, Math.min(1, v)); applyBgmLevel(); saveAudioSettings(); return A.sfxVol; };
  A.setVoiceVol = function (v) { v = Number(v); if (!isFinite(v)) v = 1; A.voiceVol = Math.max(0, Math.min(1, v)); if (A.vel) { try { A.vel.volume = A.voiceVol; } catch (e) {} } applyBgmLevel(); saveAudioSettings(); return A.voiceVol; };
  A.settings = function () { return { bgmOn: !!A.bgmOn, sfxOn: !!A.sfxOn, voiceOn: !!A.voiceOn, bgmVol: A.vol == null ? 1 : A.vol, sfxVol: A.sfxVol == null ? 1 : A.sfxVol, voiceVol: A.voiceVol == null ? 1 : A.voiceVol }; };

  function startMp3(name, src) {
    var el = ensureAudioEl();
    if (!el) return false;
    if (A.mp3Bad[src]) return false;
    if (A.schedTimer) { clearInterval(A.schedTimer); A.schedTimer = 0; }
    // v5.2: 트랙이 바뀌면 짧게 페이드아웃 → 새 트랙 페이드인 (크로스페이드)
    if (A.elSrc && A.elSrc !== src && el && !el.paused && !A.mp3Bad[A.elSrc]) {
      if (A.fadeTimer) { clearInterval(A.fadeTimer); A.fadeTimer = 0; }
      var fromVol = el.volume, step = 0, steps = 5;
      A._fading = true;
      A.fadeTimer = setInterval(function () {
        step++;
        try { el.volume = Math.max(0, fromVol * (1 - step / steps)); } catch (e) {}
        if (step >= steps) {
          clearInterval(A.fadeTimer); A.fadeTimer = 0; A._fading = false;
          startMp3Now(name, src);
        }
      }, 32);
      return true;
    }
    startMp3Now(name, src);
    return true;
  }

  function startMp3Now(name, src) {
    var el = ensureAudioEl();
    if (!el) return;
    A.mode = 'mp3';
    A.playing = name;
    if (A.elSrc !== src) {
      A.elSrc = src;
      try { el.src = src; el.currentTime = 0; } catch (e) {}
    } else {
      try { el.currentTime = 0; } catch (e2) {}
    }
    var target = Math.max(0, Math.min(1, BASE_VOL * (A.vol == null ? 1 : A.vol) * (A.ducked ? 0.35 : 1)));
    try { el.volume = 0; } catch (e3) {}
    A._fading = true;
    var s = 0, st = 5;
    var iv = setInterval(function () {
      s++;
      try { el.volume = target * (s / st); } catch (e4) {}
      if (s >= st) { clearInterval(iv); A._fading = false; applyBgmLevel(); }
    }, 34);
    var playedOk = false;
    try {
      var pr = el.play();
      if (pr && pr.then) {
        pr.then(function () { playedOk = true; }).catch(function () { mp3PlayBlocked(name, src); });
      } else { playedOk = true; }
    } catch (e5) { mp3PlayBlocked(name, src); }
    // v5.3: 재생 감시 — 800ms 뒤에도 멈춰 있으면 한 번 더 시도하고, 그래도 안 되면 합성 BGM으로 폴백
    setTimeout(function () {
      if (A.mode !== 'mp3' || A.elSrc !== src || !A.el) return;
      if (!A.el.paused) return;
      try {
        var p2 = A.el.play();
        if (p2 && p2.catch) p2.catch(function () { mp3PlayBlocked(name, src); });
      } catch (e6) { mp3PlayBlocked(name, src); }
      setTimeout(function () {
        if (A.mode === 'mp3' && A.elSrc === src && A.el && A.el.paused) mp3PlayBlocked(name, src);
      }, 900);
    }, 800);
  }
  // MP3 재생이 브라우저 정책/코덱 때문에 막히면 그 트랙을 bad 로 표시하고 Web Audio 합성 BGM으로 즉시 폴백
  function mp3PlayBlocked(name, src) {
    if (A.mode !== 'mp3' || A.elSrc !== src) return;
    if (A.el && !A.el.paused) return;
    if (src) A.mp3Bad[src] = true;
    A.mode = 'off'; A.playing = null;
    if (A.ctx && A.unlocked && A.bgmOn && A.bgmName) {
      var synthName = SONGS[A.bgmName] ? A.bgmName : 'lobby';
      try { startSynth(synthName); } catch (e) {}
    }
  }

  function startBgm(name) {
    if (!A.bgmOn) return;
    // v5: TRACKS(MP3)에 없고 SONGS(합성)에 있는 곡은 MP3를 거치지 않고 바로 합성 재생
    if (!TRACKS[name] && SONGS[name]) {
      if (A.ctx && A.unlocked) startSynth(name);
      return;
    }
    var src = TRACKS[name];
    if (src && !A.mp3Bad[src] && A.el !== undefined) {
      // v4.1: 같은 MP3 가 이미 재생 중이면 src 재할당·처음으로 되감기·재play 없이 볼륨만 맞춘다
      if (A.mode === 'mp3' && A.el && A.elSrc === src && !A.el.paused) {
        A.playing = name;
        applyBgmLevel();
        return;
      }
      if (startMp3(name, src)) return;
    }
    if (A.ctx && A.unlocked) startSynth(name);
  }

  function stopAllBgm() {
    stopSynth();
    stopMp3();
  }

  // ---------- v4.1: 가벼운 텐션 (500ms 마다 똑! 딱! 1~2 오실레이터 + BGM 덕킹) ----------
  //  초당 2회 이하로 제한 — 삼성 Tizen JS/오디오 스레드 폭주 방지. 5초→4→3→2→1 카운트에 맞춘다.
  function tensionTick() {
    if (!A.tension.active) return;
    A.tension.count++;
    if (A.ctx && A.sfxOn) {
      try { SFX.tick({ n: A.tension.count }); A.tension.ticks++; } catch (e) {}
      if (A.tension.count % 2 === 0) { try { SFX.thump(); A.tension.thumps++; } catch (e2) {} }
    }
  }
  function startTension() {
    if (A.tension.active) return;
    A.tension.active = true;
    A.tension.count = 0;
    A.tension.nextAt = 0;
    A.ducked = true;
    try { applyBgmLevel(); } catch (e) {}
    if (A.tension.timer) clearInterval(A.tension.timer);
    A.tension.timer = setInterval(tensionTick, 500);
    tensionTick();   // 첫 '똑!' 즉시 (5초 카운트 시작에 맞춤)
  }
  function stopTension() {
    A.tension.active = false;
    if (A.tension.timer) { clearInterval(A.tension.timer); A.tension.timer = 0; }
    if (A.ducked) { A.ducked = false; try { applyBgmLevel(); } catch (e) {} }
  }

  // ---------- 공개 API ----------
  A.unlock = unlock;
  A.init = function () { bindUnlock(); ensureAudioEl(); };
  A.sfx = function (name, opt) {
    if (!A.supported || !A.sfxOn || !A.unlocked || !A.ctx) return;
    if (sfxThrottled(name)) return;
    if (playSfxBuffer(name)) return;
    var fn = SFX[name];
    if (typeof fn !== 'function') return;
    try { fn(opt || {}); } catch (e) {}
  };
  A.playSfx = function (name, opt) { // 토글과 무관한 내부용
    if (!A.supported || !A.unlocked || !A.ctx) return;
    if (sfxThrottled(name)) return;
    if (playSfxBuffer(name)) return;
    var fn = SFX[name];
    if (typeof fn !== 'function') return;
    try { fn(opt || {}); } catch (e) {}
  };
  A.bgm = function (name) {
    A.bgmName = name || null;
    if (!name) { stopAllBgm(); return; }
    if (A.playing === name && A.mode !== 'off' && (A.mode === 'synth' || (A.el && !A.el.paused))) {
      applyBgmLevel();
      return;
    }
    if (!A.unlocked || !A.bgmOn) { applyBgmLevel(); return; }
    startBgm(name);
  };
  A.stopBgm = function () { A.bgmName = null; stopAllBgm(); };
  A.songs = function () { return Object.keys(SONGS); };
  A.setSfx = function (on) {
    A.sfxOn = !!on;
    if (!A.sfxOn) stopTension();
    saveAudioSettings();
  };
  A.setBgm = function (on) {
    A.bgmOn = !!on;
    if (!A.bgmOn) { stopAllBgm(); }
    else if (A.bgmName && A.unlocked) startBgm(A.bgmName);
    saveAudioSettings();
  };
  A.startTension = startTension;
  A.stopTension = stopTension;
  A.state = function () {
    return {
      supported: A.supported, unlocked: A.unlocked, sfxOn: A.sfxOn, bgmOn: A.bgmOn,
      bgmName: A.bgmName, playing: A.playing, mode: A.mode, tension: A.tension.active,
      ducked: A.ducked, tensionCount: A.tension.count, tensionIntervalMs: A.tension.intervalMs,
      tensionTicks: A.tension.ticks, tensionThumps: A.tension.thumps,
      playbackRate: A.el ? A.el.playbackRate : null, elVolume: A.el ? A.el.volume : null,
      ctxState: A.ctx ? A.ctx.state : 'none', songs: Object.keys(SONGS),
      elPaused: A.el ? A.el.paused : null, elTime: A.el ? A.el.currentTime : 0,
      elSrc: A.elSrc, voiceOn: !!A.voiceOn, voiceVol: A.voiceVol, sfxVol: A.sfxVol,
      settings: A.settings(), bufCache: Object.keys(A.bufCache || {}),
      sfxBufCache: Object.keys(A.sfxBufCache || {}).length
    };
  };

  // ---------- v5.2: MC 멘트(기본 MP3 + 가족 목소리 녹음 IndexedDB 덮어쓰기) ----------
  var VDB = 'qs-voice-db-v1';
  function idbOpen(cb) {
    if (!window.indexedDB) { cb(null); return; }
    var req;
    try { req = indexedDB.open(VDB, 1); } catch (e) { cb(null); return; }
    req.onupgradeneeded = function (ev) {
      var db = ev.target.result;
      if (!db.objectStoreNames.contains('voices')) db.createObjectStore('voices');
    };
    req.onsuccess = function () { cb(req.result); };
    req.onerror = function () { cb(null); };
  }
  function voiceLoadAll(cb) {
    if (A.voiceLoading) { if (cb) cb(); return; }
    A.voiceLoading = true;
    idbOpen(function (db) {
      if (!db) { A.voiceLoading = false; if (cb) cb(); return; }
      try {
        var tx = db.transaction('voices', 'readonly');
        var st = tx.objectStore('voices');
        var keysReq = st.getAllKeys();
        var valsReq = st.getAll();
        tx.oncomplete = function () {
          var ks = keysReq.result || [], vs = valsReq.result || [];
          A.voiceCustom = {};
          for (var i = 0; i < ks.length; i++) if (vs[i]) A.voiceCustom[ks[i]] = vs[i];
          A.voiceLoading = false;
          if (cb) cb();
        };
        tx.onerror = function () { A.voiceLoading = false; if (cb) cb(); };
      } catch (e) { A.voiceLoading = false; if (cb) cb(); }
    });
  }
  function voicePut(key, blob, cb) {
    idbOpen(function (db) {
      if (!db) { if (cb) cb(false); return; }
      try {
        var tx = db.transaction('voices', 'readwrite');
        tx.objectStore('voices').put(blob, key);
        tx.oncomplete = function () { A.voiceCustom[key] = blob; if (cb) cb(true); };
        tx.onerror = function () { if (cb) cb(false); };
      } catch (e) { if (cb) cb(false); }
    });
  }
  function voiceRemove(key, cb) {
    idbOpen(function (db) {
      if (!db) { if (cb) cb(false); return; }
      try {
        var tx = db.transaction('voices', 'readwrite');
        tx.objectStore('voices').delete(key);
        tx.oncomplete = function () { delete A.voiceCustom[key]; if (cb) cb(true); };
        tx.onerror = function () { if (cb) cb(false); };
      } catch (e) { if (cb) cb(false); }
    });
  }
  A.voiceKeys = function () { return Object.keys(MC_FILES); };
  A.voiceLabel = function (k) { return MC_LABELS[k] || k; };
  A.voiceHas = function (k) { return !!A.voiceCustom[k]; };
  A.voiceLoad = voiceLoadAll;
  A.voiceSet = voicePut;
  A.voiceClear = voiceRemove;
  A.setVoiceOn = function (on) { A.voiceOn = !!on; if (!A.voiceOn && A.vel) { try { A.vel.pause(); } catch (e) {} } saveAudioSettings(); };
  A.stopVoice = function () { if (A.vel) { try { A.vel.pause(); A.vel.currentTime = 0; } catch (e) {} } };
  // MC 멘트 재생: 가족 녹음 → 기본 MP3 순. 재생을 시작했으면 true, 실패(파일 없음 등)면 false → TTS 폴백
  A.voice = function (key, opt) {
    if (!A.voiceOn) return false;
    if (!MC_FILES[key]) return false;
    var src, revoke = false;
    if (A.voiceCustom[key]) {
      try { src = URL.createObjectURL(A.voiceCustom[key]); revoke = true; } catch (e) { src = null; }
    }
    if (!src) src = MC_FILES[key];
    try {
      if (!A.vel) { A.vel = new Audio(); A.vel.preload = 'auto'; }
      var baseVol = (A.voiceVol == null ? 1 : A.voiceVol) * ((opt && opt.vol) || 1);
      A.vel.onended = function () {
        duckForVoice(false);
        if (revoke) { try { URL.revokeObjectURL(src); } catch (e) {} }
      };
      A.vel.src = src;
      A.vel.volume = Math.max(0, Math.min(1, baseVol));
      duckForVoice(true, 6000);
      var pr = A.vel.play();
      if (pr && pr.catch) pr.catch(function () { duckForVoice(false); if (revoke) { try { URL.revokeObjectURL(src); } catch (e) {} } });
      return true;
    } catch (e2) { duckForVoice(false); return false; }
  };

  // ---------------- v5.3: 즉시 재생 AudioBuffer 음성 (블럭 빼내기 3색 음성 — 0ms 지연 · 겹쳐 재생) ----------------
  A.preloadVoices = function (keys, cb) {
    if (!A.supported) { if (cb) cb(); return; }
    var list = (keys || []).filter(function (k) { return MC_FILES[k] && !A.bufCache[k] && !A.voiceCustom[k]; });
    if (!list.length) { if (cb) cb(); return; }
    if (!A.ctx) { if (cb) cb(); return; }
    var left = list.length;
    var done = function () { left--; if (left <= 0 && cb) cb(); };
    list.forEach(function (k) {
      try {
        fetch(MC_FILES[k]).then(function (r) { return r.arrayBuffer(); }).then(function (ab) {
          return new Promise(function (res, rej) {
            try { A.ctx.decodeAudioData(ab, function (buf) { A.bufCache[k] = buf; res(buf); }, function (e) { rej(e); }); }
            catch (e) { rej(e); }
          });
        }).then(function () { done(); }).catch(function () { done(); });
      } catch (e) { done(); }
    });
  };
  // 버퍼 캐시가 있으면 즉시(0ms) 겹쳐 재생, 없으면 일반 <audio> 재생으로 폴백
  A.sayFast = function (key, opt) {
    if (!A.voiceOn) return false;
    try {
      if (A.ctx && A.unlocked && A.bufCache[key] && !A.voiceCustom[key]) {
        var src = A.ctx.createBufferSource();
        src.buffer = A.bufCache[key];
        var g = A.ctx.createGain();
        g.gain.value = (A.voiceVol == null ? 1 : A.voiceVol);
        src.connect(g);
        g.connect(A.voiceBus || A.master || A.ctx.destination);
        src.start(0);
        return true;
      }
    } catch (e) {}
    return A.voice(key, opt);
  };

  // 🔊 사운드 켜기 · 테스트 (TV 상단 사운드 팝오버에서 호출)
  A.test = function () {
    unlock();
    try { if (A.ctx && A.ctx.state === 'suspended' && A.ctx.resume) A.ctx.resume(); } catch (e) {}
    if (A.bgmOn && A.bgmName && A.playing !== A.bgmName) { try { startBgm(A.bgmName); } catch (e2) {} }
    try { if (!playSfxBuffer('fanfare')) SFX.fanfare(); } catch (e3) {}
    var played = A.voice('start');
    return { unlocked: A.unlocked, ctx: A.ctx ? A.ctx.state : 'none', mode: A.mode, playing: A.playing, voice: played };
  };

  loadAudioSettings();
  if (A.sfxBus) applyBgmLevel();
  bindUnlock();
  QS.Audio = A;
  try { voiceLoadAll(); } catch (e) {}
})();
