/* ============================================================
 *  마음쉼터 — 언어 전환 (한국어 / English)
 *  - ?lang=en|ko  >  저장한 선택(ms_lang)  >  브라우저 언어 순서로 정해요.
 *  - 영어일 때는 화면 글자를 사전(i18n-en.js)으로 바꿔 보여 줘요.
 *  - 사람들이 직접 쓴 글(염원·정원·링크)은 쓴 그대로 보여요.
 * ============================================================ */
(function () {
  'use strict';
  var q = (location.search.match(/[?&]lang=(en|ko)\b/) || [])[1];
  var saved = null;
  try { saved = localStorage.getItem('ms_lang'); } catch (e) { /* 없음 */ }
  if (saved !== 'en' && saved !== 'ko') saved = null;
  var nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'ko';
  var lang = q || saved || (/^ko/i.test(nav) ? 'ko' : 'en');
  if (q) { try { localStorage.setItem('ms_lang', q); } catch (e) { /* 없음 */ } }

  var HAN = /[가-힣ㄱ-ㅎㅏ-ㅣ]/;
  var cache = new Map();
  var I = window.I18N = {
    lang: lang,
    en: lang === 'en',
    dict: {},
    pats: [],
    L: function (ko, en) { return I.en && en != null ? en : ko; },
    add: function (d) { for (var k in d) I.dict[k] = d[k]; cache.clear(); },
    tr: tr,
    setLang: function (l) {
      try { localStorage.setItem('ms_lang', l); } catch (e) { /* 없음 */ }
      var u = new URL(location.href);
      u.searchParams.set('lang', l);
      location.replace(u.toString());
    },
  };
  document.documentElement.lang = lang;

  function tr(s) {
    if (!I.en || !s || typeof s !== 'string' || !HAN.test(s)) return s;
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

  /* ---------- 언어 버튼 (위쪽 EN/한국어 · 처음 화면) ---------- */
  function wire() {
    var other = I.en ? 'ko' : 'en';
    var top = document.getElementById('langBtn');
    if (top) {
      top.textContent = I.en ? 'KO' : 'EN';
      var lbl = I.en ? '한국어로 보기' : 'View in English'; top.title = lbl; top.setAttribute('aria-label', lbl);
      top.addEventListener('click', function () { I.setLang(other); });
    }
    var intro = document.getElementById('introLang');
    if (intro) {
      intro.textContent = I.en ? '🌐 한국어' : '🌐 English';
      intro.addEventListener('click', function () { I.setLang(other); });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();

  if (!I.en) return;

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
