/* 신영네 파티 v5.7 - 공용 유틸 (host / player / landing 공통, ES5) */
(function () {
  'use strict';
  var QS = {};

  QS.VERSION = 'v5.7';
  QS.TITLE = '신영네 파티';
  QS.KEYART = 'assets/v52/keyart_banner.jpg';
  QS.STAGE_BG = 'assets/v52/stage_bg.jpg';
  QS.ARCADE_BANNER = 'assets/v52/arcade_banner.jpg';
  QS.M52_GRACE_MS = 3000;   // v5.2: 폰 조작 미니게임 공통 3-2-1 유예
  QS.ARCADE_SCORE_KEY = 'qs-arcade-v1';
  QS.TENSION_MS = 5000;   // v4: 남은 5초부터 막판 텐션(BGM 덕킹 + 똑! 딱!)
  QS.SPEED_TENSION_MS = 3000; // v4.1: 스피드 OX 막판 3초 가벼운 똑·딱
  QS.SPEED_OX_COUNT = 20;     // v4.1: 번외 모드 ⚡ 스피드 OX 20문제
  QS.SPEED_OX_MS = 5000;      // v4.1: 스피드 OX 문제당 5초
  QS.SPEED_REVEAL_MS = 2200;  // v4.1: 스피드 OX 정답 공개 2.2초 자동 다음
  QS.LETTERS = ['A', 'B', 'C', 'D'];
  QS.ID_PREFIX = 'pikl-quiz-';
  QS.CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 0/O/1/I 제외

  // 포켓몬 아바타 24종 (assets/avatars/{id}.png, 128×128 투명 PNG)
  QS.AVATARS = [
    'pikachu', 'charizard', 'bulbasaur', 'squirtle', 'eevee', 'snorlax',
    'gengar', 'jigglypuff', 'psyduck', 'mew', 'mewtwo', 'lucario',
    'greninja', 'gardevoir', 'dragonite', 'gyarados', 'lapras', 'togepi',
    'mimikyu', 'umbreon', 'sylveon', 'meowth', 'rayquaza', 'tyranitar'
  ];
  // 이미지 로드 실패 시 대체 표시(이모지)
  QS.AVATAR_EMOJI = {
    pikachu: '⚡', charizard: '🔥', bulbasaur: '🌱', squirtle: '💧', eevee: '🦊', snorlax: '😴',
    gengar: '👻', jigglypuff: '🎤', psyduck: '🦆', mew: '🌸', mewtwo: '🔮', lucario: '🥋',
    greninja: '🥷', gardevoir: '💗', dragonite: '🐲', gyarados: '🌊', lapras: '🐢', togepi: '🥚',
    mimikyu: '🎭', umbreon: '🌙', sylveon: '🎀', meowth: '🪙', rayquaza: '🐉', tyranitar: '🦖'
  };
  QS.AVATAR_BASE = 'assets/avatars/';

  // 5라운드 보드 기본 구성 (기본 모드)
  // v5.3: 마지막 라운드는 🔥 2배 역전 찬스 — 총 라운드 수를 1~15 로 고를 수 있고 라운드 구성은 QS.buildRounds(n) 이 만든다.
  QS.ROUNDS = [
    { r: 1, mult: 1, item: false, name: '기본', icon: '🎲' },
    { r: 2, mult: 1, item: true,  name: '아이템전', icon: '⚡' },
    { r: 3, mult: 2, item: false, name: '찬스', icon: '💰' },
    { r: 4, mult: 1, item: true,  name: '아이템전', icon: '⚡' },
    { r: 5, mult: 2, item: false, name: '역전 찬스', icon: '🔥', final: true }
  ];
  QS.BOARD_ROUNDS = 5;          // 기본(보통) 라운드 수
  QS.BOARD_Q_PER_ROUND = 3;     // 라운드당 3문제 = 총 15문제(보통)
  QS.CLASSIC_COUNTS = [5, 10, 15, 20];

  // ---------------- v5.3: 라운드 선택 (1~15) · 예상 플레이 시간 ----------------
  QS.MIN_ROUNDS = 1;
  QS.MAX_ROUNDS = 15;
  QS.DEFAULT_ROUNDS = 5;
  QS.ROUND_PRESETS = [
    { n: 3,  name: '짧게',   icon: '⚡' },
    { n: 5,  name: '보통',   icon: '🎯' },
    { n: 7,  name: '길게',   icon: '🔥' },
    { n: 10, name: '풀코스', icon: '🏆' }
  ];
  // 실제 라운드당 소요 시간 기준 — 문제 3개(제한 10초 + 정답 공개 5초 → ~40초) + 분야 선택(~8초) + 보드 전환(2.6초)
  //   + 미니게임 룰렛(스핀 3.6+2.3초) + 3-2-1 유예(4.5초) + 미니게임(10~25초) + 결과(5.6초) ≈ 2.8분, 준비·최종 결과 약 1.5분
  QS.EST_MIN_PER_ROUND = 2.8;
  QS.EST_BASE_MIN = 1.5;
  QS.estMinutes = function (n) {
    n = Math.max(1, Math.round(Number(n) || QS.DEFAULT_ROUNDS));
    var m = QS.EST_BASE_MIN + n * QS.EST_MIN_PER_ROUND;
    return Math.max(5, Math.round(m / 5) * 5);
  };
  QS.estText = function (n) { return '약 ' + QS.estMinutes(n) + '분'; };
  QS.ROUND_CYCLE = [
    { mult: 1, item: false, name: '기본', icon: '🎲' },
    { mult: 1, item: true,  name: '아이템전', icon: '⚡' },
    { mult: 2, item: false, name: '찬스', icon: '💰' },
    { mult: 1, item: true,  name: '아이템전', icon: '⚡' }
  ];
  QS.clampRounds = function (n) {
    n = Math.round(Number(n) || QS.DEFAULT_ROUNDS);
    return Math.max(QS.MIN_ROUNDS, Math.min(QS.MAX_ROUNDS, n));
  };
  // 총 라운드 수 n 의 라운드 구성 — 마지막 라운드는 🔥 2배 역전 찬스(1라운드 단독이면 배수 없음)
  QS.buildRounds = function (n) {
    n = QS.clampRounds(n);
    var out = [];
    for (var i = 1; i <= n; i++) {
      var d;
      if (i === n && n >= 2) d = { r: i, mult: 2, item: false, name: '역전 찬스', icon: '🔥', final: true };
      else {
        var c = QS.ROUND_CYCLE[(i - 1) % QS.ROUND_CYCLE.length];
        d = { r: i, mult: c.mult, item: c.item, name: c.name, icon: c.icon };
      }
      out.push(d);
    }
    return out;
  };
  QS.ACTIVE_ROUNDS = null;      // 진행 중 보드 게임의 라운드 구성 (engine.startGame → QS.setRoundCount)
  QS.setRoundCount = function (n) { QS.ACTIVE_ROUNDS = QS.buildRounds(n); return QS.ACTIVE_ROUNDS; };

  // v4.1 점수: 맞춘 순서(등수)별 고정 차등 점수 — 1등 100 / 2등 80 / 3등 60 / 4등 이상 50
  //   라운드 배수(×1 / R3 ×2 / R5 ×3)를 곱하고, ×2 점수권은 본인 획득 점수를 ×2 (밀리초 랜덤 점수 없음)
  QS.BASE_SCORE = 100;    // 1등 정답 점수
  QS.RANK_SCORES = [100, 80, 60, 50];  // 1등 / 2등 / 3등 / 4등 이상
  QS.SPEED_BONUS = 0;     // (v3) 시간 가산점 없음
  QS.FREEZE_MS = 3000;    // 얼리기 3초
  QS.FOG_MS = 4000;       // 안개 가리기 4초
  QS.SHUFFLE_MS = 8000;   // 셔플 폭탄 8초
  QS.SHUFFLE_EVERY = 2000; // 2초마다 보기 위치 뒤섞기
  QS.AUTO_NEXT_MS = 5000; // 정답 공개 후 자동 전환
  QS.PICK_MS = 20000;     // v3: 꼴찌 분야 선택 20초
  QS.BOARD_MS = 2600;     // 스테이지 보드 전환 화면 길이
  QS.DEFAULT_LIMIT_MS = 10000;   // v4: 문제 제한시간 10초
  QS.MAX_PLAYERS = 12;
  QS.ITEM_KINDS = ['freeze', 'fog', 'double', 'fifty', 'shuffle'];
  QS.ITEM_NAMES = { freeze: '얼리기', fog: '안개', double: '×2 점수권', fifty: '50:50', shuffle: '셔플 폭탄' };
  QS.ITEM_ICONS = { freeze: '❄️', fog: '🌫️', double: '✖️2', fifty: '➗', shuffle: '🔀' };

  // v3 미니게임: 눈치 7.00초 스톱 (+150/+100/+50/0)
  QS.STOP_TARGET_MS = 7000;
  QS.STOP_COLLECT_MS = 4000;     // 7초 목표 후 추가 수집 시간
  QS.STOP_RESULT_MS = 5000;      // 결과 화면 후 자동 진행
  QS.STOP_BONUS = [150, 100, 50, 0];

  // v5: 단답형 제한시간 20초 (일반 객관식 10초 유지)
  QS.SHORT_LIMIT_MS = 20000;

  // v5: 보너스 미니게임 (야바위 컵 섞기 / 폰 두더지 잡기)
  QS.CUP_COUNT = 3;            // 기본 컵 수 (v5.1: 3개 → 랜덤·후반 4개 지원)
  QS.CUP_COUNT_MAX = 4;        // v5.1: 최대 컵 4개
  QS.CUP_LATE_PROB = 0.5;      // v5.1: 4개 컵이 나올 확률 (미니게임 슬롯이 뒤로 갈수록↑)
  QS.CUP_REVEAL_MS = 2000;     // 공 위치 보여 주는 시간
  QS.CUP_SWAP_MS = 620;        // 컵 섞기 1회 간격
  QS.CUP_SWAPS = 7;            // 섞기 횟수 (3개 기준 · 4개면 +1)
  QS.CUP_PICK_MS = 8000;       // 폰에서 컵 선택 시간
  QS.CUP_RESULT_MS = 4200;     // 결과 표시 후 자동 진행
  QS.CUP_BONUS = 100;          // 정답 보너스
  QS.MOLE_MS = 10000;          // 폰 두더지 10초
  QS.MOLE_GRACE_MS = 3000;     // v5.2: 시작 전 3-2-1 유예(카운트다운 + 진동)
  QS.MOLE_RESULT_MS = 5500;    // 결과 표시 후 자동 진행
  QS.MOLE_BONUS = [150, 100, 50, 0];  // 등수별 보너스
  QS.MOLE_SCORES = { normal: 10, golden: 20, bomb: -10 };  // v5.1: 두더지 3종 점수

  // ---------------- v5.7: 미니게임 19종 풀 (v5.4의 16종 + 신규 3종) ----------------
  //  · 신규 3종은 v5.4 신규 5종과 같이 기존 v52 3D 아이콘을 임시 참조한다(신규 아트 생성 전).
  //  · [임시 아이콘] montage=icon_odd · receipt=icon_burger · bombtoss=icon_bomb
  // ---------------- v5.4: 미니게임 16종 풀 ----------------
  //  [임시 에셋] 신규 5종 아이콘은 v5.4 3D PNG 생성 전까지 기존 v52 아이콘을 임시 참조 (교체 목록: ASSETS_TODO_V54.md)
  //  v5.4: '1초 소리 퀴즈' · '무궁화 탈출' · '햄버거 쌓기' 삭제, '틀린그림찾기' → '숨은 그림 찾기' 전면 전환,
  //        신규 5종(스트룹·하이로우·1→12 숫자 터치·초고속 대소 비교·짝 맞추기) 추가 → 유지 11 + 신규 5 = 16종
  QS.MINIGAMES = [
    { id: 'dice',       icon: '🎲', name: '주사위 놀이',        sub: '3개 주사위! 가장 큰 눈의 위치 버튼 (7·8·9 특수 눈)',   bonus: '150/100/50', img: 'assets/v52/icon_dice.png',     grp: 'arcade' },
    { id: 'blockpull',  icon: '🧱', name: '블럭 빼내기',        sub: '맨 아래 블럭 색과 같은 3색 버튼 연타! (달마치기)',      bonus: '150/100/50', img: 'assets/v52/icon_block.png',    grp: 'arcade' },
    { id: 'count31',    icon: '💣', name: '대폭발 31',          sub: '차례에 1~3 감소 후 패스! 0에 걸리면 폭발!',           bonus: '150/100/50', img: 'assets/v52/icon_bomb.png',     grp: 'party' },
    { id: 'mash',       icon: '✏️', name: '샤프심 연타',        sub: '10초 동안 3색 버튼 광클 연타! 색 바꿔 치면 보너스',      bonus: '150/100/50', img: 'assets/v52/icon_pencil.png',   grp: 'arcade' },
    { id: 'zoomout',    icon: '🔍', name: '초고속 줌아웃',      sub: '극단 확대에서 점점 줌아웃! 빨리 맞힐수록 점수↑',       bonus: '150/100/50', img: 'assets/v52/icon_zoom.png',     grp: 'arcade' },
    { id: 'cup',        icon: '🥤', name: '야바위 컵 섞기',      sub: '컵 3~4개를 섞어요 · 공이 든 컵 찾기',                bonus: '100',         img: 'assets/v52/icon_cup.png',      grp: 'classic' },
    { id: 'mole',       icon: '🐹', name: '폰 두더지 잡기',      sub: '10초 터치! 일반 +10 · 황금 +20 · 폭탄 −10',         bonus: '150/100/50', img: 'assets/v52/icon_mole.png',     grp: 'classic' },
    { id: 'stop',       icon: '⏱', name: '눈치 7.00초 스톱',    sub: '정확히 7.00초에 STOP! 가까운 순서',                  bonus: '150/100/50', img: 'assets/v52/icon_stop.png',     grp: 'classic' },
    { id: 'odd',        icon: '🔎', name: '숨은 그림 찾기',      sub: '60초! 그림 속에 숨은 물건 5개를 순서대로 찾아라!',        bonus: '150/100/50', img: 'assets/v52/icon_odd.png',      grp: 'classic' },
    { id: 'traffic',    icon: '⚡', name: '신호등 반응속도',     sub: '빨간불 → 랜덤 2~5초 뒤 초록불! 가장 빨리',            bonus: '150/100/50', img: 'assets/v52/icon_traffic.png',  grp: 'classic' },
    { id: 'simon',      icon: '🎵', name: '순서 기억 (사이먼)',  sub: '빛·소리(도·미·솔·도↑) 순서 따라 누르기! 3칸부터',       bonus: '150/100/50', img: 'assets/v52/icon_simon.png',    grp: 'classic' },
    { id: 'stroop',     icon: '🎨', name: '스트룹 색깔 속이기',   sub: '글자 뜻 말고 잉크 색! 3색 버튼으로 18초 연속 정답·콤보!',   bonus: '150/100/50', img: 'assets/v52/icon_simon.png',    grp: 'new54' },
    { id: 'hilow',      icon: '🃏', name: '하이로우 UP/DOWN',   sub: '1~13 카드! 다음 카드가 높을까 낮을까? 연속 콤보!',       bonus: '150/100/50', img: 'assets/v52/icon_dial.png',     grp: 'new54' },
    { id: 'numtouch',   icon: '🔢', name: '1→12 숫자 터치',     sub: '4×3 격자에 섞인 1~12를 순서대로 가장 빨리 터치!',       bonus: '150/100/50', img: 'assets/v52/icon_stop.png',     grp: 'new54' },
    { id: 'compare',    icon: '⚖️', name: '초고속 대소 비교',    sub: '15초! 두 수식 중 더 큰 쪽을 골라라 (콤보 보너스)',        bonus: '150/100/50', img: 'assets/v52/icon_guard.png',    grp: 'new54' },
    { id: 'pairmatch',  icon: '🎴', name: '짝 맞추기 카드',      sub: '4×3 카드를 뒤집어 같은 짝 6쌍을 가장 빨리 찾기!',        bonus: '150/100/50', img: 'assets/v52/icon_cup.png',      grp: 'new54' },
    // ---------------- v5.7 신규 3종 ----------------
    { id: 'montage',    icon: '🕵️', name: '도둑 잡아라!',       sub: '몽타주 수배 — 수배 특징 3가지! 용의자 6명 중 진짜 도둑을 잡아라 (30초)', bonus: '150/100/50', img: 'assets/v52/icon_odd.png',   grp: 'new57' },
    { id: 'receipt',    icon: '🧾', name: '가짜 영수증!',       sub: '영수증 5줄 중 계산이 틀린 딱 1줄을 가장 빨리 찾아라! (40초 · 오답 2초 잠김)', bonus: '150/100/50', img: 'assets/v52/icon_burger.png', grp: 'new57' },
    { id: 'bombtoss',   icon: '💣', name: '폭탄 단어 토스',      sub: 'TV 주제에 맞는 단어를 외치고 폰의 패스! 버튼으로 넘겨라! 랜덤 타이머 폭발!', bonus: '150/100/50', img: 'assets/v52/icon_bomb.png',  grp: 'new57' }
  ];
  QS.MINIGAME_IDS = QS.MINIGAMES.map(function (m) { return m.id; });
  QS.MINIGAME_MAP = {};
  QS.MINIGAMES.forEach(function (m) { QS.MINIGAME_MAP[m.id] = m; });
  QS.miniInfo = function (id) { return QS.MINIGAME_MAP[id] || QS.MINIGAME_MAP.dice; };
  QS.miniImg = function (id) { var m = QS.miniInfo(id); return m && m.img ? m.img : ''; };
  QS.MINI_BONUS = [150, 100, 50, 0];
  QS.MINI_ROT_KEY = 'qs-mini-rot-v1';
  // 보드 로테이션은 남은 19종 전체에서 (라운드 수 - 1)종
  QS.MINI_ROT_IDS = QS.MINIGAME_IDS.slice();

  // v5.4: 숨은 그림 찾기 60초 시간제 (그림 3장 · 그림당 숨은 물건 5개 · 다 찾으면 다음 그림)
  QS.HID_MS = 60000;
  QS.HID_BOARDS_N = 3;
  QS.HID_FOUND_PER = 5;
  QS.HID_FOUND_GAIN = 10;    // 기본 발견 점수 (콤보 보너스 별도)
  QS.HID_BOARD_BONUS = 30;   // 한 그림 5개 완성 보너스
  QS.HID_RESULT_MS = 6000;

  // v5.2: 틀린그림찾기 60초 시간제 (정답 +3초 · 오답 −2초 · 콤보 보너스)
  QS.ODD_MS = 60000;          // 60초 시간제
  QS.ODD_GRACE_MS = 3000;     // 3-2-1 유예
  QS.ODD_RESULT_MS = 6000;    // 결과 표시 후 자동 진행
  QS.ODD_BONUS = [150, 100, 50, 0];
  QS.ODD_BOARDS = 6;          // 폰에서 풀 보드 수(다 찾으면 다음 보드)
  QS.ODD_ADD_MS = 3000;       // 정답당 +3초
  QS.ODD_WRONG_MS = 2000;     // 오답당 −2초
  // (구 v5.1 3단계 그리드 상수는 호환용으로 남겨 둠)
  QS.ODD_STAGES = [
    { size: 4, mode: 'face',  label: '4×4 · 표정 차이' },
    { size: 4, mode: 'color', label: '4×4 · 색 차이' },
    { size: 5, mode: 'mixed', label: '5×5 · 종합' }
  ];

  // ⚡ 신호등 반응속도
  QS.TRAFFIC_MIN_MS = 2000;   // 빨간불 대기 최소
  QS.TRAFFIC_MAX_MS = 5000;   // 빨간불 대기 최대
  QS.TRAFFIC_WAIT_MS = 5000;  // 초록불 후 입력 대기
  QS.TRAFFIC_RESULT_MS = 5600;
  QS.TRAFFIC_BONUS = [150, 100, 50, 0];

  // 🎵 순서 기억 (사이먼) — 빨강(도) · 파랑(미) · 초록(솔) · 노랑(도↑)
  QS.SIMON_COLORS = [
    { id: 'r', name: '빨강', key: 'r', hz: 523.25, midi: 72, note: '도',  color: '#ef4444' },
    { id: 'b', name: '파랑', key: 'b', hz: 659.25, midi: 76, note: '미',  color: '#3b82f6' },
    { id: 'g', name: '초록', key: 'g', hz: 783.99, midi: 79, note: '솔',  color: '#22c55e' },
    { id: 'y', name: '노랑', key: 'y', hz: 1046.5, midi: 84, note: '도↑', color: '#facc15' }
  ];
  QS.SIMON_START_LEN = 3;     // 첫 단계 3칸
  QS.SIMON_MAX_LEN = 9;       // 최대 9칸
  QS.SIMON_ON_MS = 440;       // 버튼 켜짐
  QS.SIMON_OFF_MS = 200;      // 버튼 꺼짐 간격
  QS.SIMON_LEAD_MS = 700;     // 시퀀스 시작 전 여유
  QS.SIMON_INPUT_BASE_MS = 2500;  // 입력 시간 = 기본 + 칸수 × 700ms
  QS.SIMON_INPUT_PER_MS = 700;
  QS.SIMON_RESULT_MS = 5600;
  QS.SIMON_BONUS = [150, 100, 50, 0];

  // v5 하극상 룰렛 8칸 (R5 직전)
  QS.ROULETTE = [
    { id: 'bonus150', icon: '💰', label: '+150점!', desc: '꼴찌에게 150점' },
    { id: 'bonus100', icon: '💵', label: '+100점!', desc: '꼴찌에게 100점' },
    { id: 'bonus50',  icon: '🪙', label: '+50점!', desc: '꼴찌에게 50점' },
    { id: 'next2',    icon: '✖️', label: '다음 문제 ×2', desc: '꼴찌가 다음 문제를 맞히면 점수 2배' },
    { id: 'leaderMinus', icon: '📉', label: '선두 −100점', desc: '1등의 점수를 100점 깎아요' },
    { id: 'all50',    icon: '🎉', label: '전체 +50점!', desc: '모든 참가자에게 50점' },
    { id: 'blank',    icon: '💨', label: '꽝(0점)', desc: '점수 변동 없음' },
    { id: 'refill',   icon: '🎁', label: '아이템 1개 충전', desc: '꼴찌가 쓴 아이템 1개를 다시 채워요' }
  ];
  QS.ROULETTE_WAIT_MS = 20000;
  QS.ROULETTE_SPIN_MS = 3200;
  QS.ROULETTE_RESULT_MS = 5500;

  // v3 커스텀 모드 프리셋 (v5.2 분야 정리 반영)
  QS.PRESETS = [
    { id: 'all', name: '온가족 전체', icon: '👨‍👩‍👧‍👦', cats: null },
    { id: 'kids', name: '어린이·학생 픽', icon: '🧒', cats: ['포켓몬', '넌센스', 'TV 프로그램', '스포츠', '수학', '영어', '크레스티드 게코', '인물 맞추기', '사자성어'] },
    { id: 'adult', name: '어른 픽', icon: '🧑', cats: ['역사', '위인', '인물 맞추기', '상식', '청주 로컬', '동짓날', '가짜를 찾아라', '세대 차이 번역소', '연예·영화·캐릭터', '크레스티드 게코', '사자성어'] }
  ];

  // v4.1: 맞춘 순서 order(1=가장 먼저 맞힘)별 기본 점수. 4등 이상은 50점.
  QS.rankPoints = function (order) {
    var o = Math.max(1, Math.round(Number(order) || 1));
    return QS.RANK_SCORES[Math.min(o, QS.RANK_SCORES.length) - 1];
  };
  // 라운드 배수(×1 / ×2 / ×3)까지 곱한 점수
  QS.rankScore = function (order, mult) {
    return QS.rankPoints(order) * (Math.max(1, Math.round(Number(mult) || 1)));
  };
  // (호환) 정답이면 order 등 기본 점수(라운드 배수는 호출부에서 곱함). 오답은 0.
  QS.calcScore = function (correct, order) {
    return correct ? QS.rankPoints(order || 1) : 0;
  };

  QS.roundDef = function (r) {
    var arr = QS.ACTIVE_ROUNDS || QS.ROUNDS;
    return arr[r - 1] || null;
  };

  // R3 "💰 찬스 ×2배" / R5 "🔥 파이널 ×3배" 같은 짧은 라운드 표기
  QS.roundTag = function (r) {
    var d = QS.roundDef(r);
    if (!d) return '';
    var s = 'R' + d.r + ' ' + d.icon + ' ' + d.name;
    if (d.mult > 1) s += ' ×' + d.mult + '배';
    if (d.item && d.icon !== '⚡') s += ' ⚡';
    return s;
  };

  QS.shuffle = function (arr) {
    var a = (arr || []).slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  QS.genCode = function (len) {
    len = len || 6;
    var buf = new Uint32Array(len);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(buf);
    else for (var k = 0; k < len; k++) buf[k] = Math.floor(Math.random() * 0xffffffff);
    var s = '';
    for (var i = 0; i < len; i++) s += QS.CODE_CHARS[buf[i] % QS.CODE_CHARS.length];
    return s;
  };

  QS.uid = function (prefix) {
    var b = new Uint8Array(8);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(b);
    else for (var k = 0; k < 8; k++) b[k] = Math.floor(Math.random() * 256);
    var s = '';
    for (var i = 0; i < b.length; i++) s += b[i].toString(16).padStart(2, '0');
    return (prefix || 'p') + '-' + s;
  };

  QS.normalizeCode = function (s) {
    return String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  };

  QS.cleanNick = function (s) {
    var v = String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, 10);
    return v || '플레이어';
  };

  QS.cleanAvatar = function (a) {
    return QS.AVATARS.indexOf(a) >= 0 ? a : QS.AVATARS[0];
  };

  QS.avatarSrc = function (id) {
    return QS.AVATAR_BASE + QS.cleanAvatar(id) + '.png';
  };

  // <img> 아바타. 로드 실패 시 QS.avatarFail(this)가 이모지로 바꿔 준다.
  QS.avatarHtml = function (id, cls) {
    id = QS.cleanAvatar(id);
    var em = QS.AVATAR_EMOJI[id] || '❓';
    return '<img class="pk ' + (cls || '') + '" src="' + QS.avatarSrc(id) + '" alt="' + QS.esc(id) + '"' +
      ' data-em="' + QS.esc(em) + '" onerror="window.QS&&window.QS.avatarFail(this)">';
  };

  QS.avatarFail = function (img) {
    if (!img || !img.parentNode) return;
    var span = document.createElement('span');
    var cls = String(img.className || '').replace(/\bpk\b/g, '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    span.className = (cls ? cls + ' ' : '') + 'pk-fallback';
    span.textContent = img.getAttribute('data-em') || '❓';
    img.parentNode.replaceChild(span, img);
  };

  // v3: 실루엣은 CSS filter 대신 미리 구워 둔 *-sil.png 로 교체한다(삼성 Tizen filter 무시 대응)
  QS.silSrc = function (image) {
    var s = String(image == null ? '' : image);
    if (!s || s.indexOf('data:') === 0) return '';
    if (/\.png$/i.test(s)) return s.replace(/\.png$/i, '-sil.png');
    return s;
  };

  QS.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  QS.fmt = function (n) {
    return Math.round(Number(n) || 0).toLocaleString('ko-KR');
  };

  // 점수 내림차순 + 동점자 같은 순위(1,1,3). 원본을 건드리지 않고 복사본에 rank 부여.
  QS.rankPlayers = function (list) {
    var sorted = (list || []).slice().sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return String(a.pid).localeCompare(String(b.pid));
    });
    var prevScore = null;
    var prevRank = 0;
    return sorted.map(function (p, i) {
      if (p.score !== prevScore) { prevRank = i + 1; prevScore = p.score; }
      var copy = {};
      for (var k in p) if (Object.prototype.hasOwnProperty.call(p, k)) copy[k] = p[k];
      copy.rank = prevRank;
      return copy;
    });
  };

  QS.rankRowHtml = function (p, isMe) {
    var medal = p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : (p.rank + '위');
    return '<li class="rank-row r' + p.rank + (isMe ? ' me' : '') + '">' +
      '<span class="rk">' + medal + '</span>' +
      '<span class="rav">' + QS.avatarHtml(p.avatar) + '</span>' +
      '<span class="rnick">' + QS.esc(p.nick) + (isMe ? ' <em>나</em>' : '') + '</span>' +
      '<span class="rscore">' + QS.fmt(p.score) + '</span>' +
      '</li>';
  };

  // ---------------- v4: 중복 출제 방지 이력 (TV localStorage, 분야별 문제 id) ----------------
  QS.SEEN_KEY = 'qs-seen-q-v1';
  QS.SeenQ = {
    load: function () {
      try {
        var raw = localStorage.getItem(QS.SEEN_KEY);
        if (!raw) return {};
        var d = JSON.parse(raw);
        if (!d || typeof d !== 'object' || Array.isArray(d)) return {};
        var out = {};
        Object.keys(d).forEach(function (cat) {
          if (Array.isArray(d[cat])) out[cat] = d[cat].map(function (x) { return String(x); });
        });
        return out;
      } catch (e) { return {}; }
    },
    save: function (map) {
      try { localStorage.setItem(QS.SEEN_KEY, JSON.stringify(map || {})); return true; } catch (e) { return false; }
    },
    clear: function () {
      try { localStorage.removeItem(QS.SEEN_KEY); } catch (e) {}
    },
    count: function (map) {
      var n = 0;
      var m = map || QS.SeenQ.load();
      Object.keys(m).forEach(function (k) { n += (m[k] || []).length; });
      return n;
    }
  };

  // ---------------- 명예의 전당 (TV localStorage) ----------------
  QS.HALL_KEY = 'qs-hall-v1';
  QS.Hall = {
    blank: function () { return { top: [], wins: [] }; },
    load: function () {
      try {
        var raw = localStorage.getItem(QS.HALL_KEY);
        if (!raw) return QS.Hall.blank();
        var d = JSON.parse(raw);
        if (!d || typeof d !== 'object') return QS.Hall.blank();
        var out = QS.Hall.blank();
        if (Array.isArray(d.top)) {
          d.top.forEach(function (e) {
            if (!e || typeof e !== 'object') return;
            var sc = Number(e.score);
            if (!isFinite(sc) || sc <= 0) return;
            out.top.push({
              nick: QS.cleanNick(e.nick), avatar: QS.cleanAvatar(e.avatar),
              score: Math.round(sc), mode: String(e.mode || ''), date: String(e.date || '')
            });
          });
        }
        if (Array.isArray(d.wins)) {
          d.wins.forEach(function (e) {
            if (!e || typeof e !== 'object') return;
            var w = Number(e.wins);
            if (!isFinite(w) || w <= 0) return;
            out.wins.push({
              nick: QS.cleanNick(e.nick), avatar: QS.cleanAvatar(e.avatar),
              wins: Math.round(w), best: Math.max(0, Math.round(Number(e.best) || 0))
            });
          });
        }
        return out;
      } catch (e) { return QS.Hall.blank(); }
    },
    save: function (data) {
      try { localStorage.setItem(QS.HALL_KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
    },
    today: function () {
      var d = new Date();
      var mm = d.getMonth() + 1, dd = d.getDate();
      return d.getFullYear() + '-' + (mm < 10 ? '0' + mm : mm) + '-' + (dd < 10 ? '0' + dd : dd);
    },
    // 한 판이 끝나면 호출: 닉네임별 개인 최고 점수 TOP 10 + 우승 횟수 갱신
    addGame: function (ranking, modeLabel) {
      var data = QS.Hall.load();
      var date = QS.Hall.today();
      var list = ranking || [];
      list.forEach(function (p) {
        var nick = QS.cleanNick(p.nick);
        var score = Math.round(Number(p.score) || 0);
        if (score <= 0) return;
        var found = null;
        for (var i = 0; i < data.top.length; i++) if (data.top[i].nick === nick) { found = data.top[i]; break; }
        if (found) {
          if (score > found.score) {
            found.score = score; found.avatar = QS.cleanAvatar(p.avatar);
            found.mode = modeLabel || ''; found.date = date;
          }
        } else {
          data.top.push({
            nick: nick, avatar: QS.cleanAvatar(p.avatar),
            score: score, mode: modeLabel || '', date: date
          });
        }
        if (p.rank === 1) {
          var w = null;
          for (var j = 0; j < data.wins.length; j++) if (data.wins[j].nick === nick) { w = data.wins[j]; break; }
          if (w) {
            w.wins += 1; w.avatar = QS.cleanAvatar(p.avatar);
            if (score > w.best) w.best = score;
          } else {
            data.wins.push({ nick: nick, avatar: QS.cleanAvatar(p.avatar), wins: 1, best: score });
          }
        }
      });
      data.top.sort(function (a, b) { return b.score - a.score; });
      data.top = data.top.slice(0, 10);
      data.wins.sort(function (a, b) {
        if (b.wins !== a.wins) return b.wins - a.wins;
        return b.best - a.best;
      });
      QS.Hall.save(data);
      return data;
    },
    clear: function () {
      try { localStorage.removeItem(QS.HALL_KEY); } catch (e) {}
    }
  };

  // ---------------- v3: TV 전용 내 문제(localStorage 전용 · 깃허브 미업로드) ----------------
  QS.CUSTOMQ_KEY = 'qs-custom-q-v1';
  QS.CUSTOMQ_CAT = '우리집';
  // v4.1: 단답형 정답 문자열을 허용답안 목록으로 분리
  //   — 쉼표(,)나 줄바꿈이 있으면 그걸로 분리(예: "12월 4일, 12/4" → ['12월 4일','12/4']),
  //     쉼표가 없을 때만 슬래시(/)로 분리(예: "네/아니오" → ['네','아니오']) — '12/4' 같은 날짜 표기를 깨지 않는다
  QS.CUSTOMQ_SPLIT = /[,\n]+/;
  QS.CustomQ = {
    splitAnswers: function (raw) {
      var s = String(raw == null ? '' : raw);
      var parts = (/[,\n]/.test(s)) ? s.split(/[,\n]+/) : s.split(/\s*\/\s*/);
      var out = [], seen = {};
      for (var i = 0; i < parts.length; i++) {
        var t = parts[i].replace(/\s+/g, ' ').trim().slice(0, 40);
        if (!t) continue;
        var k = t.toLowerCase();
        if (seen[k]) continue;
        seen[k] = true;
        out.push(t);
        if (out.length >= 8) break;
      }
      return out;
    },
    // 판정용 정규화: 앞뒤·내부 공백 무시 + 대소문자 무시
    norm: function (s) {
      return String(s == null ? '' : s).replace(/[\s\u200b\u00a0]+/g, '').toLowerCase();
    },
    load: function () {
      try {
        var raw = localStorage.getItem(QS.CUSTOMQ_KEY);
        if (!raw) return [];
        var arr = JSON.parse(raw);
        if (!Array.isArray(arr)) return [];
        var out = [];
        arr.forEach(function (q) {
          if (!q || typeof q !== 'object') return;
          var qt = String(q.question == null ? '' : q.question).trim().slice(0, 200);
          var expl = String(q.explanation == null ? '' : q.explanation).trim().slice(0, 200);
          var id = String(q.id || ('my-' + Date.now().toString(36)));
          // v4.1 단답형(정답 1개 — 쉼표/슬래시로 복수 허용)
          if (q.type === 'short') {
            if (!qt) return;
            var ansRaw = String(q.answerText == null ? '' : q.answerText).trim().slice(0, 120);
            var toks = QS.CustomQ.splitAnswers(ansRaw);
            if (!toks.length) return;
            var si = { id: id, type: 'short', question: qt, answerText: toks.join(', '), options: [], answer: -1, explanation: expl };
            if (typeof q.image === 'string' && q.image.indexOf('data:image/') === 0) si.image = q.image;
            out.push(si);
            return;
          }
          var opts = Array.isArray(q.options) ? q.options.slice(0, 4).map(function (o) { return String(o == null ? '' : o).trim().slice(0, 60); }) : [];
          var ans = Number(q.answer);
          if (!qt || opts.length !== 4 || opts.some(function (o) { return !o; })) return;
          if (!(ans >= 0 && ans <= 3) || Math.floor(ans) !== ans) return;
          var item = { id: id, question: qt, options: opts, answer: ans, explanation: expl };
          if (typeof q.image === 'string' && q.image.indexOf('data:image/') === 0) item.image = q.image;
          out.push(item);
        });
        return out;
      } catch (e) { return []; }
    },
    saveRaw: function (arr) {
      try { localStorage.setItem(QS.CUSTOMQ_KEY, JSON.stringify(arr || [])); return true; } catch (e) { return false; }
    },
    // 엔진용 문항 형태로 변환(카테고리 '우리집'). 기존 4지선다·v4.1 단답형 모두 지원
    toEngine: function (list) {
      return (list || []).map(function (q) {
        if (q.type === 'short') {
          var toks = QS.CustomQ.splitAnswers(q.answerText);
          var so = {
            id: q.id, category: QS.CUSTOMQ_CAT, question: q.question, type: 'short',
            answerText: toks, answerRaw: toks.join(' / '), options: [], answer: -1,
            explanation: q.explanation || '', custom: true
          };
          if (q.image) so.image = q.image;
          return so;
        }
        var o = {
          id: q.id, category: QS.CUSTOMQ_CAT, question: q.question, options: q.options.slice(),
          answer: q.answer, explanation: q.explanation || '', custom: true
        };
        if (q.image) o.image = q.image;
        return o;
      });
    }
  };

  // ---------------- v5.1: 다른 그림 1개 찾기 — 시드 기반 결정적 그리드 + SVG 카드 ----------------
  QS.hashStr = function (str) {
    var h = 2166136261, s = String(str == null ? '' : str);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul ? Math.imul(h, 16777619) : ((h * 16777619) | 0); }
    return h >>> 0;
  };
  QS.rngFrom = function (seed) {
    var s = (seed >>> 0) || 1;
    return function () { s = (Math.imul ? Math.imul(s, 1664525) : (s * 1664525)) + 1013904223; s = s >>> 0; return s / 4294967296; };
  };
  QS.ODD_PALETTE = [
    { h: 345, s: 78, l: 58 }, { h: 26, s: 88, l: 56 }, { h: 48, s: 86, l: 54 }, { h: 118, s: 52, l: 48 },
    { h: 190, s: 72, l: 52 }, { h: 232, s: 70, l: 60 }, { h: 276, s: 56, l: 58 }, { h: 318, s: 64, l: 56 }
  ];
  // stageIdx: 0 = 4×4 표정차이 / 1 = 4×4 색차이 / 2 = 5×5 종합
  QS.buildOddGrid = function (seed, stageIdx) {
    var st = QS.ODD_STAGES[stageIdx] || QS.ODD_STAGES[0];
    var rnd = QS.rngFrom(seed);
    var n = st.size * st.size;
    var odd = Math.floor(rnd() * n);
    var base = QS.ODD_PALETTE[Math.floor(rnd() * QS.ODD_PALETTE.length)];
    var faceKind = Math.floor(rnd() * 4);
    var diff = st.mode === 'face' ? 'face' : (st.mode === 'color' ? 'color' : ['face', 'color', 'rot'][Math.floor(rnd() * 3)]);
    var dFace = (faceKind + 1 + Math.floor(rnd() * 3)) % 4;
    var dHue = (base.h + 13 + Math.floor(rnd() * 7)) % 360;
    var dL = Math.max(30, Math.min(74, base.l + (rnd() < 0.5 ? -8 : 8)));
    var cards = [];
    for (var i = 0; i < n; i++) {
      var c = { h: base.h, s: base.s, l: base.l, face: faceKind, rot: 0 };
      if (i === odd) {
        if (diff === 'face') c.face = dFace;
        else if (diff === 'color') { c.h = dHue; c.l = dL; }
        else c.rot = 14;
      }
      cards.push(c);
    }
    return { size: st.size, mode: st.mode, diff: diff, odd: odd, cards: cards };
  };
  // 카드 얼굴 SVG(표정 4종) — 100×100 좌표계
  QS.oddFaceSvg = function (face) {
    var eyeL = '<circle cx="37" cy="47" r="6.4" fill="#2a2035"/><circle cx="39.2" cy="44.4" r="2.1" fill="#fff"/>';
    var eyeR = '<circle cx="63" cy="47" r="6.4" fill="#2a2035"/><circle cx="65.2" cy="44.4" r="2.1" fill="#fff"/>';
    var mouth, eyes = eyeL + eyeR;
    if (face === 0) {
      mouth = '<path d="M39 63 Q50 75 61 63" stroke="#2a2035" stroke-width="4.2" fill="none" stroke-linecap="round"/>';
    } else if (face === 1) {
      mouth = '<ellipse cx="50" cy="68" rx="6.6" ry="7.6" fill="#2a2035"/><ellipse cx="50" cy="70.6" rx="3.4" ry="3.1" fill="#ff8fa3"/>';
    } else if (face === 2) {
      eyes = eyeL + '<path d="M56 47 Q63 40 70 47" stroke="#2a2035" stroke-width="4.2" fill="none" stroke-linecap="round"/>';
      mouth = '<path d="M40 64 Q50 73 60 64" stroke="#2a2035" stroke-width="4.2" fill="none" stroke-linecap="round"/>';
    } else {
      mouth = '<path d="M40 65 Q45 60 50 65 Q55 60 60 65" stroke="#2a2035" stroke-width="4.2" fill="none" stroke-linecap="round"/>';
    }
    return '<svg class="odd-face" viewBox="0 0 100 100" aria-hidden="true">' +
      '<ellipse cx="50" cy="88" rx="27" ry="5" fill="rgba(0,0,0,.20)"/>' +
      '<path d="M50 12 C73 12 86 31 86 52 C86 74 70 88 50 88 C30 88 14 74 14 52 C14 31 27 12 50 12 Z" fill="currentColor"/>' +
      '<ellipse cx="36" cy="30" rx="13" ry="7" fill="rgba(255,255,255,.42)" transform="rotate(-18 36 30)"/>' +
      '<ellipse cx="50" cy="88" rx="25" ry="4" fill="rgba(0,0,0,.10)"/>' +
      eyes + mouth + '</svg>';
  };
  QS.oddCardHtml = function (c, idx, extraCls) {
    var light = 'hsl(' + c.h + ',' + c.s + '%,' + Math.min(90, c.l + 16) + '%)';
    var mid = 'hsl(' + c.h + ',' + c.s + '%,' + c.l + '%)';
    var dark = 'hsl(' + c.h + ',' + c.s + '%,' + Math.max(24, c.l - 16) + '%)';
    return '<button type="button" class="odd-card' + (extraCls ? ' ' + extraCls : '') + '" data-idx="' + idx + '" ' +
      'style="color:' + mid + ';background:radial-gradient(circle at 32% 22%, ' + light + ' 0%, ' + mid + ' 46%, ' + dark + ' 100%);transform:rotate(' + (c.rot || 0) + 'deg)">' +
      QS.oddFaceSvg(c.face) + '</button>';
  };

  window.QS = QS;
})();
