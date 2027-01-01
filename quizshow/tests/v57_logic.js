/* 신영네 파티 v5.7 — 신규 3종 순수 로직 단위 테스트 (미니게임 추가 검증)
 *
 *  실행 방법
 *   1) 브라우저(Playwright 등): shared.js · game52.js 를 로드한 페이지에서 runV57LogicTests() 호출
 *   2) node:  node tests/v57_logic.js   (shared.js · game52.js 를 먼저 require)
 *
 *  검증 항목
 *   A. 레지스트리 — 미니게임 19종 · 신규 3종 등록 · QS.VERSION v5.7
 *   B. 🧾 가짜 영수증 — 1000회 랜덤 시드: 모든 영수증이 "정확히 1줄만 오답"(나머지 4줄 100% 정답)
 *   C. 🕵️ 몽타주 수배 — 1000회 랜덤 시드: 6명 중 정답 용의자가 정확히 1명 · 6명 조합 모두 다름
 *   D. 💣 폭탄 단어 토스 — 주제 30개 이상 · 랜덤 심지 시간 범위/변동성
 */
(function (root) {
  function run() {
    var QS = root.QS;
    var pass = 0, fails = [];
    function ok(cond, msg) { if (cond) pass++; else fails.push(msg); return !!cond; }
    if (!QS || !QS.MINIGAME_IDS || !QS.m52ReceiptData) { return { pass: 0, fail: 1, failures: ['QS/game52.js 가 로드되지 않았어요'] }; }

    // ---------- A. 레지스트리 ----------
    ok(QS.VERSION === 'v5.7', 'QS.VERSION === v5.7 (실제 ' + QS.VERSION + ')');
    ok(QS.MINIGAME_IDS.length === 19, '미니게임 19종 (실제 ' + QS.MINIGAME_IDS.length + ')');
    ['montage', 'receipt', 'bombtoss'].forEach(function (id) {
      ok(QS.MINIGAME_IDS.indexOf(id) >= 0, '신규 미니게임 등록: ' + id);
      var m = QS.MINIGAME_MAP[id] || {};
      ok(!!m.name && !!m.sub && !!m.icon && !!m.img, '[' + id + '] 메타(name·sub·icon·img) 존재');
    });
    var uniq = {}; QS.MINIGAME_IDS.forEach(function (x) { uniq[x] = 1; });
    ok(Object.keys(uniq).length === QS.MINIGAME_IDS.length, '미니게임 id 중복 없음');

    // ---------- B. 🧾 가짜 영수증: 1000회 랜덤 불변식 ----------
    var unitSet = {}; QS.RECEIPT_UNITS.forEach(function (u) { unitSet[u] = 1; });
    var rcBad = { seeds: 0, rounds: 0, wrongTotal: 0, wrongItem: 0, multi: 0, none: 0, badMismatch: 0, dupName: 0, amountOdd: 0, smallDiff: 0, totalLe0: 0 };
    for (var si = 0; si < 1000; si++) {
      var seed = Math.floor(Math.random() * 1e9) + 1;
      var rdata = QS.m52ReceiptData(seed);
      rcBad.seeds++;
      if (!ok(rdata.durMs === QS.RECEIPT_MS && rdata.rounds.length === QS.RECEIPT_ROUNDS, '[receipt] 시드 ' + seed + ' 라운드/시간 메타')) break;
      for (var ri = 0; ri < rdata.rounds.length; ri++) {
        var rd = rdata.rounds[ri];
        rcBad.rounds++;
        var bad = QS.receiptBadLines(rd);
        if (bad.length === 0) rcBad.none++;
        if (bad.length > 1) rcBad.multi++;
        if (bad.length === 1 && bad[0] !== rd.wrong) rcBad.badMismatch++;
        if (rd.wrong === 4) rcBad.wrongTotal++; else rcBad.wrongItem++;
        // 줄 구조: 품목 4줄 + 합계 1줄 = 5줄
        if (rd.lines.length !== 4) rcBad.multi++;
        var seen = {}, sum = 0;
        for (var li = 0; li < rd.lines.length; li++) {
          var l = rd.lines[li];
          if (seen[l.name]) rcBad.dupName++; seen[l.name] = 1;
          if (!unitSet[l.unit] || l.qty < 2 || l.qty > 5 || l.amt <= 0) rcBad.amountOdd++;
          if (l.amt !== l.qty * l.unit) {
            // 틀린 품목 줄: 올바른 값과 최소 100원 이상 차이(암산 1초 컷)
            if (Math.abs(l.amt - l.qty * l.unit) < 100) rcBad.smallDiff++;
          }
          sum += l.amt;
        }
        if (rd.total <= 0) rcBad.totalLe0++;
        // 합계 줄은 '적힌 금액'의 합과 비교(표시된 덧셈식 그대로)
        if ((rd.wrong === 4) !== (rd.total !== sum)) rcBad.badMismatch++;
      }
    }
    ok(rcBad.seeds === 1000 && rcBad.rounds === 1000 * QS.RECEIPT_ROUNDS, '[receipt] 1000 시드 × ' + QS.RECEIPT_ROUNDS + '라운드 검사 (' + rcBad.rounds + '장)');
    ok(rcBad.none === 0 && rcBad.multi === 0, '[receipt] 모든 영수증에 틀린 줄이 정확히 1개 (없음 ' + rcBad.none + ' · 2개 이상 ' + rcBad.multi + ')');
    ok(rcBad.badMismatch === 0, '[receipt] 표시된 wrong 인덱스 == 실제 계산이 틀린 줄 (불일치 ' + rcBad.badMismatch + ')');
    ok(rcBad.dupName === 0, '[receipt] 한 영수증 안 품목 이름 중복 0 (' + rcBad.dupName + ')');
    ok(rcBad.amountOdd === 0, '[receipt] 수량 2~5 · 단가 목록 내 · 금액>0 (' + rcBad.amountOdd + ')');
    ok(rcBad.smallDiff === 0, '[receipt] 틀린 금액은 정답과 100원 이상 차이 — 1초 컷 (' + rcBad.smallDiff + ')');
    ok(rcBad.totalLe0 === 0, '[receipt] 합계 > 0 (' + rcBad.totalLe0 + ')');
    ok(rcBad.wrongItem > 0 && rcBad.wrongTotal > 0, '[receipt] 품목 줄 오답(' + rcBad.wrongItem + ')·합계 줄 오답(' + rcBad.wrongTotal + ') 둘 다 등장');

    // ---------- C. 🕵️ 몽타주 수배: 1000회 랜덤 불변식 ----------
    var mgBad = { seeds: 0, rounds: 0, notSix: 0, dup: 0, notOne: 0, ansWrong: 0, thiefBare: 0, range: 0 };
    for (var mi = 0; mi < 1000; mi++) {
      var mseed = Math.floor(Math.random() * 1e9) + 1;
      var mdata = QS.m52MontageData(mseed);
      mgBad.seeds++;
      if (!ok(mdata.durMs === QS.MONTAGE_MS && mdata.rounds.length === QS.MONTAGE_ROUNDS, '[montage] 시드 ' + mseed + ' 라운드/시간 메타')) break;
      for (var mr = 0; mr < mdata.rounds.length; mr++) {
        var rd2 = mdata.rounds[mr];
        mgBad.rounds++;
        if (rd2.suspects.length !== 6) mgBad.notSix++;
        var u = {}, matchCnt = 0;
        for (var k = 0; k < rd2.suspects.length; k++) {
          var s = rd2.suspects[k];
          var key = QS.montageKey(s);
          if (u[key]) mgBad.dup++; u[key] = 1;
          if (!(s.h >= 0 && s.h <= 3 && s.g >= 0 && s.g <= 2 && s.b >= 0 && s.b <= 3)) mgBad.range++;
          if (QS.montageMatches(s, rd2.thief)) matchCnt++;
        }
        if (matchCnt !== 1) mgBad.notOne++;
        var ansSus = rd2.suspects[rd2.ans];
        if (!ansSus || !QS.montageMatches(ansSus, rd2.thief)) mgBad.ansWrong++;
        if (rd2.thief.h === 0 || rd2.thief.g === 0 || rd2.thief.b === 0) mgBad.thiefBare++;
        // 수배 특징 3가지 문구
        var words = QS.montageWords(rd2.thief);
        if (!words[0] || !words[1] || !words[2]) mgBad.range++;
      }
    }
    ok(mgBad.seeds === 1000 && mgBad.rounds === 1000 * QS.MONTAGE_ROUNDS, '[montage] 1000 시드 × ' + QS.MONTAGE_ROUNDS + '라운드 검사 (' + mgBad.rounds + '판)');
    ok(mgBad.notSix === 0, '[montage] 용의자 정확히 6명 (' + mgBad.notSix + ')');
    ok(mgBad.dup === 0, '[montage] 6명 조합 모두 다름 (' + mgBad.dup + ')');
    ok(mgBad.notOne === 0, '[montage] 수배 특징과 3가지 모두 같은 용의자는 정확히 1명 (' + mgBad.notOne + ')');
    ok(mgBad.ansWrong === 0, '[montage] 정답 인덱스(ans)가 그 용의자를 가리킴 (' + mgBad.ansWrong + ')');
    ok(mgBad.thiefBare === 0, '[montage] 수배 용의자는 모자·안경·가방을 모두 착용 (' + mgBad.thiefBare + ')');
    ok(mgBad.range === 0, '[montage] 특징 값 범위·문구 정상 (' + mgBad.range + ')');
    // SVG 생성기 — 모든 조합(4×3×4=48)이 유효한 SVG 를 만든다
    var svgBad = 0;
    for (var hh = 0; hh <= 3; hh++) for (var gg = 0; gg <= 2; gg++) for (var bb = 0; bb <= 3; bb++) {
      var svg = QS.montageSvg({ h: hh, g: gg, b: bb });
      if (svg.indexOf('<svg') !== 0 || svg.indexOf('</svg>') < 0 || svg.length < 300) svgBad++;
      if (bb > 0 && svg.indexOf('<rect') < 0) svgBad++;                 // 가방
      if (gg === 1 && svg.indexOf('r="9"') < 0) svgBad++;               // 동그란 안경
      if (gg === 2 && svg.indexOf('height="15"') < 0) svgBad++;         // 선글라스
      if (hh > 0 && svg.indexOf(QS.MONTAGE_HATS[hh].color) < 0) svgBad; // 모자 색
    }
    ok(svgBad === 0, '[montage] 48개 특징 조합 모두 유효한 SVG 생성 (' + svgBad + ')');

    // ---------- D. 💣 폭탄 단어 토스 ----------
    ok(QS.BOMB_TOPICS.length >= 30, '폭탄 단어 토스 주제 30개 이상 (실제 ' + QS.BOMB_TOPICS.length + ')');
    var tt = {}, topicBad = 0;
    QS.BOMB_TOPICS.forEach(function (x) { if (!x.t || !x.e || tt[x.t]) topicBad++; tt[x.t] = 1; });
    ok(topicBad === 0, '주제 문구·이모지 존재 및 중복 없음 (' + topicBad + ')');
    var mustHave = ['과일', '동물', '음식', '학용품', '스포츠', '연예인'];
    var missing = mustHave.filter(function (k) { return !tt[k]; });
    ok(missing.length === 0, '필수 주제 포함(과일·동물·음식·학용품·스포츠·연예인) — 누락 ' + JSON.stringify(missing));
    var hasLocal = QS.BOMB_TOPICS.some(function (x) { return x.t.indexOf('청주') >= 0; });
    ok(hasLocal, '청주/동네 주제 포함');
    var fuseBad = 0, lo = 1e9, hi = 0, uniqF = {};
    for (var n = 1; n <= 8; n++) {
      for (var t = 0; t < 300; t++) {
        var f = QS.bombFuseMs(n, Math.random);
        if (!(f >= 8000 && f <= 36000)) fuseBad++;
        if (f < lo) lo = f; if (f > hi) hi = f;
        uniqF[f] = 1;
      }
    }
    ok(fuseBad === 0, '심지 시간 8~36초 범위 (' + fuseBad + ')');
    ok(Object.keys(uniqF).length > 50, '심지 시간 랜덤 변동 (' + Object.keys(uniqF).length + '종, ' + lo + '~' + hi + 'ms)');
    var lo6 = 1e9, hi6 = 0, lo2 = 1e9, hi2 = 0;
    for (var q = 0; q < 500; q++) {
      var f6 = QS.bombFuseMs(6, Math.random); if (f6 < lo6) lo6 = f6; if (f6 > hi6) hi6 = f6;
      var f2 = QS.bombFuseMs(2, Math.random); if (f2 < lo2) lo2 = f2; if (f2 > hi2) hi2 = f2;
    }
    ok(lo6 >= 21000 && hi6 <= 33000, '6명 심지 21~33초 (' + lo6 + '~' + hi6 + ')');
    ok(lo2 >= 11000 && hi2 <= 19000, '2명 심지 11~19초 (' + lo2 + '~' + hi2 + ')');
    ok(QS.bombFuseMs(4, function () { return 0; }) === 16000 && QS.bombFuseMs(4, function () { return 1; }) === 26999, 'bombFuseMs 결정적 경계값 (4명 16000~26999)');

    return { pass: pass, fail: fails.length, failures: fails };
  }
  root.runV57LogicTests = run;
  if (typeof module !== 'undefined' && module.exports) module.exports = run;

  if (typeof module !== 'undefined' && require.main === module) {
    global.window = global;
    require('../js/shared.js');
    require('../js/game52.js');
    var r = run();
    console.log('v5.7 logic tests: ' + r.pass + ' pass, ' + r.fail + ' fail');
    r.failures.forEach(function (f) { console.log('  FAIL ' + f); });
    process.exit(r.fail ? 1 : 0);
  }
})(typeof window !== 'undefined' ? window : globalThis);
