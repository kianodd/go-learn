/* آموزش گولنگ — منطق اپ: نقشه راه، درس، پیشرفت، تم، جست‌وجو */
(function () {
  'use strict';
  var LESSONS = window.LESSONS || [];
  var CHAPTERS = window.CHAPTERS || [];
  var DONE_KEY = 'golearn-done-v1';
  var FONT_KEY = 'golearn-font-size-v1';

  var done = {};
  try { done = JSON.parse(localStorage.getItem(DONE_KEY) || '{}'); } catch (e) { done = {}; }
  function saveDone() { try { localStorage.setItem(DONE_KEY, JSON.stringify(done)); } catch (e) {} }
  function doneCount() { return LESSONS.filter(function (l) { return done[l.id]; }).length; }
  function lessonById(id) { return LESSONS.find(function (l) { return l.id === id; }); }
  function fa(n) { return String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[+d]; }); }

  var $ = function (id) { return document.getElementById(id); };
  var homeView = $('homeView'), lessonView = $('lessonView'), settingsView = $('settingsView');
  var currentLesson = null;
  var searchTerm = '', levelFilter = 'all';
  var settingsReturn = { view: 'home', lessonId: null }; // جایی که با «بازگشت» از تنظیمات برمی‌گردیم

  /* ---------- تم و سایز فونت (فقط در صفحه تنظیمات) ---------- */
  var THEME_KEY = 'golearn-theme-v1';
  var savedThemeSetting = 'system', savedFontSize = 'medium';
  try { savedThemeSetting = localStorage.getItem(THEME_KEY) || 'system'; } catch (e) {}
  try { savedFontSize = localStorage.getItem(FONT_KEY) || 'medium'; } catch (e) {}
  if (savedThemeSetting !== 'light' && savedThemeSetting !== 'dark' && savedThemeSetting !== 'system') savedThemeSetting = 'system';
  if (savedFontSize !== 'small' && savedFontSize !== 'medium' && savedFontSize !== 'large') savedFontSize = 'medium';
  // تست‌ها یا لینک قدیمی ممکن است تم را با ?theme= بدهند
  if (location.search.indexOf('theme=dark') !== -1) savedThemeSetting = 'dark';
  if (location.search.indexOf('theme=light') !== -1) savedThemeSetting = 'light';
  function resolveTheme(setting) {
    if (setting === 'dark' || setting === 'light') return setting;
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }
  function applyThemeSetting(setting, save) {
    savedThemeSetting = setting;
    document.documentElement.setAttribute('data-theme', resolveTheme(setting));
    if (save !== false) { try { localStorage.setItem(THEME_KEY, setting); } catch (e) {} }
    syncSettingOptions();
  }
  function applyFontSize(size, save) {
    savedFontSize = size;
    document.documentElement.setAttribute('data-font-size', size);
    if (save !== false) { try { localStorage.setItem(FONT_KEY, size); } catch (e) {} }
    syncSettingOptions();
  }
  function syncSettingOptions() {
    document.querySelectorAll('[data-theme-option]').forEach(function (b) {
      var on = b.getAttribute('data-theme-option') === savedThemeSetting;
      b.classList.toggle('selected', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    document.querySelectorAll('[data-font-option]').forEach(function (b) {
      var on = b.getAttribute('data-font-option') === savedFontSize;
      b.classList.toggle('selected', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }
  // اعمال اولیه (همان مقداری که اسکریپت head قبل از رندر گذاشته)
  applyThemeSetting(savedThemeSetting, false);
  applyFontSize(savedFontSize, false);
  if (window.matchMedia) {
    try {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () {
        if (savedThemeSetting === 'system') applyThemeSetting('system', false);
      });
    } catch (e) {}
  }
  document.querySelectorAll('[data-theme-option]').forEach(function (b) {
    b.addEventListener('click', function () { applyThemeSetting(b.getAttribute('data-theme-option')); });
  });
  document.querySelectorAll('[data-font-option]').forEach(function (b) {
    b.addEventListener('click', function () { applyFontSize(b.getAttribute('data-font-option')); });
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
    $('lessonBody').querySelectorAll('pre.code-sample code').forEach(function (el) {
      el.innerHTML = highlight(el.textContent);
    });
    renderQuiz(l);
    $('lessonCode').innerHTML = highlight(l.code);
    $('lessonOutput').textContent = l.out || '';
    $('outputBlock').style.display = l.out ? '' : 'none';
    $('lessonTip').textContent = l.tip;
    $('lessonExercise').textContent = l.ex;
    syncDoneBtn();
    $('prevBtn').disabled = id <= 1;
    $('nextBtn').disabled = id >= LESSONS.length;
    homeView.hidden = true;
    settingsView.hidden = true;
    lessonView.hidden = false;
    window.scrollTo(0, 0);
    try { history.replaceState(null, '', '#lesson-' + id); } catch (e) {}
  }
  /* ---------- کوییز (فقط برای یادگیری؛ در پیشرفت حساب نمی‌شود) ---------- */
  function renderQuiz(l) {
    var box = $('quizQuestions');
    box.innerHTML = '';
    $('quizScore').textContent = 'هنوز جواب ندادی';
    var quiz = l.quiz || [];
    var correct = 0, answered = 0;
    quiz.forEach(function (item, qi) {
      var qDiv = document.createElement('div');
      qDiv.className = 'quiz-q';
      var qText = document.createElement('p');
      qText.textContent = fa(qi + 1) + '. ' + item.q;
      qDiv.appendChild(qText);
      var opts = document.createElement('div');
      opts.className = 'quiz-opts';
      var why = document.createElement('p');
      why.className = 'quiz-why';
      why.hidden = true;
      item.options.forEach(function (opt, oi) {
        var b = document.createElement('button');
        b.className = 'quiz-opt';
        b.type = 'button';
        b.textContent = opt;
        b.addEventListener('click', function () {
          if (b.disabled) return;
          answered++;
          var isRight = oi === item.answer;
          if (isRight) correct++;
          opts.querySelectorAll('.quiz-opt').forEach(function (ob, oj) {
            ob.disabled = true;
            if (oj === item.answer) ob.classList.add('correct');
          });
          if (!isRight) b.classList.add('wrong');
          why.innerHTML = '';
          var mark = document.createElement('strong');
          mark.textContent = isRight ? 'درست جواب دادی! ✓ ' : 'اشتباه شد — جواب درست مشخص شد. ';
          why.appendChild(mark);
          why.appendChild(document.createTextNode(item.why));
          why.classList.toggle('wrong-why', !isRight);
          why.hidden = false;
          $('quizScore').textContent = fa(correct) + ' از ' + fa(quiz.length) + ' درست' +
            (answered < quiz.length ? ' — ' + fa(quiz.length - answered) + ' سوال مانده' : '');
        });
        opts.appendChild(b);
      });
      qDiv.appendChild(opts);
      qDiv.appendChild(why);
      box.appendChild(qDiv);
    });
  }

  function syncDoneBtn() {
    var b = $('doneBtn');
    if (!currentLesson) return;
    if (done[currentLesson.id]) { b.textContent = 'کامل کردی ✓ (لغو)'; b.classList.add('done'); }
    else { b.textContent = 'این درس را کامل کردم ✓'; b.classList.remove('done'); }
  }
  function showHome() {
    lessonView.hidden = true;
    settingsView.hidden = true;
    homeView.hidden = false;
    currentLesson = null;
    renderHome();
    window.scrollTo(0, 0);
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }

  /* ---------- نمای تنظیمات ---------- */
  function showSettings() {
    settingsReturn = !lessonView.hidden && currentLesson
      ? { view: 'lesson', lessonId: currentLesson.id }
      : { view: 'home', lessonId: null };
    homeView.hidden = true;
    lessonView.hidden = true;
    settingsView.hidden = false;
    syncSettingOptions();
    $('installedVersion').textContent = window.APP_VERSION ? 'نسخه ' + window.APP_VERSION : '—';
    window.scrollTo(0, 0);
    try { history.replaceState(null, '', '#settings'); } catch (e) {}
  }
  function backFromSettings() {
    settingsView.hidden = true;
    if (settingsReturn.view === 'lesson' && settingsReturn.lessonId) openLesson(settingsReturn.lessonId);
    else showHome();
  }
  $('settingsBtn').addEventListener('click', showSettings);
  $('settingsBackBtn').addEventListener('click', backFromSettings);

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

  /* ---------- بررسی و اعمال به‌روزرسانی (فقط در تنظیمات) ---------- */
  function setUpdateStatus(msg, kind) {
    var el = $('updateStatus');
    el.textContent = msg;
    el.className = 'update-status ' + (kind || 'info');
  }
  function waitForWaiting(reg, timeoutMs) {
    return new Promise(function (resolve) {
      if (reg.waiting) return resolve(true);
      var done = false, timer = setTimeout(function () { if (!done) { done = true; resolve(false); } }, timeoutMs || 8000);
      function onFound() {
        var w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', function () {
          if (w.state === 'installed' && reg.waiting && !done) { done = true; clearTimeout(timer); resolve(true); }
        });
      }
      try { reg.addEventListener('updatefound', onFound); } catch (e) { clearTimeout(timer); resolve(false); }
    });
  }
  function offerApply(reg) {
    setUpdateStatus('نسخه جدید آماده است.', 'ok');
    if (window.confirm('نسخه جدید آموزش گولنگ آماده شد. الان اعمال شود و صفحه رفرش شود؟')) {
      var w = reg.waiting;
      if (w) { try { w.postMessage({ type: 'SKIP_WAITING' }); } catch (e) {} }
      setTimeout(function () { location.reload(); }, 500);
    } else {
      setUpdateStatus('نسخه جدید آماده است؛ هر وقت خواستی دوباره «بررسی و اعمال به‌روزرسانی» را بزن تا اعمال شود.', 'info');
    }
  }
  function checkForUpdate() {
    var btn = $('checkUpdateBtn');
    btn.disabled = true;
    setUpdateStatus('در حال بررسی به‌روزرسانی…', 'info');
    var regPromise = Promise.resolve(null);
    if ('serviceWorker' in navigator) {
      regPromise = navigator.serviceWorker.getRegistration()
        .then(function (reg) { return reg ? reg.update().then(function () { return reg; }, function () { return reg; }) : null; })
        .catch(function () { return null; });
    }
    return regPromise.then(function (reg) {
      if (reg && reg.waiting) { offerApply(reg); return; }
      return fetch('version.json', { cache: 'no-store' }).then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        return res.json();
      }).then(function (data) {
        var latest = String((data && data.version) || '');
        var current = String(window.APP_VERSION || '');
        if (reg && reg.waiting) { offerApply(reg); return; }
        if (latest && current && latest !== current) {
          if (reg) {
            return waitForWaiting(reg, 8000).then(function (ready) {
              if (ready) offerApply(reg);
              else setUpdateStatus('نسخه جدید (' + latest + ') منتشر شده ولی هنوز دانلود نشده؛ لحظاتی دیگر دوباره بررسی کن.', 'info');
            });
          }
          setUpdateStatus('نسخه جدید (' + latest + ') منتشر شده است؛ برای گرفتن آن صفحه را رفرش کن.', 'info');
        } else {
          setUpdateStatus('به‌روز هستی ✓ — نسخه ' + (current || latest) + ' آخرین نسخه است.', 'ok');
        }
      });
    }).catch(function () {
      setUpdateStatus('بررسی ممکن نشد — به اینترنت وصل نیستی یا سرور در دسترس نیست. وقتی آنلاین شدی دوباره تلاش کن.', 'error');
    }).then(function () { btn.disabled = false; });
  }
  window.__checkUpdate = checkForUpdate; // برای تست
  $('checkUpdateBtn').addEventListener('click', checkForUpdate);

  /* ---------- تست خودکار (?test=1) ---------- */
  function runTests() {
    var results = [];
    function t(name, cond) { results.push((cond ? 'PASS' : 'FAIL') + ' ' + name); }
    function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function finish() {
      var el = $('test-results');
      el.hidden = false;
      el.textContent = results.join('\n');
      el.setAttribute('data-fails', String(results.filter(function (r) { return r.indexOf('FAIL') === 0; }).length));
      document.title = 'TESTS ' + (results.some(function (r) { return r.indexOf('FAIL') === 0; }) ? 'FAILED' : 'PASSED');
    }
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
    /* تست کوییز */
    var quizQs = document.querySelectorAll('.quiz-q');
    t('کوییز درس ۳ سوال دارد', quizQs.length === 3);
    t('هر سوال کوییز ۴ گزینه دارد', document.querySelectorAll('.quiz-q .quiz-opt').length === 12);
    var doneBeforeQuiz = doneCount();
    var q0opts = quizQs[0].querySelectorAll('.quiz-opt');
    q0opts[LESSONS[0].quiz[0].answer].click();
    t('جواب درست کوییز سبز و توضیح را نشان می‌دهد',
      q0opts[LESSONS[0].quiz[0].answer].classList.contains('correct') &&
      !quizQs[0].querySelector('.quiz-why').hidden &&
      quizQs[0].querySelector('.quiz-why').textContent.indexOf(LESSONS[0].quiz[0].why.slice(0, 12)) !== -1);
    t('امتیاز کوییز بعد از یک جواب درست', $('quizScore').textContent.indexOf('۱ از ۳ درست') !== -1);
    var q1opts = quizQs[1].querySelectorAll('.quiz-opt');
    var wrongIdx = (LESSONS[0].quiz[1].answer + 1) % 4;
    q1opts[wrongIdx].click();
    t('جواب غلط کوییز قرمز و جواب درست را مشخص می‌کند',
      q1opts[wrongIdx].classList.contains('wrong') &&
      q1opts[LESSONS[0].quiz[1].answer].classList.contains('correct') &&
      !quizQs[1].querySelector('.quiz-why').hidden);
    t('کوییز در پروگرس ترکر حساب نمی‌شود', doneCount() === doneBeforeQuiz);
    t('همه ۵۰ درس کوییز ۳ سواله دارند', LESSONS.every(function (l) {
      return l.quiz && l.quiz.length === 3 && l.quiz.every(function (it) {
        return it.options && it.options.length === 4 && it.answer >= 0 && it.answer <= 3 && it.why;
      });
    }));
    t('همه درس‌ها ۲ تا ۴ نکته گوفر دارند', LESSONS.every(function (l) {
      var n = (l.body.match(/tip-inline/g) || []).length;
      return n >= 1 && n <= 3 && !!l.tip;
    }));
    var theme0 = document.documentElement.getAttribute('data-theme');
    t('دکمه تنظیمات در هدر هست و دکمه تم جدا نیست', !!$('settingsBtn') && !$('themeBtn'));
    t('هیچ کنترل تم/سایز فونت بیرون از تنظیمات نیست', (function () {
      var outsiders = document.querySelectorAll('[data-theme-option], [data-font-option], #themeBtn');
      for (var i = 0; i < outsiders.length; i++) {
        if (!outsiders[i].closest('#settingsView')) return false;
      }
      return outsiders.length > 0;
    })());
    $('settingsBtn').click();
    t('باز شدن صفحه تنظیمات', !$('settingsView').hidden && homeView.hidden);
    t('نسخه نصب‌شده در تنظیمات نشان داده می‌شود', $('installedVersion').textContent.indexOf(window.APP_VERSION) !== -1);
    var darkOpt = document.querySelector('[data-theme-option="dark"]');
    darkOpt.click();
    t('انتخاب تم تاریک در تنظیمات', document.documentElement.getAttribute('data-theme') === 'dark' &&
      localStorage.getItem(THEME_KEY) === 'dark' && darkOpt.classList.contains('selected'));
    var lightOpt = document.querySelector('[data-theme-option="light"]');
    lightOpt.click();
    t('انتخاب تم روشن در تنظیمات', document.documentElement.getAttribute('data-theme') === 'light');
    var bodyBefore = window.getComputedStyle(document.querySelector('.lesson-body p') || document.body).fontSize;
    document.querySelector('[data-font-option="large"]').click();
    t('انتخاب سایز بزرگ', document.documentElement.getAttribute('data-font-size') === 'large' &&
      localStorage.getItem(FONT_KEY) === 'large');
    var bodyAfter = window.getComputedStyle(document.querySelector('.lesson-body p') || document.body).fontSize;
    t('سایز بزرگ متن درس را بزرگ‌تر می‌کند', parseFloat(bodyAfter) > parseFloat(bodyBefore));
    var codeBefore = window.getComputedStyle(document.querySelector('.code-block code')).fontSize;
    t('سایز فونت اندازه کد را خراب نمی‌کند', codeBefore === '13.5px');
    document.querySelector('[data-font-option="medium"]').click();
    t('بازگشت سایز به متوسط', document.documentElement.getAttribute('data-font-size') === 'medium');
    $('checkUpdateBtn').click();
    sleep(4000).then(function () {
      var st = $('updateStatus').textContent;
      t('بررسی به‌روزرسانی پیام فارسی نشان می‌دهد', st.length > 3 &&
        (st.indexOf('به‌روز') !== -1 || st.indexOf('آفلاین') !== -1 || st.indexOf('نسخه جدید') !== -1 || st.indexOf('اینترنت') !== -1));
      t('بعد از بررسی، دکمه دوباره فعال است', !$('checkUpdateBtn').disabled);
      $('settingsBackBtn').click();
      t('بازگشت از تنظیمات به صفحه قبل (درس ۱)', !$('lessonView').hidden && $('settingsView').hidden &&
        $('lessonTitle').textContent === LESSONS[0].title);
      $('backBtn').click();
      t('بازگشت از درس به خانه', !$('homeView').hidden && $('lessonView').hidden);
      $('searchInput').value = 'چنل';
      $('searchInput').dispatchEvent(new Event('input'));
      t('جست‌وجوی «چنل» نتیجه دارد', document.querySelectorAll('.lesson-card').length > 0);
      $('searchInput').value = '';
      $('searchInput').dispatchEvent(new Event('input'));
      t('بازگشت به خانه همه فصل‌ها را نشان می‌دهد', document.querySelectorAll('.chapter').length === 8);
      applyThemeSetting(theme0 === 'dark' ? 'dark' : (theme0 === 'light' ? 'light' : 'system'));
      showHome();
      finish();
    });
  }

  renderHome();
  if (location.hash.indexOf('#lesson-') === 0) {
    var n = parseInt(location.hash.replace('#lesson-', ''), 10);
    if (n >= 1 && n <= LESSONS.length) openLesson(n);
  }
  if (location.hash === '#settings') showSettings();
  if (location.search.indexOf('test=1') !== -1) { setTimeout(runTests, 50); }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
