/* 우리집 퀴즈쇼 v4 - TV 호스트 (WSS 중계 + 데모 + 스테이지 보드 + 상단 점수판 + 미니게임 + 내 문제 + TV·폰 동기화) */
(function () {
  'use strict';
  var QS = window.QS;
  var params = new URLSearchParams(location.search);
  var DEMO = params.has('demo');

  function $(sel) { return document.querySelector(sel); }

  var el = {
    customQBtn: $('#customQBtn'), soundBtn: $('#soundBtn'), soundPop: $('#soundPop'), soundTestBtn: $('#soundTestBtn'),
    spBgmOn: $('#spBgmOn'), spBgmVol: $('#spBgmVol'), spBgmVal: $('#spBgmVal'),
    spSfxOn: $('#spSfxOn'), spSfxVol: $('#spSfxVol'), spSfxVal: $('#spSfxVal'),
    spVoiceOn: $('#spVoiceOn'), spVoiceVol: $('#spVoiceVol'), spVoiceVal: $('#spVoiceVal'), spVoiceRec: $('#spVoiceRec'), spStatus: $('#spStatus'),
    tvExitMini: $('#tvExitMini'), againBtn: $('#againBtn'), lobbyVoiceBtn: $('#lobbyVoiceBtn'),
    roundBox: $('#roundBox'), roundPresets: $('#roundPresets'), roundDec: $('#roundDec'), roundInc: $('#roundInc'),
    roundVal: $('#roundVal'), roundEst: $('#roundEst'), roundInfo: $('#roundInfo'),
    rankBtn: $('#rankBtn'), exitBtn: $('#exitBtn'),
    scorebar: $('#scorebar'), scorebarList: $('#scorebarList'),
    scenes: {
      loading: $('#scene-loading'), error: $('#scene-error'), lobby: $('#scene-lobby'),
      board: $('#scene-board'), question: $('#scene-question'), reveal: $('#scene-reveal'),
      stop: $('#scene-stop'), roulette: $('#scene-roulette'), final: $('#scene-final'),
      cup: $('#scene-cup'), mole: $('#scene-mole'),
      odd: $('#scene-odd'), traffic: $('#scene-traffic'), simon: $('#scene-simon'),
      g52: $('#scene-g52'), arcade: $('#scene-arcade')
    },
    voiceBtn: $('#voiceBtn'), voiceModal: $('#voiceModal'), arcadeBtn: $('#arcadeBtn'), arcadeExitBtn: $('#arcadeExitBtn'), arcadeBody: $('#arcadeBody'),
    g52Chip: $('#g52Chip'), g52Cat: $('#g52Cat'), g52Timer: $('#g52Timer'), g52Stage: $('#g52Stage'),
    tvGrace: $('#tvGrace'), tgNum: $('#tgNum'), tgSub: $('#tgSub'), fxLayer: $('#fxLayer'),
    errorTitle: $('#errorTitle'), errorText: $('#errorText'), errorRetry: $('#errorRetry'),
    roomCode: $('#roomCode'), roomCodeRow: $('#roomCodeRow'), joinUrl: $('#joinUrl'),
    lobbyStatus: $('#lobbyStatus'), retryConnBtn: $('#retryConnBtn'), lobbyNote: $('#lobbyNote'),
    qrBox: $('#qrBox'), qrWrap: $('.lobby-qr'),
    playerCount: $('#playerCount'), playerCards: $('#playerCards'), hostBadge: $('#hostBadge'),
    startBtn: $('#startBtn'), startHint: $('#startHint'), lobbyRankBtn: $('#lobbyRankBtn'),
    modeBoard: $('#modeBoard'), modeClassic: $('#modeClassic'), modeCustom: $('#modeCustom'), modeSpeedOx: $('#modeSpeedOx'),
    classicCountRow: $('#classicCountRow'), customBox: $('#customBox'), presetRow: $('#presetRow'), catGrid: $('#catGrid'),
    styleBoard: $('#styleBoard'), styleClassic: $('#styleClassic'), customCountRow: $('#customCountRow'),
    modeDesc: $('#modeDesc'),
    boardChip: $('#boardChip'), boardMsg: $('#boardMsg'), boardCount: $('#boardCount'),
    stageBoard: $('#stageBoard'), stageNodes: $('#stageNodes'), stagePins: $('#stagePins'), boardNextInfo: $('#boardNextInfo'),
    qProgress: $('#qProgress'), qRoundChip: $('#qRoundChip'), qCategory: $('#qCategory'), qItemBadge: $('#qItemBadge'),
    qTypeBadge: $('#qTypeBadge'), qShortHint: $('#qShortHint'),
    qText: $('#qText'), qFigure: $('#qFigure'), qOptions: $('#qOptions'),
    qTimerWrap: $('#qTimerWrap'), qTimerBar: $('#qTimerBar'), qSeconds: $('#qSeconds'),
    answeredDots: $('#answeredDots'), answeredCount: $('#answeredCount'),
    multFlash: $('#multFlash'), mfIcon: $('#mfIcon'), mfText: $('#mfText'), mfSub: $('#mfSub'),
    rProgress: $('#rProgress'), rRoundChip: $('#rRoundChip'), rCategory: $('#rCategory'), rMultBadge: $('#rMultBadge'),
    rText: $('#rText'), rOptions: $('#rOptions'),
    rExplain: $('#rExplain'), rAnswerers: $('#rAnswerers'), nextBtn: $('#nextBtn'),
    autoNextBar: $('#autoNextBar'), autoNextHint: $('#autoNextHint'), rRanking: $('#rRanking'),
    stopClock: $('#stopClock'), stopDots: $('#stopDots'), stopResultBox: $('#stopResultBox'), stopHint: $('#stopHint'),
    cupTitle: $('#cupTitle'), cupSub: $('#cupSub'), cupTrack: $('#cupTrack'), cupResultBox: $('#cupResultBox'), cupHint: $('#cupHint'),
    cupRoundChip: $('#cupRoundChip'), cupSlots: $('#cupSlots'),
    moleCount: $('#moleCount'), moleDots: $('#moleDots'), moleResultBox: $('#moleResultBox'), moleHint: $('#moleHint'), moleRoundChip: $('#moleRoundChip'),
    oddRoundChip: $('#oddRoundChip'), oddStageLabel: $('#oddStageLabel'), oddTvGrid: $('#oddTvGrid'), oddDots: $('#oddDots'),
    oddResultBox: $('#oddResultBox'), oddHint: $('#oddHint'),
    trafficRoundChip: $('#trafficRoundChip'), trafficLight: $('#trafficLight'), tlRed: $('#tlRed'), tlGreen: $('#tlGreen'),
    trafficStatus: $('#trafficStatus'), trafficDots: $('#trafficDots'), trafficTime: $('#trafficTime'), trafficResultBox: $('#trafficResultBox'), trafficHint: $('#trafficHint'),
    simonRoundChip: $('#simonRoundChip'), simonPad: $('#simonPad'), simonLevel: $('#simonLevel'), simonLen: $('#simonLen'),
    simonDots: $('#simonDots'), simonStatus: $('#simonStatus'), simonResultBox: $('#simonResultBox'), simonHint: $('#simonHint'),
    miniPickRow: $('#miniPickRow'), miniPickNow: $('#miniPickNow'), miniTestBtn: $('#miniTestBtn'), miniTestNote: $('#miniTestNote'),
    rouletteTitle: $('#rouletteTitle'), rouletteSub: $('#rouletteSub'), rouletteGrid: $('#rouletteGrid'),
    rouletteResult: $('#rouletteResult'), rouletteHint: $('#rouletteHint'),
    pod2: $('#pod2'), pod3: $('#pod3'), champion: $('#champion'), champAv: $('#champAv'), champNick: $('#champNick'),
    champScore: $('#champScore'), finalRanking: $('#finalRanking'), finalMode: $('#finalMode'),
    finalRankBtn: $('#finalRankBtn'), restartBtn: $('#restartBtn'),
    rankModal: $('#rankModal'), rankTabTop: $('#rankTabTop'), rankTabWins: $('#rankTabWins'), rankClose: $('#rankClose'),
    rankBody: $('#rankBody'), rankReset: $('#rankReset'),
    revealPop: $('#revealPop'), popImg: $('#popImg'), popCap: $('#popCap'),
    customQModal: $('#customQModal'), cqClose: $('#cqClose'), cqQuestion: $('#cqQuestion'),
    cqOpt0: $('#cqOpt0'), cqOpt1: $('#cqOpt1'), cqOpt2: $('#cqOpt2'), cqOpt3: $('#cqOpt3'),
    cqAnswer: $('#cqAnswer'), cqExplain: $('#cqExplain'), cqImage: $('#cqImage'), cqImgClear: $('#cqImgClear'),
    cqTypeShort: $('#cqTypeShort'), cqTypeChoice: $('#cqTypeChoice'), cqShortBox: $('#cqShortBox'), cqChoiceBox: $('#cqChoiceBox'), cqAnswerText: $('#cqAnswerText'),
    cqPreview: $('#cqPreview'), cqSave: $('#cqSave'), cqMsg: $('#cqMsg'), cqList: $('#cqList'), cqCount: $('#cqCount'),
    cqQrWrap: $('#cqQrWrap'), cqQrBox: $('#cqQrBox'), cqQrUrl: $('#cqQrUrl'),
    seenResetBtn: $('#seenResetBtn'),
    tvToast: $('#tvToast'), phoneDock: $('#phoneDock'), phoneSlot: $('#phoneSlot')
  };

  // ---------------- 상태 ----------------
  var deck = null;
  var engine = null;
  var code = '';
  var currentScene = 'loading';
  var currentQuestion = null; // question 이벤트 데이터(원본 컬러 image 포함)
  var revealData = null;
  var lastPickData = null;    // 폰에 보낸 pick 메시지(재접속용)
  var lastBoardData = null;   // 폰에 보낸 board 메시지(재접속용)
  var lastStopData = null;
  var lastRouletteData = null;
  var lastStopResultData = null;
  var lastRouletteResultData = null;
  var lastCupData = null;
  var lastCupPickData = null;
  var lastCupResultData = null;
  var lastMoleData = null;
  var lastMoleResultData = null;
  var lastOddData = null;
  var lastOddResultData = null;
  var lastTrafficData = null;
  var lastTrafficResultData = null;
  var lastSimonStartData = null;
  var lastSimonLevelData = null;
  var lastSimonResultData = null;
  var oddTimers = [];
  var oddProgress = {};      // pid -> cleared (폰이 보내는 진행 상황)
  var tvOddGrid = null;
  var tvOddStageIdx = 0;
  var tvOddCycleTimer = 0;
  var trafficTimers = [];
  var trafficRaf = 0;
  var trafficGreenLocal = 0;
  var simonTimers = [];
  var cupTimers = [];
  var moleTickInt = 0;
  var cupSlots = [0, 1, 2];
  var bgmGameNo = 0;
  var BGM_PROFILES = ['mp3', 'arcade', 'quizshow', 'funkparty'];
  var boardMsgDeadline = 0;
  var pickHighlightCat = null;

  // v4: TV·폰 동기화 상태 — 모든 상태 전환에 단조 증가 stateSeq + phase + qKey 를 싣는다
  var state = { seq: 0, phase: 'lobby', qKey: 'LOBBY' };
  var renderErrors = [];
  window.__qsErrors = renderErrors;   // E2E: TV 렌더 예외 기록(정상 0건)

  // v3 모드 상태 (TV 또는 방장 폰에서 변경 → lobbyCfg 로 동기화)
  var modeState = { mode: 'board', count: 10, customStyle: 'board', customCount: 10, cats: null, miniPick: null, rounds: QS.DEFAULT_ROUNDS };

  var timerRaf = 0;
  var timerInt = 0;     // v4: TV 문제 타이머 setInterval(100ms)
  var autoInt = 0;      // v4: 정답 공개 자동 전환 바 setInterval
  var autoRaf = 0;
  var boardRaf = 0;
  var stopRaf = 0;
  var rouletteTimer = 0;
  var toastTimer = 0;
  var multFlashTimer = 0;
  var popTimer = 0;
  var cqImageData = '';

  // ---------------- TTS 사회자 (기본 OFF: BGM·효과음과 충돌 방지) ----------------
  // v5: speechSynthesis 존재 여부만 보지 않고, getVoices() 에 한국어(ko-KR/ko) 음성이 실제로 있을 때만 활성화
  var TTS = {
    enabled: false,
    voice: null,
    supported: ('speechSynthesis' in window) && (typeof SpeechSynthesisUtterance !== 'undefined'),
    koAvailable: false,
    checked: false,
    token: 0,
    init: function () {
      if (!this.supported) { this.checked = true; this.koAvailable = false; return; }
      var self = this;
      var pick = function () {
        try {
          var vs = window.speechSynthesis.getVoices() || [];
          self.voice = vs.find(function (v) { return String(v.lang || '').toLowerCase() === 'ko-kr'; }) ||
            vs.find(function (v) { return String(v.lang || '').toLowerCase().indexOf('ko') === 0; }) || null;
          if (vs.length > 0) {
            self.checked = true;
            self.koAvailable = !!self.voice;
          } else if (!self.checked) {
            // 일부 브라우저는 voiceschanged 전까지 빈 목록을 준다 → 잠시 기다렸다가 없으면 미지원으로 확정
            setTimeout(function () {
              if (self.checked) return;
              try {
                var vs2 = window.speechSynthesis.getVoices() || [];
                self.voice = vs2.find(function (v) { return String(v.lang || '').toLowerCase().indexOf('ko') === 0; }) || null;
                self.koAvailable = !!self.voice;
              } catch (e2) { self.koAvailable = false; }
              self.checked = true;
              if (!self.koAvailable) { self.enabled = false; }
              updateTtsBtn();
            }, 900);
          }
          if (!self.koAvailable) self.enabled = false;
        } catch (e) {}
        try { updateTtsBtn(); } catch (e3) {}
      };
      pick();
      try { window.speechSynthesis.addEventListener('voiceschanged', pick); } catch (e) {}
    },
    canUse: function () { return !!(this.supported && this.koAvailable); },
    speak: function (text) {
      if (!this.canUse() || !this.enabled || !text) return;
      var self = this;
      var myToken = ++this.token;
      try {
        window.speechSynthesis.cancel();
        setTimeout(function () {
          if (myToken !== self.token || !self.enabled) return;
          try {
            var u = new SpeechSynthesisUtterance(text);
            u.lang = 'ko-KR';
            if (self.voice) u.voice = self.voice;
            u.rate = 1.0; u.pitch = 1.05; u.volume = 1;
            window.speechSynthesis.speak(u);
          } catch (e) {}
        }, 60);
      } catch (e) {}
    },
    stop: function () {
      if (!this.supported) return;
      this.token++;
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  };

  function updateTtsBtn() {
    if (!el.ttsBtn) return;   // v5.3: 헤더에서 음성 토글은 🔊 사운드 팝오버로 이동
    if (TTS.supported && !TTS.checked) {
      TTS.enabled = false;
      el.ttsBtn.textContent = '🔇 음성 확인 중…';
      el.ttsBtn.classList.add('off');
      el.ttsBtn.disabled = true;
      el.ttsBtn.setAttribute('aria-pressed', 'false');
      return;
    }
    if (!TTS.supported || !TTS.koAvailable) {
      TTS.enabled = false;
      el.ttsBtn.textContent = '🔇 음성 미지원';
      el.ttsBtn.classList.add('off');
      el.ttsBtn.disabled = true;
      el.ttsBtn.title = '이 브라우저/TV에는 한국어 음성이 없어요';
      el.ttsBtn.setAttribute('aria-pressed', 'false');
      return;
    }
    el.ttsBtn.disabled = false;
    el.ttsBtn.textContent = TTS.enabled ? '🔊 음성 ON' : '🔇 음성 OFF';
    el.ttsBtn.classList.toggle('off', !TTS.enabled);
    el.ttsBtn.setAttribute('aria-pressed', TTS.enabled ? 'true' : 'false');
    el.ttsBtn.title = TTS.voice ? ('한국어 음성: ' + TTS.voice.name) : '';
  }

  function updateAudioBtns() { syncSoundUi(); }

  // v5.3: 🔊 사운드 3단 믹서 (BGM / 효과음 / MC 음성) — 기본 전부 ON · localStorage 유지
  function syncSoundUi() {
    var A = QS.Audio;
    if (!A) return;
    var st = A.settings ? A.settings() : { bgmOn: A.bgmOn, sfxOn: A.sfxOn, voiceOn: A.voiceOn, bgmVol: 1, sfxVol: 1, voiceVol: 1 };
    if (el.spBgmOn) { el.spBgmOn.textContent = st.bgmOn ? '🎵 BGM ON' : '🎵 BGM OFF'; el.spBgmOn.classList.toggle('off', !st.bgmOn); el.spBgmOn.setAttribute('aria-pressed', st.bgmOn ? 'true' : 'false'); }
    if (el.spSfxOn) { el.spSfxOn.textContent = st.sfxOn ? '🔔 효과음 ON' : '🔔 효과음 OFF'; el.spSfxOn.classList.toggle('off', !st.sfxOn); el.spSfxOn.setAttribute('aria-pressed', st.sfxOn ? 'true' : 'false'); }
    if (el.spVoiceOn) { el.spVoiceOn.textContent = st.voiceOn ? '🗣 MC 음성 ON' : '🗣 MC 음성 OFF'; el.spVoiceOn.classList.toggle('off', !st.voiceOn); el.spVoiceOn.setAttribute('aria-pressed', st.voiceOn ? 'true' : 'false'); }
    if (el.spBgmVol) { el.spBgmVol.value = String(Math.round(st.bgmVol * 100)); if (el.spBgmVal) el.spBgmVal.textContent = el.spBgmVol.value + '%'; }
    if (el.spSfxVol) { el.spSfxVol.value = String(Math.round(st.sfxVol * 100)); if (el.spSfxVal) el.spSfxVal.textContent = el.spSfxVol.value + '%'; }
    if (el.spVoiceVol) { el.spVoiceVol.value = String(Math.round(st.voiceVol * 100)); if (el.spVoiceVal) el.spVoiceVal.textContent = el.spVoiceVol.value + '%'; }
    if (el.spStatus) {
      var stt = A.state ? A.state() : {};
      var modeTxt = stt.mode === 'mp3' ? ('MP3 재생 중 (' + (stt.elSrc || '').split('/').pop() + ')') : (stt.mode === 'synth' ? '합성 BGM 재생 중' : (stt.unlocked ? '대기 중' : '잠금 — 첫 터치 필요'));
      el.spStatus.textContent = '상태: ' + modeTxt + ' · MC 음성 ' + ((stt.voiceOn === false) ? 'OFF' : 'ON') + ' · 효과음 ' + (stt.sfxOn ? 'ON' : 'OFF');
    }
  }
  function toggleSoundPop(force) {
    if (!el.soundPop) return;
    var show = (force === true) ? true : (force === false ? false : el.soundPop.classList.contains('hidden'));
    el.soundPop.classList.toggle('hidden', !show);
    if (el.soundBtn) el.soundBtn.setAttribute('aria-expanded', show ? 'true' : 'false');
    if (show) syncSoundUi();
  }
  function bindSoundPop() {
    var A = QS.Audio;
    if (el.soundTestBtn) el.soundTestBtn.addEventListener('click', function () {
      audioUnlock();
      var r = null;
      try { if (A && A.test) r = A.test(); } catch (e) {}
      syncSoundUi();
      tvToast((r && r.unlocked) ? '🔊 사운드 ON! BGM·효과음·MC 음성 재생을 시작했어요' : '🔊 사운드 테스트 — 첫 터치 후 소리가 켜져요', 1800);
    });
    if (el.spBgmOn) el.spBgmOn.addEventListener('click', function () { if (!A) return; audioUnlock(); A.setBgm(!A.bgmOn); syncSoundUi(); });
    if (el.spSfxOn) el.spSfxOn.addEventListener('click', function () { if (!A) return; audioUnlock(); A.setSfx(!A.sfxOn); syncSoundUi(); if (A.sfxOn) sfx('select'); });
    if (el.spVoiceOn) el.spVoiceOn.addEventListener('click', function () { if (!A) return; audioUnlock(); A.setVoiceOn(!A.voiceOn); syncSoundUi(); if (A.voiceOn) { try { A.voice('correct'); } catch (e) {} } });
    if (el.spBgmVol) el.spBgmVol.addEventListener('input', function () { if (A) A.setVolume(Number(el.spBgmVol.value) / 100); syncSoundUi(); });
    if (el.spSfxVol) el.spSfxVol.addEventListener('input', function () { if (A) A.setSfxVol(Number(el.spSfxVol.value) / 100); syncSoundUi(); });
    if (el.spVoiceVol) el.spVoiceVol.addEventListener('input', function () { if (A) A.setVoiceVol(Number(el.spVoiceVol.value) / 100); syncSoundUi(); });
    if (el.spVoiceRec) el.spVoiceRec.addEventListener('click', function () { toggleSoundPop(false); if (window.QS.Host52 && QS.Host52.voiceModalOpen) QS.Host52.voiceModalOpen(); });
  }
  // MC 멘트 재생 도우미 (audio.js → TTS 폴백은 Host52.say 가 처리)
  function mcSay(key) { if (window.QS.Host52 && QS.Host52.say) { try { return QS.Host52.say(key); } catch (e) {} } return false; }
  function mcSayOne(list) { if (window.QS.Host52 && QS.Host52.sayOne) { try { return QS.Host52.sayOne(list); } catch (e) {} } return false; }
  function fxBurst(sym) {
    var layer = el.fxLayer || document.getElementById('fxLayer');
    if (!layer) return;
    var chars = ['🔥', '✨', '🎉', '⭐'];
    for (var i = 0; i < 18; i++) {
      var sp = document.createElement('span');
      sp.className = 'fx-piece';
      sp.textContent = sym || chars[Math.floor(Math.random() * chars.length)];
      sp.style.left = (Math.random() * 100) + '%';
      sp.style.animationDelay = (Math.random() * 0.2) + 's';
      sp.style.fontSize = (18 + Math.random() * 24) + 'px';
      layer.appendChild(sp);
      (function (nd) { setTimeout(function () { if (nd.parentNode) nd.parentNode.removeChild(nd); }, 2000); })(sp);
    }
  }

  // v4.1: 오디오 호출은 전부 try/catch 로 격리 — 오디오가 실패/차단돼도 타이머·문제 전환·브로드캐스트는 절대 멈추지 않는다
  function sfx(name, opt) { try { if (QS.Audio) QS.Audio.sfx(name, opt); } catch (e) {} }
  function bgm(name) { try { if (QS.Audio) QS.Audio.bgm(name); } catch (e) {} }
  // v5.2: 상황별 5트랙 BGM (로비/보드=lobby · 문제=quiz · 미니게임=mini · 파이널=final · 결과=result) + 크로스페이드
  function bgmProfile() { return 'v52'; }
  function bgmFor(kind, round) {
    if (kind === 'lobby' || kind === 'board') return bgm('lobby');
    if (kind === 'result' || kind === 'final') return bgm('result');
    if (kind === 'question') return bgm((round === 5) ? 'final' : 'quiz');
    if (kind === 'mini' || kind === 'speed') return bgm('mini');
    return bgm(kind);
  }
  function stopTension() { try { if (QS.Audio) QS.Audio.stopTension(); } catch (e) {} }
  function startTension() { try { if (QS.Audio) QS.Audio.startTension(); } catch (e) {} }
  function audioUnlock() { try { if (QS.Audio && QS.Audio.unlock) QS.Audio.unlock(); } catch (e) {} }

  // ---------------- 공용 UI ----------------
  function tvToast(text, ms) {
    el.tvToast.textContent = text;
    el.tvToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.tvToast.classList.remove('show'); }, ms || 2000);
  }

  function cancelTimers() {
    if (timerRaf) { cancelAnimationFrame(timerRaf); timerRaf = 0; }
    if (timerInt) { clearInterval(timerInt); timerInt = 0; }
    if (autoInt) { clearInterval(autoInt); autoInt = 0; }
    if (autoRaf) { cancelAnimationFrame(autoRaf); autoRaf = 0; }
    if (boardRaf) { cancelAnimationFrame(boardRaf); boardRaf = 0; }
    if (stopRaf) { cancelAnimationFrame(stopRaf); stopRaf = 0; }
    if (rouletteTimer) { clearInterval(rouletteTimer); rouletteTimer = 0; }
    clearTimeout(multFlashTimer); multFlashTimer = 0;
    clearTimeout(popTimer); popTimer = 0;
  }

  // ---------------- v4: 상태 일련번호·동기화 헬퍼 ----------------
  function beginState(phase, qKey) {
    state.seq++;
    state.phase = phase;
    state.qKey = qKey || String(phase || '').toUpperCase();
    return state.seq;
  }
  function attachState(msg) {
    if (msg && typeof msg === 'object') {
      msg.stateSeq = state.seq;
      msg.phase = state.phase;
      msg.qKey = state.qKey;
    }
    return msg;
  }
  function qKeyForQuestion(d) {
    var id = (engine && engine.curQ && engine.curQ.id) || d.qId || ('q' + d.index);
    if (d.mode === 'board') return 'R' + d.round + '-Q' + d.inRoundNo + '-' + id;
    return 'C' + (d.index + 1) + '-' + id;
  }
  function reportRenderError(label, err) {
    try { console.error('[quizshow] ' + label + ' 렌더 오류', err); } catch (e) {}
    renderErrors.push(label + ': ' + (err && err.message ? err.message : String(err)));
    try { tvToast('⚠ 화면 일부를 다시 그렸어요', 1600); } catch (e2) {}
  }

  // v3: 삼성 Tizen 은 100dvh·flex gap 계산이 불안정 → JS 로 실제 픽셀 높이를 박아 준다
  function fitViewport() {
    var h = window.innerHeight || document.documentElement.clientHeight || 720;
    var w = window.innerWidth || document.documentElement.clientWidth || 1280;
    var app = $('#tvApp');
    if (app) app.style.height = Math.max(420, Math.floor(h)) + 'px';
    document.body.style.height = Math.max(420, Math.floor(h)) + 'px';
    var topEl = document.querySelector('.tv-top');
    var topH = (topEl && topEl.offsetHeight) ? topEl.offsetHeight : 54;
    var sbH = (el.scorebar && !el.scorebar.classList.contains('hidden')) ? Math.max(46, Math.min(70, Math.round(h * 0.082))) : 0;
    if (el.scorebar) {
      el.scorebar.style.height = sbH ? (sbH + 'px') : '';
      el.scorebar.style.lineHeight = sbH ? (sbH + 'px') : '';
    }
    // 활성 Scene 높이를 픽셀로 고정 (Tizen flex 높이 계산 버그 회피)
    var padV = 30;
    var remain = Math.max(280, Math.floor(h - topH - sbH - padV - 14));
    Object.keys(el.scenes).forEach(function (k) {
      var sc = el.scenes[k];
      if (!sc) return;
      if (k === currentScene) { sc.style.flex = '0 0 auto'; sc.style.height = remain + 'px'; }
      else { sc.style.flex = ''; sc.style.height = ''; }
    });
    if (currentScene === 'board' && el.stageBoard) {
      el.stageBoard.style.height = Math.max(280, Math.floor(remain * 0.72)) + 'px';
      applyBoardHeights();
    }
    if (typeof window.__qsFit === 'function') window.__qsFit(w, h);
  }

  // v3: Tizen 의 table-cell height 계산 방어 — 카드에 명시적 픽셀 높이를 직접 박는다
  function applyBoardHeights() {
    if (!el.stageBoard || !el.stageNodes) return;
    var H = el.stageBoard.clientHeight || 0;
    if (!H) return;
    var nh = Math.max(200, H - 86);
    var nodes = el.stageNodes.querySelectorAll('.stage-node');
    for (var i = 0; i < nodes.length; i++) nodes[i].style.height = nh + 'px';
  }

  function showScene(name) {
    if (name !== 'question') stopTension();
    cancelTimers();
    if (name !== 'question') el.multFlash.classList.add('hidden');
    if (name !== 'reveal') el.revealPop.classList.add('hidden');
    Object.keys(el.scenes).forEach(function (k) {
      el.scenes[k].classList.toggle('hidden', k !== name);
    });
    currentScene = name;
    // 점수판은 게임 중 화면(보드·문제·정답·미니게임) 상단에 항상 고정
    var inGame = (name === 'board' || name === 'question' || name === 'reveal' || name === 'stop' || name === 'roulette' || name === 'cup' || name === 'mole' || name === 'odd' || name === 'traffic' || name === 'simon' || name === 'g52' || name === 'arcade');
    el.scorebar.classList.toggle('hidden', !inGame);
    // v5.3: 미니게임 진행 중 ← 나가기 버튼 (목록으로 / 대기실로 / 건너뛰기)
    if (el.tvExitMini) {
      var miniScene = (name === 'arcade' || name === 'g52' || name === 'cup' || name === 'mole' || name === 'odd' || name === 'traffic' || name === 'simon' || name === 'stop');
      el.tvExitMini.classList.toggle('hidden', !miniScene);
      if (miniScene) {
        var inArc = engine && engine.mode === 'arcade';
        el.tvExitMini.textContent = (name === 'arcade') ? '↩ 대기실로' : (inArc ? '← 목록으로' : '← 나가기');
      }
    }
    fitViewport();
    if (inGame && engine) renderScorebar(engine.playerList());
  }

  // v5.3: TV 미니게임 ← 나가기 — 천국 메뉴/대기실/다음 단계로 즉시 복귀하고 폰 리모컨도 함께 동기화
  function onTvMiniExit() {
    if (!engine) return;
    if (engine.mode === 'arcade' && engine.phase === 'arcade') { engine.exitArcade(); sfx('select'); return; }
    var ok = false;
    try { ok = engine.abortMinigame(); } catch (e) { ok = false; }
    if (!ok) {
      if (engine.mode === 'arcade') engine.exitArcade();
      else if (engine.phase === 'miniRoulette') { /* nothing */ }
    }
    sfx('select');
    tvToast('미니게임을 나갔어요', 1400);
  }

  // v5.3: 같은 멤버로 한 판 더 — 점수·라운드·진행 상태만 초기화하고 즉시 새 판 시작
  function onPlayAgain() {
    if (!engine || engine.phase !== 'final') return;
    var keepMode = modeState.mode, rounds = modeState.rounds;
    engine.restart();
    mcSayOne(['again_b', 'again']);
    sfx('roundStart');
    startGameFromState();
    if (keepMode === 'board') tvToast('🔁 같은 멤버로 ' + rounds + '라운드 한 판 더!', 1800);
  }

  function showError(title, text) {
    el.errorTitle.textContent = title || '문제가 생겼어요';
    el.errorText.textContent = text || '';
    showScene('error');
  }

  // ---------------- v3: 상단 실시간 점수판 (마리오파티 HUD 스타일) ----------------
  function renderScorebar(players) {
    if (!el.scorebarList) return;
    var rk = QS.rankPlayers(players || (engine ? engine.playerList() : []));
    if (!rk.length) { el.scorebarList.innerHTML = ''; return; }
    el.scorebarList.innerHTML = rk.map(function (p) {
      var medal = p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : p.rank;
      return '<div class="sb-card r' + p.rank + (p.connected ? '' : ' off') + '" data-pid="' + QS.esc(p.pid) + '">' +
        '<span class="sb-rank">' + medal + '</span>' +
        '<span class="sb-av">' + QS.avatarHtml(p.avatar) + '</span>' +
        '<span class="sb-nick">' + QS.esc(p.nick) + '</span>' +
        '<b class="sb-score">' + QS.fmt(p.score) + '</b>' +
        '</div>';
    }).join('');
  }

  // ---------------- QR ----------------
  function renderQR(box, text) {
    box.innerHTML = '';
    if (typeof window.qrcode !== 'function') { box.textContent = 'QR 라이브러리 없음'; return; }
    try {
      var qr = window.qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      var n = qr.getModuleCount();
      var d = '';
      for (var r = 0; r < n; r++) {
        for (var c = 0; c < n; c++) {
          if (qr.isDark(r, c)) d += 'M' + c + ',' + r + 'h1v1h-1z';
        }
      }
      var quiet = 2;
      var size = n + quiet * 2;
      box.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" shape-rendering="crispEdges" role="img" aria-label="접속 QR 코드">' +
        '<rect width="' + size + '" height="' + size + '" rx="1" fill="#ffffff"/>' +
        '<path transform="translate(' + quiet + ',' + quiet + ')" d="' + d + '" fill="#14213d"/></svg>';
    } catch (e) {
      box.textContent = 'QR 생성 실패';
    }
  }

  // ---------------- 문제 덱 ----------------
  var posterMap = null;
  function loadPosters() {
    if (posterMap) return Promise.resolve(posterMap);
    return fetch('posters.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      posterMap = (d && d.posters) ? d.posters : {};
      return posterMap;
    }).catch(function () { posterMap = {}; return posterMap; });
  }
  function attachPosters(list) {
    return loadPosters().then(function (map) {
      (list || []).forEach(function (q) {
        var p = map && map[q.id];
        if (p && typeof p === 'object') q.poster = { title: p.title || '', kind: p.kind || '', year: p.year || 0, src: p.src || '', alt: p.alt || ((p.title || '') + ' 포스터') };
      });
      return map;
    });
  }
  function loadDeck() {
    return fetch('questions.json', { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('questions.json 응답 오류 (HTTP ' + res.status + ')');
      return res.json().catch(function () { throw new Error('questions.json 형식이 올바른 JSON이 아니에요.'); });
    }, function () {
      throw new Error('네트워크 오류로 questions.json을 읽지 못했어요.');
    }).then(function (data) {
      var qs = data && data.questions;
      if (!Array.isArray(qs) || qs.length === 0) throw new Error('questions.json에 "questions" 배열이 비어 있어요.');
      qs.forEach(function (q, i) {
        var n = i + 1;
        if (!q || typeof q.question !== 'string' || !q.question.trim()) throw new Error(n + '번 문제에 question(문제)이 없어요.');
        var t = (typeof q.type === 'string') ? q.type : '';
        if (t === 'ox') {
          // v5: O/X — 보기 2개, 정답 0/1. 사진 O/X(image 있음)와 텍스트 O/X(image 없음) 모두 허용
          if (!Array.isArray(q.options) || q.options.length !== 2 || q.options.some(function (o) { return typeof o !== 'string' || !o.trim(); })) {
            throw new Error(n + '번 O/X 문제의 options는 2개여야 해요.');
          }
          if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 1) throw new Error(n + '번 O/X 문제의 answer는 0 또는 1이어야 해요.');
          if (typeof q.image === 'string' && !q.image.trim()) delete q.image;
        } else if (t === 'quad_img') {
          // v4.1: 4칸 사진 — images 4장, 보기 라벨 4개, 정답 0~3
          if (!Array.isArray(q.images) || q.images.length !== 4 || q.images.some(function (o) { return typeof o !== 'string' || !o.trim(); })) {
            throw new Error(n + '번 4칸 사진 문제의 images는 4장이어야 해요.');
          }
          if (!Array.isArray(q.options) || q.options.length !== 4) throw new Error(n + '번 4칸 사진 문제의 options는 4개여야 해요.');
          if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) throw new Error(n + '번 4칸 사진 문제의 answer는 0~3 사이 숫자여야 해요.');
        } else {
          if (!Array.isArray(q.options) || q.options.length !== 4 || q.options.some(function (o) { return typeof o !== 'string' || !o.trim(); })) {
            throw new Error(n + '번 문제의 options는 4개의 보기여야 해요.');
          }
          if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) throw new Error(n + '번 문제의 answer는 0~3 사이 숫자여야 해요.');
        }
        if (typeof q.explanation !== 'string') q.explanation = '';
        if (typeof q.category !== 'string' || !q.category) q.category = '퀴즈';
        if (typeof q.svg !== 'string' || q.svg.indexOf('<svg') !== 0 || q.svg.indexOf('</svg>') < 0) delete q.svg;
        if (t === 'ox') { q.silhouette = false; }
        else if (typeof q.image !== 'string' || !q.image.trim()) delete q.image;
        else q.silhouette = !!q.silhouette;
      });
      // v5.8: '가짜를 찾아라' 분야는 사진 O/X 전용 — 사진(image)이 붙은 O/X 문제만 출제한다
      //       (글 O/X·4지선다는 v5.8에서 '상식' 분야로 옮겼고, 혹시 섞여 들어와도 여기서 걸러 낸다)
      var fakeDrop = [];
      for (var fq = 0; fq < qs.length; fq++) {
        if (qs[fq].category === '가짜를 찾아라' && !(qs[fq].type === 'ox' && qs[fq].image)) fakeDrop.push(fq);
      }
      for (var fd = fakeDrop.length - 1; fd >= 0; fd--) qs.splice(fakeDrop[fd], 1);
      // v4.1: ⚡ 스피드 OX 20 문제 뱅크
      var oxBank = [];
      if (Array.isArray(data.oxBank)) {
        data.oxBank.forEach(function (q, i) {
          if (!q || typeof q.question !== 'string' || !q.question.trim()) return;
          var a = Number(q.answer);
          if (a !== 0 && a !== 1) return;
          oxBank.push({
            id: String(q.id || ('ox' + (i + 1))), topic: String(q.topic || '상식'),
            question: q.question, answer: a, explanation: String(q.explanation || '')
          });
        });
      }
      var sec = Number(data.timeLimitSec);
      if (!(sec > 2)) sec = 20;
      sec = Math.min(120, sec);
      return attachPosters(qs).then(function () {
        return {
          title: data.title || '신영네 파티', questions: qs, oxBank: oxBank, timeLimitMs: Math.round(sec * 1000)
        };
      });
    });
  }

  // ================= 네트워크 (WSS 중계 · MQTT over WebSocket) =================
  var conns = new Map();       // pid -> 가상 연결 객체 { pid, open, send }
  var seen = {};               // pid -> 마지막 수신 시각 (하트비트 감지)
  var hostNet = {
    client: null, gen: 0, ready: false, brokerIdx: 0, tries: 0,
    timer: 0, hbTimer: 0, watchTimer: 0, seq: 0
  };
  var topics = null;

  function setLobbyStatus(text, kind) {
    var box = el.lobbyStatus;
    box.className = 'lobby-status' + (kind ? ' ' + kind : '');
    box.textContent = '';
    if (kind === 'busy') {
      var sp = document.createElement('span');
      sp.className = 'spinner small';
      box.appendChild(sp);
    }
    box.appendChild(document.createTextNode(text));
  }

  function showRetry() { el.retryConnBtn.classList.remove('hidden'); }
  function hideRetry() { el.retryConnBtn.classList.add('hidden'); }

  function updateJoinInfo() {
    el.roomCode.textContent = code;
    var base = location.origin + location.pathname.replace(/[^/]*$/, '');
    var url = base + '?room=' + code;
    el.joinUrl.textContent = url;
    renderQR(el.qrBox, url);
  }

  // 메시지 순서 보호용 일련번호: 폰은 상태 메시지의 _s가 더 오래되면 무시한다.
  function stamp(msg) {
    hostNet.seq++;
    msg._s = hostNet.seq;
    return msg;
  }

  function publishTopic(topic, msg) {
    if (!hostNet.client || !hostNet.ready) return false;
    attachState(msg);
    var text = QS.pack(stamp(msg));
    if (!text) return false;
    return hostNet.client.publish(topic, text);
  }

  function handleHostFail(msg) {
    hostNet.ready = false;
    if (hostNet.client) { try { hostNet.client.end(); } catch (e) {} hostNet.client = null; }
    stopHostHeartbeat();
    if (currentScene === 'lobby') setLobbyStatus(msg, 'err');
    showRetry();
  }

  function connectHostNet() {
    if (DEMO) return;
    hostNet.gen++;
    var g = hostNet.gen;
    clearTimeout(hostNet.timer); hostNet.timer = 0;
    if (hostNet.client) { try { hostNet.client.end(); } catch (e) {} hostNet.client = null; }
    hostNet.ready = false;
    stopHostHeartbeat();
    hideRetry();

    var b = QS.BROKERS[hostNet.brokerIdx % QS.BROKERS.length];
    setLobbyStatus('중계 서버에 연결하는 중… (' + b.label + ')', 'busy');

    var gotOpen = false;
    var client = new QS.Mqtt({
      url: b.url, user: b.user, pass: b.pass,
      clientId: 'qs-host-' + code + '-' + QS.randId(4),
      keepalive: 30, connectTimeout: 6000,
      onConnect: function () {
        if (g !== hostNet.gen) return;
        gotOpen = true;
        hostNet.ready = true;
        hostNet.tries = 0;
        client.subscribe(topics.toHost);
        startHostHeartbeat();
        setLobbyStatus('✅ 중계 서버 연결됨 · 폰으로 접속해 주세요.', 'ok');
        hideRetry();
        if (engine) renderLobby(engine.playerList());
      },
      onMessage: function (topic, text) {
        if (g !== hostNet.gen) return;
        onHostRelayMessage(topic, text);
      },
      onClose: function () {
        if (g !== hostNet.gen) return;
        hostNet.ready = false;
        stopHostHeartbeat();
        hostNet.tries++;
        if (hostNet.tries >= QS.BROKERS.length) {
          hostNet.tries = 0;
          handleHostFail(gotOpen
            ? '중계 서버와의 연결이 끊어졌어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.'
            : '중계 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.');
          return;
        }
        hostNet.brokerIdx = (hostNet.brokerIdx + 1) % QS.BROKERS.length;
        if (gotOpen) setLobbyStatus('⚠ 중계 서버 연결이 끊겨 다시 연결하는 중… (' + QS.BROKERS[hostNet.brokerIdx].label + ')', 'warn');
        hostNet.timer = setTimeout(function () { if (g === hostNet.gen) connectHostNet(); }, gotOpen ? 300 : 80);
      }
    });
    hostNet.client = client;
    client.connect();
  }

  function startHostHeartbeat() {
    stopHostHeartbeat();
    var beat = function () {
      if (!hostNet.client || !hostNet.ready) return;
      // v4: 하트비트에도 현재 stateSeq·phase·qKey 를 실어 보낸다(폰이 어긋나면 sync 요청)
      publishTopic(topics.toPlayers, { t: 'hb', ts: Date.now() });
    };
    beat();
    hostNet.hbTimer = setInterval(beat, 2000);
  }
  function stopHostHeartbeat() {
    if (hostNet.hbTimer) { clearInterval(hostNet.hbTimer); hostNet.hbTimer = 0; }
  }

  // 폰이 9초 넘게 아무 신호도 없으면 오프라인으로 정리
  function startPresenceWatch() {
    if (hostNet.watchTimer) return;
    hostNet.watchTimer = setInterval(function () {
      if (DEMO || !engine || engine.phase === 'final') return;
      var now = Date.now();
      var changed = false;
      var hostBefore = engine.hostPid;
      conns.forEach(function (c, pid) {
        if (now - (seen[pid] || 0) > 9000) {
          conns.delete(pid);
          delete seen[pid];
          engine.setConnected(pid, false);
          changed = true;
        }
      });
      if (changed && engine.phase === 'question') refreshAnswered();
      else if (changed && engine.phase === 'lobby') renderLobby(engine.playerList());
      if (changed && hostBefore !== engine.hostPid) broadcastLobbyCfg();
      if (changed) renderScorebar(engine.playerList());
    }, 1500);
  }

  function onHostRelayMessage(topic, text) {
    var msg = QS.unpack(text);
    if (!msg || !msg.t) return;
    var pid = String(msg.pid == null ? '' : msg.pid).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
    if (!pid) return;
    if (msg.t === 'hello') { onHello(pid, msg); return; }
    if (msg.t === 'ping') { onPing(pid, msg); return; }
    // v4: 내 문제 추가/삭제/목록은 참가자(conns)가 아니어도(QR addq 페이지 포함) 처리
    if (msg.t === 'addq' || msg.t === 'addqDel' || msg.t === 'addqListReq') { handleGuestMessage(pid, msg); return; }
    if (!conns.has(pid)) return; // 모르는 피어의 답안·아이템은 무시
    seen[pid] = Date.now();
    handleGuestMessage(pid, msg);
  }

  // hello / 재접속: 닉네임·아바타로 입장(또는 복구) 후 현재 상태를 바로 회신
  function onHello(pid, msg) {
    if (!pid) return;
    var nick = QS.cleanNick(msg.nick);
    var avatar = QS.cleanAvatar(msg.avatar);

    if (!DEMO) {
      if (!conns.has(pid) && conns.size >= QS.MAX_PLAYERS) {
        sendTo(pid, { t: 'full', reason: '방이 가득 찼어요 (최대 ' + QS.MAX_PLAYERS + '명).' });
        return;
      }
    }

    var prev = engine.getPlayer(pid);
    var wasHere = conns.has(pid) && prev && prev.connected;
    conns.set(pid, { pid: pid, open: true, send: makeConnSend(pid) });
    seen[pid] = Date.now();

    engine.addOrRestore(pid, nick, avatar);
    if (DEMO) {
      var dp = engine.getPlayer(pid);
      if (dp && !dp.isBot && engine.phase === 'lobby') engine.hostPid = pid; // 데모: 폰이 방장
    }
    if (!wasHere) { tvToast('🟢 ' + nick + ' 입장!', 1600); sfx('join'); }

    sendState(pid);
    sendLobbyCfgTo(pid);

    if (engine.phase === 'question' && currentQuestion) {
      refreshAnswered();
      sendTo(pid, { t: 'answered', count: countAnswered(), total: engine.activePlayers().length });
    } else if (engine.phase === 'lobby') renderLobby(engine.playerList());
    renderScorebar(engine.playerList());
  }

  function makeConnSend(pid) {
    return function (m) { sendTo(pid, m); };
  }

  function onPing(pid, msg) {
    var p = engine.getPlayer(pid);
    if (p && conns.has(pid)) {
      seen[pid] = Date.now();
      if (p.connected === false) {
        engine.setConnected(pid, true);
        if (engine.phase === 'lobby') renderLobby(engine.playerList());
        else { sendState(pid); if (engine.phase === 'question') refreshAnswered(); }
      }
      return;
    }
    if (p && !conns.has(pid)) {
      conns.set(pid, { pid: pid, open: true, send: makeConnSend(pid) });
      seen[pid] = Date.now();
      engine.setConnected(pid, true);
      if (engine.phase === 'lobby') renderLobby(engine.playerList());
      else { sendState(pid); if (engine.phase === 'question') refreshAnswered(); }
      return;
    }
    if (msg.nick != null) onHello(pid, msg);
  }

  function countAnswered() {
    var active = engine.activePlayers();
    var done = 0;
    active.forEach(function (p) { if (engine.answers.has(p.pid)) done++; });
    return done;
  }

  function refreshAnswered() {
    if (engine.phase !== 'question' || !currentQuestion) return;
    updateAnswered(countAnswered(), engine.activePlayers().length);
  }

  var itemAckMemo = {}; // pid|kind -> { reqId, ack }

  function handleGuestMessage(pid, msg) {
    if (window.QS && QS.Host52 && QS.Host52.onGuest(pid, msg)) return;
    switch (msg.t) {
      case 'answer': {
        var r = engine.submitAnswer(pid, msg.qIndex, msg.choice, msg.text);
        if (r.ok || r.reason === 'dup') {
          sendTo(pid, { t: 'answerAck', qIndex: msg.qIndex, choice: msg.choice, dup: r.reason === 'dup' });
          renderScorebar(engine.playerList());
        } else {
          sendTo(pid, { t: 'answerResult', ok: false, qIndex: msg.qIndex, reason: r.reason || 'fail' });
        }
        break;
      }
      case 'item': {
        var reqId = String(msg.reqId == null ? '' : msg.reqId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
        var memoKey = pid + '|' + String(msg.kind);
        if (reqId && itemAckMemo[memoKey] && itemAckMemo[memoKey].reqId === reqId) {
          sendTo(pid, itemAckMemo[memoKey].ack);
          break;
        }
        var res = engine.useItem(pid, msg.kind, msg.targetPid);
        if (res.ok && res.data) {
          var d = res.data;
          var ack = { t: 'itemUsedAck', kind: d.kind, toPid: d.toPid, toNick: d.toNick, durationMs: d.durationMs };
          if (d.kind === 'fifty') ack.remove = d.remove;
          if (d.kind === 'double') ack.mult = d.mult;
          if (reqId) itemAckMemo[memoKey] = { reqId: reqId, ack: ack };
        } else {
          sendTo(pid, { t: 'itemReject', kind: msg.kind, targetPid: msg.targetPid, reqId: reqId, reason: res.reason || '사용할 수 없어요.' });
        }
        break;
      }
      case 'pickHi': {
        var hr = engine.pickHighlight(pid, String(msg.cat == null ? '' : msg.cat));
        if (!hr.ok) sendTo(pid, { t: 'pickReject', reason: hr.reason || '지금은 선택할 수 없어요.' });
        break;
      }
      case 'pick': {
        var pr = engine.pickCategory(pid, String(msg.cat == null ? '' : msg.cat));
        if (!pr.ok) sendTo(pid, { t: 'pickReject', reason: pr.reason || '지금은 선택할 수 없어요.' });
        break;
      }
      case 'avatar': {
        if (engine.phase !== 'lobby') { sendTo(pid, { t: 'avatarAck', ok: false, reason: '대기실에서만 아바타를 바꿀 수 있어요.' }); break; }
        var ar = engine.setAvatar(pid, msg.avatar);
        sendTo(pid, { t: 'avatarAck', ok: ar.ok, avatar: ar.avatar || null, reason: ar.reason || '' });
        break;
      }
      case 'stop': {
        engine.submitStop(pid, msg.elapsedMs);
        break;
      }
      case 'cupPick': {
        var cr = engine.submitCup(pid, msg.choice);
        if (!cr.ok && cr.reason !== 'dup') sendTo(pid, { t: 'cupReject', reason: cr.reason || '지금은 고를 수 없어요.' });
        break;
      }
      case 'moleScore': {
        engine.submitMole(pid, msg.score);
        break;
      }
      case 'odd': {
        engine.submitOdd(pid, { cleared: msg.cleared, elapsedMs: msg.elapsedMs, wrongs: msg.wrongs });
        break;
      }
      case 'oddProgress': {
        if (engine.phase === 'odd' && engine.odd) {
          oddProgress[pid] = Math.max(0, Math.min(QS.ODD_STAGES.length, Math.round(Number(msg.cleared) || 0)));
          renderOddDots();
        }
        break;
      }
      case 'traffic': {
        engine.submitTraffic(pid, { ms: msg.ms, falseStart: !!msg.falseStart });
        break;
      }
      case 'simon': {
        var sr = engine.submitSimon(pid, { level: msg.level, taps: msg.taps });
        if (!sr.ok && sr.reason !== 'dup' && sr.reason !== 'stale') sendTo(pid, { t: 'simonReject', reason: sr.reason || '지금은 누를 수 없어요.' });
        break;
      }
      case 'rouletteSpin': {
        var rr = engine.spinRoulette(pid, false);
        if (!rr.ok) sendTo(pid, { t: 'rouletteReject', reason: rr.reason || '지금은 돌릴 수 없어요.' });
        break;
      }
      case 'hostCtl': {
        handleHostCtl(pid, msg);
        break;
      }
      case 'sync': {
        // v4: 폰이 TV stateSeq 와 어긋나면 TV 현재 상태를 즉시 다시 보내 맞춘다
        try { sendState(pid); } catch (e) { reportRenderError('sync', e); }
        break;
      }
      case 'addq': case 'addqDel': case 'addqListReq': {
        handleAddqMessage(pid, msg);
        break;
      }
      case 'bye': {
        if (conns.has(pid)) {
          conns.delete(pid);
          delete seen[pid];
          var hb = engine.hostPid;
          engine.setConnected(pid, false);
          if (engine.phase === 'lobby') renderLobby(engine.playerList());
          else if (engine.phase === 'question') refreshAnswered();
          if (hb !== engine.hostPid) broadcastLobbyCfg();
          renderScorebar(engine.playerList());
        }
        break;
      }
      default: break;
    }
  }

  // v3: 방장 폰 제어 (게임 모드/카테고리/프리셋/시작/다음/새 게임)
  function handleHostCtl(pid, msg) {
    if (window.QS && QS.Host52 && QS.Host52.onHostCtl(pid, msg)) return;
    if (engine.hostPid !== pid) {
      sendTo(pid, { t: 'hostReject', reason: '방장만 바꿀 수 있어요.' });
      return;
    }
    var act = String(msg.action || '');
    if (act === 'cfg') {
      applyCfgPatch(msg.cfg || msg.patch || {});   // v5.4: 라운드 선택 버그 수정 — 구버전 폰(patch)도 함께 호환
      broadcastLobbyCfg();
      sendLobbyCfgTo(pid);
      sfx('select');
    } else if (act === 'start') {
      if (engine.phase !== 'lobby') return;
      if (!canStartNow()) { sendTo(pid, { t: 'hostReject', reason: '참가자를 기다리는 중이에요.' }); return; }
      TTS.init();
      audioUnlock();
      if (window.QS.Host52 && QS.Host52.unlockAll) QS.Host52.unlockAll();
      sfx('start');
      startGameFromState();
    } else if (act === 'next') {
      engine.goNext();
    } else if (act === 'restart') {
      if (engine.phase !== 'final') return;
      if (DEMO) { clearBotTimers(); botEffects.clear(); }
      engine.restart();
    } else if (act === 'again') {
      // v5.3: 같은 멤버로 한 판 더 (폰 방장 버튼)
      if (engine.phase !== 'final') return;
      if (DEMO) { clearBotTimers(); botEffects.clear(); }
      onPlayAgain();
    } else if (act === 'miniTest') {
      // v5.1: 대기실에서 미니게임 바로 체험 (1판 끝나면 점수 복원 후 대기실 복귀)
      if (engine.phase !== 'lobby') { sendTo(pid, { t: 'hostReject', reason: '대기실에서만 미니게임을 체험할 수 있어요.' }); return; }
      var mid = (msg.id && QS.MINIGAME_IDS.indexOf(msg.id) >= 0) ? msg.id : (modeState.miniPick || null);
      engine.startMiniTest(mid);
      sfx('start');
    } else if (act === 'tvctl') {
      // v4: 방장 폰 리모컨 — TV BGM/효과음 토글·랭킹 모달·상태 조회
      var what = String(msg.what || '');
      var A = QS.Audio;
      if (what === 'bgm' && A) {
        try { A.setBgm(!A.bgmOn); } catch (e) {}
        updateAudioBtns();
        tvToast(A.bgmOn ? '🎵 BGM 켬 (폰)' : '🔇 BGM 끔 (폰)', 1200);
      } else if (what === 'sfx' && A) {
        try { A.setSfx(!A.sfxOn); } catch (e2) {}
        updateAudioBtns();
        if (A.sfxOn) sfx('select');
        tvToast(A.sfxOn ? '🔔 효과음 켬 (폰)' : '🔇 효과음 끔 (폰)', 1200);
      } else if (what === 'rank') {
        if (el.rankModal.classList.contains('hidden')) openRankModal(); else closeRankModal();
      } else if (what === 'rankOpen' && el.rankModal.classList.contains('hidden')) {
        openRankModal();
      } else if (what === 'rankClose' && !el.rankModal.classList.contains('hidden')) {
        closeRankModal();
      }
      sendTo(pid, tvStatePayload());
    } else if (act === 'seenReset') {
      if (QS.SeenQ) QS.SeenQ.clear();
      tvToast('🔄 출제 이력(중복 방지)을 초기화했어요', 1800);
      sendTo(pid, tvStatePayload());
    }
  }

  function tvStatePayload() {
    var A = QS.Audio;
    return {
      t: 'tvState',
      bgmOn: A ? !!A.bgmOn : false, sfxOn: A ? !!A.sfxOn : false,
      rankOpen: !el.rankModal.classList.contains('hidden'),
      customQOpen: !el.customQModal.classList.contains('hidden'),
      customQCount: (QS.CustomQ.load() || []).length,
      seenCount: (QS.SeenQ ? QS.SeenQ.count() : 0),
      stateSeq: state.seq, phase: state.phase
    };
  }

  function applyCfgPatch(c) {
    if (!c || typeof c !== 'object') return;
    if (c.mode === 'board' || c.mode === 'classic' || c.mode === 'custom' || c.mode === 'speedox') modeState.mode = c.mode;
    if (c.count != null) {
      var n = Number(c.count);
      if (QS.CLASSIC_COUNTS.indexOf(n) >= 0) modeState.count = n;
    }
    if (c.customStyle === 'board' || c.customStyle === 'classic') modeState.customStyle = c.customStyle;
    if (c.customCount != null) {
      var n2 = Number(c.customCount);
      if (QS.CLASSIC_COUNTS.indexOf(n2) >= 0) modeState.customCount = n2;
    }
    if (c.preset) {
      for (var i = 0; i < QS.PRESETS.length; i++) {
        if (QS.PRESETS[i].id === c.preset) {
          var pc = QS.PRESETS[i].cats;
          modeState.cats = pc ? pc.filter(function (x) { return engine.categories.indexOf(x) >= 0; }) : null;
          break;
        }
      }
    }
    if (c.cats === null) modeState.cats = null;
    else if (Array.isArray(c.cats)) {
      var valid = c.cats.filter(function (x) { return engine.categories.indexOf(x) >= 0; });
      modeState.cats = valid.length === engine.categories.length ? null : valid;
    }
    if (c.miniPick !== undefined) {
      modeState.miniPick = (c.miniPick && QS.MINIGAME_IDS.indexOf(c.miniPick) >= 0) ? c.miniPick : null;
    }
    if (c.rounds != null) {
      modeState.rounds = QS.clampRounds(c.rounds);
      QS.setRoundCount(modeState.rounds);
    }
    updateModeUi();
  }

  function cfgWire() {
    return {
      mode: modeState.mode, count: modeState.count,
      customStyle: modeState.customStyle, customCount: modeState.customCount,
      cats: modeState.cats ? modeState.cats.slice() : null,
      miniPick: modeState.miniPick || null,
      rounds: modeState.rounds
    };
  }

  function lobbyCfgPayload() {
    var counts = {};
    engine.categories.forEach(function (c) {
      counts[c] = 0;
      for (var i = 0; i < engine.all.length; i++) if (engine.all[i].category === c) counts[c]++;
    });
    return {
      t: 'lobbyCfg', cfg: cfgWire(), hostPid: engine.hostPid,
      categories: engine.categories.slice(), counts: counts,
      presets: QS.PRESETS,
      minigames: QS.MINIGAMES,
      miniPlan: engine.miniPlan ? engine.miniPlan.slice() : [],
      customQCount: (QS.CustomQ.load() || []).length,
      customCat: QS.CUSTOMQ_CAT,
      players: engine.playerList()
    };
  }

  function broadcastLobbyCfg() {
    if (!engine) return;
    broadcast(lobbyCfgPayload());
    updateModeUi();
  }

  function sendLobbyCfgTo(pid) {
    if (!engine) return;
    var p = lobbyCfgPayload();
    sendTo(pid, p);
  }

  function canStartNow() {
    var active = engine.activePlayers();
    if (DEMO) return !!demoConn && active.length >= 1;
    return active.length >= 1 && hostNet.ready;
  }

  var bgmGameStarted = false;
  function startGameFromState() {
    if (bgmGameStarted) bgmGameNo = (bgmGameNo + 1) % BGM_PROFILES.length;
    bgmGameStarted = true;
    var opts = { cats: null, count: modeState.count, mode: modeState.mode, miniPick: modeState.miniPick || null, rounds: modeState.rounds };
    setTimeout(function () { mcSayOne(['open1', 'open2']); sfx('roundStart'); }, 350);
    if (modeState.mode === 'speedox') {
      opts.mode = 'speedox';
      var extraOx = QS.CustomQ.toEngine(QS.CustomQ.load());
      engine.setExtraQuestions(extraOx);
      engine.startGame(opts);
      return;
    }
    if (modeState.mode === 'custom') {
      opts.mode = modeState.customStyle === 'classic' ? 'classic' : 'board';
      opts.count = modeState.customCount;
      opts.cats = modeState.cats ? modeState.cats.slice() : null;
    } else if (modeState.mode === 'classic') {
      opts.mode = 'classic';
      opts.count = modeState.count;
    } else {
      opts.mode = 'board';
    }
    var extra = QS.CustomQ.toEngine(QS.CustomQ.load());
    engine.setExtraQuestions(extra);
    if (opts.cats) {
      opts.cats = opts.cats.filter(function (c) { return engine.categories.indexOf(c) >= 0; });
      if (!opts.cats.length) opts.cats = null;
    }
    engine.startGame(opts);
  }

  // 질문 메시지에서 dataURL 사진은 네트워크(PACK_LIMIT) 때문에 빼고 hasFigure 로만 알린다
  function wireQuestionFields(d) {
    var img = d.image || '';
    if (img.indexOf('data:') === 0) img = '';
    return {
      image: img, silhouette: !!d.silhouette, hasFigure: !!d.hasFigure,
      type: d.type || '', images: (d.images && d.images.length) ? d.images.slice() : null,
      tensionMs: d.tensionMs || QS.TENSION_MS,
      poster: d.poster ? { title: d.poster.title || '', kind: d.poster.kind || '', alt: d.poster.alt || '', src: (d.poster.src || '').indexOf('data:') === 0 ? '' : (d.poster.src || '') } : null
    };
  }

  function sendTo(pid, msg) {
    if (!pid) return;
    if (DEMO) {
      if (demoConn && pid === demoConn.__pid) postToPhone(attachState(msg));
      return;
    }
    publishTopic(topics.toPlayer(pid), msg);
  }

  function broadcast(msg) {
    if (DEMO) { postToPhone(attachState(msg)); return; }
    publishTopic(topics.toPlayers, msg);
  }

  function sendState(pid) {
    var p = engine.getPlayer(pid);
    if (!p) return;
    if (window.QS && QS.Host52 && QS.Host52.onSendState(pid)) return;
    var used = engine.usedOf(pid);
    var players = engine.playerList();

    if (engine.phase === 'lobby') {
      sendTo(pid, { t: 'lobby', players: players, hostPid: engine.hostPid, cfg: cfgWire() });
      return;
    }
    if (engine.phase === 'pick' && engine.pick) {
      sendTo(pid, engine.pickPayload(engine.pick));
      return;
    }
    if (engine.phase === 'board' && lastBoardData) {
      var bd = {};
      for (var bk in lastBoardData) if (Object.prototype.hasOwnProperty.call(lastBoardData, bk)) bd[bk] = lastBoardData[bk];
      bd.ms = Math.max(0, (lastBoardData._at ? (lastBoardData._at + lastBoardData.ms) : Date.now()) - Date.now());
      delete bd._at;
      bd.hostPid = engine.hostPid;
      sendTo(pid, bd);
      return;
    }
    if (engine.phase === 'cup' && lastCupData) {
      sendTo(pid, lastCupData);
      return;
    }
    if (engine.phase === 'cupPick' && lastCupPickData) {
      sendTo(pid, lastCupPickData);
      return;
    }
    if (engine.phase === 'cupResult' && lastCupResultData) {
      sendTo(pid, lastCupResultData);
      return;
    }
    if (engine.phase === 'mole' && lastMoleData) {
      sendTo(pid, lastMoleData);
      return;
    }
    if (engine.phase === 'moleResult' && lastMoleResultData) {
      sendTo(pid, lastMoleResultData);
      return;
    }
    if (engine.phase === 'odd' && lastOddData) {
      var od = {};
      for (var ok in lastOddData) if (Object.prototype.hasOwnProperty.call(lastOddData, ok)) od[ok] = lastOddData[ok];
      var orem = Math.max(0, lastOddData._endAt - Date.now());
      od.ms = orem; od.remainingMs = orem;
      delete od._endAt;
      sendTo(pid, od);
      return;
    }
    if (engine.phase === 'oddResult' && lastOddResultData) {
      sendTo(pid, lastOddResultData);
      return;
    }
    if (engine.phase === 'traffic' && lastTrafficData) {
      var td = {};
      for (var tk in lastTrafficData) if (Object.prototype.hasOwnProperty.call(lastTrafficData, tk)) td[tk] = lastTrafficData[tk];
      var tNow = Date.now();
      td.delayMs = Math.max(0, lastTrafficData._greenAt - tNow);
      // v5.5: 재접속 폰이 남은 유예만 카운트하도록 sentAt/startAt을 지금 기준으로 갱신
      td.sentAt = tNow;
      td.startAt = tNow + Math.max(0, (Number(lastTrafficData.startAt) || 0) - tNow);
      delete td._greenAt;
      sendTo(pid, td);
      return;
    }
    if (engine.phase === 'trafficResult' && lastTrafficResultData) {
      sendTo(pid, lastTrafficResultData);
      return;
    }
    if (engine.phase === 'simon' && lastSimonStartData) {
      var snNow = Date.now();
      var snd = {};
      for (var sk0 in lastSimonStartData) if (Object.prototype.hasOwnProperty.call(lastSimonStartData, sk0)) snd[sk0] = lastSimonStartData[sk0];
      // v5.5: 재접속 폰이 남은 유예만 카운트하도록 sentAt/startAt을 지금 기준으로 갱신
      snd.sentAt = snNow;
      snd.startAt = snNow + Math.max(0, (Number(lastSimonStartData.startAt) || 0) - snNow);
      snd.graceUntil = snd.startAt;
      sendTo(pid, snd);
      if (lastSimonLevelData) sendTo(pid, lastSimonLevelData);
      return;
    }
    if (engine.phase === 'simonResult' && lastSimonResultData) {
      sendTo(pid, lastSimonResultData);
      return;
    }
    if (engine.phase === 'stop' && lastStopData) {
      var sd = {};
      for (var sk in lastStopData) if (Object.prototype.hasOwnProperty.call(lastStopData, sk)) sd[sk] = lastStopData[sk];
      sd.endAt = Date.now() + Math.max(0, lastStopData._endAt - Date.now());
      sd.startAt = Date.now() - Math.max(0, Date.now() - lastStopData._startAt);
      sd.hostPid = engine.hostPid;
      sendTo(pid, sd);
      return;
    }
    if (engine.phase === 'stopResult' && lastStopResultData) {
      var sr = {};
      for (var sk2 in lastStopResultData) if (Object.prototype.hasOwnProperty.call(lastStopResultData, sk2)) sr[sk2] = lastStopResultData[sk2];
      sr.autoNextMs = Math.max(0, (lastStopResultData._at || Date.now()) + lastStopResultData.autoNextMs - Date.now());
      sr.hostPid = engine.hostPid;
      sendTo(pid, sr);
      return;
    }
    if (engine.phase === 'roulette' && lastRouletteData) {
      sendTo(pid, lastRouletteData);
      return;
    }
    if (engine.phase === 'rouletteResult' && lastRouletteResultData) {
      sendTo(pid, lastRouletteResultData);
      return;
    }
    if (engine.phase === 'question' && currentQuestion) {
      var a = engine.answers.get(pid);
      var wf = wireQuestionFields(currentQuestion);
      sendTo(pid, {
        t: 'question', index: currentQuestion.index, total: currentQuestion.total,
        category: currentQuestion.category, question: currentQuestion.question,
        options: currentQuestion.options, limitMs: currentQuestion.limitMs,
        remainingMs: Math.max(0, currentQuestion.deadline - Date.now()),
        mode: currentQuestion.mode, round: currentQuestion.round, roundMult: currentQuestion.roundMult,
        mult: currentQuestion.mult, roundName: currentQuestion.roundName, roundIcon: currentQuestion.roundIcon,
        itemRound: currentQuestion.itemRound, inRoundNo: currentQuestion.inRoundNo, inRoundOf: currentQuestion.inRoundOf,
        finalRound: !!currentQuestion.finalRound, totalRounds: currentQuestion.totalRounds || 0,
        hasFigure: wf.hasFigure, image: wf.image, silhouette: wf.silhouette, poster: wf.poster,
        type: wf.type, images: wf.images, tensionMs: wf.tensionMs,
        hintRemove: (typeof currentQuestion.hintRemove === 'number') ? currentQuestion.hintRemove : -1,
        hostPid: engine.hostPid,
        players: players,
        you: {
          used: used, answered: !!a, choice: a ? a.choice : null, text: a && a.text ? a.text : null,
          doubleActive: !!engine.doubleActive[pid],
          fiftyRemoved: engine.fiftyRemoved[pid] || null
        }
      });
      return;
    }
    if (engine.phase === 'reveal' && revealData) {
      sendTo(pid, {
        t: 'reveal', index: revealData.index, total: revealData.total, answer: revealData.answer,
        optionText: revealData.optionText, answerText: revealData.answerText || '',
        type: revealData.type || '', images: revealData.images || null,
        explanation: revealData.explanation,
        category: revealData.category || (currentQuestion ? currentQuestion.category : ''),
        results: revealData.results, ranking: QS.rankPlayers(players), isLast: revealData.isLast,
        roundEnd: revealData.roundEnd, mode: revealData.mode, round: revealData.round,
        roundMult: revealData.roundMult, roundName: revealData.roundName, roundIcon: revealData.roundIcon,
        itemRound: revealData.itemRound, inRoundNo: revealData.inRoundNo, inRoundOf: revealData.inRoundOf,
        finalRound: !!revealData.finalRound, totalRounds: revealData.totalRounds || 0,
        autoNextMs: Math.max(0, (engine.revealAutoNextMs || engine.autoNextMs) - (Date.now() - engine.revealAt)),
        hostPid: engine.hostPid, players: players, you: { used: used }
      });
      return;
    }
    if (engine.phase === 'final') {
      sendTo(pid, { t: 'final', ranking: QS.rankPlayers(players), mode: engine.mode,
        modeLabel: engine.mode === 'board' ? ((engine.totalRounds || 5) + '라운드 보드') : (engine.mode === 'speedox' ? '⚡ 스피드 OX 20' : ('클래식 ' + engine.seq.length + '문제')),
        hostPid: engine.hostPid });
    }
  }

  // ================= 데모 모드 (폰 iframe + 봇 3명) =================
  var demoConn = null;
  var demoFrame = null;
  var demoBots = [];
  var botTimers = [];
  var botEffects = new Map();
  var demoPickTimer = 0;
  var demoAutoTimer = 0;

  function postToPhone(msg) {
    if (!demoFrame || !demoFrame.contentWindow) return;
    try { demoFrame.contentWindow.postMessage({ source: 'qs-host', msg: msg }, '*'); } catch (e) {}
  }

  function isBotPid(pid) {
    for (var i = 0; i < demoBots.length; i++) if (demoBots[i].pid === pid) return true;
    return false;
  }

  function clearBotTimers() {
    botTimers.forEach(function (t) { clearTimeout(t); });
    botTimers = [];
    if (demoPickTimer) { clearTimeout(demoPickTimer); demoPickTimer = 0; }
    if (demoAutoTimer) { clearTimeout(demoAutoTimer); demoAutoTimer = 0; }
  }

  function setupDemo() {
    document.body.classList.add('demo');
    el.phoneDock.classList.remove('hidden');
    demoFrame = document.createElement('iframe');
    demoFrame.className = 'phone-frame';
    demoFrame.src = 'play.html?demo=1';
    demoFrame.title = '내 폰 미리보기';
    el.phoneSlot.appendChild(demoFrame);

    window.addEventListener('message', function (e) {
      var d = e.data;
      if (!d || d.source !== 'qs-guest') return;
      if (d.hello) {
        if (!demoConn) demoConn = { pid: null, open: true, send: function (m) { postToPhone(m); }, close: function () {} };
        demoConn.__pid = String(d.hello.pid == null ? '' : d.hello.pid).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || QS.uid('p');
        onHello(demoConn.__pid, d.hello);
      } else {
        if (!demoConn) return;
        if (d.msg) {
          seen[demoConn.__pid] = Date.now();
          handleGuestMessage(demoConn.__pid, d.msg);
        }
      }
    });

    el.qrWrap.classList.add('hidden');
    el.roomCodeRow.classList.add('hidden');
    el.joinUrl.classList.add('hidden');
    // v4: 데모에서도 폰이 하트비트(stateSeq·phase·qKey)를 받아 어긋나면 sync 요청하도록 보낸다
    setInterval(function () {
      if (currentScene === 'loading') return;
      postToPhone(attachState({ t: 'hb', ts: Date.now() }));
    }, 2000);
    var kicker = document.querySelector('.kicker');
    if (kicker) kicker.textContent = '🎮 데모 연습 모드 — TV 화면과 폰 화면을 한 화면에서 같이 체험해요';
    el.lobbyNote.textContent = '데모 모드예요. 오른쪽 폰 화면에서 닉네임을 정해 입장하면 봇 3명과 함께 연습 게임을 할 수 있어요. 방장 폰 제어도 그대로 체험돼요!';
    setLobbyStatus('✅ 데모 모드 · 봇 3명 대기 중', 'ok');
    hideRetry();

    demoBots = [
      { pid: 'bot_minsu', nick: '봇 민수', avatar: 'pikachu', acc: 0.6, skill: 0.45 },
      { pid: 'bot_jisu', nick: '봇 지수', avatar: 'eevee', acc: 0.7, skill: 0.8 },
      { pid: 'bot_hyunwoo', nick: '봇 현우', avatar: 'charizard', acc: 0.45, skill: 0.25 }
    ];
    demoBots.forEach(function (b) {
      var p = engine.addOrRestore(b.pid, b.nick, b.avatar);
      p.isBot = true;
    });
    engine.hostPid = null;
    renderLobby(engine.playerList());
  }

  function scheduleBots(qd) {
    clearBotTimers();
    var q = engine.curQ;
    if (!q) return;
    demoBots.forEach(function (b) {
      if (!engine.getPlayer(b.pid) || !engine.getPlayer(b.pid).connected) return;
      var maxDelay = Math.max(3000, engine.limitMs - 2500);
      var delay = 2200 + Math.random() * (maxDelay - 2200);
      var maxChoice = (q.type === 'ox') ? 2 : 4;
      var ansNow = (typeof engine.curAns === 'number' && engine.curAns >= 0) ? engine.curAns : q.answer;
      var wantCorrect = Math.random() < b.acc;
      var choice;
      if (wantCorrect) choice = ansNow;
      else { do { choice = Math.floor(Math.random() * maxChoice); } while (choice === ansNow); }

      var t = setTimeout(function () {
        if (engine.phase !== 'question' || engine.qIndex !== qd.index) return;
        var eff = botEffects.get(b.pid);
        if (eff && eff.until > Date.now() && eff.kind === 'freeze') {
          var retry = setTimeout(function () {
            if (engine.phase !== 'question' || engine.qIndex !== qd.index) return;
            submitBot(b, qd.index, choice, false);
          }, Math.max(200, eff.until - Date.now() + 200));
          botTimers.push(retry);
          return;
        }
        var fogged = !!(eff && eff.until > Date.now() && eff.kind === 'fog');
        submitBot(b, qd.index, choice, fogged);
      }, delay);
      botTimers.push(t);
    });

    // 봇 아이템 사용 (아이템전 라운드에서만, 각 1회)
    if (!engine.isItemRoundNow()) return;
    demoBots.forEach(function (b) {
      ['freeze', 'fog', 'shuffle'].forEach(function (kind) {
        if (engine.hasUsed(b.pid, kind)) return;
        if (Math.random() > 0.4) return;
        var delay = 3500 + Math.random() * Math.max(1000, engine.limitMs - 9000);
        var t = setTimeout(function () {
          if (engine.phase !== 'question' || engine.qIndex !== qd.index) return;
          if (engine.hasUsed(b.pid, kind)) return;
          if (!engine.isItemRoundNow()) return;
          var targets = engine.activePlayers().filter(function (p) { return p.pid !== b.pid; });
          if (!targets.length) return;
          var target = targets[Math.floor(Math.random() * targets.length)];
          engine.useItem(b.pid, kind, target.pid);
        }, delay);
        botTimers.push(t);
      });
    });
  }

  function submitBot(b, qIndex, choice, fogged) {
    if (engine.phase !== 'question' || engine.qIndex !== qIndex) return;
    var c = choice;
    if (fogged && Math.random() < 0.7) {
      var q = engine.curQ;
      var ansNow2 = (typeof engine.curAns === 'number' && engine.curAns >= 0) ? engine.curAns : q.answer;
      var maxC = (q.type === 'ox') ? 2 : 4;
      c = Math.floor(Math.random() * maxC);
      if (c === ansNow2 && Math.random() < 0.85) c = (c + 1 + Math.floor(Math.random() * (maxC - 1))) % maxC;
    }
    engine.submitAnswer(b.pid, qIndex, c);
  }

  // ================= 엔진 이벤트 =================
  function handleEngineEvent(type, data) {
    if (window.QS && QS.Host52 && QS.Host52.onEngineEvent(type, data)) return;
    switch (type) {
      case 'lobby':
        TTS.stop();
        clearBotTimers();
        botEffects.clear();
        itemAckMemo = {};
        currentQuestion = null; revealData = null; lastBoardData = null; lastStopData = null; lastRouletteData = null;
        lastStopResultData = null; lastRouletteResultData = null;
        lastCupData = null; lastCupPickData = null; lastCupResultData = null; lastMoleData = null; lastMoleResultData = null;
        lastOddData = null; lastOddResultData = null; lastTrafficData = null; lastTrafficResultData = null;
        lastSimonStartData = null; lastSimonLevelData = null; lastSimonResultData = null;
        clearCupTimers(); stopMoleClock(); clearOddTimers(); clearTrafficTimers(); clearSimonTimers();
        if (window.QS && QS.Host52 && QS.Host52.reset) QS.Host52.reset();
        beginState('lobby', 'LOBBY');
        showScene('lobby');
        renderLobby(data.players || engine.playerList());
        bgmFor('lobby');
        broadcast({ t: 'lobby', players: data.players || engine.playerList(), hostPid: engine.hostPid, cfg: cfgWire() });
        broadcastLobbyCfg();
        break;

      case 'pick':
        handlePickEvent(data);
        break;

      case 'pickHi':
        handlePickHi(data);
        break;

      case 'board':
        handleBoardEvent(data);
        break;

      case 'stopStart':
        handleStopStart(data);
        break;

      case 'stopAnswered':
        broadcast({ t: 'stopAnswered', count: data.count, total: data.total });
        updateStopDots(data.count, data.total);
        break;

      case 'stopResult':
        handleStopResult(data);
        break;

      case 'cupStart':
        handleCupStart(data);
        break;

      case 'cupPick':
        handleCupPick(data);
        break;

      case 'cupAnswered':
        broadcast({ t: 'cupAnswered', count: data.count, total: data.total });
        break;

      case 'cupResult':
        handleCupResult(data);
        break;

      case 'moleStart':
        handleMoleStart(data);
        break;

      case 'moleScore':
        broadcast({ t: 'moleScore', count: data.count, total: data.total });
        updateMoleDots(data.count, data.total);
        break;

      case 'moleResult':
        handleMoleResult(data);
        break;

      case 'oddStart':
        handleOddStart(data);
        break;

      case 'oddAnswered':
        broadcast({ t: 'oddAnswered', count: data.count, total: data.total });
        renderOddDots();
        break;

      case 'oddResult':
        handleOddResult(data);
        break;

      case 'trafficStart':
        handleTrafficStart(data);
        break;

      case 'trafficAnswered':
        broadcast({ t: 'trafficAnswered', count: data.count, total: data.total });
        renderTrafficDots();
        break;

      case 'trafficResult':
        handleTrafficResult(data);
        break;

      case 'simonStart':
        handleSimonStart(data);
        break;

      case 'simonLevel':
        handleSimonLevel(data);
        break;

      case 'simonInput':
        handleSimonInput(data);
        break;

      case 'simonAnswered':
        broadcast({ t: 'simonAnswered', count: data.count, total: data.total, pid: data.pid, ok: !!data.ok, level: data.level });
        break;

      case 'simonResult':
        handleSimonResult(data);
        break;

      case 'roulette':
        handleRoulette(data);
        break;

      case 'rouletteResult':
        handleRouletteResult(data);
        break;

      case 'question': {
        currentQuestion = data;
        if (DEMO) botEffects.clear();
        beginState('question', qKeyForQuestion(data));
        // v4: TV DOM 전환·렌더링 완료 → 예외는 삼키지 않고 기록 + fallback 렌더 → 그 직후 브로드캐스트
        try {
          showScene('question');
          renderQuestion(data);
        } catch (err) {
          reportRenderError('question', err);
          try { fallbackRenderQuestion(data); } catch (e2) { reportRenderError('question-fallback', e2); }
        }
        try {
          var wf = wireQuestionFields(data);
          broadcast({
            t: 'question', index: data.index, total: data.total, category: data.category,
            question: data.question, options: data.options, limitMs: data.limitMs,
            mode: data.mode, round: data.round, roundMult: data.roundMult, mult: data.mult,
            roundName: data.roundName, roundIcon: data.roundIcon, itemRound: data.itemRound,
            inRoundNo: data.inRoundNo, inRoundOf: data.inRoundOf,
            finalRound: !!data.finalRound, totalRounds: data.totalRounds || 0,
            hasFigure: wf.hasFigure, image: wf.image, silhouette: wf.silhouette, poster: wf.poster,
            type: wf.type, images: wf.images, tensionMs: wf.tensionMs,
            hintRemove: (typeof data.hintRemove === 'number') ? data.hintRemove : -1,
            hostPid: engine.hostPid,
            players: engine.playerList()
          });
        } catch (e4) { reportRenderError('question-broadcast', e4); }
        bgmFor('question', data.round);
        if (data.roundMult > 1) sfx('gold');
        if (DEMO) scheduleBots(data);
        if (TTS.enabled) TTS.speak('문제 ' + (data.index + 1) + '번. ' + data.question);
        // v5.3: MC 멘트 — 라운드 첫 문제(라운드 멘트) / 중간 문제는 가끔 문제 멘트
        if (data.mode === 'board' && data.inRoundNo === 1) {
          if (data.finalRound) mcSay('round_final2x');
          else if (data.roundMult > 1) mcSay('round_chance');
          else if (data.itemRound) mcSay('round_item');
          else mcSay('round_start');
        } else if (data.index > 0 && (data.index % 2 === 1)) {
          mcSayOne(['q1', 'q2']);
        }
        renderScorebar(engine.playerList());
        break;
      }

      case 'answered':
        updateAnswered(data.count, data.total);
        broadcast({ t: 'answered', count: data.count, total: data.total });
        renderScorebar(engine.playerList());
        if (data.total > 0 && data.count >= data.total) mcSayOne(['all1', 'all2']);
        break;

      case 'reveal': {
        revealData = data;
        stopTension();
        if (DEMO) { clearBotTimers(); botEffects.clear(); }
        beginState('reveal', qKeyForQuestion(data));
        try {
          showScene('reveal');
          renderReveal(data);
        } catch (err) {
          reportRenderError('reveal', err);
          try { fallbackRenderReveal(data); } catch (e2) { reportRenderError('reveal-fallback', e2); }
        }
        try {
          broadcast({
            t: 'reveal', index: data.index, total: data.total, answer: data.answer,
            optionText: data.optionText, answerText: data.answerText || '',
            type: data.type || '', images: data.images || null,
            explanation: data.explanation,
            category: data.category || (currentQuestion ? currentQuestion.category : ''),
            results: data.results, ranking: data.ranking, isLast: data.isLast,
            roundEnd: data.roundEnd, mode: data.mode, round: data.round, roundMult: data.roundMult,
            roundName: data.roundName, roundIcon: data.roundIcon, itemRound: data.itemRound,
            inRoundNo: data.inRoundNo, inRoundOf: data.inRoundOf,
            finalRound: !!data.finalRound, totalRounds: data.totalRounds || 0,
            autoNextMs: data.autoNextMs, hostPid: engine.hostPid, players: engine.playerList()
          });
        } catch (e4) { reportRenderError('reveal-broadcast', e4); }
        (function () {
          var anyCorrect = false, maxCombo = 0;
          (data.results || []).forEach(function (r) { if (r.correct) anyCorrect = true; if (r.combo > maxCombo) maxCombo = r.combo; });
          sfx(anyCorrect ? 'correct' : 'wrong');
          // v5.3: 콤보 배지·불꽃 연출 + MC 멘트
          if (maxCombo >= 2) {
            sfx('comboFlame', { n: maxCombo }); fxBurst('🔥');
            mcSay(maxCombo >= 3 ? (Math.random() < 0.5 ? 'combo3' : 'combo_b') : 'combo2');
          } else if (anyCorrect) mcSayOne(['corr1', 'corr2', 'correct']);
          else mcSayOne(['wr1', 'wr2', 'wrong']);
        })();
        bgm(null);
        if (TTS.enabled) TTS.speak((data.type === 'short' ? ('정답은 ' + data.optionText + '! ') : ('정답은 ' + QS.LETTERS[data.answer] + ', ' + data.optionText + '! ')) + data.explanation);
        renderScorebar(engine.playerList());
        break;
      }

      case 'final':
        if (DEMO) { clearBotTimers(); botEffects.clear(); }
        beginState('final', 'FINAL');
        try {
          showScene('final');
          renderFinal(data);
        } catch (err) { reportRenderError('final', err); }
        try {
          broadcast({
            t: 'final', ranking: data.ranking, mode: data.mode, modeLabel: data.modeLabel, hostPid: engine.hostPid
          });
        } catch (e4) { reportRenderError('final-broadcast', e4); }
        sfx('win');
        bgmFor('result');
        mcSayOne(['fwin1', 'fwin2', 'win']);
        if (TTS.enabled) TTS.speak('게임 종료! 우승자는 ' + (data.ranking[0] ? data.ranking[0].nick : '없음') + '입니다. 축하합니다!');
        break;

      case 'itemUsed':
        handleItemUsed(data);
        break;

      default: break;
    }
  }

  function handlePickEvent(p) {
    if (DEMO) clearBotTimers();
    pickHighlightCat = p.highlight || null;
    beginState('board', 'R' + p.round + '-PICK');
    lastPickData = {
      t: 'pick', round: p.round, picker: p.picker, candidates: p.candidates,
      ms: p.ms, deadline: p.deadline, roundInfo: p.roundInfo, highlight: p.highlight || null,
      board: p.board, hostPid: engine.hostPid, players: engine.playerList()
    };
    var pickerPid = p.picker ? p.picker.pid : null;
    try {
      showScene('board');
      renderBoard(p.board, { nextRound: p.round, animate: true, pickerPid: pickerPid });
      el.boardChip.textContent = p.roundInfo ? ('R' + p.round + '/' + ((engine && engine.totalRounds) || 5) + ' 입장 준비 · ' + p.roundInfo.tag.replace(/^R\d+\s*/, '')) : ('R' + p.round + ' 입장 준비');
      mcSay('pick_lowest');
      el.boardNextInfo.textContent = boardRoundFootText(p.round);
    } catch (err) { reportRenderError('pick', err); }
    bgm('board');
    sfx('round');
    broadcast(lastPickData);

    var nick = p.picker ? p.picker.nick : '';
    startBoardCountdown(p.deadline, function (sec) {
      if (pickHighlightCat) {
        el.boardMsg.textContent = nick + '님이 \'' + pickHighlightCat + '\' 선택 중… 확정 버튼을 기다리는 중 (' + sec + '초)';
      } else {
        el.boardMsg.textContent = nick + '님이 다음 분야를 고르는 중… (' + sec + '초)';
      }
      el.boardCount.textContent = sec > 0 ? '⏱ ' + sec : '⏱ 0';
    });

    if (DEMO && p.picker && isBotPid(p.picker.pid)) {
      // 데모: 봇이 꼴찌면 2.5초쯤 뒤 스스로 고른다
      demoPickTimer = setTimeout(function () {
        demoPickTimer = 0;
        if (engine.phase !== 'pick' || !engine.pick) return;
        var cands = engine.pick.candidates || [];
        if (!cands.length) return;
        var c = cands[Math.floor(Math.random() * cands.length)];
        engine.pickHighlight(engine.pick.pickerPid, c);
        var t2 = setTimeout(function () {
          if (engine.phase === 'pick' && engine.pick) engine.pickCategory(engine.pick.pickerPid, c);
        }, 900);
        botTimers.push(t2);
      }, 2500);
    }
  }

  function handlePickHi(d) {
    pickHighlightCat = d.cat;
    lastPickData && (lastPickData.highlight = d.cat);
    var nick = '';
    if (engine.pick) { var pk = engine.getPlayer(engine.pick.pickerPid); if (pk) nick = pk.nick; }
    el.boardMsg.textContent = (nick || '꼴찌') + '님이 \'' + d.cat + '\' 선택 중… 확정 버튼을 기다리는 중';
    sfx('select');
    broadcast({ t: 'pickHi', cat: d.cat, pickerPid: d.pickerPid, round: d.round, deadline: d.deadline });
  }

  function handleBoardEvent(d) {
    if (boardRaf) { cancelAnimationFrame(boardRaf); boardRaf = 0; }
    pickHighlightCat = null;
    beginState('board', 'R' + d.round + '-GO');
    lastBoardData = {
      t: 'board', round: d.round, category: d.category, auto: d.auto, picker: d.picker,
      roundInfo: d.roundInfo, ms: d.ms, board: d.board, _at: Date.now(), hostPid: engine.hostPid
    };
    try {
      if (currentScene !== 'board') showScene('board');
      renderBoard(d.board, { nextRound: d.round, animate: false, pickerPid: null });
      el.boardChip.textContent = 'R' + d.round + '/' + ((engine && engine.totalRounds) || 5) + ' 시작 준비 완료!';
      el.boardMsg.textContent = '분야: ' + d.category + (d.auto ? ' (자동 선택)' : '') + ' — 곧 시작합니다!';
      el.boardCount.textContent = '';
      el.boardNextInfo.textContent = boardRoundFootText(d.round);
    } catch (err) { reportRenderError('board', err); }
    sfx('pick');
    broadcast(lastBoardData);
  }

  function startBoardCountdown(deadline, onTick) {
    boardMsgDeadline = deadline;
    if (boardRaf) { cancelAnimationFrame(boardRaf); boardRaf = 0; }
    var tick = function () {
      if (!engine || engine.phase !== 'pick') { boardRaf = 0; return; }
      var rem = Math.max(0, boardMsgDeadline - Date.now());
      var sec = Math.ceil(rem / 1000);
      onTick(sec);
      if (rem > 30) boardRaf = requestAnimationFrame(tick);
      else boardRaf = 0;
    };
    tick();
  }

  // ---------- v5.1: 야바위 컵 섞기 (우드 테이블 · 입체 마술 컵 · 황금 별 공 · 호 궤적 스왑) ----------
  var MG_ASSET = 'assets/minigames/';
  function clearCupTimers() {
    for (var i = 0; i < cupTimers.length; i++) clearTimeout(cupTimers[i]);
    cupTimers = [];
  }
  function capItems() { return el.cupTrack ? el.cupTrack.querySelectorAll('.cup-item') : []; }
  function cupSlotLeft(slot, n) { return (slot * 100 / n) + '%'; }
  function positionCups() {
    var items = capItems();
    var n = cupSlots.length;
    for (var i = 0; i < items.length; i++) {
      var cid = Number(items[i].getAttribute('data-cup'));
      items[i].style.left = cupSlotLeft(cupSlots[cid], n);
      items[i].style.width = (100 / n) + '%';
    }
    var ball = document.getElementById('cupBall');
    if (ball) ball.style.width = (100 / n) + '%';
  }
  function placeCupBall(slot) {
    var ball = document.getElementById('cupBall');
    if (!ball) return;
    var n = cupSlots.length;
    ball.style.left = cupSlotLeft(slot, n);
    ball.style.width = (100 / n) + '%';
  }
  function spawnCupSparkles() {
    var ballEl = document.getElementById('cupBall');
    if (!ballEl) return;
    for (var i = 0; i < 16; i++) {
      (function () {
        var s = document.createElement('i');
        s.className = 'cup-spark';
        var ang = Math.random() * Math.PI * 2, dist = 38 + Math.random() * 96;
        s.style.setProperty('--tx', Math.round(Math.cos(ang) * dist) + 'px');
        s.style.setProperty('--ty', Math.round(Math.sin(ang) * dist - 18) + 'px');
        s.style.animationDelay = (Math.random() * 0.14) + 's';
        ballEl.appendChild(s);
        setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 1500);
      })();
    }
  }
  // 컵 스왑: a,b 는 '자리(슬롯)' 번호. 그 자리에 있는 두 컵이 호(arc)를 그리며 앞뒤 z-index 를 교차한다.
  function cupAtSlot(slot) {
    for (var c = 0; c < cupSlots.length; c++) if (cupSlots[c] === slot) return c;
    return -1;
  }
  function animateCupSwap(slotA, slotB, swapMs, ord) {
    var items = capItems(), n = cupSlots.length;
    var ca = cupAtSlot(slotA), cb = cupAtSlot(slotB);
    if (ca < 0 || cb < 0) return;
    var trackW = el.cupTrack ? el.cupTrack.clientWidth : 0;
    var cellW = trackW / n;
    var dur = Math.max(220, swapMs * 0.84);
    var arcH = Math.max(54, Math.min(150, trackW * 0.13));
    var over = (Math.random() < 0.5) ? ca : cb;
    cupSlots[ca] = slotB; cupSlots[cb] = slotA;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], cid = Number(it.getAttribute('data-cup'));
      if (cid !== ca && cid !== cb) continue;
      var from = (cid === ca) ? slotA : slotB, to = (cid === ca) ? slotB : slotA;
      var dx = (from - to) * cellW;
      it.style.left = cupSlotLeft(to, n);
      var isOver = (cid === over);
      it.style.zIndex = isOver ? '6' : '3';
      var arc = isOver ? arcH : -arcH * 0.30;
      var tilt = isOver ? (dx > 0 ? 9 : -9) : (dx > 0 ? -5 : 5);
      if (it.animate) {
        try {
          it.animate([
            { transform: 'translate3d(' + dx + 'px,0,0) rotate(0deg)' },
            { transform: 'translate3d(' + (dx * 0.5) + 'px,' + (-arc) + 'px,0) rotate(' + tilt + 'deg)', offset: 0.5 },
            { transform: 'translate3d(0,0,0) rotate(0deg)' }
          ], { duration: dur, easing: 'cubic-bezier(.42,.02,.58,.98)', fill: 'none' });
        } catch (e) {}
      }
    }
    cupTimers.push(setTimeout(function () {
      var its = capItems();
      for (var k = 0; k < its.length; k++) if (its[k].style.zIndex !== '5') its[k].style.zIndex = '2';
    }, dur + 40));
    // v5.4: 컵 섞기 효과음 — audio.js 쿨다운 가드(170ms)로 겹쳐 재생되지 않는다
    sfx('cupShuffle', { d: ord || 0 });
  }
  function miniChipText(prefix, p) {
    if (p && p.test) return prefix + ' 대기실 체험';
    return prefix + ' R' + ((p && p.round) || 1) + ' 보너스 미니게임';
  }
  function handleCupStart(p) {
    lastCupData = p; lastCupPickData = null; lastCupResultData = null;
    clearCupTimers(); stopMoleClock();
    beginState('cup', 'R1-CUP');
    try {
      showScene('cup');
      el.cupRoundChip.textContent = miniChipText('🥤', p);
      el.cupTitle.textContent = '공은 어느 컵에 있을까요?';
      var n = p.cups || 3;
      el.cupSub.innerHTML = '공 위치를 잘 보고, 섞인 뒤 폰에서 <b>1 ~ ' + n + '</b> 중 하나를 고르세요! 정답 <b>+' + (QS.CUP_BONUS || 100) + '점</b>';
      el.cupResultBox.classList.add('hidden');
      el.cupResultBox.innerHTML = '';
      el.cupHint.textContent = '공이 든 컵을 잘 기억하세요…';
      el.cupTrack.innerHTML = '';
      el.cupTrack.className = 'cup-track n' + n;
      el.cupSlots.innerHTML = '';
      for (var s = 0; s < n; s++) el.cupSlots.innerHTML += '<span>' + (s + 1) + '</span>';
      cupSlots = [];
      for (var k = 0; k < n; k++) cupSlots.push(k);
      for (var i = 0; i < n; i++) {
        var d = document.createElement('div');
        d.className = 'cup-item';
        d.setAttribute('data-cup', String(i));
        d.innerHTML = '<div class="cup-shadow"></div><img class="cup-img" src="' + MG_ASSET + 'cup.png" alt="" draggable="false">';
        el.cupTrack.appendChild(d);
      }
      var ballEl = document.createElement('div');
      ballEl.className = 'cup-ball';
      ballEl.id = 'cupBall';
      ballEl.innerHTML = '<img class="cup-ball-img" src="' + MG_ASSET + 'ball.png" alt="" draggable="false">';
      el.cupTrack.appendChild(ballEl);
      positionCups();
      var items = capItems();
      var ballCup = items[p.ballStart];
      if (ballCup) ballCup.classList.add('lift');
      placeCupBall(p.ballStart);
      ballEl.classList.add('show');
      sfx('cupReveal');
      cupTimers.push(setTimeout(function () { spawnCupSparkles(); }, 120));
      var revealMs = p.revealMs || QS.CUP_REVEAL_MS, swapMs = p.swapMs || QS.CUP_SWAP_MS;
      var coverMs = 360;
      // v5.4: 공개 끝 → 모든 컵이 제자리에서 뒤집혀(rotateX 180°) 공을 덮는다. 공은 컵이 반쯤 덮는 순간 사라진다.
      cupTimers.push(setTimeout(function () {
        var its = capItems();
        for (var q = 0; q < its.length; q++) {
          its[q].classList.remove('lift');
          its[q].classList.add('cover-anim');
        }
        el.cupHint.textContent = '컵이 뒤집혀 공을 덮었어요! 잘 따라오세요…';
      }, revealMs));
      cupTimers.push(setTimeout(function () { ballEl.classList.remove('show'); }, revealMs + 190));
      cupTimers.push(setTimeout(function () {
        var its2 = capItems();
        for (var q2 = 0; q2 < its2.length; q2++) {
          its2[q2].classList.remove('cover-anim');
          its2[q2].classList.add('flipped');
        }
      }, revealMs + coverMs + 10));
      (p.swaps || []).forEach(function (sw, idx) {
        cupTimers.push(setTimeout(function () {
          animateCupSwap(sw[0], sw[1], swapMs, idx);
        }, revealMs + coverMs + 20 + idx * swapMs));
      });
    } catch (err) { reportRenderError('cupStart', err); }
    broadcast(p);
    sfx('select');
    bgmFor('board');
  }
  function handleCupPick(p) {
    lastCupPickData = p;
    broadcast(p);
    try {
      el.cupRoundChip.textContent = miniChipText('🥤', p);
      el.cupHint.textContent = '폰에서 1 ~ ' + (p.cups || 3) + ' 중 공이 든 컵을 고르세요! (' + Math.round((p.pickMs || QS.CUP_PICK_MS) / 1000) + '초)';
      el.cupSub.innerHTML = '공이 들어 있는 컵의 <b>번호</b>를 폰에서 고르세요!';
      stopAllCupLift();
    } catch (err) { reportRenderError('cupPick', err); }
    sfx('pick');
    if (DEMO && engine.cup) {
      demoBots.forEach(function (b) {
        if (!engine.getPlayer(b.pid) || !engine.getPlayer(b.pid).connected) return;
        var t = setTimeout(function () {
          if (engine.phase !== 'cupPick' || !engine.cup) return;
          var ball = engine.cup.ball, n = engine.cup.n;
          var pick;
          if (Math.random() < (b.acc || 0.5)) pick = ball;
          else { pick = (ball + 1 + Math.floor(Math.random() * (n - 1))) % n; }
          engine.submitCup(b.pid, pick);
        }, 1200 + Math.random() * 1800);
        botTimers.push(t);
      });
    }
  }
  function stopAllCupLift() {
    var its = capItems();
    for (var i = 0; i < its.length; i++) its[i].classList.remove('lift', 'show-ball');
  }
  function handleCupResult(d) {
    lastCupResultData = d;
    broadcast(d);
    try {
      stopAllCupLift();
      var ballCupId = cupAtSlot(d.answer);
      var ballCup = ballCupId >= 0 ? capItems()[ballCupId] : null;
      var ballEl = document.getElementById('cupBall');
      placeCupBall(d.answer);
      if (ballEl) ballEl.classList.add('show');
      // v5.4: 정답 컵이 뒤집힘(180°)에서 제자리로 돌아오며 위로 들려 공을 드러낸다
      if (ballCup) { ballCup.classList.remove('flipped'); ballCup.classList.add('lift'); }
      spawnCupSparkles();
      sfx('cupWin');
      el.cupHint.textContent = '정답은 ' + (d.answer + 1) + '번 컵!';
      var chips = (d.results || []).map(function (r) {
        var cls = r.correct ? ' correct' : (r.pick == null ? ' none' : ' wrong');
        var pickTxt = r.pick == null ? '—' : (r.pick + 1) + '번';
        var status = r.correct ? ('정답 +' + QS.fmt(r.bonus)) : (r.pick == null ? '미선택' : '오답');
        return '<span class="cup-res-chip' + cls + '"><span class="crc-av">' + QS.avatarHtml(r.avatar) + '</span>' +
          '<span class="crc-nick">' + QS.esc(r.nick) + '</span><span class="crc-pick">→ ' + pickTxt + '</span>' +
          '<b class="crc-status">' + status + '</b></span>';
      }).join('');
      el.cupResultBox.innerHTML = '<div class="mini-res-title">🥤 정답은 <b>' + (d.answer + 1) + '번 컵</b> · 정답 +' + QS.fmt(d.bonus) + '점</div>' +
        '<div class="cup-res-chips">' + chips + '</div>';
      el.cupResultBox.classList.remove('hidden');
    } catch (err) { reportRenderError('cupResult', err); }
    sfx('bonus');
    renderScorebar(engine.playerList());
  }
  function afterCupInHost() { clearCupTimers(); }

  // ---------- v5.1: 폰 두더지 잡기 TV 화면 (3종 캐릭터 · 10초 · 실시간 제출 상태) ----------
  function stopMoleClock() {
    if (moleTickInt) { clearInterval(moleTickInt); moleTickInt = 0; }
  }
  function updateMoleDots(count, total) {
    if (!el.moleDots) return;
    var h = '';
    for (var i = 0; i < total; i++) h += '<i class="' + (i < count ? 'on' : '') + '"></i>';
    el.moleDots.innerHTML = h;
  }
  function handleMoleStart(p) {
    lastMoleData = p; lastMoleResultData = null;
    clearCupTimers(); stopMoleClock();
    beginState('mole', 'R3-MOLE');
    try {
      showScene('mole');
      el.moleRoundChip.textContent = miniChipText('🐹', p);
      el.moleResultBox.classList.add('hidden');
      el.moleResultBox.innerHTML = '';
      el.moleHint.textContent = '각자 폰 화면에서 두더지를 잡는 중…';
      updateMoleDots(0, engine.activePlayers().length);
      var endAt = Date.now() + (p.ms || QS.MOLE_MS) + (p.graceMs || 0);
      var tick = function () {
        var rem = Math.max(0, endAt - Date.now());
        el.moleCount.textContent = Math.ceil(rem / 1000);
        if (rem <= 0) stopMoleClock();
      };
      tick();
      moleTickInt = setInterval(tick, 200);
    } catch (err) { reportRenderError('moleStart', err); }
    broadcast(p);
    sfx('start');
    bgmFor('question', 3);
    if (DEMO) {
      demoBots.forEach(function (b) {
        if (!engine.getPlayer(b.pid) || !engine.getPlayer(b.pid).connected) return;
        var t = setTimeout(function () {
          if (engine.phase !== 'mole') return;
          var sc = 4 + Math.round(Math.random() * 9 * (b.acc || 0.6));
          engine.submitMole(b.pid, sc);
        }, (p.ms || QS.MOLE_MS) + 250 + Math.random() * 700);
        botTimers.push(t);
      });
    }
  }
  function handleMoleResult(d) {
    lastMoleResultData = d;
    stopMoleClock();
    try {
      el.moleHint.textContent = '결과 발표!';
      el.moleCount.textContent = '0';
      var rows = (d.results || []).map(function (r) {
        var medal = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : (r.rank + '등');
        return '<div class="mole-res-row' + (r.bonus > 0 ? ' on' : '') + '">' +
          '<span class="mrr-rank">' + medal + '</span>' +
          '<span class="mrr-av">' + QS.avatarHtml(r.avatar) + '</span>' +
          '<span class="mrr-nick">' + QS.esc(r.nick) + '</span>' +
          '<span class="mrr-score">' + (r.submitted ? (r.score + '점') : '미제출') + '</span>' +
          '<b class="mrr-bonus">' + (r.bonus > 0 ? ('+' + QS.fmt(r.bonus)) : '0') + '</b></div>';
      }).join('');
      el.moleResultBox.innerHTML = '<div class="mini-res-title">🐹 폰 두더지 잡기 결과 <small>일반 +10 · 황금 +20 · 폭탄 −10</small></div><div class="mole-res-list">' + rows + '</div>';
      el.moleResultBox.classList.remove('hidden');
    } catch (err) { reportRenderError('moleResult', err); }
    broadcast(d);
    sfx('bonus');
    renderScorebar(engine.playerList());
  }

  // ---------- v5.1: 🎨 다른 그림 1개 찾기 (TV 안내판: 독립 그리드 + 참가자 진행) ----------
  function clearOddTimers() {
    for (var i = 0; i < oddTimers.length; i++) clearTimeout(oddTimers[i]);
    oddTimers = [];
    if (tvOddCycleTimer) { clearTimeout(tvOddCycleTimer); tvOddCycleTimer = 0; }
  }
  function tvOddRender(stageIdx) {
    var st = QS.ODD_STAGES[stageIdx] || QS.ODD_STAGES[0];
    tvOddStageIdx = stageIdx;
    tvOddGrid = QS.buildOddGrid(QS.hashStr('tv-' + tvOddStageIdx + '-' + Math.floor(Math.random() * 1e9)), stageIdx);
    el.oddStageLabel.textContent = (stageIdx + 1) + '단계 · ' + st.size + '×' + st.size + ' · ' + (st.mode === 'face' ? '표정 차이' : (st.mode === 'color' ? '색 차이' : '종합'));
    var html = '';
    for (var i = 0; i < tvOddGrid.cards.length; i++) {
      var c = tvOddGrid.cards[i];
      var light = 'hsl(' + c.h + ',' + c.s + '%,' + Math.min(90, c.l + 16) + '%)';
      var mid = 'hsl(' + c.h + ',' + c.s + '%,' + c.l + '%)';
      var dark = 'hsl(' + c.h + ',' + c.s + '%,' + Math.max(24, c.l - 16) + '%)';
      html += '<div class="odd-card tv' + '" data-idx="' + i + '" ' +
        'style="color:' + mid + ';background:radial-gradient(circle at 32% 22%, ' + light + ' 0%, ' + mid + ' 46%, ' + dark + ' 100%);transform:rotate(' + (c.rot || 0) + 'deg)">' +
        QS.oddFaceSvg(c.face) + '</div>';
    }
    el.oddTvGrid.className = 'odd-grid size-' + tvOddGrid.size;
    el.oddTvGrid.innerHTML = html;
  }
  function handleOddStart(p) {
    lastOddData = p; lastOddResultData = null;
    lastOddData._endAt = Date.now() + (p.ms || QS.ODD_MS);
    oddProgress = {};
    clearOddTimers(); clearCupTimers(); stopMoleClock();
    beginState('odd', 'ODD');
    try {
      showScene('odd');
      el.oddRoundChip.textContent = miniChipText('🎨', p);
      el.scenes.odd.classList.remove('has-result');
      el.oddResultBox.classList.add('hidden');
      el.oddResultBox.innerHTML = '';
      el.oddHint.textContent = 'TV 카드 판도 따로 있어요 — 같이 찾아보세요!';
      tvOddRender(0);
      renderOddDots();
      startOddEndClock();
      var cycle = function () {
        if (!engine || engine.phase !== 'odd') return;
        tvOddRender((tvOddStageIdx + 1) % QS.ODD_STAGES.length);
        tvOddCycleTimer = setTimeout(cycle, 6500);
      };
      tvOddCycleTimer = setTimeout(cycle, 6500);
    } catch (err) { reportRenderError('oddStart', err); }
    broadcast(p);
    sfx('start');
    bgmFor('question', 2);
    if (DEMO) {
      demoBots.forEach(function (b) {
        if (!engine.getPlayer(b.pid) || !engine.getPlayer(b.pid).connected) return;
        var t = setTimeout(function () {
          if (engine.phase !== 'odd') return;
          var cl = Math.random() < (b.acc || 0.6) ? 3 : 2;
          engine.submitOdd(b.pid, { cleared: cl, elapsedMs: 9000 + Math.round(Math.random() * 18000), wrongs: Math.floor(Math.random() * 3) });
        }, 9000 + Math.random() * 14000);
        botTimers.push(t);
      });
    }
  }
  function startOddEndClock() {
    if (!el.oddHint) return;
    var tick = function () {
      if (!engine || engine.phase !== 'odd' || !lastOddData) return;
      var rem = Math.max(0, lastOddData._endAt - Date.now());
      el.oddHint.textContent = '⏱ 남은 시간 ' + Math.ceil(rem / 1000) + '초 · 폰에서 다른 카드 1장을 찾아 탭!';
      if (rem > 0) oddTimers.push(setTimeout(tick, 250));
    };
    tick();
  }
  function renderOddDots() {
    if (!el.oddDots || !engine) return;
    var list = engine.activePlayers();
    el.oddDots.innerHTML = list.map(function (p) {
      var cl = oddProgress[p.pid] || 0;
      var pips = '';
      for (var i = 0; i < QS.ODD_STAGES.length; i++) pips += '<i class="' + (i < cl ? 'on' : '') + '"></i>';
      var done = engine.odd && engine.odd.results && engine.odd.results[p.pid];
      return '<div class="odd-dot' + (done ? ' done' : '') + '">' +
        '<span class="odd-dot-av">' + QS.avatarHtml(p.avatar) + '</span>' +
        '<span class="odd-dot-nick">' + QS.esc(p.nick) + '</span>' +
        '<span class="odd-dot-pips">' + pips + '</span>' +
        '<b class="odd-dot-tag">' + (done ? ('제출 ' + (done.cleared || 0) + '/3') : (cl + '/3')) + '</b></div>';
    }).join('');
  }
  function handleOddResult(d) {
    lastOddResultData = d;
    clearOddTimers();
    try {
      el.oddHint.textContent = '결과 발표!';
      var cards = el.oddTvGrid.querySelectorAll('.odd-card');
      for (var i = 0; i < cards.length; i++) cards[i].classList.remove('odd-reveal');
      if (tvOddGrid && cards[tvOddGrid.odd]) cards[tvOddGrid.odd].classList.add('odd-reveal');
      var rows = (d.results || []).map(function (r) {
        var medal = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : (r.rank + '등');
        var stTxt = r.cleared >= 3 ? '3/3 완주' : (r.cleared + '/3단계');
        var tTxt = r.elapsedMs == null ? '-' : (r.elapsedMs / 1000).toFixed(1) + '초';
        return '<div class="mini-res-row' + (r.bonus > 0 ? ' on' : '') + '">' +
          '<span class="mrr-rank">' + medal + '</span>' +
          '<span class="mrr-av">' + QS.avatarHtml(r.avatar) + '</span>' +
          '<span class="mrr-nick">' + QS.esc(r.nick) + '</span>' +
          '<span class="mrr-mid">' + stTxt + (r.wrongs ? ' · 오탭 ' + r.wrongs : '') + '</span>' +
          '<span class="mrr-score">' + tTxt + '</span>' +
          '<b class="mrr-bonus">' + (r.bonus > 0 ? ('+' + QS.fmt(r.bonus)) : '0') + '</b></div>';
      }).join('');
      el.oddResultBox.innerHTML = '<div class="mini-res-title">🎨 다른 그림 1개 찾기 결과 <small>단계 완주 우선 · 같은 단계면 빨리!</small></div><div class="mini-res-list">' + rows + '</div>';
      el.oddResultBox.classList.remove('hidden');
      el.scenes.odd.classList.add('has-result');
    } catch (err) { reportRenderError('oddResult', err); }
    broadcast(d);
    sfx('bonus');
    renderScorebar(engine.playerList());
  }

  // ---------- v5.1: ⚡ 신호등 반응속도 (TV 대형 신호등 · 0.001초 표시) ----------
  function clearTrafficTimers() {
    for (var i = 0; i < trafficTimers.length; i++) clearTimeout(trafficTimers[i]);
    trafficTimers = [];
    if (trafficRaf) { cancelAnimationFrame(trafficRaf); trafficRaf = 0; }
  }
  function setTrafficLights(state) {
    if (!el.trafficLight) return;
    el.trafficLight.classList.toggle('go', state === 'go');
    el.trafficLight.classList.toggle('red', state !== 'go');
  }
  function renderTrafficDots() {
    if (!el.trafficDots || !engine) return;
    var list = engine.activePlayers();
    var res = (engine.traffic && engine.traffic.results) || {};
    el.trafficDots.innerHTML = list.map(function (p) {
      var r = res[p.pid];
      var cls = r ? (r.falseStart ? ' bad' : ' done') : '';
      return '<div class="traffic-dot' + cls + '"><span class="traffic-dot-av">' + QS.avatarHtml(p.avatar) + '</span>' +
        '<span class="traffic-dot-nick">' + QS.esc(p.nick) + '</span></div>';
    }).join('');
  }
  function handleTrafficStart(p) {
    lastTrafficData = p; lastTrafficResultData = null;
    lastTrafficData._greenAt = Date.now() + (p.delayMs || 0);
    clearTrafficTimers(); clearCupTimers(); clearOddTimers();
    beginState('traffic', 'TRAFFIC');
    try {
      showScene('traffic');
      el.trafficRoundChip.textContent = miniChipText('⚡', p);
      el.scenes.traffic.classList.remove('has-result');
      el.trafficResultBox.classList.add('hidden');
      el.trafficResultBox.innerHTML = '';
      setTrafficLights('red');
      el.trafficStatus.textContent = '🔴 빨간불… 아직 누르면 안 돼요!';
      el.trafficTime.textContent = '0.000초';
      el.trafficHint.textContent = '빨간불 대기 중… 랜덤 2~5초 뒤 초록불이 켜져요!';
      renderTrafficDots();
      trafficGreenLocal = 0;
      trafficTimers.push(setTimeout(function () {
        if (!engine || engine.phase !== 'traffic') return;
        setTrafficLights('go');
        el.trafficStatus.textContent = '🟢 초록불!! 지금 누르세요!';
        el.trafficHint.textContent = '🟢 초록불! 폰에서 가장 빨리 누르세요!';
        sfx('trafficGo');
        trafficGreenLocal = performance.now();
        var tick = function () {
          if (!engine || (engine.phase !== 'traffic' && engine.phase !== 'trafficResult')) { trafficRaf = 0; return; }
          var ms = performance.now() - trafficGreenLocal;
          el.trafficTime.textContent = (Math.min(ms, 9999) / 1000).toFixed(3) + '초';
          if (engine.phase === 'traffic') trafficRaf = requestAnimationFrame(tick); else trafficRaf = 0;
        };
        tick();
      }, p.delayMs || 0));
    } catch (err) { reportRenderError('trafficStart', err); }
    broadcast(p);
    sfx('select');
    bgmFor('question', 2);
    if (DEMO) {
      demoBots.forEach(function (b) {
        if (!engine.getPlayer(b.pid) || !engine.getPlayer(b.pid).connected) return;
        var t = setTimeout(function () {
          if (engine.phase !== 'traffic') return;
          var fs = Math.random() < 0.12;
          var ms = 180 + Math.round(Math.random() * (b.acc > 0.5 ? 160 : 420));
          engine.submitTraffic(b.pid, fs ? { falseStart: true } : { ms: ms });
        }, (p.delayMs || 0) + 150 + Math.random() * 400);
        botTimers.push(t);
      });
    }
  }
  function handleTrafficResult(d) {
    lastTrafficResultData = d;
    clearTrafficTimers();
    try {
      el.trafficHint.textContent = '기록 발표! · 부정출발은 0점';
      var rows = (d.results || []).map(function (r) {
        var medal = r.valid ? (r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : (r.rank + '등')) : (r.falseStart ? '🚫' : '—');
        var tTxt = r.valid ? ((r.ms / 1000).toFixed(3) + '초') : (r.falseStart ? '부정출발' : '미응답');
        var cls = 'mini-res-row' + (r.bonus > 0 ? ' on' : '') + (r.falseStart ? ' bad' : '');
        return '<div class="' + cls + '">' +
          '<span class="mrr-rank">' + medal + '</span>' +
          '<span class="mrr-av">' + QS.avatarHtml(r.avatar) + '</span>' +
          '<span class="mrr-nick">' + QS.esc(r.nick) + '</span>' +
          '<span class="mrr-mid">' + tTxt + '</span>' +
          '<b class="mrr-bonus">' + (r.bonus > 0 ? ('+' + QS.fmt(r.bonus)) : '0') + '</b></div>';
      }).join('');
      el.trafficResultBox.innerHTML = '<div class="mini-res-title">⚡ 신호등 반응속도 결과 <small>0.001초 단위 · 부정출발 0점</small></div><div class="mini-res-list">' + rows + '</div>';
      el.trafficResultBox.classList.remove('hidden');
      el.trafficStatus.textContent = '🏁 결과 발표!';
      el.trafficTime.textContent = '🏁';
      el.scenes.traffic.classList.add('has-result');
      renderTrafficDots();
    } catch (err) { reportRenderError('trafficResult', err); }
    broadcast(d);
    sfx('bonus');
    renderScorebar(engine.playerList());
  }

  // ---------- v5.1: 🎵 순서 기억 (사이먼) TV — 4색 아케이드 버튼 + 도·미·솔·도↑ 음정 ----------
  function clearSimonTimers() {
    for (var i = 0; i < simonTimers.length; i++) clearTimeout(simonTimers[i]);
    simonTimers = [];
    if (el.simonPad) {
      var bs = el.simonPad.querySelectorAll('.smpad');
      for (var k = 0; k < bs.length; k++) bs[k].classList.remove('lit', 'down');
    }
  }
  function setSimonLit(c, on) {
    if (!el.simonPad) return;
    var b = el.simonPad.querySelector('.smpad[data-c="' + c + '"]');
    if (b) b.classList.toggle('lit', !!on);
  }
  function handleSimonStart(p) {
    lastSimonStartData = p; lastSimonLevelData = null; lastSimonResultData = null;
    clearSimonTimers(); clearCupTimers(); clearOddTimers(); clearTrafficTimers();
    beginState('simon', 'SIMON');
    try {
      showScene('simon');
      el.simonRoundChip.textContent = miniChipText('🎵', p);
      el.scenes.simon.classList.remove('has-result');
      el.simonResultBox.classList.add('hidden');
      el.simonResultBox.innerHTML = '';
      el.simonLevel.textContent = '-';
      el.simonLen.textContent = '준비…';
      el.simonDots.innerHTML = '';
      el.simonStatus.textContent = '곧 시작합니다!';
      el.simonHint.textContent = '4색 버튼이 빛과 소리로 순서를 알려줘요!';
    } catch (err) { reportRenderError('simonStart', err); }
    broadcast(p);
    sfx('start');
    bgmFor('question', 1);
  }
  function renderSimonAlive(p) {
    if (!el.simonDots || !engine) return;
    var alive = {};
    (p.alive || []).forEach(function (pid) { alive[pid] = true; });
    el.simonDots.innerHTML = engine.activePlayers().map(function (pl) {
      var on = !!alive[pl.pid];
      return '<span class="simon-alive' + (on ? ' on' : ' out') + '">' +
        '<span class="simon-alive-av">' + QS.avatarHtml(pl.avatar) + '</span>' +
        '<span class="simon-alive-nick">' + QS.esc(pl.nick) + '</span>' +
        '<b>' + (on ? '생존' : '탈락') + '</b></span>';
    }).join('');
  }
  function handleSimonLevel(p) {
    lastSimonLevelData = p;
    clearSimonTimers();
    try {
      el.simonLevel.textContent = String(p.level);
      el.simonLen.textContent = p.len + '칸';
      el.simonStatus.textContent = '👀 잘 보고 기억하세요!';
      el.simonHint.textContent = '레벨 ' + p.level + ' · ' + p.len + '칸 · ' + QS.SIMON_COLORS.map(function (c) { return c.name + '(' + c.note + ')'; }).join(' · ');
      renderSimonAlive(p);
      var seq = p.seq || [];
      var lead = p.leadMs || QS.SIMON_LEAD_MS, onMs = p.onMs || QS.SIMON_ON_MS, offMs = p.offMs || QS.SIMON_OFF_MS;
      seq.forEach(function (c, i) {
        var at = lead + i * (onMs + offMs);
        simonTimers.push(setTimeout(function () {
          if (!engine || engine.phase !== 'simon') return;
          setSimonLit(c, true);
          sfx('simon' + c);
        }, at));
        simonTimers.push(setTimeout(function () { setSimonLit(c, false); }, at + onMs));
      });
      simonTimers.push(setTimeout(function () {
        if (!engine || engine.phase !== 'simon') return;
        el.simonStatus.textContent = '👆 폰에서 따라 누르세요!';
      }, p.showMs || 0));
      if (DEMO) {
        // 데모 봇: 생존한 봇이 확률적으로 정답/오답 제출
        demoBots.forEach(function (b) {
          if (!engine.getPlayer(b.pid) || !engine.getPlayer(b.pid).connected) return;
          if ((p.alive || []).indexOf(b.pid) < 0) return;
          var t = setTimeout(function () {
            if (engine.phase !== 'simon' || !engine.simon || engine.simon.level !== p.level) return;
            var ok = Math.random() < Math.max(0.35, Math.min(0.95, (b.acc || 0.6) + 0.15 - p.level * 0.08));
            var taps = seq.slice();
            if (!ok) taps[Math.min(taps.length - 1, Math.floor(Math.random() * taps.length))] = (taps[Math.floor(Math.random() * taps.length)] + 1) % 4;
            engine.submitSimon(b.pid, { level: p.level, taps: taps });
          }, (p.showMs || 0) + 350 + Math.random() * 900);
          botTimers.push(t);
        });
      }
    } catch (err) { reportRenderError('simonLevel', err); }
    broadcast(p);
  }
  function handleSimonInput(p) {
    if (!engine || engine.phase !== 'simon') return;
    try {
      el.simonStatus.textContent = '👆 폰에서 따라 누르세요!';
      var tick = function () {
        if (!engine || engine.phase !== 'simon') return;
        if (lastSimonLevelData && engine.simon && engine.simon.level === p.level && lastSimonLevelData.deadline) {
          var rem = Math.max(0, lastSimonLevelData.deadline - Date.now());
          el.simonHint.textContent = '⏱ 입력 남은 시간 ' + (rem / 1000).toFixed(1) + '초';
          if (rem > 0) simonTimers.push(setTimeout(tick, 200));
          else el.simonStatus.textContent = '⌛ 시간 초과!';
        }
      };
      tick();
    } catch (err) { reportRenderError('simonInput', err); }
    broadcast(p);
  }
  function handleSimonResult(d) {
    lastSimonResultData = d;
    clearSimonTimers();
    try {
      el.simonHint.textContent = '결과 발표! · 최고 도달 단계가 높은 순';
      var rows = (d.results || []).map(function (r) {
        var medal = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : (r.rank + '등');
        var txt = r.best > 0 ? ('최고 ' + r.best + '단계') : '탈락';
        return '<div class="mini-res-row' + (r.bonus > 0 ? ' on' : '') + '">' +
          '<span class="mrr-rank">' + medal + '</span>' +
          '<span class="mrr-av">' + QS.avatarHtml(r.avatar) + '</span>' +
          '<span class="mrr-nick">' + QS.esc(r.nick) + '</span>' +
          '<span class="mrr-mid">' + txt + '</span>' +
          '<b class="mrr-bonus">' + (r.bonus > 0 ? ('+' + QS.fmt(r.bonus)) : '0') + '</b></div>';
      }).join('');
      el.simonResultBox.innerHTML = '<div class="mini-res-title">🎵 순서 기억 (사이먼) 결과 <small>최고 도달 단계 · 동단계는 빠른 순</small></div><div class="mini-res-list">' + rows + '</div>';
      el.simonResultBox.classList.remove('hidden');
      el.simonStatus.textContent = '🏁 결과 발표!';
      el.scenes.simon.classList.add('has-result');
    } catch (err) { reportRenderError('simonResult', err); }
    broadcast(d);
    sfx('bonus');
    renderScorebar(engine.playerList());
  }

  // ---------- v3: 눈치 7.00초 스톱 ----------
  function handleStopStart(p) {
    lastStopData = { t: 'stopStart', targetMs: p.targetMs, startAt: p.startAt, endAt: p.endAt, collectMs: p.collectMs, round: p.round, players: p.players };
    lastStopData._startAt = Date.now();
    lastStopData._endAt = p.endAt;
    lastStopResultData = null;
    beginState('stop', 'R' + (p.round || 2) + '-STOP');
    try {
      showScene('stop');
      el.stopResultBox.classList.add('hidden');
      el.stopResultBox.innerHTML = '';
      el.stopHint.textContent = '폰에서 STOP! 버튼을 눌러 주세요… (정확히 7.00초!)';
      updateStopDots(0, engine.activePlayers().length);
      el.stopClock.textContent = '0.00';
    } catch (err) { reportRenderError('stop', err); }
    broadcast(lastStopData);
    sfx('stopGo');
    bgm('tense');
    startStopClock(p);
    if (DEMO) {
      demoBots.forEach(function (b) {
        var err = (Math.random() - 0.5) * (b.skill > 0.5 ? 120 : 700);
        var ms = Math.max(300, Math.round(p.targetMs + err));
        var t = setTimeout(function () {
          if (engine.phase === 'stop') engine.submitStop(b.pid, ms);
        }, ms);
        botTimers.push(t);
      });
    }
  }

  function startStopClock(p) {
    if (stopRaf) { cancelAnimationFrame(stopRaf); stopRaf = 0; }
    var startLocal = performance.now();
    var tick = function () {
      if (!engine || (engine.phase !== 'stop' && engine.phase !== 'stopResult')) { stopRaf = 0; return; }
      var el2 = (performance.now() - startLocal) / 1000;
      var show = Math.min(el2, p.targetMs / 1000 + 1.5);
      el.stopClock.textContent = show.toFixed(2);
      var over = el2 * 1000 > p.targetMs;
      el.stopClock.className = over ? 'hit' : '';
      if (engine.phase === 'stop' && el2 * 1000 > p.targetMs) el.stopHint.textContent = '시간 초과! 늦게 누른 기록도 점수에 들어가요…';
      if (engine.phase === 'stop') stopRaf = requestAnimationFrame(tick); else stopRaf = 0;
    };
    tick();
  }

  function updateStopDots(count, total) {
    var html = '';
    for (var i = 0; i < total; i++) html += '<span class="stop-dot' + (i < count ? ' on' : '') + '">' + (i < count ? '✅' : '⏳') + '</span>';
    if (total > 0) {
      var nm = '';
      if (engine) {
        var active = engine.activePlayers();
        nm = active.map(function (p) { return p.nick; }).join(' · ');
      }
      html += '<span class="stop-who">' + QS.esc(nm) + '</span>';
    }
    el.stopDots.innerHTML = html;
  }

  function handleStopResult(d) {
    stopTension();
    bgm(null);
    lastStopResultData = {
      t: 'stopResult', targetMs: d.targetMs, results: d.results, bonusTable: d.bonusTable,
      autoNextMs: d.autoNextMs, players: d.players, hostPid: engine.hostPid, _at: Date.now()
    };
    try {
      el.stopHint.textContent = '다음은 R3 분야 선택으로 이어져요!';
      var html = '<div class="stop-res-title">🎯 결과 <small>목표 7.00초 · 가까운 순</small></div><div class="stop-res-list">';
      (d.results || []).forEach(function (r) {
        var cls = r.rank ? ('rank top' + Math.min(3, r.rank)) : 'rank none';
        var medal = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : (r.rank ? r.rank + '위' : '미응답');
        var tTxt = (r.elapsedMs == null) ? '—' : (r.elapsedMs / 1000).toFixed(2) + '초';
        var diff = (r.diffMs == null) ? '' : ('<span class="sr-diff">±' + (r.diffMs / 1000).toFixed(2) + '초</span>');
        var bonus = r.bonus ? ('<b class="sr-bonus">+' + r.bonus + '</b>') : '<b class="sr-bonus zero">+0</b>';
        html += '<div class="sr-row ' + cls + '"><span class="sr-rank">' + medal + '</span>' +
          '<span class="sr-av">' + QS.avatarHtml(r.avatar) + '</span>' +
          '<span class="sr-nick">' + QS.esc(r.nick) + '</span>' +
          '<span class="sr-time">' + tTxt + '</span>' + diff + bonus + '</div>';
      });
      html += '</div>';
      el.stopResultBox.innerHTML = html;
      el.stopResultBox.classList.remove('hidden');
      el.stopClock.textContent = '7.00';
    } catch (err) { reportRenderError('stopResult', err); }
    sfx('bonus');
    broadcast({
      t: 'stopResult', targetMs: d.targetMs, results: d.results, bonusTable: d.bonusTable,
      autoNextMs: d.autoNextMs, players: d.players, hostPid: engine.hostPid
    });
    renderScorebar(d.players || engine.playerList());
  }

  // ---------- v3: 하극상 룰렛 ----------
  function rouletteGridHtml(outcomes, highlight) {
    return outcomes.map(function (o, i) {
      return '<div class="rl-card' + (highlight === i ? ' on' : '') + '" data-idx="' + i + '">' +
        '<div class="rl-icon">' + o.icon + '</div>' +
        '<div class="rl-label">' + QS.esc(o.label) + '</div>' +
        '<div class="rl-desc">' + QS.esc(o.desc) + '</div>' +
        '</div>';
    }).join('');
  }

  function handleRoulette(p) {
    lastRouletteData = p;
    lastRouletteResultData = null;
    beginState('roulette', 'R5-ROULETTE');
    try {
      showScene('roulette');
      el.rouletteTitle.textContent = '꼴찌의 반란! 하극상 룰렛';
      el.rouletteSub.innerHTML = '꼴찌 <b>' + QS.esc(p.spinner ? p.spinner.nick : '') + '</b>님이 룰렛을 돌려요! 폰에서 <b>룰렛 돌리기</b> 버튼을 누르면 결과가 나와요.';
      el.rouletteGrid.innerHTML = rouletteGridHtml(p.outcomes, -1);
      el.rouletteResult.classList.add('hidden');
      el.rouletteResult.innerHTML = '';
      el.rouletteHint.textContent = '8칸 룰렛! 최대 변동폭 ±150점 · 다음은 R5 파이널입니다.';
    } catch (err) { reportRenderError('roulette', err); }
    broadcast(p);
    sfx('pick');
    bgm('board');
    if (DEMO && p.spinner && isBotPid(p.spinner.pid)) {
      demoAutoTimer = setTimeout(function () {
        demoAutoTimer = 0;
        if (engine.phase === 'roulette') engine.spinRoulette(p.spinner.pid, true);
      }, 2600);
    }
  }

  // v4.1: 룰렛 스텝 간격 — 60ms부터 점점 느려져 280ms (띠-리-리-리- 띠링!)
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

  function handleRouletteResult(d) {
    var outcomes = d.outcomes || QS.ROULETTE;
    var rmsg = {
      t: 'rouletteResult', spinner: d.spinner, index: d.index, outcome: d.outcome,
      deltas: d.deltas, extra: d.extra, auto: d.auto, r5Hint: d.r5Hint,
      spinMs: d.spinMs, autoNextMs: d.autoNextMs, outcomes: outcomes,
      hostPid: engine.hostPid, players: d.players
    };
    lastRouletteResultData = rmsg;
    broadcast(rmsg);
    renderScorebar(d.players || engine.playerList());

    // v4.1: 칸이 한 칸 넘어갈 때마다 점점 느려지는 스케줄로 SFX.rouletteStep('띠-리-리-리-') 동기화 → 멈출 때 SFX.rouletteWin('띠링!')
    var spinMs = d.spinMs || QS.ROULETTE_SPIN_MS;
    var gaps = rouletteGaps(spinMs), k = 0, n = gaps.length;
    if (rouletteTimer) { clearTimeout(rouletteTimer); rouletteTimer = 0; }
    var step = function () {
      if (k >= n) {
        rouletteTimer = 0;
        try {
          el.rouletteGrid.innerHTML = rouletteGridHtml(outcomes, d.index);
          showRouletteResultText(d);
        } catch (e) { reportRenderError('rouletteResult', e); }
        sfx('rouletteWin');
        return;
      }
      var idx = ((d.index - (n - 1 - k)) % outcomes.length + outcomes.length) % outcomes.length;
      try { el.rouletteGrid.innerHTML = rouletteGridHtml(outcomes, idx); } catch (e2) {}
      sfx('rouletteStep', { i: k });
      var wait = gaps[k]; k++;
      rouletteTimer = setTimeout(step, wait);
    };
    step();
  }

  function showRouletteResultText(d) {
    var o = d.outcome || {};
    var detail = '';
    var sp = d.spinner || {};
    if (o.id === 'bonus150') {
      detail = '꼴찌 ' + sp.nick + ' +150점!';
    } else if (o.id === 'bonus100') {
      detail = '꼴찌 ' + sp.nick + ' +100점!';
    } else if (o.id === 'bonus50') {
      detail = '꼴찌 ' + sp.nick + ' +50점!';
    } else if (o.id === 'next2') {
      detail = '꼴찌 ' + sp.nick + '은(는) 다음 문제를 맞히면 점수가 2배!';
    } else if (o.id === 'leaderMinus' && d.extra && d.extra.leader) {
      detail = '1등 ' + d.extra.leader.nick + ' −100점!';
    } else if (o.id === 'all50') {
      detail = '모든 참가자 +50점!';
    } else if (o.id === 'refill') {
      detail = (d.extra && d.extra.refill) ? ('꼴찌 ' + sp.nick + '에게 ' + (QS.ITEM_NAMES[d.extra.refill] || '아이템') + ' 1개 충전!') : '충전할 아이템이 없어요 — 아쉽지만 다음 기회에!';
    } else if (o.id === 'blank') {
      detail = '점수 변동 없음 — 다음엔 이기자!';
    }
    el.rouletteResult.innerHTML = '<span class="rr-icon">' + (o.icon || '🎲') + '</span>' +
      '<b class="rr-label">' + QS.esc(o.label || '') + '</b>' +
      '<span class="rr-detail">' + QS.esc(detail) + '</span>';
    el.rouletteResult.classList.remove('hidden');
    el.rouletteHint.textContent = '잠시 후 R5 파이널 분야 선택으로 이어집니다!';
    sfx(o.id === 'blank' ? 'wrong' : 'bonus');
  }

  function handleItemUsed(d) {
    var labels = { freeze: '❄️ 얼리기', fog: '🌫️ 안개', double: '✖️2 점수권', fifty: '➗ 50:50 반반', shuffle: '🔀 셔플 폭탄' };
    var label = labels[d.kind] || '🎁 아이템';
    if (d.kind === 'freeze' || d.kind === 'fog' || d.kind === 'shuffle') tvToast(label + '  ' + d.fromNick + ' → ' + d.toNick, 2200);
    else tvToast(label + '  ' + d.fromNick + ' 사용!', 2200);
    sfx('item' + d.kind.charAt(0).toUpperCase() + d.kind.slice(1));

    broadcast({ t: 'item', kind: d.kind, fromPid: d.fromPid, fromNick: d.fromNick, toPid: d.toPid, toNick: d.toNick });

    var ack = { t: 'itemUsedAck', kind: d.kind, toPid: d.toPid, toNick: d.toNick, durationMs: d.durationMs };
    if (d.kind === 'fifty') ack.remove = d.remove;
    if (d.kind === 'double') ack.mult = d.mult;
    sendTo(d.fromPid, ack);

    if (d.kind !== 'freeze' && d.kind !== 'fog' && d.kind !== 'shuffle') return;
    if (DEMO && isBotPid(d.toPid)) {
      botEffects.set(d.toPid, { kind: d.kind, until: Date.now() + d.durationMs });
    } else {
      sendTo(d.toPid, { t: 'effect', kind: d.kind, fromNick: d.fromNick, fromAvatar: d.fromAvatar, durationMs: d.durationMs });
    }
  }

  // ================= TV 렌더링: 대기실 =================
  function renderLobby(players) {
    // v5: 같은 닉네임 카드가 두 장(흐린 이전 카드 + 새 카드) 뜨지 않도록 '연결된 카드 우선'으로 중복 제거
    var seenNick = {};
    var clean = [];
    players.forEach(function (p) {
      var key = String(p.nick || '').trim();
      if (!key || p.isBot) { clean.push(p); return; }
      if (!seenNick[key]) { seenNick[key] = []; }
      seenNick[key].push(p);
    });
    var dupHandled = {};
    var ordered = players.slice().sort(function (a, b) {
      if (a.connected !== b.connected) return a.connected ? -1 : 1;
      if ((a.pid === engine.hostPid) !== (b.pid === engine.hostPid)) return a.pid === engine.hostPid ? -1 : 1;
      return 0;
    });
    ordered.forEach(function (p) {
      var key = String(p.nick || '').trim();
      if (!key || p.isBot) return; // 봇은 첫 루프에서 이미 추가됨
      if (!seenNick[key]) return; // (already initialized)
      if (dupHandled[key]) return;
      dupHandled[key] = true;
      clean.push(p);   // 연결된 카드(또는 방장 카드) 하나만 남김
    });
    players = clean;
    var active = players.filter(function (p) { return p.connected; });
    el.playerCount.textContent = active.length + '명';

    var hostP = null;
    players.forEach(function (p) { if (p.pid === engine.hostPid || p.isHost) hostP = p; });
    el.hostBadge.textContent = hostP ? ('👑 방장: ' + hostP.nick + ' (폰에서도 규칙·시작 제어 가능)') : '';

    if (players.length === 0) {
      el.playerCards.innerHTML = '<div class="empty-players">' +
        (DEMO ? '오른쪽 폰 화면에서 입장해 보세요!' : '아직 참가자가 없어요. 폰으로 QR을 찍어 입장해 주세요!') + '</div>';
    } else {
      el.playerCards.innerHTML = players.map(function (p) {
        var isHost = (p.pid === engine.hostPid);
        return '<div class="player-card' + (p.connected ? '' : ' off') + (isHost ? ' host' : '') + '">' +
          '<div class="pc-av">' + QS.avatarHtml(p.avatar) + '</div>' +
          '<div class="pc-nick">' + QS.esc(p.nick) + '</div>' +
          (isHost ? '<span class="pc-host">👑 방장</span>' : '') +
          (p.isBot ? '<span class="pc-bot">봇</span>' : '') +
          '</div>';
      }).join('');
    }

    var canStart = canStartNow();
    el.startBtn.disabled = !canStart;

    if (DEMO) {
      el.startHint.textContent = demoConn ? active.length + '명 참가 중! 준비됐으면 게임을 시작하세요.' : '오른쪽 폰 화면에서 입장하면 게임을 시작할 수 있어요.';
    } else if (!hostNet.ready) {
      el.startHint.textContent = '중계 서버에 연결되면 게임을 시작할 수 있어요.';
    } else if (active.length >= 1) {
      el.startHint.textContent = active.length + '명 참가 중! TV 또는 방장 폰에서 시작할 수 있어요.';
    } else {
      el.startHint.textContent = '최소 1명이 접속하면 시작할 수 있어요.';
    }
  }

  function renderCustomBox() {
    if (!engine) return;
    var cats = engine.categories;
    var customN = (QS.CustomQ.load() || []).length;
    // 프리셋
    var curAll = modeState.cats === null;
    el.presetRow.innerHTML = QS.PRESETS.map(function (ps) {
      var cats2 = ps.cats ? ps.cats.filter(function (x) { return cats.indexOf(x) >= 0; }) : null;
      var on = false;
      if (curAll) on = !ps.cats;
      else if (cats2 && modeState.cats && cats2.length === modeState.cats.length) {
        on = cats2.every(function (x) { return modeState.cats.indexOf(x) >= 0; });
      }
      return '<button class="preset-btn' + (on ? ' sel' : '') + '" type="button" data-preset="' + ps.id + '">' +
        ps.icon + ' ' + QS.esc(ps.name) + '</button>';
    }).join('');
    // 카테고리 체크박스
    el.catGrid.innerHTML = cats.map(function (c) {
      var checked = curAll || (modeState.cats && modeState.cats.indexOf(c) >= 0);
      return '<label class="cat-check' + (checked ? ' on' : '') + '">' +
        '<input type="checkbox" data-cat="' + QS.esc(c) + '"' + (checked ? ' checked' : '') + '>' +
        '<span>' + QS.esc(c) + '</span></label>';
    }).join('');
    el.styleBoard.classList.toggle('sel', modeState.customStyle === 'board');
    el.styleClassic.classList.toggle('sel', modeState.customStyle === 'classic');
    el.customCountRow.classList.toggle('hidden', modeState.customStyle !== 'classic');
    Array.prototype.forEach.call(el.customCountRow.children, function (b) {
      b.classList.toggle('sel', Number(b.getAttribute('data-count')) === modeState.customCount);
    });
  }

  function updateModeUi() {
    if (!engine) return;
    var m = modeState.mode;
    el.modeBoard.classList.toggle('sel', m === 'board');
    el.modeClassic.classList.toggle('sel', m === 'classic');
    el.modeCustom.classList.toggle('sel', m === 'custom');
    if (el.modeSpeedOx) el.modeSpeedOx.classList.toggle('sel', m === 'speedox');
    el.modeBoard.setAttribute('aria-checked', m === 'board' ? 'true' : 'false');
    el.modeClassic.setAttribute('aria-checked', m === 'classic' ? 'true' : 'false');
    el.modeCustom.setAttribute('aria-checked', m === 'custom' ? 'true' : 'false');
    if (el.modeSpeedOx) el.modeSpeedOx.setAttribute('aria-checked', m === 'speedox' ? 'true' : 'false');
    el.classicCountRow.classList.toggle('hidden', m !== 'classic');
    el.customBox.classList.toggle('hidden', m !== 'custom');
    Array.prototype.forEach.call(el.classicCountRow.children, function (b) {
      b.classList.toggle('sel', Number(b.getAttribute('data-count')) === modeState.count);
    });
    if (m === 'custom') renderCustomBox();

    var showRounds = (m === 'board' || (m === 'custom' && modeState.customStyle === 'board'));
    if (el.roundBox) el.roundBox.classList.toggle('hidden', !showRounds);
    renderRoundUi();
    if (m === 'board') {
      var rn = modeState.rounds;
      var rseq = QS.buildRounds(rn).map(function (d) { return d.icon + (d.mult > 1 ? ' ×' + d.mult : ''); }).join(' → ');
      el.modeDesc.textContent = '총 ' + rn + '라운드(' + (rn * QS.BOARD_Q_PER_ROUND) + '문제) · ' + rseq + ' · 라운드마다 끝나면 🎰 미니게임 룰렛(14종 랜덤) · 마지막 라운드 🔥 2배 역전 찬스 · 예상 ' + QS.estText(rn);
    } else if (m === 'classic') {
      el.modeDesc.textContent = '클래식 ' + modeState.count + '문제 · 맞춘 순서 100/80/60/50점, 중간 1문제 ×2(200/160/120/100), 마지막 1문제 ×3(300/240/180/150) · 전 문제 아이템 5종 사용 가능';
    } else if (m === 'speedox') {
      el.modeDesc.textContent = '⚡ 스피드 OX 20 · 5초 광속 O/X 20문제 · 맞춘 순서 100/80/60/50점 · 아이템 없음 · 정답 공개 2.2초 자동 다음';
    } else {
      var n = modeState.cats ? modeState.cats.length : engine.categories.length;
      if (modeState.customStyle === 'board') el.modeDesc.textContent = '커스텀 보드 · 고른 ' + n + '분야에서 R1~R5 (15문제) · 맞춘 순서 100/80/60/50점';
      else el.modeDesc.textContent = '커스텀 클래식 ' + modeState.customCount + '문제 · 고른 ' + n + '분야에서 출제 · 맞춘 순서 100/80/60/50점';
    }
    renderMiniPicker();
  }

  // v5.3: 라운드 수 선택 UI — 프리셋(짧게 3 / 보통 5 / 길게 7 / 풀코스 10) + −/＋ 미세조절(1~15) + 예상 시간 즉시 갱신
  function renderRoundUi() {
    if (!el.roundPresets) return;
    var n = QS.clampRounds(modeState.rounds);
    if (modeState.rounds !== n) modeState.rounds = n;
    el.roundPresets.innerHTML = QS.ROUND_PRESETS.map(function (pr) {
      var on = pr.n === n;
      return '<button type="button" class="round-preset' + (on ? ' sel' : '') + '" data-rounds="' + pr.n + '" role="radio" aria-checked="' + (on ? 'true' : 'false') + '">' +
        '<b>' + pr.icon + ' ' + pr.name + '</b><small>' + pr.n + 'R · ' + QS.estText(pr.n) + '</small></button>';
    }).join('');
    if (el.roundVal) el.roundVal.textContent = n + '라운드';
    if (el.roundEst) el.roundEst.textContent = '⏱ ' + QS.estText(n);
    if (el.roundInfo) {
      el.roundInfo.textContent = '총 ' + (n * QS.BOARD_Q_PER_ROUND) + '문제 · 미니게임 룰렛 ' + Math.max(0, n - 1) + '회' + (n >= 2 ? ' · 마지막 라운드 🔥 2배 역전 찬스' : ' · 1라운드 단독(배수 없음)');
    }
    if (el.roundDec) el.roundDec.disabled = n <= QS.MIN_ROUNDS;
    if (el.roundInc) el.roundInc.disabled = n >= QS.MAX_ROUNDS;
    QS.setRoundCount(n);
  }

  // v5.1: 대기실 미니게임 선택(14종 + 자동 로테이션) · 랜덤 출격 버튼
  function renderMiniPicker() {
    if (!el.miniPickRow) return;
    var cur = modeState.miniPick || null;
    var html = '<button type="button" class="mini-chip' + (!cur ? ' sel' : '') + '" data-mini="" role="radio" aria-checked="' + (!cur ? 'true' : 'false') + '">🔀 자동 로테이션</button>';
    QS.MINIGAMES.forEach(function (m) {
      html += '<button type="button" class="mini-chip' + (cur === m.id ? ' sel' : '') + '" data-mini="' + m.id + '" role="radio" aria-checked="' + (cur === m.id ? 'true' : 'false') + '" title="' + QS.esc(m.sub) + '">' + m.icon + ' ' + QS.esc(m.name) + '</button>';
    });
    el.miniPickRow.innerHTML = html;
    var plan = (engine && engine.miniPlan && engine.miniPlan.length) ? engine.miniPlan : null;
    if (el.miniPickNow) {
      if (cur) {
        var mm = QS.miniInfo(cur);
        el.miniPickNow.textContent = '선택: ' + mm.icon + ' ' + mm.name + ' (R1 룰렛에서 먼저 출격!) · ' + mm.sub;
      } else {
        el.miniPickNow.textContent = '매 라운드 끝 🎰 룰렛으로 미니게임이 랜덤 선택돼요 (최근 6종은 제외!)';
      }
    }
    if (el.miniTestBtn) el.miniTestBtn.textContent = cur ? ('🎲 ' + QS.miniInfo(cur).icon + ' ' + QS.miniInfo(cur).name + ' 출격 (대기실 체험)') : '🎲 미니게임 랜덤 출격 (대기실 체험)';
  }

  function updateAnswered(count, total) {
    el.answeredCount.textContent = '응답 ' + count + ' / ' + total;
    var html = '';
    for (var i = 0; i < total; i++) html += '<i class="' + (i < count ? 'on' : '') + '"></i>';
    el.answeredDots.innerHTML = html;
  }

  function optHtml(opt, i, state) {
    var cls = 'opt c' + i;
    if (state === 'correct') cls += ' correct';
    else if (state === 'wrong') cls += ' wrong';
    return '<div class="' + cls + '"><span class="opt-letter">' + QS.LETTERS[i] + '</span>' +
      '<span class="opt-text">' + QS.esc(opt) + '</span></div>';
  }

  // v4.1: OX 보기 빅 카드 (O=초록 / X=빨강)
  function oxOptHtml(opt, i, state) {
    var cls = 'opt ox-opt ' + (i === 0 ? 'ox-o' : 'ox-x');
    if (state === 'correct') cls += ' correct';
    else if (state === 'wrong') cls += ' wrong';
    return '<div class="' + cls + '"><span class="opt-letter">' + (i === 0 ? 'O' : 'X') + '</span>' +
      '<span class="opt-text">' + QS.esc(opt) + '</span></div>';
  }

  // ================= TV 렌더링: 스테이지 보드 (v3: CSS table + 고정 높이, Tizen 안전) =================
  function boardRoundFootText(r) {
    var d = QS.roundDef(r);
    if (!d) return '';
    if (d.final) return '🔥 ' + d.name + ' 라운드! 정답 점수 ×' + d.mult + '배 (' + QS.fmt(100 * d.mult) + '점) · 마지막 역전 기회!';
    if (d.item && d.mult > 1) return d.icon + ' ' + d.name + ' 라운드 ×' + d.mult + '배 · ⚡ 아이템전';
    if (d.mult > 1) return d.icon + ' ' + d.name + ' 라운드! 정답 점수 ×' + d.mult + '배 (' + QS.fmt(100 * d.mult) + '점)';
    if (d.item) return '⚡ 아이템전 라운드! 아이템 5종(얼리기·안개·×2 점수권·50:50·셔플 폭탄) 사용 가능';
    return '🎲 기본 라운드 (×1배 · 정답 100점) · 아이템 잠금';
  }

  function nodeBodyHtml(rd, isNext) {
    if (rd.done) {
      var w = rd.winner;
      return '<div class="node-stamp">' +
        '<div class="stamp-cat">' + QS.esc(rd.category) + '</div>' +
        (w
          ? '<div class="stamp-winner">' + QS.avatarHtml(w.avatar, 'stamp-av') + '<b>' + QS.esc(w.nick) + '</b></div>' +
            '<div class="stamp-score">+' + QS.fmt(w.gained) + '점</div>'
          : '<div class="stamp-none">정답자 없음</div>') +
        '</div>';
    }
    if (isNext) {
      return rd.category
        ? '<div class="node-next-cat">분야: ' + QS.esc(rd.category) + '</div>'
        : '<div class="node-next">다음 분야 선택 중…</div>';
    }
    return '<div class="node-locked">🔒</div>';
  }

  function renderBoard(board, opts) {
    opts = opts || {};
    var nextRound = opts.nextRound || board.nextRound || 0;
    var NR = Math.max(1, (board.rounds || []).length);
    var html = '';
    el.stageNodes.className = 'stage-nodes' + (NR >= 7 ? ' dense' : '') + (NR >= 11 ? ' dense2' : '');
    board.rounds.forEach(function (rd) {
      var isNext = rd.r === nextRound;
      var cls = 'stage-node r' + rd.r + (rd.done ? ' done' : '') + (isNext ? ' next' : '') + (!rd.done && !isNext ? ' locked' : '');
      var tag = rd.icon + ' ' + rd.name + (rd.mult > 1 ? ' ×' + rd.mult : '') + (rd.item && rd.icon !== '⚡' ? ' ⚡' : '');
      html += '<div class="stage-node-col" style="width:' + (100 / NR).toFixed(4) + '%">' +
        '<div class="' + cls + '" data-r="' + rd.r + '">' +
        '<div class="node-top"><span class="node-r">R' + rd.r + '</span><span class="node-tag">' + QS.esc(tag) + '</span></div>' +
        '<div class="node-body">' + nodeBodyHtml(rd, isNext) + '</div>' +
        '</div></div>';
    });
    el.stageNodes.innerHTML = html;
    applyBoardHeights();

    // 보드에 핀(캐릭터) 배치: 방금 끝난 라운드 → 다음 라운드로 부드럽게 이동 (표 셀 중심 = (r-0.5)/5)
    var players = (board.players || []).filter(function (p) { return p.connected; });
    el.stagePins.innerHTML = '';
    if (!players.length) return;
    var bw = el.stageBoard.clientWidth || (window.innerWidth * 0.94);
    function centerOf(r) {
      if (r < 1) r = 1; if (r > NR) r = NR;
      return Math.round(bw * (r - 0.5) / NR);
    }
    var fromRound = opts.animate ? (nextRound - 1) : (nextRound || board.currentRound);
    var toRound = nextRound || board.currentRound;
    if (fromRound < 1) fromRound = 1;
    if (toRound < 1) toRound = 1;
    var fromX = centerOf(fromRound);
    var toX = centerOf(toRound);
    var pinSize = Math.max(42, Math.min(84, Math.round(bw * 0.044)));
    var slot = pinSize + 6;
    var half = slot / 2 + 2;
    function clampPin(x) { return Math.max(half, Math.min(bw - half, x)); }

    players.forEach(function (p, i) {
      var offset = (i - (players.length - 1) / 2) * slot;
      var pin = document.createElement('div');
      pin.className = 'stage-pin' + (opts.pickerPid && p.pid === opts.pickerPid ? ' picker' : '');
      pin.innerHTML = '<div class="pin-bubble" style="width:' + pinSize + 'px;height:' + pinSize + 'px">' +
        QS.avatarHtml(p.avatar, 'pin-img') + '</div>' +
        '<span class="pin-nick">' + QS.esc(p.nick) + '</span>';
      pin.style.width = slot + 'px';
      pin.style.marginLeft = (-slot / 2) + 'px';
      pin.style.left = clampPin(fromX + offset) + 'px';
      el.stagePins.appendChild(pin);
      if (opts.animate && fromX !== toX) {
        pin.style.transitionDelay = (i * 70) + 'ms';
        setTimeout(function () { pin.style.left = clampPin(toX + offset) + 'px'; }, 80);
      } else {
        pin.style.left = clampPin(toX + offset) + 'px';
      }
    });
  }

  // ================= TV 렌더링: 문제 =================
  function showMultFlash(d) {
    el.multFlash.classList.add('hidden');
    var icon, text, sub;
    if (d.finalRound) {
      icon = '🔥';
      text = '마지막 라운드! 역전 찬스 ×2배!';
      sub = '1등 200 · 2등 160 · 3등 120 · 4등+ 100점 — 점수가 두 배!';
      sfx('finalBanner');
    } else if (d.roundMult > 1) {
      icon = d.roundMult === 3 ? '🔥' : '💰';
      if (d.mode === 'board') {
        text = d.roundName + ' 라운드 ×' + d.roundMult + '배!';
        sub = d.roundMult === 3 ? '파이널! 1등 300 · 2등 240 · 3등 180 · 4등+ 150점' : '찬스! 1등 200 · 2등 160 · 3등 120 · 4등+ 100점';
      } else {
        text = (d.roundMult === 3 ? '파이널 문제 ×3배!' : '찬스 문제 ×2배!');
        sub = '맞춘 순서대로 1등 ' + QS.fmt(100 * d.roundMult) + ' · 2등 ' + QS.fmt(80 * d.roundMult) + ' · 3등 ' + QS.fmt(60 * d.roundMult) + '점';
      }
    } else if (d.itemRound && d.mode === 'board') {
      icon = '⚡';
      text = '아이템전 라운드!';
      sub = '아이템 5종(얼리기·안개·×2 점수권·50:50·셔플 폭탄) 사용 가능!';
    } else {
      return;
    }
    el.mfIcon.textContent = icon;
    el.mfText.textContent = text;
    el.mfSub.textContent = sub;
    el.multFlash.classList.remove('hidden');
    el.multFlash.classList.remove('play');
    void el.multFlash.offsetWidth;
    el.multFlash.classList.add('play');
    clearTimeout(multFlashTimer);
    multFlashTimer = setTimeout(function () {
      el.multFlash.classList.add('hidden');
      el.multFlash.classList.remove('play');
    }, 1900);
  }

  // v4.1: 4칸 사진 그리드 (TV·공개화면 공용)
  function quadGridHtml(images, answerIdx, reveal) {
    var letters = QS.LETTERS;
    return '<div class="quad-grid' + (reveal ? ' reveal' : '') + '">' + (images || []).map(function (src, i) {
      var cls = 'quad-cell c' + i;
      if (reveal) cls += (i === answerIdx ? ' correct' : ' wrong');
      return '<div class="' + cls + '">' +
        '<img class="quad-img" src="' + QS.esc(src) + '" alt="사진 ' + letters[i] + '">' +
        '<span class="quad-badge">' + letters[i] + '</span>' +
        (reveal ? '<span class="quad-mark">' + (i === answerIdx ? '❌ 가짜' : '⭕ 진짜') + '</span>' : '') +
        '</div>';
    }).join('') + '</div>';
  }

  // v5.3: 드라마·영화 초성 문제 포스터 카드 (실패 시 깔끔한 폴백 카드)
  function posterHtml(p) {
    if (!p) return '';
    var src = p.src || '', title = p.title || '', alt = p.alt || ((title || '작품') + ' 포스터');
    var cap = '🎬 ' + QS.esc(p.kind || '작품') + (p.year ? (' · ' + p.year) : '') + ' · 포스터를 보고 제목을 맞혀 보세요!';
    if (src) {
      return '<div class="poster-card"><div class="poster-frame" data-title="' + QS.esc(title) + '">' +
        '<img class="poster-img" src="' + QS.esc(src) + '" alt="' + QS.esc(alt) + '" onerror="if(this.parentNode){this.parentNode.classList.add(\'poster-fail\');this.style.display=\'none\';}">' +
        '</div><div class="poster-cap">' + cap + '</div></div>';
    }
    return '<div class="poster-card poster-noimg"><div class="poster-frame poster-fail" data-title="' + QS.esc(title) + '"></div>' +
      '<div class="poster-cap">' + cap + '</div></div>';
  }

  function renderQuestion(d) {
    var isBoard = d.mode === 'board';
    var isSpeed = d.mode === 'speedox';
    var qtype = d.type || '';
    var isShort = qtype === 'short';
    var isQuad = qtype === 'quad_img';
    var isOx = qtype === 'ox';
    if (isBoard) el.qProgress.textContent = 'R' + d.round + '/' + (d.totalRounds || 5) + ' · 문제 ' + d.inRoundNo + ' / ' + d.inRoundOf;
    else if (isSpeed) el.qProgress.textContent = '⚡ ' + (d.index + 1) + ' / ' + d.total;
    else el.qProgress.textContent = '문제 ' + (d.index + 1) + ' / ' + d.total;

    if (isBoard) el.qRoundChip.textContent = d.finalRound ? ('🔥 역전 찬스 ×2배') : QS.roundTag(d.round);
    else if (isSpeed) el.qRoundChip.textContent = '⚡ 스피드 OX 20';
    else el.qRoundChip.textContent = d.roundMult === 3 ? '🔥 파이널 문제 ×3배' : d.roundMult === 2 ? '💰 찬스 문제 ×2배' : '🎯 클래식';
    el.qRoundChip.className = 'q-round' + (d.roundMult > 1 ? ' gold' : '') + (d.itemRound ? ' item' : '') + (isSpeed ? ' speed' : '');

    el.qCategory.textContent = d.category;
    el.qItemBadge.classList.toggle('hidden', !d.itemRound);

    // v4.1: 문제 유형 배지 / 단답형 힌트
    if (el.qTypeBadge) {
      var tb = '';
      if (isQuad) tb = '🖼 다음 중 가짜인 것은?';
      else if (isOx && d.image) tb = '🖼 이게 진짜 있다고? O / X';
      else if (isOx) tb = '⚡ O / X';
      el.qTypeBadge.textContent = tb;
      el.qTypeBadge.classList.toggle('hidden', !tb);
    }
    if (el.qShortHint) el.qShortHint.classList.toggle('hidden', !isShort);
    el.qText.textContent = d.question;

    // 그림 문제: quad_img 2×2 그리드 > 인라인 SVG(수학) > 사진(포켓몬 실루엣·가짜 찾기·위인·내 문제)
    var fig = '', isPoster = false;
    if (isQuad && d.images && d.images.length === 4) fig = quadGridHtml(d.images, -1, false);
    else if (d.figureSvg) fig = d.figureSvg;
    else if (d.image) {
      var src = d.silhouette ? QS.silSrc(d.image) : d.image;
      if (src) fig = '<img class="q-fig-img' + (d.silhouette ? ' silhouette-img' : (isOx ? ' q-fig-photo' : '')) + '" src="' + QS.esc(src) + '" alt="문제 그림">';
    } else if (d.poster) { fig = posterHtml(d.poster); isPoster = true; }
    el.qFigure.innerHTML = fig;
    el.qFigure.classList.toggle('hidden', !fig);
    el.qFigure.classList.toggle('quad-figure', isQuad);
    el.qFigure.classList.toggle('poster-figure', isPoster);
    el.scenes.question.classList.toggle('has-fig', !!fig);
    el.scenes.question.classList.toggle('has-quad', isQuad);
    el.scenes.question.classList.toggle('has-ox', isOx);
    el.scenes.question.classList.toggle('is-short', isShort);

    if (isShort || isQuad) {
      el.qOptions.innerHTML = '';
      el.qOptions.classList.add('hidden');
      el.qOptions.classList.remove('ox-opts');
    } else {
      el.qOptions.classList.remove('hidden');
      el.qOptions.classList.toggle('ox-opts', isOx);
      el.qOptions.innerHTML = (d.options || []).map(function (opt, i) {
        return isOx ? oxOptHtml(opt, i, null) : optHtml(opt, i, null);
      }).join('');
    }
    updateAnswered(0, engine.activePlayers().length);
    showMultFlash(d);
    startHostTimer(d.deadline, d.limitMs, d.tensionMs);
  }

  // v4: renderQuestion 이 예외를 낸 경우에도 TV 에 문제가 뜨도록 최소 렌더
  function fallbackRenderQuestion(d) {
    var isBoard = d.mode === 'board';
    try { if (currentScene !== 'question') showScene('question'); } catch (e0) {}
    el.qProgress.textContent = isBoard
      ? ('R' + d.round + ' · 문제 ' + d.inRoundNo + ' / ' + d.inRoundOf)
      : (d.mode === 'speedox' ? ('⚡ ' + (d.index + 1) + ' / ' + d.total) : ('문제 ' + (d.index + 1) + ' / ' + d.total));
    if (isBoard) el.qRoundChip.textContent = QS.roundTag(d.round);
    else if (d.mode === 'speedox') el.qRoundChip.textContent = '⚡ 스피드 OX 20';
    else el.qRoundChip.textContent = d.roundMult === 3 ? '🔥 파이널 문제 ×3배' : d.roundMult === 2 ? '💰 찬스 문제 ×2배' : '🎯 클래식';
    el.qRoundChip.className = 'q-round' + (d.roundMult > 1 ? ' gold' : '') + (d.itemRound ? ' item' : '');
    el.qCategory.textContent = d.category || '';
    el.qItemBadge.classList.toggle('hidden', !d.itemRound);
    if (el.qTypeBadge) el.qTypeBadge.classList.add('hidden');
    if (el.qShortHint) el.qShortHint.classList.add('hidden');
    el.qText.textContent = d.question || '';
    el.qFigure.innerHTML = '';
    el.qFigure.classList.add('hidden');
    el.scenes.question.classList.remove('has-fig');
    var hideOpts = (d.type === 'short' || d.type === 'quad_img');
    el.qOptions.classList.toggle('hidden', hideOpts);
    el.qOptions.classList.toggle('ox-opts', d.type === 'ox');
    el.qOptions.innerHTML = hideOpts ? '' : (d.options || []).map(function (opt, i) {
      return d.type === 'ox' ? oxOptHtml(opt, i, null) : optHtml(opt, i, null);
    }).join('');
    el.multFlash.classList.add('hidden');
    el.multFlash.classList.remove('play');
    updateAnswered(0, engine.activePlayers().length);
    startHostTimer(d.deadline, d.limitMs, d.tensionMs);
  }

  // v4.1: 타이머 — 막판 tenseMs(기본 5초, 스피드 OX 3초)에 QS.Audio.startTension()만 가볍게(볼륨 덕킹 + 똑·딱)
  //  bgm('tense')로 <audio>를 다시 건드리지 않는다. 오디오 오류는 try/catch로 격리.
  function startHostTimer(endAt, limitMs, tensionMs) {
    cancelTimers();
    var tenseTriggered = false;
    var tenseMs = Math.max(1000, tensionMs || QS.TENSION_MS);
    var limit = Math.max(1, limitMs || 1);
    var tick = function () {
      var remaining = Math.max(0, endAt - Date.now());
      var ratio = Math.max(0, Math.min(1, remaining / limit));
      el.qTimerBar.style.width = (ratio * 100).toFixed(2) + '%';
      el.qSeconds.textContent = mathCeil(remaining / 1000);
      el.qTimerWrap.classList.toggle('warn', ratio <= 0.25);
      el.qTimerWrap.classList.toggle('tense', remaining <= tenseMs && remaining > 0);
      if (!tenseTriggered && remaining <= tenseMs && remaining > 0) {
        tenseTriggered = true;
        startTension();
      }
      if (remaining <= 0) {
        el.qSeconds.textContent = '0';
        if (timerInt) { clearInterval(timerInt); timerInt = 0; }
      }
    };
    tick();
    timerInt = setInterval(tick, 100);
  }
  function mathCeil(x) { return Math.max(0, Math.ceil(x - 1e-9)); }

  function renderRanking(target, ranking, max) {
    target.innerHTML = (ranking || []).slice(0, max).map(function (p) {
      return QS.rankRowHtml(p, false);
    }).join('');
  }

  // 정답 공개 "짠!" 오버레이: 실루엣 → 풀컬러 / 수학 도형·쌓기나무 / 위인 사진
  function renderRevealPop(d) {
    var q = currentQuestion || {};
    var html = '';
    if (q.type === 'quad_img') { el.revealPop.classList.add('hidden'); return; }
    if (q.image) html = '<img class="pop-img" src="' + QS.esc(q.image) + '" alt="정답 그림">';
    else if (q.figureSvg) html = q.figureSvg;
    if (!html) { el.revealPop.classList.add('hidden'); return; }
    el.popImg.innerHTML = html;
    if (q.type === 'short') el.popCap.textContent = '짠! 정답은 ' + d.optionText;
    else el.popCap.textContent = '짠! 정답은 ' + QS.LETTERS[d.answer] + ' · ' + d.optionText;
    el.revealPop.classList.remove('hidden');
    el.revealPop.classList.remove('play');
    void el.revealPop.offsetWidth;
    el.revealPop.classList.add('play');
    clearTimeout(popTimer);
    popTimer = setTimeout(function () {
      popTimer = 0;
      el.revealPop.classList.add('hidden');
      el.revealPop.classList.remove('play');
    }, 3000);
  }

  function renderReveal(d) {
    var q = currentQuestion || { category: '', question: '', options: [] };
    renderRevealPop(d);
    var isBoard = d.mode === 'board';
    var isSpeed = d.mode === 'speedox';
    var qtype = d.type || q.type || '';
    var isShort = qtype === 'short';
    var isQuad = qtype === 'quad_img';
    var isOx = qtype === 'ox';
    el.rProgress.textContent = isBoard
      ? ('R' + d.round + '/' + (d.totalRounds || 5) + ' · 문제 ' + d.inRoundNo + ' / ' + d.inRoundOf)
      : (isSpeed ? ('⚡ ' + (d.index + 1) + ' / ' + d.total) : ('문제 ' + (d.index + 1) + ' / ' + d.total));

    if (isBoard) el.rRoundChip.textContent = d.finalRound ? ('🔥 역전 찬스 ×2배') : QS.roundTag(d.round);
    else if (isSpeed) el.rRoundChip.textContent = '⚡ 스피드 OX 20';
    else el.rRoundChip.textContent = d.roundMult === 3 ? '🔥 파이널 문제 ×3배' : d.roundMult === 2 ? '💰 찬스 문제 ×2배' : '🎯 클래식';
    el.rRoundChip.className = 'q-round' + (d.roundMult > 1 ? ' gold' : '') + (d.itemRound ? ' item' : '') + (isSpeed ? ' speed' : '');
    el.rCategory.textContent = q.category;

    if (d.roundMult > 1) {
      el.rMultBadge.classList.remove('hidden');
      el.rMultBadge.textContent = (d.roundMult === 3 ? '🔥 ×3배 파이널!' : '💰 ×2배 찬스!') + ' 정답 1등 ' + QS.fmt(100 * d.roundMult) + '점';
    } else {
      el.rMultBadge.classList.add('hidden');
    }

    el.rText.textContent = q.question;

    // v4.1: 유형별 정답 공개 — 단답형 / 4칸 사진 / O/X / 4지선다
    if (isShort) {
      el.rOptions.className = 'q-options reveal-opts short-reveal';
      el.rOptions.innerHTML = '<div class="short-answer-box"><span class="sab-label">정답</span>' +
        '<b class="sab-text">' + QS.esc(d.optionText || d.answerText || '') + '</b></div>';
    } else if (isQuad) {
      el.rOptions.className = 'q-options reveal-opts quad-reveal';
      el.rOptions.innerHTML = quadGridHtml(q.images || d.images || [], d.answer, true);
    } else {
      el.rOptions.className = 'q-options reveal-opts' + (isOx ? ' ox-opts reveal-ox' : '');
      el.rOptions.innerHTML = (q.options || []).map(function (opt, i) {
        return isOx ? oxOptHtml(opt, i, i === d.answer ? 'correct' : 'wrong') : optHtml(opt, i, i === d.answer ? 'correct' : 'wrong');
      }).join('');
    }

    // v5.3: 포스터 초성 문제 정답 공개 — 정답 옆에 작은 포스터 카드
    (function () {
      var rp = document.getElementById('rPosterBox');
      if (!rp) {
        rp = document.createElement('div');
        rp.id = 'rPosterBox';
        rp.className = 'r-poster-box';
        if (el.rExplain && el.rExplain.parentNode) el.rExplain.parentNode.insertBefore(rp, el.rExplain);
      }
      rp.innerHTML = d.poster ? posterHtml(d.poster) : '';
      rp.classList.toggle('hidden', !d.poster);
    })();

    el.rExplain.textContent = d.explanation || '';

    // v5: 정답 공개 화면 — 모든 참가자의 선택(또는 단답 입력·미응답)을 정답 순서(1·2·3등) 먼저, 그다음 오답·미응답 순으로 표시
    var allRes = (d.results || []).slice();
    function hasPick(r) { return r.choice != null || (r.text != null && r.text !== ''); }
    allRes.sort(function (a, b) {
      if (a.correct !== b.correct) return a.correct ? -1 : 1;
      if (a.correct && b.correct) {
        var ao = a.order || 99, bo = b.order || 99;
        if (ao !== bo) return ao - bo;
        return (b.gained || 0) - (a.gained || 0);
      }
      var ap = hasPick(a) ? 0 : 1, bp = hasPick(b) ? 0 : 1;
      if (ap !== bp) return ap - bp;
      return 0;
    });
    if (allRes.length === 0) {
      el.rAnswerers.innerHTML = '<div class="ans-title">참가자 선택</div><div class="ans-empty">참가자가 없어요.</div>';
    } else {
      el.rAnswerers.innerHTML = '<div class="ans-title">정답 공개 · 참가자 선택 <small>맞힌 순서대로 1등 → 2등 → 3등 · 그다음 오답·미응답</small></div><div class="ans-chips ans-all">' +
        allRes.map(function (r) {
          var picked = hasPick(r);
          var ord = r.order || 0;
          var isFirst = r.correct && ord === 1;
          var badge = '';
          if (r.correct) {
            var medal = ord === 1 ? '🥇' : ord === 2 ? '🥈' : ord === 3 ? '🥉' : '';
            badge = '<i class="ac-rank-badge r' + Math.min(ord, 4) + '">' + medal + ' ' + ord + '등</i>';
          }
          var pickTxt = '—';
          if (isShort) pickTxt = (r.text != null && r.text !== '') ? ('“' + r.text + '”') : '—';
          else if (r.choice != null) pickTxt = isOx ? (r.choice === 0 ? 'O' : 'X') : (QS.LETTERS[r.choice] || '—');
          var status;
          if (r.correct) {
            status = '정답 +' + QS.fmt(r.gained);
            if (r.mult > 1) status += ' <i class="ac-mult">×' + r.mult + '</i>';
            if (r.double > 1) status += ' <i class="ac-mult dbl">×2</i>';
          } else if (picked) status = '오답';
          else status = '미응답';
          var cls = 'ans-chip all ' + (r.correct ? 'correct' : (picked ? 'wrong' : 'none')) + (isFirst ? ' first' : '') + (r.correct && r.mult > 1 ? ' gold' : '');
          var comboBadge = (r.correct && r.combo >= 2) ? ('<i class="ac-combo c' + Math.min(r.combo, 4) + '">🔥 ' + r.combo + '연속' + (r.comboBonus ? (' +' + QS.fmt(r.comboBonus)) : '') + '</i>') : '';
          return '<span class="' + cls + (r.correct && r.combo >= 2 ? ' combo' : '') + '" data-pid="' + QS.esc(r.pid) + '" data-choice="' + (r.choice == null ? '' : r.choice) + '" data-correct="' + (r.correct ? '1' : '0') + '" data-picked="' + (picked ? '1' : '0') + '">' +
            badge + comboBadge +
            '<span class="ac-av">' + QS.avatarHtml(r.avatar) + '</span>' +
            '<span class="ac-nick">' + QS.esc(r.nick) + '</span>' +
            '<span class="ac-pick">→ ' + QS.esc(pickTxt) + '</span>' +
            '<b class="ac-status">' + status + '</b></span>';
        }).join('') + '</div>';
    }

    renderRanking(el.rRanking, d.ranking, 12);

    var nextLabel;
    var totalR = d.totalRounds || (engine && engine.totalRounds) || 5;
    var mgNext = (isBoard && d.roundEnd && d.round < totalR - 1) ? QS.miniInfo((engine && engine.miniPlan && engine.miniPlan[d.round - 1]) || 'cup') : null;
    if (d.isLast) nextLabel = '🏆 최종 결과 보기';
    else if (d.roundEnd) {
      if (isBoard && d.round < totalR - 1) nextLabel = mgNext.icon + ' 다음: ' + mgNext.name + ' ▶';
      else if (isBoard && d.round === totalR - 1) nextLabel = '🎰 다음: 하극상 룰렛 ▶';
      else nextLabel = '🗺️ 다음 라운드 ▶';
    } else nextLabel = '다음 문제 ▶';
    el.nextBtn.textContent = nextLabel;

    var secs = Math.round(d.autoNextMs / 1000);
    el.autoNextHint.textContent = secs > 0
      ? secs + '초 후 자동으로 ' + (d.isLast ? '최종 결과' : (d.roundEnd ? (mgNext ? mgNext.name + ' 미니게임' : (isBoard && d.round === totalR - 1 ? '하극상 룰렛' : '스테이지 보드')) : '다음 문제')) + '로 넘어가요'
      : '';

    if (autoInt) { clearInterval(autoInt); autoInt = 0; }
    if (autoRaf) { cancelAnimationFrame(autoRaf); autoRaf = 0; }
    var bar = el.autoNextBar;
    if (d.autoNextMs > 0) {
      var start = performance.now(), dur = d.autoNextMs;
      var tick = function () {
        var rem = Math.max(0, dur - (performance.now() - start));
        bar.style.width = ((rem / dur) * 100).toFixed(2) + '%';
        if (rem <= 0 && autoInt) { clearInterval(autoInt); autoInt = 0; }
      };
      tick();
      autoInt = setInterval(tick, 100);
    } else {
      bar.style.width = '0%';
    }
  }

  // v4: renderReveal 이 예외를 낸 경우에도 TV 에 정답 화면이 뜨도록 최소 렌더
  function fallbackRenderReveal(d) {
    var q = currentQuestion || { category: '', question: '', options: [] };
    try { if (currentScene !== 'reveal') showScene('reveal'); } catch (e0) {}
    var isBoard = d.mode === 'board';
    el.rProgress.textContent = isBoard
      ? ('R' + d.round + ' · 문제 ' + d.inRoundNo + ' / ' + d.inRoundOf)
      : ('문제 ' + (d.index + 1) + ' / ' + d.total);
    if (isBoard) el.rRoundChip.textContent = QS.roundTag(d.round);
    else el.rRoundChip.textContent = d.roundMult === 3 ? '🔥 파이널 문제 ×3배' : d.roundMult === 2 ? '💰 찬스 문제 ×2배' : '🎯 클래식';
    el.rRoundChip.className = 'q-round' + (d.roundMult > 1 ? ' gold' : '') + (d.itemRound ? ' item' : '');
    el.rCategory.textContent = q.category || '';
    el.rMultBadge.classList.add('hidden');
    el.rText.textContent = q.question || '';
    el.rOptions.innerHTML = (q.options || []).map(function (opt, i) {
      return optHtml(opt, i, i === d.answer ? 'correct' : 'wrong');
    }).join('');
    el.rExplain.textContent = d.explanation || '';
    var winners = (d.results || []).filter(function (r) { return r.correct; })
      .sort(function (a, b) { return (a.order || 99) - (b.order || 99); });
    if (winners.length === 0) {
      el.rAnswerers.innerHTML = '<div class="ans-title">이번 문제 정답자</div><div class="ans-empty">아무도 못 맞혔어요! 😱</div>';
    } else {
      el.rAnswerers.innerHTML = '<div class="ans-title">이번 문제 정답자</div><div class="ans-chips">' +
        winners.map(function (w) {
          var ord = w.order || 1;
          return '<span class="ans-chip"><span class="ac-av">' + QS.avatarHtml(w.avatar) + '</span>' +
            QS.esc(w.nick) + ' <i class="ac-rank r' + Math.min(ord, 4) + '">정답 ' + ord + '등</i> <b>+' + QS.fmt(w.gained) + '</b></span>';
        }).join('') + '</div>';
    }
    renderRanking(el.rRanking, d.ranking, 12);
    el.nextBtn.textContent = d.isLast ? '🏆 최종 결과 보기' : (d.roundEnd ? '🗺️ 다음 라운드 ▶' : '다음 문제 ▶');
    el.autoNextHint.textContent = '';
    if (autoInt) { clearInterval(autoInt); autoInt = 0; }
    el.autoNextBar.style.width = '0%';
  }

  // ================= TV 렌더링: 최종 결과 (우승 세레머니) =================
  function podiumSideHtml(p, cls, medal) {
    if (!p) return '<div class="side-card empty"><div class="side-av">👤</div><div class="side-nick">—</div></div>';
    return '<div class="side-card ' + cls + '">' +
      '<div class="side-medal">' + medal + '</div>' +
      '<div class="side-av">' + QS.avatarHtml(p.avatar) + '</div>' +
      '<div class="side-nick">' + QS.esc(p.nick) + '</div>' +
      '<div class="side-score">' + QS.fmt(p.score) + '점</div>' +
      '</div>';
  }

  function renderFinal(d) {
    var rk = d.ranking || [];
    var champ = rk[0] || null;

    if (champ) {
      el.champAv.innerHTML = QS.avatarHtml(champ.avatar);
      // v3: 닉네임만 깔끔하게 (빡! 제거)
      el.champNick.textContent = champ.nick;
      el.champScore.textContent = QS.fmt(champ.score) + '점';
    } else {
      el.champAv.innerHTML = '👤';
      el.champNick.textContent = '—';
      el.champScore.textContent = '0점';
    }
    el.pod2.innerHTML = podiumSideHtml(rk[1], 'second', '🥈');
    el.pod3.innerHTML = podiumSideHtml(rk[2], 'third', '🥉');

    el.finalRanking.innerHTML = rk.map(function (p) {
      var label = p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : (p.rank + '위');
      return '<li class="final-row r' + p.rank + '"><span class="rk">' + label + '</span>' +
        '<span class="rav">' + QS.avatarHtml(p.avatar) + '</span>' +
        '<span class="rnick">' + QS.esc(p.nick) + '</span>' +
        '<span class="rscore">' + QS.fmt(p.score) + '점</span></li>';
    }).join('');

    el.finalMode.textContent = '🎮 ' + (d.modeLabel || (d.mode === 'board' ? '5라운드 보드' : '클래식'));

    if (!DEMO) {
      try { QS.Hall.addGame(rk, d.modeLabel || ''); } catch (e) {}
    }
    launchConfetti();
  }

  function launchConfetti() {
    var box = $('#confetti');
    if (!box) return;
    box.innerHTML = '';
    var colors = ['#ff4d6d', '#ffd166', '#06d6a0', '#118ab2', '#ef476f', '#8338ec', '#fb8500', '#fbbf24'];
    for (var i = 0; i < 90; i++) {
      var s = document.createElement('i');
      s.style.left = (Math.random() * 100) + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * 2.6) + 's';
      s.style.animationDuration = (2.4 + Math.random() * 2.4) + 's';
      s.style.width = (0.5 + Math.random() * 0.6) + 'vw';
      s.style.height = (1.1 + Math.random() * 0.9) + 'vw';
      box.appendChild(s);
    }
  }

  // ================= 🏆 명예의 전당 모달 =================
  var rankTab = 'top';

  function openRankModal(tab) {
    if (tab) rankTab = tab;
    el.rankModal.classList.remove('hidden');
    renderRankModal();
    if (engine) broadcast(tvStatePayload());
  }
  function closeRankModal() { el.rankModal.classList.add('hidden'); if (engine) broadcast(tvStatePayload()); }

  function renderRankModal() {
    var hall = QS.Hall.load();
    el.rankTabTop.classList.toggle('sel', rankTab === 'top');
    el.rankTabWins.classList.toggle('sel', rankTab === 'wins');
    var html = '';
    if (rankTab === 'top') {
      if (!hall.top.length) {
        html = '<div class="rank-empty">아직 기록이 없어요.<br>게임을 마치면 최고 점수가 여기에 저장돼요!</div>';
      } else {
        html = '<ol class="hall-list">' + hall.top.map(function (e, i) {
          var medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1);
          return '<li class="hall-row' + (i === 0 ? ' first' : '') + '">' +
            '<span class="hall-rank">' + medal + '</span>' +
            '<span class="hall-av">' + QS.avatarHtml(e.avatar) + '</span>' +
            '<span class="hall-nick">' + QS.esc(e.nick) + '</span>' +
            '<span class="hall-mode">' + QS.esc(e.mode || '') + '</span>' +
            '<span class="hall-date">' + QS.esc(e.date || '') + '</span>' +
            '<b class="hall-score">' + QS.fmt(e.score) + '점</b>' +
            '</li>';
        }).join('') + '</ol>';
      }
    } else {
      if (!hall.wins.length) {
        html = '<div class="rank-empty">아직 우승 기록이 없어요.<br>우승자가 나오면 여기에 횟수가 쌓여요!</div>';
      } else {
        html = '<ol class="hall-list">' + hall.wins.map(function (e, i) {
          var medal = i === 0 ? '👑' : (i + 1);
          return '<li class="hall-row' + (i === 0 ? ' first' : '') + '">' +
            '<span class="hall-rank">' + medal + '</span>' +
            '<span class="hall-av">' + QS.avatarHtml(e.avatar) + '</span>' +
            '<span class="hall-nick">' + QS.esc(e.nick) + '</span>' +
            '<b class="hall-wins">🏆 ' + e.wins + '회 우승</b>' +
            '<span class="hall-best">최고 ' + QS.fmt(e.best) + '점</span>' +
            '</li>';
        }).join('') + '</ol>';
      }
    }
    el.rankBody.innerHTML = html;
  }

  // ================= v3: ✏️ 내 문제 모달 (localStorage 전용) =================
  var cqType = 'short';   // v4.1: 기본값 단답형(정답 1개)
  function setCqType(t) {
    cqType = (t === 'choice') ? 'choice' : 'short';
    if (el.cqTypeShort) el.cqTypeShort.classList.toggle('sel', cqType === 'short');
    if (el.cqTypeChoice) el.cqTypeChoice.classList.toggle('sel', cqType === 'choice');
    if (el.cqShortBox) el.cqShortBox.classList.toggle('hidden', cqType !== 'short');
    if (el.cqChoiceBox) el.cqChoiceBox.classList.toggle('hidden', cqType !== 'choice');
  }

  function renderCustomQList() {
    var raw = QS.CustomQ.load();
    el.cqCount.textContent = raw.length + '개';
    if (!raw.length) {
      el.cqList.innerHTML = '<div class="cq-empty">아직 저장된 내 문제가 없어요.<br>위에서 우리 가족만의 문제를 추가해 보세요!</div>';
      return;
    }
    el.cqList.innerHTML = raw.map(function (q, i) {
      var ansLine = q.type === 'short'
        ? '정답: ' + QS.esc(q.answerText) + ' <small>(단답형)</small>'
        : '정답: ' + QS.LETTERS[q.answer] + ' · ' + QS.esc(q.options[q.answer]);
      return '<div class="cq-item" data-idx="' + i + '">' +
        '<div class="cq-item-q">' + QS.esc(q.question) + '</div>' +
        '<div class="cq-item-a">' + ansLine + '</div>' +
        '<button class="pill-btn danger cq-del" type="button" data-idx="' + i + '">🗑 삭제</button>' +
        '</div>';
    }).join('');
  }

  function openCustomQModal() {
    el.customQModal.classList.remove('hidden');
    el.cqMsg.textContent = '';
    renderCustomQList();
    renderAddqQR();
    if (engine) broadcast(tvStatePayload());
  }
  function closeCustomQModal() { el.customQModal.classList.add('hidden'); if (engine) broadcast(tvStatePayload()); }

  // v4: 내 문제 모달의 “📱 폰으로 편하게 추가하기” QR (play.html?room=XXXX&addq=1)
  function addqUrl() {
    var base = location.origin + location.pathname.replace(/[^/]*$/, '');
    return base + 'play.html?room=' + encodeURIComponent(code) + '&addq=1';
  }
  function renderAddqQR() {
    if (!el.cqQrWrap || !el.cqQrBox) return;
    if (DEMO || !code) { el.cqQrWrap.classList.add('hidden'); return; }
    el.cqQrWrap.classList.remove('hidden');
    var url = addqUrl();
    el.cqQrUrl.textContent = url;
    renderQR(el.cqQrBox, url);
    try { el.cqQrWrap.setAttribute('data-url', url); } catch (e) {}
  }

  // v4: 폰(QR addq 페이지·방장 폰)에서 온 내 문제 추가/삭제/목록 요청 → TV localStorage(qs-custom-q-v1)에만 저장
  function sendAddqAck(pid, ok, extra) {
    var out = { t: 'addqAck', ok: !!ok };
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) out[k] = extra[k];
    out.count = (QS.CustomQ.load() || []).length;
    out.list = QS.CustomQ.load();
    sendTo(pid, out);
  }

  function handleAddqMessage(pid, msg) {
    try {
      if (msg.t === 'addqListReq') {
        sendTo(pid, { t: 'addqList', list: QS.CustomQ.load() });
        return;
      }
      if (msg.t === 'addqDel') {
        var id = String(msg.id == null ? '' : msg.id).slice(0, 60);
        var raw0 = QS.CustomQ.load();
        var idx = -1;
        for (var i = 0; i < raw0.length; i++) if (raw0[i].id === id) { idx = i; break; }
        if (idx < 0) { sendAddqAck(pid, false, { reason: '이미 지워졌거나 없는 문제예요.' }); return; }
        raw0.splice(idx, 1);
        if (!QS.CustomQ.saveRaw(raw0)) { sendAddqAck(pid, false, { reason: '저장 공간을 비우지 못했어요.' }); return; }
        updateEngineExtra();
        if (!el.customQModal.classList.contains('hidden')) renderCustomQList();
        tvToast('🗑 폰에서 내 문제를 삭제했어요', 1600);
        sendAddqAck(pid, true, { deleted: id });
        return;
      }
      // addq: 새 문제 (v4.1: type 'short' 단답형 또는 기본 4지선다)
      var it = msg.item || {};
      var qtext = String(it.question == null ? '' : it.question).replace(/\s+/g, ' ').trim().slice(0, 200);
      if (!qtext) { sendAddqAck(pid, false, { reason: '질문을 입력해 주세요.' }); return; }
      var img = '';
      if (typeof it.image === 'string' && it.image) {
        if (it.image.indexOf('data:image/jpeg;base64,') !== 0) { sendAddqAck(pid, false, { reason: '사진은 JPEG 형식만 보낼 수 있어요.' }); return; }
        if (it.image.length > 46000) { sendAddqAck(pid, false, { reason: '사진이 너무 커요 (약 34KB 이하로 보내 주세요).' }); return; }
        img = it.image;
      }
      var item;
      if (it.type === 'short') {
        var toks = QS.CustomQ.splitAnswers(it.answerText);
        if (!toks.length) { sendAddqAck(pid, false, { reason: '정답을 입력해 주세요.' }); return; }
        item = {
          id: 'my-' + Date.now().toString(36) + QS.randId(3), type: 'short', question: qtext,
          answerText: toks.join(', '), options: [], answer: -1,
          explanation: String(it.explanation == null ? '' : it.explanation).trim().slice(0, 200)
        };
      } else {
        var opts = Array.isArray(it.options) ? it.options.slice(0, 4).map(function (o) { return String(o == null ? '' : o).trim().slice(0, 60); }) : [];
        var ans = Number(it.answer);
        if (opts.length !== 4 || opts.some(function (o) { return !o; })) { sendAddqAck(pid, false, { reason: '보기 A·B·C·D를 모두 입력해 주세요.' }); return; }
        if (opts[0] === opts[1] || opts[0] === opts[2] || opts[0] === opts[3] || opts[1] === opts[2] || opts[1] === opts[3] || opts[2] === opts[3]) {
          sendAddqAck(pid, false, { reason: '보기 4개는 서로 다른 내용이어야 해요.' }); return;
        }
        if (!(ans >= 0 && ans <= 3) || Math.floor(ans) !== ans) { sendAddqAck(pid, false, { reason: '정답을 다시 골라 주세요.' }); return; }
        item = {
          id: 'my-' + Date.now().toString(36) + QS.randId(3), question: qtext, options: opts, answer: ans,
          explanation: String(it.explanation == null ? '' : it.explanation).trim().slice(0, 200)
        };
      }
      var raw = QS.CustomQ.load();
      if (raw.length >= 80) { sendAddqAck(pid, false, { reason: '저장된 내 문제가 너무 많아요 (최대 80개).' }); return; }
      if (img) item.image = img;
      raw.push(item);
      if (!QS.CustomQ.saveRaw(raw)) { sendAddqAck(pid, false, { reason: 'TV 저장 공간이 부족해요. 사진을 빼거나 기존 문제를 지워 주세요.' }); return; }
      updateEngineExtra();
      if (!el.customQModal.classList.contains('hidden')) renderCustomQList();
      tvToast(item.type === 'short' ? '📱 폰에서 내 문제(단답형) 1개가 추가됐어요!' : '📱 폰에서 내 문제 1개가 추가됐어요!', 2000);
      sendAddqAck(pid, true, { id: item.id, count: raw.length });
    } catch (e) {
      reportRenderError('addq', e);
      try { sendAddqAck(pid, false, { reason: 'TV에서 저장하지 못했어요.' }); } catch (e2) {}
    }
  }

  function updateEngineExtra() {
    var raw = QS.CustomQ.load();
    engine.setExtraQuestions(QS.CustomQ.toEngine(raw));
    if (engine.phase === 'lobby') renderLobby(engine.playerList());
    updateModeUi();
    broadcastLobbyCfg();
  }

  function handleCqImageFile(file) {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) { el.cqMsg.textContent = '사진은 6MB 이하만 넣을 수 있어요.'; return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        try {
          var max = 420;
          var w = img.width, h = img.height;
          var s = Math.min(1, max / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
          var cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          cv.getContext('2d').drawImage(img, 0, 0, cw, ch);
          cqImageData = cv.toDataURL('image/jpeg', 0.72);
          el.cqPreview.src = cqImageData;
          el.cqPreview.classList.remove('hidden');
          el.cqMsg.textContent = '사진 첨부됨 (약 ' + Math.round(cqImageData.length / 1024) + 'KB) · 이 TV에만 저장돼요.';
        } catch (e) { el.cqMsg.textContent = '사진을 처리하지 못했어요.'; }
      };
      img.onerror = function () { el.cqMsg.textContent = '사진을 읽지 못했어요.'; };
      img.src = reader.result;
    };
    reader.onerror = function () { el.cqMsg.textContent = '파일을 읽지 못했어요.'; };
    reader.readAsDataURL(file);
  }

  function saveCustomQ() {
    var q = el.cqQuestion.value.trim();
    if (!q) { el.cqMsg.textContent = '질문을 입력해 주세요.'; return; }
    var raw = QS.CustomQ.load();
    var item;
    if (cqType === 'short') {
      var toks = QS.CustomQ.splitAnswers(el.cqAnswerText ? el.cqAnswerText.value : '');
      if (!toks.length) { el.cqMsg.textContent = '정답을 입력해 주세요.'; return; }
      item = {
        id: 'my-' + Date.now().toString(36) + QS.randId(3), type: 'short', question: q.slice(0, 200),
        answerText: toks.join(', '), options: [], answer: -1, explanation: el.cqExplain.value.trim().slice(0, 200)
      };
    } else {
      var opts = [el.cqOpt0.value, el.cqOpt1.value, el.cqOpt2.value, el.cqOpt3.value].map(function (x) { return x.trim(); });
      var ans = Number(el.cqAnswer.value) || 0;
      if (opts.some(function (o) { return !o; })) { el.cqMsg.textContent = '보기 A·B·C·D를 모두 입력해 주세요.'; return; }
      item = { id: 'my-' + Date.now().toString(36) + QS.randId(3), question: q.slice(0, 200), options: opts, answer: ans, explanation: el.cqExplain.value.trim().slice(0, 200) };
    }
    if (cqImageData) item.image = cqImageData;
    raw.push(item);
    if (!QS.CustomQ.saveRaw(raw)) {
      el.cqMsg.textContent = '저장 공간이 부족해요. 사진을 빼거나 기존 문제를 지워 주세요.';
      return;
    }
    el.cqQuestion.value = ''; el.cqOpt0.value = ''; el.cqOpt1.value = ''; el.cqOpt2.value = ''; el.cqOpt3.value = '';
    if (el.cqAnswerText) el.cqAnswerText.value = '';
    el.cqExplain.value = ''; el.cqAnswer.value = '0'; el.cqImage.value = '';
    cqImageData = '';
    el.cqPreview.classList.add('hidden'); el.cqPreview.removeAttribute('src');
    el.cqMsg.textContent = '✅ 저장! \'커스텀\' 분야에서 「' + QS.CUSTOMQ_CAT + '」를 체크하면 게임에 섞여 나와요.';
    renderCustomQList();
    updateEngineExtra();
    tvToast('✏️ 내 문제 1개 추가됨 (이 TV에만 저장)', 2000);
  }

  function deleteCustomQ(idx) {
    var raw = QS.CustomQ.load();
    if (!raw[idx]) return;
    if (!window.confirm('이 내 문제를 삭제할까요?')) return;
    raw.splice(idx, 1);
    QS.CustomQ.saveRaw(raw);
    renderCustomQList();
    updateEngineExtra();
    tvToast('🗑 내 문제를 삭제했어요', 1500);
  }

  // ================= 이벤트 바인딩 & 부팅 =================
  function bindEvents() {
    // v5.3: 🔊 사운드 3단 믹서 팝오버 (BGM / 효과음 / MC 음성)
    if (el.soundBtn) el.soundBtn.addEventListener('click', function (e) { if (e && e.stopPropagation) e.stopPropagation(); toggleSoundPop(); });
    if (el.soundPop) el.soundPop.addEventListener('click', function (e) { if (e && e.stopPropagation) e.stopPropagation(); });
    document.addEventListener('click', function () { if (el.soundPop && !el.soundPop.classList.contains('hidden')) toggleSoundPop(false); });
    bindSoundPop();
    if (el.tvExitMini) el.tvExitMini.addEventListener('click', onTvMiniExit);
    if (el.againBtn) el.againBtn.addEventListener('click', onPlayAgain);
    if (el.lobbyVoiceBtn) el.lobbyVoiceBtn.addEventListener('click', function () {
      audioUnlock();
      if (window.QS.Host52 && QS.Host52.voiceModalOpen) QS.Host52.voiceModalOpen();
    });
    // v5.3: 라운드 수 선택 — 프리셋 + −/＋ 미세조절
    if (el.roundPresets) el.roundPresets.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== el.roundPresets && !(t.getAttribute && t.getAttribute('data-rounds'))) t = t.parentNode;
      if (!t || t === el.roundPresets) return;
      applyCfgPatch({ rounds: Number(t.getAttribute('data-rounds')) });
      broadcastLobbyCfg(); sfx('select');
    });
    if (el.roundDec) el.roundDec.addEventListener('click', function () { applyCfgPatch({ rounds: modeState.rounds - 1 }); broadcastLobbyCfg(); sfx('select'); });
    if (el.roundInc) el.roundInc.addEventListener('click', function () { applyCfgPatch({ rounds: modeState.rounds + 1 }); broadcastLobbyCfg(); sfx('select'); });

    el.rankBtn.addEventListener('click', function () { openRankModal(); });
    el.lobbyRankBtn.addEventListener('click', function () { openRankModal(); });
    el.finalRankBtn.addEventListener('click', function () { openRankModal(); });
    el.rankClose.addEventListener('click', closeRankModal);
    el.rankModal.addEventListener('click', function (e) { if (e.target === el.rankModal) closeRankModal(); });
    el.rankTabTop.addEventListener('click', function () { rankTab = 'top'; renderRankModal(); });
    el.rankTabWins.addEventListener('click', function () { rankTab = 'wins'; renderRankModal(); });
    el.rankReset.addEventListener('click', function () {
      if (!window.confirm('명예의 전당 기록을 모두 지울까요? 되돌릴 수 없어요.')) return;
      QS.Hall.clear();
      renderRankModal();
      tvToast('🗑 명예의 전당 기록을 지웠어요', 1600);
    });
    if (el.seenResetBtn) el.seenResetBtn.addEventListener('click', function () {
      if (!window.confirm('출제 이력(중복 방지)을 초기화할까요? 다음 게임부터 이미 봤던 문제도 다시 나와요.')) return;
      QS.SeenQ.clear();
      tvToast('🔄 출제 이력을 초기화했어요', 1700);
      if (engine) broadcast(tvStatePayload());
    });

    // 내 문제 모달
    el.customQBtn.addEventListener('click', openCustomQModal);
    el.cqClose.addEventListener('click', closeCustomQModal);
    el.customQModal.addEventListener('click', function (e) { if (e.target === el.customQModal) closeCustomQModal(); });
    el.cqSave.addEventListener('click', saveCustomQ);
    el.cqImage.addEventListener('change', function () { handleCqImageFile(el.cqImage.files && el.cqImage.files[0]); });
    el.cqImgClear.addEventListener('click', function () {
      cqImageData = ''; el.cqImage.value = ''; el.cqPreview.classList.add('hidden'); el.cqPreview.removeAttribute('src');
    });
    el.cqList.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.classList && t.classList.contains('cq-del')) deleteCustomQ(Number(t.getAttribute('data-idx')));
    });

    el.modeBoard.addEventListener('click', function () { applyCfgPatch({ mode: 'board' }); broadcastLobbyCfg(); });
    el.modeClassic.addEventListener('click', function () { applyCfgPatch({ mode: 'classic' }); broadcastLobbyCfg(); });
    el.modeCustom.addEventListener('click', function () { applyCfgPatch({ mode: 'custom' }); broadcastLobbyCfg(); });
    if (el.modeSpeedOx) el.modeSpeedOx.addEventListener('click', function () { applyCfgPatch({ mode: 'speedox' }); broadcastLobbyCfg(); sfx('select'); });
    // v4.1: 내 문제 형식 탭 (단답형 / 4지선다)
    if (el.cqTypeShort) el.cqTypeShort.addEventListener('click', function () { setCqType('short'); });
    if (el.cqTypeChoice) el.cqTypeChoice.addEventListener('click', function () { setCqType('choice'); });
    Array.prototype.forEach.call(el.classicCountRow.children, function (b) {
      b.addEventListener('click', function () {
        applyCfgPatch({ mode: 'classic', count: Number(b.getAttribute('data-count')) || 10 });
        broadcastLobbyCfg();
      });
    });
    el.presetRow.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== el.presetRow && !(t.getAttribute && t.getAttribute('data-preset'))) t = t.parentNode;
      if (!t || !t.getAttribute) return;
      applyCfgPatch({ preset: t.getAttribute('data-preset') });
      broadcastLobbyCfg();
      sfx('select');
    });
    el.catGrid.addEventListener('change', function (e) {
      var cb = e.target;
      if (!cb || !cb.getAttribute) return;
      var cat = cb.getAttribute('data-cat');
      if (!cat) return;
      var all = engine.categories;
      var boxes = el.catGrid.querySelectorAll('input[data-cat]');
      var cur = [];
      for (var i = 0; i < boxes.length; i++) if (boxes[i].checked) cur.push(boxes[i].getAttribute('data-cat'));
      if (!cur.length) { cur = all.slice(); cb.checked = true; tvToast('최소 1개 분야는 골라야 해요!', 1500); }
      // 카테고리 순서 유지
      cur = all.filter(function (c) { return cur.indexOf(c) >= 0; });
      applyCfgPatch({ cats: cur });
      broadcastLobbyCfg();
    });
    el.styleBoard.addEventListener('click', function () { applyCfgPatch({ customStyle: 'board' }); broadcastLobbyCfg(); });
    el.styleClassic.addEventListener('click', function () { applyCfgPatch({ customStyle: 'classic' }); broadcastLobbyCfg(); });
    Array.prototype.forEach.call(el.customCountRow.children, function (b) {
      b.addEventListener('click', function () {
        applyCfgPatch({ customStyle: 'classic', customCount: Number(b.getAttribute('data-count')) || 10 });
        broadcastLobbyCfg();
      });
    });

    el.exitBtn.addEventListener('click', function () {
      if (engine && engine.phase !== 'lobby' && engine.phase !== 'final') {
        if (!window.confirm('게임을 나가고 처음 화면으로 돌아갈까요?')) return;
      }
      location.href = 'index.html';
    });

    el.retryConnBtn.addEventListener('click', function () {
      if (DEMO) return;
      hostNet.tries = 0;
      hostNet.brokerIdx = (hostNet.brokerIdx + 1) % QS.BROKERS.length;
      connectHostNet();
    });

    el.errorRetry.addEventListener('click', function () { boot(); });

    el.startBtn.addEventListener('click', function () {
      if (el.startBtn.disabled) return;
      TTS.init();
      audioUnlock();
      if (window.QS.Host52 && QS.Host52.unlockAll) QS.Host52.unlockAll();
      sfx('start');
      startGameFromState();
    });

    el.nextBtn.addEventListener('click', function () {
      if (engine.phase === 'reveal' || engine.phase === 'stopResult' || engine.phase === 'rouletteResult' || engine.phase === 'cupResult' || engine.phase === 'moleResult' ||
          engine.phase === 'oddResult' || engine.phase === 'trafficResult' || engine.phase === 'simonResult') engine.goNext();
    });
    el.nextBtn.addEventListener('click', function () {
      if (window.QS && QS.Host52 && QS.Host52.onNextClick) QS.Host52.onNextClick();
    });

    // v5.1: 대기실 미니게임 선택 + 랜덤 출격 체험
    if (el.miniPickRow) el.miniPickRow.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== el.miniPickRow && !(t.getAttribute && t.getAttribute('data-mini') != null)) t = t.parentNode;
      if (!t || t === el.miniPickRow) return;
      var v = t.getAttribute('data-mini');
      applyCfgPatch({ miniPick: v || null });
      broadcastLobbyCfg();
      sfx('select');
    });
    if (el.miniTestBtn) el.miniTestBtn.addEventListener('click', function () {
      if (engine.phase !== 'lobby') return;
      audioUnlock();
      engine.startMiniTest(modeState.miniPick || null);
      sfx('start');
    });

    el.restartBtn.addEventListener('click', function () {
      if (DEMO) { clearBotTimers(); botEffects.clear(); }
      engine.restart();
    });

    window.addEventListener('resize', function () { fitViewport(); if (currentScene === 'board') fitViewport(); });
    window.addEventListener('orientationchange', function () { setTimeout(fitViewport, 200); });

    window.addEventListener('beforeunload', function () {
      try { if (hostNet.client) hostNet.client.end(); } catch (e) {}
      TTS.stop();
      stopTension();
    });
  }

  function boot() {
    TTS.init();
    updateTtsBtn();
    updateAudioBtns();
    showScene('loading');
    loadDeck().then(function (d) {
      deck = d;
      engine = new QuizEngine({
        questions: deck.questions,
        oxBank: deck.oxBank || [],
        timeLimitMs: deck.timeLimitMs,
        onEvent: handleEngineEvent
      });
      engine.setExtraQuestions(QS.CustomQ.toEngine(QS.CustomQ.load()));
      if (DEMO) window.__qsDemoEngine = engine;
      if (window.QS.Host52 && QS.Host52.init) QS.Host52.init({ engine: function () { return engine; }, showScene: showScene, el: el, sfx: sfx, bgm: bgm, broadcast: broadcast, sendTo: sendTo, beginState: beginState, tvToast: tvToast, TTS: TTS, fitViewport: fitViewport, miniChipText: miniChipText, updateAudioBtns: updateAudioBtns, renderScorebar: renderScorebar, DEMO: DEMO });
      window.__qsHostHooks = { engine: function () { return engine; }, state: function () { return state; }, sfx: sfx };
      if (params.has('debug')) {
        window.__qsEngine = engine;   // 점검용(?debug=1일 때만)
        window.__qsNet = hostNet;
        window.__qsAudio = QS.Audio;
        window.__qsHall = QS.Hall;
        window.__qsHost = {
          modeState: modeState,
          state: function () { return { seq: state.seq, phase: state.phase, qKey: state.qKey }; },
          errors: renderErrors,
          seenCount: function () { return QS.SeenQ ? QS.SeenQ.count() : 0; },
          oxBankCount: function () { return (engine.oxBank || []).length; },
          customQCount: function () { return (QS.CustomQ.load() || []).length; },
          addqUrl: function () { return addqUrl(); },
          bgm: function () { return { profile: bgmProfile(), gameNo: bgmGameNo, profiles: BGM_PROFILES.slice(), audio: QS.Audio ? QS.Audio.state() : null }; },
          tts: function () { return { supported: TTS.supported, checked: TTS.checked, koAvailable: TTS.koAvailable, enabled: TTS.enabled, voice: TTS.voice ? TTS.voice.name : null }; },
          cup: function () { return engine.cup ? { ball: engine.cup.ball, picks: engine.cup.picks, slots: cupSlots.slice(), n: engine.cup.n } : null; },
          mole: function () { return engine.mole ? { scores: engine.mole.scores } : null; },
          miniPlan: function () { return engine.miniPlan ? engine.miniPlan.slice() : []; },
          miniTest: function (id) { return engine.startMiniTest(id || null); },
        };
      }
      if (deck.title) document.title = deck.title + ' · TV 호스트';
      updateModeUi();
      if (DEMO) {
        showScene('lobby');
        setupDemo();
      } else {
        showScene('lobby');
        code = QS.genCode();
        topics = QS.topics(code);
        updateJoinInfo();
        renderLobby(engine.playerList());
        startPresenceWatch();
        connectHostNet();
      }
      bgmFor('lobby');
    }).catch(function (err) {
      showError('문제 덱을 불러오지 못했어요', (err && err.message ? err.message : '알 수 없는 오류') + ' — questions.json 파일을 확인해 주세요.');
    });
  }

  bindEvents();
  boot();
})();
