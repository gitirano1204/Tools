/* 신영네 파티 v5.4 — 미니게임 공용 데이터·헬퍼 (host / player / engine 공통, ES5)
 *  - QS.M52 : 자체 완결형(G52) 미니게임 메타 + 라운드 데이터 빌더 (주사위·블럭·샤프심·줌아웃·스트룹·하이로우·숫자터치·대소비교·짝맞추기)
 *  - QS.CTRL : 폰 리모컨 ▲ 삼각형 3색 버튼 (위 초록 · 아래왼쪽 빨강 · 아래오른쪽 파랑)
 *  - QS.HIDDEN_BOARDS : 숨은 그림 찾기 배경 3장 + 숨은 물건 좌표(x%, y%, r%)
 *  - QS.PAIR_CARDS : 짝 맞추기 카드 앞면 3D 일러스트 6종
 *  - v5.4: 1초 소리 퀴즈(SNDQ)·틀린그림찾기 SVG(FD) 삭제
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

  // ---------------- (구 v5.2) 1초 소리 퀴즈 문항 — v5.4 미니게임 삭제로 제거 ----------------

  // ---------------- v5.3: 초고속 줌아웃 — 사물·음식·동물 이미지 24종 (assets/zoomout/) ----------------
  //  v5.3 (#92095): 포켓몬 비율은 20% 이하로 낮추고 사물·음식·동물 위주(80%+)로 출제. name 은 4지선다 정답명.
  QS.ZOOM_ITEMS = [
    { id: 'apple',      name: '사과',     src: 'assets/zoomout/apple.jpg' },
    { id: 'bicycle',    name: '자전거',   src: 'assets/zoomout/bicycle.jpg' },
    { id: 'coffee',     name: '커피',     src: 'assets/zoomout/coffee.jpg' },
    { id: 'alarmclock', name: '알람시계', src: 'assets/zoomout/alarmclock.jpg' },
    { id: 'umbrella',   name: '우산',     src: 'assets/zoomout/umbrella.jpg' },
    { id: 'penguin',    name: '펭귄',     src: 'assets/zoomout/penguin.jpg' },
    { id: 'cat',        name: '고양이',   src: 'assets/zoomout/cat.jpg' },
    { id: 'giraffe',    name: '기린',     src: 'assets/zoomout/giraffe.jpg' },
    { id: 'pizza',      name: '피자',     src: 'assets/zoomout/pizza.jpg' },
    { id: 'soccerball', name: '축구공',   src: 'assets/zoomout/soccerball.jpg' },
    { id: 'guitar',     name: '기타',     src: 'assets/zoomout/guitar.jpg' },
    { id: 'sunflower',  name: '해바라기', src: 'assets/zoomout/sunflower.jpg' },
    { id: 'banana',     name: '바나나',   src: 'assets/zoomout/banana.jpg' },
    { id: 'watermelon', name: '수박',     src: 'assets/zoomout/watermelon.jpg' },
    { id: 'camera',     name: '카메라',   src: 'assets/zoomout/camera.jpg' },
    { id: 'toothbrush', name: '칫솔',     src: 'assets/zoomout/toothbrush.jpg' },
    { id: 'sock',       name: '양말',     src: 'assets/zoomout/sock.jpg' },
    { id: 'firetruck',  name: '소방차',   src: 'assets/zoomout/firetruck.jpg' },
    { id: 'rabbit',     name: '토끼',     src: 'assets/zoomout/rabbit.jpg' },
    { id: 'elephant',   name: '코끼리',   src: 'assets/zoomout/elephant.jpg' },
    { id: 'robot',      name: '로봇',     src: 'assets/zoomout/robot.jpg' },
    { id: 'key',        name: '열쇠',     src: 'assets/zoomout/key.jpg' },
    { id: 'donut',      name: '도넛',     src: 'assets/zoomout/donut.jpg' },
    { id: 'panda',      name: '판다',     src: 'assets/zoomout/panda.jpg' }
  ];

  // ---------------- 자체 완결형(G52) 미니게임 메타 (v5.4: 10종) ----------------
  //  dice · blockpull · mash · zoomout + 신규 5종(stroop·hilow·numtouch·compare·pairmatch)
  //  (v5.4 삭제: burger · mugunghwa · sound1s)
  QS.M52_IDS = ['dice', 'blockpull', 'mash', 'zoomout', 'stroop', 'hilow', 'numtouch', 'compare', 'pairmatch'];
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
    mash: {
      id: 'mash', icon: '✏️', name: '샤프심 연타', img: 'assets/v52/icon_pencil.png', imgKey: 'icon_pencil.png',
      sub: '10초 동안 3색 버튼 광클 연타! 색 바꿔 치면 보너스', tvSub: '10초 동안 3색 버튼을 최대한 빨리! 다른 색 연속이면 +2', durMs: 10000, data: 'mash'
    },
    zoomout: {
      id: 'zoomout', icon: '🔍', name: '초고속 줌아웃', img: 'assets/v52/icon_zoom.png', imgKey: 'icon_zoom.png',
      sub: '극단 확대에서 점점 줌아웃! 사물·음식·동물·포켓몬이 점점 멀어져요!', tvSub: '극단 확대로 시작해 점점 줌아웃! 무엇일까요?', durMs: 39500, data: 'zoomout'
    },
    stroop: {
      id: 'stroop', icon: '🎨', name: '스트룹 색깔 속이기', img: 'assets/v52/icon_simon.png', imgKey: 'icon_simon.png',
      sub: '글자 뜻 말고 잉크 색! 3색 버튼으로 연속 정답·콤보!', tvSub: '글자가 무슨 색으로 칠해졌는지 보고 그 색 버튼을 눌러라!', durMs: 17600, data: 'stroop'
    },
    hilow: {
      id: 'hilow', icon: '🃏', name: '하이로우 UP/DOWN', img: 'assets/v52/icon_dial.png', imgKey: 'icon_dial.png',
      sub: '1~13 카드! 다음 카드가 높을까 UP, 낮을까 DOWN?', tvSub: '다음 카드가 더 높으면 UP, 더 낮으면 DOWN! 연속 성공 콤보!', durMs: 15600, data: 'hilow'
    },
    numtouch: {
      id: 'numtouch', icon: '🔢', name: '1→12 숫자 터치', img: 'assets/v52/icon_stop.png', imgKey: 'icon_stop.png',
      sub: '4×3 격자에 섞인 1~12를 순서대로 가장 빨리 터치!', tvSub: '폰에서 1부터 12까지 순서대로! 완료 시간으로 순위를 가려요', durMs: 45000, data: 'numtouch'
    },
    compare: {
      id: 'compare', icon: '⚖️', name: '초고속 대소 비교', img: 'assets/v52/icon_guard.png', imgKey: 'icon_guard.png',
      sub: '15초! 두 수식 중 더 큰 쪽을 골라라 (콤보 보너스)', tvSub: '두 수식 중 더 큰 쪽을 폰에서! 맞히면 콤보 보너스!', durMs: 15000, data: 'compare'
    },
    pairmatch: {
      id: 'pairmatch', icon: '🎴', name: '짝 맞추기 카드', img: 'assets/v52/icon_cup.png', imgKey: 'icon_cup.png',
      sub: '4×3 카드를 뒤집어 같은 짝 6쌍을 가장 빨리 찾기!', tvSub: '카드를 뒤집어 같은 그림 6쌍을 가장 빨리!', durMs: 60000, data: 'pairmatch'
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

  // v5.3: TV 주시형 — 15초 동안 500ms마다 다음 블록(30개)이 큰 화면에 뜬다. 폰은 같은 색 버튼만 누른다.
  QS.m52BlockData = function (seed) {
    var re = rng(seed), seq = [];
    for (var i = 0; i < 30; i++) {
      var c = Math.floor(re() * 3);
      if (i >= 2 && seq[i - 1] === c && seq[i - 2] === c) c = (c + 1 + Math.floor(re() * 2)) % 3;
      seq.push(c);
    }
    return { seq: seq, durMs: 15000, blockMs: 500 };
  };

  // ---------------- v5.4: 신규 5종 데이터 빌더 ----------------
  // ① 스트룹 색깔 속이기 — 글자 뜻(단어)과 잉크 색이 다른 색. 잉크 색 버튼(0=초록·1=빨강·2=파랑)을 누른다.
  QS.STROOP_ITEM_MS = 1100;
  QS.STROOP_COUNT = 16;          // 16 × 1.1초 = 17.6초 (15~20초)
  QS.m52StroopData = function (seed) {
    var re = rng(seed), items = [];
    for (var i = 0; i < QS.STROOP_COUNT; i++) {
      var w = Math.floor(re() * 3);            // 단어(뜻) 색 이름 인덱스
      var c = Math.floor(re() * 3);            // 잉크 색 인덱스
      if (re() < 0.82 && c === w) c = (w + 1 + Math.floor(re() * 2)) % 3;   // 82% 는 불일치(진짜 스트룹)
      if (i > 0 && items[i - 1].w === w && items[i - 1].c === c) {
        w = (w + 1) % 3; c = (w + 1 + Math.floor(re() * 2)) % 3;
      }
      items.push({ w: w, c: c });
    }
    return { items: items, itemMs: QS.STROOP_ITEM_MS, durMs: QS.STROOP_ITEM_MS * QS.STROOP_COUNT };
  };

  // ② 하이로우 UP/DOWN — 1~13 카드 7장(현재 + 다음 6번). 앞 카드와 같은 수는 나오지 않는다.
  QS.HILOW_ROUNDS = 6;
  QS.HILOW_ROUND_MS = 2600;   // 라운드 길이 (앞 1700ms 추측, 뒤 900ms 공개)
  QS.HILOW_GUESS_MS = 1700;
  QS.m52HilowData = function (seed) {
    var re = rng(seed), cards = [1 + Math.floor(re() * 13)];
    for (var i = 0; i < QS.HILOW_ROUNDS; i++) {
      var prev = cards[cards.length - 1], nx = prev, g = 0;
      while (nx === prev && g < 40) { nx = 1 + Math.floor(re() * 13); g++; }
      if (nx === prev) nx = prev < 13 ? prev + 1 : prev - 1;
      cards.push(nx);
    }
    return { cards: cards, roundMs: QS.HILOW_ROUND_MS, guessMs: QS.HILOW_GUESS_MS, durMs: QS.HILOW_ROUND_MS * QS.HILOW_ROUNDS };
  };

  // ③ 1→12 숫자 터치 — 4×3 격자에 섞인 1~12 (폰 단독 완결형). 완료 시간으로 순위.
  QS.NUMTOUCH_CAP_MS = 45000;
  QS.m52NumtouchData = function () {
    var a = [];
    for (var i = 1; i <= 12; i++) a.push(i);
    return { nums: QS.shuffle(a), durMs: QS.NUMTOUCH_CAP_MS };
  };

  // ④ 초고속 대소 비교 — 두 수식 중 더 큰 쪽(0=왼쪽, 1=오른쪽). 15초 동안 맞힐 때마다 다음 수식.
  QS.COMPARE_DUR_MS = 15000;
  QS.COMPARE_ITEMS = 48;
  function cmpExpr(re) {
    var k = Math.floor(re() * 5), a, b, q;
    if (k === 0) { a = 2 + Math.floor(re() * 8); b = 2 + Math.floor(re() * 9); return { text: a + '×' + b, val: a * b }; }
    if (k === 1) { a = 11 + Math.floor(re() * 40); b = 11 + Math.floor(re() * 40); return { text: a + '+' + b, val: a + b }; }
    if (k === 2) { a = 30 + Math.floor(re() * 66); b = 3 + Math.floor(re() * 24); return { text: a + '−' + b, val: a - b }; }
    if (k === 3) { b = 2 + Math.floor(re() * 8); q = 2 + Math.floor(re() * 9); return { text: (b * q) + '÷' + b, val: q }; }
    a = 12 + Math.floor(re() * 88); return { text: String(a), val: a };
  }
  QS.m52CompareData = function (seed) {
    var re = rng(seed), items = [];
    for (var i = 0; i < QS.COMPARE_ITEMS; i++) {
      var L, R, g = 0;
      do { L = cmpExpr(re); R = cmpExpr(re); g++; } while (L.val === R.val && g < 30);
      if (L.val === R.val) R = { text: String(L.val + 3), val: L.val + 3 };
      items.push({ l: L.text, r: R.text, a: L.val > R.val ? 0 : 1 });
    }
    return { items: items, durMs: QS.COMPARE_DUR_MS };
  };

  // ⑤ 짝 맞추기 카드 — 4×3(6쌍). 앞면 3D 일러스트 6종
  //  [임시] 크레딧 소진으로 assets/v54/pair_*.png 생성 전 → 기존 v52 3D 에셋 참조 중 (교체 목록: ASSETS_TODO_V54.md)
  QS.PAIR_CARDS = [
    { id: 'tomato', name: '토마토', em: '🍅', src: 'assets/v52/tomato.png' },
    { id: 'coin',   name: '금화',   em: '🪙', src: 'assets/v52/coin.png' },
    { id: 'trophy', name: '트로피', em: '🏆', src: 'assets/v52/trophy.png' },
    { id: 'pencil', name: '연필',   em: '✏️', src: 'assets/v52/pencil.png' },
    { id: 'die',    name: '주사위', em: '🎲', src: 'assets/v52/die_red.png' },
    { id: 'bomb',   name: '폭탄',   em: '💣', src: 'assets/v52/bomb.png' }
  ];
  QS.PAIRMATCH_CAP_MS = 60000;
  QS.m52PairmatchData = function () {
    var deck = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5];
    return { deck: QS.shuffle(deck), pairs: 6, durMs: QS.PAIRMATCH_CAP_MS };
  };

  // ---------------- v5.4: 숨은 그림 찾기 — 배경 3장 + 그림마다 숨은 물건 5개 ----------------
  //  좌표는 이미지 기준 백분율: x%·y% = 물건 중심, r% = 히트 반경(이미지 가로폭 기준).
  //  [임시] 크레딧 소진으로 v5.4 3D 배경 3장 생성 전이라, 지금은 기존 고퀄 3D 장면 3장을 사용한다.
  //         → 크레딧 리셋 후 assets/v54/hidden_living.jpg · hidden_camp.jpg · hidden_kitchen.jpg + 좌표로 교체 (ASSETS_TODO_V54.md)
  QS.HIDDEN_BOARDS = [
    {
      id: 'board1', name: '신영네 파티 무대', src: 'assets/v52/keyart_banner.jpg',
      items: [
        { name: '분홍 풍선', x: 22.6, y: 10.5, r: 3.8 },
        { name: '노란 풍선', x: 75.6, y: 13.0, r: 3.8 },
        { name: '노란 별', x: 37.0, y: 68.0, r: 8.0 },
        { name: '보라 고양이', x: 50.3, y: 66.5, r: 7.0 },
        { name: '초록 젤리', x: 63.0, y: 68.0, r: 8.0 }
      ]
    },
    {
      id: 'board2', name: '신나는 오락실', src: 'assets/v52/arcade_banner.jpg',
      items: [
        { name: '핑크 별 네온', x: 44.0, y: 5.7, r: 4.2 },
        { name: '초승달 네온', x: 50.5, y: 18.0, r: 4.2 },
        { name: '번개 네온', x: 71.0, y: 15.5, r: 4.2 },
        { name: '인형뽑기 집게', x: 30.0, y: 43.5, r: 3.0 },
        { name: '하늘색 곰인형', x: 90.0, y: 50.0, r: 3.0 }
      ]
    },
    {
      id: 'board3', name: '게임쇼 무대', src: 'assets/v52/stage_bg.jpg',
      items: [
        { name: '위쪽 하늘색 조명', x: 21.3, y: 6.5, r: 2.6 },
        { name: '위쪽 분홍 조명', x: 67.3, y: 10.5, r: 2.8 },
        { name: '가운데 보라 조명', x: 44.0, y: 24.5, r: 2.4 },
        { name: '왼쪽 노란 바닥 조명', x: 26.5, y: 69.0, r: 2.8 },
        { name: '오른쪽 분홍 바닥 조명', x: 74.3, y: 71.0, r: 2.8 }
      ]
    }
  ];
  QS.hiddenBoard = function (id) {
    for (var i = 0; i < QS.HIDDEN_BOARDS.length; i++) if (QS.HIDDEN_BOARDS[i].id === id) return QS.HIDDEN_BOARDS[i];
    return QS.HIDDEN_BOARDS[0];
  };
  // 이번 판 숨은 그림 순서(3장 셔플)
  QS.hiddenOrder = function () {
    return QS.shuffle(QS.HIDDEN_BOARDS.map(function (b) { return b.id; }));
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
