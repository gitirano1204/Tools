/**
 * ══════════════════════════════════════════════════════════════
 *  우리집 냉장고 게시판 · 가족 4명 실시간 동기화 서버
 *  (Google Apps Script + Google Sheets)
 * ══════════════════════════════════════════════════════════════
 *
 *  ▣ 이 파일이 하는 일
 *    · 냉장고 보드 웹앱(family-board.html)과 구글 시트 사이에서
 *      데이터를 JSON으로 주고받는 아주 작은 서버예요.
 *    · GET  : 저장된 보드 데이터를 돌려줘요. (가족 폰이 30초마다 확인)
 *    · POST : 폰에서 고친 내용을 시트에 저장해요.
 *    · 브라우저 CORS 오류를 피하려고 폰은 Content-Type: text/plain 으로
 *      JSON 문자열을 보내고, 여기서는 항상 JSON으로 답해요.
 *      (구형 사파리를 위해 ?callback=... 으로 부르면 JSONP로도 답해요.)
 *
 *  ▣ 처음 한 번만 (약 1분)
 *    1. 구글 드라이브 → 새로 만들기 → Google 스프레드시트 (이름 예: 냉장고 게시판)
 *    2. 그 시트에서 [확장 프로그램] → [Apps Script]
 *    3. 편집창의 기본 코드를 모두 지우고, 이 파일 내용을 전부 붙여넣기 → 💾 저장
 *       (함수 목록에 setup 이 보이면 성공)
 *    4. 오른쪽 위 [배포] → [새 배포]
 *       · 유형 선택: 웹 앱
 *       · 설명: 냉장고 보드 v1
 *       · 다음 사용자로 실행: 나
 *       · 액세스 권한: 모든 사용자        ← 가족이 구글 로그인 없이 쓰려면 꼭!
 *       → [배포] → 권한 승인 → 나온 웹 앱 URL 복사 (/exec 로 끝나요)
 *    5. 냉장고 보드 웹앱 → ⚙️ 설정 → 주소 붙여넣고 [저장하고 연결]
 *    6. 설정의 [링크 복사]로 나온 링크를 가족에게 카톡으로 보내면 끝!
 *
 *  ▣ 알아두세요
 *    · 웹 앱 주소를 아는 사람은 누구나 읽고 쓸 수 있어요. 가족에게만 보내 주세요.
 *    · 시트의 'DATA' 탭은 앱이 자동으로 관리해요. 직접 고치지 마세요.
 *      (혹시 잘못돼도 파일 → 버전 기록에서 언제든 되돌릴 수 있어요.)
 *    · 코드를 고친 뒤에는 [배포] → [배포 관리] → ✏️ → 버전 '새 버전'으로 다시 배포해야 반영돼요.
 * ══════════════════════════════════════════════════════════════
 */

var SHEET_NAME = 'DATA';   // 데이터를 담는 시트 이름
var CHUNK = 40000;         // 셀 하나에 넣을 수 있는 글자 수(50,000)보다 조금 작게
var VERSION = '1.1';

/* ─────────────────────────────────────────────
   웹 앱 진입점
   ───────────────────────────────────────────── */
function doGet(e) {
  var params = (e && e.parameter) || {};
  var callback = params.callback;
  try {
    if (params.action === 'ping') {
      return respond_({ ok: true, ping: true, server: 'family-board', version: VERSION }, callback);
    }
    var state = readState_();
    return respond_({ ok: true, state: state, updatedAt: state.updatedAt || 0 }, callback);
  } catch (err) {
    return respond_({ ok: false, error: String(err && err.message ? err.message : err) }, callback);
  }
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) || '{}';
    var body = JSON.parse(raw);
    var state = body.state || body;
    if (!state || typeof state !== 'object' || !Array.isArray(state.events)) {
      throw new Error('보드 데이터 형식이 올바르지 않아요');
    }
    state.updatedAt = Date.now();

    var lock = LockService.getScriptLock();
    lock.waitLock(20000);          // 가족이 동시에 저장해도 하나씩 차례로
    try {
      writeState_(state);
    } finally {
      lock.releaseLock();
    }
    return respond_({ ok: true, updatedAt: state.updatedAt });
  } catch (err) {
    return respond_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

/* ─────────────────────────────────────────────
   응답 만들기 (JSON / JSONP)
   ───────────────────────────────────────────── */
function respond_(obj, callback) {
  if (callback) {
    return ContentService
      .createTextOutput(String(callback) + '(' + JSON.stringify(obj) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ─────────────────────────────────────────────
   시트 읽기 / 쓰기
   ───────────────────────────────────────────── */
function emptyState_() {
  return { v: 1, events: [], requests: [], notes: [], notices: [], todos: [], tomb: {}, updatedAt: 0 };
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) {
    throw new Error('스프레드시트에 묶인 스크립트가 아니에요. 시트에서 [확장 프로그램 → Apps Script]로 열어 주세요.');
  }
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.getRange('C1').setValue('← 이 탭은 냉장고 게시판 앱이 자동으로 관리해요. 직접 고치지 마세요.');
  }
  return sh;
}

function readState_() {
  var sh = getSheet_();
  var last = sh.getLastRow();
  if (last < 1) return emptyState_();
  var values = sh.getRange(1, 1, last, 1).getValues();
  var json = '';
  for (var i = 0; i < values.length; i++) json += String(values[i][0] || '');
  if (!json || !json.replace(/\s/g, '')) return emptyState_();
  var parsed = JSON.parse(json);
  return normalize_(parsed);
}

function writeState_(state) {
  var sh = getSheet_();
  var json = JSON.stringify(state);
  var chunks = [];
  for (var i = 0; i < json.length; i += CHUNK) chunks.push([json.slice(i, i + CHUNK)]);
  if (!chunks.length) chunks.push(['']);

  sh.clearContents();
  sh.getRange(1, 1, chunks.length, 1).setValues(chunks);
  sh.getRange(1, 2).setValue(new Date());
  sh.getRange('C1').setValue('← 이 탭은 냉장고 게시판 앱이 자동으로 관리해요. 직접 고치지 마세요.');
}

function normalize_(s) {
  var out = emptyState_();
  if (!s || typeof s !== 'object') return out;
  ['events', 'requests', 'notes', 'notices', 'todos'].forEach(function (k) {
    if (Array.isArray(s[k])) out[k] = s[k];
  });
  if (s.tomb && typeof s.tomb === 'object') out.tomb = s.tomb;
  out.updatedAt = Number(s.updatedAt) || 0;
  return out;
}

/* ─────────────────────────────────────────────
   편의 메뉴 · 점검용 함수 (직접 실행해도 돼요)
   ───────────────────────────────────────────── */
function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('냉장고 게시판')
      .addItem('웹앱 주소 확인', 'showWebAppUrl')
      .addItem('저장된 데이터 요약', 'showSummary')
      .addItem('처음 설정(빈 DATA 탭 만들기)', 'setup')
      .addToUi();
  } catch (e) { /* 시트 밖에서 실행하면 메뉴는 없어도 괜찮아요 */ }
}

function setup() {
  var sh = getSheet_();
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1).setValue('');
    sh.getRange('C1').setValue('← 이 탭은 냉장고 게시판 앱이 자동으로 관리해요. 직접 고치지 마세요.');
  }
  var url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) {}
  Logger.log('DATA 탭 준비 완료. 웹 앱 주소: ' + (url || '(아직 배포 전 — 배포 → 새 배포에서 웹 앱으로 만들어 주세요)'));
  return true;
}

function showWebAppUrl() {
  var url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) {}
  var msg = url
    ? '이 주소를 냉장고 보드 웹앱 설정에 붙여넣으세요:\n\n' + url
    : '아직 웹 앱으로 배포되지 않았어요.\n[배포] → [새 배포] → 유형: 웹 앱 으로 만들어 주세요.';
  try { SpreadsheetApp.getUi().alert('냉장고 게시판', msg, SpreadsheetApp.getUi().ButtonSet.OK); }
  catch (e) { Logger.log(msg); }
}

function showSummary() {
  var s = readState_();
  var todoCount = 0, shopCount = 0;
  (s.todos || []).forEach(function (t) { if (t.kind === 'shop') shopCount++; else todoCount++; });
  var msg = '일정 ' + s.events.length + '개 · 요청 ' + s.requests.length +
    '개 · 전달 ' + s.notes.length + '개 · 공지 ' + s.notices.length + '개 · 할 일 ' + todoCount +
    '개 · 장보기 ' + shopCount + '개\n' +
    '마지막 저장: ' + (s.updatedAt ? new Date(s.updatedAt).toLocaleString('ko-KR') : '아직 없음');
  try { SpreadsheetApp.getUi().alert('저장된 데이터', msg, SpreadsheetApp.getUi().ButtonSet.OK); }
  catch (e) { Logger.log(msg); }
}
