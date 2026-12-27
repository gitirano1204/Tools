/* 신영네 파티 v5.2 — 신규 미니게임 10종 공용 데이터·헬퍼 (host / player / engine 공통, ES5)
 *  - QS.M52 : 미니게임 10종 메타 + 라운드 데이터 빌더
 *  - QS.CTRL : 폰 리모컨 ▲ 삼각형 3색 버튼 (위 초록 · 아래왼쪽 빨강 · 아래오른쪽 파랑)
 *  - QS.FD : 틀린그림찾기(SVG 장면 생성기 · 60초 시간제)
 *  - QS.SNDQ : 1초 소리 퀴즈 문항
 */
(function () {
  'use strict';
  var QS = window.QS;
  if (!QS) return;

  // ▲ 삼각형 3색 컨트롤러: 0=🟢 위(초록) · 1=🔴 아래왼쪽(빨강) · 2=🔵 아래오른쪽(파랑)
  QS.CTRL = [
    { i: 0, key: 'g', name: '초록', color: '#22c55e', img: 'assets/v52/btn_green.png', pos: 'top' },
    { i: 1, key: 'r', name: '빨강', color: '#ef4444', img: 'assets/v52/btn_red.png', pos: 'bl' },
    { i: 2, key: 'b', name: '파랑', color: '#3b82f6', img: 'assets/v52/btn_blue.png', pos: 'br' }
  ];
  QS.CTRL_POS = ['top', 'bl', 'br'];

  // ▲ 3색 버튼 HTML (폰용) — data-ctl="0|1|2"
  QS.ctlBtnHtml = function (idx, label, cls) {
    var c = QS.CTRL[idx];
    return '<button type="button" class="ctl-btn ctl-' + c.key + ' ' + (cls || '') + '" data-ctl="' + idx + '">' +
      '<span class="ctl-img" style="background-image:url(' + c.img + ')"></span>' +
      '<span class="ctl-label">' + (label != null ? label : '') + '</span></button>';
  };
  // ▲ 삼각형 3버튼 패드 컨테이너
  QS.ctlPadHtml = function (labels) {
    labels = labels || {};
    return '<div class="ctl-pad">' +
      '<div class="ctl-slot ctl-slot-top">' + QS.ctlBtnHtml(0, labels[0] != null ? labels[0] : '') + '</div>' +
      '<div class="ctl-slot ctl-slot-bl">' + QS.ctlBtnHtml(1, labels[1] != null ? labels[1] : '') + '</div>' +
      '<div class="ctl-slot ctl-slot-br">' + QS.ctlBtnHtml(2, labels[2] != null ? labels[2] : '') + '</div>' +
      '</div>';
  };

  QS.vib = function (ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  };

  // 3-2-1 유예 공용: 남은 ms → '3'|'2'|'1'|'GO'|''
  QS.graceText = function (startAt) {
    var rem = startAt - Date.now();
    if (rem <= 0) return '';
    var sec = Math.ceil(rem / 1000);
    return String(Math.max(1, Math.min(3, sec)));
  };

  // ---------------- 주사위 놀이 ----------------
  // 1~9 눈 (7·8·9 특수 눈 포함), 3개 중 가장 큰 눈의 위치(0=위 초록 · 1=아래왼쪽 빨강 · 2=아래오른쪽 파랑)
  function rollDice(re) {
    for (var t = 0; t < 40; t++) {
      var d = [1 + Math.floor(re() * 9), 1 + Math.floor(re() * 9), 1 + Math.floor(re() * 9)];
      var mx = Math.max(d[0], d[1], d[2]);
      var cnt = (d[0] === mx ? 1 : 0) + (d[1] === mx ? 1 : 0) + (d[2] === mx ? 1 : 0);
      if (cnt === 1) return { d: d, max: d.indexOf(mx), mx: mx };
    }
    return { d: [7, 3, 9], max: 2, mx: 9 };
  }

  // 주사위 눈 SVG (1~6 점 / 7~9 숫자)
  QS.diceFaceSvg = function (n) {
    var p = [[50, 50], [30, 30], [70, 30], [30, 70], [70, 70], [30, 50], [70, 50], [50, 30], [50, 70]];
    var pips = { 1: [0], 2: [1, 4], 3: [1, 0, 4], 4: [1, 2, 3, 4], 5: [1, 2, 0, 3, 4], 6: [1, 2, 3, 4, 5, 6] };
    var inner = '';
    if (n <= 6) {
      pips[n].forEach(function (k) { inner += '<circle cx="' + p[k][0] + '" cy="' + p[k][1] + '" r="8.4" fill="#fff"/>'; });
      return '<svg viewBox="0 0 100 100" class="dface-svg">' + inner + '</svg>';
    }
    var col = n === 9 ? '#ffe066' : (n === 8 ? '#7df9ff' : '#ffb3f0');
    inner = '<text x="50" y="65" text-anchor="middle" font-size="52" font-weight="900" fill="' + col + '" stroke="#7a1020" stroke-width="5" paint-order="stroke">' + n + '</text>' +
      '<text x="50" y="92" text-anchor="middle" font-size="15" font-weight="800" fill="' + col + '">SPECIAL</text>';
    return '<svg viewBox="0 0 100 100" class="dface-svg">' + inner + '</svg>';
  };

  // ---------------- 1초 소리 퀴즈 ----------------
  QS.SNDQ = [
    { id: 'phone', name: '전화벨', opts: ['전화벨', '초인종', '자명종', '경적'] },
    { id: 'siren', name: '사이렌', opts: ['사이렌', '경적', '기차', '폭죽'] },
    { id: 'horn', name: '경적', opts: ['경적', '사이렌', '트럼펫', '오토바이'] },
    { id: 'heartbeat', name: '심장박동', opts: ['심장박동', '드럼', '노크', '발소리'] },
    { id: 'thunder', name: '천둥', opts: ['천둥', '폭죽', '드럼', '폭발'] },
    { id: 'rain', name: '빗소리', opts: ['빗소리', '바람', '지지직', '박수'] },
    { id: 'bell', name: '종소리', opts: ['종소리', '전화벨', '풍경', '실로폰'] },
    { id: 'alarm', name: '자명종', opts: ['자명종', '전화벨', '사이렌', '초인종'] },
    { id: 'robot', name: '로봇 소리', opts: ['로봇 소리', '레이저', '게임기', '라디오'] },
    { id: 'beep', name: '삐삐', opts: ['삐삐', '전화벨', '경적', '자명종'] },
    { id: 'drop', name: '물방울', opts: ['물방울', '노크', '딸깍', '북'] },
    { id: 'firework', name: '폭죽', opts: ['폭죽', '천둥', '박수', '총소리'] }
  ];

  // ---------------- 가족 텔레파시 눈금 / 금기어 힌트 기본 데이터 ----------------
  QS.WAVELENGTH = [
    { left: '아침형', right: '밤형' }, { left: '계획 여행', right: '즉흥 여행' }, { left: '순한맛', right: '매운맛' },
    { left: '집에서 충전', right: '밖에서 충전' }, { left: '코미디 영화', right: '공포 영화' },
    { left: '저축 먼저', right: '갖고 싶은 건 바로' }, { left: '혼자 쉬기', right: '여럿이 놀기' },
    { left: '책상 깔끔', right: '어질러져도 위치 앎' }, { left: '가벼운 산책', right: '땀나는 운동' },
    { left: '발라드', right: '댄스곡' }, { left: '사진 찍히기', right: '사진 찍어주기' },
    { left: '겨울이 좋아', right: '여름이 좋아' }, { left: '먹던 메뉴', right: '새 메뉴 도전' },
    { left: '게임은 가볍게', right: '지면 재대결' }, { left: '실용 선물', right: '경험 선물' }
  ];
  QS.TABOO = [
    { word: '냉장고', banned: ['문', '음식', '차갑다'] }, { word: '리모컨', banned: ['텔레비전', '채널', '버튼'] },
    { word: '양말', banned: ['발', '신발', '짝'] }, { word: '우산', banned: ['비', '펴다', '젖다'] },
    { word: '엘리베이터', banned: ['층', '버튼', '타다'] }, { word: '편의점', banned: ['삼각김밥', '24시간', '계산'] },
    { word: '떡볶이', banned: ['떡', '고추장', '매운맛'] }, { word: '노래방', banned: ['마이크', '노래', '점수'] },
    { word: '캠핑', banned: ['텐트', '야외', '모닥불'] }, { word: '충전기', banned: ['스마트폰', '배터리', '꽂다'] },
    { word: '세탁기', banned: ['빨래', '세제', '돌리다'] }, { word: '자전거', banned: ['페달', '바퀴', '타다'] },
    { word: '팝콘', banned: ['영화', '옥수수', '튀기다'] }, { word: '눈사람', banned: ['겨울', '당근', '녹다'] },
    { word: '롤러코스터', banned: ['놀이공원', '빠르다', '무섭다'] }, { word: '치킨', banned: ['닭', '튀기다', '배달'] },
    { word: '급식', banned: ['학교', '식판', '점심'] }, { word: '버스정류장', banned: ['버스', '기다리다', '노선'] },
    { word: '에어컨', banned: ['시원하다', '여름', '바람'] }, { word: '생일케이크', banned: ['촛불', '축하', '자르다'] }
  ];

  // ---------------- 미니게임 10종 메타 ----------------
  QS.M52_IDS = ['dice', 'blockpull', 'burger', 'mugunghwa', 'count31', 'mash', 'zoomout', 'wavelength', 'justone', 'sound1s'];
  QS.M52 = {
    dice: {
      id: 'dice', icon: '🎲', name: '주사위 놀이', img: 'assets/v52/icon_dice.png', imgKey: 'icon_dice.png',
      sub: '3개 주사위! 가장 큰 눈의 위치 버튼을 눌러라 (7·8·9 특수 눈)',
      tvSub: '초록=위 주사위 · 빨강=아래왼쪽 · 파랑=아래오른쪽! 가장 큰 눈의 버튼을 눌러라', durMs: 12000, data: 'dice'
    },
    blockpull: {
      id: 'blockpull', icon: '🧱', name: '블럭 빼내기', img: 'assets/v52/icon_block.png', imgKey: 'icon_block.png',
      sub: '맨 아래 블럭 색과 같은 버튼을 연타! (달마치기)', tvSub: '15초 동안 맨 아래 블럭과 같은 색 버튼 연타!', durMs: 15000, data: 'blockpull'
    },
    burger: {
      id: 'burger', icon: '🍔', name: '햄버거 쌓기', img: 'assets/v52/icon_burger.png', imgKey: 'icon_burger.png',
      sub: '견본 햄버거 재료 순서대로 3색 버튼 입력!', tvSub: '견본 햄버거를 기억하고 재료 순서대로 3색 버튼!', durMs: 25000, data: 'burger'
    },
    mugunghwa: {
      id: 'mugunghwa', icon: '🌺', name: '무궁화 탈출', img: 'assets/v52/icon_guard.png', imgKey: 'icon_guard.png',
      sub: '보초가 등 돌렸을 때 연타! 돌아보면 누르지 마라!', tvSub: '보초가 등 돌렸을 때만 연타! 돌아섰을 때 누르면 원점!', durMs: 18000, data: 'mugunghwa'
    },
    count31: {
      id: 'count31', icon: '💣', name: '대폭발 31', img: 'assets/v52/icon_bomb.png', imgKey: 'icon_bomb.png',
      sub: '차례에 1~3 감소 후 패스! 0에 걸리면 폭발!', tvSub: '돌아가며 1~3 감소! 0에 걸리면 펑💥', durMs: 0, data: 'custom'
    },
    mash: {
      id: 'mash', icon: '✏️', name: '샤프심 연타', img: 'assets/v52/icon_pencil.png', imgKey: 'icon_pencil.png',
      sub: '10초 동안 3색 버튼 광클 연타! 색 바꿔 치면 보너스', tvSub: '10초 동안 3색 버튼을 최대한 빨리! 다른 색 연속이면 +2', durMs: 10000, data: 'mash'
    },
    zoomout: {
      id: 'zoomout', icon: '🔍', name: '초고속 줌아웃', img: 'assets/v52/icon_zoom.png', imgKey: 'icon_zoom.png',
      sub: '극단 확대에서 점점 줌아웃! 빨리 맞힐수록 점수↑', tvSub: '무지개 포켓몬이 점점 멀어져요! 빨리 맞힐수록 점수↑', durMs: 39500, data: 'zoomout'
    },
    wavelength: {
      id: 'wavelength', icon: '📏', name: '가족 텔레파시 눈금', img: 'assets/v52/icon_dial.png', imgKey: 'icon_dial.png',
      sub: '양극 척도 1~10 다이얼 슬라이더 맞추기!', tvSub: '힌트를 듣고 1~10 눈금 다이얼을 맞혀라!', durMs: 0, data: 'custom'
    },
    justone: {
      id: 'justone', icon: '🚫', name: '나만 아는 금기어 힌트', img: 'assets/v52/icon_forbidden.png', imgKey: 'icon_forbidden.png',
      sub: '금기어 피해 1단어 힌트 → 중복 단어 자동 삭제!', tvSub: '제시어를 몰래 보고 1단어 힌트! 같은 단어는 삭제!', durMs: 0, data: 'custom'
    },
    sound1s: {
      id: 'sound1s', icon: '🔊', name: '1초 소리 퀴즈', img: 'assets/v52/icon_sound.png', imgKey: 'icon_sound.png',
      sub: '1초 소리를 듣고 즉시 4지선다 터치!', tvSub: '1초 소리를 듣고 가장 빨리 맞혀라!', durMs: 0, data: 'custom'
    }
  };

  // ---------------- 데이터 빌더 ----------------
  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s = (Math.imul ? Math.imul(s, 1664525) : (s * 1664525)) + 1013904223; s = s >>> 0; return s / 4294967296; };
  }

  QS.M52_DICE_ROUNDS = 5;
  QS.M52_DICE_ROLL_MS = 800;
  QS.M52_DICE_ANS_MS = 1500;

  QS.m52DiceData = function (seed) {
    var re = rng(seed);
    var rounds = [];
    for (var i = 0; i < QS.M52_DICE_ROUNDS; i++) rounds.push(rollDice(re));
    return { rounds: rounds, rollMs: QS.M52_DICE_ROLL_MS, ansMs: QS.M52_DICE_ANS_MS, roundMs: QS.M52_DICE_ROLL_MS + QS.M52_DICE_ANS_MS + 300 };
  };

  QS.m52BlockData = function (seed) {
    var re = rng(seed), seq = [];
    for (var i = 0; i < 60; i++) {
      var c = Math.floor(re() * 3);
      if (i >= 2 && seq[i - 1] === c && seq[i - 2] === c) c = (c + 1 + Math.floor(re() * 2)) % 3;
      seq.push(c);
    }
    return { seq: seq, durMs: 15000 };
  };

  QS.m52BurgerData = function (seed) {
    var re = rng(seed), lens = [4, 5, 6], rounds = [];
    for (var r = 0; r < lens.length; r++) {
      var seq = [];
      for (var i = 0; i < lens[r]; i++) {
        var c = Math.floor(re() * 3);
        if (i >= 1 && seq[i - 1] === c) c = (c + 1 + Math.floor(re() * 2)) % 3;
        seq.push(c);
      }
      rounds.push({ seq: seq });
    }
    return { rounds: rounds, showMs: 2600, perMs: 950 };
  };

  QS.m52MugunghwaData = function (seed) {
    var re = rng(seed), segs = [], t = 0, away = true;
    var first = 1300;
    segs.push({ away: true, ms: first }); t += first; away = false;
    while (t < 17600) {
      var ms = away ? Math.round(700 + re() * 600) : Math.round(1300 + re() * 1300);
      if (t + ms > 18200) ms = 18200 - t;
      segs.push({ away: away, ms: ms }); t += ms; away = !away;
    }
    return { segs: segs, durMs: 18200 };
  };

  // ---------------- 틀린그림찾기(FD) — SVG 장면 + 6종 변화 ----------------
  // 변화 종류: face(표정) · prop(소품 추가/제거) · bg(배경색) · count(개수) · pos(위치) · flip(좌우반전)
  QS.FD_DIFF_TYPES = ['face', 'prop', 'bg', 'count', 'pos', 'flip'];
  QS.FD_BOARD_MS = 60000;
  QS.FD_ADD_MS = 3000;    // 정답 +3초
  QS.FD_WRONG_MS = -2000; // 오답 -2초

  function fdScene(opts) {
    // 장면 부품을 SVG 문자열로 조립. opts.flip=true 면 한 부품을 좌우 반전
    var sky = opts.sky, ground = opts.ground;
    var s = '';
    s += '<rect x="0" y="0" width="400" height="300" fill="' + sky + '"/>';
    // 해
    s += '<circle cx="' + opts.sunX + '" cy="56" r="30" fill="#ffd84d"/><circle cx="' + opts.sunX + '" cy="56" r="40" fill="#ffd84d" opacity=".25"/>';
    // 구름
    for (var c = 0; c < opts.clouds; c++) {
      var cx = 60 + c * 95 + (opts.cloudShift || 0), cy = 44 + (c % 2) * 26;
      s += '<g opacity=".92"><ellipse cx="' + cx + '" cy="' + cy + '" rx="30" ry="15" fill="#fff"/><ellipse cx="' + (cx + 22) + '" cy="' + (cy - 6) + '" rx="20" ry="13" fill="#fff"/><ellipse cx="' + (cx - 22) + '" cy="' + (cy + 3) + '" rx="17" ry="10" fill="#fff"/></g>';
    }
    // 언덕 + 땅
    s += '<ellipse cx="110" cy="238" rx="170" ry="62" fill="' + opts.hill + '"/>';
    s += '<rect x="0" y="252" width="400" height="48" fill="' + ground + '"/>';
    // 나무 (flip 이면 좌우반전)
    var tree = '<g><rect x="62" y="164" width="18" height="82" rx="6" fill="#8b5a2b"/>' +
      '<circle cx="71" cy="150" r="38" fill="#2fa84f"/><circle cx="45" cy="172" r="26" fill="#37b95b"/><circle cx="97" cy="170" r="24" fill="#278f44"/>' +
      '<circle cx="58" cy="140" r="6" fill="#ff6b6b"/><circle cx="88" cy="156" r="6" fill="#ff6b6b"/></g>';
    s += '<g transform="translate(' + (opts.treeFlip ? 142 : 0) + ',0) scale(' + (opts.treeFlip ? -1 : 1) + ',1)">' + tree + '</g>';
    // 집
    s += '<g><rect x="236" y="150" width="110" height="96" rx="6" fill="' + opts.house + '"/>' +
      '<polygon points="226,152 291,98 356,152" fill="' + opts.roof + '"/>' +
      '<rect x="252" y="176" width="30" height="30" rx="4" fill="#bfe9ff" stroke="#3c5a7a" stroke-width="4"/>' +
      '<rect x="304" y="182" width="28" height="64" rx="4" fill="#8a5a3a"/>' +
      '<circle cx="326" cy="216" r="3.5" fill="#ffe066"/>' +
      '<rect x="296" y="114" width="16" height="34" rx="3" fill="#9b6a4a"/></g>';
    // 꽃 (개수)
    for (var f = 0; f < opts.flowers; f++) {
      var fx = 176 + f * 22, fy = 268 - (f % 2) * 8;
      s += '<g><rect x="' + (fx - 1.5) + '" y="' + (fy - 14) + '" width="3" height="16" fill="#2f8f4a"/>' +
        '<circle cx="' + (fx - 6) + '" cy="' + (fy - 16) + '" r="5.5" fill="' + opts.flowerCol + '"/><circle cx="' + (fx + 6) + '" cy="' + (fy - 16) + '" r="5.5" fill="' + opts.flowerCol + '"/>' +
        '<circle cx="' + fx + '" cy="' + (fy - 22) + '" r="5.5" fill="' + opts.flowerCol + '"/><circle cx="' + fx + '" cy="' + (fy - 12) + '" r="5" fill="' + opts.flowerCol + '"/>' +
        '<circle cx="' + fx + '" cy="' + (fy - 17) + '" r="3.4" fill="#ffd84d"/></g>';
    }
    // 사람 (face 표정 변화 / pos 이동)
    var px = opts.personX, py = 196;
    var mouth = opts.mood === 0 ? '<path d="M-11 0 Q0 11 11 0" stroke="#7a2b2b" stroke-width="4" fill="none" stroke-linecap="round"/>'
      : opts.mood === 1 ? '<ellipse cx="0" cy="3" rx="8" ry="9" fill="#7a2b2b"/><ellipse cx="0" cy="6" rx="4" ry="3.4" fill="#ff8fa3"/>'
        : '<path d="M-10 4 Q0 -6 10 4" stroke="#7a2b2b" stroke-width="4" fill="none" stroke-linecap="round"/>';
    var eyes = opts.mood === 2
      ? '<path d="M-18 -12 Q-12 -18 -6 -12" stroke="#333" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M6 -12 Q12 -18 18 -12" stroke="#333" stroke-width="3.6" fill="none" stroke-linecap="round"/>'
      : '<ellipse cx="-12" cy="-12" rx="4.6" ry="5.6" fill="#333"/><ellipse cx="12" cy="-12" rx="4.6" ry="5.6" fill="#333"/><circle cx="-10.6" cy="-14" r="1.6" fill="#fff"/><circle cx="13.4" cy="-14" r="1.6" fill="#fff"/>';
    s += '<g transform="translate(' + px + ',' + py + ')">' +
      '<ellipse cx="0" cy="72" rx="30" ry="7" fill="rgba(0,0,0,.18)"/>' +
      '<rect x="-20" y="20" width="40" height="50" rx="14" fill="' + opts.shirt + '"/>' +
      '<circle cx="0" cy="-4" r="30" fill="#ffd9b3"/>' +
      '<path d="M-30 -10 Q0 -48 30 -10 Q22 -30 0 -34 Q-22 -30 -30 -10 Z" fill="' + opts.hair + '"/>' +
      eyes + mouth +
      (opts.hat ? '<path d="M-32 -30 Q0 -52 32 -30 L32 -24 L-32 -24 Z" fill="#ef4444"/><rect x="-14" y="-54" width="28" height="22" rx="8" fill="#ef4444"/>' : '') +
      '</g>';
    // 풍선 (소품) — pos 변화 대상
    if (opts.balloon) {
      var bx = opts.balloonX, by = opts.balloonY;
      s += '<g><line x1="' + bx + '" y1="' + by + '" x2="' + (bx + 4) + '" y2="' + (by + 44) + '" stroke="#555" stroke-width="2"/>' +
        '<ellipse cx="' + bx + '" cy="' + by + '" rx="18" ry="23" fill="#ff4d8d"/><ellipse cx="' + (bx - 6) + '" cy="' + (by - 8) + '" rx="5" ry="8" fill="rgba(255,255,255,.5)"/></g>';
    }
    // 새 (count)
    for (var b = 0; b < opts.birds; b++) {
      var bx2 = 150 + b * 46, by2 = 34 + (b % 2) * 22;
      s += '<path d="M' + (bx2 - 13) + ' ' + by2 + ' Q' + (bx2 - 5) + ' ' + (by2 - 9) + ' ' + bx2 + ' ' + by2 + ' Q' + (bx2 + 5) + ' ' + (by2 - 9) + ' ' + (bx2 + 13) + ' ' + by2 + '" stroke="#2b2b3a" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
    }
    return s;
  }

  // 시드로 장면·차이 5곳을 결정적으로 생성
  QS.fdBuildBoard = function (seed) {
    var re = rng(seed);
    var base = {
      sky: 'hsl(' + (198 + Math.floor(re() * 14)) + ',86%,72%)',
      ground: 'hsl(' + (100 + Math.floor(re() * 24)) + ',52%,48%)',
      hill: 'hsl(' + (112 + Math.floor(re() * 20)) + ',46%,58%)',
      house: ['#f6c86a', '#f49b8f', '#b9a2f5', '#8fd3c7', '#f2a65a'][Math.floor(re() * 5)],
      roof: ['#c0392b', '#2d6cdf', '#7b3fa0', '#247a5a'][Math.floor(re() * 4)],
      sunX: 36 + Math.floor(re() * 40),
      clouds: 2 + Math.floor(re() * 2),
      flowers: 3 + Math.floor(re() * 2),
      flowerCol: ['#ff6b9d', '#ffd84d', '#c084fc', '#ff8a4c'][Math.floor(re() * 4)],
      mood: Math.floor(re() * 3),
      personX: 172 + Math.floor(re() * 60),
      shirt: ['#3b82f6', '#ef4444', '#22c55e', '#a855f7'][Math.floor(re() * 4)],
      hair: ['#3b2a1a', '#1f2937', '#6b3f1d'][Math.floor(re() * 3)],
      hat: false, balloon: true, balloonX: 330, balloonY: 92,
      birds: 2, treeFlip: false, cloudShift: 0, hatOnMod: false
    };
    // 6종 중 서로 다른 4~5종을 골라 변화 적용
    var types = QS.shuffle(QS.FD_DIFF_TYPES.slice()).slice(0, 5);
    var mod = {};
    for (var k in base) mod[k] = base[k];
    var diffs = [];
    types.forEach(function (t) {
      if (t === 'face') {
        mod.mood = (base.mood + 1 + Math.floor(re() * 2)) % 3;
        diffs.push({ type: t, x: base.personX, y: 196, r: 34, label: '표정' });
      } else if (t === 'prop') {
        if (re() < 0.5) { mod.hat = true; diffs.push({ type: t, x: base.personX, y: 158, r: 30, label: '모자' }); }
        else { mod.balloon = false; diffs.push({ type: t, x: base.balloonX, y: base.balloonY + 6, r: 30, label: '풍선' }); }
      } else if (t === 'bg') {
        mod.sky = 'hsl(' + ((198 + 40 + Math.floor(re() * 60)) % 360) + ',80%,74%)';
        diffs.push({ type: t, x: 210, y: 24, r: 30, label: '하늘색' });
      } else if (t === 'count') {
        if (re() < 0.5) { mod.birds = base.birds + 1; diffs.push({ type: t, x: 150 + base.birds * 46, y: 34 + (base.birds % 2) * 22, r: 26, label: '새 개수' }); }
        else { mod.flowers = base.flowers + 1; diffs.push({ type: t, x: 176 + base.flowers * 22, y: 252, r: 26, label: '꽃 개수' }); }
      } else if (t === 'pos') {
        mod.balloonX = 300 + Math.floor(re() * 46); mod.balloonY = 64 + Math.floor(re() * 30);
        diffs.push({ type: t, x: mod.balloonX, y: mod.balloonY + 4, r: 30, label: '풍선 위치' });
      } else if (t === 'flip') {
        mod.treeFlip = true;
        diffs.push({ type: t, x: 71, y: 168, r: 42, label: '나무 좌우반전' });
      }
    });
    return {
      w: 400, h: 300,
      baseSvg: fdScene(base), modSvg: fdScene(mod),
      diffs: diffs, seed: seed
    };
  };

  // ---------------- 공용 랭킹: 점수 내림차순 + 동점 기준 ----------------
  // entries: [{pid, nick, avatar, score, tie}] — tie 작을수록 우선
  QS.m52Rank = function (entries, bonusTable) {
    bonusTable = bonusTable || QS.MINI_BONUS || [150, 100, 50, 0];
    var list = entries.slice();
    list.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      var ta = a.tie == null ? 1e12 : a.tie, tb = b.tie == null ? 1e12 : b.tie;
      if (ta !== tb) return ta - tb;
      return String(a.pid) < String(b.pid) ? -1 : 1;
    });
    var prev = null, prevT = null, prevRank = 0;
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      var tk = it.tie == null ? null : it.tie;
      // 0점은 동점자 취급하지 않고 순서대로 등수(보너스는 0)
      if (prev === null || it.score !== prev || it.score === 0 || tk !== prevT) { prevRank = i + 1; prev = it.score; prevT = tk; }
      it.rank = prevRank;
    }
    for (var j = 0; j < list.length; j++) {
      var r = list[j];
      r.bonus = (r.score > 0) ? (bonusTable[Math.min(r.rank - 1, bonusTable.length - 1)] || 0) : 0;
    }
    return list;
  };

  window.QS = QS;
})();
