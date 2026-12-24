/* 우리집 퀴즈쇼 - 랜딩 스크립트 */
(function () {
  'use strict';
  function $(s) { return document.querySelector(s); }
  var toggle = $('#joinToggle'), panel = $('#codePanel'), input = $('#codeInput'), go = $('#codeGo'), msg = $('#codeMsg');
  if (!toggle || !panel) return;

  toggle.addEventListener('click', function () {
    panel.classList.toggle('hidden');
    var open = !panel.classList.contains('hidden');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) input.focus();
  });

  input.addEventListener('input', function () {
    input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    msg.textContent = '';
  });

  function submit() {
    var code = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length !== 6) {
      msg.textContent = '6자리 방 코드를 입력해 주세요.';
      input.focus();
      return;
    }
    location.href = 'play.html?room=' + code;
  }

  go.addEventListener('click', submit);
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
})();
