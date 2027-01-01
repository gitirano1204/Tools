/* 신영네 파티 v5.7 — 미니게임 공용 데이터·헬퍼 (host / player / engine 공통, ES5)
 *  - QS.M52 : 자체 완결형(G52) 미니게임 메타 + 라운드 데이터 빌더 (주사위·블럭·샤프심·줌아웃·스트룹·하이로우·숫자터치·대소비교·짝맞추기·몽타주·영수증)
 *  - QS.CTRL : 폰 리모컨 ▲ 삼각형 3색 버튼 (위 초록 · 아래왼쪽 빨강 · 아래오른쪽 파랑)
 *  - QS.HIDDEN_BOARDS : 숨은 그림 찾기 배경 3장 + 숨은 물건 좌표(x%, y%, r%)
 *  - QS.PAIR_CARDS : 짝 맞추기 카드 앞면 3D 일러스트 6종
 *  - v5.7: 도둑 잡아라! 몽타주 수배(MONTAGE) · 가짜 영수증 잡아라!(RECEIPT) · 폭탄 단어 토스(BOMB_TOPICS)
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

  // ================= v5.7: 신규 3종 데이터 빌더 =================
  // 시드 셔플(테스트 재현용)
  function shuffleRe(a, re) {
    var arr = a.slice();
    for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(re() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  }
  // 0..n-1 중 cur 가 아닌 값 하나
  function pickOther(re, n, cur) {
    var v = Math.floor(re() * (n - 1));
    return v >= cur ? v + 1 : v;
  }

  // ① 🕵️ 도둑 잡아라! 몽타주 수배 — 모자·안경·가방 3가지 특징 조합.
  //    수배 특징(thief)과 3가지가 모두 같은 용의자는 6명 중 딱 1명! (나머지 5명은 최소 1가지가 다르다)
  QS.MONTAGE_MS = 30000;
  QS.MONTAGE_ROUNDS = 8;
  QS.MONTAGE_SUSPECTS = 6;
  QS.MONTAGE_HATS = [
    { id: 0, name: '모자 없음', color: '#94a3b8', dark: '#64748b' },
    { id: 1, name: '빨간 모자', color: '#ef4444', dark: '#b91c1c' },
    { id: 2, name: '파란 모자', color: '#3b82f6', dark: '#1d4ed8' },
    { id: 3, name: '노란 모자', color: '#facc15', dark: '#ca8a04' }
  ];
  QS.MONTAGE_GLASSES = [
    { id: 0, name: '안경 없음' },
    { id: 1, name: '동그란 안경' },
    { id: 2, name: '선글라스' }
  ];
  QS.MONTAGE_BAGS = [
    { id: 0, name: '가방 없음', color: '#94a3b8', dark: '#64748b' },
    { id: 1, name: '빨간 가방', color: '#ef4444', dark: '#b91c1c' },
    { id: 2, name: '파란 가방', color: '#3b82f6', dark: '#1d4ed8' },
    { id: 3, name: '초록 가방', color: '#22c55e', dark: '#15803d' }
  ];
  QS.montageKey = function (s) { return s.h + '-' + s.g + '-' + s.b; };
  QS.montageWords = function (s) {
    return [QS.MONTAGE_HATS[s.h].name, QS.MONTAGE_GLASSES[s.g].name, QS.MONTAGE_BAGS[s.b].name];
  };
  QS.montageMatches = function (sus, thief) {
    return sus.h === thief.h && sus.g === thief.g && sus.b === thief.b;
  };
  QS.montageRound = function (re) {
    var thief = { h: 1 + Math.floor(re() * 3), g: 1 + Math.floor(re() * 2), b: 1 + Math.floor(re() * 3) };   // 수배 용의자는 모자·안경·가방을 모두 착용
    var list = [thief], used = {};
    used[QS.montageKey(thief)] = true;
    // 1) 많이 닮은 용의자 2명 — 딱 한 가지만 다르다
    for (var k = 0; k < 2; k++) {
      for (var t = 0; t < 40; t++) {
        var d = { h: thief.h, g: thief.g, b: thief.b };
        var which = (k + Math.floor(re() * 3)) % 3;
        if (which === 0) d.h = pickOther(re, 4, thief.h);
        else if (which === 1) d.g = pickOther(re, 3, thief.g);
        else d.b = pickOther(re, 4, thief.b);
        var key = QS.montageKey(d);
        if (used[key]) continue;
        used[key] = true; list.push(d); break;
      }
    }
    // 2) 나머지는 무작위 용의자 (정답·이미 나온 조합 제외)
    var guard = 0;
    while (list.length < QS.MONTAGE_SUSPECTS && guard < 500) {
      guard++;
      var c = { h: Math.floor(re() * 4), g: Math.floor(re() * 3), b: Math.floor(re() * 4) };
      var ck = QS.montageKey(c);
      if (used[ck]) continue;
      used[ck] = true; list.push(c);
    }
    // 3) 섞어서 2×3 카드 순서로 → 정답 위치
    var mixed = shuffleRe(list, re);
    var ans = -1;
    for (var i = 0; i < mixed.length; i++) if (QS.montageMatches(mixed[i], thief)) ans = i;
    return { thief: thief, suspects: mixed, ans: ans };
  };
  QS.m52MontageData = function (seed) {
    var re = rng(seed), rounds = [];
    for (var r = 0; r < QS.MONTAGE_ROUNDS; r++) rounds.push(QS.montageRound(re));
    return { rounds: rounds, durMs: QS.MONTAGE_MS };
  };
  // 몽타주 용의자 얼굴 SVG (viewBox 0 0 100 116) — 모자·안경·가방을 뚜렷한 색·깔끔한 도형으로 단순화
  QS.montageSvg = function (sus) {
    sus = sus || { h: 0, g: 0, b: 0 };
    var hat = QS.MONTAGE_HATS[sus.h] || QS.MONTAGE_HATS[0];
    var bag = QS.MONTAGE_BAGS[sus.b] || QS.MONTAGE_BAGS[0];
    var o = [];
    o.push('<svg class="mg-svg" viewBox="0 0 100 116" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">');
    // 가방 (몸 뒤 오른쪽 어깨)
    if (sus.b) {
      o.push('<path d="M70 78 Q77 64 85 76" fill="none" stroke="' + bag.dark + '" stroke-width="4" stroke-linecap="round"/>');
      o.push('<rect x="65" y="72" width="26" height="30" rx="8" fill="' + bag.color + '" stroke="' + bag.dark + '" stroke-width="3"/>');
      o.push('<path d="M65 85 Q78 92 91 85" fill="none" stroke="' + bag.dark + '" stroke-width="3" stroke-linecap="round"/>');
      o.push('<circle cx="78" cy="87" r="2.8" fill="#fff"/>');
    }
    // 몸통(셔츠) + 깃
    o.push('<path d="M14 116 Q16 85 50 83 Q84 85 86 116 Z" fill="#6d28d9" stroke="#4c1d95" stroke-width="3"/>');
    o.push('<path d="M40 83 L50 95 L60 83 Z" fill="#ede9fe"/>');
    // 목
    o.push('<rect x="43" y="73" width="14" height="13" rx="5" fill="#f2c49b"/>');
    // 귀 · 얼굴
    o.push('<ellipse cx="21" cy="58" rx="4.6" ry="5.8" fill="#ffd9b3" stroke="#e8b98f" stroke-width="1.5"/>');
    o.push('<ellipse cx="79" cy="58" rx="4.6" ry="5.8" fill="#ffd9b3" stroke="#e8b98f" stroke-width="1.5"/>');
    o.push('<ellipse cx="50" cy="56" rx="28" ry="29" fill="#ffd9b3" stroke="#e8b98f" stroke-width="2"/>');
    // 머리카락
    o.push('<path d="M22 55 Q22 22 50 22 Q78 22 78 55 Q75 39 63 34 Q50 42 33 35 Q25 41 22 55 Z" fill="#3b2a20"/>');
    // 볼 · 눈썹 · 눈 · 입
    o.push('<circle cx="33" cy="67" r="4.4" fill="#fda4af" opacity=".55"/><circle cx="67" cy="67" r="4.4" fill="#fda4af" opacity=".55"/>');
    o.push('<path d="M34 48 Q40 44.5 46 48" fill="none" stroke="#3b2a20" stroke-width="2.4" stroke-linecap="round"/>');
    o.push('<path d="M54 48 Q60 44.5 66 48" fill="none" stroke="#3b2a20" stroke-width="2.4" stroke-linecap="round"/>');
    o.push('<circle cx="40" cy="58" r="3.4" fill="#1f2937"/><circle cx="60" cy="58" r="3.4" fill="#1f2937"/>');
    o.push('<circle cx="41.2" cy="56.8" r="1.1" fill="#fff"/><circle cx="61.2" cy="56.8" r="1.1" fill="#fff"/>');
    o.push('<path d="M43 71 Q50 78 57 71" fill="none" stroke="#7c2d12" stroke-width="2.8" stroke-linecap="round"/>');
    // 안경 — 1: 동그란 안경 / 2: 선글라스
    if (sus.g === 1) {
      o.push('<circle cx="40" cy="58" r="9" fill="rgba(219,234,254,.4)" stroke="#111827" stroke-width="2.8"/>');
      o.push('<circle cx="60" cy="58" r="9" fill="rgba(219,234,254,.4)" stroke="#111827" stroke-width="2.8"/>');
      o.push('<path d="M49 58 L51 58 M31 56 L22 53 M69 56 L78 53" fill="none" stroke="#111827" stroke-width="2.8" stroke-linecap="round"/>');
    } else if (sus.g === 2) {
      o.push('<rect x="29" y="50" width="20" height="15" rx="5.5" fill="#111827"/>');
      o.push('<rect x="51" y="50" width="20" height="15" rx="5.5" fill="#111827"/>');
      o.push('<rect x="47" y="54.5" width="6" height="3.6" rx="1.5" fill="#111827"/>');
      o.push('<path d="M33 53.5 L41 53.5 M55 53.5 L63 53.5" stroke="#6b7280" stroke-width="2" stroke-linecap="round"/>');
      o.push('<path d="M29 55 L22 53 M71 55 L78 53" fill="none" stroke="#111827" stroke-width="2.8" stroke-linecap="round"/>');
    }
    // 모자 — 1: 빨강 / 2: 파랑 / 3: 노랑
    if (sus.h) {
      o.push('<path d="M25 34 Q25 12 50 12 Q75 12 75 34 Z" fill="' + hat.color + '" stroke="' + hat.dark + '" stroke-width="3"/>');
      o.push('<path d="M20 33 Q50 43 80 33 Q81 41 50 45 Q19 41 20 33 Z" fill="' + hat.dark + '"/>');
      o.push('<circle cx="50" cy="12" r="3.2" fill="' + hat.dark + '"/>');
      o.push('<path d="M31 27 Q50 33 69 27" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linecap="round"/>');
    }
    o.push('</svg>');
    return o.join('');
  };

  // ② 🧾 가짜 영수증 잡아라! — 품목 줄 4개 + 합계 줄 1개 = 5줄. 계산이 틀린 줄은 딱 1줄!
  //    · 품목 줄: "사과 3개 × 1,000원 = 3,000원" (수량 × 단가 = 금액)
  //    · 합계 줄: "3,000 + 3,000 + 4,800 + 1,500 = 12,300원" (적힌 금액들의 합)
  //    · 틀린 줄이 품목 줄이면 합계는 적힌 금액들의 합으로 맞춰 두고, 틀린 줄이 합계 줄이면 품목 줄 4개는 모두 맞다.
  QS.RECEIPT_MS = 40000;
  QS.RECEIPT_ROUNDS = 10;
  QS.RECEIPT_ITEMS = ['사과', '우유', '빵', '사탕', '콜라', '과자', '초콜릿', '아이스크림', '바나나', '딸기', '김밥', '라면', '계란', '두부', '요구르트', '주스', '피자', '치킨', '떡볶이', '포도', '수박', '오렌지', '쿠키', '젤리'];
  QS.RECEIPT_UNITS = [100, 200, 300, 500, 800, 1000, 1500, 2000, 2500, 3000];
  function receiptBadAmt(re, correct, unit) {
    var cands = [];
    function add(v) { v = Math.round(v); if (v > 0 && v !== correct && cands.indexOf(v) < 0) cands.push(v); }
    add(correct + unit); add(correct - unit);
    add(correct + 1000); add(correct - 1000);
    add(correct + 2000);
    return cands[Math.floor(re() * cands.length)];
  }
  QS.m52ReceiptData = function (seed) {
    var re = rng(seed), rounds = [];
    for (var r = 0; r < QS.RECEIPT_ROUNDS; r++) {
      var names = shuffleRe(QS.RECEIPT_ITEMS, re).slice(0, 4);
      var lines = [], sum = 0;
      for (var i = 0; i < 4; i++) {
        var unit = QS.RECEIPT_UNITS[Math.floor(re() * QS.RECEIPT_UNITS.length)];
        var qty = 2 + Math.floor(re() * 4);            // 2~5개
        var amt = qty * unit;
        lines.push({ name: names[i], qty: qty, unit: unit, amt: amt });
        sum += amt;
      }
      var wrong = (re() < 0.3) ? 4 : Math.floor(re() * 4);   // 30%는 합계 줄
      var total = sum;
      if (wrong === 4) {
        var tDeltas = [100, 200, 500, 1000, 1500, 2000];
        var dv = tDeltas[Math.floor(re() * tDeltas.length)] * (re() < 0.5 ? 1 : -1);
        if (sum + dv <= 0) dv = Math.abs(dv);
        total = sum + dv;
      } else {
        lines[wrong].amt = receiptBadAmt(re, lines[wrong].amt, lines[wrong].unit);
        total = 0;
        for (var j = 0; j < 4; j++) total += lines[j].amt;     // 합계 줄 자체는 적힌 금액의 합으로 항상 맞다
      }
      rounds.push({ lines: lines, total: total, wrong: wrong });
    }
    return { rounds: rounds, durMs: QS.RECEIPT_MS };
  };
  // 검증용: 계산이 틀린 줄 index 목록 (0~3 = 품목 줄, 4 = 합계 줄) — 정상 영수증은 딱 1개
  QS.receiptBadLines = function (rd) {
    var bad = [], sum = 0;
    for (var i = 0; i < rd.lines.length; i++) {
      var l = rd.lines[i];
      sum += l.amt;
      if (l.amt !== l.qty * l.unit) bad.push(i);
    }
    if (rd.total !== sum) bad.push(4);
    return bad;
  };

  // ③ 💣 폭탄 단어 토스 — TV 주제 + 랜덤 타이머 폭발. 한국 가족 친화 주제 45개
  QS.BOMB_TOPICS = [
    { t: '과일', e: '🍎' }, { t: '채소', e: '🥕' }, { t: '동물', e: '🐶' }, { t: '바다 동물', e: '🐳' },
    { t: '새', e: '🐦' }, { t: '곤충', e: '🐜' }, { t: '음식', e: '🍚' }, { t: '간식', e: '🍪' },
    { t: '음료수', e: '🥤' }, { t: '빵', e: '🥐' }, { t: '아이스크림', e: '🍦' }, { t: '과자 이름', e: '🍬' },
    { t: '청주 동네 이름', e: '🏘️' }, { t: '청주 가볼 만한 곳', e: '🗺️' }, { t: '연예인', e: '⭐' }, { t: '가수', e: '🎤' },
    { t: '나라 이름', e: '🌍' }, { t: '도시 이름', e: '🏙️' }, { t: '학용품', e: '✏️' }, { t: '스포츠', e: '⚽' },
    { t: '계절', e: '🌸' }, { t: '탈것', e: '🚗' }, { t: '악기', e: '🎸' }, { t: '직업', e: '👮' },
    { t: '가전제품', e: '📺' }, { t: '옷', e: '👕' }, { t: '꽃', e: '🌷' }, { t: '색깔', e: '🌈' },
    { t: '가족 호칭', e: '👨‍👩‍👧' }, { t: '포켓몬', e: '⚡' }, { t: '만화·애니 캐릭터', e: '🦸' }, { t: '영화 제목', e: '🎬' },
    { t: '드라마 제목', e: '📺' }, { t: 'TV 프로그램', e: '🎥' }, { t: '급식 메뉴', e: '🍱' }, { t: '욕실에 있는 물건', e: '🧴' },
    { t: '주방에 있는 물건', e: '🍳' }, { t: '책상 위에 있는 물건', e: '📚' }, { t: '놀이터에 있는 것', e: '🛝' }, { t: '동물원에 있는 동물', e: '🦁' },
    { t: '신발 종류', e: '👟' }, { t: '방학에 하는 일', e: '🏖️' }, { t: '생일 파티에 필요한 것', e: '🎂' }, { t: '우리 집에 있는 물건', e: '🏠' },
    { t: '노래 제목', e: '🎵' }
  ];
  // 폭탄 심지 시간(랜덤) — 인원이 많을수록 한 바퀴 도는 시간만큼 조금 더 길게. 2명 11~19초 … 6명 21~33초
  QS.bombFuseMs = function (nPlayers, rnd) {
    var f = (typeof rnd === 'function') ? Math.max(0, Math.min(0.9999, Number(rnd()) || 0)) : Math.random();
    var n = Math.max(1, Math.round(Number(nPlayers) || 2));
    var min = Math.min(24000, 6000 + n * 2500);
    var span = Math.min(12000, 5000 + n * 1500);
    return Math.round(min + f * span);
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
