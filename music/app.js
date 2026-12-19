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
    songs: [],
    genres: [],
    genre: '전체',
    filterList: [],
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

  function trackFromSong(s) {
    return {
      videoId: s.videoId || '',
      title: s.title,
      artist: s.artist || '',
      art: s.albumArt || ytThumb(s.videoId),
      album: s.album || '',
      source: '멜론 TOP100',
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

  function updateChartMeta() {
    const d = new Date(state.data.updatedAt);
    if (isNaN(d.getTime())) return;
    const p = kstParts(d);
    const ymd = `${p.year || d.getFullYear()}.${String(p.month || d.getMonth() + 1).replace(/\D/g, '').padStart(2, '0')}.${String(p.day || d.getDate()).replace(/\D/g, '').padStart(2, '0')}`;
    $('#chartSub').textContent = `멜론 TOP100 · 장르별 인기순 (${ymd})`;
    $('#chartUpdated').textContent = `${p.month}월 ${p.day}일 ${p.dayPeriod || ''} ${p.hour}:${p.minute} 업데이트`.replace(/\s+/g, ' ').trim();
  }

  async function loadData(bust) {
    const res = await fetch('data/melon-top100.json' + (bust ? '?t=' + Date.now() : ''), { cache: bust ? 'no-store' : 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (!data || !Array.isArray(data.songs) || !data.songs.length) throw new Error('empty chart');
    state.data = data;
    state.songs = data.songs;
    buildGenres();
    applyFilter();
    renderChart();
    updateChartMeta();
    refreshHeartsEverywhere();
  }

  async function refreshData() {
    const btn = $('#refreshBtn');
    btn.classList.add('loading');
    btn.disabled = true;
    try {
      await loadData(true);
      $('#chartError').classList.add('hidden');
      toast('최신 차트로 새로고침했어요');
    } catch (err) {
      toast('차트를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
      if (!state.songs.length) $('#chartError').classList.remove('hidden');
    } finally {
      btn.classList.remove('loading');
      btn.disabled = false;
    }
  }

  // ------------------------------------------------------------------ 차트
  function genreParts(str) {
    return (str || '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => (x === '인디음악' ? '인디' : x));
  }

  function buildGenres() {
    const counts = new Map();
    state.songs.forEach((s) => {
      new Set(genreParts(s.genre)).forEach((g) => counts.set(g, (counts.get(g) || 0) + 1));
    });
    const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'));
    state.genres = [{ name: '전체', count: state.songs.length }, ...sorted.map(([name, count]) => ({ name, count }))];
    if (!state.genres.some((g) => g.name === state.genre)) state.genre = '전체';
    renderChips();
  }

  function renderChips() {
    $('#genreChips').innerHTML = state.genres.map((g) =>
      `<button class="chip ${g.name === state.genre ? 'active' : ''}" type="button" role="tab" aria-selected="${g.name === state.genre}" data-genre="${esc(g.name)}">${esc(g.name)} <b>${g.count}</b></button>`
    ).join('');
  }

  function applyFilter() {
    state.filterList = state.genre === '전체'
      ? state.songs.slice()
      : state.songs.filter((s) => genreParts(s.genre).includes(state.genre));
  }

  function renderChart() {
    const wrap = $('#chartList');
    const list = state.filterList;
    $('#chartCount').textContent = `${list.length}곡`;
    if (!list.length) {
      wrap.innerHTML = '<div class="empty">이 장르의 곡이 없어요.</div>';
      return;
    }
    wrap.innerHTML = list.map((s, idx) => `
      <div class="song-row" data-idx="${idx}" data-vid="${esc(s.videoId)}" role="button" tabindex="0">
        <span class="rank ${s.rank <= 3 ? 'top' : ''}" data-rank="${s.rank}">${s.rank}</span>
        <img class="art" loading="lazy" decoding="async" alt="" referrerpolicy="no-referrer" data-vid="${esc(s.videoId)}" src="${esc(s.albumArt || ytThumb(s.videoId))}">
        <div class="meta">
          <div class="title">${esc(s.title)}</div>
          <div class="artist">${esc(s.artist)}</div>
          <div class="album">${esc(s.album || '')}</div>
        </div>
        <button class="heart-btn ${inPlaylist(s.videoId) ? 'on' : ''}" type="button" data-act="heart" data-vid="${esc(s.videoId)}" aria-label="보관함에 추가">${icon(inPlaylist(s.videoId) ? 'favorite' : 'favorite_border')}</button>
      </div>`).join('');
    updatePlayingHighlights();
  }

  function chartTracks() {
    return state.filterList.map(trackFromSong);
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

  function handlePlayerReady() {
    state.playerReady = true;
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
      try { state.player.seekTo(0, true); state.player.playVideo(); } catch (e) { /* noop */ }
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
    $$('#chartList .song-row').forEach((row) => {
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
    const s = state.songs.find((x) => x.videoId === vid);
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
    const chartTracksFound = state.songs.filter((s) => matchSong(s, q)).slice(0, 20).map(trackFromSong);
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

  // ------------------------------------------------------------------ 이벤트
  function bindEvents() {
    // 탭
    $$('.tab').forEach((t) => t.addEventListener('click', () => switchTab(t.dataset.tab)));

    // 차트
    $('#refreshBtn').addEventListener('click', refreshData);
    $('#retryBtn').addEventListener('click', refreshData);
    $('#genreChips').addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      state.genre = chip.dataset.genre;
      renderChips();
      applyFilter();
      renderChart();
    });
    $('#playAllBtn').addEventListener('click', () => {
      const tracks = chartTracks().filter((t) => t.videoId);
      if (!tracks.length) { toast('재생할 곡이 없어요'); return; }
      const firstIdx = chartTracks().findIndex((t) => t.videoId);
      playQueue(chartTracks(), Math.max(0, firstIdx));
    });
    $('#shuffleAllBtn').addEventListener('click', () => {
      const tracks = chartTracks().filter((t) => t.videoId);
      if (!tracks.length) { toast('재생할 곡이 없어요'); return; }
      state.shuffle = true;
      writeLS(LS.shuffle, state.shuffle);
      updateModeButtons();
      const all = chartTracks();
      const valid = all.map((t, i) => (t.videoId ? i : -1)).filter((i) => i >= 0);
      const start = valid[Math.floor(Math.random() * valid.length)];
      playQueue(all, start);
      toast('셔플 재생을 시작했어요');
    });
    $('#chartList').addEventListener('click', (e) => {
      const row = e.target.closest('.song-row');
      if (!row) return;
      const idx = Number(row.dataset.idx);
      const heart = e.target.closest('[data-act="heart"]');
      if (heart) {
        const song = state.filterList[idx];
        if (song) togglePlaylist(trackFromSong(song));
        return;
      }
      const tracks = chartTracks();
      const t = tracks[idx];
      if (!t) return;
      if (!t.videoId) { toast('이 곡은 YouTube 영상이 연결되어 있지 않아요'); return; }
      playQueue(tracks, idx);
      openFull();
    });
    $('#chartList').addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const row = e.target.closest('.song-row');
      if (!row) return;
      e.preventDefault();
      row.click();
    });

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

    loadData(false).catch(() => {
      $('#chartUpdated').textContent = '차트를 불러오지 못했어요';
      $('#chartError').classList.remove('hidden');
    });
    loadYouTubeApi();
    setInterval(tick, 250);
    window.__melonDebug = { state, searchState };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
