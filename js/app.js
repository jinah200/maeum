/* ============================================================
 *  온라인 마음쉼터 — v6
 *  숲길 · 쉼터 10곳 · 예쁜 아바타 · 동물 친구들 · 하이파이브
 *  마음 동전 · 숲속 가게 · 마음 꽃밭 · 마음 날씨 · 빗소리 · 명언 계단
 *  서버: Google Apps Script(시트 모드) / 없으면 로컬 모드(혼자 보기)
 * ============================================================ */
(function () {
  'use strict';

  /* ===================== 기본 도구 ===================== */
  const A = window.ART;
  const QUOTES = window.QUOTES || [];
  const cfg = window.CONFIG || {};
  const sheetMode = !!cfg.APPS_SCRIPT_URL;
  const $ = (id) => document.getElementById(id);
  // 언어: 영어일 때 L(한국어, English) 는 English 를, TR() 은 사전 번역을 돌려줘요
  const I18 = window.I18N || { en: false, nan: false, tx: false, loc: 'ko-KR', L: (k) => k, tr: (k) => k };
  const L = (ko, en, nan) => I18.L(ko, en, nan);
  const NSEP = I18.nan ? '' : ' ';
  const TR = (s) => I18.tr(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (n) => Math.floor(Math.random() * n);
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  const isTouch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
  const compactUI = () => window.innerWidth <= 560;   // 모바일: 인사(하이파이브) 바는 띄우지 않아요
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장 공간 없음 */ } },
  };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const ymd = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

  /* ===================== 상수 ===================== */
  const W = 6380, SPEED = 250, DSPEED = 0.85, NEAR = 130, STAR_AT = 5;
  const KIND_HOPE = '바람', KIND_LETGO = '내려놓기';
  const ADJ = L(['느린', '따뜻한', '조용한', '포근한', '맑은', '다정한', '싱그러운', '잔잔한', '반짝이는', '수줍은', '너그러운', '차분한', '말랑한', '산뜻한', '고요한', '부드러운'],
    ['Slow', 'Warm', 'Quiet', 'Cozy', 'Clear', 'Kind', 'Fresh', 'Calm', 'Sparkly', 'Shy', 'Gentle', 'Still', 'Soft', 'Breezy', 'Peaceful', 'Mellow']);
  const NOUN = L(['걸음', '바람', '새벽', '구름', '오솔길', '햇살', '이슬', '나뭇잎', '달빛', '시냇물', '솔방울', '민들레', '별빛', '도토리', '꽃잎', '숲길'],
    ['Step', 'Breeze', 'Dawn', 'Cloud', 'Trail', 'Sunbeam', 'Dew', 'Leaf', 'Moonlight', 'Brook', 'Pinecone', 'Dandelion', 'Starlight', 'Acorn', 'Petal', 'Path']);
  const EMO = ['', '👋', '💚', '😊', '🙏', '🙌'];
  const ZONES = [
    { id: 'plaza', x: 340, name: '쉼터 광장', short: '광장', icon: '🪧', tint: '#f4e7cf' },
    { id: 'reading', x: 800, name: '마음 글밭', short: '글밭', icon: '📖', tint: '#eaf3da', big: true },
    { id: 'shop', x: 1280, name: '숲속 가게', short: '가게', icon: '🏪', tint: '#d6efe4' },
    { id: 'links', x: 1780, name: '링크 나눔터', short: '링크', icon: '🎁', tint: '#fbdcd9' },
    { id: 'tree', x: 2280, name: '숨 쉬는 나무', short: '숨 고르기', icon: '🌳', tint: '#ddeed0' },
    { id: 'spring', x: 2740, name: '마음 구슬 샘', short: '마음 구슬', icon: '🫧', tint: '#dbecf5' },
    { id: 'lantern', x: 3220, name: '염원 등불터', short: '염원', icon: '🏮', tint: '#fbe6c4', big: true },
    { id: 'garden', x: 3720, name: '마음 꽃밭', short: '꽃밭', icon: '🌷', tint: '#fadde4', big: true },
    { id: 'pond', x: 4200, name: '마음 날씨 연못', short: '마음 날씨', icon: '🪷', tint: '#d6edf2' },
    { id: 'rain', x: 4680, name: '빗소리 정자', short: '빗소리', icon: '☔', tint: '#dfe7ec' },
    { id: 'stair', x: 5160, name: '명언 계단', short: '명언 계단', icon: '🪜', tint: '#f1e4cc' },
    { id: 'temple', x: 5620, name: '고요한 산사', short: '산사', icon: '🏔️', tint: '#e8e2d4', big: true },
    { id: 'hill', x: 6080, name: '별빛 언덕', short: '별빛 언덕', icon: '⭐', tint: '#e6def5' },
  ];
  const zoneById = (id) => ZONES.find((z) => z.id === id);
  const PURPOSES = L(['수업용', '일상 상식', '음악', '기타'], ['For class', 'Fun facts', 'Music', 'Other']);
  const PURPOSE_ICON = ['📚', '💡', '🎵', '🔗'];
  const LEVELS = ['유', '초', '중', '고'];
  const LEVEL_NAME = L(['유치원', '초등', '중등', '고등'], ['Kindergarten', 'Elementary', 'Middle', 'High']);
  const SUBJECTS = ['국', '수', '사', '과', '영', '음', '미', '체', '실', '기타'];
  const SUBJECT_NAME = L(['국어', '수학', '사회', '과학', '영어', '음악', '미술', '체육', '실과', '기타'], ['Korean', 'Math', 'Social Studies', 'Science', 'English', 'Music', 'Art', 'P.E.', 'Practical Arts', 'Other']);

  /* ===================== 나 ===================== */
  let sid = null;
  try { sid = localStorage.getItem('ms_session'); } catch (e) { /* */ }
  if (!sid) {
    sid = 's_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    try { localStorage.setItem('ms_session', sid); } catch (e) { /* */ }
  }
  const LOOK_N = { a: ADJ.length, b: NOUN.length, s: A.SKIN.length, h: A.HAIR.length, hs: A.STYLE_NAMES.length, o: A.OUTFIT.length, ot: A.TYPE_NAMES.length };
  const randomProfile = () => ({ a: randInt(ADJ.length), b: randInt(NOUN.length), s: randInt(3), h: randInt(A.HAIR.length), hs: randInt(6), o: randInt(A.OUTFIT.length), ot: randInt(4) });
  const nameOf = (p) => (p && typeof p.nm === 'string' && p.nm.trim()) ? p.nm.trim() : (ADJ[p.a] + NSEP + NOUN[p.b]);
  function validProfile(p) {
    if (!p || typeof p !== 'object') return null;
    const out = {};
    for (const k in LOOK_N) {
      const v = p[k] === undefined ? 0 : p[k];
      if (!Number.isInteger(v) || v < 0 || v >= LOOK_N[k]) return null;
      out[k] = v;
    }
    if (typeof p.nm === 'string' && p.nm.trim()) out.nm = p.nm.trim().slice(0, 20);
    return out;
  }
  let profile = validProfile(store.get('ms_profile', null));
  const me = { x: 420, d: 0.55, facing: 1, target: null, zone: '', el: null, e: 0, hf: '', ev: 0, emoUntil: 0, pet: null };

  /* ===================== 마음 동전 ===================== */
  const EARN = {
    wish: { name: '염원 올리기', ico: '🏮', each: 5, max: 20 },
    emp: { name: '공감 보내기', ico: '🤍', each: 1, max: 10 },
    star: { name: '내 마음이 별이 됨', ico: '⭐', each: 5, max: 15 },
    hf: { name: '하이파이브', ico: '🙌', each: 2, max: 10 },
    breath: { name: '숨 세 번 고르기', ico: '🌳', each: 1, max: 5 },
    beads: { name: '구슬 한 바퀴', ico: '🫧', each: 1, max: 5 },
    mood: { name: '마음 날씨 남기기', ico: '🪷', each: 2, max: 2 },
    rain: { name: '빗소리 쉼 끝까지', ico: '☔', each: 2, max: 6 },
    stair: { name: '명언 계단 10칸', ico: '🪜', each: 1, max: 22 },
    stairDone: { name: '108계단 지나기', ico: '🎉', each: 10, max: 10 },
    pet: { name: '동물 쓰다듬기', ico: '🐑', each: 1, max: 5 },
    bell: { name: '소원 종 울리기', ico: '🔔', each: 1, max: 3 },
    present: { name: '숲 선물 열기', ico: '🎁', each: 1, max: 3 },
    talk: { name: '마을 친구와 이야기', ico: '💬', each: 1, max: 2 },
    ground: { name: '지금 여기 그라운딩', ico: '🖐️', each: 1, max: 2 },
    awe: { name: '하늘 올려다보기', ico: '🌌', each: 1, max: 2 },
    worry: { name: '걱정 상자 열어 보기', ico: '🗃️', each: 1, max: 2 },
    defuse: { name: '생각 구름 띄우기', ico: '☁️', each: 1, max: 2 },
    kind: { name: '오늘의 친절 미션', ico: '💛', each: 3, max: 3 },
    tap: { name: '탑돌이 한 바퀴', ico: '🗼', each: 1, max: 3 },
    gong: { name: '범종 소리 끝까지 듣기', ico: '🔔', each: 1, max: 3 },
    thanks: { name: '좋은 일 씨앗 심기', ico: '🌰', each: 2, max: 6 },
    water: { name: '마음 정원 물 주기', ico: '💧', each: 2, max: 2 },
  };
  // 염원 분류 (서버 N.CAT 과 같은 순서·개수)
  const WISH_CATS = [
    { ico: '🌱', name: '건강' }, { ico: '👨‍👩‍👧', name: '가족' }, { ico: '🤝', name: '친구' }, { ico: '📚', name: '공부' },
    { ico: '⭐', name: '꿈' }, { ico: '🙏', name: '감사' }, { ico: '🌙', name: '마음' }, { ico: '🍀', name: '그 밖에' },
  ];
  const catOf = (i) => WISH_CATS[clamp(i | 0, 0, WISH_CATS.length - 1)];
  const wallet = Object.assign({ coins: 0, owned: { acc: [0], pet: [0] }, c: 0, p: 0, wornSlots: null, day: '', earn: {}, gift: false }, store.get('ms_wallet', {}) || {});
  if (!wallet.owned || !Array.isArray(wallet.owned.acc)) wallet.owned = { acc: [0], pet: [0] };
  wallet.p = clamp(wallet.p | 0, 0, A.PET.length - 1);
  // 장식을 슬롯별로 여러 개 착용 (예전 단일 장식 wallet.c 은 자동으로 옮겨요)
  if (!wallet.wornSlots || typeof wallet.wornSlots !== 'object') {
    wallet.wornSlots = {};
    const old = clamp(wallet.c | 0, 0, A.ACC.length - 1);
    if (old) wallet.wornSlots[A.ACC_SLOT[old]] = old;
  }
  function wornArr() { return Object.keys(wallet.wornSlots).map((k) => wallet.wornSlots[k] | 0).filter((x) => x >= 1 && x <= 13); }
  function isWorn(id) { return wallet.wornSlots[A.ACC_SLOT[id]] === id; }
  function saveWallet() { store.set('ms_wallet', wallet); }
  // 나의 마음 정원 (이 기기에만 저장 — 서버로 보내지 않아요)
  const mg = Object.assign({ plants: [], lastWater: '', streak: 0 }, store.get('ms_garden', {}) || {});
  if (!Array.isArray(mg.plants)) mg.plants = [];
  function rollDay() { if (wallet.day !== today()) { wallet.day = today(); wallet.earn = {}; saveWallet(); } }
  function renderCoins(bump) {
    $('coinCount').textContent = wallet.coins;
    ['shopCoins', 'gardenCoins', 'walletCoins'].forEach((id) => { const e = $(id); if (e) e.textContent = wallet.coins; });
    if (typeof renderDockSubs === 'function' && $('sub-shop')) $('sub-shop').textContent = '🪙 ' + wallet.coins;
    if (bump) { const c = $('coinBtn'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
  }
  function coinFly(n) {
    const r = $('coinBtn').getBoundingClientRect();
    const f = el('div', 'coin-fly', '+' + n);
    f.style.left = (r.left + r.width / 2 - 10) + 'px'; f.style.top = (r.bottom + 4) + 'px';
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 1300);
  }
  function earn(kind) {
    rollDay();
    const e = EARN[kind]; if (!e) return 0;
    const got = wallet.earn[kind] || 0;
    if (got >= e.max) return 0;
    const add = Math.min(e.each, e.max - got);
    wallet.earn[kind] = got + add; wallet.coins += add;
    saveWallet(); renderCoins(true); coinFly(add); Sound.coin();
    return add;
  }
  function spend(n) {
    if (wallet.coins < n) return false;
    wallet.coins -= n; saveWallet(); renderCoins(true);
    return true;
  }
  const look = () => Object.assign({}, profile || { a: 0, b: 0, s: 0, h: 0, hs: 0, o: 0, ot: 0 }, { worn: wornArr(), p: wallet.p, nm: (profile && profile.nm) || '' });

  /* ===================== 화면 크기 ===================== */
  let vw = 0, vh = 0, bandTop = 0, bandBot = 0, bandH = 1, lmScale = 1, cam = 0;
  function measure() {
    vw = window.innerWidth; vh = window.innerHeight;
    const navH = ($('controls').offsetHeight || 90) + ($('interact').hidden ? 0 : 0);
    bandTop = Math.round(vh * 0.6);
    bandBot = vh - navH - 18;
    if (bandBot - bandTop < 90) bandTop = bandBot - 90;
    bandH = Math.max(60, bandBot - bandTop);
    lmScale = clamp(vh / 820, 0.62, 1.08);
  }

  /* ===================== 사람 ===================== */
  function makePerson(p, isMe) {
    const e = el('div', 'person' + (isMe ? ' me' : ''), '<div class="p-label"><span class="p-zone"></span><span class="p-name"></span></div><div class="flipper"></div>');
    setLook(e, p, isMe);
    return e;
  }
  function setLook(e, p, isMe) {
    e.querySelector('.flipper').innerHTML = A.person(p);
    e.querySelector('.p-name').textContent = (isMe ? '나 · ' : '') + nameOf(p);
  }
  function setZoneIcon(e, zid) { const z = zoneById(zid); e.querySelector('.p-zone').textContent = z ? z.icon : ''; }
  const yOf = (d) => bandTop + d * bandH;
  function placeAt(e, x, d, base, alt) {
    const s = (base || 1) * (0.78 + d * 0.4);
    e.style.transform = `translate3d(${x.toFixed(1)}px,${(yOf(d) - (alt || 0)).toFixed(1)}px,0) scale(${s.toFixed(3)})`;
    e.style.zIndex = String(20 + Math.round(d * 100) + (alt ? 120 : 0));
  }
  function showBubble(e, text, ms, cls) {
    let b = e.querySelector('.bubble');
    if (!b) { b = el('div', 'bubble'); e.appendChild(b); }
    b.className = 'bubble' + (cls ? ' ' + cls : '');
    b.textContent = text; b.hidden = false;
    clearTimeout(e._bt);
    e._bt = setTimeout(() => { b.hidden = true; }, ms || 3000);
  }
  function playHi5(e) { e.classList.remove('hi5'); void e.offsetWidth; e.classList.add('hi5'); setTimeout(() => e.classList.remove('hi5'), 950); }
  function clapAt(x, d) {
    const c = el('div', 'clap', '👏');
    c.style.left = x + 'px'; c.style.top = yOf(d) + 'px';
    $('people').appendChild(c);
    setTimeout(() => c.remove(), 1400);
  }

  /* ===================== 장면 만들기 ===================== */
  const worldEl = $('world'), peopleEl = $('people'), lmLayer = $('landmarks'), decorEl = $('decor'), starfieldEl = $('starfield');
  // 🔭 넓게 보기: 숲을 한 걸음 물러서서 더 넓게 봐요 (큰 화면은 처음부터 넓게)
  let zoom = 1;
  const WIDE_Z = () => (window.innerWidth >= 900 ? 0.72 : 0.84);
  function initZoom() {
    const saved = store.get('ms_wide', null);
    const wide = saved === null ? window.innerWidth >= 1400 : !!saved;
    zoom = wide ? WIDE_Z() : 1;
    document.body.classList.toggle('wide-view', zoom < 1);
  }
  const viewW = () => vw / zoom;
  const camTarget = () => clamp(me.x - viewW() / 2, 0, Math.max(0, W - viewW()));
  function applyWorldTransform() {
    worldEl.style.transformOrigin = '0 ' + bandTop + 'px';
    worldEl.style.transform = `translate3d(${(-cam * zoom).toFixed(1)}px,0,0) scale(${zoom})`;
  }
  function setWide(on) {
    store.set('ms_wide', !!on);
    zoom = on ? WIDE_Z() : 1;
    document.body.classList.toggle('wide-view', zoom < 1);
    cam = camTarget(); applyWorldTransform();
    const b = $('wideBtn'); if (b) { b.classList.toggle('on', zoom < 1); b.title = zoom < 1 ? '가까이 보기' : '넓게 보기'; }
  }
  const lmEls = {};
  const decor = [];
  const gifts = [];
  const GIFT_SPOTS = [570, 1530, 2510, 3470, 4440, 5390, 5880];
  function startShooting() {
    const host = $('shooting');
    const fire = () => {
      if (document.hidden || !document.body.classList.contains('t-night')) return;
      const sh = el('div', 'shoot');
      sh.style.left = rand(40, 90) + '%'; sh.style.top = rand(4, 34) + '%';
      host.appendChild(sh); void sh.offsetWidth; sh.classList.add('go');
      setTimeout(() => sh.remove(), 1300);
    };
    const tick = () => { setTimeout(() => { fire(); tick(); }, rand(9000, 22000)); };
    tick();
  }
  function buildScene() {
    worldEl.style.width = W + 'px';
    const tl = $('treeline');
    for (let i = 0; i < 78; i++) {
      const t = el('div', 'tree' + (Math.random() < 0.4 ? ' pine' : ''));
      t.style.left = Math.round(i * 82 + rand(-24, 24)) + 'px';
      t.style.bottom = (43 + rand(0, 3)).toFixed(1) + '%';
      t.style.transform = `scale(${rand(0.65, 1.35).toFixed(2)})`;
      tl.appendChild(t);
    }
    const cl = $('clouds');
    for (let i = 0; i < 5; i++) {
      const c = el('div', 'cloud'), w = rand(90, 220);
      c.style.width = w + 'px'; c.style.height = (w * 0.4) + 'px';
      c.style.top = rand(6, 28) + '%';
      c.style.animationDuration = rand(60, 120) + 's';
      c.style.animationDelay = (-rand(0, 80)) + 's';
      cl.appendChild(c);
    }
    const ns = $('nightStars');
    for (let i = 0; i < 70; i++) {
      const s = el('i');
      s.style.left = rand(0, 100) + '%'; s.style.top = rand(0, 100) + '%';
      s.style.animationDelay = (-rand(0, 3)) + 's';
      const rr = Math.random();
      if (rr < 0.14) s.className = 'gold'; else if (rr < 0.4) s.className = 'big';
      ns.appendChild(s);
    }
    const ff = $('fireflies');
    for (let i = 0; i < 18; i++) {
      const f = el('div', 'firefly');
      f.style.left = rand(0, 100) + '%'; f.style.top = rand(25, 75) + '%';
      f.style.setProperty('--dx', rand(-25, 25) + 'px'); f.style.setProperty('--dy', rand(-45, -15) + 'px');
      f.style.animationDuration = rand(3, 7) + 's, ' + rand(2, 4) + 's';
      f.style.animationDelay = (-rand(0, 4)) + 's';
      ff.appendChild(f);
    }
    // 빛 입자(bokeh)
    const mo = $('motes');
    for (let i = 0; i < 10; i++) {
      const m = el('div', 'mote');
      const sz = rand(3, 9);
      m.style.width = m.style.height = sz.toFixed(1) + 'px';
      m.style.left = rand(0, 100) + '%'; m.style.top = rand(20, 92) + '%';
      m.style.setProperty('--mx', rand(-40, 40).toFixed(0) + 'px');
      m.style.setProperty('--my', rand(-110, -50).toFixed(0) + 'px');
      m.style.animationDuration = rand(13, 26).toFixed(1) + 's, ' + rand(3, 6).toFixed(1) + 's';
      m.style.animationDelay = (-rand(0, 20)).toFixed(1) + 's, ' + (-rand(0, 4)).toFixed(1) + 's';
      mo.appendChild(m);
    }
    // 땅 반짝임(눈·이슬)
    const gl = el('div', 'ground-glints'); $('scene').insertBefore(gl, $('world'));
    for (let i = 0; i < 14; i++) {
      const g = el('div', 'glint');
      g.style.left = rand(1, 99) + '%'; g.style.bottom = rand(2, 38) + '%';
      g.style.animationDelay = (-rand(0, 3.2)).toFixed(2) + 's';
      gl.appendChild(g);
    }
    const path = el('div', 'path'); decorEl.appendChild(path); decor.push({ el: path, kind: 'path' });
    startShooting();
    const colors = ['#f5b3b8', '#fbe08a', '#c9b6ef', '#ffffff', '#f7c59f'];
    for (let i = 0; i < 120; i++) {
      const r = Math.random();
      let e;
      if (r < 0.35) e = el('div', 'tuft');
      else if (r < 0.8) { e = el('div', 'flower'); e.style.background = colors[randInt(colors.length)]; }
      else { e = el('div', 'sway', A.flower(randInt(6))); e.style.animationDelay = (-rand(0, 3)) + 's'; }
      decorEl.appendChild(e);
      decor.push({ el: e, x: rand(20, W - 20), d: rand(0, 1) });
    }
    // 크리스마스 꾸미기 — 트리·선물·눈사람
    const gcol = ['#d8453e', '#3f8a54', '#5e9bd6', '#f2a9c0', '#c98d5a'];
    const rcol = ['#ffd94e', '#fbf7f2', '#9ccf7c'];
    for (let i = 0; i < 11; i++) {
      const e = el('div', 'xtree', A.XTREE);
      decorEl.appendChild(e); decor.push({ el: e, x: rand(60, W - 60), d: rand(0.08, 0.85) });
    }
    for (let i = 0; i < 20; i++) {
      const e = el('div', 'xgift', A.GIFT);
      e.style.setProperty('--box', gcol[randInt(gcol.length)]); e.style.setProperty('--rib', rcol[randInt(rcol.length)]);
      decorEl.appendChild(e); decor.push({ el: e, x: rand(30, W - 30), d: rand(0, 1) });
    }
    {
      // 광장 옆 큰 축제 트리
      const e = el('div', 'xtree xmega', A.XTREE + '<span class="xm-lights"></span><span class="xm-star">✦</span>');
      decorEl.appendChild(e); decor.push({ el: e, x: 575, d: 0.02 });
    }
    for (let i = 0; i < 5; i++) {
      const e = el('div', 'xsnow', A.SNOWMAN);
      decorEl.appendChild(e); decor.push({ el: e, x: rand(100, W - 100), d: rand(0.1, 0.8) });
    }
    // 숲 선물 상자 — 주우면 좋은 말이 나와요 (날마다 새로 놓여요)
    const gd0 = giftDay();
    GIFT_SPOTS.forEach((gx, i) => {
      const e = el('div', 'giftbox', A.GIFT + '<span class="gb-spark">✨</span>');
      e.style.setProperty('--box', '#f2a9c0'); e.style.setProperty('--rib', '#ffd94e');
      decorEl.appendChild(e);
      const item = { el: e, x: gx, d: 0.22 + (i % 3) * 0.13, kind: 'gift', id: i, got: gd0.got.indexOf(i) >= 0 };
      decor.push(item); gifts.push(item);
    });
    ZONES.forEach((z) => {
      const art = A.LM[z.id];
      const e = el('div', 'landmark' + (z.big ? ' big' : ''));
      e.dataset.zone = z.id;
      e.innerHTML = `<svg viewBox="0 0 ${art.vb[0]} ${art.vb[1]}" aria-hidden="true">${art.svg}</svg>` +
        `<div class="lm-label">${z.icon} ${z.name}</div>` +
        `<button class="lm-prompt" type="button">${isTouch ? '눌러서 들어가기' : 'Enter 로 들어가기'}</button>`;
      e.querySelector('.lm-prompt').addEventListener('click', (ev) => { ev.stopPropagation(); enterZone(z.id); });
      lmLayer.appendChild(e);
      lmEls[z.id] = e;
    });
    // 아래 바로가기
    const track = $('dockTrack');
    ZONES.forEach((z) => {
      const b = el('button', 'dock-btn' + (z.big ? ' big' : ''));
      b.type = 'button'; b.dataset.go = z.id;
      b.innerHTML = `<span class="dock-ico" style="--tint:${z.tint}">${z.icon}</span><span class="dock-name">${z.short}</span><span class="dock-sub" id="sub-${z.id}"></span>` + (z.big ? '<span class="dock-flag">NEW</span>' : '');
      b.addEventListener('click', () => { b.blur(); warpTo(z.id); });
      track.appendChild(b);
    });
  }
  // 빠른 이동 — 걷지 않고 바로 그곳으로 가서 입장해요 (부드러운 전환)
  let warpBusy = false;
  function warpTo(id) {
    const z = zoneById(id); if (!z || warpBusy) return;
    setStroll(false); me.target = null; for (const k in keys) keys[k] = false;
    if (Math.abs(me.x - z.x) < NEAR * 0.9) { enterZone(id); return; } // 이미 가까우면 바로
    warpBusy = true;
    let fade = $('warpFade');
    if (!fade) { fade = el('div', 'warp-fade'); fade.id = 'warpFade'; document.body.appendChild(fade); }
    fade.classList.remove('show'); void fade.offsetWidth; fade.classList.add('show');
    setTimeout(() => {
      me.facing = z.x > me.x ? 1 : -1;
      me.x = clamp(z.x - me.facing * 56, 40, W - 40); me.d = 0.5;
      cam = camTarget();
      applyWorldTransform();
      placeAt(me.el, me.x, me.d);
      enterZone(id);
      setTimeout(() => { fade.classList.remove('show'); warpBusy = false; }, 120);
    }, 230);
  }
  function layout() {
    ZONES.forEach((z) => {
      const art = A.LM[z.id], e = lmEls[z.id];
      const w = art.w, h = w * art.vb[1] / art.vb[0];
      e.style.width = w + 'px';
      e.style.left = (z.x - w / 2) + 'px';
      e.style.top = (bandTop - h + 14) + 'px';
      e.style.transform = `scale(${lmScale.toFixed(3)})`;
    });
    decor.forEach((it) => {
      if (it.kind === 'path') { it.el.style.top = (bandTop + bandH * 0.42 - 14) + 'px'; it.el.style.zIndex = '1'; return; }
      if (it.kind === 'gift') { it.el.style.display = it.got ? 'none' : ''; if (it.got) return; }
      it.el.style.left = it.x.toFixed(0) + 'px';
      it.el.style.top = yOf(it.d).toFixed(0) + 'px';
      it.el.style.zIndex = String(2 + Math.round(it.d * 9));
    });
    renderStarfield();
    renderGardenBed();
  }

  /* ===================== 숲지기 새싹 ===================== */
  const npc = { x: 470, d: 0.06, el: null, line: 0, k: 'npc' };
  const NPC_LINES = ['어서 와요. 천천히 둘러봐요 🌱', '가까이 와서 하이파이브 해요!', '마음 동전은 가게랑 꽃밭에서 써요.', '명언 계단은 끝없이 이어져요. 어디까지 오를까요?', '마음이 무거우면 등불터에 내려놓고 가요.'];
  function spawnNpc() {
    const e = el('div', 'person npc', '<div class="p-label">🌱 숲지기 새싹</div>' + A.SPROUT);
    peopleEl.appendChild(e);
    npc.el = e;
  }
  function npcTalk() { showBubble(npc.el, NPC_LINES[npc.line++ % NPC_LINES.length], 3600); }

  /* ===================== 숲의 동물들 ===================== */
  const CRITTERS = [
    ['sheep', 3, 'walk', [14, 26], 1],
    ['rabbit', 4, 'hop', [45, 75], 1],
    ['deer', 2, 'walk', [18, 30], 1],
    ['squirrel', 2, 'hop', [55, 85], 1],
    ['bloom', 3, 'walk', [10, 18], 1],
    ['fairy', 3, 'fly', [26, 44], 1],
    ['butterfly', 6, 'fly', [30, 60], 1],
  ];
  const PETALS = ['#ffb3c7', '#ffd36e', '#c8b4f2', '#9fd3f5', '#ffc09a'];
  const WINGS = ['#ffc6e0', '#ffe08a', '#bfe3ff', '#d9c6ff', '#c9f0b8', '#ffd0a8'];
  const critters = [];
  function makeCritterEl(kind, cls) {
    const art = A.ANIMAL[kind];
    const e = el('div', 'critter ' + (cls || ''), `<div class="art">${art.svg}</div>`);
    e.style.width = art.w + 'px'; e.style.height = art.h + 'px';
    e.style.margin = `${-art.h}px 0 0 ${-art.w / 2}px`;
    e.style.transformOrigin = `${art.w / 2}px ${art.h}px`;
    return e;
  }
  function spawnCritters() {
    CRITTERS.forEach(([kind, n, mode, sp]) => {
      for (let i = 0; i < n; i++) {
        const e = makeCritterEl(kind, kind === 'fairy' ? 'fairy' : '');
        if (kind === 'bloom') e.style.setProperty('--petal', PETALS[randInt(PETALS.length)]);
        if (kind === 'butterfly') e.style.setProperty('--wing', WINGS[randInt(WINGS.length)]);
        peopleEl.appendChild(e);
        const c = { el: e, kind, mode, x: rand(500, W - 200), d: rand(0.05, 0.95), dir: Math.random() < 0.5 ? -1 : 1,
          speed: rand(sp[0], sp[1]), pause: rand(0, 3), alt: mode === 'fly' ? rand(kind === 'fairy' ? 90 : 30, kind === 'fairy' ? 170 : 110) : 0, ph: rand(0, 6), petAt: 0 };
        if (mode === 'fly') c.baseAlt = c.alt;
        e.addEventListener('pointerdown', (ev) => { ev.stopPropagation(); petCritter(c); });
        critters.push(c);
      }
    });
  }
  const CRITTER_LINES = { sheep: '음메~', rabbit: '깡총!', deer: '사뿐', squirrel: '도토리 좋아', bloom: '살랑살랑', fairy: '반짝반짝 ✨', butterfly: '팔랑' };
  function petCritter(c) {
    const h = el('div', 'heart-pop', '💗');
    h.style.left = c.x + 'px'; h.style.top = (yOf(c.d) - c.alt) + 'px'; h.style.zIndex = '400';
    peopleEl.appendChild(h); setTimeout(() => h.remove(), 1000);
    c.pause = 2.5;
    Sound.tok();
    const now = Date.now();
    if (now - c.petAt > 30000) { c.petAt = now; if (earn('pet')) toast(CRITTER_LINES[c.kind] + ' 동물 친구가 좋아해요'); }
  }
  function updateCritters(dt, t) {
    critters.forEach((c) => {
      const moving = c.pause <= 0;
      if (!moving) c.pause -= dt;
      else {
        c.x += c.dir * c.speed * dt;
        if (c.mode !== 'fly') c.d = clamp(c.d + Math.sin(t * 0.0007 + c.ph) * 0.02 * dt, 0, 1);
        if (c.x < 120) { c.x = 120; c.dir = 1; }
        if (c.x > W - 120) { c.x = W - 120; c.dir = -1; }
        if (Math.random() < 0.18 * dt) c.dir *= -1;
        if (c.mode !== 'fly' && Math.random() < (c.mode === 'hop' ? 0.5 : 0.15) * dt) c.pause = rand(1, c.mode === 'hop' ? 2.5 : 4.5);
      }
      if (c.mode === 'fly') c.alt = c.baseAlt + Math.sin(t * 0.0016 + c.ph) * 18;
      c.el.classList.toggle('flip', c.dir > 0);
      c.el.classList.toggle(c.mode, c.mode === 'fly' || moving);
      placeAt(c.el, c.x, c.d, 0.95, c.alt);
    });
  }

  /* ===================== 따라다니는 동물 친구 ===================== */
  function setPet(owner, p) {
    if (owner.pet && owner.pet.p === p) return;
    if (owner.pet) { owner.pet.el.remove(); owner.pet = null; }
    if (!p || !A.PET_ART[p]) return;
    const kind = A.PET_ART[p];
    const e = makeCritterEl(kind, 'pet');
    if (kind === 'butterfly') e.style.setProperty('--wing', '#ffd0a8');
    peopleEl.appendChild(e);
    owner.pet = { el: e, p, x: owner.x - 40, d: owner.d, fly: kind === 'butterfly', scale: A.PET_SCALE[p] || 0.6 };
  }
  function updatePet(owner, facing, dt, t) {
    const pt = owner.pet; if (!pt) return;
    const tx = owner.x - facing * 46, td = clamp(owner.d + 0.03, 0, 1);
    const dx = tx - pt.x;
    pt.x += dx * Math.min(1, dt * 4); pt.d += (td - pt.d) * Math.min(1, dt * 4);
    const moving = Math.abs(dx) > 3;
    pt.el.classList.toggle('flip', facing > 0);
    pt.el.classList.toggle(pt.fly ? 'fly' : 'hop', pt.fly || moving);
    placeAt(pt.el, pt.x, pt.d, pt.scale * 1.3, pt.fly ? 60 + Math.sin(t * 0.004) * 8 : 0);
  }

  /* ===================== 숲 소리 ===================== */
  const Sound = (function () {
    let ctx, master, sfx, ambG, on = false, windStarted = false, birdTimer = null, amb = null;
    function ensure() {
      if (ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      sfx = ctx.createGain(); sfx.gain.value = 0.8; sfx.connect(ctx.destination);
      ambG = ctx.createGain(); ambG.gain.value = 0; ambG.connect(ctx.destination);
    }
    function noiseBuf(kind) {
      const size = 2 * ctx.sampleRate, buf = ctx.createBuffer(1, size, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < size; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'white') d[i] = w;
        else { d[i] = (last + 0.02 * w) / 1.02; last = d[i]; d[i] *= 3; }
      }
      return buf;
    }
    function loopSrc(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; return s; }
    function startWind() {
      const src = loopSrc(noiseBuf('brown'));
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 480;
      const g = ctx.createGain(); g.gain.value = 0.07;
      src.connect(lp); lp.connect(g); g.connect(master); src.start();
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lg = ctx.createGain(); lg.gain.value = 0.035; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    }
    function chirp() {
      if (!on) return;
      const t = ctx.currentTime, notes = 2 + randInt(3), base = rand(1700, 3000);
      let dest = master;
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = rand(-0.8, 0.8); p.connect(master); dest = p; }
      for (let n = 0; n < notes; n++) {
        const st = t + n * 0.09, f = base * (1 + rand(-0.1, 0.2));
        const o = ctx.createOscillator(); o.type = 'sine';
        o.frequency.setValueAtTime(f * 0.8, st); o.frequency.exponentialRampToValueAtTime(f * 1.25, st + 0.04); o.frequency.exponentialRampToValueAtTime(f * 0.9, st + 0.085);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, st); g.gain.linearRampToValueAtTime(0.1, st + 0.012); g.gain.exponentialRampToValueAtTime(0.001, st + 0.09);
        o.connect(g); g.connect(dest); o.start(st); o.stop(st + 0.1);
      }
      birdTimer = setTimeout(chirp, rand(2600, 9000));
    }
    function toggle() {
      ensure(); if (!ctx) return false;
      if (ctx.state === 'suspended') ctx.resume();
      on = !on;
      if (on) {
        if (!windStarted) { startWind(); windStarted = true; }
        master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 0.6);
        chirp();
      } else { master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4); clearTimeout(birdTimer); }
      return on;
    }
    function tone(freqs, gap, vol, len, type, force) {
      if ((!on && !force) || !ctx) return;
      const t = ctx.currentTime;
      freqs.forEach((f, i) => {
        const st = t + i * gap, o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, st); g.gain.linearRampToValueAtTime(vol, st + 0.015); g.gain.exponentialRampToValueAtTime(0.001, st + len);
        o.connect(g); g.connect(sfx); o.start(st); o.stop(st + len + 0.05);
      });
    }
    function clap() {
      if (!on || !ctx) return;
      const t = ctx.currentTime, src = ctx.createBufferSource();
      src.buffer = noiseBuf('white');
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      src.connect(bp); bp.connect(g); g.connect(sfx); src.start(t); src.stop(t + 0.2);
      tone([784, 1046.5], 0.08, 0.08, 0.4);
    }
    // 빗소리 정자: 소리 켜기와 상관없이 직접 고른 소리를 틀어요
    // 전자음 없이, 부드럽게 걸러낸 '소음'으로 빗소리·시냇물·모닥불을 만들어요.
    function noiseBurst(dest, t, dur, vol, type, freq, q) {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf('white');
      const bp = ctx.createBiquadFilter(); bp.type = type; bp.frequency.value = freq; if (q) bp.Q.value = q;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.01, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      src.connect(bp); bp.connect(g); g.connect(dest); src.start(t); src.stop(t + dur + 0.05);
    }
    function ambient(kind) {
      ensure(); if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      stopAmbient(true);
      const nodes = [];
      // 바탕 소리
      const src = loopSrc(noiseBuf('brown'));
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      if (kind === 'rain') {
        // 부드러운 빗줄기: 낮게 걸러낸 쉬——
        f.type = 'lowpass'; f.frequency.value = 1500; f.Q.value = 0.3; g.gain.value = 0.3;
      } else if (kind === 'stream') {
        // 졸졸 흐르는 시냇물: 중간 대역이 천천히 흔들려요
        f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 0.6; g.gain.value = 0.34;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.18; const lg = ctx.createGain(); lg.gain.value = 180;
        lfo.connect(lg); lg.connect(f.frequency); lfo.start(); nodes.push(lfo);
      } else if (kind === 'forest') {
        // 숲: 나뭇잎 사이로 지나가는 바람 (천천히 커졌다 작아져요)
        f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 0.4; g.gain.value = 0.16;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 0.1;
        lfo.connect(lg); lg.connect(g.gain); lfo.start(); nodes.push(lfo);
      } else if (kind === 'waves') {
        // 파도: 8초쯤마다 밀려왔다 물러가요
        f.type = 'lowpass'; f.frequency.value = 650; f.Q.value = 0.3; g.gain.value = 0.26;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.12; const lg = ctx.createGain(); lg.gain.value = 0.22;
        lfo.connect(lg); lg.connect(g.gain); lfo.start(); nodes.push(lfo);
      } else {
        // 모닥불: 낮고 따뜻한 울림
        f.type = 'lowpass'; f.frequency.value = 360; g.gain.value = 0.5;
      }
      src.connect(f); f.connect(g); g.connect(ambG); src.start(); nodes.push(src);
      let timer = null;
      const tick = () => {
        const t = ctx.currentTime;
        if (kind === 'fire') {
          // 탁탁 — 걸러낸 소음 짧은 터짐
          noiseBurst(ambG, t, rand(0.015, 0.05), rand(0.06, 0.2), 'highpass', rand(1400, 3200), 0.5);
          if (Math.random() < 0.25) noiseBurst(ambG, t + 0.02, 0.02, 0.12, 'bandpass', rand(600, 1200), 1);
          timer = setTimeout(tick, rand(80, 500));
        } else if (kind === 'forest') {
          // 짹짹 — 멀리서 들리는 새소리
          const n = 2 + randInt(3), base = rand(2300, 3400);
          for (let i = 0; i < n; i++) {
            const st = t + i * rand(0.09, 0.16), o = ctx.createOscillator(), bg = ctx.createGain();
            o.type = 'sine'; o.frequency.setValueAtTime(base, st); o.frequency.exponentialRampToValueAtTime(base * rand(1.15, 1.45), st + 0.07);
            bg.gain.setValueAtTime(0.0001, st); bg.gain.linearRampToValueAtTime(rand(0.012, 0.03), st + 0.015); bg.gain.exponentialRampToValueAtTime(0.0005, st + 0.1);
            o.connect(bg); bg.connect(ambG); o.start(st); o.stop(st + 0.12);
          }
          timer = setTimeout(tick, rand(1400, 4200));
        } else if (kind === 'waves') {
          // 쏴— 부서지는 물거품
          noiseBurst(ambG, t, rand(1.4, 2.4), rand(0.02, 0.04), 'highpass', rand(1800, 3000), 0.3);
          timer = setTimeout(tick, rand(5500, 9000));
        } else if (kind === 'rain') {
          // 톡 — 부드러운 물방울
          noiseBurst(ambG, t, rand(0.04, 0.09), rand(0.015, 0.05), 'bandpass', rand(900, 2000), 1.2);
          timer = setTimeout(tick, rand(90, 320));
        } else {
          // 또르르 — 물 구르는 소리
          noiseBurst(ambG, t, rand(0.05, 0.12), rand(0.02, 0.05), 'bandpass', rand(1400, 2800), 2);
          timer = setTimeout(tick, rand(180, 600));
        }
      };
      tick();
      ambG.gain.cancelScheduledValues(ctx.currentTime);
      ambG.gain.setValueAtTime(0, ctx.currentTime);
      ambG.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 1.4);
      amb = { nodes, stop() { clearTimeout(timer); nodes.forEach((n) => { try { n.stop(); } catch (e) { /* */ } }); } };
    }
    function stopAmbient(now) {
      if (!amb || !ctx) return;
      const a = amb; amb = null;
      if (now) { a.stop(); return; }
      ambG.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
      setTimeout(() => a.stop(), 900);
    }
    return {
      toggle, clap, ambient, stopAmbient,
      tok() { tone([430], 0, 0.2, 0.18); },
      drip() { tone([720, 1040], 0, 0.22, 0.12); },
      step(i) { tone([392 + (i % 8) * 33], 0, 0.12, 0.16, 'triangle'); },
      coin() { tone([988, 1318.5], 0.07, 0.08, 0.3, 'triangle'); },
      chime(soft, force) { tone(soft ? [523.25, 659.25] : [523.25, 659.25, 783.99, 1046.5], 0.12, soft ? 0.07 : 0.11, 1.2, 'sine', force); },
      // 싱잉볼 같은 맑고 긴 종소리 (소리 꺼져 있어도 이 순간엔 들려줘요)
      bell() {
        ensure(); if (!ctx) return;
        if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime, base = 330, partials = [1, 2.0, 2.76, 3.98];
        partials.forEach((m, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = base * m * (1 + (i ? 0.004 : 0));
          const vol = 0.14 / (i + 1);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(vol, t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0008, t + 4.2 - i * 0.5);
          o.connect(g); g.connect(sfx); o.start(t); o.stop(t + 4.4);
        });
        // 은은한 맥놀이
        const o2 = ctx.createOscillator(), g2 = ctx.createGain();
        o2.type = 'sine'; o2.frequency.value = base * 1.004;
        g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(0.05, t + 0.03); g2.gain.exponentialRampToValueAtTime(0.0008, t + 3.6);
        o2.connect(g2); g2.connect(sfx); o2.start(t); o2.stop(t + 3.8);
      },
      // 범종 — 낮게 웅 울리며 맥놀이(소리가 커졌다 작아졌다)가 길게 이어져요
      gong() {
        ensure(); if (!ctx) return;
        if (ctx.state === 'suspended') ctx.resume();
        const t = ctx.currentTime, base = 128, len = 9.5;
        // 당목이 종에 닿는 둔탁한 소리
        const th = ctx.createBufferSource(); th.buffer = noiseBuf('brown');
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
        const tg = ctx.createGain(); tg.gain.setValueAtTime(0.0001, t); tg.gain.linearRampToValueAtTime(0.5, t + 0.01); tg.gain.exponentialRampToValueAtTime(0.0005, t + 0.35);
        th.connect(lp); lp.connect(tg); tg.connect(sfx); th.start(t); th.stop(t + 0.4);
        // [배수, 세기, 지속]
        [[0.5, 0.20, len], [0.506, 0.16, len], [1, 0.16, len * 0.8], [1.19, 0.07, len * 0.55], [1.5, 0.05, len * 0.5],
          [2, 0.06, len * 0.45], [2.63, 0.035, len * 0.3], [3.31, 0.02, len * 0.22]].forEach(([m, v, d]) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine'; o.frequency.value = base * m;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(v, t + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0006, t + d);
          o.connect(g); g.connect(sfx); o.start(t); o.stop(t + d + 0.1);
        });
      },
    };
  })();

  /* ===================== 배경음악 (잔잔한 클래식 피아노) ===================== */
  // 저작권이 끝난 클래식 곡을 부드러운 피아노 음색으로 직접 연주해요 (녹음 파일 없음)
  const Music = (function () {
    const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
    const hz = (n) => { const m = /^([A-G][#b]?)(\d)$/.exec(n); if (!m) return 0; const midi = (+m[2] + 1) * 12 + NOTE[m[1]]; return 440 * Math.pow(2, (midi - 69) / 12); };
    // 곡 = 박자표(bpm) + 음표 목록 [시작 박, 음, 울림(박), 세기]
    function bach() {
      const bars = [
        ['C4', 'E4', 'G4', 'C5', 'E5'], ['C4', 'D4', 'A4', 'D5', 'F5'], ['B3', 'D4', 'G4', 'D5', 'F5'], ['C4', 'E4', 'G4', 'C5', 'E5'],
        ['C4', 'E4', 'A4', 'E5', 'A5'], ['C4', 'D4', 'F#4', 'A4', 'D5'], ['B3', 'D4', 'G4', 'D5', 'G5'], ['B3', 'C4', 'E4', 'G4', 'C5'],
        ['A3', 'C4', 'E4', 'G4', 'C5'], ['D3', 'A3', 'D4', 'F#4', 'C5'], ['G3', 'B3', 'D4', 'G4', 'B4'], ['G3', 'Bb3', 'E4', 'G4', 'C#5'],
        ['F3', 'A3', 'D4', 'A4', 'D5'], ['F3', 'Ab3', 'D4', 'F4', 'B4'], ['E3', 'G3', 'C4', 'G4', 'C5'], ['E3', 'F3', 'A3', 'C4', 'F4'],
        ['D3', 'F3', 'A3', 'C4', 'F4'], ['G2', 'D3', 'G3', 'B3', 'F4'], ['C3', 'E3', 'G3', 'C4', 'E4'],
      ];
      const ev = [];
      bars.forEach((n, bi) => {
        for (let h = 0; h < 2; h++) {
          const t = bi * 4 + h * 2;
          ev.push([t, n[0], 2.2, 0.5], [t + 0.25, n[1], 1.9, 0.36]);
          [2, 3, 4, 2, 3, 4].forEach((k, j) => ev.push([t + 0.5 + j * 0.25, n[k], 0.9, 0.28]));
        }
      });
      const end = bars.length * 4;
      ['C3', 'G3', 'C4', 'E4', 'G4', 'C5'].forEach((n, i) => ev.push([end + i * 0.12, n, 5, 0.32]));
      return { bpm: 64, len: end + 7, ev };
    }
    function satie() {
      const ev = [], bar = (i) => i * 3;
      const lh = (i) => (i % 2 === 0 ? [['G2'], ['B3', 'D4', 'F#4']] : [['D2'], ['A3', 'C#4', 'F#4']]);
      const total = 24;
      for (let i = 0; i < total; i++) {
        const [b, ch] = lh(i), t = bar(i);
        ev.push([t, b[0], 3.4, 0.4]);
        ch.forEach((n, k) => ev.push([t + 1 + k * 0.02, n, 2.3, 0.2]));
      }
      const phrase = [[1, 'F#5', 1], [2, 'A5', 1], [3, 'G5', 1], [4, 'F#5', 1], [5, 'C#5', 1], [6, 'B4', 1], [7, 'C#5', 1], [8, 'D5', 1], [9, 'A4', 3], [12, 'F#4', 6]];
      [4, 14].forEach((startBar) => phrase.forEach(([b, n, d]) => ev.push([bar(startBar) + b, n, d + 0.8, 0.34])));
      return { bpm: 66, len: bar(total) + 2, ev };
    }
    function canon() {
      const chords = [['D3', 'D4', 'F#4', 'A4'], ['A2', 'C#4', 'E4', 'A4'], ['B2', 'D4', 'F#4', 'B4'], ['F#2', 'C#4', 'F#4', 'A4'],
        ['G2', 'D4', 'G4', 'B4'], ['D2', 'D4', 'F#4', 'A4'], ['G2', 'D4', 'G4', 'B4'], ['A2', 'C#4', 'E4', 'A4']];
      const lines = [null, ['F#5', 'E5', 'D5', 'C#5', 'B4', 'A4', 'B4', 'C#5'], ['D5', 'C#5', 'B4', 'A4', 'G4', 'F#4', 'G4', 'E4']];
      const plan = [[0], [1], [2], [1, 2], [1]];
      const ev = [];
      plan.forEach((ls, ci) => {
        chords.forEach((c, k) => {
          const t = ci * 16 + k * 2;
          ev.push([t, c[0], 2.4, 0.42]);
          [1, 2, 3].forEach((j, q) => ev.push([t + 0.5 + q * 0.5, c[j], 1.3, 0.22]));
          ls.forEach((li) => { if (lines[li]) ev.push([t, lines[li][k], 2.5, li === 1 ? 0.34 : 0.28]); });
        });
      });
      return { bpm: 56, len: plan.length * 16 + 2, ev };
    }
    function brahms() {
      const mel = [
        ['E4', .5], ['E4', .5], ['G4', 2], ['E4', .5], ['E4', .5], ['G4', 2], ['E4', .5], ['G4', .5], ['C5', 1], ['B4', 1.5], ['A4', .5],
        ['A4', 1], ['G4', 1], ['D4', .5], ['E4', .5], ['F4', 1], ['D4', 1], ['D4', .5], ['E4', .5], ['F4', 2], ['D4', .5], ['F4', .5],
        ['B4', .5], ['A4', .5], ['G4', 1], ['B4', 1], ['C5', 2], ['C4', .5], ['C4', .5], ['C5', 2], ['A4', .5], ['F4', .5], ['G4', 2], ['E4', .5], ['C4', .5],
        ['F4', 1], ['G4', 1], ['A4', 1], ['G4', 2], ['C4', .5], ['C4', .5], ['C5', 2], ['A4', .5], ['F4', .5], ['G4', 2], ['E4', .5], ['C4', .5],
        ['F4', 1], ['E4', 1], ['D4', 1], ['C4', 3],
      ];
      const ev = []; let t = 0;
      mel.forEach(([n, d]) => { ev.push([t, n, d + 0.6, 0.34]); t += d; });
      const harm = ['C', 'C', 'F', 'G', 'G', 'G', 'G', 'C', 'F', 'C', 'F', 'C', 'F', 'C', 'G', 'C'];
      const H = { C: ['C3', 'E3', 'G3'], F: ['F2', 'A3', 'C4'], G: ['G2', 'B3', 'D4'] };
      harm.forEach((h, i) => {
        const b0 = 1 + i * 3, c = H[h];
        ev.push([b0, c[0], 3.2, 0.3]);
        [1, 2].forEach((q) => { ev.push([b0 + q, c[1], 1, 0.13]); ev.push([b0 + q, c[2], 1, 0.13]); });
      });
      return { bpm: 76, len: t + 3, ev };
    }
    const TRACKS = {
      bach: { name: L('바흐 · 평균율 전주곡 C장조', 'Bach · Prelude in C major'), sub: L('맑게 흐르는 피아노', 'Flowing, clear piano'), ico: '🎹', make: bach },
      satie: { name: L('사티 · 짐노페디 1번', 'Satie · Gymnopédie No. 1'), sub: L('느리고 고요하게', 'Slow and still'), ico: '🌙', make: satie },
      canon: { name: L('파헬벨 · 캐논', 'Pachelbel · Canon in D'), sub: L('따뜻하게 이어지는 화음', 'Warm, flowing harmony'), ico: '🌿', make: canon },
      brahms: { name: L('브람스 · 자장가', 'Brahms · Lullaby'), sub: L('포근한 자장가', 'A cozy lullaby'), ico: '🧸', make: brahms },
    };

    let ctx, master, verb, wet, on = '', timer = null, piece = null, startAt = 0, idx = 0, loopN = 0;
    function makeVerb() {
      const len = Math.floor(3.2 * ctx.sampleRate), buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
      const c = ctx.createConvolver(); c.buffer = buf; return c;
    }
    function ensure() {
      if (ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
      verb = makeVerb(); wet = ctx.createGain(); wet.gain.value = 0.32; verb.connect(wet); wet.connect(master);
    }
    // 부드러운 피아노: 기음 + 배음(조금씩 늘어난 음정), 빠른 타건, 자연스러운 감쇠, 따뜻한 필터
    function piano(f, t, hold, vel) {
      if (!f) return;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(5200, 700 + f * 3.2); lp.Q.value = 0.2;
      const out = ctx.createGain(); out.gain.value = 1;
      lp.connect(out); out.connect(master); out.connect(verb);
      const life = Math.max(1.2, Math.min(5.5, 6.2 - Math.log2(f / 110) * 1.25));
      const endT = t + Math.min(hold, life) + 0.45;
      [[1, 1], [2, 0.38], [3, 0.14], [4, 0.06]].forEach(([m, a]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f * m * (1 + 0.0004 * m * m);
        const pk = vel * a * 0.22, dec = life / (0.7 + 0.5 * m);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(pk, t + 0.007);
        g.gain.exponentialRampToValueAtTime(pk * 0.35, t + 0.25);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0001, pk * 0.02), t + 0.25 + dec);
        g.gain.setTargetAtTime(0.0001, Math.min(endT - 0.4, t + 0.25 + dec), 0.12);
        o.connect(g); g.connect(lp); o.start(t); o.stop(endT + 0.3);
      });
    }
    function tick() {
      if (!piece) return;
      const spb = 60 / piece.bpm, horizon = ctx.currentTime + 1.4;
      while (idx < piece.ev.length) {
        const e = piece.ev[idx], at = startAt + e[0] * spb + (Math.random() - 0.5) * 0.012;
        if (at > horizon) break;
        if (at > ctx.currentTime - 0.05) piano(hz(e[1]), Math.max(at, ctx.currentTime + 0.01), e[2] * spb, e[3] * (0.94 + Math.random() * 0.12));
        idx++;
      }
      if (idx >= piece.ev.length && ctx.currentTime > startAt + piece.len * spb) {
        // 한 번 끝나면 숨 한 번 쉬고 처음부터
        loopN++; startAt = ctx.currentTime + 1.6; idx = 0;
      }
      timer = setTimeout(tick, 350);
    }
    function play(key) {
      if (!TRACKS[key]) key = 'off';
      if (key === on) return on;
      stop(true);
      if (key === 'off') { on = ''; return ''; }
      ensure(); if (!ctx) return '';
      if (ctx.state === 'suspended') ctx.resume();
      on = key;
      piece = TRACKS[key].make(); piece.ev.sort((x, y) => x[0] - y[0]);
      idx = 0; loopN = 0; startAt = ctx.currentTime + 0.3;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.62, ctx.currentTime + 1.6);
      tick();
      return on;
    }
    function stop(silent) {
      clearTimeout(timer); timer = null; piece = null;
      if (ctx && master) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(0.0001, ctx.currentTime, silent ? 0.05 : 0.25); }
      if (!silent) on = '';
    }
    return { play, stop, TRACKS, current: () => on };
  })();

  /* ===================== 서버 통신 ===================== */
  async function sheetFetch(options) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(cfg.APPS_SCRIPT_URL, Object.assign({ signal: ctrl.signal }, options));
      return await res.json();
    } finally { clearTimeout(timer); }
  }
  function sheetPost(payload) {
    // text/plain 으로 보내면 브라우저의 사전요청 없이 Apps Script 로 전달됩니다.
    return sheetFetch({ method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) });
  }

  /* ===================== 상태 ===================== */
  const state = { wishes: [], stars: { count: 0, recent: [] }, flowers: [], mood: [0, 0, 0, 0, 0, 0], links: [], thoughts: [], thanks: [] };
  const seen = new Set();
  // 방금 내가 올렸는데 아직 서버 목록에 안 뜬 염원 (사라짐 방지)
  const myRecent = new Map();
  const seenByServer = new Set(); // 서버가 한 번이라도 돌려준 염원 id
  // 링크·생각도 올린 직후 사라지지 않도록 잠깐 붙잡아 둬요
  const recentPost = { links: new Map(), thoughts: new Map(), thanks: new Map() };
  const seenPost = { links: new Set(), thoughts: new Set(), thanks: new Set() };
  function rememberPost(kind, item) { if (item && item.id) recentPost[kind].set(item.id, { it: item, t: Date.now() }); }
  function mergeRecentPost(kind) {
    const now = Date.now(), rep = reported(), arr = state[kind], seen2 = seenPost[kind];
    arr.forEach((x) => { if (x.id) seen2.add(x.id); });
    recentPost[kind].forEach((v, id) => {
      if (seen2.has(id) || rep[id] || now - v.t > 90000) { recentPost[kind].delete(id); return; }
      if (!arr.some((x) => x.id === id)) arr.unshift(v.it);
    });
  }
  function rememberMine(w) { if (w && w.id) myRecent.set(w.id, { w: w, t: Date.now() }); }
  function mergeMyRecent() {
    const now = Date.now();
    const rep = reported();
    myRecent.forEach((v, id) => {
      // 서버가 이미 아는 글이면(목록에 있었든, 숨김/별이 됐든) 서버 말을 따름
      if (seenByServer.has(id) || rep[id] || now - v.t > 90000) { myRecent.delete(id); return; }
      // 아직 서버 목록에 안 나타난 '막 올린' 글만 잠깐 끼워 넣어요
      if (!state.wishes.some((x) => x.id === id)) state.wishes.unshift(v.w);
    });
  }
  let visitsToday = 0, online = 1, presenceOk = false;
  const normKind = (k) => (k === KIND_LETGO ? KIND_LETGO : KIND_HOPE);
  function normWish(w) {
    if (typeof w === 'string') return { id: '', text: w, kind: KIND_HOPE, empathy: 0, cat: 0, at: 0 };
    return { id: String(w.id || ''), text: String(w.text || w.content || ''), kind: normKind(w.kind), empathy: Number(w.empathy) || 0, cat: clamp(w.cat | 0, 0, 7), at: Number(w.at) || 0 };
  }
  const normFlower = (f) => ({ f: clamp(f.f | 0, 0, A.FLOWERS.length - 1), x: clamp(+f.x || 0, 0, 100), y: clamp(+f.y || 0, 0, 100) });
  function normLink(l) {
    if (!l || !l.url) return null;
    return { id: String(l.id || ''), url: String(l.url), purpose: clamp(l.purpose | 0, 0, 3),
      level: Number.isInteger(l.level) && l.level >= 0 ? l.level : -1,
      subject: Number.isInteger(l.subject) && l.subject >= 0 ? l.subject : -1,
      topic: String(l.topic || ''), nick: String(l.nick || ''), at: Number(l.at) || 0 };
  }
  function normThought(tt) {
    if (!tt || !tt.text) return null;
    return { id: String(tt.id || ''), text: String(tt.text), url: String(tt.url || ''), nick: String(tt.nick || ''), at: Number(tt.at) || 0 };
  }
  function normThanks(x) {
    if (!x || !x.text) return null;
    return { id: String(x.id || ''), text: String(x.text), nick: String(x.nick || ''), k: clamp(x.k | 0, 0, 2), f: clamp(x.f | 0, 0, A.FLOWERS.length - 1), emp: Number(x.emp) || 0, at: Number(x.at) || 0 };
  }
  function loadLocal() {
    let L = store.get('ms_local', null);
    if (!L) {
      const legacy = store.get('ms_wishes', []) || [];
      L = { wishes: legacy.map((w, i) => ({ id: 'L' + (w.at || Date.now()) + i, text: w.content, kind: KIND_HOPE, empathy: 0, at: w.at || Date.now() })).reverse(), stars: { count: 0, recent: [] } };
      store.set('ms_local', L);
    }
    state.wishes = (L.wishes || []).map(normWish);
    state.stars = L.stars || { count: 0, recent: [] };
    state.flowers = (L.flowers || []).map(normFlower);
    state.mood = L.mood && L.mood.day === today() ? L.mood.c : [0, 0, 0, 0, 0, 0];
    state.links = (L.links || []).map(normLink).filter(Boolean);
    state.thoughts = (L.thoughts || []).map(normThought).filter(Boolean);
    state.thanks = (L.thanks || []).map(normThanks).filter(Boolean);
  }
  function saveLocal() {
    store.set('ms_local', { wishes: state.wishes.slice(0, 60), stars: state.stars, flowers: state.flowers.slice(-220), mood: { day: today(), c: state.mood }, links: state.links.slice(0, 60), thoughts: state.thoughts.slice(0, 60), thanks: state.thanks.slice(0, 80) });
  }
  const reported = () => store.get('ms_reported', {}) || {};
  async function refreshState(first) {
    if (!sheetMode) {
      loadLocal();
      if (first) state.wishes.slice(0, 6).reverse().forEach((w, i) => setTimeout(() => floatLantern(w.text, w.kind), 600 + i * 1300));
      afterState();
      return;
    }
    try {
      const d = await sheetFetch({ method: 'GET' });
      if (!d || !d.ok) throw new Error('bad response');
      const rep = reported();
      const ws = (d.wishes || []).map(normWish).filter((w) => w.text && !rep[w.id]);
      const fresh = first ? [] : ws.filter((w) => w.id && !seen.has(w.id));
      ws.forEach((w) => { if (w.id) { seen.add(w.id); seenByServer.add(w.id); } });
      state.wishes = ws;
      const st = d.stars || {};
      state.stars = { count: Number(st.count) || 0, recent: (st.recent || []).map((s) => ({ text: String(s.text || ''), kind: normKind(s.kind) })) };
      if (Array.isArray(d.flowers)) state.flowers = d.flowers.map(normFlower);
      if (Array.isArray(d.mood)) state.mood = d.mood.slice(0, 6).map((n) => Number(n) || 0);
      if (Array.isArray(d.links)) state.links = d.links.map(normLink).filter((x) => x && !rep[x.id]);
      if (Array.isArray(d.thoughts)) state.thoughts = d.thoughts.map(normThought).filter((x) => x && !rep[x.id]);
      if (Array.isArray(d.thanks)) state.thanks = d.thanks.map(normThanks).filter((x) => x && !rep[x.id]);
      visitsToday = Number(d.visitsToday) || visitsToday;
      mergeMyRecent();
      mergeRecentPost('links'); mergeRecentPost('thoughts'); mergeRecentPost('thanks');
      if (first) ws.slice(0, 8).reverse().forEach((w, i) => setTimeout(() => floatLantern(w.text, w.kind), 600 + i * 1300));
      else fresh.slice(0, 3).forEach((w, i) => setTimeout(() => floatLantern(w.text, w.kind), i * 900));
      afterState();
    } catch (e) {
      console.warn('[마음쉼터] 상태를 불러오지 못했어요', e);
      renderBadge();
    }
  }
  function afterState() {
    renderBadge(); renderStarfield(); renderGardenBed(); renderDockSubs(); renderSkyStars(); renderSkyWishes();
    if (!$('boardModal').hidden) renderBoard();
    if (!$('starsModal').hidden) renderStars();
    if (!$('gardenModal').hidden) { renderGarden(); if (gardenTab === 'all') renderAll(); }
    if (!$('pondModal').hidden) renderMoodToday();
    if (!$('linksModal').hidden) renderLinks();
  }
  function renderBadge() {
    const parts = [];
    if (sheetMode && presenceOk) parts.push(L('지금 <b>' + Number(online) + '</b>명 함께', '<b>' + Number(online) + '</b> here now', '這馬 <b>' + Number(online) + '</b> 人做伙'));
    if (visitsToday) parts.push(L('오늘 ' + Number(visitsToday) + '명 다녀감', Number(visitsToday) + ' visited today', '今仔日 ' + Number(visitsToday) + ' 人來過'));
    $('visitorBadge').innerHTML = parts.length ? parts.join(' · ') : L('오늘도 숲이 열려 있어요', 'The forest is open today');
  }
  function renderDockSubs() {
    const set = (id, t) => { const e = $('sub-' + id); if (e) e.textContent = t; };
    set('plaza', '안내'); set('shop', '🪙 ' + wallet.coins);
    set('links', state.links.length ? state.links.length + '개 링크' : '링크 나눔');
    set('tree', breaths + '번 숨'); set('spring', beadTotal + '알');
    set('lantern', state.wishes.length ? state.wishes.length + '개 마음' : '함께 보기');
    set('garden', mgBloomed() ? '🌸 ' + mgBloomed() + '송이' : mg.plants.length ? '🌱 자라는 중' : '좋은 일 심기'); set('pond', moodPicked() !== null ? MOODS[moodPicked()].ico + ' 오늘' : '오늘 날씨');
    set('rain', '가만히 듣기'); set('stair', '최고 ' + (store.get('ms_stair_best', 0) || 0) + '칸'); set('hill', '별 ' + state.stars.count + '개');
    set('temple', tapToday() ? '탑돌이 ' + tapToday() + '바퀴' : '고요히 쉬기');
  }
  function renderStarfield() {
    const hill = zoneById('hill');
    const n = Math.min(state.stars.count, 48);
    starfieldEl.textContent = '';
    const prand = (i) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < n; i++) {
      const s = el('div', 'star-dot', '✦');
      s.style.left = (hill.x + (prand(i) * 2 - 1) * 170).toFixed(0) + 'px';
      s.style.top = (bandTop - (120 + prand(i + 99) * 180) * lmScale).toFixed(0) + 'px';
      s.style.fontSize = (15 + prand(i + 7) * 12).toFixed(0) + 'px';
      s.style.animationDelay = (-prand(i + 3) * 3).toFixed(2) + 's';
      starfieldEl.appendChild(s);
    }
  }
  // 별이 된 염원 — 하늘에 떠 있어요
  function renderSkyStars() {
    const layer = $('skyStars');
    if (!layer) return;
    const recent = state.stars.recent || [];
    const n = Math.min(Math.max(state.stars.count, recent.length), 40);
    const prand = (i) => { const x = Math.sin(i * 45.233 + 11.7) * 9731.1; return x - Math.floor(x); };
    layer.textContent = '';
    for (let i = 0; i < n; i++) {
      const wrap = el('div', 'sky-star');
      const big = prand(i + 5) < 0.3;
      wrap.innerHTML = '<span class="ss-mark">✦</span>';
      wrap.style.left = (3 + prand(i) * 94) + '%';
      wrap.style.top = (4 + prand(i + 50) * 34) + '%';
      wrap.style.setProperty('--tw', (2.4 + prand(i + 9) * 2.6).toFixed(2) + 's');
      wrap.style.animationDelay = (-prand(i + 3) * 6).toFixed(2) + 's';
      wrap.querySelector('.ss-mark').style.fontSize = (big ? 20 : 12) + 'px';
      const wish = recent[i];
      if (wish) {
        wrap.classList.add('named');
        const lbl = el('span', 'ss-text'); lbl.textContent = wish.text;
        wrap.appendChild(lbl);
        wrap.addEventListener('click', () => { toast('⭐ ' + wish.text, 3200); });
      }
      layer.appendChild(wrap);
    }
  }
  // 숲 화면의 꽃밭: 함께 꽃밭 꽃 + 모두의 정원 꽃(누구나 봐요) + 나의 정원 꽃(내 화면에만)
  const hash01 = (str, salt) => { let h = 2166136261 ^ salt; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
  function renderGardenBed() {
    const bed = $('gardenBed'), g = zoneById('garden');
    bed.textContent = '';
    const W0 = 640 * lmScale, D0 = 70 * lmScale;
    const put = (html, xp, yp, cls, i) => {
      const e = el('div', 'gflower' + (cls ? ' ' + cls : ''), html);
      e.style.left = (g.x - W0 / 2 + xp / 100 * W0).toFixed(0) + 'px';
      e.style.top = (bandTop + 16 * lmScale - (1 - yp / 100) * D0).toFixed(0) + 'px';
      e.style.zIndex = String(3 + Math.round(yp / 10));
      e.style.animationDelay = (-(i % 7) * 0.5) + 's, 0s';
      bed.appendChild(e);
    };
    state.flowers.slice(-160).forEach((f, i) => put(A.flower(f.f), f.x, f.y, '', i));
    state.thanks.slice(0, 60).forEach((x, i) => put(A.flower(x.f), 4 + hash01(x.id || String(i), 7) * 92, 10 + hash01(x.id || String(i), 13) * 60, 'thx', i));
    const mine = mg.plants.slice(-16);
    mine.forEach((p, i) => put(A.plant(p.f, Math.min(3, p.g | 0)), 6 + (i + 0.5) * (88 / Math.max(mine.length, 1)), 92 + (i % 2) * 6, 'mine', i));
    const total = state.flowers.length + state.thanks.length;
    const sign = el('button', 'bed-sign');
    sign.type = 'button';
    sign.innerHTML = '<b>🌷 ' + esc(L('모두의 꽃밭', 'Everyone’s flowerbed')) + '</b><small>' + esc(L('모두가 피운 꽃 ' + total + '송이' + (mine.length ? ' · 내 꽃 ' + mine.length + '송이' : '') + ' · 눌러서 보기', total + ' flowers' + (mine.length ? ' · ' + mine.length + ' mine' : '') + ' · tap to see', '逐家開的花 ' + total + ' 蕊' + (mine.length ? ' · 我的花 ' + mine.length + ' 蕊' : '') + ' · 揤落去看')) + '</small>';
    sign.style.left = (g.x - W0 / 2 - 20 * lmScale).toFixed(0) + 'px';
    sign.style.top = (bandTop - 22 * lmScale).toFixed(0) + 'px';
    bed.appendChild(sign);
  }

  /* ===================== 산타 ===================== */
  let santaTimer = null;
  function flySanta() {
    const layer = $('santaLayer');
    if (!layer || season !== 'winter') return;
    const e = el('div', 'santa', A.SANTA);
    const dir = Math.random() < 0.5 ? 1 : -1;
    e.classList.add(dir > 0 ? 'to-right' : 'to-left');
    e.style.top = rand(6, 24) + '%';
    e.style.setProperty('--sdur', rand(12, 18).toFixed(1) + 's');
    layer.appendChild(e);
    e.addEventListener('animationend', () => e.remove());
    if (!document.hidden && Math.random() < 0.7) toast('🎅 산타가 숲 위를 지나가요!', 2600);
  }
  function startSanta() {
    const loop = () => { santaTimer = setTimeout(() => { if (!document.hidden) flySanta(); loop(); }, rand(35000, 70000)); };
    setTimeout(flySanta, 4000);
    loop();
  }

  /* ===================== 등불 · 반짝 · 알림 ===================== */
  function floatLantern(text, kind) {
    const layer = $('lanternLayer');
    if (layer.children.length >= (cfg.MAX_LANTERNS || 24)) layer.removeChild(layer.firstChild);
    const e = el('div', 'lantern' + (kind === KIND_LETGO ? ' letgo' : ''), '<div class="glow"></div><div class="text"></div>');
    e.style.left = rand(8, vw < 600 ? 58 : 84) + '%';
    e.style.setProperty('--dur', rand(22, 34) + 's');
    e.style.setProperty('--drift', rand(-30, 30) + 'px');
    e.querySelector('.text').textContent = text;
    layer.appendChild(e);
    e.addEventListener('animationend', (ev) => { if (ev.target === e) e.remove(); });
  }
  /* ===== 밤하늘에 떠다니는 진짜 염원 등불 (누르면 읽고 마음을 보낼 수 있어요) ===== */
  const skyLan = new Map(); // id -> element
  let peekW = null;
  function skyPick() {
    const hopes = state.wishes.filter((w) => w.id && w.kind !== KIND_LETGO);
    const n = vw < 600 ? 4 : 7;
    return hopes.slice(0, n);
  }
  function hashPos(id, k) { let h = 7; const str = String(id) + k; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 9973; return h / 9973; }
  function renderSkyWishes() {
    const box = $('skyWishes'); if (!box) return;
    const pick = skyPick(), keep = new Set(pick.map((w) => w.id));
    for (const [id, e] of skyLan) { if (!keep.has(id)) { e.classList.add('bye'); setTimeout(() => e.remove(), 900); skyLan.delete(id); } }
    pick.forEach((w, i) => {
      if (skyLan.has(w.id)) return;
      const e = el('button', 'sky-lan'); e.type = 'button';
      const slot = (i + 0.5) / pick.length;
      e.style.left = (6 + slot * 84 + (hashPos(w.id, 'x') - 0.5) * 8).toFixed(1) + '%';
      { const lo = 108, hi = Math.max(lo + 40, bandTop - 210 * lmScale - 20); e.style.top = (lo + hashPos(w.id, 'y') * (hi - lo)).toFixed(0) + 'px'; }
      e.style.setProperty('--sd', (7 + hashPos(w.id, 'd') * 6).toFixed(1) + 's');
      e.style.setProperty('--sdel', (-hashPos(w.id, 'e') * 6).toFixed(1) + 's');
      e.style.setProperty('--sw', (8 + hashPos(w.id, 'w') * 14).toFixed(0) + 'px');
      e.setAttribute('aria-label', '염원 등불: ' + TR(w.text).slice(0, 30));
      e.innerHTML = '<span class="sl-halo"></span><span class="sl-body"><i class="sl-cap"></i><i class="sl-cap b"></i></span><span class="sl-tip"></span>';
      { const tx = TR(w.text), cut = I18.en ? 26 : 16; e.querySelector('.sl-tip').textContent = tx.length > cut ? tx.slice(0, cut) + '…' : tx; }
      e.addEventListener('click', (ev) => { ev.stopPropagation(); openPeek(w.id); });
      box.appendChild(e); skyLan.set(w.id, e);
    });
    if (pick.length && !store.get('ms_skyhint', false)) {
      store.set('ms_skyhint', true);
      setTimeout(() => toast('🏮 하늘에 떠 있는 등불을 눌러 보세요. 누군가의 염원이 담겨 있어요', 4600), 9000);
    }
  }
  function openPeek(id) {
    const w = state.wishes.find((x) => x.id === id); if (!w) return;
    peekW = w;
    const c = catOf(w.cat);
    $('wpCat').textContent = c.ico + ' ' + c.name;
    $('wpText').textContent = '“' + w.text + '”';
    renderPeekHeart();
    $('wishPeek').hidden = false;
    Sound.chime(true);
  }
  function renderPeekHeart() {
    if (!peekW) return;
    const liked = !!getLikes()[peekW.id];
    $('wpEmp').textContent = peekW.empathy || 0;
    $('wpHeart').disabled = liked;
    $('wpHeart').firstChild.textContent = liked ? '💗 마음을 보냈어요 ' : '🤍 마음 보내기 ';
  }
  $('wpClose').addEventListener('click', () => { $('wishPeek').hidden = true; peekW = null; });
  $('wpHeart').addEventListener('click', async () => {
    if (!peekW) return;
    const w = peekW, e = skyLan.get(w.id);
    if (e) { e.classList.remove('pulse'); void e.offsetWidth; e.classList.add('pulse'); }
    await sendEmpathy(w);
    renderPeekHeart();
  });
  $('wpGo').addEventListener('click', () => { $('wishPeek').hidden = true; peekW = null; warpTo('lantern'); });

  function sparkle() {
    for (let i = 0; i < 14; i++) {
      const s = el('div', 'spark');
      s.style.left = (vw / 2 + rand(-40, 40)) + 'px'; s.style.top = (vh * 0.55 + rand(-30, 30)) + 'px';
      s.style.setProperty('--sx', rand(-140, 140) + 'px'); s.style.setProperty('--sy', rand(-260, -120) + 'px');
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1900);
    }
  }
  function toast(text, ms) {
    const t = $('toast');
    t.textContent = text; t.hidden = false;
    clearTimeout(t._t);
    t._t = setTimeout(() => { t.hidden = true; }, ms || 3200);
  }

  /* ===================== 모달 ===================== */
  const MODALS = ['introModal', 'guideModal', 'breathModal', 'beadsModal', 'boardModal', 'wishModal', 'starsModal', 'shopModal', 'gardenModal', 'pondModal', 'rainModal', 'walletModal', 'bookModal', 'mapModal', 'linksModal', 'linkFormModal', 'musicModal', 'seasonModal', 'readingModal', 'templeModal', 'giftModal', 'talkModal', 'worryModal', 'researchModal'];
  const ZONE_OF_MODAL = { guideModal: 'plaza', breathModal: 'tree', beadsModal: 'spring', boardModal: 'lantern', starsModal: 'hill', shopModal: 'shop', gardenModal: 'garden', pondModal: 'pond', rainModal: 'rain', linksModal: 'links', readingModal: 'reading', templeModal: 'temple' };
  const modalOpen = () => MODALS.some((id) => !$(id).hidden) || !$('aweOverlay').hidden || !$('ritual').hidden || !$('loading').hidden || !$('stairGame').hidden;
  const isTyping = () => { const a = document.activeElement; return !!a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT'); };
  function openModal(id) { $(id).hidden = false; const pk = $('wishPeek'); if (pk) pk.hidden = true; const wc = $('welcomeCard'); if (wc) wc.hidden = true; }
  function closeModal(id) {
    if ($(id).hidden) return;
    if (id === 'introModal' && !profile) return;
    $(id).hidden = true;
    if (id === 'breathModal') { stopBreath(); stopThink(); }
    if (id === 'mapModal') stopMapLive();
    if (id === 'rainModal') stopRain(false);
    if (id === 'templeModal') stopTemple();
    if (id === 'gardenModal') stopSavor();
    if (ZONE_OF_MODAL[id] && !Object.keys(ZONE_OF_MODAL).some((m) => !$(m).hidden)) { me.zone = ''; setZoneIcon(me.el, ''); }
  }
  function closeTop() {
    if (!$('stairGame').hidden) { exitStair(); return; }
    for (let i = MODALS.length - 1; i >= 0; i--) { if (!$(MODALS[i]).hidden) { closeModal(MODALS[i]); return; } }
  }
  document.querySelectorAll('.modal-backdrop').forEach((bd) => bd.addEventListener('click', (e) => { if (e.target === bd) closeModal(bd.id); }));
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => closeModal(b.closest('.modal-backdrop').id)));

  /* ===================== 쉼터 들어가기 · 찾아가기 ===================== */
  let stroll = false, strollPause = 0, lastStrollZone = null;
  function setStroll(on) {
    if (stroll === on) return;
    stroll = on;
    $('strollBtn').classList.toggle('on', on);
    if (on) toast('발길 닿는 대로 쉼터를 둘러볼게요. 방향키나 화면을 누르면 멈춰요.');
    else { if (me.target && me.target.visit) me.target = null; strollPause = 0; }
  }
  function enterZone(id) {
    const z = zoneById(id); if (!z) return;
    setStroll(false);
    me.target = null;
    for (const k in keys) keys[k] = false;
    me.zone = id; setZoneIcon(me.el, id);
    if (Math.abs(z.x - me.x) > 4) me.facing = z.x > me.x ? 1 : -1;
    if (id === 'plaza') openModal('guideModal');
    else if (id === 'tree') { updateBreathUI(); openModal('breathModal'); setBreathMode('breath'); }
    else if (id === 'spring') openModal('beadsModal');
    else if (id === 'lantern') { renderBoard(); openModal('boardModal'); refreshState(false); }
    else if (id === 'hill') { renderStars(); openModal('starsModal'); }
    else if (id === 'shop') openShop();
    else if (id === 'garden') openGarden();
    else if (id === 'pond') openPond();
    else if (id === 'rain') { showRainRest(); openModal('rainModal'); }
    else if (id === 'stair') openStair();
    else if (id === 'links') openLinks();
    else if (id === 'reading') openReading();
    else if (id === 'temple') openTemple();
  }
  function goTo(id, enter) {
    const z = zoneById(id); if (!z) return;
    setStroll(false);
    if (enter && Math.abs(me.x - z.x) < NEAR * 0.85) { enterZone(id); return; }
    const side = me.x < z.x ? -1 : 1;
    me.target = { x: clamp(z.x + side * 60, 40, W - 40), d: 0.3, zone: id, enter: !!enter, visit: false };
  }
  function arrive() {
    const t = me.target; me.target = null;
    if (!t) return;
    if (t.enter) enterZone(t.zone);
    else if (t.visit) {
      const z = zoneById(t.zone);
      strollPause = rand(4, 6.5);
      me.zone = z.id; setZoneIcon(me.el, z.id);
      showBubble(me.el, z.icon + ' ' + z.name + '에서 잠시 쉬어 가요', 3600);
    }
  }
  function strollTick(dt) {
    if (strollPause > 0) { strollPause -= dt; if (strollPause <= 0) { me.zone = ''; setZoneIcon(me.el, ''); } return; }
    const choices = ZONES.filter((z) => z.id !== lastStrollZone);
    const z = choices[randInt(choices.length)];
    lastStrollZone = z.id;
    me.target = { x: clamp(z.x + rand(-50, 50), 40, W - 40), d: rand(0.25, 0.75), zone: z.id, enter: false, visit: true };
  }

  /* ===================== 입력 ===================== */
  const keys = { l: false, r: false, u: false, d: false };
  const KEYMAP = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', a: 'l', d: 'r', w: 'u', s: 'd', A: 'l', D: 'r', W: 'u', S: 'd' };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeTop(); return; }
    if (!$('stairGame').hidden) { stairKey(e); return; }
    if (isTyping() || modalOpen()) return;
    const k = KEYMAP[e.key];
    if (k) { keys[k] = true; e.preventDefault(); setStroll(false); me.target = null; return; }
    if ((e.key === 'Enter' || e.key === ' ') && nearZone) {
      const a = document.activeElement;
      if (a && a.tagName === 'BUTTON') return;
      e.preventDefault(); enterZone(nearZone.id);
    }
  });
  document.addEventListener('keyup', (e) => { const k = KEYMAP[e.key]; if (k) keys[k] = false; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

  worldEl.addEventListener('pointerdown', (e) => {
    if (modalOpen()) return;
    if (e.target.closest('.lm-prompt')) return;
    if (e.target.closest('.npc')) { npcTalk(); return; }
    const resEl = e.target.closest('.resident, .human-npc');
    if (resEl) { const r = RESIDENTS.find((x) => x.el === resEl); if (r) openCounsel(r); return; }
    if (e.target.closest('#gardenBed .gflower.mine')) { openGarden('mine'); return; }
    if (e.target.closest('#gardenBed .gflower.thx')) { openGarden('all'); return; }
    if (e.target.closest('#gardenBed .bed-sign, #gardenBed .gflower')) { openGarden('shared'); return; }
    const lm = e.target.closest('.landmark');
    if (lm) { goTo(lm.dataset.zone, true); return; }
    if (e.clientY < bandTop - 70 * zoom) return;
    setStroll(false);
    const wx = clamp(e.clientX / zoom + cam, 40, W - 40);
    const d = clamp((e.clientY - bandTop) / zoom / bandH, 0, 1);
    me.target = { x: wx, d, zone: null, enter: false, visit: false };
    const m = el('div', 'tapmark');
    m.style.left = wx + 'px'; m.style.top = yOf(d) + 'px'; m.style.zIndex = '15';
    decorEl.appendChild(m); setTimeout(() => m.remove(), 750);
  });
  $('strollBtn').addEventListener('click', (e) => { e.currentTarget.blur(); setStroll(!stroll); });
  $('mapBtn').addEventListener('click', (e) => { e.currentTarget.blur(); openMap(); });
  $('wideBtn').addEventListener('click', (e) => { e.currentTarget.blur(); setWide(zoom >= 1); toast(zoom < 1 ? '🔭 숲을 넓게 보고 있어요' : '🌿 가까이서 보고 있어요', 1800); });
  $('profileBtn').addEventListener('click', (e) => { e.currentTarget.blur(); openIntro(); });
  $('renameBtn').addEventListener('click', (e) => {
    e.currentTarget.blur(); openIntro();
    setTimeout(() => { const ni = $('introNickInput'); ni.focus(); ni.select(); $('introModal').querySelector('.nick-row').classList.add('flash'); setTimeout(() => $('introModal').querySelector('.nick-row').classList.remove('flash'), 1400); }, 120);
  });
  $('coinBtn').addEventListener('click', (e) => { e.currentTarget.blur(); openWallet(); });
  $('soundBtn').addEventListener('click', (e) => {
    e.currentTarget.blur();
    const on = Sound.toggle();
    $('soundBtn').classList.toggle('on', on);
    $('soundIcon').textContent = on ? '🔊' : '🔈';
    $('soundBtn').title = on ? '숲 소리 끄기' : '숲 소리 켜기';
  });
  $('musicBtn').addEventListener('click', (e) => { e.currentTarget.blur(); openMusic(); });
  $('enterBtn').addEventListener('click', (e) => { e.currentTarget.blur(); const z = e.currentTarget.dataset.zone; if (z) enterZone(z); });

  /* ===================== 숲의 시간 ===================== */
  const TIMES = [['t-morning', '🌅', '아침'], ['t-day', '☀️', '낮'], ['t-dusk', '🌇', '노을'], ['t-night', '🌙', '밤']];
  let timeIdx = -1, timeAuto = true;
  function autoTime() { const h = new Date().getHours(); return h >= 5 && h < 10 ? 0 : h < 17 ? 1 : h < 19 ? 2 : 3; }
  function applyTime(i) {
    timeIdx = i;
    TIMES.forEach((t) => document.body.classList.remove(t[0]));
    document.body.classList.add(TIMES[i][0]);
  }

  /* ===================== 매 프레임 ===================== */
  let nearZone = null, nearPerson = null, nearGift = null, nearRes = null, lastT = performance.now();
  function frame(now) {
    const dt = Math.min(0.08, (now - lastT) / 1000); lastT = now;
    updateMe(dt, now);
    updateOthers(dt, now);
    updateCritters(dt, now);
    updateCamera(dt);
    updateNear();
    requestAnimationFrame(frame);
  }
  function updateMe(dt, now) {
    let vx = 0, vd = 0;
    const blocked = modalOpen();
    const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), kd = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
    if (!blocked && (kx || kd)) { vx = kx * SPEED; vd = kd * DSPEED; }
    else if (!blocked && me.target) {
      const dx = me.target.x - me.x, dpx = (me.target.d - me.d) * bandH, dist = Math.hypot(dx, dpx);
      if (dist <= Math.max(3, SPEED * dt)) { me.x = me.target.x; me.d = me.target.d; arrive(); }
      else { vx = dx / dist * SPEED; vd = (dpx / dist * SPEED) / bandH; }
    } else if (!blocked && stroll) strollTick(dt);
    me.x = clamp(me.x + vx * dt, 40, W - 40);
    me.d = clamp(me.d + vd * dt, 0, 1);
    if (Math.abs(vx) > 1) me.facing = vx > 0 ? 1 : -1;
    const moving = Math.abs(vx) > 1 || Math.abs(vd) > 0.002;
    me.el.classList.toggle('walking', moving);
    me.el.classList.toggle('left', me.facing < 0);
    placeAt(me.el, me.x, me.d);
    updatePet(me, me.facing, dt, now);
    if (npc.el) placeAt(npc.el, npc.x, npc.d, 0.95);
    updateResidents(dt);
    updateDew(dt, now);
    if (me.e && Date.now() > me.emoUntil) { me.e = 0; me.hf = ''; }
  }
  function updateCamera(dt) {
    const target = camTarget();
    cam += (target - cam) * Math.min(1, dt * 5);
    applyWorldTransform();
    $('farMtn').style.transform = `translate3d(${(-cam * 0.12).toFixed(1)}px,0,0)`;
    $('hills').style.transform = `translate3d(${(-cam * 0.25).toFixed(1)}px,0,0)`;
    $('treeline').style.transform = `translate3d(${(-cam * 0.5).toFixed(1)}px,0,0)`;
  }
  function updateNear() {
    const open = modalOpen();
    const nz = open ? null : (ZONES.find((z) => Math.abs(me.x - z.x) < NEAR) || null);
    if (nz !== nearZone) {
      if (nearZone) lmEls[nearZone.id].classList.remove('near');
      if (nz) lmEls[nz.id].classList.add('near');
      nearZone = nz;
      document.querySelectorAll('.dock-btn').forEach((b) => {
        const here = !!nz && b.dataset.go === nz.id;
        b.classList.toggle('here', here);
        if (here && b.scrollIntoView) b.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' });
      });
      const eb = $('enterBtn');
      if (nz) { eb.innerHTML = `<span class="eb-ico">${nz.icon}</span>${nz.name} <b>들어가기</b>`; eb.dataset.zone = nz.id; }
    }
    // 가까운 선물 상자
    let ng = null;
    if (!open && !nz) { let gb = 1e9; gifts.forEach((g) => { if (g.got) return; const dx = Math.abs(g.x - me.x); if (dx < NEAR * 0.75 && dx < gb) { gb = dx; ng = g; } }); }
    nearGift = ng;
    // 가까운 마을 친구(상담)
    let nr = null;
    if (!open && !nz) { let rb = 1e9; RESIDENTS.forEach((r) => { const dx = Math.abs(r.x - me.x); if (dx < NEAR * 0.8 && dx < rb) { rb = dx; nr = r; } }); }
    // 선물 상자와 마을 친구가 함께 가까우면 더 가까운 쪽만 보여요
    if (nr && ng) { if (Math.abs(ng.x - me.x) < Math.abs(nr.x - me.x)) nr = null; else { ng = null; nearGift = null; } }
    nearRes = nr;
    // 가까운 사람(또는 숲지기)
    let best = null, bd = 1e9;
    if (!open) {
      const cand = [{ k: 'npc', x: npc.x, d: npc.d, name: '숲지기 새싹', el: npc.el }];
      for (const [k, o] of others) cand.push({ k, x: o.x, d: o.d, name: o.name, el: o.el });
      cand.forEach((c) => {
        const dx = Math.abs(c.x - me.x), dy = Math.abs(c.d - me.d) * bandH;
        const dist = Math.hypot(dx, dy * 1.4);
        if (dx < 120 && dy < 80 && dist < bd) { bd = dist; best = c; }
      });
    }
    const key = best ? best.k : null;
    if (key !== (nearPerson && nearPerson.k)) {
      if (nearPerson && nearPerson.el) nearPerson.el.classList.remove('near-me');
      nearPerson = best;
      if (best) { best.el.classList.add('near-me'); $('iaName').textContent = best.name + '님과'; }
      $('interact').hidden = !best || compactUI();
    }
    if (compactUI() && !$('interact').hidden) $('interact').hidden = true;
    // 들어가기 버튼: 쉼터 근처 + 모달 없음 + 인사 바가 안 떠 있을 때만 (버튼 겹침 방지)
    $('enterBtn').hidden = !(nearZone && !open && $('interact').hidden);
    $('talkBtn').hidden = !(nearRes && !nearZone && !open && $('interact').hidden);
    if (nearRes && !$('talkBtn').hidden) $('talkBtnName').textContent = '💬 ' + nearRes.name + L('와 이야기', '', ' 開講');
    $('giftBtn').hidden = !(nearGift && !nearZone && !nearRes && !open && $('interact').hidden);
  }

  /* ===================== 인사 · 하이파이브 ===================== */
  const hfCool = {};
  function sendEmote(emo) {
    if (!nearPerson) return;
    const target = nearPerson;
    me.e = emo; me.ev = (me.ev + 1) % 99999; me.emoUntil = Date.now() + 7000;
    me.hf = emo === 5 && target.k !== 'npc' ? target.k : '';
    if (Math.abs(target.x - me.x) > 4) me.facing = target.x > me.x ? 1 : -1;
    showBubble(me.el, EMO[emo], 2200, 'emo');
    if (emo === 5) {
      playHi5(me.el); Sound.clap();
      const now = Date.now();
      if (target.k === 'npc') {
        playHi5(npc.el); clapAt((me.x + npc.x) / 2, (me.d + npc.d) / 2);
        setTimeout(() => showBubble(npc.el, '짝! 오늘도 반가워요 🌱', 2600), 300);
        if (!hfCool.npc || now - hfCool.npc > 60000) { hfCool.npc = now; earn('hf'); }
      } else {
        clapAt((me.x + target.x) / 2, (me.d + target.d) / 2);
        if (!hfCool[target.k] || now - hfCool[target.k] > 10000) { hfCool[target.k] = now; earn('hf'); }
        toast(target.name + '님에게 하이파이브를 보냈어요 🙌', 2200);
      }
    } else if (target.k === 'npc') {
      setTimeout(() => showBubble(npc.el, { 1: '안녕! 👋', 2: '고마워요 💚', 3: '웃으니 좋네요 😊', 4: '저도 고마워요 🙏' }[emo], 2400), 400);
    }
    document.querySelectorAll('.ia-btn').forEach((b) => { b.disabled = true; });
    setTimeout(() => document.querySelectorAll('.ia-btn').forEach((b) => { b.disabled = false; }), 1500);
    pushPresence();
  }
  document.querySelectorAll('.ia-btn').forEach((b) => b.addEventListener('click', () => { b.blur(); sendEmote(Number(b.dataset.emo)); }));

  /* ===================== 마을 친구들 (상담) ===================== */
  // 마을에 원래 사는 친구들. 다가가면 마음을 이야기하고 위로받을 수 있어요.
  /* ===================== 마을 친구들 (사람 · 동물) + 이야기 나누기 ===================== */
  // 사람 친구는 천천히 오가며 지내고, 동물 친구는 제자리에서 기다려요. 모두 💬 표시로 말을 걸 수 있어요.
  const RESIDENTS = [
    { id: 'haram', human: true, x: 600, d: 0.12, range: [520, 690], speed: 20, emoji: '🧭', color: '#9fd28f',
      name: L('하람', 'Haram'), role: L('숲 안내원', 'Forest guide'),
      look: { s: 1, h: 1, hs: 0, o: 2, ot: 1, worn: [8] },
      hi: L('안녕하세요! 숲 안내원 하람이에요. 어디로 갈지 고민되면 언제든 물어봐요. 오늘 기분은 어때요?', 'Hi! I’m Haram, the forest guide. Ask me anytime if you’re not sure where to go. How are you feeling today?'),
      who: L('나는 하람이에요. 숲길을 돌보고 길을 알려 주는 숲 안내원이에요.', 'I’m Haram. I look after the trails and help people find their way.'),
      doing: L('숲길에 떨어진 나뭇가지를 치우고 있었어요. 가 보고 싶은 곳 있어요?', 'I was clearing fallen branches from the path. Is there somewhere you’d like to go?'),
      greet: [L('안녕! 💬 눌러서 이야기해요', 'Hi! 💬 Tap to talk'), L('어디 갈지 고민되면 나한테 물어봐요!', 'Not sure where to go? Ask me!')], pre: ['', ''] },
    { id: 'owl', x: 980, d: 0.08, emoji: '🦉', color: '#c7b089', name: L('부엉이 다독', 'Owl Hoot'), role: L('마음 들어 주는 친구', 'A good listener'),
      hi: L('후—. 어서 와요. 여기 앉아 잠깐 쉬었다 가요. 지금 마음이 어떤가요?', 'Hoo—. Welcome. Sit here and rest a moment. How are you feeling right now?'),
      who: L('나는 부엉이 다독이에요. 밤마다 친구들 마음 이야기를 조용히 들어 줘요.', 'I’m Owl Hoot. Every night I quietly listen to friends’ feelings.'),
      doing: L('나뭇가지에 앉아 숲 소리를 듣고 있었어요. 후—', 'I was sitting on a branch, listening to the forest. Hoo—'),
      greet: [L('후— 💬 이야기 들어 줄게요', 'Hoo— 💬 I’m listening'), L('마음이 무거우면 쉬었다 가요', 'Rest here if your heart feels heavy')], pre: [L('후— ', 'Hoo— '), ''] },
    { id: 'yunseul', human: true, x: 1110, d: 0.14, range: [1060, 1180], speed: 14, emoji: '📖', color: '#c7aeea',
      name: L('윤슬', 'Yunseul'), role: L('이야기 선생님', 'Storyteller'),
      look: { s: 0, h: 0, hs: 2, o: 4, ot: 2, worn: [4] },
      hi: L('어서 와요. 오늘은 어떤 이야기가 듣고 싶어요? 동시를 들려줄 수도 있어요. 지금 마음은 어때요?', 'Welcome. What story would you like today? I can read you a poem too. How are you feeling?'),
      who: L('나는 윤슬이에요. 마음 글밭 옆에서 동시와 이야기를 읽어 주는 이야기 선생님이에요.', 'I’m Yunseul. I read poems and stories next to the Reading Nook.'),
      doing: L('좋아하는 동시를 다시 읽고 있었어요. 하나 들려줄까요? "동시 들려줘"라고 말해 봐요.', 'I was rereading a favorite poem. Want to hear one? Just say “read me a poem.”'),
      greet: [L('동시 한 편 들어 볼래요? 💬', 'Want to hear a poem? 💬'), L('어서 와요, 이야기 나눠요', 'Welcome — let’s talk')], pre: ['', ''] },
    { id: 'daon', human: true, x: 3700, d: 0.16, range: [3620, 3800], speed: 16, emoji: '🌷', color: '#f6b67f',
      name: L('다온', 'Daon'), role: L('정원사', 'Gardener'),
      look: { s: 2, h: 2, hs: 4, o: 5, ot: 3, worn: [3] },
      hi: L('반가워요! 꽃밭에 물 주는 중이었어요. 오늘 좋았던 일 하나 들려줄래요?', 'Hello! I was watering the flowers. Will you tell me one good thing from today?'),
      who: L('나는 다온이에요. 모두가 함께 가꾸는 마음 꽃밭의 정원사예요.', 'I’m Daon, the gardener of the Heart Garden we all grow together.'),
      doing: L('꽃밭에 물을 주고 있었어요. 친구들이 심은 꽃이 벌써 이만큼 자랐어요!', 'I was watering the flowers. Look how much everyone’s flowers have grown!'),
      greet: [L('오늘 좋았던 일 있어요? 💬', 'Any good thing today? 💬'), L('꽃밭 구경하고 가요!', 'Come see the garden!')], pre: ['', ''] },
    { id: 'bear', x: 3900, d: 0.12, emoji: '🐻', color: '#d6a877', name: L('곰 포근', 'Bear Snug'), role: L('포근하게 안아 주는 친구', 'A cozy hugger'),
      hi: L('왔구나. 오늘 하루 어땠어요? 무슨 마음이든 포근하게 들어줄게요.', 'You’re here. How was your day? Whatever you feel, I’ll listen gently.'),
      who: L('나는 곰 포근이에요. 꼭 안아 주듯 포근하게 이야기를 들어 줘요.', 'I’m Bear Snug. I listen as warmly as a hug.'),
      doing: L('꿀차를 마시며 쉬고 있었어요. 같이 쉬어 갈래요?', 'I was resting with some honey tea. Want to rest with me?'),
      greet: [L('포근하게 들어 줄게요 💬', 'I’ll listen warmly 💬'), L('오늘 하루 어땠어요?', 'How was your day?')], pre: [L('음… ', 'Hmm… '), ''] },
    { id: 'haesol', human: true, x: 4440, d: 0.1, range: [4400, 4490], speed: 8, emoji: '🍵', color: '#e8d9c4',
      name: L('해솔 할머니', 'Grandma Haesol'), role: L('차 끓이는 할머니', 'Tea grandma'),
      look: { s: 1, h: 0, hcol: '#d8d3cd', hs: 5, o: 7, ot: 2, worn: [5] },
      hi: L('아이고, 왔어요? 따뜻한 보리차 한 잔 하고 쉬었다 가요. 오늘은 어땠어요?', 'Oh my, you’re here! Have a cup of warm barley tea and rest a while. How was today?'),
      who: L('나는 해솔 할머니예요. 빗소리 정자 옆에서 차를 끓이며 친구들 이야기를 들어요.', 'I’m Grandma Haesol. I make tea by the Rain Pavilion and listen to everyone’s stories.'),
      doing: L('보리차를 끓이고 있었어요. 김이 모락모락 나는 걸 보면 마음이 편안해져요.', 'I was making barley tea. Watching the steam rise makes my heart feel calm.'),
      greet: [L('차 한 잔 하고 가요 💬', 'Have some tea 💬'), L('천천히 쉬었다 가요', 'Rest a while, dear')], pre: [L('아이고, ', 'Oh my, '), L('그래그래, ', 'There, there, ')] },
    { id: 'rabbit', x: 5020, d: 0.1, emoji: '🐰', color: '#eac2d2', name: L('토끼 깡총', 'Bunny Hop'), role: L('응원하는 친구', 'A cheerful friend'),
      hi: L('안녕! 무슨 일이 있었어요? 내가 귀 쫑긋 세우고 들어줄게요!', 'Hi! What happened? My ears are up — I’m listening!'),
      who: L('나는 토끼 깡총이에요! 깡총깡총 뛰어다니며 친구들을 응원해요.', 'I’m Bunny Hop! I hop around cheering everyone on.'),
      doing: L('명언 계단을 오르다 잠깐 쉬는 중이에요! 계단이 끝없이 이어져서 신나요.', 'I’m taking a break from climbing the Wisdom Stairs! They never end — so fun!'),
      greet: [L('깡총! 💬 같이 이야기해요', 'Hop! 💬 Let’s talk'), L('오늘도 응원해요!', 'Cheering for you!')], pre: [L('깡총! ', 'Hop! '), ''] },
    { id: 'byeoli', human: true, x: 5910, d: 0.14, range: [5850, 5990], speed: 18, emoji: '🔭', color: '#8fb8e3',
      name: L('별이', 'Byeoli'), role: L('별을 좋아하는 아이', 'Star lover'),
      look: { s: 0, h: 7, hs: 3, o: 0, ot: 0, worn: [10] },
      hi: () => L('안녕! 나는 별이에요. 오늘 달은 ' + moonInfo().name + '이래요! 같이 하늘 이야기할래요?', 'Hi! I’m Byeoli. Tonight’s moon is a ' + moonInfo().name + '! Want to talk about the sky?', '你好！我是星仔。今仔日的月娘是「' + moonInfo().name + '」！欲做伙講天頂的故事無？'),
      who: L('나는 별이에요. 별자리랑 달 이야기를 제일 좋아해요.', 'I’m Byeoli. I love stars, constellations and the moon.'),
      doing: () => L('망원경으로 하늘을 보고 있었어요. 오늘 달은 ' + moonInfo().name + '이에요!', 'I was looking at the sky. Tonight’s moon is a ' + moonInfo().name + '!', '我拄才用望遠鏡咧看天。今仔日的月娘是「' + moonInfo().name + '」！'),
      greet: [L('오늘 달 모양 알아요? 💬', 'Know tonight’s moon? 💬'), L('같이 별 볼래요?', 'Stargaze with me?')], pre: ['', ''] },
  ];
  const val = (v) => (typeof v === 'function' ? v() : v);
  const pickOne = (a) => a[randInt(a.length)];

  /* ----- 무엇에 대한 말인지 알아듣기 (낱말 단서) ----- */
  const ZONE_RE = ZONES.map((z) => [z.id, new RegExp('(' + [z.name, z.short].map((x) => x.replace(/\s+/g, '\\s*')).join('|') + ')', 'i')]);
  const INTENTS = [
    ['crisis', /(죽고\s*싶|죽을래|죽어\s*버|자살|자해|목숨|사라지고\s*싶|없어지고\s*싶|살기\s*싫|kill\s*myself|suicide|want\s*to\s*die|hurt\s*myself|self[-\s]?harm)/i],
    ['harm', /(때려|때렸|때린|맞았|맞아서|폭력|학대|괴롭|따돌|왕따|놀려|놀림|bull(y|ied|ying)|hit\s*me|beat\s*me|abuse)/i],
    ['poem', /(동시|시\s*(들려|읽어|하나)|이야기\s*(들려|해\s*줘)|poem|story)/i],
    ['joke', /(웃긴|재밌는\s*(얘기|이야기|거)|농담|수수께끼|퀴즈|joke|funny|riddle)/i],
    ['moon', /(오늘\s*달|달\s*모양|보름달|초승달|하현달|상현달|그믐달|별자리|별\s*(보|이야기)|하늘\s*(보|이야기)|moon|constellation|stars?\b|sky)/i],
    ['test', /(시험|발표|대회|떨려|긴장|단원\s*평가|받아쓰기|test|exam|quiz|presentation|nervous)/i],
    ['friend', /(싸웠|다퉜|삐졌|절교|친구(랑|와|가|한테|들이)|fight|argue|my\s*friend)/i],
    ['family', /(엄마|아빠|부모|동생|형이|형한테|누나|언니|오빠|가족|할머니|할아버지|mom|dad|parent|brother|sister|family|grand(ma|pa))/i],
    ['study', /(공부|숙제|학원|성적|수학|영어\s*단어|homework|study|grades?|math)/i],
    ['sleep', /(잠이?\s*안|못\s*자|악몽|졸려|sleep|nightmare)/i],
    ['sad', /(슬퍼|슬프|속상|우울|눈물|울었|울고|울어|서운|\bsad\b|cry|upset|\bdown\b|hurt)/i],
    ['angry', /(화나|화가|화났|짜증|열받|억울|빡치|angry|\bmad\b|annoyed|unfair)/i],
    ['worry', /(걱정|불안|무서|두려|겁나|worr|anxious|scared|afraid|fear)/i],
    ['lonely', /(외로|혼자|친구가\s*없|아무도|lonely|alone|no\s*friends)/i],
    ['tired', /(피곤|힘들|지쳐|지친|기운이?\s*없|tired|exhausted|worn\s*out)/i],
    ['bored', /(심심|지루|할\s*게\s*없|bored)/i],
    ['recommend', /(추천|어디\s*(가|갈)|뭐\s*하지|뭐\s*할까|뭐\s*하면|what\s*should|recommend|where\s*should)/i],
    ['proud', /(잘했|칭찬|해냈|성공|1등|상\s*받|proud|did\s*it|\bwon\b)/i],
    ['happy', /(기뻐|기쁘|행복|신나|신났|재밌었|재미있었|좋았|최고|설레|happy|excited|great|awesome|\bfun\b|glad)/i],
    ['loveyou', /(좋아해|사랑해|love\s*you|like\s*you)/i],
    ['who', /(누구(야|세요|예요|니)?|이름이?\s*뭐|넌\s*뭐|너는\s*뭐|who\s*are\s*you|your\s*name)/i],
    ['doing', /(뭐\s*해|뭐하|뭐\s*하고|what\s*are\s*you\s*doing)/i],
    ['bye', /(잘\s*있어|안녕히|갈게|가볼게|다음에\s*봐|\bbye\b|see\s*you|good\s*night)/i],
    ['thanks', /(고마|감사|땡큐|thank)/i],
    ['greet', /^(안녕|하이|헬로|반가|hello|\bhi\b|hey)/i],
    ['ok', /(괜찮|그냥|보통|so\s*so|okay|\bfine\b)/i],
    ['yes', /^(응|어|네|넹|그래|좋아|웅|yes|yeah|yep|ok|sure)[.!~ ]*$/i],
    ['no', /^(아니|아뇨|싫어|no|nope)[.!~ ]*$/i],
  ];
  // 台語·華語 낱말 단서 (타이완에서 온 친구들)
  const INTENTS_ZH = {
    crisis: /(想死|欲死|去死|自殺|自殘|傷害自己|割手|活袂落去|活不下去|不想活|毋想活|消失)/,
    harm: /(拍我|打我|予人拍|被打|霸凌|欺負|蝦人|排擠|笑我|家暴|虐待)/,
    poem: /(童詩|唸詩|念詩|故事)/,
    joke: /(笑話|好笑|謎猜|猜謎|謎語|膨風)/,
    moon: /(月娘|月亮|月光|星座|天星|星星|天頂|天空)/,
    test: /(考試|小考|月考|比賽|報告|緊張|驚惶)/,
    friend: /(冤家|吵架|朋友|同學|絕交)/,
    family: /(阿母|媽媽|阿爸|爸爸|爸母|小弟|小妹|阿兄|阿姊|阿公|阿媽|家人|厝裡)/,
    study: /(讀冊|功課|作業|補習|成績|數學)/,
    sleep: /(睏袂去|睡不著|失眠|歹夢|惡夢|愛睏)/,
    sad: /(傷心|難過|艱苦|鬱卒|想欲哭|哭|目屎|心酸)/,
    angry: /(受氣|生氣|氣死|火大|冤枉|討厭|煩)/,
    worry: /(煩惱|擔心|驚|害怕|不安|怕)/,
    lonely: /(孤單|寂寞|一个人|一個人|無朋友|沒朋友)/,
    tired: /(忝|累|疲勞|無力|沒力)/,
    bored: /(無聊|無趣)/,
    recommend: /(推薦|去佗位|去哪|欲做啥|要做什麼)/,
    proud: /(做到矣|成功|第一名|得獎|呵咾|稱讚)/,
    happy: /(歡喜|開心|快樂|高興|爽|好耍|好玩|讚)/,
    loveyou: /(愛你|佮意你|喜歡你)/,
    who: /(你是啥人|你是誰|你叫啥|你的名)/,
    doing: /(咧創啥|在做什麼|做啥物)/,
    bye: /(再會|再見|拜拜|慢行|晚安)/,
    thanks: /(多謝|感謝|謝謝|勞力)/,
    greet: /^(你好|哈囉|嗨|早安|您好)/,
    ok: /(無要緊|普通|還好|沒事|馬馬虎虎)/,
    yes: /^(好|著|是|嗯|會|要|欲)[.!~ 。！]*$/,
    no: /^(毋|無|不要|毋愛|沒有|不)[.!~ 。！]*$/,
  };
  function intentOf(text) {
    for (const [k, re] of INTENTS) if (re.test(text) || (INTENTS_ZH[k] && INTENTS_ZH[k].test(text))) return k;
    for (const [id, re] of ZONE_RE) if (re.test(text)) return 'zone:' + id;
    return 'other';
  }

  /* ----- 대답 (말 + 이어지는 질문 + 같이 가 볼 곳) ----- */
  const R = {
    sad: { l: [L('많이 속상했겠어요. 그 마음, 충분히 그럴 수 있어요.', 'That must have really hurt. It’s okay to feel that way.'), L('마음이 아팠군요. 이야기해 줘서 고마워요.', 'Your heart hurt. Thank you for telling me.'), L('속상할 땐 울어도 괜찮아요. 눈물은 마음을 씻어 줘요.', 'It’s okay to cry when you’re sad. Tears wash the heart.')],
      q: [L('어떤 일이 있었는지 조금 더 말해 줄래요?', 'Will you tell me a little more about what happened?'), L('지금 마음을 날씨로 말하면 어떤 날씨예요?', 'If your heart were weather right now, what would it be?')], go: ['reading', L('다독이는 말 보러 가기', 'Read some comforting words')], heavy: 1 },
    angry: { l: [L('화가 많이 났군요. 화는 ‘나에게 중요한 게 있다’는 신호이기도 해요.', 'You’re really angry. Anger can mean something matters to you.'), L('억울하고 화났겠다. 그 마음 충분히 그럴 수 있어요.', 'That sounds unfair and upsetting. Your feelings make sense.')],
      q: [L('숨을 길게 ‘후—’ 내쉬어 볼까요? 그리고 무엇 때문에 화가 났는지 이름을 붙여 봐요.', 'Let’s breathe out a long “whoo—”. Then try naming what made you angry.')], go: ['rain', L('빗소리 들으며 식히기', 'Cool down with the rain')], heavy: 1 },
    worry: { l: [L('걱정이 마음을 꽉 채우고 있나 봐요.', 'It sounds like worry is filling up your heart.'), L('불안할 땐 누구나 마음이 콩닥콩닥해요.', 'Everyone’s heart pounds when they feel anxious.')],
      q: [L('그 걱정 가운데 지금 내가 할 수 있는 작은 일은 뭐가 있을까요?', 'Is there one small thing you can do about it right now?'), L('걱정을 상자에 맡겨 두고 나중에 다시 열어 보는 방법도 있어요.', 'You can also leave the worry in a box and open it again later.')], go: ['tool:worry', L('걱정 상자에 맡기기', 'Put it in the worry box')], heavy: 1 },
    test: { l: [L('곧 중요한 일이 있군요! 긴장되는 건 잘하고 싶은 마음이 있어서예요.', 'Something big is coming up! Feeling nervous means you want to do well.'), L('떨리는 건 자연스러워요. 준비한 만큼 충분히 잘할 거예요.', 'It’s natural to feel nervous. You’ll do just fine with what you prepared.')],
      q: [L('넷을 세며 들이쉬고, 여섯을 세며 내쉬어 볼까요? 조금 나아졌어요?', 'Breathe in for 4 and out for 6. Feel a little better?')], go: ['tree', L('같이 숨 고르기', 'Breathe together')], heavy: 1 },
    friend: { l: [L('친구랑 마음이 엇갈렸군요. 많이 신경 쓰이겠어요.', 'You and your friend didn’t see eye to eye. That must be on your mind.'), L('친구 사이에 다툼이 생기면 마음이 무거워요.', 'Arguing with a friend makes the heart feel heavy.')],
      q: [L('그 친구에게 하고 싶은 말이 있다면 뭐예요?', 'If you could tell your friend one thing, what would it be?'), L('먼저 ‘아까는 미안했어’라고 말해 보면 어때요? 용기가 필요하지만 마음이 가벼워질 거예요.', 'How about saying “Sorry about earlier” first? It takes courage, but it lightens the heart.')], go: ['lantern', L('마음 내려놓으러 가기', 'Let the feeling go')], heavy: 1 },
    family: { l: [L('가족 이야기군요. 가까운 사이라서 더 마음이 쓰이죠.', 'It’s about family. We care more because they’re close.'), L('가족이랑 있었던 일이군요.', 'Something happened with your family.')],
      q: [L('그때 마음이 어땠어요?', 'How did you feel then?'), L('가족에게 지금 마음을 짧게 말해 보면 어떨까요?', 'Could you tell your family how you feel, even briefly?')], heavy: 1 },
    study: { l: [L('공부하느라 애쓰고 있군요.', 'You’re working hard at studying.'), L('숙제나 공부가 많으면 지칠 수 있어요.', 'Lots of homework can wear you out.')],
      q: [L('작게 나눠서 하나씩 해 보면 어때요? 제일 쉬운 것부터!', 'Try breaking it into small pieces. Start with the easiest!'), L('공부하다가 잠깐 쉬는 것도 실력이에요.', 'Taking short breaks is a skill too.')], go: ['stair', L('명언 계단 오르기', 'Climb the Wisdom Stairs')] },
    sleep: { l: [L('잠이 잘 안 오는군요.', 'You’re having trouble sleeping.'), L('밤에 마음이 복잡하면 잠들기 어려워요.', 'It’s hard to fall asleep when your mind is busy.')],
      q: [L('누워서 발끝부터 머리까지 하나씩 힘을 빼 봐요. ‘잠드는 숨’도 도움이 돼요.', 'Lie down and relax from your toes to your head. The “sleepy breath” helps too.')], go: ['tree', L('잠드는 숨 해보기', 'Try the sleepy breath')] },
    lonely: { l: [L('혼자인 것 같은 날이군요. 나한테 이야기해 줘서 고마워요.', 'It feels like you’re alone today. Thank you for telling me.'), L('외로울 땐 마음이 텅 빈 것 같죠.', 'Loneliness can make the heart feel empty.')],
      q: [L('오늘 ‘안녕’ 하고 먼저 인사해 볼 사람이 있을까요?', 'Is there someone you could say “hi” to first today?'), L('이 마을을 돌아다니면 다른 친구들도 만날 수 있어요.', 'Walk around the village and you’ll meet other friends too.')], go: ['tool:kind', L('오늘의 친절 미션 보기', 'See today’s kindness mission')], heavy: 1 },
    tired: { l: [L('많이 지쳤군요. 오늘 정말 애썼어요.', 'You’re really worn out. You tried so hard today.'), L('힘들 땐 쉬어 가도 돼요. 쉬는 것도 중요한 일이에요.', 'It’s okay to rest when things are hard. Resting matters too.')],
      q: [L('잠깐 눈을 감고 빗소리를 들어 볼까요?', 'Want to close your eyes and listen to the rain for a bit?')], go: ['rain', L('빗소리 듣기', 'Listen to the rain')] },
    bored: { l: [L('심심하군요! 그럼 재미있는 걸 찾아볼까요?', 'Bored? Let’s find something fun!')],
      q: [L('명언 계단은 끝없이 이어져요. 어디까지 오를 수 있는지 도전해 볼래요?', 'The Wisdom Stairs never end. Want to see how high you can climb?')], go: ['stair', L('명언 계단 가기', 'Go to the Wisdom Stairs')] },
    happy: { l: [L('와, 좋은 일이 있었군요! 듣기만 해도 기분이 좋아져요.', 'Wow, something good happened! I feel happy just hearing it.'), L('그 기쁜 마음 정말 반가워요!', 'I’m so glad you feel that way!')],
      q: [L('무엇 덕분에 기분이 좋았어요? 마음 꽃밭에 씨앗으로 심어 두면 오래 기억할 수 있어요.', 'What made you feel good? Plant it as a seed in the Heart Garden to remember it.')], go: ['garden', L('좋은 일 심으러 가기', 'Plant a good thing')] },
    proud: { l: [L('정말 잘했어요! 스스로를 꼭 칭찬해 줘요.', 'You did great! Be sure to praise yourself.'), L('멋져요! 그동안 노력한 덕분이에요.', 'Amazing! That’s thanks to all your effort.')],
      q: [L('어떻게 해냈는지 들려줄래요?', 'Will you tell me how you did it?')], go: ['garden', L('좋은 일 심으러 가기', 'Plant a good thing')] },
    ok: { l: [L('괜찮다니 다행이에요.', 'I’m glad you’re okay.'), L('그렇군요. 평범한 날도 소중해요.', 'I see. Ordinary days are precious too.')],
      q: [L('오늘 작게라도 좋았던 일이 있었어요?', 'Was there anything good today, even something small?')] },
    loveyou: { l: [L('고마워요! 그렇게 말해 주니 마음이 따뜻해져요. 그 다정한 마음을 친구와 가족에게도 나눠 줘요.', 'Thank you! That warms my heart. Share that kindness with your friends and family too.')] },
    thanks: { l: [L('나도 고마워요! 이야기 나눠서 즐거웠어요.', 'Thank you too! I enjoyed talking.'), L('천만에요. 언제든 또 놀러 와요.', 'You’re welcome. Come visit anytime.')] },
  };
  const JOKES = L([
    '세상에서 가장 뜨거운 과일은? …천도복숭아! (천 도) 🍑', '왕이 넘어지면? …킹콩! 👑', '소가 웃으면? …우하하! 🐮', '아홉 명의 아이를 세 글자로 하면? …아이구! (아이 9) 😄', '바나나가 웃으면? …바나나킥! 🍌',
  ], [
    'Why did the cookie go to the doctor? It felt crummy! 🍪', 'What do you call a sleeping dinosaur? A dino-snore! 🦕', 'Why are fish so smart? They live in schools! 🐟', 'What has hands but can’t clap? A clock! ⏰',
  ]);
  const ZONE_DESC = {
    plaza: L('쉼터 광장은 마을의 한가운데예요. 안내를 보고 오늘의 친절 미션도 확인할 수 있어요.', 'Shelter Square is the heart of the village. Check the guide and today’s kindness mission there.'),
    reading: L('마음 글밭에는 동시와 다독이는 말, 좋은 말이 있어요.', 'The Reading Nook has poems, comforting words and good sayings.'),
    shop: L('숲속 가게에서 마음 동전으로 옷과 동물 친구를 고를 수 있어요.', 'At the Forest Shop you can spend heart coins on outfits and pets.'),
    links: L('링크 나눔터에서는 좋은 자료와 생각을 나눠요.', 'The Link Board is where we share good links and thoughts.'),
    tree: L('숨 쉬는 나무에서는 숨 고르기, 지금 여기, 생각 구름을 해 볼 수 있어요.', 'At the Breathing Tree you can breathe, try Here & now, or float thought clouds.'),
    spring: L('마음 구슬 샘에서 구슬을 한 알씩 넘기며 숨을 세어요.', 'At the Bead Spring you count breaths, one bead at a time.'),
    lantern: L('염원 등불터에서는 바라는 마음을 등불로 띄우고, 무거운 마음은 내려놓아요.', 'At the Wish Lanterns you float hopes and let heavy feelings go.'),
    garden: L('마음 꽃밭에는 좋았던 일을 심고, 모두 함께 꽃을 가꿔요.', 'In the Heart Garden you plant good things and grow flowers together.'),
    pond: L('마음 날씨 연못에서는 지금 마음에 날씨 이름을 붙여요. 걱정 상자도 있어요.', 'At the Mood Pond you name your feelings like weather. The worry box is there too.'),
    rain: L('빗소리 정자에서는 빗소리, 시냇물, 숲, 파도 소리를 들으며 쉬어요.', 'At the Rain Pavilion you rest with rain, stream, forest or wave sounds.'),
    stair: L('명언 계단은 끝없이 이어져요. 10칸마다 좋은 말을 만나요.', 'The Wisdom Stairs never end. You find good words every 10 steps.'),
    temple: L('고요한 산사에서는 탑돌이를 하고 범종 소리를 끝까지 들어요.', 'At the Quiet Temple you walk around the pagoda and listen to the bell.'),
    hill: L('별빛 언덕에서는 별이 된 마음을 보고, 하늘을 올려다볼 수 있어요.', 'On Starlight Hill you see wishes that became stars and look up at the sky.'),
  };
  const FALLBACK = [
    L('그렇구나. 조금 더 이야기해 줄래요?', 'I see. Will you tell me a little more?'),
    L('응응, 듣고 있어요. 그래서 어떻게 됐어요?', 'Mm-hm, I’m listening. What happened next?'),
    L('이야기해 줘서 고마워요. 그때 마음은 어땠어요?', 'Thanks for telling me. How did you feel then?'),
    L('그랬군요. 지금은 어떤 기분이에요?', 'I see. How are you feeling now?'),
    L('음, 그 마음 알 것 같아요. 내가 도울 수 있는 게 있을까요?', 'Hmm, I think I understand. Is there anything I can do to help?'),
  ];
  const START_CHIPS = [
    [L('😊 기분 좋아요', '😊 I feel good'), L('오늘 기분 좋아요', 'I feel good today')],
    [L('😟 걱정 있어요', '😟 I’m worried'), L('걱정이 있어요', 'I have a worry')],
    [L('😢 속상해요', '😢 I’m upset'), L('속상해요', 'I’m upset')],
    [L('😠 화났어요', '😠 I’m angry'), L('화가 났어요', 'I’m angry')],
    [L('🥱 심심해요', '🥱 I’m bored'), L('심심해요', 'I’m bored')],
    [L('🗺️ 어디 가면 좋아요?', '🗺️ Where should I go?'), L('어디 가면 좋을까요?', 'Where should I go?')],
  ];

  let curRes = null, csGotCoin = false, csTurns = 0, csLast = '', csTyping = null;
  function csBubble(who, text, isHtml) {
    const b = el('div', 'cs-row ' + who);
    if (who === 'npc') b.innerHTML = '<span class="cs-av">' + curRes.emoji + '</span><div class="cs-bubble"></div>';
    else b.innerHTML = '<div class="cs-bubble"></div>';
    const bb = b.querySelector('.cs-bubble');
    if (isHtml) bb.innerHTML = text; else bb.textContent = text;
    $('csBody').appendChild(b);
    $('csBody').scrollTop = $('csBody').scrollHeight;
    return b;
  }
  function csOptions(opts) {
    $('csBody').querySelectorAll('.cs-opts').forEach((x) => x.remove());
    const box = el('div', 'cs-opts');
    opts.forEach((o) => { const b = el('button', 'cs-opt'); b.type = 'button'; b.textContent = o.label; b.addEventListener('click', () => { box.remove(); o.fn(); }); box.appendChild(b); });
    $('csBody').appendChild(box);
    $('csBody').scrollTop = $('csBody').scrollHeight;
    return box;
  }
  function npcSay(text, opts, delay) {
    if (csTyping) csTyping.remove();
    csTyping = csBubble('npc', '<span class="cs-dots"><i></i><i></i><i></i></span>', true);
    const me0 = curRes;
    setTimeout(() => {
      if (csTyping) { csTyping.remove(); csTyping = null; }
      if (curRes !== me0 || $('talkModal').hidden) return;
      csBubble('npc', text);
      if (opts && opts.length) csOptions(opts);
    }, delay || Math.min(1400, 450 + text.length * 12));
  }
  function goAction(go) {
    const [g, label] = go;
    return { label: '→ ' + label, fn: () => { closeModal('talkModal'); if (g.indexOf('tool:') === 0) goTool(g.slice(5)); else if (g === 'tree' && /잠드는|sleepy/i.test(label)) { enterZone('tree'); setBreathMode('breath'); } else warpTo(g); } };
  }
  function openCounsel(res) {
    curRes = res; csGotCoin = false; csTurns = 0; csLast = '';
    $('csIco').textContent = res.emoji; $('csName').textContent = res.name;
    $('csSub').textContent = res.role + ' · ' + L('하고 싶은 말을 편하게 적어 보세요.', 'Say whatever is on your mind.');
    $('csBody').textContent = ''; $('csText').value = '';
    openModal('talkModal');
    csBubble('npc', val(res.hi));
    csOptions(START_CHIPS.map(([label, say]) => ({ label, fn: () => userSay(say) })));
    if (!isTouch) setTimeout(() => $('csText').focus(), 60);
  }
  function endChips() { return [{ label: L('숲으로 돌아가기', 'Back to the forest'), fn: () => closeModal('talkModal') }]; }
  function giveTalkCoin() {
    if (csGotCoin) return '';
    csGotCoin = true; const add = earn('talk');
    return add ? ' 🪙+' + add : '';
  }
  function userSay(raw) {
    const text = String(raw || '').trim().slice(0, 80);
    if (!text || !curRes) return;
    csBubble('me', text);
    csTurns++;
    const chk = window.Filter ? window.Filter.check(text) : { ok: true };
    const pre = pickOne(curRes.pre || ['']);
    const rude = /(바보|멍청|꺼져|닥쳐|못생|돼지야|stupid|idiot|dumb|shut\s*up|hate\s*you|ugly)/i.test(text);
    if (rude || (!chk.ok && !/전화|개인정보|링크/.test(chk.reason))) { npcSay(L('그 말은 듣는 마음이 아플 수 있어요. 바른 말, 고운 말로 다시 이야기해 줄래요?', 'Those words might hurt. Could you say it again with kind words?')); return; }
    if (!chk.ok) { npcSay(L('이름이나 전화번호, 주소 같은 건 여기에 적지 않아요. 마음만 편하게 이야기해 줘요.', 'Let’s not share names, phone numbers or addresses here. Just tell me how you feel.')); return; }
    let k = intentOf(text);
    if (k === 'crisis') {
      csLast = 'crisis';
      npcSay(L('그 말을 들으니 정말 걱정돼요. 힘든 마음을 이야기해 줘서 고마워요. 혼자 견디지 않아도 돼요. 지금 바로 믿을 수 있는 어른이나 선생님께 꼭 이야기해요. 전화로도 도움을 받을 수 있어요: 청소년상담 ☎1388, 자살예방상담 ☎109 (24시간)',
        'I’m really worried hearing that. Thank you for telling me. You don’t have to carry this alone. Please talk to a trusted adult or teacher right now. In Korea you can also call 1388 (youth counseling) or 109 (24-hour crisis line).'),
        [{ label: L('🧑‍🏫 어른께 이야기할게요', '🧑‍🏫 I’ll tell an adult'), fn: () => { csBubble('me', L('어른께 이야기할게요', 'I’ll tell an adult')); npcSay(L('정말 용기 있는 결정이에요. 지금 바로 이야기해요. 나도 여기서 응원할게요. 🌿', 'That’s a brave choice. Go tell them now — I’m cheering for you. 🌿'), endChips()); } },
          goAction(['tree', L('같이 숨 고르기', 'Breathe together')])], 900);
      return;
    }
    if (k === 'harm') {
      csLast = 'harm';
      npcSay(L('그런 일이 있었다니 많이 아프고 무서웠겠어요. 그건 절대 내 잘못이 아니에요. 꼭 선생님이나 부모님께 이야기해요. 학교폭력은 ☎117에서도 도와줘요.',
        'That must have hurt and been scary. It is never your fault. Please tell a teacher or your parents. In Korea, school violence help is at 117.'),
        [{ label: L('🧑‍🏫 선생님께 말할게요', '🧑‍🏫 I’ll tell my teacher'), fn: () => { csBubble('me', L('선생님께 말할게요', 'I’ll tell my teacher')); npcSay(L('잘 생각했어요. 이야기하는 건 용기 있는 일이에요. 🌿', 'Good thinking. Speaking up takes courage. 🌿'), endChips()); } }], 900);
      return;
    }
    if (k === 'yes' && csLast === 'offerPoem') k = 'poem';
    if ((k === 'yes' || k === 'no') && !csLast) k = 'other';
    let say = '', opts = null;
    if (k === 'poem') {
      const p = pickOne(CALM.POEMS || [{ t: '숨', b: '' }]);
      say = L('동시 한 편 들려줄게요.\n\n「' + p.t + '」\n' + p.b, 'Here’s a poem for you.\n\n“' + p.t + '”\n' + p.b, '唸一首童詩予你聽。\n\n「' + p.t + '」\n' + p.b);
      opts = [goAction(['reading', L('마음 글밭에서 더 읽기', 'Read more in the Reading Nook')])];
    } else if (k === 'joke') { say = pickOne(JOKES) + ' ' + L('조금 웃었어요? 😊', 'Did that make you smile? 😊'); }
    else if (k === 'moon') { const m = moonInfo(); say = L('오늘 달은 ' + m.name + '이에요. 별빛 언덕에서 ‘하늘 올려다보기’를 하면 이번 달 별자리도 볼 수 있어요.', 'Tonight’s moon is a ' + m.name + '. Try “Look up at the sky” on Starlight Hill to see this month’s constellations.', '今仔日的月娘是「' + m.name + '」。佇天星山崙「看天頂」，就看會著這個月的星座。'); opts = [goAction(['tool:awe', L('하늘 올려다보기', 'Look up at the sky')])]; }
    else if (k === 'who') say = val(curRes.who);
    else if (k === 'doing') { say = val(curRes.doing); if (curRes.id === 'yunseul') csLast = 'offerPoem'; }
    else if (k === 'greet') say = pre + L('반가워요! 오늘 기분은 어때요?', 'Nice to see you! How are you feeling today?');
    else if (k === 'bye') { say = L('잘 가요! 또 놀러 와요. 🌿', 'Bye! Come visit again. 🌿') + giveTalkCoin(); opts = endChips(); }
    else if (k === 'thanks') { say = pickOne(R.thanks.l) + giveTalkCoin(); opts = endChips(); }
    else if (k === 'recommend') { const ids = ['tree', 'rain', 'garden', 'stair', 'hill', 'pond', 'temple']; const z = pickOne(ids); say = L('이런 곳은 어때요? ', 'How about this? ') + ZONE_DESC[z]; opts = [goAction([z, zoneById(z).name + L(' 가기', '')])]; }
    else if (k.indexOf('zone:') === 0) { const z = k.slice(5); say = ZONE_DESC[z] || ''; opts = [goAction([z, zoneById(z).name + L(' 가기', '')])]; }
    else if (k === 'yes') say = L('좋아요! 그럼 천천히 이야기해 봐요.', 'Great! Let’s talk slowly.');
    else if (k === 'no') say = L('괜찮아요. 말하고 싶을 때 말해도 돼요. 나는 여기 있을게요.', 'That’s okay. Tell me whenever you want. I’ll be here.');
    else if (R[k]) {
      const r = R[k];
      say = pre + pickOne(r.l) + (r.q ? ' ' + pickOne(r.q) : '');
      if (r.go) opts = [goAction(r.go)];
      if (r.heavy && csTurns >= 3) say += ' ' + L('혹시 마음이 계속 무겁다면 믿을 수 있는 어른이나 선생님께도 꼭 이야기해요.', 'If it keeps feeling heavy, please tell a trusted adult or teacher too.');
    } else {
      say = pickOne(FALLBACK.filter((x) => x !== csLast));
    }
    if (k !== 'doing') csLast = k === 'other' ? say : k;
    if (!opts && csTurns >= 5) opts = [{ label: L('😊 고마워요, 이제 갈게요', '😊 Thanks, I’ll go now'), fn: () => userSay(L('고마워요', 'Thanks')) }];
    npcSay(say, opts);
  }
  $('csForm').addEventListener('submit', (e) => { e.preventDefault(); const v = $('csText').value; $('csText').value = ''; userSay(v); });

  /* ----- 마을 친구 그리기 · 오가기 · 먼저 인사하기 ----- */
  function spawnResidents() {
    RESIDENTS.forEach((r) => {
      const label = '<div class="p-label talk-label"><b>💬 ' + esc(r.name) + '</b><small>' + esc(r.role) + '</small></div><span class="talk-mark" aria-hidden="true">💬</span>';
      let e;
      if (r.human) {
        e = el('div', 'person human-npc talker', label + '<div class="flipper">' + A.person(r.look) + '</div><span class="res-ring"></span>');
        r.tx = r.x; r.wait = rand(1, 4);
      } else {
        e = el('div', 'resident talker r-' + r.id, label + '<div class="res-body"><span class="res-face">' + r.emoji + '</span></div><span class="res-ring"></span>');
      }
      e.style.setProperty('--rc', r.color);
      e.setAttribute('role', 'button'); e.setAttribute('aria-label', r.name + ' — ' + L('이야기하기', 'Talk'));
      peopleEl.appendChild(e); r.el = e;
    });
  }
  /* ===================== 이슬콩 친구들 =====================
   * 꽃을 심으면 땅에서 쏙 나와 졸졸 따라다니는 작은 친구 (마음쉼터 창작 캐릭터)
   * 동글동글한 이슬방울 몸 · 점 눈 · 볼터치 — 팔다리·머리 잎 없음 */
  const DEW_MAX = 7;
  const DEW_CHEERS = L(
    ['같이 걸어서 좋아요!', '오늘도 잘하고 있어요', '천천히 가도 괜찮아요', '꽃이 쑥쑥 자라요', '숨 한 번 크게 쉬어요', '우리 또 꽃 심어요!', '반가워요, 친구!'],
    ['I love walking with you!', 'You’re doing great today', 'It’s okay to go slowly', 'The flowers are growing!', 'Take one big breath', 'Let’s plant more flowers!', 'Hi there, friend!'],
    ['佮你做伙行足歡喜！', '你今仔日嘛真讚', '寬寬仔行無要緊', '花咧大矣', '大大喘一口氣', '咱閣來種花！', '你好，朋友！']);
  const dewTint = (hex) => {
    const n = parseInt(String(hex).slice(1), 16), mix = (c) => Math.round(c + (255 - c) * 0.42);
    let r = mix(n >> 16), g = mix((n >> 8) & 255), b = mix(n & 255);
    if (r > 240 && g > 240 && b > 240) { r = 214; g = 238; b = 250; } // 흰 꽃은 맑은 하늘빛으로
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  };
  const dewArt = (col) => '<svg viewBox="0 0 40 40" aria-hidden="true">' +
    '<ellipse cx="20" cy="37" rx="11" ry="2.4" fill="rgba(40,60,40,.18)"/>' +
    '<path d="M20 5 C27 12 33 18 33 25 A13 12 0 0 1 7 25 C7 18 13 12 20 5 Z" fill="' + col + '" stroke="rgba(60,80,90,.28)" stroke-width="1.2"/>' +
    '<ellipse cx="14.5" cy="18" rx="3" ry="4.4" fill="#fff" opacity=".75" transform="rotate(-24 14.5 18)"/>' +
    '<circle cx="16.4" cy="26" r="1.6" fill="#3c4a52"/><circle cx="23.6" cy="26" r="1.6" fill="#3c4a52"/>' +
    '<path d="M18.2 29.4 Q20 31 21.8 29.4" stroke="#3c4a52" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
    '<ellipse cx="13.2" cy="29.2" rx="2.2" ry="1.3" fill="#ff9fb0" opacity=".6"/><ellipse cx="26.8" cy="29.2" rx="2.2" ry="1.3" fill="#ff9fb0" opacity=".6"/></svg>';
  let dews = [];
  let dewMoveT = 0, dewLastX = me.x, dewLastD = me.d;
  function saveDew() { store.set('ms_dew', dews.map((d) => d.f)); }
  function makeDew(f, pop) {
    const fl = A.FLOWERS[clamp(f | 0, 0, A.FLOWERS.length - 1)];
    const e = el('div', 'dewbean' + (pop ? ' pop' : ''), '<div class="dew-body">' + dewArt(dewTint(fl.color)) + '</div>');
    e.setAttribute('role', 'button');
    e.setAttribute('aria-label', L('이슬콩 친구', 'Dewbean friend', '露豆仔朋友'));
    const d = { f: f | 0, el: e, x: me.x - me.facing * (40 + dews.length * 26), d: clamp(me.d + 0.04, 0, 1), ph: Math.random() * 6 };
    e.style.setProperty('--hop-delay', (-d.ph / 4).toFixed(2) + 's');
    e.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      e.classList.remove('cheer'); void e.offsetWidth; e.classList.add('cheer');
      showBubble(e, pickOne(DEW_CHEERS), 2600, 'dew-bubble'); Sound.tok();
    });
    peopleEl.appendChild(e);
    if (pop) setTimeout(() => e.classList.remove('pop'), 900);
    return d;
  }
  function loadDew() {
    const saved = store.get('ms_dew', []);
    (Array.isArray(saved) ? saved : []).slice(0, DEW_MAX).forEach((f) => dews.push(makeDew(f, false)));
  }
  function dewSpawn(f) {
    if (dews.length >= DEW_MAX) { dews[0].el.remove(); dews.shift(); } // 가장 오래된 친구는 숲으로 놀러 가요
    const d = makeDew(f, true);
    d.x = me.x + me.facing * 30; d.d = clamp(me.d + 0.05, 0, 1);
    dews.push(d); saveDew();
    setTimeout(() => toast('🫧 ' + L('꽃 옆에서 이슬콩이 쏙 나왔어요! 이제 졸졸 따라다녀요', 'A dewbean popped out beside the flower! It will follow you now', '花邊仔有一粒露豆仔跳出來矣！伊會綴你行'), 3200), 600);
  }
  function dewWater() {
    dews.forEach((d, i) => setTimeout(() => {
      d.el.classList.remove('splash'); void d.el.offsetWidth; d.el.classList.add('splash');
    }, i * 140));
    if (dews.length) setTimeout(() => toast('💧 ' + L('이슬콩들도 함께 물을 줬어요', 'Your dewbeans helped water too', '露豆仔嘛做伙沃水'), 2400), 1300);
  }
  function updateDew(dt, now) {
    if (!dews.length) return;
    const moved = Math.abs(me.x - dewLastX) > 0.5 || Math.abs(me.d - dewLastD) > 0.0005;
    dewLastX = me.x; dewLastD = me.d;
    dewMoveT = moved ? 0.6 : Math.max(0, dewMoveT - dt);
    let lx = me.x, ld = me.d;
    dews.forEach((d, i) => {
      const gap = i === 0 ? 50 : 26;
      const tx = lx - me.facing * gap, td = clamp(ld + 0.025 + Math.sin(i * 1.7) * 0.02, 0, 1);
      const k = Math.min(1, dt * (5 - i * 0.35));
      d.x += (tx - d.x) * k; d.d += (td - d.d) * k;
      if (Math.abs(tx - d.x) > gap * 0.9) d.x = tx - Math.sign(tx - d.x) * gap * 0.9; // 너무 뒤처지지 않게
      d.el.classList.toggle('walk', dewMoveT > 0);
      d.el.classList.toggle('flip', me.facing < 0);
      placeAt(d.el, d.x, d.d, 0.9);
      lx = d.x; ld = d.d;
    });
  }

  function updateResidents(dt) {
    const talking = !$('talkModal').hidden ? curRes : null;
    RESIDENTS.forEach((r) => {
      if (!r.el) return;
      if (r.human) {
        const near = Math.abs(r.x - me.x) < 70 && Math.abs(r.d - me.d) < 0.3;
        if (talking === r || near) {
          r.el.classList.remove('walking');
          r.el.classList.toggle('left', me.x < r.x);
        } else if (r.wait > 0) { r.wait -= dt; r.el.classList.remove('walking'); }
        else {
          const dx = r.tx - r.x, step = r.speed * dt;
          if (Math.abs(dx) <= step) { r.x = r.tx; r.wait = rand(2.5, 6); r.tx = rand(r.range[0], r.range[1]); }
          else { r.x += Math.sign(dx) * step; r.el.classList.add('walking'); r.el.classList.toggle('left', dx < 0); }
        }
        placeAt(r.el, r.x, r.d, 0.97);
      } else placeAt(r.el, r.x, r.d, 0.98);
      // 가까이 오면 먼저 인사해요 (1분에 한 번)
      const dist = Math.abs(r.x - me.x);
      if (dist < 260 && !modalOpen() && (!r.saidAt || Date.now() - r.saidAt > 60000)) { r.saidAt = Date.now(); showBubble(r.el, pickOne(r.greet), 3800, 'talk-bubble'); }
    });
  }


  /* ===================== 함께 접속한 사람 ===================== */
  const others = new Map();
  let myKey = '';
  function applyPresence(users) {
    const keep = new Set();
    users.forEach((u) => {
      if (!u || !u.k) return;
      const p = validProfile({ a: u.a | 0, b: u.b | 0, s: u.s | 0, h: u.h | 0, hs: u.hs | 0, o: u.o | 0, ot: u.ot | 0 });
      if (!p) return;
      // 직접 지은 별명(서버에서 이미 걸러 옴) — 이름표에 그대로 보여요
      if (typeof u.nm === 'string' && u.nm.trim()) p.nm = u.nm.trim().slice(0, 20);
      p.worn = (Array.isArray(u.w) ? u.w : (u.c ? [u.c] : [])).map((x) => clamp(x | 0, 0, A.ACC.length - 1)).filter((x) => x >= 1);
      const pet = clamp(u.p | 0, 0, A.PET.length - 1);
      keep.add(u.k);
      let o = others.get(u.k);
      if (!o) {
        o = { el: makePerson(p, false), x: +u.x || 0, d: +u.y || 0, look: '', ev: u.ev, pet: null };
        peopleEl.appendChild(o.el);
        others.set(u.k, o);
      }
      const lk = [p.a, p.b, p.s, p.h, p.hs, p.o, p.ot, p.worn.join('-'), p.nm || ''].join(',');
      if (o.look && o.look !== lk) setLook(o.el, p, false);
      o.look = lk; o.name = nameOf(p);
      setPet(o, pet);
      o.tx = clamp(+u.x || 0, 0, W); o.td = clamp(+u.y || 0, 0, 1); o.f = u.f < 0 ? -1 : 1;
      if (o.z !== u.z) { o.z = u.z; setZoneIcon(o.el, u.z); }
      if (u.ev !== o.ev) {
        o.ev = u.ev;
        const emo = u.e | 0;
        if (emo > 0 && emo < EMO.length) {
          showBubble(o.el, EMO[emo], 2400, 'emo');
          if (emo === 5) {
            playHi5(o.el);
            if (u.hf && u.hf === myKey) {
              setTimeout(() => { playHi5(me.el); Sound.clap(); clapAt((me.x + o.x) / 2, (me.d + o.d) / 2); }, 250);
              toast(o.name + '님과 하이파이브! 🙌', 2600);
              const now = Date.now();
              if (!hfCool[u.k] || now - hfCool[u.k] > 10000) { hfCool[u.k] = now; earn('hf'); }
            }
          }
        }
      }
    });
    for (const [k, o] of others) {
      if (!keep.has(k)) {
        o.el.classList.add('leaving'); setTimeout(() => o.el.remove(), 600);
        if (o.pet) o.pet.el.remove();
        others.delete(k);
      }
    }
  }
  function updateOthers(dt, now) {
    for (const o of others.values()) {
      const dx = o.tx - o.x, dpx = (o.td - o.d) * bandH, dist = Math.hypot(dx, dpx), step = 260 * dt;
      if (dist > 700 || dist <= step) { o.x = o.tx; o.d = o.td; }
      else { o.x += dx / dist * step; o.d += (dpx / dist * step) / bandH; }
      const facing = Math.abs(dx) > 2 ? (dx < 0 ? -1 : 1) : o.f;
      o.el.classList.toggle('walking', dist > 2);
      o.el.classList.toggle('left', facing < 0);
      placeAt(o.el, o.x, o.d);
      const farNow = Math.abs(o.x - me.x) > 230;
      if (farNow !== o.far) { o.far = farNow; o.el.classList.toggle('far', farNow); }
      updatePet(o, facing, dt, now);
    }
  }
  let presenceFails = 0, presenceBusy = false, presenceTimer = null;
  function presencePayload() {
    const L = look();
    return { type: 'presence', sessionId: sid, x: Math.round(me.x), y: Math.round(me.d * 100) / 100, z: me.zone || '', f: me.facing,
      a: L.a, b: L.b, s: L.s, h: L.h, hs: L.hs, o: L.o, ot: L.ot, w: L.worn || [], p: L.p, e: me.e, hf: me.hf, ev: me.ev, nm: (profile && profile.nm) ? profile.nm : '' };
  }
  let pushAgain = false;
  async function presenceOnce() {
    if (presenceBusy) { pushAgain = true; return; }
    presenceBusy = true;
    try {
      const r = await sheetPost(presencePayload());
      if (r && r.ok && Array.isArray(r.users)) {
        presenceOk = true; presenceFails = 0;
        if (r.me) myKey = String(r.me);
        online = r.online || r.users.length + 1;
        applyPresence(r.users);
      } else presenceFails++;
    } catch (e) { presenceFails++; }
    presenceBusy = false;
    renderBadge();
    if (pushAgain) { pushAgain = false; await presenceOnce(); }
  }
  function scheduleNext() {
    clearTimeout(presenceTimer);
    let wait = 4500;
    if (presenceFails > 2) wait = 30000;
    else for (const o of others.values()) if (Math.abs(o.x - me.x) < 420) { wait = 2500; break; }
    presenceTimer = setTimeout(presenceLoop, wait);
  }
  async function presenceLoop() {
    if (!sheetMode) return;
    if (document.hidden || !profile) { clearTimeout(presenceTimer); presenceTimer = setTimeout(presenceLoop, 4000); return; }
    await presenceOnce();
    scheduleNext();
  }
  function pushPresence() { if (sheetMode && profile) presenceOnce().then(scheduleNext); }

  /* ===================== 숨 쉬는 나무 ===================== */
  // 느린 날숨은 몸의 긴장을 낮춰요. 세 가지 호흡법 중에서 골라요.
  const BREATH_PATS = {
    calm: { desc: '원이 커질 때 들이쉬고, 작아질 때 천천히 내쉬어요.',
      steps: [['들이쉬어요', 'in', 4], ['잠시 멈춰요', 'hold', 2], ['천천히 내쉬어요', 'out', 6]] },
    box: { desc: '네모를 그리듯 넷을 세며 들이쉬고, 멈추고, 내쉬고, 멈춰요.',
      steps: [['들이쉬어요', 'in', 4], ['멈춰요', 'hold', 4], ['내쉬어요', 'out', 4], ['멈춰요', 'rest', 4]] },
    sleep: { desc: '넷 동안 들이쉬고, 일곱 동안 멈추고, 여덟 동안 후— 길게 내쉬어요.',
      steps: [['들이쉬어요', 'in', 4], ['멈춰요', 'hold', 7], ['후— 길게 내쉬어요', 'out', 8]] },
  };
  const BREATH_REPLY = [
    '좋아요. 그 편안함을 기억해 두었다가, 필요할 때 또 와서 숨을 골라요.',
    '괜찮아요. 숨 고르기는 할수록 쉬워져요. 한 번 더 해도 좋고, 빗소리를 들으러 가도 좋아요.',
    '마음이 무거운 날도 있어요. 한 번 더 천천히 쉬어 보고, 그래도 무거우면 믿을 수 있는 어른이나 선생님께 꼭 이야기해요.',
  ];
  let breaths = Number(store.get('ms_breaths', 0)) || 0, breathTimer = null, tickTimer = null, breathRun = 0;
  let breathPat = 'calm', breathGoal = 3;
  function updateBreathUI() { $('breathTotal').textContent = '함께 쉰 숨 ' + breaths + '번'; renderDockSubs(); }
  function renderBreathDots() {
    const box = $('breathDots'); box.textContent = '';
    if (!breathGoal) { box.textContent = breathRun ? breathRun + '번 쉬었어요' : ''; return; }
    for (let i = 0; i < breathGoal; i++) box.appendChild(el('span', 'bdot' + (i < breathRun ? ' on' : '')));
  }
  function startBreath() {
    stopBreath(); breathRun = 0;
    const pat = BREATH_PATS[breathPat];
    $('breathDesc').textContent = pat.desc;
    $('breathDone').hidden = true; $('breathAnswer').hidden = true;
    $('breathDone').querySelectorAll('.bd-pick button').forEach((x) => x.classList.remove('on'));
    const c = $('breathCircle'), w = $('breathWord'), cnt = $('breathCount'), prog = $('breathProg');
    const L = 2 * Math.PI * 92;
    prog.style.strokeDasharray = L.toFixed(1);
    const setProg = (frac, ms) => { prog.style.transition = ms ? `stroke-dashoffset ${ms}ms linear` : 'none'; prog.style.strokeDashoffset = (L * (1 - frac)).toFixed(1); };
    c.style.transitionDuration = '0ms'; c.className = 'breath-circle'; w.textContent = '준비'; cnt.textContent = ''; setProg(0, 0);
    renderBreathDots();
    let i = 0;
    const step = () => {
      const [txt, cls, sec] = pat.steps[i], ms = sec * 1000;
      c.style.transitionDuration = (cls === 'hold' || cls === 'rest' ? 300 : ms) + 'ms';
      c.className = 'breath-circle ' + cls; w.textContent = txt;
      setProg(0, 0); void prog.getBoundingClientRect(); setProg(1, ms);
      let left = sec; cnt.textContent = left;
      clearInterval(tickTimer);
      tickTimer = setInterval(() => { left--; cnt.textContent = left > 0 ? left : ''; }, 1000);
      breathTimer = setTimeout(() => {
        clearInterval(tickTimer);
        i = (i + 1) % pat.steps.length;
        if (i === 0) {
          breaths++; breathRun++; store.set('ms_breaths', breaths); updateBreathUI(); Sound.chime(true);
          if (breathRun % 3 === 0) earn('breath');
          renderBreathDots();
          if (breathGoal && breathRun >= breathGoal) { finishBreath(); return; }
        }
        step();
      }, ms);
    };
    breathTimer = setTimeout(step, 900);
  }
  function finishBreath() {
    stopBreath();
    const c = $('breathCircle');
    c.style.transitionDuration = '1200ms'; c.className = 'breath-circle';
    $('breathWord').textContent = '다 쉬었어요'; $('breathCount').textContent = '';
    $('breathDone').hidden = false;
  }
  function stopBreath() { clearTimeout(breathTimer); clearInterval(tickTimer); breathTimer = null; tickTimer = null; }
  document.querySelectorAll('#breathPat button').forEach((b) => b.addEventListener('click', () => {
    breathPat = b.dataset.p;
    document.querySelectorAll('#breathPat button').forEach((x) => x.classList.toggle('on', x === b));
    startBreath();
  }));
  document.querySelectorAll('#breathLen button').forEach((b) => b.addEventListener('click', () => {
    breathGoal = Number(b.dataset.n) || 0;
    document.querySelectorAll('#breathLen button').forEach((x) => x.classList.toggle('on', x === b));
    startBreath();
  }));
  $('breathDone').querySelectorAll('.bd-pick button').forEach((b) => b.addEventListener('click', () => {
    $('breathDone').querySelectorAll('.bd-pick button').forEach((x) => x.classList.toggle('on', x === b));
    const a = $('breathAnswer'); a.textContent = BREATH_REPLY[Number(b.dataset.f)]; a.hidden = false;
  }));
  $('breathAgain').addEventListener('click', startBreath);



  /* ===================== v24 · 아래 도구 줄 · 연구 이야기 · 축제 · 인사 ===================== */
  const RESEARCH = [
    { ico: '🍃', zone: 'tree', go: 'breath', modal: 'breathModal',
      eff: L('천천히, 길게 내쉬는 숨은 몸의 긴장을 풀어 주는 신경을 깨워 마음을 가라앉혀요.', 'Slow breathing with long exhales calms the body and eases anxiety.'),
      who: 'Zaccaro et al. (2018)', what: L('느린 호흡 연구 종합', 'review of slow-breathing studies') },
    { ico: '🖐️', zone: 'tree', go: 'ground', name: L('지금 여기 (5·4·3·2·1)', 'Here & now (5·4·3·2·1)'),
      eff: L('지금 이 순간의 감각에 주의를 두면 걱정의 소용돌이에서 빠져나올 수 있어요.', 'Paying attention to your senses right now helps you step out of a worry spiral.'),
      who: 'Jon Kabat-Zinn (1979~)', what: L('마음챙김 스트레스 완화(MBSR)', 'Mindfulness-Based Stress Reduction') },
    { ico: '☁️', zone: 'tree', go: 'think', name: L('생각 구름', 'Thought clouds'),
      eff: L('생각을 ‘사실’이 아닌 ‘지나가는 생각’으로 바라보면, 그 생각의 힘이 약해져요.', 'Seeing a thought as “just a thought,” not a fact, makes it lose its grip.'),
      who: 'Steven C. Hayes', what: L('수용전념치료(ACT) · 인지적 탈융합', 'ACT · cognitive defusion') },
    { ico: '📿', zone: 'spring', modal: 'beadsModal',
      eff: L('숨을 하나씩 세는 일은 흩어진 주의를 모으고 마음챙김을 키우는 연습이에요.', 'Counting breaths one by one gathers your attention and builds mindfulness.'),
      who: 'Levinson et al. (2014)', what: L('호흡 세기 연구', 'breath-counting study') },
    { ico: '🏮', zone: 'lantern', modal: 'boardModal',
      eff: L('마음을 글로 적으면 감정이 정리되고, 바라는 것을 적으면 희망이 자라요.', 'Writing about feelings helps sort them out, and writing hopes helps hope grow.'),
      who: 'James Pennebaker (1986~) · C. R. Snyder', what: L('표현적 글쓰기 · 희망 이론', 'expressive writing · hope theory') },
    { ico: '🌷', zone: 'garden', modal: 'gardenModal',
      eff: L('날마다 좋았던 일과 그 이유를 적으면 행복감이 오래가요.', 'Writing down good things and why they happened makes happiness last longer.'),
      who: 'Martin Seligman et al. (2005)', what: L('‘세 가지 좋은 일’ 연구', '“Three Good Things” study') },
    { ico: '💛', zone: 'plaza', go: 'kind', name: L('오늘의 친절 미션', 'Today’s kindness mission'),
      eff: L('4주 동안 매주 친절 세 가지를 실천한 9~11세 학생들은 친구들과 더 가까워졌어요.', 'Kids aged 9–11 who did three kind acts a week for four weeks became closer with classmates.'),
      who: 'Layous, Lyubomirsky et al. (2012)', what: L('초등학생 친절 실험', 'kindness study with students') },
    { ico: '🌦️', zone: 'pond', modal: 'pondModal',
      eff: L('감정에 이름을 붙이기만 해도 뇌의 불안 신호(편도체)가 줄어들어요.', 'Simply putting feelings into words calms the brain’s alarm center (amygdala).'),
      who: 'Matthew Lieberman et al. (2007) · Marc Brackett', what: L('감정 이름 붙이기 · 예일대 RULER', 'affect labeling · Yale RULER') },
    { ico: '🗃️', zone: 'pond', go: 'worry', name: L('걱정 상자', 'Worry box'), modal: 'worryModal',
      eff: L('걱정을 정해 둔 때로 미루면 걱정이 줄어요. 한 연구에서는 걱정한 일의 약 91%가 실제로 일어나지 않았어요.', 'Postponing worry to a set time reduces it. In one study, about 91% of worries never came true.'),
      who: 'Borkovec (1983) · LaFreniere & Newman (2020)', what: L('걱정 미루기 · 걱정 결과 확인', 'worry postponement · worry outcomes') },
    { ico: '☔', zone: 'rain', modal: 'rainModal',
      eff: L('자연의 소리를 들으면 스트레스에서 더 빨리 회복되고, 자연 풍경은 지친 주의력을 되살려요.', 'Nature sounds speed up stress recovery, and nature scenes restore tired attention.'),
      who: 'Alvarsson et al. (2010) · Kaplan & Kaplan (1989)', what: L('자연의 소리 · 주의 회복 이론', 'nature sounds · Attention Restoration Theory') },
    { ico: '🌌', zone: 'hill', go: 'awe', name: L('하늘 올려다보기 · 별빛 언덕', 'Look up at the sky · Starlight Hill'), modal: 'starsModal',
      eff: L('넓고 큰 것을 보며 느끼는 ‘우와!’ 경외감은 걱정을 작게 하고 기분을 밝게 해요.', 'The “wow!” feeling of awe makes worries feel smaller and lifts your mood.'),
      who: 'Keltner & Haidt (2003) · Sturm et al. (2020)', what: L('경외감 · 경외감 산책', 'awe · awe walks') },
    { ico: '🪜', zone: 'stair',
      eff: L('한 칸씩 해내는 작은 성공 경험이 ‘나도 할 수 있다’는 믿음을 키워요.', 'Small step-by-step successes build the belief “I can do it.”'),
      who: 'Albert Bandura (1977)', what: L('자기효능감', 'self-efficacy') },
    { ico: '🏔️', zone: 'temple', modal: 'templeModal',
      eff: L('천천히 걸으며 걸음과 소리에 주의를 두는 걷기 명상은 마음을 고요하게 해요.', 'Walking slowly while noticing steps and sounds quiets the mind.'),
      who: 'Jon Kabat-Zinn', what: L('마음챙김 걷기 명상', 'mindful walking meditation') },
    { ico: '💬', name: L('마을 친구와 이야기', 'Talk with village friends'), modal: 'talkModal',
      eff: L('판단하지 않고 공감하며 들어 주는 대화는 마음에 안전함을 줘요.', 'Being listened to with empathy, without judgment, helps us feel safe.'),
      who: 'Carl Rogers (1957)', what: L('공감적 경청', 'empathic listening') },
    { ico: '📖', zone: 'reading', modal: 'readingModal',
      eff: L('실수한 나에게도 친구에게 하듯 다정하게 말하는 자기자비는 마음의 회복력을 키워요.', 'Self-compassion — talking to yourself like a kind friend — builds resilience.'),
      who: 'Kristin Neff (2003)', what: L('자기자비', 'self-compassion') },
    { ico: '🎁', name: L('숲 선물 · 좋은 말', 'Forest gifts · good words'), modal: 'giftModal',
      eff: L('작은 기쁨과 따뜻한 말은 생각을 넓히고 마음의 힘을 차곡차곡 쌓아요.', 'Small joys and warm words broaden thinking and build inner strength.'),
      who: 'Barbara Fredrickson (2001)', what: L('확장-구축 이론', 'broaden-and-build theory') },
  ];
  const resName = (r) => r.name || (r.zone ? zoneById(r.zone).name : '');
  function goTool(t) {
    if (t === 'awe') { openAwe(); return; }
    if (t === 'worry') { openWorry(); return; }
    if (t === 'research') { openResearch(); return; }
    if (t === 'kind') { enterZone('plaza'); setTimeout(() => { const c = document.querySelector('#guideModal .kind-card'); if (c) c.scrollIntoView({ block: 'center' }); }, 60); return; }
    if (t === 'think' || t === 'ground' || t === 'breath') { enterZone('tree'); setBreathMode(t); return; }
    if (t === 'forest' || t === 'waves') { enterZone('rain'); const b = document.querySelector('#rainSound [data-s="' + t + '"]'); if (b) b.click(); return; }
  }
  function openResearch() {
    const list = $('researchList'); list.textContent = '';
    RESEARCH.forEach((r) => {
      const b = el('button', 'res-item', ''); b.type = 'button';
      const ico = el('span', 'ri-ico'); ico.textContent = r.ico;
      const body = el('span', 'ri-body');
      const nm = el('b', 'ri-name'); nm.textContent = resName(r);
      const ef = el('span', 'ri-eff'); ef.textContent = r.eff;
      const wh = el('span', 'ri-who'); wh.textContent = '📚 ' + r.who + ' — ' + r.what;
      body.append(nm, ef, wh); b.append(ico, body);
      if (r.go || r.zone) b.addEventListener('click', () => { closeModal('researchModal'); if (r.go) goTool(r.go); else enterZone(r.zone); });
      else b.classList.add('static');
      list.appendChild(b);
    });
    openModal('researchModal');
  }
  // 각 코너 아래에 ‘바탕 연구’ 한 줄
  RESEARCH.forEach((r) => {
    if (!r.modal || !$(r.modal) || r.go === 'worry' && r.modal !== 'worryModal') return;
    const box = $(r.modal).querySelector('.modal'); if (!box || box.querySelector('.res-note')) return;
    const p = el('button', 'res-note', ''); p.type = 'button';
    p.textContent = '📚 ' + L('바탕 연구', 'Based on') + ' · ' + r.who + ' — ' + r.what + ' ›';
    p.addEventListener('click', () => { closeModal(r.modal); openResearch(); });
    box.appendChild(p);
  });
  document.querySelectorAll('.tool-chip').forEach((b) => b.addEventListener('click', () => goTool(b.dataset.tool)));
  $('researchCta').addEventListener('click', () => { closeModal('guideModal'); openResearch(); });
  // 모바일: 도구 줄을 접었다 펼쳤다
  function setToolsOpen(open) {
    document.body.classList.toggle('tools-open', open);
    $('toolsToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
    store.set('ms_tools', open ? 1 : 0);
    if (typeof layout === 'function') setTimeout(layout, 30);
  }
  setToolsOpen(!!store.get('ms_tools', 0));
  // 아래 메뉴를 끝까지 밀면 › 표시를 감춰요
  { const tr = $('dockTrack'); const chk = () => document.body.classList.toggle('dock-end', tr.scrollLeft + tr.clientWidth >= tr.scrollWidth - 4); tr.addEventListener('scroll', chk, { passive: true }); window.addEventListener('resize', chk); setTimeout(chk, 500); }
  // 아래 메뉴 높이만큼 ‘들어가기’ 버튼을 올려요
  const setDockH = () => document.documentElement.style.setProperty('--dockH', $('controls').offsetHeight + 'px');
  setDockH();
  if (window.ResizeObserver) new ResizeObserver(setDockH).observe($('controls'));
  $('toolsToggle').addEventListener('click', () => setToolsOpen(!document.body.classList.contains('tools-open')));

  /* ----- 크리스마스 축제 꾸미기 (꼬마전구 줄 · 반짝이) ----- */
  function buildFest() {
    const svg = $('garland'), w = Math.max(320, window.innerWidth), h = 70;
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h); svg.setAttribute('width', w); svg.setAttribute('height', h);
    const swags = Math.max(2, Math.round(w / 260)), sw = w / swags, cols = ['#ff5a5a', '#ffd34e', '#5fd38a', '#5ab4ff', '#ff8ad0'];
    let out = '', k = 0;
    for (let i = 0; i < swags; i++) {
      const x0 = i * sw, x1 = x0 + sw, dip = 30 + (i % 2) * 8;
      out += '<path d="M' + x0 + ' 6 Q' + (x0 + sw / 2) + ' ' + (6 + dip * 2) + ' ' + x1 + ' 6" fill="none" stroke="#3f5b3f" stroke-width="2"/>';
      const nb = Math.max(5, Math.round(sw / 34));
      for (let j = 1; j < nb; j++) {
        const t = j / nb, x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * (x0 + sw / 2) + t * t * x1, y = (1 - t) * (1 - t) * 6 + 2 * (1 - t) * t * (6 + dip * 2) + t * t * 6;
        const c = cols[k % cols.length];
        out += '<ellipse class="bulb b' + (k % 3) + '" cx="' + x.toFixed(1) + '" cy="' + (y + 6).toFixed(1) + '" rx="4.2" ry="6" fill="' + c + '" style="--bc:' + c + '"/>';
        k++;
      }
    }
    svg.innerHTML = out;
    const bk = $('festBokeh');
    if (!bk.childElementCount) {
      const bc = ['255,214,120', '255,150,190', '140,210,255', '255,255,255'];
      for (let i = 0; i < 22; i++) {
        const d = el('i', 'bk'); const c = bc[randInt(bc.length)], sz = rand(10, 34);
        d.style.cssText = 'left:' + rand(0, 100).toFixed(1) + '%;top:' + rand(8, 52).toFixed(1) + '%;width:' + sz.toFixed(0) + 'px;height:' + sz.toFixed(0) + 'px;--bk:' + c + ';animation-duration:' + rand(3, 7).toFixed(1) + 's;animation-delay:' + (-rand(0, 7)).toFixed(1) + 's';
        bk.appendChild(d);
      }
    }
  }
  buildFest();
  let festT = null;
  window.addEventListener('resize', () => { clearTimeout(festT); festT = setTimeout(buildFest, 200); });

  /* ----- 들어올 때 인사 (마음쉼터에 온 걸 환영해요) ----- */
  let wlTimer = null;
  function hideWelcome() { clearTimeout(wlTimer); $('welcomeCard').hidden = true; }
  function showWelcome() {
    store.set('ms_welcome', today());
    $('welcomeCard').hidden = false;
    clearTimeout(wlTimer); wlTimer = setTimeout(hideWelcome, 14000);
  }
  $('wlX').addEventListener('click', hideWelcome);
  ['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, (e) => { if (!$('welcomeCard').hidden && !e.target.closest('#welcomeCard') && (ev === 'pointerdown' || KEYMAP[e.key])) hideWelcome(); }, true));
  $('wlBreath').addEventListener('click', () => { hideWelcome(); enterZone('tree'); setBreathMode('breath'); });
  $('wlResearch').addEventListener('click', () => { hideWelcome(); openResearch(); });

  /* ===================== v23 · 마음 쉼 도구 (심리학 연구 바탕) ===================== */
  const HEAVY_RE = /죽|자살|사라지고\s*싶|없어지고\s*싶|\bdie\b|\bkill\b|disappear|想死|欲死|自殺|自殘|消失/i;
  const ADULT_MSG = L('많이 힘든 마음이 느껴져요. 혼자 견디지 말고, 믿을 수 있는 어른이나 선생님께 꼭 이야기해요.',
    'It sounds really hard. Please don’t carry it alone — talk to a trusted adult or teacher.');

  /* ----- ☁️ 생각 구름 (ACT 인지적 탈융합: 생각에 이름표 붙이기) ----- */
  const TK_EX = L(['나는 못해', '다들 나를 싫어해', '망하면 어떡하지', '나는 늘 실수해', '나만 뒤처졌어'],
    ["I can't do it", 'Everyone hates me', 'What if I mess up', 'I always make mistakes', "I'm behind everyone"]);
  let tkTimers = [];
  function stopThink() { tkTimers.forEach(clearTimeout); tkTimers = []; }
  function startThink() {
    stopThink();
    $('tkStage').hidden = true; $('tkDone').hidden = true; $('tkMsg').textContent = '';
    $('tkInput').parentNode.hidden = false; $('tkInput').value = '';
    const ex = $('tkEx'); ex.textContent = '';
    TK_EX.forEach((t) => { const b = el('button', 'mf-chip', ''); b.type = 'button'; b.textContent = t; b.addEventListener('click', () => { $('tkInput').value = t; $('tkInput').focus(); }); ex.appendChild(b); });
  }
  function runThink() {
    const text = $('tkInput').value.trim().slice(0, 40);
    if (!text) { $('tkMsg').textContent = L('떠오르는 생각을 한 줄 적어 주세요.', 'Write down a thought that keeps coming back.'); $('tkMsg').className = 'modal-msg err'; return; }
    stopThink();
    $('tkInput').parentNode.hidden = true; $('tkStage').hidden = false; $('tkDone').hidden = true;
    const cloud = $('tkCloud'); cloud.className = 'tk-cloud';
    $('tkCloudText').textContent = '“' + text + '”';
    $('tkSay').textContent = HEAVY_RE.test(text) ? ADULT_MSG : L('이런 생각이 떠올랐군요.', 'So this thought came up.');
    const at = (ms, fn) => tkTimers.push(setTimeout(fn, ms));
    at(2600, () => {
      cloud.classList.add('named');
      $('tkCloudText').textContent = L('나는 ‘' + text + '’라는 생각을 하고 있어요', 'I’m having the thought “' + text + '”', '我有「' + text + '」這个想法');
      $('tkSay').textContent = L('생각 앞에 ‘나는 ~라는 생각을 하고 있어’를 붙이면, 생각과 나 사이에 작은 틈이 생겨요.',
        'Adding “I’m having the thought…” makes a little space between you and the thought.');
    });
    at(7600, () => { cloud.classList.add('drift'); $('tkSay').textContent = L('숨을 길게 내쉬며, 구름이 흘러가는 걸 지켜봐요…', 'Breathe out slowly and watch the cloud drift away…'); });
    at(16800, () => {
      $('tkSay').textContent = ''; $('tkDone').hidden = false;
      const add = earn('defuse'); if (add) toast('☁️ ' + L('생각 구름을 흘려보냈어요', 'You let the thought cloud go') + ' · 🪙' + add);
    });
  }
  $('tkGo').addEventListener('click', runThink);
  $('tkInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runThink(); } });
  $('tkAgain').addEventListener('click', startThink);

  /* ----- 🌌 하늘 올려다보기 (Keltner 경외감 연구) ----- */
  const AWE_LINES = L([
    '고개를 들어, 넓은 하늘을 바라봐요.',
    '저 별빛은 아주 먼 곳에서, 오랫동안 여행해 온 빛이에요.',
    '하늘은 끝없이 넓고, 나는 그 안에 함께 있어요.',
    '이 넓은 하늘 아래에서, 내 걱정도 조금 작아져요.',
    '천천히 숨을 쉬며, 가장 반짝이는 별 하나를 찾아봐요.',
    '오늘 ‘우와!’ 했던 것을 하나 떠올려 봐요.',
  ], [
    'Lift your head and look at the wide sky.',
    'That starlight has traveled a very long way to reach you.',
    'The sky goes on and on, and you are part of it.',
    'Under this big sky, your worries feel a little smaller.',
    'Breathe slowly and find the brightest star.',
    'Think of one thing today that made you say “wow!”',
  ]);
  const AWE_STEP = 9000;
  let aweTimers = [];
  function closeAwe() { aweTimers.forEach((t) => { clearTimeout(t); clearInterval(t); }); aweTimers = []; $('aweOverlay').hidden = true; }
  function openAwe() {
    closeAwe();
    const sky = $('aweSky'); sky.textContent = '';
    const n = compactUI() ? 70 : 120;
    for (let i = 0; i < n; i++) {
      const st = el('i', 'awe-star');
      st.style.left = rand(0, 100).toFixed(1) + '%'; st.style.top = rand(0, 92).toFixed(1) + '%';
      const sz = Math.random() < 0.08 ? rand(3, 4.5) : rand(1, 2.4);
      st.style.width = st.style.height = sz.toFixed(1) + 'px';
      st.style.animationDuration = rand(2.5, 6).toFixed(1) + 's'; st.style.animationDelay = (-rand(0, 6)).toFixed(1) + 's';
      sky.appendChild(st);
    }
    $('aweEnd').hidden = true; $('aweText').hidden = false;
    $('aweConsts').textContent = ''; $('aweCap').textContent = ''; $('aweCap').classList.remove('show');
    const mi = moonInfo(), mb = $('aweMoon');
    mb.innerHTML = '<svg viewBox="0 0 100 100">' + moonSVG(mi.f, 44) + '</svg><span>' + L('오늘의 달 · ', 'Tonight’s moon · ', '今仔日的月娘 · ') + mi.name + '</span>';
    mb.hidden = false;
    $('aweOverlay').hidden = false;
    const cs = tonightConsts(), mo = new Date().getMonth() + 1;
    aweTimers.push(setTimeout(() => { $('aweCap').textContent = '🔭 ' + L('지금(' + mo + '월) 한국 밤하늘에서 볼 수 있는 별자리가 하나씩 떠올라요. 별자리를 누르면 이야기가 나와요.', 'Constellations you can see in Korea’s night sky this month will appear one by one. Tap one to read its story.', '這馬（' + mo + '月）暗暝天頂看會著的星座，一个一个浮出來。揤星座就有故事。'); $('aweCap').classList.add('show'); }, 1200));
    cs.forEach((c, i) => aweTimers.push(setTimeout(() => showConst(c, i), (i + 1) * AWE_STEP - 1500)));
    const prog = $('aweProg'); prog.style.transition = 'none'; prog.style.width = '0%'; void prog.offsetWidth;
    prog.style.transition = 'width ' + (AWE_LINES.length * AWE_STEP / 1000) + 's linear'; prog.style.width = '100%';
    Sound.chime(true, true);
    AWE_LINES.forEach((line, i) => aweTimers.push(setTimeout(() => {
      const t = $('aweText'); t.classList.remove('show'); void t.offsetWidth; t.textContent = line; t.classList.add('show');
    }, i * AWE_STEP + 300)));
    aweTimers.push(setInterval(() => {
      const sh = el('i', 'awe-shoot'); sh.style.left = rand(20, 80) + '%'; sh.style.top = rand(5, 35) + '%';
      sky.appendChild(sh); setTimeout(() => sh.remove(), 1600);
    }, 11000));
    aweTimers.push(setTimeout(() => {
      $('aweText').hidden = true; $('aweEnd').hidden = false; Sound.chime(true, true);
      const add = earn('awe'); if (add) toast('🌌 ' + L('마음이 조금 넓어졌어요', 'Your heart feels a little wider') + ' · 🪙' + add);
    }, AWE_LINES.length * AWE_STEP + 400));
  }
  $('aweBtn').addEventListener('click', () => { closeModal('starsModal'); openAwe(); });
  $('aweClose').addEventListener('click', closeAwe);
  $('aweX').addEventListener('click', closeAwe);
  document.addEventListener('keydown', (e) => {
    if ($('aweOverlay').hidden) return;
    if (e.key === 'Escape') closeAwe();
    e.stopImmediatePropagation();
  }, true);


  /* ===================== v26 · 오늘의 달 (한국 시각 기준 달 모양) ===================== */
  const SYNODIC = 29.530588853, RAD = Math.PI / 180;
  // 해와 달의 황경 차이(이각)로 달 모양을 계산해요 (오차 몇 시간 이내)
  function moonInfo(at) {
    const d = ((at || Date.now()) - Date.UTC(2000, 0, 1, 12)) / 864e5;
    const g = (357.529 + 0.98560028 * d) * RAD, q = 280.459 + 0.98564736 * d;
    const sunLon = q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g);
    const Lm = 218.316 + 13.176396 * d, M = (134.963 + 13.064993 * d) * RAD, Dm = (Lm - q) * RAD;
    const moonLon = Lm + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * Dm - M) + 0.658 * Math.sin(2 * Dm) + 0.214 * Math.sin(2 * M) - 0.186 * Math.sin(g);
    const f = (((moonLon - sunLon) % 360) + 360) % 360 / 360, age = f * SYNODIC, illum = (1 - Math.cos(2 * Math.PI * f)) / 2;
    const names = [
      [1.5, '삭 (달이 숨었어요)', 'New moon'], [6.4, '초승달', 'Waxing crescent'], [8.9, '상현달', 'First quarter'],
      [13.8, '차오르는 달', 'Waxing gibbous'], [15.8, '보름달', 'Full moon'], [20.8, '기우는 달', 'Waning gibbous'],
      [23.3, '하현달', 'Last quarter'], [28.0, '그믐달', 'Waning crescent'], [99, '삭 (달이 숨었어요)', 'New moon'],
    ];
    const nm = names.find((n) => age < n[0]);
    return { age, f, illum, name: L(nm[1], nm[2]) };
  }
  // 북반구(한국)에서 보는 모양: 차오를 땐 오른쪽, 기울 땐 왼쪽이 밝아요
  function moonSVG(f, R) {
    const c = 50, rx = Math.abs(Math.cos(2 * Math.PI * f)) * R;
    const top = c + ' ' + (c - R), bot = c + ' ' + (c + R);
    let d;
    if (f < 0.5) d = 'M' + top + ' A' + R + ' ' + R + ' 0 0 1 ' + bot + ' A' + rx.toFixed(2) + ' ' + R + ' 0 0 ' + (f < 0.25 ? 0 : 1) + ' ' + top;
    else d = 'M' + top + ' A' + R + ' ' + R + ' 0 0 0 ' + bot + ' A' + rx.toFixed(2) + ' ' + R + ' 0 0 ' + (f > 0.75 ? 1 : 0) + ' ' + top;
    const gid = 'mg' + (++moonSVG.n);
    return '<defs><radialGradient id="' + gid + '" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#fffbe9"/><stop offset="1" stop-color="#f1e4bd"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="' + R + '" fill="rgba(215,224,245,.22)" stroke="rgba(255,255,255,.55)" stroke-width="1.6"/>' +
      '<path d="' + d + '" fill="url(#' + gid + ')"/>' +
      '<circle cx="40" cy="38" r="5" fill="rgba(190,175,140,.25)"/><circle cx="58" cy="60" r="7" fill="rgba(190,175,140,.2)"/><circle cx="62" cy="34" r="3.5" fill="rgba(190,175,140,.22)"/>';
  }
  moonSVG.n = 0;
  function renderMoon() {
    const m = moonInfo(), box = $('moon');
    box.querySelector('svg').innerHTML = moonSVG(m.f, 44);
    box.querySelector('.moon-name').textContent = '🌙 ' + m.name;
    box.classList.toggle('new-moon', m.illum < 0.03);
    renderClock();
    $('moonGlow').style.setProperty('--mglow', (0.25 + 0.75 * m.illum).toFixed(2));
    return m;
  }
  // 지금 시각 + 오늘의 달 (하늘 위 작은 알림)
  function renderClock() {
    const c = $('skyClock'); if (!c) return;
    const d = new Date(), m = moonInfo();
    const DN = ['일', '월', '화', '수', '목', '금', '토'];
    const time = d.toLocaleTimeString(I18.loc || 'ko-KR', { hour: 'numeric', minute: '2-digit' });
    const date = I18.nan ? d.toLocaleDateString('zh-TW', { month: 'long', day: 'numeric', weekday: 'short' }) : I18.en ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short' }) : (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DN[d.getDay()] + ')';
    c.innerHTML = '<span class="sc-time">🕐 ' + esc(date) + ' <b>' + esc(time) + '</b></span><span class="sc-moon"><svg viewBox="0 0 100 100">' + moonSVG(m.f, 44) + '</svg>' + esc(L('오늘의 달 · ', 'Moon · ', '月娘 · ') + m.name) + '</span>';
    c.title = L('오늘 한국에서 보이는 달 모양이에요', 'The moon shape seen in Korea today');
  }
  renderMoon();
  setInterval(renderMoon, 10 * 60 * 1000);
  setInterval(renderClock, 15 * 1000);

  /* ----- 하늘 올려다보기 별자리 (지금 달에 한국 밤하늘에서 보이는 것) ----- */
  const CONSTS = [
    { ko: '북두칠성', en: 'Big Dipper', m: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      s: [[0, 52, 2], [14, 44, 2], [26, 42, 2.2], [38, 46, 1.6], [42, 62, 2], [62, 60, 2.2], [60, 42, 2.4]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
      fk: '국자 모양 일곱 별이에요. 국자 끝 두 별을 이어 다섯 배 가면 북극성이 있어요.', fe: 'Seven stars shaped like a ladle. Follow the two end stars to find the North Star.' },
    { ko: '카시오페이아자리', en: 'Cassiopeia', m: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      s: [[0, 40, 2], [18, 62, 2.2], [36, 44, 2.4], [54, 60, 2], [72, 36, 2]], l: [[0, 1], [1, 2], [2, 3], [3, 4]],
      fk: 'W 모양 별자리예요. 북두칠성 반대편에서 북극성을 찾는 길잡이가 돼요.', fe: 'A W-shaped constellation that also points the way to the North Star.' },
    { ko: '오리온자리', en: 'Orion', m: [11, 12, 1, 2, 3],
      s: [[12, 10, 3], [50, 14, 2.4], [24, 42, 2], [33, 40, 2], [42, 38, 2], [18, 74, 2], [54, 70, 3], [31, 0, 1.4]],
      l: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 7], [1, 7]],
      fk: '가운데 나란히 선 세 별이 사냥꾼의 허리띠예요. 겨울 밤하늘의 주인공이에요.', fe: 'The three stars in a row are the hunter’s belt. The star of the winter sky.' },
    { ko: '쌍둥이자리', en: 'Gemini', m: [12, 1, 2, 3, 4],
      s: [[12, 12, 2.6], [34, 14, 2.8], [10, 46, 1.8], [6, 78, 1.8], [34, 48, 1.8], [38, 80, 1.8]], l: [[0, 1], [0, 2], [2, 3], [1, 4], [4, 5]],
      fk: '나란히 빛나는 두 별 카스토르와 폴룩스가 사이좋은 쌍둥이 형제예요.', fe: 'Two bright stars side by side, Castor and Pollux, are twin brothers.' },
    { ko: '플레이아데스 (좀생이별)', en: 'Pleiades', m: [10, 11, 12, 1, 2],
      s: [[14, 44, 2], [26, 36, 2.2], [36, 46, 1.8], [22, 54, 2], [34, 60, 1.6], [46, 52, 1.8], [28, 68, 1.5]], l: [],
      fk: '작은 별들이 옹기종기 모인 별 무리예요. 우리 조상들은 ‘좀생이별’이라고 불렀어요.', fe: 'A tiny cluster of stars huddled together. Koreans long called it “Jomsaengi-byeol.”' },
    { ko: '사자자리', en: 'Leo', m: [2, 3, 4, 5, 6],
      s: [[10, 62, 2.8], [12, 42, 2], [20, 28, 2], [32, 22, 2], [38, 34, 1.6], [56, 46, 2], [80, 58, 2.4], [56, 64, 1.8]],
      l: [[0, 1], [1, 2], [2, 3], [3, 4], [1, 5], [5, 6], [6, 7], [7, 0]],
      fk: '물음표를 뒤집은 모양이 사자의 머리예요. 봄밤에 잘 보여요.', fe: 'A backward question mark forms the lion’s head. Best seen on spring nights.' },
    { ko: '전갈자리', en: 'Scorpius', m: [6, 7, 8, 9],
      s: [[0, 10, 1.8], [8, 2, 1.8], [12, 16, 1.8], [22, 24, 3], [30, 34, 1.8], [36, 48, 1.8], [38, 62, 1.8], [44, 74, 1.8], [56, 80, 1.8], [66, 74, 2], [70, 64, 2]],
      l: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10]],
      fk: '붉게 빛나는 별 안타레스가 전갈의 심장이에요.', fe: 'The red star Antares is the scorpion’s heart.' },
    { ko: '여름철 대삼각형', en: 'Summer Triangle', m: [7, 8, 9, 10],
      s: [[16, 10, 3], [70, 20, 2.6], [40, 78, 2.8]], l: [[0, 1], [1, 2], [2, 0]],
      fk: '직녀성·견우성·데네브가 만드는 큰 삼각형이에요. 견우와 직녀 이야기의 별이에요.', fe: 'Vega, Altair and Deneb form a big triangle — the stars of the Korean Gyeonu and Jiknyeo legend.' },
    { ko: '백조자리', en: 'Cygnus', m: [7, 8, 9, 10],
      s: [[44, 0, 2.6], [44, 30, 2], [44, 56, 1.8], [44, 84, 2], [16, 22, 1.8], [72, 38, 1.8]], l: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]],
      fk: '십자 모양으로 은하수 위를 날아가는 백조예요.', fe: 'A swan flying across the Milky Way in the shape of a cross.' },
  ];
  const CONST_SLOTS = [[4, 7], [72, 9], [3, 36], [76, 38], [8, 64], [70, 64]];
  const CONST_SLOTS_M = [[4, 9], [52, 13], [4, 66], [54, 64]];
  function constSVG(c) {
    let g = '';
    c.l.forEach(([a, b], i) => { const A = c.s[a], B = c.s[b]; g += '<line class="cl" style="animation-delay:' + (0.15 * i).toFixed(2) + 's" x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '"/>'; });
    c.s.forEach((p) => { g += '<circle class="cs" cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"/>'; });
    return '<svg viewBox="-8 -8 96 100">' + g + '</svg>';
  }
  function tonightConsts() {
    const mo = new Date().getMonth() + 1;
    const seen = CONSTS.filter((c) => c.m.includes(mo));
    // 계절 별자리를 먼저, 늘 보이는 별자리는 뒤에
    seen.sort((a, b) => a.m.length - b.m.length);
    return seen.slice(0, compactUI() ? 4 : 5);
  }
  function showConst(c, i) {
    const slots = compactUI() ? CONST_SLOTS_M : CONST_SLOTS, sl = slots[i % slots.length];
    const box = el('div', 'awe-const', constSVG(c));
    box.style.left = sl[0] + '%'; box.style.top = sl[1] + '%';
    const nm = el('span', 'ac-name'); nm.textContent = L(c.ko, c.en); box.appendChild(nm);
    const say = () => { $('aweCap').textContent = '✨ ' + L(c.ko, c.en) + ' — ' + L(c.fk, c.fe); $('aweCap').classList.add('show'); };
    box.addEventListener('click', say);
    $('aweConsts').appendChild(box);
    say();
  }

  /* ----- 🗃️ 걱정 상자 (걱정 시간 미루기 · 걱정 결과 확인) ----- */
  let worryWhen = 'eve';
  const worries = () => { const w = store.get('ms_worry', []); return Array.isArray(w) ? w : []; };
  const saveWorries = (w) => store.set('ms_worry', w.slice(-40));
  function worryOpenAt(kind) {
    const d = new Date();
    if (kind === 'day') return d.getTime() + 864e5;
    if (kind === '3d') return d.getTime() + 3 * 864e5;
    const eve = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 19, 0, 0).getTime();
    return d.getHours() < 18 ? eve : d.getTime() + 3 * 36e5;
  }
  function untilText(ms) {
    const m = Math.max(1, Math.round(ms / 6e4));
    if (m < 60) return L(m + '분 뒤에 열려요', 'Opens in ' + m + ' min', m + ' 分鐘後會當拍開');
    const h = Math.round(m / 60);
    if (h < 24) return L(h + '시간 뒤에 열려요', 'Opens in ' + h + 'h', h + ' 點鐘後會當拍開');
    return L(Math.round(h / 24) + '일 뒤에 열려요', 'Opens in ' + Math.round(h / 24) + ' days', Math.round(h / 24) + ' 工後會當拍開');
  }
  const worryReady = () => worries().filter((w) => !w.st && w.open <= Date.now());
  function renderWorry() {
    const list = $('worryList'); list.textContent = '';
    const all = worries(), now = Date.now();
    const done = all.filter((w) => w.st), ok = done.filter((w) => w.st === 1).length;
    $('worryStat').textContent = done.length
      ? L('다시 열어 본 걱정 ' + done.length + '개 중 ' + ok + '개가 괜찮아졌어요.', ok + ' of ' + done.length + ' worries you reopened turned out okay.', '閣拍開的煩惱 ' + done.length + ' 个內底，有 ' + ok + ' 个無要緊矣。') + (ok * 2 >= done.length ? ' ' + L('걱정한 일의 많은 부분은 생각보다 괜찮게 지나가요 🌿', 'Many worries pass more gently than we expect 🌿') : '')
      : '';
    const ready = all.filter((w) => !w.st && w.open <= now), closed = all.filter((w) => !w.st && w.open > now);
    ready.forEach((w) => {
      const c = el('div', 'worry-item ready');
      const p = el('p', 'wi-text'); p.textContent = w.t; c.appendChild(p);
      c.appendChild(el('p', 'wi-q', L('🗝️ 열어 볼 시간이에요. 지금은 어때요?', '🗝️ Time to open it. How is it now?')));
      const row = el('div', 'wi-row');
      const okB = el('button', 'btn-primary', L('😌 괜찮아졌어요', '😌 It turned out okay')); okB.type = 'button';
      const stB = el('button', 'btn-ghost', L('😟 아직 걱정돼요', '😟 Still worried')); stB.type = 'button';
      okB.addEventListener('click', () => resolveWorry(w.id, 1));
      stB.addEventListener('click', () => resolveWorry(w.id, 2));
      row.append(okB, stB); c.appendChild(row); list.appendChild(c);
    });
    closed.sort((a, b) => a.open - b.open).forEach((w) => {
      const c = el('div', 'worry-item closed');
      c.appendChild(el('span', 'wi-lock', '🔒'));
      const tx = el('span', 'wi-when'); tx.textContent = untilText(w.open - now); c.appendChild(tx);
      const del = el('button', 'wi-del', '✕'); del.type = 'button'; del.title = L('꺼내서 지우기', 'Take out and delete');
      del.addEventListener('click', () => { saveWorries(worries().filter((x) => x.id !== w.id)); renderWorry(); });
      c.appendChild(del); list.appendChild(c);
    });
    done.slice(-6).reverse().forEach((w) => {
      const c = el('div', 'worry-item done');
      c.appendChild(el('span', 'wi-lock', w.st === 1 ? '😌' : '🤍'));
      const p = el('span', 'wi-text sm'); p.textContent = w.t; c.appendChild(p); list.appendChild(c);
    });
    if (!all.length) list.appendChild(el('p', 'read-empty', L('아직 넣어 둔 걱정이 없어요.', 'No worries in the box yet.')));
  }
  function resolveWorry(id, st) {
    const all = worries(), w = all.find((x) => x.id === id); if (!w) return;
    w.st = st; saveWorries(all);
    const add = earn('worry');
    if (st === 1) toast('🌿 ' + L('걱정했던 일이 생각보다 괜찮게 지나갔네요', 'That worry passed more gently than expected') + (add ? ' · 🪙' + add : ''), 3200);
    renderWorry();
    if (st === 2) {
      const c = el('div', 'worry-item help');
      c.appendChild(el('p', 'wi-q', L('그럴 수 있어요. 지금 할 수 있는 아주 작은 일 하나를 떠올려 봐요. 혼자 감당하기 어렵다면 믿을 수 있는 어른이나 선생님께 꼭 이야기해요.',
        'That’s okay. Think of one tiny thing you can do now. If it feels too big to handle alone, please talk to a trusted adult or teacher.')));
      const row = el('div', 'wi-row');
      const lg = el('button', 'btn-ghost', L('🍂 등불터에 내려놓기', '🍂 Let it go at Wish Lanterns')); lg.type = 'button';
      lg.addEventListener('click', () => { closeModal('worryModal'); renderBoard(); openModal('boardModal'); openWrite(KIND_LETGO); });
      const again = el('button', 'btn-ghost', L('🗃️ 하루 더 맡기기', '🗃️ Keep it one more day')); again.type = 'button';
      again.addEventListener('click', () => {
        const a = worries(); a.push({ id: 'w' + Date.now(), t: w.t, at: Date.now(), open: Date.now() + 864e5, st: 0 });
        saveWorries(a); renderWorry();
      });
      row.append(lg, again); c.appendChild(row);
      $('worryList').prepend(c);
    }
  }
  function openWorry() { $('worryMsg').textContent = ''; renderWorry(); openModal('worryModal'); }
  document.querySelectorAll('#worryWhen button').forEach((b) => b.addEventListener('click', () => {
    worryWhen = b.dataset.w; document.querySelectorAll('#worryWhen button').forEach((x) => x.classList.toggle('on', x === b));
  }));
  $('worryPut').addEventListener('click', () => {
    const t = $('worryInput').value.trim().slice(0, 80), msg = $('worryMsg');
    if (!t) { msg.textContent = L('걱정을 한 줄 적어 주세요.', 'Write your worry in one line.'); msg.className = 'modal-msg err'; return; }
    const a = worries(); a.push({ id: 'w' + Date.now(), t, at: Date.now(), open: worryOpenAt(worryWhen), st: 0 });
    saveWorries(a); $('worryInput').value = '';
    msg.textContent = HEAVY_RE.test(t) ? ADULT_MSG : L('🗃️ 상자가 맡아 둘게요. 그때까지 걱정은 잠시 내려놓아요.', '🗃️ The box will keep it. Set the worry down until then.');
    msg.className = 'modal-msg ' + (HEAVY_RE.test(t) ? 'err' : 'ok');
    renderWorry();
  });
  $('worryOpen').addEventListener('click', () => { closeModal('pondModal'); openWorry(); });
  setTimeout(() => { if (profile && worryReady().length) toast('🗃️ ' + L('걱정 상자를 열어 볼 시간이에요 · 마음 날씨 연못', 'Time to open your worry box · Mood Pond'), 4200); }, 7000);

  /* ----- 💛 오늘의 친절 미션 (Lyubomirsky 친절 실천 연구) ----- */
  const KIND_MISSIONS = L([
    '친구에게 먼저 “안녕!” 인사하기', '가족에게 “고마워요” 말하기', '혼자 있는 친구에게 말 걸어 보기', '친구의 좋은 점 하나 칭찬하기',
    '누군가 떨어뜨린 물건 주워 주기', '선생님께 웃으며 인사하기', '교실이나 집 한 곳 깨끗이 정리하기', '친구 이야기를 끝까지 들어 주기',
    '“괜찮아?” 하고 먼저 물어보기', '문을 잡아 주거나 순서 양보하기', '급식실이나 청소해 주시는 분께 감사 인사하기', '동생이나 친구 일 하나 도와주기',
    '오늘 만난 사람 세 명에게 웃어 주기', '고마운 사람에게 쪽지 한 장 쓰기', '친구가 실수했을 때 “괜찮아” 말해 주기', '함께 쓰는 물건 제자리에 두기',
    '말하기 전에 집안일 하나 먼저 돕기', '새 친구 이름 기억해서 불러 주기', '모둠 친구에게 “좋은 생각이야!” 말하기', '나에게도 “오늘 수고했어” 말해 주기',
    '길에서 쓰레기 하나 줍기',
  ], [
    'Say “hi!” to a friend first', 'Say “thank you” to someone in your family', 'Talk to a friend who is alone', 'Praise one good thing about a friend',
    'Pick up something someone dropped', 'Greet your teacher with a smile', 'Tidy up one spot at school or home', 'Listen to a friend all the way to the end',
    'Be the first to ask “Are you okay?”', 'Hold the door or let someone go first', 'Thank the lunch or cleaning staff', 'Help a sibling or friend with one thing',
    'Smile at three people you meet today', 'Write a short note to someone you’re thankful for', 'Say “It’s okay” when a friend makes a mistake', 'Put shared things back where they belong',
    'Help with one chore before being asked', 'Remember and use a new friend’s name', 'Tell a groupmate “Good idea!”', 'Tell yourself “You did well today”',
    'Pick up one piece of litter',
  ]);
  const kindState = () => { const k = store.get('ms_kind', {}) || {}; return { day: k.day || '', done: !!k.done && k.day === today(), total: k.total | 0 }; };
  function todayMission() { const d = new Date(), start = new Date(d.getFullYear(), 0, 0); return KIND_MISSIONS[Math.floor((d - start) / 864e5) % KIND_MISSIONS.length]; }
  function renderKindCards() {
    const k = kindState();
    document.querySelectorAll('[data-kind-card]').forEach((card) => {
      const inGarden = !!card.closest('#gpShared');
      card.textContent = '';
      card.classList.toggle('done', k.done);
      card.appendChild(el('p', 'kc-title', L('💛 오늘의 친절 미션', '💛 Today’s kindness mission')));
      const m = el('p', 'kc-text'); m.textContent = todayMission(); card.appendChild(m);
      if (!k.done) {
        const b = el('button', 'btn-primary kc-btn', L('✅ 해냈어요', '✅ I did it')); b.type = 'button';
        b.addEventListener('click', doKind); card.appendChild(b);
        card.appendChild(el('p', 'kc-sub', L('작은 친절은 받는 사람과 하는 사람 모두를 행복하게 해요.', 'Small kindnesses make both people happier.')));
      } else {
        card.appendChild(el('p', 'kc-sub', L('🌷 친절이 꽃이 되었어요. 함께 꽃밭에 한 송이 심어 봐요.', '🌷 Your kindness became a flower. Plant one in the shared flowerbed.') + (k.total > 1 ? ' · ' + L('지금까지 ' + k.total + '번', k.total + ' times so far', '到今 ' + k.total + ' 擺') : '')));
        if (!inGarden) {
          const g = el('button', 'btn-ghost kc-btn', L('🌷 꽃 심으러 가기', '🌷 Go plant a flower')); g.type = 'button';
          g.addEventListener('click', () => { closeModal('guideModal'); openGarden('shared'); });
          card.appendChild(g);
        }
      }
    });
  }
  function doKind() {
    const k = kindState(); if (k.done) return;
    store.set('ms_kind', { day: today(), done: true, total: k.total + 1 });
    const add = earn('kind');
    toast('💛 ' + L('멋져요! 친절이 꽃이 되었어요', 'Wonderful! Your kindness became a flower') + (add ? ' · 🪙' + add : ''), 3200);
    Sound.chime(false, true);
    renderKindCards();
  }
  renderKindCards();
  new MutationObserver(() => { if (!$('guideModal').hidden || !$('gardenModal').hidden) renderKindCards(); })
    .observe($('guideModal'), { attributes: true, attributeFilter: ['hidden'] });

  /* ----- 지금 여기: 5·4·3·2·1 감각 그라운딩 ----- */
  // 감각에 하나씩 주의를 옮기면 불안·긴장이 가라앉아요(그라운딩).
  const GROUND = [
    { ico: '👀', n: 5, p: L('지금 <b>보이는 것 5가지</b>를 천천히 둘러보며 찾아봐요.', 'Slowly look around and find <b>5 things you can see</b>.') },
    { ico: '✋', n: 4, p: L('몸에 <b>닿는 느낌 4가지</b>를 느껴봐요. (의자, 바닥, 옷, 바람…)', 'Notice <b>4 things you can feel</b> on your body. (chair, floor, clothes, air…)') },
    { ico: '👂', n: 3, p: L('들리는 <b>소리 3가지</b>에 가만히 귀 기울여요.', 'Quietly listen for <b>3 sounds</b>.') },
    { ico: '👃', n: 2, p: L('맡을 수 있는 <b>냄새 2가지</b>를 떠올려 봐요.', 'Think of <b>2 things you can smell</b>.') },
    { ico: '👅', n: 1, p: L('입안의 맛, 또는 좋아하는 <b>맛 1가지</b>를 떠올려요.', 'Notice the taste in your mouth, or think of <b>1 taste</b> you love.') },
  ];
  let grStep = 0, grLeft = 0;
  function renderGroundSteps() {
    const box = $('grSteps'); box.textContent = '';
    GROUND.forEach((g, i) => {
      const d = el('span', 'gr-step' + (i < grStep ? ' done' : i === grStep ? ' now' : ''), g.ico);
      box.appendChild(d);
    });
  }
  function showGroundStep() {
    const g = GROUND[grStep]; grLeft = g.n;
    $('grIco').textContent = g.ico;
    $('grPrompt').innerHTML = g.p;
    $('grDone').hidden = true; $('grFound').hidden = false; $('grPrompt').hidden = false; $('grIco').hidden = false; $('grDots').hidden = false;
    renderGroundDots(); renderGroundSteps();
    $('grFound').textContent = '하나 찾았어요  (남은 ' + grLeft + '개)';
  }
  function renderGroundDots() {
    const box = $('grDots'); box.textContent = '';
    const g = GROUND[grStep];
    for (let i = 0; i < g.n; i++) box.appendChild(el('span', 'gr-dot' + (i < g.n - grLeft ? ' on' : '')));
  }
  function startGround() { grStep = 0; showGroundStep(); }
  $('grFound').addEventListener('click', () => {
    if (grLeft > 0) grLeft--;
    renderGroundDots();
    Sound.tok();
    if (grLeft <= 0) {
      $('grFound').textContent = '좋아요 🌿';
      setTimeout(() => {
        grStep++;
        if (grStep >= GROUND.length) finishGround();
        else showGroundStep();
      }, 650);
    } else {
      $('grFound').textContent = '하나 찾았어요  (남은 ' + grLeft + '개)';
    }
  });
  function finishGround() {
    $('grIco').hidden = true; $('grPrompt').hidden = true; $('grDots').hidden = true; $('grFound').hidden = true;
    renderGroundSteps();
    $('grDone').hidden = false;
    Sound.bell(); earn('ground');
  }
  $('grAgain').addEventListener('click', startGround);
  function setBreathMode(m) {
    document.querySelectorAll('#breathMode button').forEach((b) => b.classList.toggle('on', b.dataset.m === m));
    $('breathMain').hidden = m !== 'breath';
    $('groundMain').hidden = m !== 'ground';
    $('thinkMain').hidden = m !== 'think';
    if (m === 'breath') { stopThink(); startBreath(); }
    else if (m === 'ground') { stopBreath(); stopThink(); startGround(); }
    else { stopBreath(); startThink(); }
  }
  document.querySelectorAll('#breathMode button').forEach((b) => b.addEventListener('click', () => setBreathMode(b.dataset.m)));


  /* ===================== 마음 구슬 ===================== */
  let beadTotal = Number(store.get('ms_beads', 0)) || 0;
  (function beads() {
    const COUNT = 10, strand = $('beadStrand');
    let active = 0;
    const show = () => { $('beadTotal').textContent = '함께 넘긴 구슬 ' + beadTotal + '알'; };
    show();
    for (let i = 0; i < COUNT; i++) strand.appendChild(el('div', 'bead' + (i === 0 ? ' active' : '')));
    function roll() {
      const kids = strand.children;
      kids[active].classList.remove('active'); kids[active].classList.add('rolled');
      active = (active + 1) % COUNT;
      if (active === 0) { setTimeout(() => { for (const k of kids) k.classList.remove('rolled'); }, 320); earn('beads'); }
      kids[active].classList.add('active');
      beadTotal++; store.set('ms_beads', beadTotal); show(); renderDockSubs();
      $('beadHint').textContent = ['좋아요, 그대로 한 번 더', '숨을 길게 내쉬며', '천천히, 서두르지 않아도 돼요'][beadTotal % 3];
      Sound.tok();
    }
    $('beadStage').addEventListener('click', roll);
    $('beadStage').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); roll(); } });
  })();

  /* ===================== 염원 등불터 ===================== */
  let boardTab = 'all';
  document.querySelectorAll('#boardModal .tab').forEach((t) => t.addEventListener('click', () => {
    boardTab = t.dataset.tab;
    document.querySelectorAll('#boardModal .tab').forEach((x) => x.classList.toggle('on', x === t));
    renderBoard();
    if (boardTab === 'mine') syncMine();
  }));
  const ALTAR_WORDS = ['마음을 담아 천천히 한 줄을 적어요.', '종을 울리고 잠시 눈을 감아 보세요.', '내가 보낸 다정함은 나에게 돌아와요.', '오늘 하루도 애썼어요. 깊게 숨을 쉬어요.', '작은 바람도 소중한 마음이에요.'];
  let bellBusy = false;
  function ringBell() {
    if (bellBusy) return; bellBusy = true;
    Sound.bell();
    const altar = document.querySelector('.altar');
    if (altar) {
      for (let i = 0; i < 3; i++) { const r = el('span', 'bell-ripple'); r.style.animationDelay = (i * 0.25) + 's'; altar.appendChild(r); setTimeout(() => r.remove(), 2200); }
    }
    $('altarWord').textContent = ['댕——', '마음이 한결 맑아졌어요.', '좋아요. 천천히 숨을 쉬어요.'][randInt(3)];
    const got = earn('bell');
    setTimeout(() => { $('altarWord').textContent = ALTAR_WORDS[randInt(ALTAR_WORDS.length)]; }, 2600);
    setTimeout(() => { bellBusy = false; }, 1400);
  }
  if ($('bellBtn')) $('bellBtn').addEventListener('click', (e) => { e.currentTarget.blur(); ringBell(); });
  const getMine = () => store.get('ms_mine', []) || [];
  const getLikes = () => store.get('ms_likes', {}) || {};
  function timeAgo(ms) {
    if (!ms) return '';
    const s = (Date.now() - ms) / 1000;
    if (s < 60) return '방금';
    if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전';
    return Math.floor(s / 86400) + '일 전';
  }
  const emptyEl = (html) => el('div', 'empty', html);
  function meter(n) {
    const m = el('span', 'meter');
    for (let i = 0; i < STAR_AT; i++) { const d = el('i'); if (i < n) d.className = 'on'; m.appendChild(d); }
    return m;
  }
  function wishCard(w, isMine) {
    const c = el('div', 'wcard' + (w.kind === KIND_LETGO ? ' letgo' : ''));
    const ct = catOf(w.cat);
    const t = el('div', 'wtext'); t.innerHTML = `<span class="wcat">${ct.ico} ${ct.name}</span>`;
    t.append((w.kind === KIND_LETGO ? '🍂 ' : '🏮 ') + w.text);
    const meta = el('div', 'wmeta');
    const left = el('span');
    const ago = timeAgo(w.at);
    left.append((ago ? ago + ' · ' : '') + (w.kind === KIND_LETGO ? '토닥임 ' : '응원 ') + Math.min(w.empathy, STAR_AT) + '/' + STAR_AT);
    left.appendChild(meter(w.empathy));
    const btn = el('button', 'wbtn'); btn.type = 'button';
    const likes = getLikes();
    if (isMine) { btn.classList.add('self'); btn.textContent = '✨ 가벼워졌어요'; btn.addEventListener('click', () => resolveWish(w.id, btn)); }
    else if (!w.id || likes[w.id]) { btn.classList.add('done'); btn.disabled = true; btn.textContent = w.kind === KIND_LETGO ? '🤲 토닥였어요' : '🤍 응원했어요'; }
    else { btn.textContent = w.kind === KIND_LETGO ? '🤲 토닥토닥' : '🤍 응원해요'; btn.addEventListener('click', () => sendEmpathy(w)); }
    meta.append(left, btn);
    c.append(t, meta);
    if (!isMine && w.id && sheetMode) {
      const f = el('button', 'flag', '🚩'); f.type = 'button'; f.title = '불편한 글 알리기'; f.setAttribute('aria-label', '불편한 글 알리기');
      f.addEventListener('click', () => askReport(c, w));
      c.appendChild(f);
    }
    return c;
  }
  function askReport(card, w) {
    if (card.querySelector('.rep-ask')) return;
    const bar = el('div', 'wmeta rep-ask');
    bar.innerHTML = '<span>이 글이 마음을 불편하게 하나요?</span>';
    const yes = el('button', 'wbtn', '알리기'); yes.type = 'button';
    const no = el('button', 'wbtn done', '취소'); no.type = 'button'; no.disabled = false; no.style.cursor = 'pointer';
    const box = el('span'); box.style.display = 'flex'; box.style.gap = '6px'; box.append(no, yes);
    bar.appendChild(box); card.appendChild(bar);
    no.addEventListener('click', () => bar.remove());
    yes.addEventListener('click', () => sendReport(w));
  }
  async function sendReport(w) {
    const rep = reported(); rep[w.id] = Date.now(); store.set('ms_reported', rep);
    state.wishes = state.wishes.filter((x) => x.id !== w.id);
    renderBoard(); renderDockSubs();
    toast('알려 줘서 고마워요. 세 명이 알리면 그 글은 잠시 숨겨져요.', 3600);
    try { await sheetPost({ type: 'report', id: w.id, sessionId: sid }); } catch (e) { /* 다음에 */ }
  }
  function mineCard(m, live) {
    if (live) return wishCard(live, true);
    const c = el('div', 'wcard' + (m.kind === KIND_LETGO ? ' letgo' : ''));
    const ct = catOf(m.cat || 0);
    const t = el('div', 'wtext'); t.innerHTML = `<span class="wcat">${ct.ico} ${ct.name}</span>`;
    t.append((m.kind === KIND_LETGO ? '🍂 ' : '🏮 ') + m.text);
    const meta = el('div', 'wmeta');
    const st = el('span', 'wstatus');
    meta.appendChild(st);
    if (m.status === 'pending') st.textContent = '🕊️ 선생님이 살펴보고 있어요';
    else if (m.status === 'hidden') st.textContent = '🙈 잠시 숨겨졌어요 · 선생님이 살펴봐요';
    else if (m.status === 'star') st.textContent = '⭐ 별이 되었어요';
    else st.textContent = '🏮 떠 있어요';
    c.append(t, meta);
    return c;
  }
  let catFilter = -1;
  function renderCatFilter() {
    const bar = $('catFilter');
    bar.hidden = boardTab !== 'all';
    if (boardTab !== 'all') return;
    bar.textContent = '';
    const mk = (label, v) => {
      const b = el('button', 'cat-chip' + (v === catFilter ? ' on' : ''), label); b.type = 'button';
      b.addEventListener('click', () => { catFilter = v; renderBoard(); });
      bar.appendChild(b);
    };
    mk('전체', -1);
    WISH_CATS.forEach((c, i) => { if (state.wishes.some((w) => w.cat === i)) mk(c.ico + c.name, i); });
  }
  function renderBoard() {
    renderCatFilter();
    const list = $('boardList');
    list.textContent = '';
    const mine = getMine();
    const mineIds = new Set(mine.map((m) => m.id).filter(Boolean));
    if (boardTab === 'all') {
      const shown = state.wishes.filter((w) => catFilter < 0 || w.cat === catFilter);
      if (!shown.length) list.appendChild(emptyEl(state.wishes.length ? '이 분류의 마음은 아직 없어요.' : '아직 떠 있는 등불이 없어요.<br>첫 마음을 올려 보세요.'));
      shown.forEach((w) => list.appendChild(wishCard(w, !sheetMode || (w.id && mineIds.has(w.id)))));
      $('boardCount').textContent = state.wishes.length ? '떠 있는 마음 ' + state.wishes.length + '개' : '';
    } else {
      if (!mine.length) list.appendChild(emptyEl('아직 올린 마음이 없어요.<br>[＋ 마음 올리기]를 눌러 보세요.'));
      // 숨김·검토중·별은 상태 카드로 (아직 새로고침 전이라 목록에 남아 있어도 상태를 먼저 따름)
      mine.forEach((m) => list.appendChild(mineCard(m, (!m.status || m.status === 'public') ? state.wishes.find((w) => w.id && w.id === m.id) : null)));
      $('boardCount').textContent = mine.length ? '내가 올린 마음 ' + mine.length + '개' : '';
    }
  }
  async function syncMine() {
    if (!sheetMode) return;
    const mine = getMine(); const ids = mine.map((m) => m.id).filter(Boolean).slice(0, 40);
    if (!ids.length) return;
    try {
      const r = await sheetPost({ type: 'mine', sessionId: sid, ids });
      if (!r || !r.ok || !r.items) return;
      let gotStar = 0;
      mine.forEach((m) => {
        const it = r.items[m.id]; if (!it) return;
        if (it.s === 'star' && m.status !== 'star') gotStar++;
        m.status = it.s;
      });
      store.set('ms_mine', mine);
      for (let i = 0; i < gotStar; i++) earn('star');
      if (!$('boardModal').hidden) renderBoard();
    } catch (e) { /* 다음에 */ }
  }
  async function sendEmpathy(w) {
    const likes = getLikes();
    if (!w.id || likes[w.id]) return;
    likes[w.id] = Date.now();
    const keysL = Object.keys(likes);
    if (keysL.length > 400) keysL.sort((a, b) => likes[a] - likes[b]).slice(0, keysL.length - 400).forEach((k) => delete likes[k]);
    store.set('ms_likes', likes);
    w.empathy = (w.empathy || 0) + 1;
    Sound.tok();
    renderBoard();
    const undo = () => { const l = getLikes(); delete l[w.id]; store.set('ms_likes', l); w.empathy = Math.max(0, w.empathy - 1); renderBoard(); };
    if (!sheetMode) { earn('emp'); if (w.empathy >= STAR_AT) becomeStar(w, 'together'); else saveLocal(); return; }
    try {
      const r = await sheetPost({ type: 'empathy', id: w.id, sessionId: sid });
      if (r && r.ok) {
        earn('emp');
        w.empathy = Number(r.empathy) || w.empathy;
        if (r.released) becomeStar(w, 'together'); else renderBoard();
      } else if (!(r && r.already)) { undo(); toast((r && r.reason) || '잠시 뒤에 다시 눌러 주세요.'); }
    } catch (e) { undo(); toast('연결이 원활하지 않아요. 잠시 뒤에 다시 눌러 주세요.'); }
  }
  function becomeStar(w, how) {
    state.wishes = state.wishes.filter((x) => x !== w && !(w.id && x.id === w.id));
    state.stars.count++;
    state.stars.recent.unshift({ text: w.text, kind: w.kind });
    state.stars.recent = state.stars.recent.slice(0, 30);
    const mine = getMine(); const m = mine.find((x) => x.id && x.id === w.id);
    if (m && m.status !== 'star') { m.status = 'star'; store.set('ms_mine', mine); earn('star'); }
    if (!sheetMode) saveLocal();
    afterState(); renderBoard();
    Sound.chime(); sparkle();
    toast(how === 'self' ? '✨ 마음이 가벼워져 별이 되었어요. 별빛 언덕에서 빛날 거예요.' : '✨ 함께 보낸 마음 덕분에 이 염원이 별이 되었어요!', 4200);
  }
  async function resolveWish(id, btn) {
    if (btn) btn.disabled = true;
    const w = state.wishes.find((x) => x.id === id);
    if (!sheetMode) { if (w) becomeStar(w, 'self'); return; }
    try {
      const r = await sheetPost({ type: 'resolve', id, sessionId: sid });
      if (r && r.ok) {
        if (w) becomeStar(w, 'self');
        else { const mine = getMine(); const m = mine.find((x) => x.id === id); if (m) { m.status = 'star'; store.set('ms_mine', mine); } renderBoard(); }
      } else { if (btn) btn.disabled = false; toast((r && r.reason) || '잠시 뒤에 다시 눌러 주세요.'); }
    } catch (e) { if (btn) btn.disabled = false; toast('연결이 원활하지 않아요.'); }
  }

  /* ===================== 마음 올리기 ===================== */
  let wishKind = KIND_HOPE;
  const KIND_TEXT = {
    [KIND_HOPE]: { desc: '이루어지길 바라는 마음을 등불로 띄워요.', ph: '예) 오늘도 무사히 지나가기를', btn: '띄우기' },
    [KIND_LETGO]: { desc: '마음을 무겁게 하는 걱정을 나뭇잎에 실어 흘려보내요. 누구를 탓하는 말 대신 내 마음을 적어요.', ph: '예) 발표가 너무 떨려요', btn: '흘려보내기' },
  };
  function setKind(k) {
    wishKind = k;
    document.querySelectorAll('.pill').forEach((p) => { const on = p.dataset.kind === k; p.classList.toggle('on', on); p.setAttribute('aria-checked', on ? 'true' : 'false'); });
    $('kindDesc').textContent = KIND_TEXT[k].desc;
    $('wishInput').placeholder = KIND_TEXT[k].ph;
    $('wishSubmit').textContent = KIND_TEXT[k].btn;
    exIdx = 0; renderExamples(); renderEnders(); updateWarmth();
  }
  document.querySelectorAll('.pill').forEach((p) => p.addEventListener('click', () => setKind(p.dataset.kind)));
  let wishCat = 0;
  function renderCatPick() {
    const box = $('catPick'); box.textContent = '';
    WISH_CATS.forEach((c, i) => {
      const b = el('button', 'cat-opt' + (i === wishCat ? ' on' : ''), `<span>${c.ico}</span>${c.name}`); b.type = 'button';
      b.addEventListener('click', () => { wishCat = i; renderCatPick(); exIdx = 0; renderExamples(); });
      box.appendChild(b);
    });
  }
  /* ----- 염원 쓰기 도우미: 예시 · 끝맺음 · 따뜻함 ----- */
  let exIdx = 0;
  function exPool() {
    const E = (window.CALM && CALM.WISH_EXAMPLES) || { hope: [], letgo: [] };
    const list = (wishKind === KIND_LETGO ? E.letgo : E.hope)[wishCat] || [];
    return list;
  }
  function renderExamples() {
    const box = $('exList'); if (!box) return;
    box.textContent = '';
    const pool = exPool(); if (!pool.length) return;
    for (let i = 0; i < Math.min(3, pool.length); i++) {
      const text = pool[(exIdx + i) % pool.length];
      const b = el('button', 'ex-card'); b.type = 'button'; b.textContent = text;
      b.addEventListener('click', () => {
        $('wishInput').value = text; onWishInput();
        box.querySelectorAll('.ex-card').forEach((x) => x.classList.toggle('on', x === b));
        const ta = $('wishInput'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
      });
      box.appendChild(b);
    }
  }
  $('exMore').addEventListener('click', () => { exIdx += 3; renderExamples(); Sound.tok(); });
  const ENDERS = { hope: ['진심으로 바라요 🌟', '응원할게요 💛', '고마워요 🙏'], letgo: ['이제 내려놓을게요 🍂', '여기 두고 갈게요', '내일은 더 가벼워지기를'] };
  function renderEnders() {
    const box = $('wishEnders'); if (!box) return;
    box.textContent = '';
    (wishKind === KIND_LETGO ? ENDERS.letgo : ENDERS.hope).forEach((t) => {
      const b = el('button', 'ender', '+ ' + t); b.type = 'button';
      b.addEventListener('click', () => {
        const ta = $('wishInput'); let v = ta.value.replace(/\s+$/, '');
        v = v ? v + ' ' + t : t;
        ta.value = v.slice(0, 100); onWishInput(); ta.focus();
      });
      box.appendChild(b);
    });
  }
  function updateWarmth() {
    const text = ($('wishInput') ? $('wishInput').value : '').trim();
    const C = window.CALM || {}, warm = C.WARM_WORDS || [], harsh = C.HARSH_WORDS || [];
    let score = 2, msg = '고운 말로 마음을 담아 봐요', cls = '';
    if (text) {
      const chk = window.Filter ? window.Filter.check(text) : { ok: true };
      const low = text.toLowerCase();
      const hits = warm.filter((w) => low.indexOf(w) >= 0).length;
      const hh = harsh.find((h) => low.indexOf(h[0]) >= 0);
      if (!chk.ok) { score = 0; msg = '그 말은 띄울 수 없어요. 고운 말로 바꿔 볼까요?'; cls = 'bad'; }
      else if (hh) { score = Math.max(1, 1 + Math.min(hits, 1)); msg = '🌱 ' + hh[1]; cls = 'soft'; }
      else if (hits) { score = Math.min(5, 3 + hits); msg = '✨ 따뜻한 말이 담겼어요'; cls = 'warm'; }
      else { score = 3; msg = '좋아요, 마음이 잘 담기고 있어요'; }
    }
    const dots = $('wmDots'); if (!dots) return;
    dots.innerHTML = [0, 1, 2, 3, 4].map((i) => '<i class="' + (i < score ? 'on' : '') + '"></i>').join('');
    $('wmMsg').textContent = msg;
    $('warmMeter').className = 'warm-meter ' + cls;
    $('wishSubmit').classList.toggle('glow', cls === 'warm');
  }
  function onWishInput() { $('charCount').textContent = $('wishInput').value.length + ' / 100'; updateWarmth(); }
  function openWrite(kind) {
    $('wishMsg').textContent = ''; $('wishMsg').className = 'modal-msg';
    $('wishInput').value = ''; $('charCount').textContent = '0 / 100';
    wishCat = 0; renderCatPick();
    setKind(kind || KIND_HOPE);
    exIdx = randInt(8);  renderExamples(); updateWarmth();
    openModal('wishModal');
    setTimeout(() => $('wishInput').focus(), 60);
  }
  $('openWrite').addEventListener('click', () => openWrite());
  $('wishCancel').addEventListener('click', () => closeModal('wishModal'));
  $('wishInput').addEventListener('input', onWishInput);
  $('wishSubmit').addEventListener('click', submitWish);
  const showMsg = (t, k) => { $('wishMsg').textContent = t; $('wishMsg').className = 'modal-msg ' + (k || ''); };
  function cooldownLeft() {
    const last = Number(store.get('ms_last_wish', 0)) || 0;
    return Math.max(0, Math.ceil((cfg.WISH_COOLDOWN_SEC || 30) - (Date.now() - last) / 1000));
  }
  async function submitWish() {
    const text = $('wishInput').value.trim();
    const first = window.Filter ? window.Filter.check(text) : { ok: !!text, reason: '내용을 입력해 주세요.' };
    if (!first.ok) return showMsg(first.reason, 'err');
    const wait = cooldownLeft();
    if (wait > 0) return showMsg(wait + '초 뒤에 다시 올릴 수 있어요.', 'err');
    const kind = wishKind, cat = wishCat;
    $('wishSubmit').disabled = true; $('loading').hidden = false;
    try {
      let r;
      if (sheetMode) {
        try { r = await sheetPost({ type: 'wish', content: text, sessionId: sid, kind, cat }); }
        catch (e) { r = { ok: false, reason: '연결이 원활하지 않아요. 잠시 뒤 다시 시도해 주세요.' }; }
      } else {
        await delay(600);
        const id = 'L' + Date.now();
        state.wishes.unshift({ id, text, kind, empathy: 0, cat, at: Date.now() });
        saveLocal();
        r = { ok: true, id, kind };
      }
      if (!r || !r.ok) return showMsg((r && r.reason) || '조금 더 따뜻한 말로 적어 주세요.', 'err');
      store.set('ms_last_wish', Date.now());
      const mine = getMine();
      mine.unshift({ id: r.id || '', text, kind, cat, at: Date.now(), status: r.pending ? 'pending' : 'public' });
      store.set('ms_mine', mine.slice(0, 50));
      if (sheetMode && !r.pending && r.id) { const nw = { id: r.id, text, kind, empathy: 0, cat, at: Date.now() }; state.wishes.unshift(nw); seen.add(r.id); rememberMine(nw); }
      closeModal('wishModal');
      afterState(); renderBoard();
      earn('wish');
      if (kind === KIND_LETGO) runRitual(text, !!r.pending);
      else {
        if (!r.pending) floatLantern(text, kind);
        toast(r.pending ? '올렸어요. 선생님이 확인하면 등불이 켜져요.' : '🏮 등불이 숲 위로 떠올랐어요.');
      }
    } finally { $('loading').hidden = true; $('wishSubmit').disabled = false; }
  }
  function runRitual(text, pending) {
    const r = $('ritual'), leaf = $('ritualLeaf'), msg = $('ritualMsg');
    $('ritualText').textContent = text;
    leaf.classList.remove('go'); void leaf.offsetWidth;
    msg.classList.remove('show');
    msg.textContent = '적어서 내려놓은 마음은 이미 조금 가벼워졌어요. ' + (pending ? '선생님이 살펴본 뒤 친구들의 토닥임이 닿을 거예요.' : '이제 친구들이 토닥토닥 마음을 보내 줄 거예요.');
    r.hidden = false;
    const t1 = setTimeout(() => { leaf.classList.add('go'); Sound.chime(true); }, 1100);
    const t2 = setTimeout(() => msg.classList.add('show'), 2600);
    const t3 = setTimeout(close, 9000);
    function close() { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); r.hidden = true; r.onclick = null; }
    setTimeout(() => { r.onclick = close; }, 400);
  }

  /* ===================== 별빛 언덕 ===================== */
  function renderStars() {
    $('starsBig').textContent = state.stars.count;
    const list = $('starsList');
    list.textContent = '';
    if (!state.stars.recent.length) { list.appendChild(emptyEl('아직 별이 된 마음이 없어요.<br>공감을 보내면 첫 별이 뜰 거예요.')); return; }
    state.stars.recent.forEach((s) => { const c = el('div', 'scard'); c.textContent = s.text; list.appendChild(c); });
  }

  /* ===================== 숲속 가게 ===================== */
  let shopTab = 'acc';
  const SHOP_TALK = ['어서 와요! 마음 동전으로 꾸며 봐요.', '동전은 염원·공감·숨 고르기로 모을 수 있어요.', '동물 친구는 졸졸 따라다녀요.'];
  document.querySelectorAll('[data-shop]').forEach((t) => t.addEventListener('click', () => {
    shopTab = t.dataset.shop;
    document.querySelectorAll('[data-shop]').forEach((x) => x.classList.toggle('on', x === t));
    renderShop();
  }));
  function openShop() { $('shopTalk').textContent = SHOP_TALK[randInt(SHOP_TALK.length)]; renderShop(); openModal('shopModal'); }
  function petThumb(p) { const k = A.PET_ART[p]; return k ? `<div class="ani">${A.ANIMAL[k].svg}</div>` : ''; }
  function previewWith(accId) {
    // 미리보기: 이 장식을 함께 착용했을 때의 모습
    const slots = Object.assign({}, wallet.wornSlots);
    if (accId) slots[A.ACC_SLOT[accId]] = accId;
    return Object.assign(look(), { worn: Object.keys(slots).map((k) => slots[k] | 0).filter((x) => x >= 1) });
  }
  function renderShop() {
    renderCoins();
    renderShopPreview();
    const grid = $('shopGrid'); grid.textContent = '';
    const list = shopTab === 'acc' ? A.ACC : A.PET;
    const owned = wallet.owned[shopTab];
    list.forEach((it) => {
      if (it.id === 0) return;
      const has = owned.indexOf(it.id) >= 0;
      const wearing = shopTab === 'acc' ? isWorn(it.id) : wallet.p === it.id;
      const card = el('div', 'item' + (wearing ? ' on' : ''));
      const thumb = shopTab === 'acc'
        ? A.person(Object.assign(look(), { worn: [it.id] }))
        : petThumb(it.id);
      card.innerHTML = `<div class="thumb">${thumb}</div><div class="iname">${it.name}</div>`;
      const b = el('button'); b.type = 'button';
      if (wearing) { b.textContent = '벗기'; b.className = 'wear'; }
      else if (has) { b.textContent = '착용'; b.className = 'wear'; }
      else { b.textContent = '🪙 ' + it.price; b.className = 'buy'; b.disabled = wallet.coins < it.price; }
      b.addEventListener('click', () => shopAction(it, has, wearing));
      card.appendChild(b);
      if (has && it.id !== 0) {
        const rf = el('button', 'refund', '↩ 구매 취소'); rf.type = 'button';
        rf.title = '되돌리고 ' + it.price + '동전을 돌려받아요';
        rf.addEventListener('click', (ev) => { ev.stopPropagation(); refundItem(it); });
        card.appendChild(rf);
      }
      card.addEventListener('pointerenter', () => { if (!isTouch) $('shopPreview').innerHTML = previewHTML(shopTab === 'acc' ? previewWith(it.id) : Object.assign(look(), { p: it.id })); });
      card.addEventListener('pointerleave', () => { if (!isTouch) renderShopPreview(); });
      grid.appendChild(card);
    });
  }
  function previewHTML(L) { return A.person(L) + (L.p ? `<div class="pv-pet">${A.ANIMAL[A.PET_ART[L.p]].svg}</div>` : ''); }
  function renderShopPreview() { $('shopPreview').innerHTML = previewHTML(look()); }
  function shopAction(it, has, wearing) {
    if (shopTab === 'pet') {
      if (wearing) wallet.p = 0;
      else if (has) wallet.p = it.id;
      else { if (!spend(it.price)) { $('shopTalk').textContent = '동전이 조금 모자라요. 쉼터를 돌며 모아 와요!'; return; } wallet.owned.pet.push(it.id); wallet.p = it.id; $('shopTalk').textContent = it.name + ' 친구가 생겼어요!'; Sound.chime(true); sparkle(); }
    } else {
      const slot = A.ACC_SLOT[it.id];
      if (wearing) { delete wallet.wornSlots[slot]; }
      else if (has) { wallet.wornSlots[slot] = it.id; }
      else {
        if (!spend(it.price)) { $('shopTalk').textContent = '동전이 조금 모자라요. 쉼터를 돌며 모아 와요!'; return; }
        wallet.owned.acc.push(it.id); wallet.wornSlots[slot] = it.id;
        $('shopTalk').textContent = it.name + '! 여러 개를 함께 꾸밀 수 있어요.';
        Sound.chime(true); sparkle();
      }
    }
    saveWallet();
    applyMyLook();
    renderShop();
    pushPresence();
  }
  function refundItem(it) {
    const list = wallet.owned[shopTab];
    const idx = list.indexOf(it.id);
    if (idx < 0 || it.id === 0) return;
    // 착용 중이면 먼저 벗어요
    if (shopTab === 'pet') { if (wallet.p === it.id) wallet.p = 0; }
    else { const slot = A.ACC_SLOT[it.id]; if (wallet.wornSlots[slot] === it.id) delete wallet.wornSlots[slot]; }
    list.splice(idx, 1);
    wallet.coins += it.price;
    saveWallet(); renderCoins(true); coinFly(it.price); Sound.coin();
    $('shopTalk').textContent = it.name + ' 구매를 취소하고 🪙' + it.price + '을 돌려드렸어요.';
    applyMyLook(); renderShop(); pushPresence();
  }
  function applyMyLook() {
    const L = look();
    setLook(me.el, L, true);
    setPet(me, L.p);
    renderMeChip();
    renderDockSubs();
  }
  function renderMeChip() { const L = look(); $('meFace').innerHTML = A.person(L); $('meName').textContent = profile ? nameOf(L) : '나'; }

  /* ===================== 함께 꽃밭 ===================== */
  let seedPick = 0;
  const FLOWER_COST = 3;
  (function buildSeeds() {
    const row = $('seedRow');
    A.FLOWERS.forEach((f, i) => {
      const b = el('button', 'seed' + (i === 0 ? ' on' : ''), A.flower(i) + f.name);
      b.type = 'button';
      b.addEventListener('click', () => { seedPick = i; row.querySelectorAll('.seed').forEach((x, j) => x.classList.toggle('on', j === i)); });
      row.appendChild(b);
    });
  })();
  const GARDEN_PAGE = 40; // 한 밭에 담기는 꽃 수 (차면 새 밭이 열려요)
  let gardenPage = 0;
  const gardenPages = () => Math.max(1, Math.ceil(state.flowers.length / GARDEN_PAGE));
  function renderGarden(keepPage) {
    renderCoins();
    if (!keepPage) gardenPage = gardenPages() - 1; // 기본은 지금 자라는 밭
    gardenPage = clamp(gardenPage, 0, gardenPages() - 1);
    const plot = $('gardenPlot'); plot.textContent = '';
    const start = gardenPage * GARDEN_PAGE;
    const page = state.flowers.slice(start, start + GARDEN_PAGE);
    page.forEach((f, i) => plot.appendChild(gardenFlower(f, i)));
    const full = page.length >= GARDEN_PAGE;
    if (!page.length) plot.appendChild(el('div', 'ghint', '아직 빈 꽃밭이에요. 첫 꽃을 심어 볼까요?'));
    else if (full && gardenPage === gardenPages() - 1) plot.appendChild(el('div', 'ghint full', '이 밭이 가득 찼어요! 한 송이 더 심으면 새 꽃밭이 열려요 🌱'));
    if (gardenTab === 'shared') $('gardenCount').textContent = '함께 심은 꽃 ' + state.flowers.length + '송이';
    const multi = gardenPages() > 1;
    $('gardenPager').hidden = !multi;
    if (multi) {
      $('gardenPageLabel').textContent = (gardenPage + 1) + ' / ' + gardenPages() + '번 꽃밭';
      $('gardenPrev').disabled = gardenPage <= 0;
      $('gardenNext').disabled = gardenPage >= gardenPages() - 1;
    }
  }
  function gardenFlower(f, i) {
    const e = el('div', 'gflower', A.flower(f.f));
    e.style.left = (3 + f.x * 0.94) + '%'; e.style.top = (12 + f.y * 0.84) + '%';
    e.style.zIndex = String(f.y | 0);
    e.style.animationDelay = (-(i % 7) * 0.5) + 's, 0s';
    return e;
  }
  $('gardenPrev').addEventListener('click', () => { gardenPage--; renderGarden(true); });
  $('gardenNext').addEventListener('click', () => { gardenPage++; renderGarden(true); });
  $('gardenPlot').addEventListener('click', async (e) => {
    if (e.target.closest('.ghint')) return;
    const r = $('gardenPlot').getBoundingClientRect();
    const x = clamp(Math.round(((e.clientX - r.left) / r.width * 100 - 3) / 0.94), 0, 100);
    const y = clamp(Math.round(((e.clientY - r.top) / r.height * 100 - 12) / 0.84), 0, 100);
    if (!spend(FLOWER_COST)) { toast('꽃 한 송이에 🪙' + FLOWER_COST + '이 필요해요. 쉼터를 돌며 모아 와요.'); return; }
    const wasFull = state.flowers.length % GARDEN_PAGE === 0 && state.flowers.length > 0;
    const f = { f: seedPick, x, y };
    state.flowers.push(f);
    renderGarden(); renderGardenBed(); renderDockSubs(); Sound.chime(true); dewSpawn(f.f);
    if (wasFull) toast('새 꽃밭이 열렸어요! 여기서 이어서 가꿔요 🌷', 3000);
    if (!sheetMode) { saveLocal(); return; }
    try {
      const res = await sheetPost({ type: 'flower', sessionId: sid, f: f.f, x, y });
      if (!res || !res.ok) throw new Error((res && res.reason) || '');
    } catch (err) {
      state.flowers = state.flowers.filter((x2) => x2 !== f);
      wallet.coins += FLOWER_COST; saveWallet(); renderCoins();
      renderGarden(); renderGardenBed();
      toast((err && err.message) || '꽃을 심지 못했어요. 동전은 돌려드렸어요.');
    }
  });

  /* ===================== 나의 마음 정원 ===================== */
  // 세 가지 좋은 일(감사·음미·스스로 칭찬)을 씨앗으로 심고, 날마다 물을 주며 키워요.
  const MG_KINDS = [
    { ico: '🙏', name: '고마운 일', ph: '예) 친구가 지우개를 빌려줘서 고마웠어요.' },
    { ico: '✨', name: '좋았던 순간', ph: '예) 점심시간에 하늘이 정말 파랬어요.' },
    { ico: '💪', name: '내가 잘한 일', ph: '예) 어려운 문제를 포기하지 않고 끝까지 풀었어요.' },
  ];
  const MG_DAILY = 3, MG_PAGE = 12, MG_MAX = 240;
  const STAGE_NAME = ['🌰 씨앗', '🌱 새싹', '🌷 꽃봉오리', '🌸 활짝 핀 꽃'];
  const STAGE_NEXT = ['싹이 터요', '꽃봉오리가 맺혀요', '꽃이 피어요'];
  let gardenTab = 'shared', mgPage = 0, mgKind = 0, mgSeed = 0, mgSel = null, savorTimer = null, mgDiaryKind = -1;
  function saveMg() { store.set('ms_garden', mg); if (typeof renderGardenBed === 'function' && bandTop) renderGardenBed(); }
  const mgYesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return ymd(d); };
  function mgTodayCount() { return mg.plants.filter((p) => p.day === today()).length; }
  function mgBloomed() { return mg.plants.filter((p) => p.g >= 3).length; }
  function mgStreak() { return mg.lastWater === today() || mg.lastWater === mgYesterday() ? mg.streak | 0 : 0; }
  function mgPages() { return Math.max(1, Math.ceil((mg.plants.length + 1) / MG_PAGE)); }
  function fmtDay(d) { const [, m, dd] = String(d).split('-'); const t = new Date(+String(d).split('-')[0], m - 1, +dd); return I18.nan ? t.toLocaleDateString('zh-TW', { month: 'long', day: 'numeric', weekday: 'short' }) : I18.en ? t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short' }) : m + '월 ' + dd + '일 (' + DAY_NAMES[t.getDay()] + ')'; }
  function stageLine(p) {
    if (p.g >= 3) return STAGE_NAME[3] + ' — 좋은 기억이 꽃이 되었어요.';
    return STAGE_NAME[p.g] + ' — ' + (mg.lastWater === today() ? '내일' : '오늘') + ' 물을 주면 ' + STAGE_NEXT[p.g] + '.';
  }

  function renderMine(fresh) {
    fresh = fresh || [];
    mgPage = clamp(mgPage, 0, mgPages() - 1);
    const grid = $('mgGrid'); grid.textContent = '';
    const start = mgPage * MG_PAGE, page = mg.plants.slice(start, start + MG_PAGE);
    const isLast = mgPage === mgPages() - 1;
    for (let i = 0; i < MG_PAGE; i++) {
      const p = page[i];
      if (p) {
        const b = el('button', 'gpatch st' + p.g + (fresh.includes(p.id) ? ' fresh' : ''), A.plant(p.f, p.g) + (p.g >= 3 ? '<span class="gp-glow"></span>' : ''));
        b.type = 'button'; b.style.setProperty('--d', (-(i % 5) * 0.7) + 's');
        b.setAttribute('aria-label', STAGE_NAME[p.g] + ': ' + p.note);
        b.addEventListener('click', () => openView(p.id));
        grid.appendChild(b);
      } else if (isLast) {
        const left = MG_DAILY - mgTodayCount(), k = i - page.length; // k: 빈 칸 순서
        let b;
        if (left <= 0 && k === 0) b = el('button', 'gpatch empty rest', L('<span class="gp-lbl">내일<br>또 심어요</span>', '<span class="gp-lbl">More<br>tomorrow</span>'));
        else if (k < left) { b = el('button', 'gpatch empty', '<span class="gp-plus">＋</span><span class="gp-lbl">심기</span>'); b.addEventListener('click', () => openForm()); }
        else { b = el('div', 'gpatch blank'); b.setAttribute('aria-hidden', 'true'); }
        if (b.tagName === 'BUTTON') b.type = 'button';
        grid.appendChild(b);
      }
    }
    // 핀 꽃이 있으면 나비가 놀러 와요
    const blooms = page.filter((p) => p.g >= 3).length, flies = $('mgFlies');
    flies.textContent = '';
    for (let i = 0; i < Math.min(3, Math.ceil(blooms / 3)); i++) {
      const f = el('div', 'mg-fly', A.BUTTERFLY); f.style.animationDelay = (-i * 3.3) + 's'; f.style.top = (12 + i * 26) + '%'; flies.appendChild(f);
    }
    $('mgBox').dataset.season = season;
    const watered = mg.lastWater === today();
    const w = $('mgWater'); w.disabled = watered; w.textContent = watered ? '💧 오늘 물을 줬어요' : '💧 오늘 물 주기';
    $('mgToday').textContent = '오늘 심은 좋은 일 ' + mgTodayCount() + '/' + MG_DAILY;
    const st = mgStreak(); $('mgStreak').textContent = st >= 2 ? '🌿 ' + st + '일째 돌보는 중' : '';
    const multi = mgPages() > 1;
    $('mgPager').hidden = !multi;
    if (multi) { $('mgPageLabel').textContent = (mgPage + 1) + ' / ' + mgPages() + ' 정원'; $('mgPrev').disabled = mgPage <= 0; $('mgNext').disabled = isLast; }
    if (gardenTab === 'mine') $('gardenCount').textContent = '피운 꽃 ' + mgBloomed() + '송이 · 자라는 중 ' + (mg.plants.length - mgBloomed());
  }
  $('mgPrev').addEventListener('click', () => { mgPage--; renderMine(); });
  $('mgNext').addEventListener('click', () => { mgPage++; renderMine(); });

  function waterGarden() {
    if (mg.lastWater === today()) { toast('오늘은 이미 물을 줬어요. 내일 또 와요 💧'); return; }
    if (!mg.plants.some((p) => p.g < 3)) { toast('물을 줄 씨앗이 없어요. 먼저 좋은 일을 한 줄 심어 봐요 🌰'); openForm(); return; }
    mg.streak = mg.lastWater === mgYesterday() ? (mg.streak | 0) + 1 : 1;
    mg.lastWater = today();
    const grew = [];
    let bloomed = 0;
    mg.plants.forEach((p) => { if (p.g < 3 && p.lg !== today()) { p.g++; p.lg = today(); grew.push(p.id); if (p.g === 3) bloomed++; } });
    saveMg(); earn('water'); dewWater();
    const rain = $('mgRain'); rain.textContent = '';
    for (let i = 0; i < 26; i++) { const d = el('span', 'mg-drop'); d.style.left = rand(2, 98) + '%'; d.style.animationDelay = rand(0, 0.7).toFixed(2) + 's'; rain.appendChild(d); }
    Sound.chime(true);
    setTimeout(() => {
      rain.textContent = '';
      renderMine(grew); renderDockSubs();
      toast(bloomed ? '🌸 ' + bloomed + '송이가 활짝 피었어요! 눌러서 그때를 떠올려 봐요.' : '💧 모두 한 뼘씩 자랐어요. 내일 또 만나요.', 3200);
      if (bloomed) Sound.bell();
    }, 1100);
  }
  $('mgWater').addEventListener('click', waterGarden);

  function renderMgKinds() {
    const box = $('mgKinds'); box.textContent = '';
    MG_KINDS.forEach((k, i) => {
      const b = el('button', 'mf-chip' + (i === mgKind ? ' on' : ''), k.ico + ' ' + k.name); b.type = 'button';
      b.addEventListener('click', () => { mgKind = i; renderMgKinds(); });
      box.appendChild(b);
    });
    $('mgNote').placeholder = MG_KINDS[mgKind].ph;
  }
  (function buildMgSeeds() {
    const row = $('mgSeeds');
    A.FLOWERS.forEach((f, i) => {
      const b = el('button', 'seed' + (i === 0 ? ' on' : ''), A.flower(i) + f.name); b.type = 'button';
      b.addEventListener('click', () => { mgSeed = i; row.querySelectorAll('.seed').forEach((x, j) => x.classList.toggle('on', j === i)); });
      row.appendChild(b);
    });
  })();
  function openForm(kind) {
    if (mgTodayCount() >= MG_DAILY) { toast('오늘은 좋은 일 세 가지를 모두 심었어요. 내일 또 심어요 🌱'); return; }
    if (gardenTab !== 'mine') setGardenTab('mine');
    if (Number.isInteger(kind)) mgKind = kind;
    $('mgView').hidden = true; stopSavor();
    renderMgKinds();
    $('mgNote').value = ''; $('mgHint').textContent = '';
    $('mgPublic').checked = store.get('ms_mgpublic', true) !== false; renderPrivNote();
    $('mgForm').hidden = false;
    $('mgForm').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    if (!isTouch) setTimeout(() => $('mgNote').focus(), 50);
  }
  $('mgCancel').addEventListener('click', () => { $('mgForm').hidden = true; });
  function renderPrivNote() {
    const pub = $('mgPublic').checked;
    $('mgPrivNote').innerHTML = pub
      ? '🌼 <b>' + esc(nameOf(profile || { a: 0, b: 0 })) + '</b>(이)라는 별명으로 모두에게 보여요. 고운 말로 적어요.'
      : '🔒 나만 볼 수 있어요. 이 기기에만 저장돼요.';
  }
  $('mgPublic').addEventListener('change', () => { store.set('ms_mgpublic', $('mgPublic').checked); renderPrivNote(); });
  const myThanks = () => store.get('ms_mythanks', []) || [];
  function rememberMyThanks(id) { const m = myThanks(); m.unshift(id); store.set('ms_mythanks', m.slice(0, 200)); }
  // 좋은 일을 모두의 정원(시트)에 올려요. 성공하면 { ok, id }, 실패하면 { ok:false, reason, net }
  async function publishThanks(p) {
    const chk = window.Filter ? window.Filter.check(p.note) : { ok: true };
    if (!chk.ok) return { ok: false, reason: chk.reason };
    const pf = profile || { a: 0, b: 0 };
    let r;
    if (sheetMode) {
      try { r = await sheetPost({ type: 'thanks', sessionId: sid, content: p.note, k: p.k, f: p.f, na: pf.a, nb: pf.b, nick: (pf.nm || '') }); }
      catch (e) { return { ok: false, net: true, reason: '연결이 원활하지 않아요.' }; }
      if (!r || !r.ok) return { ok: false, reason: (r && r.reason) || '나누지 못했어요.' };
    } else r = { ok: true, id: 'T' + Date.now().toString(36) };
    p.sid = r.id; p.pend = !!r.pending;
    rememberMyThanks(r.id);
    if (!r.pending) {
      const item = normThanks({ id: r.id, text: p.note, nick: nameOf(pf), k: p.k, f: p.f, emp: 0, at: Date.now() });
      state.thanks.unshift(item); rememberPost('thanks', item);
      if (!sheetMode) saveLocal();
    }
    return r;
  }
  $('mgPlant').addEventListener('click', async () => {
    const note = $('mgNote').value.replace(/\s+/g, ' ').trim();
    if (note.length < 2) { $('mgHint').textContent = '좋았던 일을 짧게 한 줄만 적어 주세요.'; return; }
    if (mgTodayCount() >= MG_DAILY) { $('mgForm').hidden = true; renderMine(); return; }
    const pub = $('mgPublic').checked;
    const p = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), f: mgSeed, k: mgKind, note: note.slice(0, 60), day: today(), at: Date.now(), g: 0, lg: '', sh: false };
    let shareMsg = '';
    if (pub) {
      const btn = $('mgPlant'); btn.disabled = true;
      let r;
      try { r = await publishThanks(p); } finally { btn.disabled = false; }
      if (!r.ok && !r.net) { $('mgHint').textContent = r.reason; return; } // 말을 고쳐서 다시
      shareMsg = r.ok ? (r.pending ? ' 선생님이 확인하면 모두의 정원에 보여요.' : ' 모두의 정원에도 피었어요 🌼') : ' (연결이 원활하지 않아 나만 보기로 심었어요)';
    }
    mg.plants.push(p);
    while (mg.plants.length > MG_MAX) mg.plants.shift();
    saveMg(); earn('thanks'); dewSpawn(mgSeed);
    $('mgForm').hidden = true;
    mgPage = mgPages() - 1;
    renderMine([p.id]); renderDockSubs(); Sound.chime(true);
    toast('🌰 씨앗을 심었어요.' + shareMsg, 3200);
  });

  function openView(id) {
    const p = mg.plants.find((x) => x.id === id); if (!p) return;
    mgSel = id; stopSavor();
    $('mgForm').hidden = true;
    $('mvArt').innerHTML = A.plant(p.f, p.g);
    const k = MG_KINDS[clamp(p.k | 0, 0, 2)];
    $('mvKind').textContent = k.ico + ' ' + k.name; $('mvDate').textContent = fmtDay(p.day);
    $('mvNote').textContent = p.note;
    $('mvStage').textContent = stageLine(p);
    $('mvSavorBtn').hidden = p.g < 3;
    $('mvShare').hidden = p.g < 3 || p.sh;
    $('mvPublish').hidden = !!p.sid; $('mvUnpublish').hidden = !p.sid;
    $('mvStage').textContent = stageLine(p) + (p.sid ? (p.pend ? ' · 🌼 선생님 확인 중' : ' · 🌼 모두의 정원에 나눴어요') : '');
    const rm = $('mvRemove'); rm.textContent = '뽑기'; rm.classList.remove('sure');
    $('mgView').hidden = false;
    $('mgView').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function stopSavor() { clearTimeout(savorTimer); savorTimer = null; const s = $('mvSavor'); if (s) s.hidden = true; }
  $('mvSavorBtn').addEventListener('click', () => {
    stopSavor();
    const box = $('mvSavor'), bar = $('mvSavorBar'), txt = $('mvSavorText');
    txt.textContent = '그 순간을 10초만 다시 떠올려 봐요. 어디였는지, 누가 있었는지, 어떤 기분이었는지…';
    box.hidden = false;
    bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth;
    bar.style.transition = 'width 10s linear'; bar.style.width = '0%';
    savorTimer = setTimeout(() => { txt.textContent = '좋은 기억이 마음에 한 번 더 피었어요 🌸'; Sound.chime(true); }, 10000);
  });
  $('mvShare').addEventListener('click', async () => {
    const p = mg.plants.find((x) => x.id === mgSel); if (!p || p.sh) return;
    const f = p.f < 6 ? p.f : (p.f === 6 ? 4 : 0);
    const x = randInt(101), y = randInt(101);
    p.sh = true; saveMg(); $('mvShare').hidden = true;
    const fl = { f, x, y };
    state.flowers.push(fl); renderGardenBed();
    if (!sheetMode) { saveLocal(); toast('함께 꽃밭에 한 송이를 나눴어요. 누군가에게 작은 힘이 될 거예요 🌷', 3000); return; }
    try {
      const r = await sheetPost({ type: 'flower', sessionId: sid, f, x, y });
      if (!r || !r.ok) throw new Error((r && r.reason) || '');
      toast('함께 꽃밭에 한 송이를 나눴어요. 누군가에게 작은 힘이 될 거예요 🌷', 3000);
    } catch (e) {
      state.flowers = state.flowers.filter((z) => z !== fl); renderGardenBed();
      p.sh = false; saveMg(); $('mvShare').hidden = false;
      toast((e && e.message) || '지금은 나누지 못했어요. 잠시 뒤에 다시 해 봐요.');
    }
  });
  async function unpublish(p) {
    const id = p.sid; if (!id) return true;
    if (sheetMode) {
      try { const r = await sheetPost({ type: 'thanksdel', id, sessionId: sid }); if (!r || !r.ok) { toast((r && r.reason) || '지금은 내리지 못했어요.'); return false; } }
      catch (e) { toast('연결이 원활하지 않아요. 잠시 뒤에 다시 해 봐요.'); return false; }
    }
    state.thanks = state.thanks.filter((x) => x.id !== id); recentPost.thanks.delete(id);
    if (!sheetMode) saveLocal();
    p.sid = ''; p.pend = false; saveMg();
    return true;
  }
  $('mvPublish').addEventListener('click', async () => {
    const p = mg.plants.find((x) => x.id === mgSel); if (!p || p.sid) return;
    const b = $('mvPublish'); b.disabled = true;
    let r; try { r = await publishThanks(p); } finally { b.disabled = false; }
    if (!r.ok) { toast(r.reason); return; }
    saveMg(); openView(p.id);
    toast(r.pending ? '나눴어요. 선생님이 확인하면 모두의 정원에 보여요.' : '🌼 모두의 정원에 나눴어요.');
  });
  $('mvUnpublish').addEventListener('click', async () => {
    const p = mg.plants.find((x) => x.id === mgSel); if (!p) return;
    if (await unpublish(p)) { openView(p.id); toast('모두의 정원에서 내렸어요. 내 정원에는 그대로 있어요.'); }
  });
  $('mvRemove').addEventListener('click', async () => {
    const b = $('mvRemove');
    if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = '정말 뽑을까요?'; return; }
    const p = mg.plants.find((x) => x.id === mgSel);
    if (p && p.sid && !(await unpublish(p))) return;
    mg.plants = mg.plants.filter((x) => x.id !== mgSel); saveMg();
    $('mgView').hidden = true; mgSel = null;
    renderMine(); renderDockSubs();
  });
  $('mvClose').addEventListener('click', () => { $('mgView').hidden = true; stopSavor(); });

  function renderDiary() {
    const all = mg.plants.slice().sort((a, b) => (b.at || 0) - (a.at || 0));
    const weekAgo = Date.now() - 7 * 864e5;
    const stats = [['심은 좋은 일', all.length], ['피운 꽃', mgBloomed()], ['이번 주', all.filter((p) => (p.at || 0) >= weekAgo).length], ['돌본 날', mgStreak() ? mgStreak() + '일째' : '-']];
    $('gdStats').innerHTML = stats.map(([k, v]) => `<div class="gd-stat"><b>${v}</b><span>${k}</span></div>`).join('');
    const list = $('gdList'); list.textContent = '';
    const filt = el('div', 'mf-chips gd-filter');
    [[-1, '전체']].concat(MG_KINDS.map((k, i) => [i, k.ico + ' ' + k.name])).forEach(([i, name]) => {
      const b = el('button', 'mf-chip' + (i === mgDiaryKind ? ' on' : ''), name); b.type = 'button';
      b.addEventListener('click', () => { mgDiaryKind = i; renderDiary(); });
      filt.appendChild(b);
    });
    list.appendChild(filt);
    const shown = all.filter((p) => mgDiaryKind < 0 || (p.k | 0) === mgDiaryKind);
    if (!shown.length) { list.appendChild(el('p', 'read-empty', all.length ? '이 갈래에는 아직 심은 일이 없어요.' : '아직 심은 좋은 일이 없어요.<br>나의 정원에서 오늘 좋았던 일 한 줄을 심어 볼까요?')); return; }
    let lastDay = '';
    shown.forEach((p) => {
      if (p.day !== lastDay) { lastDay = p.day; list.appendChild(el('p', 'gd-day', fmtDay(p.day))); }
      const k = MG_KINDS[clamp(p.k | 0, 0, 2)];
      const it = el('button', 'gd-item');
      it.type = 'button';
      it.innerHTML = `<span class="gd-art">${A.plant(p.f, p.g)}</span><span class="gd-txt"><small>${k.ico} ${k.name} · ${STAGE_NAME[p.g]}${p.sid ? ' · 🌼 나눔' : ''}</small></span>`;
      const t = el('span', 'gd-note'); t.textContent = p.note; it.querySelector('.gd-txt').appendChild(t);
      it.addEventListener('click', () => { setGardenTab('mine'); const idx = mg.plants.indexOf(p); mgPage = Math.floor(idx / MG_PAGE); renderMine(); openView(p.id); });
      list.appendChild(it);
    });
  }

  /* ----- 모두의 정원 ----- */
  let gaKind = -1;
  const thxHearted = () => store.get('ms_thx_heart', {}) || {};
  function thanksCard(x) {
    const mine = myThanks().includes(x.id);
    const k = MG_KINDS[x.k] || MG_KINDS[0];
    const c = el('div', 'ga-card' + (mine ? ' mine' : ''));
    c.innerHTML = `<div class="ga-art">${A.flower(x.f)}</div><div class="ga-body"><p class="ga-kind">${k.ico} ${k.name}</p><p class="ga-text"></p><p class="ga-meta"></p></div>`;
    c.querySelector('.ga-text').textContent = x.text;
    c.querySelector('.ga-meta').textContent = (mine ? '🌱 내가 심은 글 · ' : '') + (x.nick || '숲 친구') + ' · ' + timeAgo(x.at);
    const act = el('div', 'ga-act');
    const hearted = !!thxHearted()[x.id];
    const h = el('button', 'ga-heart' + (hearted ? ' on' : '') + (mine ? ' self' : ''), (hearted ? '💗' : '🤍') + ' <b>' + x.emp + '</b>');
    h.type = 'button'; h.setAttribute('aria-label', '마음 보내기');
    if (mine || hearted) h.disabled = true;
    h.addEventListener('click', () => heartThanks(x, h));
    act.appendChild(h);
    if (!mine) {
      const f = el('button', 'flag', '🚩'); f.type = 'button'; f.title = '불편한 글 알리기';
      f.addEventListener('click', () => askThanksReport(c, x));
      act.appendChild(f);
    }
    c.appendChild(act);
    return c;
  }
  function renderAll() {
    const filt = $('gaFilter'); filt.textContent = '';
    [[-1, '전체']].concat(MG_KINDS.map((k, i) => [i, k.ico + ' ' + k.name])).forEach(([i, name]) => {
      const b = el('button', 'mf-chip' + (i === gaKind ? ' on' : ''), name); b.type = 'button';
      b.addEventListener('click', () => { gaKind = i; renderAll(); });
      filt.appendChild(b);
    });
    const list = $('gaList'); list.textContent = '';
    const rep = reported();
    const shown = state.thanks.filter((x) => !rep[x.id] && (gaKind < 0 || x.k === gaKind));
    if (!shown.length) {
      list.appendChild(el('p', 'read-empty', state.thanks.length ? '이 갈래에는 아직 글이 없어요.' : '아직 모두의 정원이 비어 있어요.<br>나의 정원에서 좋은 일을 심고 함께 나눠 볼까요?'));
      return;
    }
    shown.forEach((x) => list.appendChild(thanksCard(x)));
    if (gardenTab === 'all') $('gardenCount').textContent = '모두가 심은 좋은 일 ' + state.thanks.length + '개';
  }
  async function heartThanks(x, btn) {
    const hs = thxHearted(); if (hs[x.id]) return;
    hs[x.id] = Date.now(); store.set('ms_thx_heart', hs);
    x.emp++; btn.classList.add('on', 'pop'); btn.disabled = true; btn.innerHTML = '💗 <b>' + x.emp + '</b>';
    earn('emp'); Sound.tok();
    if (!sheetMode) { saveLocal(); return; }
    try {
      const r = await sheetPost({ type: 'thanksemp', id: x.id, sessionId: sid });
      if (r && r.ok) { x.emp = r.emp; btn.querySelector('b').textContent = x.emp; }
      else if (!(r && r.already)) { toast((r && r.reason) || '마음을 보내지 못했어요.'); }
    } catch (e) { /* 다음에 */ }
  }
  function askThanksReport(card, x) {
    if (card.querySelector('.rep-ask')) return;
    const bar = el('div', 'ga-rep rep-ask');
    bar.innerHTML = '<span>이 글이 마음을 불편하게 하나요?</span>';
    const no = el('button', 'chip-btn', '취소'); no.type = 'button';
    const yes = el('button', 'chip-btn danger sure', '알리기'); yes.type = 'button';
    const box = el('span', 'ga-rep-btns'); box.append(no, yes); bar.appendChild(box); card.appendChild(bar);
    no.addEventListener('click', () => bar.remove());
    yes.addEventListener('click', async () => {
      const rep = reported(); rep[x.id] = Date.now(); store.set('ms_reported', rep);
      state.thanks = state.thanks.filter((y) => y.id !== x.id);
      renderAll();
      toast('알려 줘서 고마워요. 세 명이 알리면 그 글은 잠시 숨겨져요.', 3600);
      if (sheetMode) { try { await sheetPost({ type: 'thanksreport', id: x.id, sessionId: sid }); } catch (e) { /* 다음에 */ } }
    });
  }

  function setGardenTab(t) {
    gardenTab = t;
    document.querySelectorAll('#gardenTabs button').forEach((b) => b.classList.toggle('on', b.dataset.g === t));
    $('gpMine').hidden = t !== 'mine'; $('gpAll').hidden = t !== 'all'; $('gpShared').hidden = t !== 'shared'; $('gpDiary').hidden = t !== 'diary';
    if (t !== 'mine') stopSavor();
    if (t === 'mine') renderMine();
    if (t === 'shared') renderGarden();
    if (t === 'all') { renderAll(); $('gardenCount').textContent = '모두가 심은 좋은 일 ' + state.thanks.length + '개'; if (sheetMode) refreshState(false); }
    if (t === 'diary') { renderDiary(); $('gardenCount').textContent = '좋은 일 ' + mg.plants.length + '개를 모았어요'; }
  }
  document.querySelectorAll('#gardenTabs button').forEach((b) => b.addEventListener('click', () => setGardenTab(b.dataset.g)));
  function openGarden(tab, opts) {
    renderCoins();
    $('mgForm').hidden = true; $('mgView').hidden = true;
    mgPage = mgPages() - 1;
    openModal('gardenModal');
    renderKindCards();
    setGardenTab(tab || gardenTab || 'mine');
    if (opts && opts.plant) openForm(opts.kind);
  }

  /* ===================== 숲 선물 (좋은 말) ===================== */
  function giftDay() {
    const g = store.get('ms_gifts', null);
    if (g && g.day === today() && Array.isArray(g.got)) return g;
    const n = { day: today(), got: [] }; store.set('ms_gifts', n); return n;
  }
  let giftQueue = [], giftPick = 0;
  function nextGood() {
    const words = (window.CALM && CALM.GOODWORDS) || [['오늘도 참 잘했어요.', '']];
    if (!giftQueue.length) {
      giftQueue = words.map((_, i) => i);
      for (let i = giftQueue.length - 1; i > 0; i--) { const j = randInt(i + 1); const t = giftQueue[i]; giftQueue[i] = giftQueue[j]; giftQueue[j] = t; }
    }
    return giftQueue.pop();
  }
  function openGift(g) {
    if (!g || g.got) return;
    const words = (window.CALM && CALM.GOODWORDS) || [['오늘도 참 잘했어요.', '']];
    giftPick = nextGood();
    const w = words[giftPick] || words[0];
    $('giftWord').innerHTML = '“' + esc(w[0]) + '”' + (w[1] ? '<cite>— ' + esc(w[1]) + '</cite>' : '');
    const add = earn('present');
    $('giftReward').textContent = add ? '🪙 마음 동전 +' + add : '';
    $('giftSave').textContent = '🔖 마음 글밭에 담기'; $('giftSave').disabled = false;
    const op = $('giftOpen'); op.classList.remove('pop'); void op.offsetWidth; op.classList.add('pop');
    openModal('giftModal'); Sound.chime(true);
    // 선물 수거 (오늘은 이 자리 선물 끝, 내일 또 놓여요)
    g.got = true; g.el.style.display = 'none';
    const gd = giftDay(); if (gd.got.indexOf(g.id) < 0) { gd.got.push(g.id); store.set('ms_gifts', gd); }
    nearGift = null; $('giftBtn').hidden = true;
  }
  $('giftBtn').addEventListener('click', () => openGift(nearGift));
  $('talkBtn').addEventListener('click', () => { if (nearRes) openCounsel(nearRes); });
  $('giftSave').addEventListener('click', () => {
    let favs = store.get('ms_readfav', []) || []; const key = 'good:' + giftPick;
    if (favs.indexOf(key) < 0) favs.push(key);
    store.set('ms_readfav', favs.slice(-60));
    $('giftSave').textContent = '✓ 담았어요'; $('giftSave').disabled = true;
    toast('마음 글밭 ‘담은 글’에 담았어요 🔖');
  });
  $('giftClose').addEventListener('click', () => closeModal('giftModal'));

  /* ===================== 배경음악 고르기 ===================== */
  function openMusic() {
    const list = $('musicList'); list.textContent = '';
    const opts = [['off', '🔕', '끄기', '조용히'], ['forest', '🌲', '숲 소리', '새소리와 바람']];
    ['bach', 'satie', 'canon', 'brahms'].forEach((k) => { const tr = Music.TRACKS[k]; opts.push([k, tr.ico, tr.name, tr.sub]); });
    const cur = musicChoice;
    opts.forEach(([key, ico, name, sub]) => {
      const b = el('button', 'music-opt' + (key === cur ? ' on' : ''),
        `<span class="mo-ico">${ico}</span><span class="mo-name">${name}</span><span class="mo-sub">${sub}</span>` + (key === cur ? '<span class="mo-play">▶ 재생 중</span>' : ''));
      b.type = 'button';
      b.addEventListener('click', () => chooseMusic(key));
      list.appendChild(b);
    });
    openModal('musicModal');
  }
  let musicChoice = store.get('ms_music', 'off') || 'off';
  if (musicChoice !== 'off' && musicChoice !== 'forest' && !Music.TRACKS[musicChoice]) { musicChoice = 'off'; store.set('ms_music', 'off'); }
  function chooseMusic(key) {
    musicChoice = key; store.set('ms_music', key);
    if (key === 'forest') {
      Music.play('off');
      if (!soundOn()) toggleForest(true);
    } else {
      if (soundOn()) toggleForest(false);
      Music.play(key);
    }
    $('musicBtn').classList.toggle('on', key !== 'off');
    openMusic();
  }
  const soundOn = () => $('soundBtn').classList.contains('on');
  function toggleForest(want) {
    if (soundOn() === want) return;
    const on = Sound.toggle();
    $('soundBtn').classList.toggle('on', on);
    $('soundIcon').textContent = on ? '🔊' : '🔈';
  }

  /* ===================== 링크 나눔터 ===================== */
  let linkFilter = -1; // -1 전체, 0~3 목적
  let linkForm = { purpose: 0, level: 1, subject: 0 };
  function openLinks() { linkFilter = -1; renderLinks(); openModal('linksModal'); if (sheetMode) refreshState(false); }
  function purposeTag(l) {
    let t = PURPOSE_ICON[l.purpose] + ' ' + PURPOSES[l.purpose];
    if (l.purpose === 0 && l.level >= 0) t += ' · ' + LEVEL_NAME[l.level] + (l.subject >= 0 ? ' ' + SUBJECT_NAME[l.subject] : '');
    return t;
  }
  function hostOf(url) { try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return url.replace(/^https?:\/\//, '').split('/')[0]; } }
  function renderLinks() {
    const tabs = $('linkTabs'); tabs.textContent = '';
    [['전체', -1]].concat(PURPOSES.map((p, i) => [PURPOSE_ICON[i] + p, i])).forEach(([label, v]) => {
      const b = el('button', 'ltab' + (v === linkFilter ? ' on' : ''), label); b.type = 'button';
      b.addEventListener('click', () => { linkFilter = v; renderLinks(); });
      tabs.appendChild(b);
    });
    const list = $('linkList'); list.textContent = '';
    const items = state.links.filter((l) => linkFilter < 0 || l.purpose === linkFilter);
    if (!items.length) { list.appendChild(emptyEl('아직 나눈 링크가 없어요.<br>[＋ 링크 올리기]로 좋은 자료를 나눠 주세요.')); }
    const myLinks = store.get('ms_mylinks', []) || [];
    const repd = reported();
    items.forEach((l) => {
      const c = el('div', 'lcard p' + l.purpose);
      const head = el('div', 'lc-head');
      head.innerHTML = `<span class="lc-tag">${purposeTag(l)}</span>`;
      const topic = el('a', 'lc-topic'); topic.href = l.url; topic.target = '_blank'; topic.rel = 'noopener noreferrer';
      topic.textContent = l.topic || hostOf(l.url);
      const host = el('div', 'lc-host'); host.textContent = '🔗 ' + hostOf(l.url) + (l.nick ? '  ·  ✏️ ' + l.nick + '님이 나눔' : '');
      const foot = el('div', 'lc-foot');
      const go = el('a', 'lc-go'); go.href = l.url; go.target = '_blank'; go.rel = 'noopener noreferrer'; go.textContent = '열어 보기 ↗';
      foot.appendChild(go);
      const mineThis = l.id && myLinks.indexOf(l.id) >= 0;
      const tools = el('div', 'lc-tools');
      if (mineThis) {
        const edit = el('button', 'lc-edit', '✏️ 수정'); edit.type = 'button';
        edit.addEventListener('click', () => openLinkForm(l)); tools.appendChild(edit);
      } else if (l.id && sheetMode && !repd[l.id]) {
        const flag = el('button', 'lc-flag', '🚩'); flag.type = 'button'; flag.title = '부적절한 링크 알리기';
        flag.addEventListener('click', () => reportLink(l, c)); tools.appendChild(flag);
      }
      foot.appendChild(tools);
      c.append(head, topic, host, foot);
      list.appendChild(c);
    });
    $('linksCount').textContent = state.links.length ? '함께 나눈 링크 ' + state.links.length + '개' : '';
  }
  async function reportLink(l, card) {
    const rep = reported(); rep[l.id] = Date.now(); store.set('ms_reported', rep);
    state.links = state.links.filter((x) => x.id !== l.id);
    renderLinks(); renderDockSubs();
    toast('알려 줘서 고마워요. 세 명이 알리면 그 링크는 가려져요.', 3200);
    try { await sheetPost({ type: 'linkreport', id: l.id, sessionId: sid }); } catch (e) { /* 다음에 */ }
  }
  let linkEditId = null;
  function openLinkForm(l) {
    linkEditId = l && l.id ? l.id : null;
    linkForm = l ? { purpose: l.purpose, level: l.level >= 0 ? l.level : 1, subject: l.subject >= 0 ? l.subject : 0 } : { purpose: 0, level: 1, subject: 0 };
    $('linkUrl').value = l ? l.url : '';
    $('linkTopic').value = l ? l.topic : '';
    $('linkNick').value = l ? (l.nick || '') : (profile ? nameOf(profile) : '');
    $('linkMsg').textContent = ''; $('linkMsg').className = 'modal-msg';
    $('linkFormModal').querySelector('h2').textContent = linkEditId ? '링크 수정' : '링크 올리기';
    $('linkSubmit').textContent = linkEditId ? '수정하기' : '나누기';
    renderLinkForm();
    openModal('linkFormModal');
  }
  function renderLinkForm() {
    const pr = $('linkPurpose'); pr.textContent = '';
    PURPOSES.forEach((p, i) => {
      const b = el('button', 'chip-opt' + (linkForm.purpose === i ? ' on' : ''), PURPOSE_ICON[i] + ' ' + p); b.type = 'button';
      b.addEventListener('click', () => { linkForm.purpose = i; renderLinkForm(); });
      pr.appendChild(b);
    });
    const show = linkForm.purpose === 0;
    $('linkClassRow').hidden = !show;
    if (show) {
      const lv = $('linkLevel'); lv.textContent = '';
      LEVEL_NAME.forEach((n, i) => {
        const b = el('button', 'chip-opt sm' + (linkForm.level === i ? ' on' : ''), n); b.type = 'button';
        b.addEventListener('click', () => { linkForm.level = i; renderLinkForm(); });
        lv.appendChild(b);
      });
      const sj = $('linkSubject'); sj.textContent = '';
      SUBJECT_NAME.forEach((n, i) => {
        const b = el('button', 'chip-opt sm' + (linkForm.subject === i ? ' on' : ''), n); b.type = 'button';
        b.addEventListener('click', () => { linkForm.subject = i; renderLinkForm(); });
        sj.appendChild(b);
      });
    }
  }
  async function submitLink() {
    const url = $('linkUrl').value.trim();
    const topic = $('linkTopic').value.trim();
    const nick = $('linkNick').value.trim();
    const setMsg = (t, k) => { $('linkMsg').textContent = t; $('linkMsg').className = 'modal-msg ' + (k || ''); };
    if (!/^https?:\/\/[^\s]+\.[^\s]+$/i.test(url)) return setMsg('http 로 시작하는 올바른 주소를 넣어 주세요.', 'err');
    if (!topic) return setMsg('어떤 링크인지 주제를 적어 주세요.', 'err');
    if (topic.length > 40) return setMsg('주제는 40자 이내로 적어 주세요.', 'err');
    const chk = window.Filter ? window.Filter.check(topic) : { ok: true };
    if (!chk.ok) return setMsg(/따뜻한/.test(chk.reason) ? '주제에 쓸 수 없는 말이 있어요.' : chk.reason, 'err');
    if (nick.length > 20) return setMsg('이름은 20자 이내로 적어 주세요.', 'err');
    if (nick) { const nc = window.Filter ? window.Filter.check(nick) : { ok: true }; if (!nc.ok) return setMsg('이름에 쓸 수 없는 말이 있어요.', 'err'); }
    $('linkSubmit').disabled = true;
    const pf = profile || { a: 0, b: 0 };
    const editing = linkEditId;
    const payload = { url, purpose: linkForm.purpose, topic, level: linkForm.level, subject: linkForm.subject, na: pf.a, nb: pf.b, nick };
    try {
      let r;
      if (sheetMode) {
        try { r = await sheetPost(Object.assign({ type: editing ? 'linkedit' : 'link', sessionId: sid, id: editing || undefined }, payload)); }
        catch (e) { r = { ok: false, reason: '연결이 원활하지 않아요. 잠시 뒤 다시 시도해 주세요.' }; }
      } else {
        r = { ok: true, id: editing || ('L' + Date.now()) };
      }
      if (!r || !r.ok) return setMsg(r && r.reason || '올리지 못했어요.', 'err');
      const link = normLink({ id: r.id || editing || ('L' + Date.now()), url, purpose: linkForm.purpose, topic, nick: nick || nameOf(pf),
        level: linkForm.purpose === 0 ? linkForm.level : -1, subject: linkForm.purpose === 0 ? linkForm.subject : -1, at: Date.now() });
      if (editing) {
        state.links = state.links.map((x) => (x.id === editing ? Object.assign(link, { at: x.at }) : x));
        rememberPost('links', link);
      } else if (!r.pending) {
        state.links.unshift(link); rememberPost('links', link);
        const mine = store.get('ms_mylinks', []) || []; mine.unshift(link.id); store.set('ms_mylinks', mine.slice(0, 50));
      }
      if (!sheetMode) saveLocal();
      closeModal('linkFormModal');
      renderLinks(); renderDockSubs();
      if (!editing) earn('wish');
      toast(editing ? '✏️ 링크를 고쳤어요.' : (r.pending ? '올렸어요. 선생님이 확인하면 보여요.' : '🎁 링크를 나눔터에 올렸어요. 고마워요!'));
    } finally { $('linkSubmit').disabled = false; }
  }
  $('openLinkWrite').addEventListener('click', () => openLinkForm());
  $('linkCancel').addEventListener('click', () => closeModal('linkFormModal'));
  $('linkSubmit').addEventListener('click', submitLink);

  /* ===================== 생각 나눔터 ===================== */
  function openThoughts() { renderThoughts(); openModal('thoughtsModal'); if (sheetMode) refreshState(false); }
  function renderThoughts() {
    const list = $('thoughtList'); list.textContent = '';
    const myT = store.get('ms_mythoughts', []) || [];
    const repd = reported();
    if (!state.thoughts.length) list.appendChild(emptyEl('아직 나눈 생각이 없어요.<br>[＋ 생각 올리기]로 마음속 생각을 나눠 주세요.'));
    state.thoughts.forEach((tt) => {
      const c = el('div', 'tcard');
      const txt = el('div', 'tc-text'); txt.textContent = tt.text;
      c.appendChild(txt);
      if (tt.url) {
        const go = el('a', 'tc-link'); go.href = tt.url; go.target = '_blank'; go.rel = 'noopener noreferrer';
        go.textContent = '🔗 ' + hostOf(tt.url) + ' 열기 ↗';
        c.appendChild(go);
      }
      const foot = el('div', 'tc-foot');
      const who = el('span', 'tc-who'); who.textContent = '🙂 ' + (tt.nick || '숲 친구');
      foot.appendChild(who);
      const tools = el('div', 'lc-tools');
      if (tt.id && myT.indexOf(tt.id) >= 0) {
        const edit = el('button', 'lc-edit', '✏️ 수정'); edit.type = 'button';
        edit.addEventListener('click', () => openThoughtForm(tt)); tools.appendChild(edit);
      } else if (tt.id && sheetMode && !repd[tt.id]) {
        const flag = el('button', 'lc-flag', '🚩'); flag.type = 'button'; flag.title = '부적절한 글 알리기';
        flag.addEventListener('click', () => reportThought(tt, c)); tools.appendChild(flag);
      }
      foot.appendChild(tools);
      c.appendChild(foot);
      list.appendChild(c);
    });
    $('thoughtsCount').textContent = state.thoughts.length ? '함께 나눈 생각 ' + state.thoughts.length + '개' : '';
  }
  async function reportThought(tt) {
    const rep = reported(); rep[tt.id] = Date.now(); store.set('ms_reported', rep);
    state.thoughts = state.thoughts.filter((x) => x.id !== tt.id);
    renderThoughts(); renderDockSubs();
    toast('알려 줘서 고마워요. 세 명이 알리면 그 글은 가려져요.', 3200);
    try { await sheetPost({ type: 'thoughtreport', id: tt.id, sessionId: sid }); } catch (e) { /* */ }
  }
  let thoughtEditId = null;
  function openThoughtForm(tt) {
    thoughtEditId = tt && tt.id ? tt.id : null;
    $('thoughtInput').value = tt ? tt.text : '';
    $('thoughtUrl').value = tt ? (tt.url || '') : '';
    $('thoughtNick').value = tt ? (tt.nick || '') : (profile ? nameOf(profile) : '');
    $('thoughtCharCount').textContent = ($('thoughtInput').value.length) + ' / 160';
    $('thoughtMsg').textContent = ''; $('thoughtMsg').className = 'modal-msg';
    $('thoughtFormModal').querySelector('h2').textContent = thoughtEditId ? '생각 수정' : '생각 올리기';
    $('thoughtSubmit').textContent = thoughtEditId ? '수정하기' : '나누기';
    openModal('thoughtFormModal');
    setTimeout(() => $('thoughtInput').focus(), 60);
  }
  async function submitThought() {
    const text = $('thoughtInput').value.trim();
    const url = $('thoughtUrl').value.trim();
    const nick = $('thoughtNick').value.trim();
    const setMsg = (t, k) => { $('thoughtMsg').textContent = t; $('thoughtMsg').className = 'modal-msg ' + (k || ''); };
    if (!text) return setMsg('나누고 싶은 생각을 적어 주세요.', 'err');
    if (text.length > 160) return setMsg('160자 이내로 적어 주세요.', 'err');
    const chk = window.Filter ? window.Filter.check(text.slice(0, 100)) : { ok: true };
    if (!chk.ok && /따뜻한/.test(chk.reason)) return setMsg('고운 말로 다시 적어 주세요. 내 말은 나에게 돌아와요.', 'err');
    if (url && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(url)) return setMsg('링크는 http로 시작하는 올바른 주소만 넣어 주세요.', 'err');
    if (nick.length > 20) return setMsg('이름은 20자 이내로 적어 주세요.', 'err');
    if (nick) { const nc = window.Filter ? window.Filter.check(nick) : { ok: true }; if (!nc.ok) return setMsg('이름에 쓸 수 없는 말이 있어요.', 'err'); }
    const pf = profile || { a: 0, b: 0 };
    const editing = thoughtEditId;
    $('thoughtSubmit').disabled = true;
    try {
      let r;
      if (sheetMode) {
        try { r = await sheetPost({ type: editing ? 'thoughtedit' : 'thought', sessionId: sid, id: editing || undefined, content: text, url, na: pf.a, nb: pf.b, nick }); }
        catch (e) { r = { ok: false, reason: '연결이 원활하지 않아요. 잠시 뒤 다시 시도해 주세요.' }; }
      } else r = { ok: true, id: editing || ('T' + Date.now()) };
      if (!r || !r.ok) return setMsg(r && r.reason || '올리지 못했어요.', 'err');
      const th = normThought({ id: r.id || editing || ('T' + Date.now()), text, url, nick: nick || nameOf(pf), at: Date.now() });
      if (editing) {
        state.thoughts = state.thoughts.map((x) => (x.id === editing ? Object.assign(th, { at: x.at }) : x));
        rememberPost('thoughts', th);
      } else if (!r.pending) {
        state.thoughts.unshift(th); rememberPost('thoughts', th);
        const mine = store.get('ms_mythoughts', []) || []; mine.unshift(th.id); store.set('ms_mythoughts', mine.slice(0, 50));
      }
      if (!sheetMode) saveLocal();
      closeModal('thoughtFormModal');
      renderThoughts(); renderDockSubs();
      if (!editing) earn('wish');
      toast(editing ? '✏️ 생각을 고쳤어요.' : (r.pending ? '올렸어요. 선생님이 확인하면 보여요.' : '💬 생각을 나눔터에 올렸어요. 고마워요!'));
    } finally { $('thoughtSubmit').disabled = false; }
  }

  /* ===================== 마음 글밭 ===================== */
  const CALM = window.CALM || { POEMS: [], COMFORTS: [], GOODWORDS: [] };
  let readTab = 'poem', readIdx = 0;
  const readFavs = () => store.get('ms_readfav', []) || []; // ['poem:3', ...]
  function readItems(tab) {
    if (tab === 'poem') return CALM.POEMS.map((p, i) => ({ key: 'poem:' + i, title: p.t, body: p.b, by: '마음쉼터 동시' }));
    if (tab === 'comfort') return CALM.COMFORTS.map((t, i) => ({ key: 'comfort:' + i, title: '', body: t, by: '다독이는 말' }));
    if (tab === 'good') return CALM.GOODWORDS.map((g, i) => ({ key: 'good:' + i, title: '', body: g[0], by: g[1] }));
    // 담은 글
    const favs = readFavs(), out = [];
    favs.forEach((k) => {
      const [t, i] = k.split(':'); const n = +i;
      if (t === 'poem' && CALM.POEMS[n]) out.push({ key: k, title: CALM.POEMS[n].t, body: CALM.POEMS[n].b, by: '마음쉼터 동시' });
      else if (t === 'comfort' && CALM.COMFORTS[n]) out.push({ key: k, title: '', body: CALM.COMFORTS[n], by: '다독이는 말' });
      else if (t === 'good' && CALM.GOODWORDS[n]) out.push({ key: k, title: '', body: CALM.GOODWORDS[n][0], by: CALM.GOODWORDS[n][1] });
    });
    return out;
  }
  function openReading() {
    readTab = 'poem'; readIdx = randInt(Math.max(1, CALM.POEMS.length));
    document.querySelectorAll('.rtab').forEach((b) => b.classList.toggle('on', b.dataset.read === 'poem'));
    renderReading();
    openModal('readingModal');
  }
  function renderReading() {
    const items = readItems(readTab);
    const card = $('readCard');
    if (!items.length) {
      card.innerHTML = '<p class="read-empty">아직 담은 글이 없어요.<br>마음에 드는 글에서 🔖 를 눌러 담아 보세요.</p>';
      $('readFoot').textContent = ''; $('readFav').style.visibility = 'hidden';
      $('readPrev').disabled = $('readNext').disabled = true; $('readShuffle').style.visibility = 'hidden';
      return;
    }
    $('readFav').style.visibility = ''; $('readShuffle').style.visibility = '';
    readIdx = ((readIdx % items.length) + items.length) % items.length;
    const it = items[readIdx];
    const favd = readFavs().indexOf(it.key) >= 0;
    card.className = 'read-card ' + readTab;
    card.innerHTML = (it.title ? `<div class="read-title">${it.title}</div>` : '') +
      `<div class="read-body">${it.body.replace(/\n/g, '<br>')}</div>` +
      (it.by ? `<div class="read-by">— ${it.by}</div>` : '');
    $('readFoot').textContent = (readIdx + 1) + ' / ' + items.length;
    $('readFav').textContent = favd ? '🔖 담았어요' : '🔖 마음에 담기';
    $('readFav').classList.toggle('on', favd);
    $('readShuffle').style.visibility = items.length > 1 ? '' : 'hidden';
    $('readPrev').disabled = $('readNext').disabled = items.length <= 1;
  }
  document.querySelectorAll('.rtab').forEach((b) => b.addEventListener('click', () => {
    readTab = b.dataset.read; readIdx = 0;
    document.querySelectorAll('.rtab').forEach((x) => x.classList.toggle('on', x === b));
    renderReading();
  }));
  $('readPrev').addEventListener('click', () => { readIdx--; renderReading(); });
  $('readNext').addEventListener('click', () => { readIdx++; renderReading(); });
  $('readShuffle').addEventListener('click', () => { const n = readItems(readTab).length; if (n > 1) { let r; do { r = randInt(n); } while (r === readIdx); readIdx = r; } renderReading(); Sound.tok(); });
  $('readFav').addEventListener('click', () => {
    const items = readItems(readTab); if (!items.length) return;
    const key = items[readIdx].key; let favs = readFavs();
    if (favs.indexOf(key) >= 0) favs = favs.filter((k) => k !== key);
    else { favs.push(key); Sound.chime(true); }
    store.set('ms_readfav', favs.slice(-60));
    renderReading();
  });

  /* ===================== 계절 ===================== */
  const SEASONS = [
    { id: 'winter', name: '겨울', ico: '❄️', flake: ['❄', '❅', '•'] },
    { id: 'spring', name: '봄', ico: '🌸', flake: ['🌸', '❀', '·'] },
    { id: 'summer', name: '여름', ico: '🌿', flake: ['✦', '·'] },
    { id: 'autumn', name: '가을', ico: '🍂', flake: ['🍂', '🍁', '·'] },
  ];
  let season = store.get('ms_season', 'winter') || 'winter';
  function buildWeather() {
    const snow = $('snow'); snow.textContent = '';
    const s = SEASONS.find((x) => x.id === season) || SEASONS[0];
    if (season === 'summer') return; // 여름은 깨끗한 하늘
    const n = season === 'winter' ? 46 : 30;
    for (let i = 0; i < n; i++) {
      const g = s.flake[randInt(s.flake.length)];
      const f = el('div', 'flake' + (g.length > 1 ? ' big-glyph' : ''), g);
      f.style.left = rand(0, 100) + '%';
      f.style.fontSize = (g.length > 1 ? rand(11, 20) : rand(8, 16)).toFixed(0) + 'px';
      f.style.setProperty('--sdur', rand(season === 'winter' ? 7 : 9, season === 'winter' ? 16 : 20).toFixed(1) + 's');
      f.style.setProperty('--sdrift', rand(-40, 40).toFixed(0) + 'px');
      f.style.animationDelay = (-rand(0, 18)).toFixed(1) + 's';
      f.style.opacity = rand(0.45, 0.95).toFixed(2);
      snow.appendChild(f);
    }
  }
  function applySeason(id, init) {
    const wasWinter = season === 'winter';
    season = id; store.set('ms_season', id);
    SEASONS.forEach((s) => document.body.classList.remove('se-' + s.id));
    document.body.classList.add('se-' + id);
    document.body.classList.toggle('xmas', id === 'winter');
    buildWeather();
    $('seasonBtn').textContent = (SEASONS.find((s) => s.id === id) || SEASONS[0]).ico;
    if (id === 'winter') { if (!wasWinter || init || timeIdx < 0) { timeAuto = false; applyTime(1); } } // 겨울은 밝은 크리스마스 축제 (밤도 고를 수 있어요)
    else if (wasWinter) { timeAuto = true; applyTime(autoTime()); }
  }
  function openSeason() {
    const grid = $('seasonGrid'); grid.textContent = '';
    SEASONS.forEach((s) => {
      const b = el('button', 'season-opt' + (s.id === season ? ' on' : ''), `<span class="so-ico">${s.ico}</span><span class="so-name">${s.name}</span>`);
      b.type = 'button';
      b.addEventListener('click', () => { applySeason(s.id); openSeason(); });
      grid.appendChild(b);
    });
    const winter = season === 'winter';
    $('timeSection').style.display = '';
    $('winterNote').hidden = !winter;
    {
      const tg = $('timeGrid'); tg.textContent = '';
      TIMES.forEach((t, i) => {
        const b = el('button', 'season-opt' + (i === timeIdx && !timeAuto ? ' on' : ''), `<span class="so-ico">${t[1]}</span><span class="so-name">${t[2]}</span>`);
        b.type = 'button';
        b.addEventListener('click', () => { timeAuto = false; applyTime(i); openSeason(); });
        tg.appendChild(b);
      });
      $('timeAutoBtn').classList.toggle('on', timeAuto);
    }
    openModal('seasonModal');
  }
  $('seasonBtn').addEventListener('click', (e) => { e.currentTarget.blur(); openSeason(); });
  $('timeAutoBtn').addEventListener('click', () => { timeAuto = true; applyTime(autoTime()); openSeason(); });

  /* ===================== 마음 날씨 연못 ===================== */
  const MOODS = [
    { ico: '☀️', name: '맑음', msg: '햇살 같은 마음이네요. 무엇 덕분인지 꽃밭에 씨앗으로 심어 두면, 나중에 다시 꺼내 볼 수 있어요.', go: ['plant', '좋은 순간 꽃으로 심기'] },
    { ico: '⛅', name: '구름 조금', msg: '괜찮은데 조금 마음 쓰이는 일이 있나 봐요. 숨 쉬는 나무에서 숨을 세 번 골라 봐요.', go: ['tree', '숨 고르러 가기'] },
    { ico: '🌧️', name: '비', msg: '마음에 비가 오는 날도 있어요. 걱정을 나뭇잎에 실어 흘려보내 볼까요?', go: ['letgo', '걱정 흘려보내기'] },
    { ico: '⛈️', name: '천둥', msg: '많이 속상하거나 화가 난 것 같아요. 빗소리 정자에서 잠시 쉬어 가요. 마음이 계속 무거우면 믿을 수 있는 어른이나 선생님께 꼭 이야기해요.', go: ['rain', '빗소리 들으러 가기'] },
    { ico: '🌈', name: '무지개', msg: '힘든 일 뒤에 좋은 일이 왔나 봐요! 그 마음을 등불로 띄워 볼까요?', go: ['hope', '등불 띄우기'] },
    { ico: '🌫️', name: '안개', msg: '내 마음이 잘 안 보이는 날이에요. 구슬을 한 알씩 넘기며 천천히 살펴봐요.', go: ['spring', '구슬 넘기러 가기'] },
  ];
  const moodPicked = () => { const m = store.get('ms_mood', null); return m && m.day === today() ? m.m : null; };
  (function buildMoods() {
    const g = $('moodGrid');
    MOODS.forEach((m, i) => {
      const b = el('button', 'mood', `<span>${m.ico}</span><b>${m.name}</b>`);
      b.type = 'button';
      b.addEventListener('click', () => pickMood(i));
      g.appendChild(b);
    });
  })();
  // 마음에 이름을 붙이면(정서 명명) 마음이 조금 가라앉아요. 고른 낱말은 이 기기에만 남아요.
  const FEELS = [
    ['기뻐요', '신나요', '뿌듯해요', '고마워요', '편안해요'],
    ['신경 쓰여요', '조금 걱정돼요', '긴장돼요', '심심해요', '피곤해요'],
    ['슬퍼요', '서운해요', '외로워요', '실망했어요', '그리워요'],
    ['화나요', '억울해요', '짜증나요', '답답해요', '무서워요'],
    ['안심돼요', '다행이에요', '용기 나요', '희망차요', '설레요'],
    ['헷갈려요', '멍해요', '지쳤어요', '걱정돼요', '잘 모르겠어요'],
  ];
  const FEEL_REPLY = [
    '그 마음을 오래 간직해 봐요. 무엇 덕분인지 떠올려 보면 기쁨이 더 커져요.',
    '그럴 수 있어요. 작은 걱정도 이름을 붙이면 조금 가벼워져요.',
    '그렇게 느끼는 건 자연스러운 일이에요. 지금 마음 그대로 괜찮아요.',
    '그렇게 느낄 만한 일이 있었나 봐요. 마음이 큰 소리를 낼 때는 먼저 숨을 천천히 골라요.',
    '힘든 시간을 잘 지나왔네요. 그 마음을 스스로에게 칭찬해 줘요.',
    '마음이 잘 안 보이는 날도 있어요. 이름을 붙이려고 한 것만으로도 잘했어요.',
  ];
  const DAY_NAMES = L(['일', '월', '화', '수', '목', '금', '토'], ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  function moodLog() { const l = store.get('ms_moodlog', {}); return l && typeof l === 'object' ? l : {}; }
  function saveMoodLog(patch) {
    const l = moodLog(), d = today();
    l[d] = Object.assign({}, l[d] || {}, patch);
    const keys = Object.keys(l).sort();
    while (keys.length > 30) delete l[keys.shift()];
    store.set('ms_moodlog', l);
  }
  function dayKey(offset) { const t = new Date(); t.setDate(t.getDate() - offset); return { key: ymd(t), dow: t.getDay() }; }
  function renderMoodWeek() {
    const box = $('moodWeek'), l = moodLog(); box.textContent = '';
    for (let i = 6; i >= 0; i--) {
      const { key, dow } = dayKey(i), e = l[key];
      const cell = el('div', 'mw-day' + (i === 0 ? ' today' : ''));
      const m = e && Number.isInteger(e.m) ? MOODS[clamp(e.m, 0, MOODS.length - 1)] : null;
      cell.innerHTML = `<span class="mw-ico">${m ? m.ico : '·'}</span><span class="mw-dow">${i === 0 ? L('오늘', 'Today') : DAY_NAMES[dow]}</span>`;
      if (m) cell.title = m.name + (e.f && e.f.length ? ' — ' + e.f.join(', ') : '');
      box.appendChild(cell);
    }
  }
  function renderFeelChips(i) {
    const box = $('moodChips'); box.textContent = '';
    const picked = (moodLog()[today()] || {}).f || [];
    FEELS[i].forEach((f) => {
      const b = el('button', 'mf-chip' + (picked.includes(f) ? ' on' : ''), f); b.type = 'button';
      b.addEventListener('click', () => pickFeel(f));
      box.appendChild(b);
    });
    $('moodFeel').hidden = false;
  }
  function pickFeel(f) {
    const e = moodLog()[today()] || {};
    if (!Number.isInteger(e.m)) return;
    let picked = Array.isArray(e.f) ? e.f.slice() : [];
    if (picked.includes(f)) picked = picked.filter((x) => x !== f);
    else { picked.push(f); if (picked.length > 3) picked.shift(); }
    saveMoodLog({ f: picked });
    Sound.tok();
    renderFeelChips(e.m); showMoodAnswer(e.m); renderMoodWeek();
  }
  function openPond() {
    const p = moodPicked();
    $('moodGrid').querySelectorAll('.mood').forEach((b, i) => b.classList.toggle('on', i === p));
    if (p !== null) { renderFeelChips(p); showMoodAnswer(p); } else { $('moodAnswer').hidden = true; $('moodFeel').hidden = true; }
    renderMoodWeek(); renderMoodToday();
    openModal('pondModal');
  }
  function showMoodAnswer(i) {
    const m = MOODS[i], box = $('moodAnswer');
    const feels = ((moodLog()[today()] || {}).f || []);
    box.innerHTML = '';
    if (feels.length) {
      const v = el('p', 'mood-valid');
      v.textContent = '‘' + feels.join('’, ‘') + '’ — 그런 마음이 드는구나. ' + FEEL_REPLY[i];
      box.appendChild(v);
    }
    const p = el('p'); p.textContent = m.ico + ' ' + m.msg; box.appendChild(p);
    if (m.go) {
      const b = el('button', 'btn-primary go', m.go[1]); b.type = 'button';
      b.addEventListener('click', () => {
        closeModal('pondModal');
        const g = m.go[0];
        if (g === 'plant') { openGarden('mine', { plant: true, kind: 1 }); return; }
        if (g === 'letgo' || g === 'hope') { renderBoard(); openModal('boardModal'); openWrite(g === 'letgo' ? KIND_LETGO : KIND_HOPE); }
        else warpTo(g);
      });
      box.appendChild(b);
    }
    box.hidden = false;
  }
  async function pickMood(i) {
    const prev = moodPicked();
    $('moodGrid').querySelectorAll('.mood').forEach((b, j) => b.classList.toggle('on', j === i));
    const old = moodLog()[today()] || {};
    saveMoodLog({ m: i, f: old.m === i ? (old.f || []) : [] });
    renderFeelChips(i); showMoodAnswer(i); renderMoodWeek();
    Sound.tok();
    if (prev !== null) { store.set('ms_mood', { day: today(), m: i }); renderDockSubs(); return; } // 집계는 하루 한 번만
    store.set('ms_mood', { day: today(), m: i });
    state.mood[i] = (state.mood[i] || 0) + 1;
    earn('mood'); renderMoodToday(); renderDockSubs();
    if (!sheetMode) { saveLocal(); return; }
    try { const r = await sheetPost({ type: 'mood', sessionId: sid, m: i }); if (r && r.ok && Array.isArray(r.mood)) { state.mood = r.mood; renderMoodToday(); } } catch (e) { /* */ }
  }
  function renderMoodToday() {
    const total = state.mood.reduce((a, b) => a + b, 0);
    const box = $('moodToday');
    if (!total) { box.textContent = '오늘 처음으로 마음 날씨를 남겨 볼까요?'; return; }
    box.innerHTML = '오늘 숲에 모인 마음 날씨 (' + total + '명)<br>' + MOODS.map((m, i) => `<span class="mt">${m.ico} ${state.mood[i] || 0}</span>`).join('');
  }

  /* ===================== 고요한 산사 ===================== */
  const tp = { tab: 'tap', ang: Math.PI / 2, roundStart: Math.PI / 2, holding: false, raf: 0, last: 0, held: 0, lastStep: 0,
    gongBusy: false, gongTimers: [], idx: -1 };
  const TAP_ROUND_MS = 15000;
  function tapToday() { const t = store.get('ms_tap', null); return t && t.day === today() ? t.n | 0 : 0; }
  function gongToday() { const t = store.get('ms_gong', null); return t && t.day === today() ? t.n | 0 : 0; }
  function renderTapCount() { $('tapCount').textContent = '오늘 ' + tapToday() + '바퀴 · 한 바퀴마다 🪙1'; }
  function renderGongCount() { const n = gongToday(); $('gongCount').textContent = (n ? '오늘 ' + n + '번 들었어요 · ' : '') + '끝까지 들으면 🪙1'; }
  function placeWalker() {
    const st = $('tapStage'), w = $('tapWalker');
    const W2 = st.clientWidth, H2 = st.clientHeight;
    const s = Math.sin(tp.ang), c = Math.cos(tp.ang);
    const x = W2 / 2 + W2 * 0.36 * c, y = H2 * 0.80 + H2 * 0.09 * s;
    const sc = 0.82 + 0.22 * (s + 1) / 2;
    const dir = -Math.sin(tp.ang) < 0 ? -1 : 1; // 움직이는 쪽을 바라봐요
    w.style.left = x.toFixed(1) + 'px'; w.style.top = y.toFixed(1) + 'px';
    w.style.zIndex = s > 0 ? '4' : '1';
    w.style.transform = `translate(-50%,-100%) scale(${(sc * dir).toFixed(3)},${sc.toFixed(3)})`;
    return { x, y };
  }
  function dropStep(x, y) {
    const f = el('span', 'tap-step'); f.style.left = x.toFixed(0) + 'px'; f.style.top = y.toFixed(0) + 'px';
    $('tapTrail').appendChild(f); setTimeout(() => f.remove(), 3200);
  }
  function tapLoop(now) {
    tp.raf = 0;
    if ($('templeModal').hidden || tp.tab !== 'tap') return;
    const dt = Math.min(120, now - (tp.last || now)); tp.last = now;
    if (tp.holding) {
      tp.held += dt;
      tp.ang += dt / TAP_ROUND_MS * Math.PI * 2;
      const done = (tp.ang - tp.roundStart) / (Math.PI * 2);
      $('tapFill').style.width = (Math.min(1, done) * 100).toFixed(1) + '%';
      const phase = Math.floor(tp.held / 3500) % 2;
      $('tapBreath').textContent = phase ? '내쉬며… 한 걸음' : '들이쉬며… 한 걸음';
      const pos = placeWalker();
      if (tp.ang - tp.lastStep > 0.32) { tp.lastStep = tp.ang; dropStep(pos.x, pos.y); }
      $('tapWalker').classList.add('walking');
      if (done >= 1) finishRound();
    } else {
      $('tapWalker').classList.remove('walking');
      placeWalker();
    }
    tp.raf = requestAnimationFrame(tapLoop);
  }
  function finishRound() {
    tp.roundStart = tp.ang; $('tapFill').style.width = '0%';
    const n = tapToday() + 1; store.set('ms_tap', { day: today(), n });
    const words = (window.CALM && CALM.TAP_WORDS) || ['한 걸음, 한 숨.'];
    const w = $('tapWord'); w.classList.remove('show'); void w.offsetWidth;
    w.textContent = '🗼 ' + n + '바퀴 — ' + words[(n - 1) % words.length]; w.classList.add('show');
    Sound.chime(true); earn('tap'); renderTapCount(); renderDockSubs();
  }
  function setHold(on) {
    if (tp.holding === on) return;
    tp.holding = on;
    $('tapHold').classList.toggle('on', on);
    if (!on) $('tapBreath').textContent = '잠시 멈췄어요. 다시 꾹 누르면 이어서 걸어요';
    else { tp.last = performance.now(); if (!tp.raf) tp.raf = requestAnimationFrame(tapLoop); }
  }
  (function bindTap() {
    const b = $('tapHold');
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* */ } setHold(true); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => b.addEventListener(ev, () => setHold(false)));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setHold(true); } });
    b.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') setHold(false); });
  })();

  function gongReset() {
    tp.gongTimers.forEach(clearTimeout); tp.gongTimers = []; tp.gongBusy = false;
    $('gongBtn').disabled = false; $('gongArt').classList.remove('strike');
    const bar = $('gongBar'); bar.style.transition = 'none'; bar.style.width = '0%';
    $('gongRipples').textContent = '';
  }
  function strikeGong() {
    if (tp.gongBusy) return;
    gongReset(); tp.gongBusy = true; $('gongBtn').disabled = true;
    Sound.gong();
    const art = $('gongArt'); void art.offsetWidth; art.classList.add('strike');
    const rp = $('gongRipples');
    for (let i = 0; i < 4; i++) { const r = el('span', 'g-ring'); r.style.animationDelay = (i * 1.4) + 's'; rp.appendChild(r); }
    const bar = $('gongBar'); bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth;
    bar.style.transition = 'width 9.4s linear'; bar.style.width = '0%';
    const w = $('gongWord');
    const seq = [[0, '데에엥—'], [1800, '소리가 숲 너머로 퍼져 나가요…'], [4600, '점점 작아져요. 끝까지 귀 기울여 봐요.'], [7600, '아주 작은 소리까지…']];
    seq.forEach(([ms, txt]) => tp.gongTimers.push(setTimeout(() => { w.textContent = txt; }, ms)));
    tp.gongTimers.push(setTimeout(() => {
      w.textContent = '소리가 다 사라졌어요. 마음도 조금 고요해졌나요?';
      store.set('ms_gong', { day: today(), n: gongToday() + 1 });
      earn('gong'); renderGongCount();
      tp.gongBusy = false; $('gongBtn').disabled = false; art.classList.remove('strike'); rp.textContent = '';
    }, 9600));
  }
  $('gongBtn').addEventListener('click', strikeGong);

  function templeList() { return (window.CALM && CALM.TEMPLES) || []; }
  function renderTempleCard() {
    const list = templeList(); if (!list.length) return;
    if (tp.idx < 0) { const d = new Date(), start = new Date(d.getFullYear(), 0, 0); tp.idx = Math.floor((d - start) / 864e5) % list.length; }
    const t = list[(tp.idx % list.length + list.length) % list.length];
    $('tcScene').innerHTML = A.templeScene(t.scene);
    $('tcName').textContent = t.name; $('tcRegion').textContent = t.region;
    const tag = $('tcTag'); tag.textContent = t.tag; tag.hidden = !t.tag;
    $('tcText').textContent = t.text; $('tcBreath').textContent = '🍃 ' + t.breath;
    $('tcMap').href = t.map || ('https://map.naver.com/p/search/' + encodeURIComponent(t.region.split(' ')[0] + ' ' + t.name));
    $('tcCount').textContent = ((tp.idx % list.length + list.length) % list.length + 1) + ' / ' + list.length + ' · 날마다 다른 산사가 찾아와요';
  }
  $('tcPrev').addEventListener('click', () => { tp.idx--; renderTempleCard(); Sound.tok(); });
  $('tcNext').addEventListener('click', () => { tp.idx++; renderTempleCard(); Sound.tok(); });

  function setTempleTab(t) {
    tp.tab = t;
    document.querySelectorAll('#templeTabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
    $('tpTap').hidden = t !== 'tap'; $('tpGong').hidden = t !== 'gong'; $('tpToday').hidden = t !== 'today';
    if (t !== 'tap') setHold(false);
    if (t === 'tap') { tp.last = 0; if (!tp.raf) tp.raf = requestAnimationFrame(tapLoop); }
    if (t === 'today') renderTempleCard();
    if (t === 'gong') renderGongCount();
  }
  document.querySelectorAll('#templeTabs button').forEach((b) => b.addEventListener('click', () => setTempleTab(b.dataset.t)));
  function openTemple() {
    if (!$('tapPagoda').innerHTML) $('tapPagoda').innerHTML = A.PAGODA;
    if (!$('gongArt').innerHTML) $('gongArt').innerHTML = A.GONG;
    $('tapWalker').innerHTML = A.person(look());
    renderTapCount(); renderGongCount();
    openModal('templeModal');
    setTempleTab(tp.tab);
  }
  function stopTemple() {
    setHold(false);
    if (tp.raf) cancelAnimationFrame(tp.raf); tp.raf = 0;
    gongReset();
    $('gongWord').textContent = '종을 한 번 울리고, 소리가 다 사라질 때까지 귀 기울여 보세요.';
  }

  /* ===================== 빗소리 정자 ===================== */
  let rainKind = 'rain', rainMin = 1, rainTimer = null, rainLeft = 0;
  document.querySelectorAll('#rainSound button').forEach((b) => b.addEventListener('click', () => {
    rainKind = b.dataset.s;
    document.querySelectorAll('#rainSound button').forEach((x) => x.classList.toggle('on', x === b));
    $('rainWindow').className = 'rain-window ' + (rainKind === 'rain' ? '' : rainKind);
    if (rainTimer) { Sound.ambient(rainKind); $('rainPrompt').textContent = rainPrompts()[rainPi % RAIN_PROMPTS.length]; }
  }));
  document.querySelectorAll('#rainLen button').forEach((b) => b.addEventListener('click', () => {
    if (rainTimer) return;
    rainMin = Number(b.dataset.m);
    document.querySelectorAll('#rainLen button').forEach((x) => x.classList.toggle('on', x === b));
    $('rainTime').textContent = rainMin + ':00';
  }));
  const fmt = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const RAIN_PROMPTS = ['빗소리에 가만히 귀 기울여요', '들숨 … 날숨 … 천천히', '어깨에 힘을 스르르 풀어요', '지금 이 소리에만 머물러 봐요', '떠오르는 생각은 구름처럼 흘려보내요', '창에 맺힌 물방울을 바라봐요'];
  // 고른 소리에 맞춰 첫 말과 끝 말을 바꿔요 (숲·파도는 '창밖 보기')
  const RAIN_FIRST = { stream: '시냇물 소리에 가만히 귀 기울여요', fire: '모닥불 소리에 가만히 귀 기울여요', forest: '바람과 새소리에 가만히 귀 기울여요', waves: '파도가 밀려오고 물러가는 소리를 들어요' };
  const RAIN_LAST = { stream: '흘러가는 물결을 바라봐요', fire: '따뜻한 불빛을 바라봐요', forest: '창밖 초록 나뭇잎이 흔들리는 걸 바라봐요', waves: '파도에 맞춰 들이쉬고, 내쉬어요' };
  const rainPrompts = () => { const a = RAIN_PROMPTS.slice(); if (RAIN_FIRST[rainKind]) a[0] = RAIN_FIRST[rainKind]; if (RAIN_LAST[rainKind]) a[a.length - 1] = RAIN_LAST[rainKind]; return a; };
  let rainPromptTimer = null, rainPi = 0;
  function rainMinutes() { const m = store.get('ms_rainmin', null); return (m && m.day === today()) ? (m.n | 0) : 0; }
  function addRainMinutes(n) { store.set('ms_rainmin', { day: today(), n: rainMinutes() + n }); }
  function showRainRest() { const n = rainMinutes(); $('rainRest').textContent = n ? '오늘 ' + n + '분 쉬었어요 · 끝까지 쉬면 🪙2' : '끝까지 쉬면 🪙2'; }
  // 창을 두드리면 물결이 퍼지고 맑은 소리가 나요
  function rainRipple(x, y) {
    const box = $('rainRipples'); if (!box) return;
    const r = el('span', 'rip'); r.style.left = x + '%'; r.style.top = y + '%';
    box.appendChild(r); setTimeout(() => r.remove(), 1100);
    Sound.drip();
  }
  $('rainWindow').addEventListener('pointerdown', (e) => {
    const b = $('rainWindow').getBoundingClientRect();
    rainRipple(((e.clientX - b.left) / b.width * 100).toFixed(1), ((e.clientY - b.top) / b.height * 100).toFixed(1));
  });
  $('rainStart').addEventListener('click', () => {
    if (rainTimer) { stopRain(false); return; }
    rainLeft = rainMin * 60;
    $('rainTime').textContent = fmt(rainLeft);
    $('rainStart').textContent = '그만 쉬기';
    $('rainWindow').classList.add('resting');
    rainPi = 0; $('rainPrompt').textContent = rainPrompts()[0]; $('rainPrompt').classList.add('show');
    clearInterval(rainPromptTimer);
    rainPromptTimer = setInterval(() => {
      rainPi = (rainPi + 1) % RAIN_PROMPTS.length;
      const el2 = $('rainPrompt'); el2.classList.remove('show'); void el2.offsetWidth;
      el2.textContent = rainPrompts()[rainPi]; el2.classList.add('show');
    }, 11000);
    Sound.ambient(rainKind);
    rainTimer = setInterval(() => {
      rainLeft--;
      $('rainTime').textContent = fmt(Math.max(0, rainLeft));
      if (rainLeft <= 0) stopRain(true);
    }, 1000);
  });
  function stopRain(done) {
    if (!rainTimer) return;
    clearInterval(rainTimer); rainTimer = null;
    clearInterval(rainPromptTimer); rainPromptTimer = null;
    Sound.stopAmbient();
    $('rainStart').textContent = '쉬기 시작';
    $('rainTime').textContent = rainMin + ':00';
    $('rainWindow').classList.remove('resting');
    $('rainPrompt').classList.remove('show');
    if (done) { addRainMinutes(rainMin); showRainRest(); Sound.chime(true, true); earn('rain'); toast('잘 쉬었어요. 마음이 조금 촉촉해졌나요? ☔', 3600); }
  }

  /* ===================== 마음 동전 보기 ===================== */
  function openWallet() {
    rollDay(); renderCoins();
    const list = $('earnList'); list.textContent = '';
    Object.keys(EARN).forEach((k) => {
      const e = EARN[k], got = wallet.earn[k] || 0;
      const row = el('div', 'earn', `<span class="e-ico">${e.ico}</span><span class="e-name">${e.name}</span><span class="e-bar"><i style="width:${Math.round(got / e.max * 100)}%"></i></span><span class="e-val">${got}/${e.max}</span>`);
      list.appendChild(row);
    });
    openModal('walletModal');
  }

  /* ===================== 명언 계단 ===================== */
  // 무한 계단: 108칸마다 하늘이 바뀌고, 끝없이 이어져요
  const SEG = 108, SDX = 50, SDY = 46;
  const sg = { dirs: [0], cols: [0], cur: 0, busy: false, miss: 0, level: 0, built: -1 };
  const STAIR_PALETTES = [
    { name: '새벽에서 아침', P: [[[43, 59, 102], [106, 127, 168], [184, 198, 217]], [[247, 170, 160], [252, 206, 170], [255, 232, 200]], [[134, 196, 238], [190, 226, 247], [240, 248, 236]]] },
    { name: '깊은 숲', P: [[[28, 50, 44], [52, 92, 74], [120, 160, 120]], [[70, 120, 90], [120, 170, 120], [190, 214, 170]], [[150, 196, 150], [200, 224, 180], [236, 245, 220]]] },
    { name: '노을', P: [[[60, 40, 70], [150, 80, 100], [230, 150, 120]], [[200, 90, 90], [240, 150, 110], [255, 200, 150]], [[250, 180, 120], [255, 214, 170], [255, 240, 210]]] },
    { name: '별이 뜨는 밤', P: [[[12, 16, 40], [28, 34, 70], [60, 70, 120]], [[20, 24, 56], [44, 52, 96], [90, 100, 150]], [[40, 48, 90], [80, 92, 140], [150, 160, 200]]] },
    { name: '푸른 바다', P: [[[10, 40, 70], [20, 80, 120], [90, 160, 190]], [[30, 90, 130], [70, 140, 180], [150, 200, 220]], [[120, 180, 210], [180, 220, 235], [225, 245, 250]]] },
    { name: '은하수', P: [[[20, 12, 46], [60, 36, 100], [120, 80, 170]], [[46, 30, 90], [100, 70, 150], [170, 130, 210]], [[120, 90, 180], [180, 150, 220], [225, 210, 245]]] },
  ];
  const stairLevel = (i) => Math.floor(i / SEG);
  function applyStairSky() {
    sg.level = stairLevel(sg.cur);
    const t = STAIR_PALETTES[sg.level % STAIR_PALETTES.length];
    const fl = $('sgFloor'); if (fl) fl.textContent = (sg.level + 1) + '층 · ' + t.name;
    stairSky(sg.cur);
  }
  const quoteBook = () => store.get('ms_quotes', []) || [];
  function extendStairs(upto) {
    const box = $('sgSteps');
    for (let i = sg.built + 1; i <= upto; i++) {
      if (i > 0 && sg.dirs.length <= i) {
        const prev = sg.cols[i - 1];
        let d = Math.random() < (sg.dirs[i - 1] ? 0.62 : 0.5) ? (sg.dirs[i - 1] || 1) : -(sg.dirs[i - 1] || 1);
        if (Math.abs(prev + d) > 3) d = -d;
        sg.dirs.push(d); sg.cols.push(prev + d);
      }
      const ten = i % 10 === 0 && i > 0, segEnd = i % SEG === 0 && i > 0;
      const st = el('div', 'sg-step' + (ten ? ' ten' : '') + (segEnd ? ' goal' : ''));
      st.dataset.i = i;
      st.style.left = (sg.cols[i] * SDX) + 'px'; st.style.top = (-i * SDY) + 'px';
      if (ten) st.dataset.n = String(i);
      box.appendChild(st);
      if (ten) {
        [-1, 1].forEach((side) => {
          const l = el('div', 'sg-lantern'); l.dataset.i = i;
          l.style.left = (sg.cols[i] * SDX + side * 62) + 'px'; l.style.top = (-i * SDY) + 'px';
          box.appendChild(l);
        });
      }
      if (i % 7 === 3) {
        const c = el('div', 'sg-cloud'); c.dataset.i = i;
        c.style.width = rand(70, 160) + 'px'; c.style.left = (rand(-1, 1) * 420) + 'px'; c.style.top = (-(i + rand(0, 6)) * SDY) + 'px';
        box.insertBefore(c, box.firstChild);
      }
    }
    sg.built = Math.max(sg.built, upto);
  }
  // 아래로 멀어진 계단은 치워서 화면이 가볍게
  function pruneStairs() {
    const low = sg.cur - 160;
    if (low <= 0) return;
    $('sgSteps').querySelectorAll('[data-i]').forEach((n) => { if (+n.dataset.i < low) n.remove(); });
  }
  function buildStairs() {
    sg.dirs = [0]; sg.cols = [0]; sg.built = -1;
    $('sgSteps').textContent = '';
    extendStairs(SEG + 40);
  }
  function stairSky(i) {
    const t = (i % SEG) / SEG;
    const mix = (a, b, k) => a.map((v, j) => Math.round(v + (b[j] - v) * k));
    const P = STAIR_PALETTES[stairLevel(i) % STAIR_PALETTES.length].P;
    const seg = t < 0.5 ? 0 : 1, k = t < 0.5 ? t / 0.5 : (t - 0.5) / 0.5;
    const c = [0, 1, 2].map((j) => mix(P[seg][j], P[seg + 1][j], k));
    $('sgSky').style.background = `linear-gradient(180deg, rgb(${c[0]}) 0%, rgb(${c[1]}) 60%, rgb(${c[2]}) 100%)`;
    $('sgSky').style.setProperty('--stars', String(Math.max(0, 0.9 - t * 2)));
  }
  function stairCamera() {
    const i = sg.cur;
    const x = sg.cols[i] * SDX, y = -i * SDY;
    $('sgWorld').style.transform = `translate(${(vw / 2 - x).toFixed(0)}px, ${(vh * 0.64 - y).toFixed(0)}px)`;
    const meEl = $('sgMe');
    meEl.style.left = x + 'px'; meEl.style.top = (y + 4) + 'px';
    $('sgStep').textContent = i;
    $('sgBar').style.width = ((i % SEG) / SEG * 100) + '%';
    $('sgSteps').querySelectorAll('.sg-step').forEach((s) => s.classList.toggle('passed', +s.dataset.i < i));
    const best = $('sgBest'); if (best) best.textContent = L('최고 ', 'Best ', '上懸 ') + Math.max(i, store.get('ms_stair_best', 0) || 0);
    stairSky(i);
  }
  function openStair() {
    buildStairs();
    sg.cur = 0; sg.busy = false; sg.miss = 0; sg.level = 0;
    $('sgMe').innerHTML = `<div class="flipper">${A.person(look())}</div>`;
    $('sgBookN').textContent = quoteBook().length;
    $('sgQuote').hidden = true; $('sgDone').hidden = true;
    applyStairSky();
    $('sgTip').textContent = isTouch ? '다음 계단이 있는 쪽 버튼을 눌러요' : '← → 방향키로 다음 계단이 있는 쪽을 눌러요';
    $('stairGame').hidden = false;
    stairCamera();
  }
  function exitStair() {
    $('stairGame').hidden = true;
    me.zone = ''; setZoneIcon(me.el, '');
    renderDockSubs();
  }
  function climb(dir) {
    if (sg.busy || $('stairGame').hidden) return;
    const btn = dir < 0 ? $('sgLeft') : $('sgRight');
    btn.classList.add('press'); setTimeout(() => btn.classList.remove('press'), 120);
    const meEl = $('sgMe');
    if (sg.cur + 40 > sg.built) extendStairs(sg.built + SEG);
    if (sg.dirs[sg.cur + 1] !== dir) { fallStair(); return; }
    sg.cur++;
    meEl.querySelector('.flipper').style.transform = dir < 0 ? 'scaleX(-1)' : '';
    meEl.classList.remove('step'); void meEl.offsetWidth; meEl.classList.add('step');
    Sound.step(sg.cur);
    if (sg.cur % 20 === 0) pruneStairs();
    stairCamera();
    if (sg.cur > (store.get('ms_stair_best', 0) || 0)) store.set('ms_stair_best', sg.cur);
    if (sg.cur % SEG === 0) stairMilestone();
    if (sg.cur % 10 === 0) { setTimeout(() => showQuote(sg.cur), sg.cur % SEG === 0 ? 900 : 260); }
    else if (sg.cur % 10 === 7) $('sgTip').textContent = '조금만 더 가면 말 한마디가 기다려요';
    else if (sg.cur % 10 === 1) $('sgTip').textContent = '좋아요, 한 칸씩 천천히';
  }
  // 108칸마다: 새 하늘이 열리고 선물을 받지만, 계단은 계속 이어져요
  function stairMilestone() {
    const add = earn('stairDone');
    applyStairSky();
    const n = sg.cur / SEG;
    toast('🎉 ' + L(n + '번째 108계단을 지났어요! 새 하늘이 열렸어요. 계속 올라가요', 'You passed 108 stairs ×' + n + '! A new sky opened — keep climbing', '第 ' + n + ' 擺蹈過 108 坎！新的天開矣，繼續蹈') + (add ? ' · 🪙' + add : ''), 3600);
    Sound.chime(); sparkle();
  }
  // 발을 헛디디면 아래 쉼 지점(10칸 단위)까지 미끄러져 떨어져요
  function fallStair() {
    if (sg.busy) return;
    sg.busy = true; sg.miss++;
    const meEl = $('sgMe');
    const checkpoint = Math.floor((sg.cur - 1) / 10) * 10; // 방금 밟은 칸 아래 쉼터
    const target = Math.max(0, checkpoint);
    const dropped = sg.cur - target;
    meEl.classList.add('falling');
    Sound.tok();
    $('sgTip').textContent = dropped > 1 ? '앗, 미끄러졌어요. 괜찮아요, 다시 천천히 올라가요' : '앗, 반대쪽이에요. 괜찮아요, 천천히 다시!';
    setTimeout(() => {
      meEl.classList.remove('falling');
      sg.cur = target;
      stairCamera();
      setTimeout(() => { sg.busy = false; }, 150);
    }, dropped > 1 ? 650 : 280);
  }
  function pickQuote() {
    const got = new Set(quoteBook());
    const fresh = QUOTES.map((_, i) => i).filter((i) => !got.has(i));
    const pool = fresh.length ? fresh : QUOTES.map((_, i) => i);
    return pool[randInt(pool.length)];
  }
  function showQuote(n) {
    sg.busy = true;
    const qi = pickQuote(), q = QUOTES[qi] || ['한 걸음씩, 천천히.', '마음쉼터'];
    const book = quoteBook(); if (book.indexOf(qi) < 0) { book.push(qi); store.set('ms_quotes', book); }
    $('sgBookN').textContent = book.length;
    $('sgqStep').textContent = n + '번째 계단';
    $('sgqText').textContent = '“' + q[0] + '”';
    $('sgqBy').textContent = '— ' + q[1];
    $('sgQuote').hidden = false;
    Sound.chime(true);
    earn('stair');
    setTimeout(() => $('sgqNext').focus(), 50);
  }
  $('sgqNext').addEventListener('click', () => { $('sgQuote').hidden = true; sg.busy = false; $('sgTip').textContent = '다음 10칸도 천천히 올라가요'; });
  // (예전 완주 창 버튼과 시험용) 다음 108칸 시작점으로 건너뛰기
  function nextFloor() {
    const to = (stairLevel(sg.cur) + 1) * SEG;
    if (to + 40 > sg.built) extendStairs(to + SEG);
    sg.cur = to; sg.busy = false;
    $('sgQuote').hidden = true; $('sgDone').hidden = true;
    applyStairSky(); stairCamera();
  }
  if ($('sgNext')) $('sgNext').addEventListener('click', nextFloor);
  $('sgAgain').addEventListener('click', openStair);
  $('sgHome').addEventListener('click', exitStair);
  $('sgExit').addEventListener('click', exitStair);
  $('sgLeft').addEventListener('pointerdown', (e) => { e.preventDefault(); climb(-1); });
  $('sgRight').addEventListener('pointerdown', (e) => { e.preventDefault(); climb(1); });
  $('sgBook').addEventListener('click', () => openBook());
  function stairKey(e) {
    if (e.repeat) return;
    if (!$('sgQuote').hidden && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); $('sgqNext').click(); return; }
    if (!$('bookModal').hidden) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); climb(-1); }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); climb(1); }
  }
  function openBook() {
    const book = quoteBook(), list = $('bookList');
    list.textContent = '';
    $('bookDesc').textContent = '계단에서 모은 말 ' + book.length + ' / ' + QUOTES.length;
    if (!book.length) list.appendChild(emptyEl('아직 모은 말이 없어요.<br>10번째 계단마다 하나씩 만나요.'));
    book.slice().reverse().forEach((i) => {
      const q = QUOTES[i]; if (!q) return;
      const c = el('div', 'qcard'); const p = el('p'); p.textContent = q[0]; const s = el('small'); s.textContent = '— ' + q[1];
      c.append(p, s); list.appendChild(c);
    });
    $('bookModal').style.zIndex = '56';
    openModal('bookModal');
  }

  /* ===================== 숲 지도 ===================== */
  const MAP_PTS = { plaza: [46, 306], reading: [92, 250], shop: [56, 196], links: [128, 210], tree: [104, 120], spring: [182, 96], lantern: [256, 116], garden: [300, 176], pond: [232, 240], rain: [332, 262], stair: [370, 186], temple: [414, 132], hill: [372, 62] };
  function mapXY(x) {
    if (x <= ZONES[0].x) return MAP_PTS[ZONES[0].id];
    for (let i = 0; i < ZONES.length - 1; i++) {
      const a = ZONES[i], b = ZONES[i + 1];
      if (x <= b.x) { const t = (x - a.x) / (b.x - a.x), pa = MAP_PTS[a.id], pb = MAP_PTS[b.id]; return [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t]; }
    }
    return MAP_PTS[ZONES[ZONES.length - 1].id];
  }
  (function buildMap() {
    const pts = ZONES.map((z) => MAP_PTS[z.id].join(',')).join(' ');
    const prand = (i) => { const x = Math.sin(i * 91.3 + 7.1) * 10000; return x - Math.floor(x); };
    const nearPath = (x, y) => ZONES.slice(0, -1).some((z, i) => {
      const [ax, ay] = MAP_PTS[z.id], [bx, by] = MAP_PTS[ZONES[i + 1].id];
      const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
      return Math.hypot(ax + dx * t - x, ay + dy * t - y) < 16;
    });
    let trees = '';
    for (let i = 0; i < 70; i++) {
      const x = 40 + prand(i) * 360, y = 50 + prand(i + 50) * 250;
      if (ZONES.some((z) => Math.hypot(MAP_PTS[z.id][0] - x, MAP_PTS[z.id][1] - y) < 34 || (Math.abs(MAP_PTS[z.id][0] - x) < 42 && y > MAP_PTS[z.id][1] && y - MAP_PTS[z.id][1] < 40))) continue;
      if (nearPath(x, y)) continue;
      trees += `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)})"><circle r="10" fill="#6ea05d"/><circle r="6.5" cy="-5" fill="#7cae69"/></g>`;
    }
    const spots = ZONES.map((z) => {
      const [x, y] = MAP_PTS[z.id];
      return `<g class="map-spot" data-zone="${z.id}" transform="translate(${x},${y})">
        <circle r="15" fill="#fffaf1" stroke="#e5b86a" stroke-width="2.5"/>
        <text y="5" text-anchor="middle" font-size="14">${z.icon}</text>
        <text class="spot-name" y="30" text-anchor="middle" font-size="10.5" fill="#4b4335">${z.short}</text></g>`;
    }).join('');
    $('mapFrame').innerHTML = `
      <svg viewBox="0 0 440 340" xmlns="http://www.w3.org/2000/svg">
        <rect width="440" height="340" fill="#bfe3cf"/>
        <path d="M30 60 Q20 150 40 260 Q60 330 180 326 Q330 330 400 268 Q430 170 408 84 Q370 22 220 22 Q80 18 30 60 Z" fill="#9ecb84"/>
        <path d="M58 86 Q48 170 68 250 Q100 304 200 302 Q320 304 372 250 Q398 166 380 98 Q344 50 220 48 Q100 46 58 86 Z" fill="#b2d79a"/>
        <polyline points="${pts}" fill="none" stroke="#eadbb2" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
        <polyline points="${pts}" fill="none" stroke="#d9c59a" stroke-width="2" stroke-dasharray="4 7" stroke-linecap="round"/>
        ${trees}${spots}<g id="mapPeople"></g>
      </svg>`;
    $('mapFrame').addEventListener('click', (e) => {
      const s = e.target.closest('.map-spot'); if (!s) return;
      closeModal('mapModal'); warpTo(s.dataset.zone);
    });
  })();
  let mapTimer = null;
  function drawMapPeople() {
    const g = $('mapPeople'); if (!g) return;
    let s = '';
    for (const o of others.values()) { const [x, y] = mapXY(o.x); s += `<circle cx="${x.toFixed(1)}" cy="${(y + (o.d - 0.5) * 12).toFixed(1)}" r="5" fill="#6a8fd0" stroke="#fff" stroke-width="2"/>`; }
    const [mx, my] = mapXY(me.x);
    s += `<circle cx="${mx.toFixed(1)}" cy="${(my + (me.d - 0.5) * 12).toFixed(1)}" r="7.5" fill="#e8813a" stroke="#fff" stroke-width="2.5"/>`;
    g.innerHTML = s;
  }
  function openMap() { drawMapPeople(); openModal('mapModal'); clearInterval(mapTimer); mapTimer = setInterval(drawMapPeople, 500); }
  function stopMapLive() { clearInterval(mapTimer); mapTimer = null; }

  /* ===================== 내 모습 고르기 ===================== */
  let draft = null, lookTab = 's';
  document.querySelectorAll('#lookTabs .lt').forEach((b) => b.addEventListener('click', () => {
    lookTab = b.dataset.k;
    document.querySelectorAll('#lookTabs .lt').forEach((x) => x.classList.toggle('on', x === b));
    renderIntro();
  }));
  function openIntro() {
    draft = Object.assign({}, profile || randomProfile());
    renderIntro();
    $('introEnter').textContent = profile ? '이대로 저장할게요' : '숲으로 들어가기';
    $('introModal').querySelector('.m-x').hidden = !profile;
    $('nickHint').textContent = profile ? '이름을 지우고 새로 적거나 🎲로 바꿀 수 있어요 · 최대 20자' : '원하는 별명을 직접 지어도 돼요. 비우면 숲 별명이 붙어요 · 최대 20자';
    $('nickHint').classList.remove('err');
    openModal('introModal');
  }
  function renderIntro() {
    const L = Object.assign({}, draft, { worn: wornArr() });
    $('introPreview').innerHTML = A.person(L);
    const ni = $('introNickInput');
    const autoName = ADJ[draft.a] + NSEP + NOUN[draft.b];
    ni.placeholder = autoName;
    if (document.activeElement !== ni) ni.value = (draft.nm && draft.nm.trim()) ? draft.nm : autoName;
    const box = $('lookOpts'); box.textContent = '';
    const choose = (k, i) => { draft[k] = i; renderIntro(); };
    if (lookTab === 's' || lookTab === 'h' || lookTab === 'o') {
      const colors = lookTab === 's' ? A.SKIN : lookTab === 'h' ? A.HAIR : A.OUTFIT;
      colors.forEach((c, i) => {
        const b = el('button', 'swatch' + (draft[lookTab] === i ? ' on' : '')); b.type = 'button';
        b.style.background = c; b.setAttribute('aria-label', (i + 1) + '번 색');
        b.addEventListener('click', () => choose(lookTab, i));
        box.appendChild(b);
      });
    } else {
      const names = lookTab === 'hs' ? A.STYLE_NAMES : A.TYPE_NAMES;
      names.forEach((n, i) => {
        const b = el('button', 'opt-card' + (draft[lookTab] === i ? ' on' : '')); b.type = 'button';
        const p = Object.assign({}, draft, { [lookTab]: i, c: 0 });
        b.innerHTML = `<div class="opt-thumb"${lookTab === 'ot' ? ' style="display:flex;align-items:flex-end;justify-content:center"' : ''}>${A.person(p)}</div>${n}`;
        if (lookTab === 'ot') b.querySelector('svg').style.cssText = 'width:34px;height:46px';
        b.addEventListener('click', () => choose(lookTab, i));
        box.appendChild(b);
      });
    }
  }
  $('introNickInput').addEventListener('input', (e) => {
    draft.nm = e.target.value.slice(0, 20);
    const chk = draft.nm.trim() && window.Filter ? window.Filter.check(draft.nm.trim()) : { ok: true };
    $('nickHint').textContent = !chk.ok ? '그 별명은 쓸 수 없어요. 다른 별명으로 지어 보세요.'
      : (draft.nm.trim() ? '‘' + draft.nm.trim() + '’(으)로 할게요 · 최대 20자' : '원하는 별명을 직접 지어도 돼요. 비우면 숲 별명이 붙어요 · 최대 20자');
    $('nickHint').classList.toggle('err', !chk.ok);
  });
  $('nickReroll').addEventListener('click', () => {
    const before = draft.a + ',' + draft.b;
    do { draft.a = randInt(ADJ.length); draft.b = randInt(NOUN.length); } while (draft.a + ',' + draft.b === before);
    draft.nm = '';
    const auto = ADJ[draft.a] + NSEP + NOUN[draft.b];
    $('introNickInput').value = auto;
    $('nickHint').textContent = '숲 별명 ‘' + auto + '’ · 직접 지어도 돼요';
    $('nickHint').classList.remove('err');
    renderIntro();
  });
  $('introEnter').addEventListener('click', () => {
    const typed = $('introNickInput').value.trim();
    const autoName = ADJ[draft.a] + NSEP + NOUN[draft.b];
    // 입력칸을 자동 별명 그대로 두면 커스텀 이름으로 저장하지 않아요(모습을 바꾸면 함께 바뀌도록)
    const nm = (typed && typed !== autoName) ? typed : '';
    if (nm) {
      const chk = window.Filter ? window.Filter.check(nm) : { ok: true };
      if (!chk.ok) { $('nickHint').textContent = '그 별명은 쓸 수 없어요. 다른 별명으로 지어 보세요.'; $('nickHint').classList.add('err'); $('introNickInput').focus(); return; }
    }
    draft.nm = nm;
    const firstTime = !profile;
    profile = validProfile(draft) || randomProfile();
    store.set('ms_profile', profile);
    applyMyLook();
    $('introModal').hidden = true;
    if (firstTime) welcome();
    if (store.get('ms_welcome', '') !== today()) setTimeout(showWelcome, firstTime ? 900 : 300);
    pushPresence();
  });
  function welcome() {
    if (!wallet.gift) { wallet.gift = true; wallet.coins += 10; saveWallet(); renderCoins(true); coinFly(10); }
    toast((isTouch ? '가고 싶은 곳을 눌러 걸어요.' : '방향키로 걸어요.') + ' 첫 방문 선물로 마음 동전 🪙10을 드려요!', 5200);
    setTimeout(() => showBubble(me.el, '안녕! 천천히 둘러볼게요 🌿', 3200), 400);
  }

  /* ===================== 시작 ===================== */
  function start() {
    rollDay();
    applyTime(autoTime());
    applySeason(season, true);
    setInterval(() => { if (timeAuto) { const t = autoTime(); if (t !== timeIdx) applyTime(t); } }, 300000);
    measure();
    buildScene();
    spawnNpc();
    spawnResidents(); loadDew();
    spawnCritters();
    me.el = makePerson(look(), true);
    peopleEl.appendChild(me.el);
    setPet(me, wallet.p);
    renderMeChip();
    renderCoins();
    layout();
    updateBreathUI();
    renderDockSubs();
    initZoom();
    cam = camTarget(); applyWorldTransform();
    { const b = $('wideBtn'); if (b) { b.classList.toggle('on', zoom < 1); b.title = zoom < 1 ? '가까이 보기' : '넓게 보기'; } }
    requestAnimationFrame(frame);
    startSanta();
    renderSkyStars();
    if (musicChoice && musicChoice !== 'off') { $('musicBtn').classList.add('on'); }
    window.addEventListener('resize', () => { measure(); if (zoom < 1) zoom = WIDE_Z(); layout(); applyWorldTransform(); if (!$('stairGame').hidden) stairCamera(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) for (const k in keys) keys[k] = false; });

    if (!profile) openIntro();
    else if (store.get('ms_welcome', '') !== today()) setTimeout(showWelcome, 1200);
    else setTimeout(() => toast(isTouch ? '가고 싶은 곳을 눌러 걸어 보세요.' : '방향키로 걸어 보세요. 쉼터 앞에서 Enter!', 3800), 500);

    const todayKey = 'ms_visit_' + new Date().toISOString().slice(0, 10);
    if (sheetMode) {
      (async () => {
        try { if (!localStorage.getItem(todayKey)) { localStorage.setItem(todayKey, '1'); await sheetPost({ type: 'visit', sessionId: sid }); } } catch (e) { /* */ }
        refreshState(true);
      })();
      presenceLoop();
    } else {
      const n = (Number(store.get(todayKey, 0)) || 0) + 1;
      store.set(todayKey, n);
      visitsToday = n;
      refreshState(true);
    }
    setInterval(() => { if (!document.hidden) refreshState(false); }, 20000);

    // 시험용 창(개발자가 확인할 때만 사용)
    window.__ms = { moonInfo, tonightConsts, openResearch, goTool, showWelcome, hideWelcome, setToolsOpen, RESEARCH, openAwe, closeAwe, openWorry, renderWorry, resolveWorry, worries, doKind, renderKindCards, runThink, me, others, dews: () => dews, dewSpawn, dewWater, state, wallet, critters, sg, goTo, warpTo, enterZone, openReading, openTemple, openGarden, mg, waterGarden, renderAll, openGift, renderSkyWishes, openPeek, setWide, get zoom() { return zoom; }, gifts: () => gifts, nearGift: () => nearGift, setBreathMode, openCounsel, RESIDENTS, nearRes: () => nearRes, refundItem, nextFloor, temple: () => tp, startBreath, pickMood, pickFeel, moodLog: () => moodLog(), tapToday, keys, earn, climb, sendEmote, applyTime, applySeason, openLinks, openMusic, openSeason, chooseMusic, flySanta, submitLink, linkForm, refreshState, renderBoard, get season() { return season; }, get musicChoice() { return musicChoice; }, get cam() { return cam; }, get myKey() { return myKey; }, get nearPerson() { return nearPerson; } };
  }
  start();
})();
