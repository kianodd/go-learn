/* آموزش گولنگ — منطق اپ: نقشه راه، درس، پیشرفت، تم، جست‌وجو */
(function () {
  'use strict';
  var LESSONS = window.LESSONS || [];
  var CHAPTERS = window.CHAPTERS || [];
  var DONE_KEY = 'golearn-done-v1';
  var THEME_KEY = 'golearn-theme-v1';

  var done = {};
  try { done = JSON.parse(localStorage.getItem(DONE_KEY) || '{}'); } catch (e) { done = {}; }
  function saveDone() { try { localStorage.setItem(DONE_KEY, JSON.stringify(done)); } catch (e) {} }
  function doneCount() { return LESSONS.filter(function (l) { return done[l.id]; }).length; }
  function lessonById(id) { return LESSONS.find(function (l) { return l.id === id; }); }
  function fa(n) { return String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[+d]; }); }

  var $ = function (id) { return document.getElementById(id); };
  var homeView = $('homeView'), lessonView = $('lessonView');
  var currentLesson = null;
  var searchTerm = '', levelFilter = 'all';

  /* ---------- تم ---------- */
  var themeBtn = $('themeBtn');
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    themeBtn.textContent = t === 'dark' ? '☀️' : '🌙';
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
  }
  var savedTheme = null;
  try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) {}
  if (location.search.indexOf('theme=dark') !== -1) savedTheme = 'dark';
  if (location.search.indexOf('theme=light') !== -1) savedTheme = 'light';
  applyTheme(savedTheme || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  themeBtn.addEventListener('click', function () {
    applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  /* ---------- پیشرفت ---------- */
  function updateProgress() {
    var total = LESSONS.length, n = doneCount();
    var pct = total ? Math.round(n / total * 100) : 0;
    $('ringPct').textContent = fa(pct) + '٪';
    $('ringFg').style.strokeDashoffset = String(113 - 113 * pct / 100);
    $('overallBar').style.width = pct + '%';
    $('overallText').textContent = fa(n) + ' از ' + fa(total) + ' درس کامل شده';
  }

  /* ---------- هایلایتر Go ---------- */
  var KEYWORDS = /\b(package|import|func|var|const|type|struct|interface|map|chan|go|defer|return|if|else|for|range|switch|case|default|break|continue|fallthrough|select|goto|new|make|len|cap|append|copy|delete|panic|recover|nil|true|false|iota)\b/;
  function highlight(code) {
    var esc = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    var out = '', i = 0, re = /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*")|(`[^`]*`)|(\b\d[\d_]*(?:\.\d+)?\b)|(\b(?:package|import|func|var|const|type|struct|interface|map|chan|go|defer|return|if|else|for|range|switch|case|default|break|continue|fallthrough|select|goto|new|make|len|cap|append|copy|delete|panic|recover|nil|true|false|iota)\b)|(\b(?:string|int|int64|int32|float64|float32|bool|byte|rune|error|any)\b)|(\b(?:fmt|http|json|os|time|sync|context|strings|strconv|errors|log|net|io)\b)/g;
    var m;
    while ((m = re.exec(esc)) !== null) {
      out += esc.slice(i, m.index);
      var cls = m[1] ? 'tok-c' : m[2] || m[3] ? 'tok-s' : m[4] ? 'tok-n' : m[5] ? 'tok-k' : m[6] ? 'tok-t' : 'tok-b';
      out += '<span class="' + cls + '">' + m[0] + '</span>';
      i = m.index + m[0].length;
    }
    out += esc.slice(i);
    return out;
  }
  window.__highlight = highlight; // برای تست

  /* ---------- نقشه راه ---------- */
  function filteredLessons(chId) {
    return LESSONS.filter(function (l) {
      if (l.ch !== chId) return false;
      if (levelFilter !== 'all' && l.level !== levelFilter) return false;
      if (searchTerm) {
        var hay = (l.title + ' ' + l.body + ' ' + l.code).toLowerCase();
        if (hay.indexOf(searchTerm) === -1) return false;
      }
      return true;
    });
  }
  function renderHome() {
    var box = $('chapters');
    box.innerHTML = '';
    var anyVisible = false;
    CHAPTERS.forEach(function (ch) {
      var list = filteredLessons(ch.id);
      if (!list.length) return;
      anyVisible = true;
      var chLessons = LESSONS.filter(function (l) { return l.ch === ch.id; });
      var chDone = chLessons.filter(function (l) { return done[l.id]; }).length;
      var pct = Math.round(chDone / chLessons.length * 100);
      var sec = document.createElement('section');
      sec.className = 'chapter';
      sec.innerHTML =
        '<div class="chapter-head"><h2>فصل ' + fa(ch.id) + ' — ' + ch.title + '<span>' + ch.desc + '</span></h2>' +
        '<div class="chapter-progress"><span>' + fa(chDone) + ' از ' + fa(chLessons.length) + ' درس</span>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div><span>' + fa(pct) + '٪</span></div></div>' +
        '<p class="chapter-desc">' + ch.about + '</p><div class="lesson-grid"></div>';
      var grid = sec.querySelector('.lesson-grid');
      list.forEach(function (l) {
        var b = document.createElement('button');
        b.className = 'lesson-card' + (done[l.id] ? ' done' : '');
        b.innerHTML = '<span class="lesson-num">' + fa(l.id) + '</span>' +
          '<span><h3>' + l.title + '</h3><p>' + l.summary + '</p>' +
          '<span class="lvl">' + l.level + ' • ' + fa(l.min) + ' دقیقه</span></span>' +
          (done[l.id] ? '<span class="check">✓</span>' : '');
        b.addEventListener('click', function () { openLesson(l.id); });
        grid.appendChild(b);
      });
      box.appendChild(sec);
    });
    $('noResults').hidden = anyVisible;
    updateProgress();
  }

  /* ---------- نمای درس ---------- */
  function openLesson(id) {
    var l = lessonById(id);
    if (!l) return;
    currentLesson = l;
    var ch = CHAPTERS.find(function (c) { return c.id === l.ch; });
    $('lessonKicker').textContent = 'فصل ' + fa(l.ch) + ' — ' + (ch ? ch.title : '') + ' • درس ' + fa(l.id) + ' از ' + fa(LESSONS.length);
    $('lessonTitle').textContent = l.title;
    $('lessonLevel').textContent = l.level;
    $('lessonTime').textContent = fa(l.min) + ' دقیقه';
    $('lessonBody').innerHTML = l.body;
    $('lessonCode').innerHTML = highlight(l.code);
    $('lessonOutput').textContent = l.out || '';
    $('outputBlock').style.display = l.out ? '' : 'none';
    $('lessonTip').textContent = l.tip;
    $('lessonExercise').textContent = l.ex;
    syncDoneBtn();
    $('prevBtn').disabled = id <= 1;
    $('nextBtn').disabled = id >= LESSONS.length;
    homeView.hidden = true;
    lessonView.hidden = false;
    window.scrollTo(0, 0);
    try { history.replaceState(null, '', '#lesson-' + id); } catch (e) {}
  }
  function syncDoneBtn() {
    var b = $('doneBtn');
    if (!currentLesson) return;
    if (done[currentLesson.id]) { b.textContent = 'کامل کردی ✓ (لغو)'; b.classList.add('done'); }
    else { b.textContent = 'این درس را کامل کردم ✓'; b.classList.remove('done'); }
  }
  function showHome() {
    lessonView.hidden = true;
    homeView.hidden = false;
    currentLesson = null;
    renderHome();
    window.scrollTo(0, 0);
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }

  $('homeBtn').addEventListener('click', showHome);
  $('backBtn').addEventListener('click', showHome);
  $('doneBtn').addEventListener('click', function () {
    if (!currentLesson) return;
    if (done[currentLesson.id]) delete done[currentLesson.id]; else done[currentLesson.id] = true;
    saveDone(); syncDoneBtn(); updateProgress();
  });
  $('prevBtn').addEventListener('click', function () { if (currentLesson && currentLesson.id > 1) openLesson(currentLesson.id - 1); });
  $('nextBtn').addEventListener('click', function () { if (currentLesson && currentLesson.id < LESSONS.length) openLesson(currentLesson.id + 1); });
  $('copyBtn').addEventListener('click', function () {
    var btn = $('copyBtn');
    var txt = currentLesson ? currentLesson.code : '';
    function ok() { btn.textContent = 'کپی شد ✓'; setTimeout(function () { btn.textContent = 'کپی کد'; }, 1500); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { btn.textContent = 'کپی نشد'; });
    else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) {} document.body.removeChild(ta); }
  });
  $('startBtn').addEventListener('click', function () { openLesson(1); });
  $('resumeBtn').addEventListener('click', function () {
    var next = LESSONS.find(function (l) { return !done[l.id]; });
    openLesson(next ? next.id : 1);
  });
  $('searchInput').addEventListener('input', function (e) { searchTerm = e.target.value.trim().toLowerCase(); renderHome(); });
  document.querySelectorAll('.chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      document.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('active'); });
      chip.classList.add('active');
      levelFilter = chip.getAttribute('data-level');
      renderHome();
    });
  });

  if (window.APP_VERSION) $('appVersion').textContent = window.APP_VERSION;

  /* ---------- تست خودکار (?test=1) ---------- */
  function runTests() {
    var results = [];
    function t(name, cond) { results.push((cond ? 'PASS' : 'FAIL') + ' ' + name); }
    t('تعداد درس‌ها ۵۰ است', LESSONS.length === 50);
    t('تعداد فصل‌ها ۸ است', CHAPTERS.length === 8);
    t('همه درس‌ها عنوان دارند', LESSONS.every(function (l) { return l.title && l.title.length > 2; }));
    t('همه درس‌ها متن آموزشی دارند', LESSONS.every(function (l) { return l.body && l.body.length > 80; }));
    t('همه درس‌ها کد دارند', LESSONS.every(function (l) { return l.code && l.code.length > 20; }));
    t('همه درس‌ها نکته و تمرین دارند', LESSONS.every(function (l) { return l.tip && l.ex; }));
    t('هیچ undefined در رندر نیست', document.body.innerHTML.indexOf('undefined') === -1);
    t('بدون سرریز افقی', document.documentElement.scrollWidth <= window.innerWidth + 1);
    t('هایلایتر کلمه کلیدی را رنگ می‌کند', highlight('package main').indexOf('tok-k') !== -1);
    openLesson(1);
    t('باز شدن درس ۱', !$('lessonView').hidden && $('lessonTitle').textContent === LESSONS[0].title);
    var before = doneCount();
    if (!done[1]) { $('doneBtn').click(); }
    t('کامل‌کردن درس درصد را بالا می‌برد', doneCount() === before + 1 && $('ringPct').textContent.indexOf('٪') !== -1);
    if (done[1]) { $('doneBtn').click(); }
    t('لغو کامل‌کردن برمی‌گردد', doneCount() === before);
    var theme0 = document.documentElement.getAttribute('data-theme');
    themeBtn.click();
    t('تغییر تم کار می‌کند', document.documentElement.getAttribute('data-theme') !== theme0);
    themeBtn.click();
    showHome();
    $('searchInput').value = 'چنل';
    $('searchInput').dispatchEvent(new Event('input'));
    t('جست‌وجوی «چنل» نتیجه دارد', document.querySelectorAll('.lesson-card').length > 0);
    $('searchInput').value = '';
    $('searchInput').dispatchEvent(new Event('input'));
    t('بازگشت به خانه همه فصل‌ها را نشان می‌دهد', document.querySelectorAll('.chapter').length === 8);
    var el = $('test-results');
    el.hidden = false;
    el.textContent = results.join('\n');
    el.setAttribute('data-fails', String(results.filter(function (r) { return r.indexOf('FAIL') === 0; }).length));
    document.title = 'TESTS ' + (results.some(function (r) { return r.indexOf('FAIL') === 0; }) ? 'FAILED' : 'PASSED');
  }

  renderHome();
  if (location.hash.indexOf('#lesson-') === 0) {
    var n = parseInt(location.hash.replace('#lesson-', ''), 10);
    if (n >= 1 && n <= LESSONS.length) openLesson(n);
  }
  if (location.search.indexOf('test=1') !== -1) { setTimeout(runTests, 50); }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
