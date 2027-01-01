/* 신영네 파티 v5.8 — 실기기 수정 5건 순수 로직 단위 테스트
 *
 *  실행 방법
 *   1) 브라우저(Playwright 등): shared.js · game52.js 를 로드한 페이지에서 runV58LogicTests(deck) 호출
 *      (deck 은 questions.json 전체 객체 — 없으면 덱 관련 검사만 건너뛴다)
 *   2) node:  node tests/v58_logic.js   (shared.js · game52.js 를 먼저 require, questions.json 은 자동 로드)
 *
 *  검증 항목
 *   A. 미니게임 18종 — 💣 폭탄 단어 토스가 목록·메타·로테이션·데이터 어디에도 없다
 *   B. ⚖️ 초고속 대소 비교 — 오답 감점 상수(−10) · 잠금 상수(300ms) · 문구고지 · 데이터 불변식(정답 0/1·동점 없음)
 *   C. 🔍 초고속 줌아웃 — 라운드 종류(kind)별 TV 문구가 따로 있고 옛 문구('무지개 포켓몬')가 없다
 *   D. 🎭 '가짜를 찾아라' — 사진 O/X(image 있는 ox) 문제만 존재, 글 O/X·4지선다는 다른 분야로 옮겨짐
 */
(function (root) {
  function run(deck) {
    var QS = root.QS;
    var pass = 0, fails = [];
    function ok(cond, msg) { if (cond) pass++; else fails.push(msg); return !!cond; }
    if (!QS || !QS.MINIGAME_IDS || !QS.m52CompareData) { return { pass: 0, fail: 1, failures: ['QS/game52.js 가 로드되지 않았어요'] }; }

    // ---------- A. 미니게임 18종 · 폭탄 단어 토스 완전 삭제 ----------
    ok(QS.MINIGAME_IDS.length === 18, '미니게임 18종 (실제 ' + QS.MINIGAME_IDS.length + ')');
    ok(QS.MINIGAME_IDS.indexOf('bombtoss') < 0, 'MINIGAME_IDS 에 bombtoss 없음');
    ok(!QS.MINIGAME_MAP.bombtoss, 'MINIGAME_MAP 에 bombtoss 없음');
    ok(QS.MINIGAME_IDS.indexOf('montage') >= 0 && QS.MINIGAME_IDS.indexOf('receipt') >= 0, 'v5.7 신규 2종(몽타주·영수증) 유지');
    ok((QS.MINI_ROT_IDS || []).length === 18 && QS.MINI_ROT_IDS.indexOf('bombtoss') < 0, '로테이션 풀 18종 · bombtoss 없음');
    ok((QS.M52_IDS || []).indexOf('bombtoss') < 0 && !QS.M52.bombtoss, 'M52 목록·메타에 bombtoss 없음');
    ok(typeof QS.BOMB_TOPICS === 'undefined' && typeof QS.bombFuseMs === 'undefined', 'BOMB_TOPICS · bombFuseMs 삭제됨');
    // (두더지 잡기의 '폭탄 −10'은 게임 규칙이라 정상 — 여기서는 미니게임 이름에 '폭탄'이 남았는지만 본다)
    var badTxt = QS.MINIGAMES.filter(function (m) { return /폭탄/.test(m.name || '') || /폭탄 단어/.test((m.sub || '') + (m.name || '')); });
    ok(badTxt.length === 0, '미니게임 이름·설명에 "폭탄 단어" 없음 (' + badTxt.map(function (m) { return m.id; }).join(',') + ')');
    var uniq = {}; QS.MINIGAME_IDS.forEach(function (x) { uniq[x] = 1; });
    ok(Object.keys(uniq).length === 18, '미니게임 id 중복 없음');
    ok(QS.MINIGAME_IDS.every(function (id) { var m = QS.MINIGAME_MAP[id] || {}; return !!(m.name && m.sub && m.icon && m.img && m.bonus); }), '18종 모두 메타(name·sub·icon·img·bonus) 완비');
    ok(QS.VERSION === 'v5.8', 'QS.VERSION === v5.8 (실제 ' + QS.VERSION + ')');

    // ---------- B. ⚖️ 초고속 대소 비교 — 오답 감점 ----------
    ok(QS.COMPARE_PENALTY === 10, '오답 감점 상수 10점 (실제 ' + QS.COMPARE_PENALTY + ')');
    ok(QS.COMPARE_LOCK_MS === 300, '오답 잠금 300ms (실제 ' + QS.COMPARE_LOCK_MS + ')');
    var cmpMeta = (QS.MINIGAME_MAP.compare || {});
    var cmpM52 = (QS.M52 && QS.M52.compare) || {};
    ok(/−10|10점/.test(cmpMeta.sub || '') && /10점/.test(cmpM52.sub || '') && /10점/.test(cmpM52.tvSub || ''), '대소 비교 안내 문구에 오답 감점 고지');
    var cmpBad = 0, cmpTie = 0;
    for (var ci = 0; ci < 200; ci++) {
      var cd = QS.m52CompareData(Math.floor(Math.random() * 1e9) + 1);
      if (cd.items.length !== QS.COMPARE_ITEMS || cd.durMs !== QS.COMPARE_DUR_MS) cmpBad++;
      for (var ii = 0; ii < cd.items.length; ii++) {
        var it = cd.items[ii];
        if (!it.l || !it.r || (it.a !== 0 && it.a !== 1)) cmpBad++;
        if (it.l === it.r) cmpTie++;
      }
    }
    ok(cmpBad === 0, '대소 비교 데이터 200시드 불변식(48문항·15초·정답 0/1) (' + cmpBad + ')');
    ok(cmpTie === 0, '두 수식이 같은 문제 없음 (' + cmpTie + ')');
    // 감점 계산: 점수는 0 아래로 내려가지 않는다
    var sc = 25, pen = Math.min(sc, QS.COMPARE_PENALTY); sc -= pen;
    ok(sc === 15 && Math.max(0, 5 - Math.min(5, QS.COMPARE_PENALTY)) === 0, '감점 후 점수는 0 미만으로 내려가지 않음');

    // ---------- C. 🔍 초고속 줌아웃 — 라운드 문구 ----------
    ok(typeof QS.zoomPrompt === 'function', 'QS.zoomPrompt 존재');
    var pObj = QS.zoomPrompt('object'), pPok = QS.zoomPrompt('pokemon');
    ok(!!pObj && !!pPok && pObj !== pPok, '라운드 종류별 문구가 서로 다름 (사물 "' + pObj + '" / 포켓몬 "' + pPok + '"');
    ok(pObj.indexOf('무지개') < 0 && pPok.indexOf('무지개') < 0, '옛 문구 "무지개 포켓몬"이 남아 있지 않음');
    ok(/무엇/.test(pObj) && /누구/.test(pPok), '사물은 무엇·포켓몬은 누구로 묻는다');

    // ---------- D. 🎭 '가짜를 찾아라' — 사진 O/X 전용 ----------
    if (deck && Array.isArray(deck.questions)) {
      var qs = deck.questions;
      var fake = qs.filter(function (q) { return q.category === '가짜를 찾아라'; });
      var noImg = fake.filter(function (q) { return !(q.type === 'ox' && q.image); });
      ok(fake.length === 32, "'가짜를 찾아라' = 사진 O/X 32문제 (실제 " + fake.length + ')');
      ok(noImg.length === 0, "'가짜를 찾아라'에 사진 없는 문제 0개 (실제 " + noImg.length + ')');
      var imgUniq = {}; fake.forEach(function (q) { imgUniq[q.image] = 1; });
      ok(Object.keys(imgUniq).length === fake.length, '가짜를 찾아라 사진 전부 서로 다른 파일 (' + Object.keys(imgUniq).length + ')');
      var ansOk = fake.every(function (q) {
        var fn = String(q.image).split('/').pop();
        var isReal = fn.indexOf('real_') === 0, isFake = fn.indexOf('fake_') === 0;
        return (isReal && q.answer === 0 && q.options[0] === '진짜') || (isFake && q.answer === 1 && q.options[1] === '가짜');
      });
      ok(ansOk, 'real_* 사진 → 정답 진짜(0) · fake_* 사진 → 정답 가짜(1)');
      var realN = fake.filter(function (q) { return q.answer === 0; }).length;
      ok(realN === 18 && fake.length - realN === 14, '진짜 18 · 가짜 14 균형 (진짜 ' + realN + ')');
      var catSet = {}; qs.forEach(function (q) { catSet[q.category] = 1; });
      ok(deck.categories.every(function (c) { return catSet[c]; }), '20개 분야 모두 문제 보유');
      ok(qs.length === 2079 && deck.categories.length === 20, '전체 2,079문제 · 20분야 유지 (실제 ' + qs.length + ' · ' + deck.categories.length + ')');
      ok(qs.filter(function (q) { return q.category === '상식'; }).length === 188, "'글 O/X·4지선다 88문제'는 상식 분야로 이동 (상식 " + qs.filter(function (q) { return q.category === '상식'; }).length + ')');
    }

    return { pass: pass, fail: fails.length, failures: fails };
  }
  root.runV58LogicTests = run;
  if (typeof module !== 'undefined' && module.exports) module.exports = run;

  if (typeof module !== 'undefined' && require.main === module) {
    global.window = global;
    require('../js/shared.js');
    require('../js/game52.js');
    var deck = null;
    try { deck = require('../questions.json'); } catch (e) {}
    var r = run(deck);
    console.log('v5.8 logic tests: ' + r.pass + ' pass, ' + r.fail + ' fail');
    r.failures.forEach(function (f) { console.log('  FAIL ' + f); });
    process.exit(r.fail ? 1 : 0);
  }
})(typeof window !== 'undefined' ? window : globalThis);
