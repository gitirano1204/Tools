/* 우리집 퀴즈쇼 - 공용 유틸 (host / player / landing 공통) */
(function () {
  'use strict';
  var QS = {};

  QS.LETTERS = ['A', 'B', 'C', 'D'];
  QS.ID_PREFIX = 'pikl-quiz-';
  QS.CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 0/O/1/I 제외
  QS.AVATARS = ['🦊', '🐼', '🐯', '🐸', '🐵', '🐰', '🦁', '🐨', '🐧', '🐙', '🦄', '🐶'];

  QS.BASE_SCORE = 500;    // 정답 기본점
  QS.SPEED_BONUS = 500;   // 속도 가산점 최대
  QS.FREEZE_MS = 3000;    // 얼리기 3초
  QS.FOG_MS = 4000;       // 안개 가리기 4초
  QS.AUTO_NEXT_MS = 5000; // 정답 공개 후 자동 전환
  QS.DEFAULT_LIMIT_MS = 20000;
  QS.MAX_PLAYERS = 12;

  // 정답이면 기본 500 + 남은 시간 비율 × 500 (최대 1,000). 오답은 0.
  QS.calcScore = function (correct, elapsedMs, limitMs) {
    if (!correct) return 0;
    var ratio = 1 - elapsedMs / limitMs;
    if (ratio < 0) ratio = 0;
    if (ratio > 1) ratio = 1;
    return QS.BASE_SCORE + Math.round(QS.SPEED_BONUS * ratio);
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
      '<span class="rav">' + QS.esc(p.avatar) + '</span>' +
      '<span class="rnick">' + QS.esc(p.nick) + (isMe ? ' <em>나</em>' : '') + '</span>' +
      '<span class="rscore">' + QS.fmt(p.score) + '</span>' +
      '</li>';
  };

  window.QS = QS;
})();
