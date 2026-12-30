/* 멜론 뮤직 · YouTube — 개인용 뮤직 플레이어 */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const ICON_PATHS = {
    play: 'M8 5v14l11-7z',
    pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
    skip_next: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z',
    skip_previous: 'M6 6h2v12H6zm3.5 6l8.5 6V6z',
    shuffle: 'M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
    repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
    repeat_one: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z',
    favorite: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
    favorite_border: 'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z',
    search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    queue_music: 'M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z',
    refresh: 'M17.65 6.35A7.96 7.96 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
    close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    keyboard_arrow_down: 'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z',
    file_download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
    file_upload: 'M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z',
    arrow_upward: 'M4 12l1.41 1.41L11 7.83V20h2V7.83l5.58 5.59L20 12l-8-8-8 8z',
    arrow_downward: 'M20 12l-1.41-1.41L13 16.17V4h-2v12.17l-5.58-5.59L4 12l8 8 8-8z',
    music_note: 'M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z',
    more_vert: 'M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
    expand_more: 'M16.59 8.59L12 13.17 7.41 8.59 6 10l6 6 6-6z',
    expand_less: 'M12 8l-6 6 1.41 1.41L12 10.83l4.59 4.58L18 14z',
    arrow_back: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
  };
  const icon = (name) => `<svg class="svg" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON_PATHS[name] || ''}"/></svg>`;

  const PLACEHOLDER_ART = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#1f1f23"/><g fill="#00cd3c" transform="translate(20 20) scale(3.4)"><path d="' + ICON_PATHS.music_note + '"/></g></svg>'
  );

  const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = {
    playlist: 'melonyt.playlist.v1',
    shuffle: 'melonyt.shuffle.v1',
    repeat: 'melonyt.repeat.v1',
    recent: 'melonyt.recent.v1',
  };
  const PIPED_INSTANCES = ['https://api.piped.private.coffee', 'https://pipedapi.ducks.party'];

  const ytThumb = (id) => (id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : PLACEHOLDER_ART);
  const fmtTime = (sec) => {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const s = Math.floor(sec % 60);
    const m = Math.floor(sec / 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };
  const readLS = (key, fallback) => {
    try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
  };
  const writeLS = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* 저장 공간 부족/시크릿 모드 */ } };

  // ------------------------------------------------------------------ 상태
  const state = {
    data: null,
    charts: [],
    chartCache: new Map(),
    songs: [],
    genre: 'ALL',
    filterList: [],
    chartsExpanded: false,
    chartLoading: false,
    playlist: [],
    queue: [],
    index: -1,
    current: null,
    playing: false,
    shuffle: false,
    repeat: 'off',
    fsOpen: false,
    queueOpen: false,
    seekDragging: false,
    player: null,
    playerReady: false,
    pendingPlay: null,
    playToken: 0,
    errorStreak: 0,
    tab: 'chart',
    recent: [],
    recommend: null,
    recLoading: false,
    recError: false,
    recView: null,
    weatherPick: null,
    weather: null,
    actionTarget: null,
  };

  const searchState = {
    seq: 0,
    query: '',
    loading: false,
    remote: null,
    remoteError: false,
    idCard: null,
    localChart: [],
    localLib: [],
    groups: { remote: [], chart: [], lib: [] },
  };
  let preferredPiped = 0;
  let toastTimer = 0;

  // ------------------------------------------------------------------ 유틸
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }

  function inPlaylist(videoId) {
    return !!videoId && state.playlist.some((p) => p.videoId === videoId);
  }

  function trackFromSong(s, source) {
    return {
      videoId: s.videoId || '',
      title: s.title,
      artist: s.artist || '',
      art: s.albumArt || ytThumb(s.videoId),
      album: s.album || '',
      source: source || '멜론 TOP100',
    };
  }

  function trackFromPlaylistItem(p) {
    return {
      videoId: p.videoId,
      title: p.title || 'YouTube 영상',
      artist: p.artist || '',
      art: p.art || ytThumb(p.videoId),
      source: '보관함',
    };
  }

  function bigArt(url) {
    if (!url) return PLACEHOLDER_ART;
    return url.includes('cdnimg.melon.co.kr') ? url.replace(/\/resize\/\d+\//, '/resize/500/') : url;
  }

  function setImg(el, src, vid) {
    const next = src || PLACEHOLDER_ART;
    if (el.dataset.curSrc === next) return;
    el.dataset.curSrc = next;
    el.dataset.fb = '0';
    el.dataset.vid = vid || '';
    el.src = next;
  }

  // 이미지 로드 실패 시: 멜론 앨범커버 → YouTube 썸네일 → 기본 이미지
  document.addEventListener('error', (e) => {
    const el = e.target;
    if (!el || el.tagName !== 'IMG') return;
    const step = el.dataset.fb || '0';
    const vid = el.dataset.vid;
    if (step === '0') {
      el.dataset.fb = '1';
      el.dataset.curSrc = vid ? ytThumb(vid) : PLACEHOLDER_ART;
      el.src = el.dataset.curSrc;
    } else if (step === '1') {
      el.dataset.fb = '2';
      el.dataset.curSrc = PLACEHOLDER_ART;
      el.src = PLACEHOLDER_ART;
    }
  }, true);

  // ------------------------------------------------------------------ 데이터 로드
  function kstParts(d) {
    const out = {};
    try {
      new Intl.DateTimeFormat('ko-KR', {
        timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric',
        hour: 'numeric', minute: '2-digit', hour12: true,
      }).formatToParts(d).forEach((p) => { out[p.type] = p.value; });
    } catch (e) { /* Intl 미지원 */ }
    return out;
  }

  function ymdOf(dateStr) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(dateStr || ''));
    if (!m) return '';
    return `${m[1]}.${String(m[2]).padStart(2, '0')}.${String(m[3]).padStart(2, '0')}`;
  }

  function currentChart() { return state.chartCache.get(state.genre) || null; }
  function currentChartMeta() { return state.charts.find((c) => c.id === state.genre) || null; }

  function allChartSongs() {
    const seen = new Set();
    const out = [];
    state.chartCache.forEach((chart) => {
      (chart.songs || []).forEach((s) => {
        if (seen.has(s.songId)) return;
        seen.add(s.songId);
        out.push(s);
      });
    });
    return out;
  }

  function updateChartMeta() {
    const chart = currentChart();
    const meta = currentChartMeta();
    const name = meta ? meta.name : '전체';
    const isAll = !meta || meta.id === 'ALL';
    if (!chart) {
      $('#chartSub').textContent = isAll ? '멜론 전체 TOP100' : `멜론 ${name} TOP100`;
      $('#chartDate').textContent = '';
      return;
    }
    const ymd = ymdOf(chart.date) || ymdOf(chart.updatedAt);
    $('#chartSub').textContent = isAll
      ? `멜론 전체 TOP100 · ${ymd} 기준`
      : `멜론 ${name} TOP100 · ${ymd} 기준`;
    const d = new Date(chart.updatedAt || chart.date);
    if (!isNaN(d.getTime())) {
      const p = kstParts(d);
      $('#chartUpdated').textContent = `${p.month}월 ${p.day}일 ${p.dayPeriod || ''} ${p.hour}:${p.minute} 업데이트`.replace(/\s+/g, ' ').trim();
    } else {
      $('#chartUpdated').textContent = '멜론 차트';
    }
    $('#chartDate').textContent = ymd ? `${ymd} 기준` : '';
  }

  function fallbackManifest() {
    return [{ id: 'ALL', name: '전체', file: 'melon-top100.json', count: 100, date: '' }];
  }

  async function loadManifest(bust) {
    try {
      const res = await fetch('data/genres.json' + (bust ? '?t=' + Date.now() : ''), { cache: bust ? 'no-store' : 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data || !Array.isArray(data.genres) || !data.genres.length) throw new Error('bad manifest');
      state.charts = data.genres;
    } catch (err) {
      if (!state.charts.length) state.charts = fallbackManifest();
    }
    if (!state.charts.some((c) => c.id === state.genre)) state.genre = state.charts[0].id;
    renderChips();
  }

  async function fetchChart(id, bust) {
    const meta = state.charts.find((c) => c.id === id) || state.charts[0];
    if (!meta) throw new Error('no chart meta');
    const res = await fetch('data/' + meta.file + (bust ? '?t=' + Date.now() : ''), { cache: bust ? 'no-store' : 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data || !Array.isArray(data.songs) || !data.songs.length) throw new Error('empty chart');
    const chart = {
      id: meta.id,
      name: meta.name,
      date: data.date || meta.date || '',
      updatedAt: data.updatedAt || '',
      songs: data.songs.map((s, i) => ({ ...s, rank: s.rank || i + 1 })),
      matched: data.matched != null ? data.matched : data.songs.filter((s) => s.videoId).length,
    };
    state.chartCache.set(meta.id, chart);
    return chart;
  }

  function applyChart() {
    const chart = currentChart();
    state.songs = chart ? chart.songs : [];
    state.filterList = state.songs.slice();
    updateChartMeta();
    renderChart();
    refreshHeartsEverywhere();
  }

  function renderChartLoading() {
    $('#chartCount').textContent = '';
    $('#chartDate').textContent = '';
    $('#chartList').innerHTML = '<div class="chart-loading"><span class="spinner"></span>차트를 불러오는 중…</div>';
  }

  let chartReqSeq = 0;
  async function selectGenre(id) {
    if (id === state.genre && currentChart()) { renderChips(); return; }
    state.genre = id;
    renderChips();
    scrollActiveChipIntoView();
    $('#chartError').classList.add('hidden');
    if (state.chartCache.has(id)) {
      applyChart();
      return;
    }
    const seq = ++chartReqSeq;
    state.chartLoading = true;
    renderChartLoading();
    updateChartMeta();
    try {
      await fetchChart(id, false);
      if (seq !== chartReqSeq) return;
      applyChart();
    } catch (err) {
      if (seq !== chartReqSeq) return;
      state.songs = [];
      state.filterList = [];
      $('#chartList').innerHTML = '';
      $('#chartCount').textContent = '0곡';
      const nm = (currentChartMeta() || {}).name || '';
      const p = $('#chartError').querySelector('p');
      if (p) p.textContent = '‘' + nm + '’ 차트를 불러오지 못했어요. 네트워크를 확인하고 다시 시도해 주세요.';
      $('#chartError').classList.remove('hidden');
      toast('장르 차트를 불러오지 못했어요');
    } finally {
      if (seq === chartReqSeq) state.chartLoading = false;
    }
  }

  async function refreshData() {
    const btn = $('#refreshBtn');
    if (btn.disabled) return;
    btn.classList.add('loading');
    btn.disabled = true;
    try {
      await loadManifest(true);
      state.chartCache.clear();
      await fetchChart(state.genre, true);
      $('#chartError').classList.add('hidden');
      applyChart();
      state.recView = null;
      toast('최신 차트로 새로고침했어요');
    } catch (err) {
      toast('차트를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
      if (!state.filterList.length) {
        $('#chartList').innerHTML = '';
        $('#chartError').classList.remove('hidden');
      } else {
        applyChart();
      }
    } finally {
      btn.classList.remove('loading');
      btn.disabled = false;
    }
  }

  // ------------------------------------------------------------------ 차트 (공식 장르별 TOP100)
  function renderChips() {
    $('#genreChips').innerHTML = state.charts.map((c) => {
      const chart = state.chartCache.get(c.id);
      const count = chart ? chart.songs.length : (c.count || 100);
      const on = c.id === state.genre;
      return `<button class="chip ${on ? 'active' : ''}" type="button" role="tab" aria-selected="${on}" data-id="${esc(c.id)}">${esc(c.name)} <b>${count}</b></button>`;
    }).join('');
    const row = $('#chipsRow');
    if (row) row.classList.toggle('expanded', !!state.chartsExpanded);
    const label = $('#genreToggleLabel');
    if (label) label.textContent = state.chartsExpanded ? '접기' : '전체보기';
    const ico = $('#genreToggleIco');
    if (ico) ico.innerHTML = icon(state.chartsExpanded ? 'expand_less' : 'expand_more');
    const tg = $('#genreToggle');
    if (tg) {
      tg.setAttribute('aria-expanded', state.chartsExpanded ? 'true' : 'false');
      tg.setAttribute('aria-label', state.chartsExpanded ? '장르 접기' : '장르 전체보기');
      tg.classList.toggle('active', !!state.chartsExpanded);
    }
  }

  function scrollActiveChipIntoView() {
    const box = $('#genreChips');
    const chip = box && box.querySelector('.chip.active');
    if (!box || !chip) return;
    if (state.chartsExpanded) {
      try { chip.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* noop */ }
      return;
    }
    const target = Math.max(0, chip.offsetLeft - Math.max(0, (box.clientWidth - chip.offsetWidth) / 2));
    box.scrollLeft = target;
  }

  function toggleChipsExpanded() {
    state.chartsExpanded = !state.chartsExpanded;
    renderChips();
    requestAnimationFrame(scrollActiveChipIntoView);
  }

  function chartRowHTML(s, idx) {
    return `
      <div class="song-row" data-idx="${idx}" data-vid="${esc(s.videoId || '')}" role="button" tabindex="0" aria-label="${esc(s.title)} ${esc(s.artist)}">
        <span class="rank ${s.rank <= 3 ? 'top' : ''}" data-rank="${s.rank}">${s.rank}</span>
        <img class="art" loading="lazy" decoding="async" alt="" referrerpolicy="no-referrer" data-vid="${esc(s.videoId || '')}" src="${esc(s.albumArt || ytThumb(s.videoId))}">
        <div class="meta">
          <div class="title">${esc(s.title)}</div>
          <div class="artist">${esc(s.artist)}</div>
        </div>
        <button class="row-btn play" type="button" data-act="play" aria-label="재생">${icon('play')}</button>
        <button class="row-btn more" type="button" data-act="more" aria-label="더보기">${icon('more_vert')}</button>
      </div>`;
  }

  function renderChart() {
    const wrap = $('#chartList');
    const list = state.filterList;
    const chart = currentChart();
    $('#chartCount').textContent = list.length + '곡';
    $('#chartDate').textContent = chart && chart.date ? ymdOf(chart.date) + ' 기준' : '';
    if (!list.length) {
      wrap.innerHTML = '<div class="empty">이 차트의 곡이 없어요.</div>';
      return;
    }
    wrap.innerHTML = list.map(chartRowHTML).join('');
    updatePlayingHighlights();
  }

  function chartTracks() {
    const meta = currentChartMeta();
    const label = meta && meta.id !== 'ALL' ? `멜론 ${meta.name} TOP100` : '멜론 전체 TOP100';
    return state.filterList.map((s) => trackFromSong(s, label));
  }

  // ------------------------------------------------------------------ 보관함
  function savePlaylist() { writeLS(LS.playlist, state.playlist); }

  function loadPlaylist() {
    const raw = readLS(LS.playlist, []);
    if (!Array.isArray(raw)) return [];
    return raw.filter((p) => p && typeof p.videoId === 'string').map((p) => ({
      videoId: p.videoId,
      title: p.title || 'YouTube 영상',
      artist: p.artist || '',
      art: p.art || ytThumb(p.videoId),
      addedAt: p.addedAt || Date.now(),
    }));
  }

  function togglePlaylist(track) {
    if (!track || !track.videoId) { toast('보관함에 담을 수 없는 곡이에요'); return; }
    const i = state.playlist.findIndex((p) => p.videoId === track.videoId);
    if (i >= 0) {
      state.playlist.splice(i, 1);
      toast('보관함에서 뺐어요');
    } else {
      state.playlist.push({ videoId: track.videoId, title: track.title, artist: track.artist || '', art: track.art || ytThumb(track.videoId), addedAt: Date.now() });
      toast('보관함에 담았어요');
    }
    savePlaylist();
    renderLibrary();
    refreshHeartsEverywhere();
    renderNowPlaying();
  }

  function refreshHeartsEverywhere() {
    $$('.heart-btn[data-vid]').forEach((btn) => {
      const on = inPlaylist(btn.dataset.vid);
      btn.classList.toggle('on', on);
      btn.innerHTML = icon(on ? 'favorite' : 'favorite_border');
    });
    if (state.current) {
      const on = inPlaylist(state.current.videoId);
      const heart = $('#fsHeart');
      heart.classList.toggle('on', on);
      heart.innerHTML = icon(on ? 'favorite' : 'favorite_border');
      heart.setAttribute('aria-label', on ? '보관함에서 빼기' : '보관함에 추가');
    }
  }

  function renderLibrary() {
    const p = state.playlist;
    $('#libSub').textContent = `내 플레이리스트 · ${p.length}곡`;
    $('#libEmpty').classList.toggle('hidden', p.length > 0);
    $('#libList').innerHTML = p.map((it, i) => `
      <div class="song-row ${state.current && state.current.videoId === it.videoId ? 'playing' : ''}" data-idx="${i}" data-vid="${esc(it.videoId)}" role="button" tabindex="0">
        <span class="rank sel">${i + 1}</span>
        <img class="art" loading="lazy" alt="" data-vid="${esc(it.videoId)}" src="${esc(it.art || ytThumb(it.videoId))}">
        <div class="meta">
          <div class="title">${esc(it.title)}</div>
          <div class="artist">${esc(it.artist || '')}</div>
        </div>
        <div class="row-actions">
          <button type="button" data-act="up" aria-label="위로 이동" ${i === 0 ? 'disabled' : ''}>${icon('arrow_upward')}</button>
          <button type="button" data-act="down" aria-label="아래로 이동" ${i === p.length - 1 ? 'disabled' : ''}>${icon('arrow_downward')}</button>
          <button type="button" data-act="remove" aria-label="보관함에서 빼기">${icon('close')}</button>
        </div>
      </div>`).join('');
  }

  function exportPlaylist() {
    if (!state.playlist.length) { toast('내보낼 곡이 없어요. 차트에서 하트를 눌러 담아 보세요.'); return; }
    const payload = { app: 'melon-yt-music', version: 1, exportedAt: new Date().toISOString(), playlist: state.playlist };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const d = new Date();
    const name = `melon-yt-playlist-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast(`보관함 ${state.playlist.length}곡을 JSON 파일로 내보냈어요`);
  }

  async function importPlaylistFile(file) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const arr = Array.isArray(data) ? data : (data && Array.isArray(data.playlist) ? data.playlist : null);
      if (!arr) throw new Error('bad format');
      let added = 0, dup = 0, bad = 0;
      arr.forEach((it) => {
        const vid = String((it && it.videoId) || '').trim();
        if (!/^[\w-]{11}$/.test(vid)) { bad++; return; }
        if (state.playlist.some((p) => p.videoId === vid)) { dup++; return; }
        state.playlist.push({
          videoId: vid,
          title: String((it && it.title) || 'YouTube 영상'),
          artist: String((it && it.artist) || ''),
          art: (it && it.art) || ytThumb(vid),
          addedAt: Date.now(),
        });
        added++;
      });
      savePlaylist();
      renderLibrary();
      refreshHeartsEverywhere();
      renderNowPlaying();
      toast(`보관함에 ${added}곡을 추가했어요${dup ? ` (중복 ${dup}곡 제외)` : ''}${bad ? ` · 잘못된 항목 ${bad}개 무시` : ''}`);
    } catch (err) {
      toast('불러오기 실패: 올바른 보관함 JSON 파일이 아니에요');
    }
  }

  // ------------------------------------------------------------------ YouTube 플레이어
  function loadYouTubeApi() {
    if (window.YT && window.YT.Player) { onYouTubeIframeAPIReady(); return; }
    window.onYouTubeIframeAPIReady = onYouTubeIframeAPIReady;
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = () => toast('YouTube 플레이어를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.');
    document.head.appendChild(tag);
  }

  function onYouTubeIframeAPIReady() {
    if (state.player || !window.YT || !window.YT.Player) return;
    state.player = new YT.Player('yt-player', {
      width: '100%',
      height: '100%',
      playerVars: {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        playsinline: 1,
        modestbranding: 1,
        rel: 0,
        iv_load_policy: 3,
        enablejsapi: 1,
        origin: window.location.origin,
      },
      events: { onReady: handlePlayerReady, onStateChange: handleYTState, onError: handleYTError },
    });
  }

  /**
   * 2026-12-31 무음 버그 수정: 연속 재생(loadVideoById) 중 YouTube IFrame이 PLAYING 상태지만
   * 음소거/볼륨 0으로 시작하면 시간만 흐르고 소리가 안 난다. 재생 관련 시점마다 강제로 해제한다.
   */
  function ensureAudioOn() {
    const p = state.player;
    if (!p || !state.playerReady) return;
    try {
      const muted = typeof p.isMuted === 'function' ? p.isMuted() : true;
      if (muted) p.unMute();
    } catch (e) { /* noop */ }
    try {
      const vol = typeof p.getVolume === 'function' ? p.getVolume() : 0;
      if (vol < 100) p.setVolume(100);
    } catch (e) { /* noop */ }
  }

  function handlePlayerReady() {
    state.playerReady = true;
    ensureAudioOn();
    const fn = state.pendingPlay;
    state.pendingPlay = null;
    if (fn) fn();
    syncPlayerBox();
  }

  function handleYTState(e) {
    const YT = window.YT;
    if (!YT) return;
    switch (e.data) {
      case YT.PlayerState.PLAYING:
        state.playing = true;
        state.errorStreak = 0;
        ensureAudioOn();
        updatePlayButtons();
        updatePlayingHighlights();
        break;
      case YT.PlayerState.PAUSED:
        state.playing = false;
        updatePlayButtons();
        updatePlayingHighlights();
        break;
      case YT.PlayerState.ENDED:
        handleEnded();
        break;
      default:
        break;
    }
  }

  function handleEnded() {
    state.playing = false;
    updatePlayButtons();
    if (state.repeat === 'one') { replayCurrent(); return; }
    advance(1, true);
  }

  function handleYTError(e) {
    const msgs = {
      2: '잘못된 영상 주소예요',
      5: '재생할 수 없는 영상이에요',
      100: '삭제되었거나 비공개된 영상이에요',
      101: '이 영상은 외부 사이트 재생이 막혀 있어요',
      150: '이 영상은 외부 사이트 재생이 막혀 있어요',
    };
    state.playing = false;
    updatePlayButtons();
    state.errorStreak = (state.errorStreak || 0) + 1;
    if (state.errorStreak > state.queue.length) {
      stopAtEnd();
      toast('재생할 수 있는 곡이 없어 멈췄어요');
      return;
    }
    toast(`${msgs[e.data] || '재생 오류'} — 다음 곡으로 넘어갈게요`);
    const tok = state.playToken;
    setTimeout(() => {
      if (state.playToken === tok && !state.playing) advance(1, true);
    }, 700);
  }

  function startPlayWhenReady(videoId) {
    const doPlay = () => {
      try {
        state.player.loadVideoById({ videoId });
        ensureAudioOn();
      } catch (err) {
        toast('재생을 시작하지 못했어요: ' + (err && err.message ? err.message : err));
      }
    };
    if (state.player && state.playerReady) doPlay();
    else state.pendingPlay = doPlay;
  }

  function playQueue(tracks, startIndex = 0) {
    if (!tracks || !tracks.length) return;
    state.queue = tracks.map((t) => ({ ...t }));
    state.errorStreak = 0;
    playAt(startIndex, false);
    renderQueue();
  }

  function playAt(i, auto) {
    if (!state.queue.length) return;
    const n = state.queue.length;
    i = ((i % n) + n) % n;
    state.index = i;
    const t = state.queue[i];
    if (!t || !t.videoId) {
      if (!auto) toast('YouTube 영상이 연결되지 않은 곡이에요');
      if (state.queue.some((x) => x.videoId)) advance(1, true);
      else stopAtEnd();
      return;
    }
    state.current = t;
    state.playing = true;
    state.seekDragging = false;
    state.playToken++;
    renderNowPlaying();
    updatePlayButtons();
    renderQueue();
    startPlayWhenReady(t.videoId);
    // 곡 로드 ~0.8초 뒤 무음·미시작 상태면 한 번 더 깨운다(연속 재생 중 간헐적 무음 대비).
    const tok = state.playToken;
    setTimeout(() => {
      if (state.playToken !== tok || !state.playing || !state.player || !state.playerReady) return;
      ensureAudioOn();
      const YT = window.YT;
      if (!YT) return;
      let st = -1;
      try { st = state.player.getPlayerState(); } catch (e) { st = -1; }
      if (st === YT.PlayerState.UNSTARTED || st === YT.PlayerState.CUED) {
        try { state.player.playVideo(); } catch (e) { /* noop */ }
        ensureAudioOn();
      }
    }, 800);
  }

  function advance(dir, auto) {
    const n = state.queue.length;
    if (!n) return;
    if (n === 1) {
      if (state.current && state.current.videoId) replayCurrent();
      return;
    }
    let i = state.index;
    for (let tries = 0; tries < n; tries++) {
      if (state.shuffle && dir === 1) {
        let r;
        do { r = Math.floor(Math.random() * n); } while (r === i && n > 1);
        i = r;
      } else {
        i += dir;
        if (i >= n) {
          if (auto && state.repeat === 'off') { stopAtEnd(); return; }
          i = 0;
        }
        if (i < 0) i = n - 1;
      }
      if (state.queue[i] && state.queue[i].videoId) { playAt(i, true); return; }
    }
    stopAtEnd();
  }

  function prevTrack() {
    if (!state.current) return;
    let cur = 0;
    try { cur = state.player && state.playerReady ? (state.player.getCurrentTime() || 0) : 0; } catch (e) { cur = 0; }
    if (cur > 3 || state.queue.length <= 1) { replayCurrent(); return; }
    advance(-1, false);
  }

  function replayCurrent() {
    if (!state.current || !state.current.videoId) return;
    state.playToken++;
    if (state.player && state.playerReady) {
      try { state.player.seekTo(0, true); state.player.playVideo(); ensureAudioOn(); } catch (e) { /* noop */ }
      state.playing = true;
      updatePlayButtons();
      updatePlayingHighlights();
    } else {
      startPlayWhenReady(state.current.videoId);
    }
  }

  function stopAtEnd() {
    state.playing = false;
    try { if (state.player && state.playerReady) state.player.stopVideo(); } catch (e) { /* noop */ }
    updatePlayButtons();
    $('#miniProgressFill').style.width = '0%';
    const seek = $('#fsSeek');
    seek.value = 0;
    seek.style.setProperty('--pct', '0%');
    $('#fsCur').textContent = '0:00';
    updatePlayingHighlights();
  }

  function togglePlay() {
    if (!state.current) {
      const tracks = chartTracks();
      const start = tracks.findIndex((t) => t.videoId);
      if (start >= 0) playQueue(tracks, start);
      return;
    }
    if (!state.player || !state.playerReady) {
      const t = state.current;
      state.pendingPlay = () => { if (state.current === t) togglePlay(); };
      toast('플레이어를 준비하고 있어요… 잠시 후 다시 눌러 주세요');
      return;
    }
    const YT = window.YT;
    if (state.playing) {
      try { state.player.pauseVideo(); } catch (e) { /* noop */ }
      state.playing = false;
    } else {
      let st = -1;
      try { st = state.player.getPlayerState(); } catch (e) { st = -1; }
      try {
        if (st === YT.PlayerState.ENDED || st === YT.PlayerState.UNSTARTED || st === YT.PlayerState.CUED || st === -1) {
          state.playToken++;
          state.player.loadVideoById({ videoId: state.current.videoId });
        } else {
          state.player.playVideo();
        }
        ensureAudioOn();
      } catch (e) { /* noop */ }
      state.playing = true;
    }
    updatePlayButtons();
    updatePlayingHighlights();
  }

  function removeQueueAt(i) {
    if (i < 0 || i >= state.queue.length) return;
    const wasCurrent = i === state.index;
    state.queue.splice(i, 1);
    if (!state.queue.length) {
      state.current = null;
      state.index = -1;
      stopAtEnd();
      renderQueue();
      renderNowPlaying();
      closeQueue();
      return;
    }
    if (i < state.index) state.index--;
    if (wasCurrent) {
      const nextIdx = Math.min(i, state.queue.length - 1);
      if (state.queue[nextIdx] && state.queue[nextIdx].videoId) playAt(nextIdx, true);
      else stopAtEnd();
    }
    renderQueue();
  }

  // ------------------------------------------------------------------ 렌더링: 플레이어 UI
  function updatePlayButtons() {
    const name = state.playing ? 'pause' : 'play';
    const label = state.playing ? '일시정지' : '재생';
    $('#miniPlay').innerHTML = icon(name);
    $('#miniPlay').setAttribute('aria-label', label);
    $('#fsPlay').innerHTML = icon(name);
    $('#fsPlay').setAttribute('aria-label', label);
    $$('.eq').forEach((eq) => eq.classList.toggle('paused', !state.playing));
  }

  function updatePlayingHighlights() {
    const cur = state.current;
    $$('#chartList .song-row, #recList .song-row').forEach((row) => {
      const on = !!(cur && row.dataset.vid === cur.videoId);
      row.classList.toggle('playing', on);
      const rc = row.querySelector('.rank');
      if (!rc) return;
      if (on) rc.innerHTML = `<span class="eq ${state.playing ? '' : 'paused'}"><i></i><i></i><i></i></span>`;
      else if (rc.dataset.rank) rc.textContent = rc.dataset.rank;
    });
    $$('#libList .song-row, #searchResults .song-row, #queueList .q-row').forEach((row) => {
      row.classList.toggle('playing', !!(cur && row.dataset.vid === cur.videoId));
    });
    $$('.eq').forEach((eq) => eq.classList.toggle('paused', !state.playing));
  }

  function renderNowPlaying() {
    const cur = state.current;
    const mini = $('#miniPlayer');
    if (!cur) {
      mini.classList.add('hidden');
      document.title = '멜론 뮤직 · YouTube';
      return;
    }
    mini.classList.remove('hidden');
    const art = cur.art || ytThumb(cur.videoId);
    setImg($('#miniArt'), art, cur.videoId);
    $('#miniTitle').textContent = cur.title;
    $('#miniArtist').textContent = cur.artist || '';
    setImg($('#fsArt'), bigArt(art), cur.videoId);
    setImg($('#fsArtImg'), bigArt(art), cur.videoId);
    $('#fsTitle').textContent = cur.title;
    $('#fsArtist').textContent = cur.artist || '';
    $('#fsSource').textContent = cur.source ? `재생 중 · ${cur.source}` : '재생 중';
    const on = inPlaylist(cur.videoId);
    const heart = $('#fsHeart');
    heart.classList.toggle('on', on);
    heart.innerHTML = icon(on ? 'favorite' : 'favorite_border');
    heart.setAttribute('aria-label', on ? '보관함에서 빼기' : '보관함에 추가');
    $('#fsQueueCount').textContent = state.queue.length;
    $('#queueCount2').textContent = state.queue.length;
    document.title = `${cur.title} - ${cur.artist || ''} · 멜론 뮤직`;
    updatePlayingHighlights();
  }

  function renderQueue() {
    const list = $('#queueList');
    const q = state.queue;
    $('#fsQueueCount').textContent = q.length;
    $('#queueCount2').textContent = q.length;
    if (!q.length) {
      list.innerHTML = '<div class="empty">대기열이 비어 있어요.<br>차트나 검색에서 곡을 골라 보세요.</div>';
      return;
    }
    list.innerHTML = q.map((t, i) => `
      <div class="q-row ${state.current && state.current.videoId === t.videoId ? 'playing' : ''}" data-idx="${i}" data-vid="${esc(t.videoId)}">
        <img class="art" loading="lazy" alt="" data-vid="${esc(t.videoId)}" src="${esc(t.art || ytThumb(t.videoId))}">
        <div class="meta">
          <div class="title">${esc(t.title)}</div>
          <div class="artist">${esc(t.artist || '')}</div>
        </div>
        <button class="q-del" type="button" data-act="qdel" aria-label="대기열에서 빼기">${icon('close')}</button>
      </div>`).join('');
  }

  // ------------------------------------------------------------------ 진행바 / 탐색
  function setSeekUI(cur, dur) {
    const pct = dur > 0 ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0;
    $('#miniProgressFill').style.width = pct + '%';
    const seek = $('#fsSeek');
    if (!state.seekDragging) {
      seek.value = Math.round(pct * 10);
      seek.style.setProperty('--pct', pct + '%');
      $('#fsCur').textContent = fmtTime(cur);
    }
    $('#fsDur').textContent = fmtTime(dur);
  }

  function tick() {
    if (!state.player || !state.playerReady || !state.current) return;
    let cur = 0, dur = 0;
    try {
      cur = state.player.getCurrentTime() || 0;
      dur = state.player.getDuration() || 0;
    } catch (e) { return; }
    if (dur > 0) {
      if (!state.seekDragging) setSeekUI(cur, dur);
      else $('#fsDur').textContent = fmtTime(dur);
    }
  }

  // ------------------------------------------------------------------ 풀스크린 / 플레이어 레이어
  let syncUntil = 0;
  let syncRaf = 0;

  function syncPlayerBox() {
    const layer = $('#player-layer');
    if (!state.fsOpen) { layer.classList.remove('show'); return; }
    const r = $('#fsVideoSlot').getBoundingClientRect();
    layer.style.top = r.top + 'px';
    layer.style.left = r.left + 'px';
    layer.style.width = r.width + 'px';
    layer.style.height = r.height + 'px';
    layer.classList.add('show');
  }

  function syncLoop() {
    syncRaf = 0;
    syncPlayerBox();
    if (performance.now() < syncUntil) syncRaf = requestAnimationFrame(syncLoop);
  }

  function startSyncLoop(ms = 500) {
    syncUntil = performance.now() + ms;
    if (!syncRaf) syncRaf = requestAnimationFrame(syncLoop);
  }

  function openFull() {
    if (state.fsOpen) return;
    state.fsOpen = true;
    const fs = $('#fullscreen');
    fs.classList.add('open');
    fs.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('no-scroll');
    syncPlayerBox();
    startSyncLoop(600);
    renderNowPlaying();
    try { history.pushState({ fs: 1 }, ''); } catch (e) { /* noop */ }
  }

  function closeFull(fromPop) {
    if (!state.fsOpen) return;
    state.fsOpen = false;
    closeQueue(true);
    const fs = $('#fullscreen');
    fs.classList.remove('open');
    fs.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('no-scroll');
    $('#player-layer').classList.remove('show');
    if (!fromPop) {
      try { if (history.state && history.state.fs) history.back(); } catch (e) { /* noop */ }
    }
  }

  function openQueue() {
    state.queueOpen = true;
    renderQueue();
    $('#queueSheet').classList.add('open');
    $('#queueSheet').setAttribute('aria-hidden', 'false');
  }

  function closeQueue() {
    state.queueOpen = false;
    $('#queueSheet').classList.remove('open');
    $('#queueSheet').setAttribute('aria-hidden', 'true');
  }

  // ------------------------------------------------------------------ 탭
  function switchTab(name) {
    state.tab = name;
    $$('.tab').forEach((t) => {
      const on = t.dataset.tab === name;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + name));
    if (name === 'library') renderLibrary();
    if (name === 'recommend') ensureRecommend();
    if (name === 'search' && !$('#searchInput').value.trim()) renderSearchIdle();
    window.scrollTo(0, 0);
  }

  // ------------------------------------------------------------------ 검색
  const normKey = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
  function matchSong(item, q) {
    const words = String(q || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const hay = normKey(`${item.title || ''} ${item.artist || ''} ${item.album || ''}`);
    return words.every((w) => hay.includes(normKey(w)));
  }

  function parseYouTubeInput(raw) {
    const q = String(raw || '').trim();
    if (!q) return null;
    if (/^[A-Za-z0-9_-]{11}$/.test(q) && /[0-9A-Z_-]/.test(q)) return { id: q };
    try {
      const u = new URL(q.includes('://') ? q : 'https://' + q);
      const host = u.hostname.replace(/^(www|m|music)\./, '');
      if (host === 'youtu.be') {
        const id = u.pathname.split('/').filter(Boolean)[0];
        if (id && /^[\w-]{11}$/.test(id)) return { id };
      }
      if (host === 'youtube.com' || host.endsWith('.youtube.com')) {
        const v = u.searchParams.get('v');
        if (v && /^[\w-]{11}$/.test(v)) return { id: v };
        const seg = u.pathname.split('/').filter(Boolean);
        if (seg.length >= 2 && ['shorts', 'embed', 'live', 'v'].includes(seg[0]) && /^[\w-]{11}$/.test(seg[1])) return { id: seg[1] };
      }
    } catch (e) { /* URL 아님 */ }
    return null;
  }

  async function pipedSearch(q) {
    const order = PIPED_INSTANCES.map((_, i) => PIPED_INSTANCES[(preferredPiped + i) % PIPED_INSTANCES.length]);
    for (const base of order) {
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), 6500);
      try {
        const res = await fetch(`${base}/search?q=${encodeURIComponent(q)}&filter=videos`, { signal: ctl.signal });
        clearTimeout(to);
        if (!res.ok) continue;
        const data = await res.json();
        const items = (data.items || [])
          .filter((it) => it && it.type === 'stream' && it.url && it.duration >= 20 && it.duration <= 1800 && !it.isShort)
          .slice(0, 25)
          .map((it) => {
            const m = String(it.url).match(/[?&]v=([\w-]{11})/);
            const id = m ? m[1] : '';
            return {
              videoId: id,
              title: it.title || 'YouTube 영상',
              artist: it.uploaderName || '',
              duration: it.duration || 0,
              art: ytThumb(id),
              source: 'YouTube 검색',
            };
          })
          .filter((t) => t.videoId);
        if (items.length) {
          // 유튜브 검색 순서를 기본으로 두되, 곡명이 제목에 있고 공식 음원·뮤비인 결과를 조금 위로 (안정 정렬)
          const qn = normKey(q);
          const score = (t) => {
            const nt = normKey(t.title);
            const low = String(t.title || '').toLowerCase();
            let s = 0;
            if (qn && nt.includes(qn)) s += 2;
            if (/official|mv|m\/v|audio|뮤직비디오|topic/.test(low)) s += 1.5;
            if (/가사|lyrics|cover|커버|shorts|쇼츠|리액션|reaction|직캠|fancam/.test(low)) s -= 1.5;
            return s;
          };
          items.sort((a, b) => score(b) - score(a));
          preferredPiped = PIPED_INSTANCES.indexOf(base);
          return items;
        }
      } catch (e) {
        clearTimeout(to);
      }
    }
    return null;
  }

  async function fetchOembedTitle(id) {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 5000);
    try {
      const res = await fetch('https://noembed.com/embed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id), { signal: ctl.signal });
      clearTimeout(to);
      if (!res.ok) return null;
      const j = await res.json();
      if (j && j.title) return { title: j.title, author: j.author_name || '' };
    } catch (e) {
      clearTimeout(to);
    }
    return null;
  }

  function findTrackByVid(vid) {
    const groups = searchState.groups || {};
    for (const arr of [groups.remote, groups.chart, groups.lib]) {
      const t = arr && arr.find((x) => x.videoId === vid);
      if (t) return t;
    }
    if (searchState.idCard && searchState.idCard.videoId === vid) return searchState.idCard;
    const s = allChartSongs().find((x) => x.videoId === vid);
    if (s) return trackFromSong(s);
    const p = state.playlist.find((x) => x.videoId === vid);
    if (p) return trackFromPlaylistItem(p);
    if (state.current && state.current.videoId === vid) return state.current;
    return null;
  }

  function rowHTML(t, opts) {
    const rank = opts && opts.rank != null ? `<span class="rank ${opts.rank <= 3 ? 'top' : ''}">${opts.rank}</span>` : '';
    const dur = opts && opts.duration ? `<span class="dur-badge">${esc(opts.duration)}</span>` : '';
    const album = opts && opts.album ? `<div class="album">${esc(opts.album)}</div>` : '';
    return `<div class="song-row" data-group="${esc(opts.group)}" data-idx="${opts.idx}" data-vid="${esc(t.videoId)}" role="button" tabindex="0">
      ${rank}
      <div class="thumb-wrap"><img class="art" loading="lazy" alt="" data-vid="${esc(t.videoId)}" src="${esc(t.art || ytThumb(t.videoId))}">${dur}</div>
      <div class="meta">
        <div class="title">${esc(t.title)}</div>
        <div class="artist">${esc(t.artist || '')}</div>
        ${album}
      </div>
      <button class="heart-btn ${inPlaylist(t.videoId) ? 'on' : ''}" type="button" data-act="heart" data-vid="${esc(t.videoId)}" aria-label="보관함에 추가">${icon(inPlaylist(t.videoId) ? 'favorite' : 'favorite_border')}</button>
    </div>`;
  }

  function renderSearchResults() {
    const box = $('#searchResults');
    const status = $('#searchStatus');
    let html = '';

    if (searchState.idCard) {
      const t = searchState.idCard;
      html += `<div class="yt-card" data-vid="${esc(t.videoId)}">
        <div class="thumb-wrap"><img class="art" alt="" data-vid="${esc(t.videoId)}" src="${esc(t.art)}"></div>
        <div class="meta">
          <span class="badge">YouTube 링크</span>
          <div class="title">${esc(t.title)}</div>
          <div class="artist">${esc(t.artist || 'YouTube')}</div>
        </div>
        <button class="icon-btn play-mini" type="button" data-act="ytplay" aria-label="재생">${icon('play')}</button>
        <button class="heart-btn ${inPlaylist(t.videoId) ? 'on' : ''}" type="button" data-act="heart" data-vid="${esc(t.videoId)}" aria-label="보관함에 추가">${icon(inPlaylist(t.videoId) ? 'favorite' : 'favorite_border')}</button>
      </div>`;
    }

    if (searchState.loading) {
      status.innerHTML = '<span class="spinner"></span>YouTube에서 검색 중…';
    } else if (searchState.remoteError) {
      status.textContent = 'YouTube 검색 서버에 연결하지 못했어요. 차트·보관함 검색과 링크/ID 재생은 그대로 쓸 수 있어요.';
    } else if (searchState.remote) {
      status.textContent = searchState.remote.length ? `YouTube 검색 결과 ${searchState.remote.length}개` : 'YouTube 검색 결과가 없어요.';
    } else {
      status.textContent = '';
    }

    const remote = (searchState.groups.remote || []);
    if (remote.length) {
      html += `<div class="section-title">YouTube 검색 결과 <span>${remote.length}</span></div><div class="song-list">` +
        remote.map((t, i) => rowHTML(t, { group: 'remote', idx: i, duration: fmtTime(t.duration) })).join('') + '</div>';
    }
    const chart = searchState.groups.chart || [];
    if (chart.length) {
      html += `<div class="section-title">멜론 차트에서 찾기 <span>${chart.length}</span></div><div class="song-list">` +
        chart.map((t, i) => rowHTML(t, { group: 'chart', idx: i, album: t.album })).join('') + '</div>';
    }
    const lib = searchState.groups.lib || [];
    if (lib.length) {
      html += `<div class="section-title">보관함에서 찾기 <span>${lib.length}</span></div><div class="song-list">` +
        lib.map((t, i) => rowHTML(t, { group: 'lib', idx: i })).join('') + '</div>';
    }
    box.innerHTML = html;
    updatePlayingHighlights();
  }

  function renderSearchIdle() {
    searchState.query = '';
    searchState.loading = false;
    searchState.remote = null;
    searchState.remoteError = false;
    searchState.idCard = null;
    searchState.localChart = [];
    searchState.localLib = [];
    searchState.groups = { remote: [], chart: [], lib: [] };
    $('#searchStatus').textContent = '';
    $('#searchResults').innerHTML = '<div class="search-tip"><b>곡명·아티스트</b>로 YouTube를 검색해요. <b>YouTube 링크나 영상 ID(11자리)</b>를 붙여넣으면 그 영상도 바로 재생하고 보관함에 담을 수 있어요.<br><br>차트·보관함에 있는 곡은 검색 서버가 느리거나 막혀도 바로 찾아져요.</div>';
    renderRecent();
  }

  function renderRecent() {
    const box = $('#recentBox');
    const list = state.recent || [];
    if (!list.length) { box.classList.add('hidden'); return; }
    $('#recentChips').innerHTML = list.map((q) => `<button class="recent-chip" type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('');
    box.classList.toggle('hidden', !!$('#searchInput').value.trim());
  }

  function addRecent(q) {
    const v = q.trim();
    if (v.length < 2) return;
    state.recent = [v, ...state.recent.filter((x) => x !== v)].slice(0, 8);
    writeLS(LS.recent, state.recent);
  }

  let searchTimer = 0;
  async function doSearch(q) {
    const seq = ++searchState.seq;
    searchState.query = q;
    $('#recentBox').classList.add('hidden');
    const idInfo = parseYouTubeInput(q);
    const chartTracksFound = allChartSongs().filter((s) => matchSong(s, q)).slice(0, 20).map((s) => trackFromSong(s));
    const libTracksFound = state.playlist.filter((p) => matchSong(p, q)).map(trackFromPlaylistItem);
    searchState.localChart = chartTracksFound;
    searchState.localLib = libTracksFound;
    searchState.groups = { remote: [], chart: chartTracksFound, lib: libTracksFound };
    searchState.idCard = null;

    if (idInfo) {
      searchState.loading = false;
      searchState.remote = null;
      searchState.remoteError = false;
      searchState.groups.remote = [];
      searchState.idCard = {
        videoId: idInfo.id,
        title: `YouTube 영상 ${idInfo.id}`,
        artist: 'YouTube',
        art: ytThumb(idInfo.id),
        source: 'YouTube 링크',
      };
      renderSearchResults();
      const info = await fetchOembedTitle(idInfo.id);
      if (seq !== searchState.seq) return;
      if (info) {
        searchState.idCard.title = info.title;
        searchState.idCard.artist = info.author || 'YouTube';
        renderSearchResults();
      }
      return;
    }

    if (q.trim().length >= 2) addRecent(q);
    searchState.loading = true;
    searchState.remote = null;
    searchState.remoteError = false;
    renderSearchResults();

    const remote = await pipedSearch(q);
    if (seq !== searchState.seq) return;
    searchState.loading = false;
    if (remote) {
      searchState.remote = remote;
      searchState.groups.remote = remote;
      searchState.remoteError = false;
    } else {
      searchState.remote = null;
      searchState.groups.remote = [];
      searchState.remoteError = true;
    }
    renderSearchResults();
  }

  // ------------------------------------------------------------------ 모드 버튼
  function updateModeButtons() {
    $('#fsShuffle').classList.toggle('active', state.shuffle);
    const rp = $('#fsRepeat');
    rp.classList.toggle('active', state.repeat !== 'off');
    rp.innerHTML = icon(state.repeat === 'one' ? 'repeat_one' : 'repeat');
    rp.setAttribute('aria-label', state.repeat === 'one' ? '한 곡 반복' : state.repeat === 'all' ? '전체 반복' : '반복 꺼짐');
  }

  // ------------------------------------------------------------------ 추천 (날씨·상황·나이대)
  const WEATHER_KEYS = ['w_clear', 'w_rain', 'w_snow', 'w_cloud'];
  const WEATHER_LABELS = { w_clear: '맑음', w_rain: '비', w_snow: '눈·추위', w_cloud: '흐림' };
  const WEATHER_EMOJI = { w_clear: '☀️', w_rain: '🌧️', w_snow: '❄️', w_cloud: '☁️' };

  function recommendList(id) {
    const rec = state.recommend;
    if (!rec || !id) return null;
    for (const sec of rec.sections || []) {
      for (const lst of sec.lists || []) {
        if (lst.id === id) return { ...lst, sectionTitle: sec.title };
      }
    }
    return null;
  }

  function recTracks(list) {
    if (!list) return [];
    return (list.songs || []).map((s) => trackFromSong(s, '추천 · ' + list.title));
  }

  function albumArtOf(s) { return s.albumArt || ytThumb(s.videoId); }

  async function ensureRecommend(bust) {
    if (state.recommend && !bust) { renderRecommend(); return; }
    if (state.recLoading) return;
    state.recLoading = true;
    state.recError = false;
    renderRecommend();
    try {
      const res = await fetch('data/recommend.json' + (bust ? '?t=' + Date.now() : ''), { cache: bust ? 'no-store' : 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data || !Array.isArray(data.sections)) throw new Error('bad recommend');
      state.recommend = data;
    } catch (err) {
      state.recError = true;
    } finally {
      state.recLoading = false;
    }
    if (!state.weatherPick && state.recommend) {
      const first = state.recommend.sections[0] && state.recommend.sections[0].lists[0];
      state.weatherPick = first ? first.id : null;
    }
    renderRecommend();
    if (!state.weather) loadWeather();
  }

  function weatherKeyFromCode(code, temp) {
    const c = Number(code);
    if (c === 71 || c === 73 || c === 75 || c === 77 || c === 85 || c === 86) return 'w_snow';
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95) return Number(temp) <= 2 ? 'w_snow' : 'w_rain';
    if (c === 0 || c === 1) return 'w_clear';
    if (Number(temp) <= 1) return 'w_snow';
    return 'w_cloud';
  }

  async function loadWeather() {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 4500);
    try {
      // 청주 기준 Open-Meteo(무료·키 불필요). 실패해도 정적 선택 칩으로 그대로 동작한다.
      const url = 'https://api.open-meteo.com/v1/forecast?latitude=36.6424&longitude=127.489&current=temperature_2m,weather_code&timezone=Asia%2FSeoul';
      const res = await fetch(url, { signal: ctl.signal });
      clearTimeout(to);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      const cur = j && j.current;
      if (!cur || cur.temperature_2m == null) throw new Error('no current');
      const temp = Math.round(Number(cur.temperature_2m));
      const key = weatherKeyFromCode(cur.weather_code, temp);
      state.weather = { temp, key, label: WEATHER_LABELS[key] || '', emoji: WEATHER_EMOJI[key] || '' };
      if (WEATHER_KEYS.includes(key)) state.weatherPick = key;
    } catch (err) {
      clearTimeout(to);
      state.weather = null;
    }
    if (state.tab === 'recommend') renderRecommend();
  }

  function recCollage(list) {
    return (list.songs || []).slice(0, 4).map((s) =>
      `<img alt="" loading="lazy" referrerpolicy="no-referrer" src="${esc(albumArtOf(s))}">`).join('');
  }

  function recCardHTML(list) {
    return `<button class="rec-card" type="button" data-rec-open="${esc(list.id)}" aria-label="${esc(list.title)} ${list.count}곡">
      <span class="rec-cover" style="--accent:${esc(list.accent || '#00CD3C')}">
        <span class="rec-collage">${recCollage(list)}</span>
        <span class="rec-shade"></span>
        <span class="rec-emoji" aria-hidden="true">${esc(list.emoji || '🎵')}</span>
      </span>
      <span class="rec-info">
        <span class="rec-title">${esc(list.title)}</span>
        <span class="rec-sub">${esc(list.subtitle || '')}</span>
        <span class="rec-count">${list.count}곡 · 큐레이션</span>
      </span>
    </button>`;
  }

  function recRowHTML(s, idx) {
    return `
      <div class="song-row rec-row" data-idx="${idx}" data-vid="${esc(s.videoId || '')}" role="button" tabindex="0" aria-label="${esc(s.title)} ${esc(s.artist)}">
        <span class="rank" data-rank="${idx + 1}">${idx + 1}</span>
        <img class="art" loading="lazy" decoding="async" alt="" referrerpolicy="no-referrer" data-vid="${esc(s.videoId || '')}" src="${esc(albumArtOf(s))}">
        <div class="meta">
          <div class="title">${esc(s.title)}</div>
          <div class="artist">${esc(s.artist)}</div>
        </div>
        <button class="row-btn play" type="button" data-act="play" aria-label="재생">${icon('play')}</button>
        <button class="row-btn more" type="button" data-act="more" aria-label="더보기">${icon('more_vert')}</button>
      </div>`;
  }

  function renderRecDetail(list) {
    if (!list) return '';
    return `
      <div class="rec-detail">
        <div class="rec-detail-top">
          <button class="icon-btn back" type="button" data-rec-back aria-label="추천 목록으로">${icon('arrow_back')}</button>
          <span class="rec-detail-kicker">${esc(list.sectionTitle || '추천')}</span>
        </div>
        <div class="rec-detail-hero" style="--accent:${esc(list.accent || '#00CD3C')}">
          <span class="rec-cover big">
            <span class="rec-collage">${recCollage(list)}</span>
            <span class="rec-shade"></span>
            <span class="rec-emoji" aria-hidden="true">${esc(list.emoji || '🎵')}</span>
          </span>
          <div class="rec-detail-meta">
            <div class="rec-detail-title">${esc(list.title)}</div>
            <div class="rec-detail-sub">${esc(list.subtitle || '')}</div>
            <div class="rec-detail-note">${list.count}곡 · 장르 차트 기반 큐레이션</div>
          </div>
        </div>
        <div class="chart-actions rec-actions">
          <div class="chart-meta"><b>${list.count}곡</b><span>${esc(list.sectionTitle || '')}</span></div>
          <button class="btn primary" type="button" data-rec-playall="${esc(list.id)}"><span class="ico">${icon('play')}</span>전체듣기</button>
          <button class="btn ghost" type="button" data-rec-shuffle="${esc(list.id)}"><span class="ico">${icon('shuffle')}</span>셔플듣기</button>
        </div>
        <div class="song-list" id="recList">${(list.songs || []).map(recRowHTML).join('')}</div>
        <p class="rec-footnote">${esc((state.recommend && state.recommend.note) || '실제 멜론 차트 곡으로 만든 큐레이션입니다.')}</p>
      </div>`;
  }

  function renderRecommend() {
    const box = $('#recBody');
    if (!box) return;
    if (state.recView) {
      const list = recommendList(state.recView);
      if (list) { box.innerHTML = renderRecDetail(list); updatePlayingHighlights(); return; }
      state.recView = null;
    }
    if (state.recLoading || !state.recommend) {
      if (state.recError && !state.recLoading) {
        box.innerHTML = '<div class="empty"><p>추천 목록을 불러오지 못했어요.</p><button class="btn primary" type="button" data-rec-retry>다시 시도</button></div>';
      } else {
        box.innerHTML = '<div class="chart-loading"><span class="spinner"></span>추천 목록을 불러오는 중…</div>';
      }
      return;
    }
    const weatherSec = (state.recommend.sections || []).find((s) => s.id === 'weather') || { lists: [] };
    const firstList = weatherSec.lists[0] || (state.recommend.sections[0] || { lists: [] }).lists[0] || {};
    const pick = state.weatherPick && recommendList(state.weatherPick) ? state.weatherPick : firstList.id;
    state.weatherPick = pick;
    const pickList = recommendList(pick) || {};
    const wchips = (weatherSec.lists || []).map((l) =>
      `<button class="wchip ${l.id === pick ? 'active' : ''}" type="button" data-weather-pick="${esc(l.id)}">${esc(l.emoji || '')} ${esc(l.title)}</button>`).join('');
    const w = state.weather;
    const nowLine = w ? ('청주 · ' + w.emoji + ' ' + w.label + ' ' + w.temp + '°') : '날씨를 불러오지 못했어요 — 아래에서 골라 보세요';
    const hero = `
      <div class="weather-hero">
        <div class="wh-top">
          <span class="wh-kicker">오늘 날씨 추천</span>
          <span class="wh-now" id="weatherNow">${esc(nowLine)}</span>
        </div>
        <div class="wh-title">${esc(pickList.emoji || '')} ${esc(pickList.title || '')}<span>${esc(pickList.subtitle || '')}</span></div>
        <div class="wh-chips" id="weatherChips">${wchips}</div>
        <div class="wh-actions">
          <button class="btn primary" type="button" data-rec-playall="${esc(pick || '')}"><span class="ico">${icon('play')}</span>전체듣기</button>
          <button class="btn ghost" type="button" data-rec-open="${esc(pick || '')}">목록 보기</button>
        </div>
      </div>`;
    const sections = (state.recommend.sections || []).map((sec) => `
      <section class="rec-section">
        <div class="rec-sec-head">
          <h2>${esc(sec.title)}</h2>
          <p>${esc(sec.subtitle || '')}</p>
        </div>
        <div class="rec-grid">${(sec.lists || []).map(recCardHTML).join('')}</div>
      </section>`).join('');
    box.innerHTML = `
      <div class="rec-head">
        <h1>추천</h1>
        <p class="chart-sub">날씨·상황·나이대별로 골라 듣는 플레이리스트</p>
        <p class="chart-updated">멜론 장르 차트 기반 큐레이션 · 공식 추천 차트 아님</p>
      </div>
      ${hero}
      ${sections}`;
    updatePlayingHighlights();
  }

  // ------------------------------------------------------------------ 곡 더보기 시트
  function openActionSheet(track) {
    if (!track) return;
    state.actionTarget = track;
    setImg($('#asArt'), track.art || ytThumb(track.videoId), track.videoId);
    $('#asTitle').textContent = track.title;
    $('#asArtist').textContent = track.artist || '';
    const on = inPlaylist(track.videoId);
    $('#asAddLabel').textContent = on ? '보관함에서 빼기' : '보관함에 담기';
    const ic = $('#asAdd .ico');
    if (ic) ic.innerHTML = icon(on ? 'favorite' : 'favorite_border');
    const sheet = $('#actionSheet');
    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
  }

  function closeActionSheet() {
    const sheet = $('#actionSheet');
    if (!sheet || !sheet.classList.contains('open')) { state.actionTarget = null; return; }
    state.actionTarget = null;
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
  }

  function actionPlayNow() {
    const t = state.actionTarget;
    closeActionSheet();
    if (!t) return;
    playQueue([t], 0);
    openFull();
  }

  function actionAddQueue() {
    const t = state.actionTarget;
    closeActionSheet();
    if (!t) return;
    if (!state.queue.length) { playQueue([t], 0); toast('대기열에 추가했어요'); return; }
    state.queue.push({ ...t });
    renderQueue();
    $('#fsQueueCount').textContent = state.queue.length;
    $('#queueCount2').textContent = state.queue.length;
    toast('대기열에 추가했어요');
  }

  function actionTogglePlaylist() {
    const t = state.actionTarget;
    if (!t) return;
    togglePlaylist(t);
    const on = inPlaylist(t.videoId);
    $('#asAddLabel').textContent = on ? '보관함에서 빼기' : '보관함에 담기';
    const ic = $('#asAdd .ico');
    if (ic) ic.innerHTML = icon(on ? 'favorite' : 'favorite_border');
  }

  // ------------------------------------------------------------------ 이벤트
  function bindEvents() {
    // 탭
    $$('.tab').forEach((t) => t.addEventListener('click', () => switchTab(t.dataset.tab)));

    // 차트
    $('#refreshBtn').addEventListener('click', refreshData);
    $('#retryBtn').addEventListener('click', () => selectGenre(state.genre));
    $('#genreChips').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      selectGenre(chip.dataset.id);
    });
    $('#genreToggle').addEventListener('click', toggleChipsExpanded);
    $('#playAllBtn').addEventListener('click', () => {
      const all = chartTracks();
      const firstIdx = all.findIndex((t) => t.videoId);
      if (firstIdx < 0) { toast('재생할 곡이 없어요'); return; }
      playQueue(all, firstIdx);
      toast('전체 재생을 시작했어요');
    });
    $('#shuffleAllBtn').addEventListener('click', () => {
      const all = chartTracks();
      const valid = all.map((t, i) => (t.videoId ? i : -1)).filter((i) => i >= 0);
      if (!valid.length) { toast('재생할 곡이 없어요'); return; }
      state.shuffle = true;
      writeLS(LS.shuffle, state.shuffle);
      updateModeButtons();
      playQueue(all, valid[Math.floor(Math.random() * valid.length)]);
      toast('셔플 재생을 시작했어요');
    });
    $('#chartList').addEventListener('click', (e) => {
      const row = e.target.closest('.song-row');
      if (!row) return;
      const idx = Number(row.dataset.idx);
      const tracks = chartTracks();
      const t = tracks[idx];
      if (!t) return;
      if (e.target.closest('[data-act="more"]')) { e.stopPropagation(); openActionSheet(t); return; }
      if (!t.videoId) { toast('이 곡은 YouTube 영상이 연결되어 있지 않아요'); return; }
      playQueue(tracks, idx);
      if (!e.target.closest('[data-act="play"]')) openFull();
    });
    $('#chartList').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const row = e.target.closest('.song-row');
      if (!row) return;
      e.preventDefault();
      row.click();
    });

    // 추천
    $('#recBody').addEventListener('click', (e) => {
      if (e.target.closest('[data-rec-back]')) {
        state.recView = null;
        renderRecommend();
        window.scrollTo(0, 0);
        return;
      }
      if (e.target.closest('[data-rec-retry]')) { ensureRecommend(true); return; }
      const wp = e.target.closest('[data-weather-pick]');
      if (wp) { state.weatherPick = wp.dataset.weatherPick; renderRecommend(); return; }
      const open = e.target.closest('[data-rec-open]');
      if (open) { state.recView = open.dataset.recOpen; renderRecommend(); window.scrollTo(0, 0); return; }
      const pa = e.target.closest('[data-rec-playall]');
      if (pa) {
        const list = recommendList(pa.dataset.recPlayall);
        if (!list) return;
        const tracks = recTracks(list);
        const firstIdx = tracks.findIndex((t) => t.videoId);
        if (firstIdx < 0) { toast('재생할 곡이 없어요'); return; }
        if (state.recView !== list.id) { state.recView = list.id; renderRecommend(); window.scrollTo(0, 0); }
        playQueue(tracks, firstIdx);
        toast('‘' + list.title + '’ ' + tracks.length + '곡 전체 재생');
        return;
      }
      const sh = e.target.closest('[data-rec-shuffle]');
      if (sh) {
        const list = recommendList(sh.dataset.recShuffle);
        if (!list) return;
        const tracks = recTracks(list);
        const valid = tracks.map((t, i) => (t.videoId ? i : -1)).filter((i) => i >= 0);
        if (!valid.length) { toast('재생할 곡이 없어요'); return; }
        state.shuffle = true;
        writeLS(LS.shuffle, state.shuffle);
        updateModeButtons();
        if (state.recView !== list.id) { state.recView = list.id; renderRecommend(); window.scrollTo(0, 0); }
        playQueue(tracks, valid[Math.floor(Math.random() * valid.length)]);
        toast('셔플 재생을 시작했어요');
        return;
      }
      const row = e.target.closest('.rec-row');
      if (row) {
        const list = recommendList(state.recView);
        if (!list) return;
        const tracks = recTracks(list);
        const idx = Number(row.dataset.idx);
        const t = tracks[idx];
        if (!t) return;
        if (e.target.closest('[data-act="more"]')) { e.stopPropagation(); openActionSheet(t); return; }
        if (!t.videoId) { toast('이 곡은 YouTube 영상이 연결되어 있지 않아요'); return; }
        playQueue(tracks, idx);
        if (!e.target.closest('[data-act="play"]')) openFull();
      }
    });

    // 곡 더보기 시트
    $('#actionSheet').addEventListener('click', (e) => { if (e.target.closest('.as-backdrop')) closeActionSheet(); });
    $('#asClose').addEventListener('click', closeActionSheet);
    $('#asPlay').addEventListener('click', actionPlayNow);
    $('#asQueue').addEventListener('click', actionAddQueue);
    $('#asAdd').addEventListener('click', actionTogglePlaylist);

    // 미니 플레이어
    $('#miniPlayer').addEventListener('click', openFull);
    $('#miniPlayer').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFull(); } });
    $('#miniPlay').addEventListener('click', (e) => { e.stopPropagation(); togglePlay(); });
    $('#miniNext').addEventListener('click', (e) => { e.stopPropagation(); advance(1, false); });

    // 풀스크린
    $('#fsClose').addEventListener('click', () => closeFull(false));
    $('#fsPlay').addEventListener('click', togglePlay);
    $('#fsPrev').addEventListener('click', prevTrack);
    $('#fsNext').addEventListener('click', () => advance(1, false));
    $('#fsShuffle').addEventListener('click', () => {
      state.shuffle = !state.shuffle;
      writeLS(LS.shuffle, state.shuffle);
      updateModeButtons();
      toast(state.shuffle ? '셔플 켜짐' : '셔플 꺼짐');
    });
    $('#fsRepeat').addEventListener('click', () => {
      state.repeat = state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off';
      writeLS(LS.repeat, state.repeat);
      updateModeButtons();
      toast(state.repeat === 'off' ? '반복 꺼짐' : state.repeat === 'all' ? '전체 반복' : '한 곡 반복');
    });
    $('#fsHeart').addEventListener('click', () => { if (state.current) togglePlaylist(state.current); });
    const fsSeek = $('#fsSeek');
    fsSeek.addEventListener('input', () => {
      state.seekDragging = true;
      const d = state.player && state.playerReady ? (state.player.getDuration() || 0) : 0;
      const v = Number(fsSeek.value) / 1000;
      fsSeek.style.setProperty('--pct', (v * 100) + '%');
      $('#fsCur').textContent = fmtTime(v * d);
    });
    fsSeek.addEventListener('change', () => {
      const d = state.player && state.playerReady ? (state.player.getDuration() || 0) : 0;
      const v = Number(fsSeek.value) / 1000;
      if (state.player && state.playerReady && d > 0) { try { state.player.seekTo(v * d, true); } catch (e) { /* noop */ } }
      state.seekDragging = false;
    });

    // 대기열
    $('#fsQueueBtn').addEventListener('click', () => (state.queueOpen ? closeQueue() : openQueue()));
    $('#fsQueueBtnTop').addEventListener('click', () => (state.queueOpen ? closeQueue() : openQueue()));
    $('#queueClose').addEventListener('click', closeQueue);
    $('#queueList').addEventListener('click', (e) => {
      const row = e.target.closest('.q-row');
      if (!row) return;
      const idx = Number(row.dataset.idx);
      if (e.target.closest('[data-act="qdel"]')) { removeQueueAt(idx); return; }
      playAt(idx, false);
      closeQueue();
    });

    // 검색
    const input = $('#searchInput');
    input.addEventListener('input', () => {
      const q = input.value.trim();
      $('#searchClear').classList.toggle('hidden', !q);
      clearTimeout(searchTimer);
      if (!q) { renderSearchIdle(); return; }
      searchTimer = setTimeout(() => doSearch(q), 380);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        clearTimeout(searchTimer);
        const q = input.value.trim();
        input.blur();
        if (q) doSearch(q);
        else renderSearchIdle();
      }
    });
    $('#searchClear').addEventListener('click', () => {
      input.value = '';
      $('#searchClear').classList.add('hidden');
      renderSearchIdle();
      input.focus();
    });
    $('#recentChips').addEventListener('click', (e) => {
      const chip = e.target.closest('.recent-chip');
      if (!chip) return;
      input.value = chip.dataset.q;
      $('#searchClear').classList.remove('hidden');
      doSearch(chip.dataset.q);
    });
    $('#searchResults').addEventListener('click', (e) => {
      const heart = e.target.closest('[data-act="heart"]');
      if (heart) {
        const t = findTrackByVid(heart.dataset.vid);
        if (t) togglePlaylist(t);
        return;
      }
      const card = e.target.closest('.yt-card');
      if (card) {
        const t = searchState.idCard;
        if (t) { playQueue([t], 0); openFull(); }
        return;
      }
      const row = e.target.closest('.song-row');
      if (!row) return;
      const group = row.dataset.group;
      const idx = Number(row.dataset.idx);
      const tracks = (searchState.groups[group] || []).slice();
      if (!tracks[idx] || !tracks[idx].videoId) return;
      playQueue(tracks, idx);
      openFull();
    });
    $('#searchResults').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const row = e.target.closest('.song-row');
      if (!row) return;
      e.preventDefault();
      row.click();
    });

    // 보관함
    $('#libPlayBtn').addEventListener('click', () => {
      const tracks = state.playlist.map(trackFromPlaylistItem);
      if (!tracks.length) { toast('보관함이 비어 있어요. 차트에서 하트를 눌러 담아 보세요.'); return; }
      playQueue(tracks, 0);
      openFull();
    });
    $('#libShuffleBtn').addEventListener('click', () => {
      const tracks = state.playlist.map(trackFromPlaylistItem);
      if (!tracks.length) { toast('보관함이 비어 있어요. 차트에서 하트를 눌러 담아 보세요.'); return; }
      state.shuffle = true;
      writeLS(LS.shuffle, state.shuffle);
      updateModeButtons();
      playQueue(tracks, Math.floor(Math.random() * tracks.length));
      openFull();
    });
    $('#libExportBtn').addEventListener('click', exportPlaylist);
    $('#libImportBtn').addEventListener('click', () => $('#libImportFile').click());
    $('#libImportFile').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      await importPlaylistFile(file);
    });
    $('#libList').addEventListener('click', (e) => {
      const row = e.target.closest('.song-row');
      if (!row) return;
      const idx = Number(row.dataset.idx);
      const btn = e.target.closest('button[data-act]');
      if (btn) {
        const act = btn.dataset.act;
        if (act === 'remove') {
          state.playlist.splice(idx, 1);
          savePlaylist();
          renderLibrary();
          refreshHeartsEverywhere();
          toast('보관함에서 뺐어요');
        } else if (act === 'up' && idx > 0) {
          [state.playlist[idx - 1], state.playlist[idx]] = [state.playlist[idx], state.playlist[idx - 1]];
          savePlaylist();
          renderLibrary();
        } else if (act === 'down' && idx < state.playlist.length - 1) {
          [state.playlist[idx + 1], state.playlist[idx]] = [state.playlist[idx], state.playlist[idx + 1]];
          savePlaylist();
          renderLibrary();
        }
        return;
      }
      const tracks = state.playlist.map(trackFromPlaylistItem);
      if (!tracks[idx]) return;
      playQueue(tracks, idx);
      openFull();
    });

    // 브라우저/안드로이드 뒤로가기
    window.addEventListener('popstate', () => {
      if (state.actionTarget) { closeActionSheet(); return; }
      if (state.queueOpen) { closeQueue(); return; }
      if (state.fsOpen) closeFull(true);
    });

    // 대기열 시트 바깥을 누르면 대기열만 닫기
    document.addEventListener('click', (e) => {
      if (!state.queueOpen) return;
      if (e.target.closest('#queueSheet') || e.target.closest('#fsQueueBtn') || e.target.closest('#fsQueueBtnTop')) return;
      closeQueue();
    });

    window.addEventListener('resize', () => { if (state.fsOpen) { syncPlayerBox(); startSyncLoop(300); } });
    window.addEventListener('orientationchange', () => { if (state.fsOpen) startSyncLoop(700); });
  }

  // ------------------------------------------------------------------ 시작
  function init() {
    $$('[data-ico]').forEach((el) => { el.innerHTML = icon(el.dataset.ico); });

    state.playlist = loadPlaylist();
    state.shuffle = readLS(LS.shuffle, false) === true;
    const rp = readLS(LS.repeat, 'off');
    state.repeat = ['off', 'all', 'one'].includes(rp) ? rp : 'off';
    const recent = readLS(LS.recent, []);
    state.recent = Array.isArray(recent) ? recent.filter((x) => typeof x === 'string').slice(0, 8) : [];

    renderLibrary();
    updateModeButtons();
    renderRecent();
    renderSearchIdle();
    renderQueue();
    updatePlayButtons();
    bindEvents();

    (async () => {
      await loadManifest(false);
      try {
        await fetchChart(state.genre, false);
        $('#chartError').classList.add('hidden');
        applyChart();
      } catch (err) {
        $('#chartUpdated').textContent = '차트를 불러오지 못했어요';
        if (!state.filterList.length) {
          $('#chartList').innerHTML = '';
          $('#chartCount').textContent = '0곡';
          $('#chartError').classList.remove('hidden');
        }
      }
    })();
    loadYouTubeApi();
    setInterval(tick, 250);
    window.__melonDebug = { state, searchState };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
