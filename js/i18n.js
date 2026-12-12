/* ============================================================
 *  마음쉼터 — 언어 전환 (한국어 / English)
 *  - ?lang=en|ko  >  저장한 선택(ms_lang)  >  브라우저 언어 순서로 정해요.
 *  - 영어일 때는 화면 글자를 사전(i18n-en.js)으로 바꿔 보여 줘요.
 *  - 사람들이 직접 쓴 글(염원·정원·링크)은 쓴 그대로 보여요.
 * ============================================================ */
(function () {
  'use strict';
  var q = (location.search.match(/[?&]lang=(en|ko|nan)\b/) || [])[1];
  var saved = null;
  try { saved = localStorage.getItem('ms_lang'); } catch (e) { /* 없음 */ }
  if (saved !== 'en' && saved !== 'ko' && saved !== 'nan') saved = null;
  var nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'ko';
  // 한국어 브라우저 → 한국어, 대만(번체)·台語 브라우저 → 台語, 그 밖 → English
  var lang = q || saved || (/^ko/i.test(nav) ? 'ko' : /^(nan|zh-(TW|Hant))/i.test(nav) ? 'nan' : 'en');
  if (q) { try { localStorage.setItem('ms_lang', q); } catch (e) { /* 없음 */ } }

  var HAN = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;
  var cache = new Map();
  var LOCALE = { ko: 'ko-KR', en: 'en-US', nan: 'zh-TW' };
  var I = window.I18N = {
    lang: lang,
    en: lang === 'en',
    nan: lang === 'nan',
    tx: lang !== 'ko',
    loc: LOCALE[lang],
    dict: {},
    pats: [],
    // L(한국어, English): 영어는 English, 台語는 사전에서 찾고 없으면 English
    L: function (ko, en, nan) {
      if (I.lang === 'ko') return ko;
      if (I.en) return en != null ? en : ko;
      if (nan != null) return nan;
      if (Array.isArray(ko)) return ko.map(function (k, i) { return pickNan(k, en && en[i]); });
      return pickNan(ko, en);
    },
    add: function (d) { for (var k in d) I.dict[k] = d[k]; cache.clear(); },
    tr: tr,
    setLang: function (l) {
      try { localStorage.setItem('ms_lang', l); } catch (e) { /* 없음 */ }
      var u = new URL(location.href);
      u.searchParams.set('lang', l);
      location.replace(u.toString());
    },
  };
  document.documentElement.lang = lang === 'nan' ? 'nan-Hant-TW' : lang;
  function pickNan(ko, en) {
    if (typeof ko !== 'string') return ko;
    var t = tr(ko);
    return HAN.test(t) && en != null ? en : t;
  }

  function tr(s) {
    if (!I.tx || !s || typeof s !== 'string' || !HAN.test(s)) return s;
    var c = cache.get(s);
    if (c !== undefined) return c;
    var r = tr0(s);
    if (cache.size > 6000) cache.clear();
    cache.set(s, r);
    return r;
  }
  function tr0(s) {
    var d = I.dict;
    if (Object.prototype.hasOwnProperty.call(d, s)) return d[s];
    var m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
    var a = m[1], core = m[2], z = m[3];
    if (core !== s) { var t0 = tr(core); return t0 === core ? s : a + t0 + z; }
    for (var i = 0; i < I.pats.length; i++) {
      var mm = core.match(I.pats[i][0]);
      if (mm) return I.pats[i][1](mm, tr);
    }
    // 조각으로 나눠서 바꿔요
    var seps = ['\n', ' · ', ' — ', '  '];
    for (var j = 0; j < seps.length; j++) {
      if (core.indexOf(seps[j]) > 0) {
        var parts = core.split(seps[j]);
        var tp = parts.map(tr);
        if (tp.some(function (x, k) { return x !== parts[k]; })) return tp.join(seps[j]);
      }
    }
    // 문장 단위 (사전에 있는 가장 긴 묶음부터)
    var sents = core.replace(/([.!?…])\s+/g, '$1\u0001').split('\u0001');
    if (sents.length > 1) {
      var out = [], changed = false, i0 = 0;
      while (i0 < sents.length) {
        var done = false;
        for (var j2 = sents.length; j2 > i0 + 1; j2--) {
          var chunk = sents.slice(i0, j2).join(' ');
          if (Object.prototype.hasOwnProperty.call(d, chunk)) { out.push(d[chunk]); changed = true; i0 = j2; done = true; break; }
        }
        if (done) continue;
        var one = tr(sents[i0]);
        if (one !== sents[i0]) changed = true;
        out.push(one); i0++;
      }
      if (changed) return out.join(' ');
    }
    // 앞뒤 그림문자·기호를 떼고 다시 찾아요
    var m2 = core.match(/^([^가-힣A-Za-z0-9'"‘“(\[]*)([\s\S]*?)([^가-힣A-Za-z0-9)\]'"’”.!?…~]*)$/);
    if (m2 && (m2[1] || m2[3]) && m2[2]) {
      var t2 = tr(m2[2]);
      if (t2 !== m2[2]) return m2[1] + t2 + m2[3];
    }
    return s;
  }

  /* ---------- 언어 고르기 (위쪽 버튼 · 처음 화면) ---------- */
  var LANGS = [['ko', '한국어', '한'], ['en', 'English', 'EN'], ['nan', '台語', '台']];
  function wire() {
    var top = document.getElementById('langBtn');
    if (top) {
      var cur = LANGS.filter(function (x) { return x[0] === I.lang; })[0];
      top.textContent = '🌐 ' + cur[2];
      top.title = '한국어 · English · 台語'; top.setAttribute('aria-label', top.title);
      var menu = document.createElement('div');
      menu.className = 'lang-menu'; menu.hidden = true; menu.setAttribute('data-notr', '');
      LANGS.forEach(function (x) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = x[1]; if (x[0] === I.lang) b.className = 'on';
        b.addEventListener('click', function (e) { e.stopPropagation(); if (x[0] !== I.lang) I.setLang(x[0]); else menu.hidden = true; });
        menu.appendChild(b);
      });
      top.parentNode.appendChild(menu);
      top.addEventListener('click', function (e) {
        e.stopPropagation();
        var r = top.getBoundingClientRect();
        menu.style.top = Math.round(r.bottom + 6) + 'px';
        menu.style.right = Math.max(8, Math.round(window.innerWidth - r.right)) + 'px';
        menu.hidden = !menu.hidden;
      });
      document.addEventListener('pointerdown', function (e) { if (!menu.hidden && !menu.contains(e.target) && e.target !== top) menu.hidden = true; });
    }
    var intro = document.getElementById('introLang');
    if (intro) {
      var row = document.createElement('div');
      row.className = 'intro-langs'; row.setAttribute('data-notr', '');
      LANGS.forEach(function (x) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'intro-lang' + (x[0] === I.lang ? ' on' : ''); b.textContent = (x[0] === I.lang ? '✓ ' : '🌐 ') + x[1];
        b.addEventListener('click', function () { if (x[0] !== I.lang) I.setLang(x[0]); });
        row.appendChild(b);
      });
      intro.replaceWith(row);
      row.id = 'introLang';
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();

  if (!I.tx) return;

  /* ---------- 화면 글자 바꾸기 ---------- */
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  function trText(n) {
    var p = n.parentNode;
    if (!p || SKIP[p.nodeName] || (p.closest && p.closest('[data-notr]'))) return;
    var v = n.nodeValue;
    if (!HAN.test(v)) return;
    var t = tr(v);
    if (t !== v) n.nodeValue = t;
  }
  function trAttrs(e) {
    if (e.closest && e.closest('[data-notr]')) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var v = e.getAttribute(ATTRS[i]);
      if (v && HAN.test(v)) { var t = tr(v); if (t !== v) e.setAttribute(ATTRS[i], t); }
    }
  }
  function trTree(root) {
    if (root.nodeType === 3) { trText(root); return; }
    if (root.nodeType !== 1) return;
    trAttrs(root);
    if (SKIP[root.nodeName]) return;
    var w = document.createTreeWalker(root, 5, {
      acceptNode: function (n) { if (n.nodeType === 1 && SKIP[n.nodeName]) { trAttrs(n); return 2; } return 1; },
    });
    var n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) trText(n); else trAttrs(n); }
  }
  I.apply = function () { if (document.body) trTree(document.body); if (document.title) document.title = tr(document.title); };

  var obs = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.type === 'childList') { for (var k = 0; k < r.addedNodes.length; k++) trTree(r.addedNodes[k]); }
      else if (r.type === 'characterData') trText(r.target);
      else if (r.type === 'attributes') trAttrs(r.target);
    }
  });
  var started = false;
  // 사전(i18n-en.js)을 다 담은 뒤 부르면 지금 화면을 바꾸고, 이후 바뀌는 글자도 따라 바꿔요.
  I.start = function () {
    if (started) return; started = true;
    var go = function () {
      I.apply();
      obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    };
    if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
  };
})();
