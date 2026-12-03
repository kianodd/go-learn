/* آموزش گولنگ — منطق اپ: نقشه راه، درس، پیشرفت، تم، جست‌وجو */
(function () {
  'use strict';
  var LESSONS = window.LESSONS || [];
  var CHAPTERS = window.CHAPTERS || [];
  var DONE_KEY = 'golearn-done-v1';
  var FONT_KEY = 'golearn-font-size-v1';

  var done = {};
  try { done = JSON.parse(localStorage.getItem(DONE_KEY) || '{}'); } catch (e) { done = {}; }
  /* مهاجرت پیشرفت (۱٫۴٫۰): درس‌ها دوباره شماره‌گذاری شدند؛ پیشرفت ذخیره‌شده
     با شناسه‌های قدیمی را با نقشه RENUMBER_MAP (از lessons.js) به شماره جدید
     منتقل کن تا پیشرفت کاربر از بین نرود. فقط یک بار اجرا می‌شود. */
  var MIGRATION_KEY = 'golearn-renumber-migrated-1.4.0';
  function migrateDone() {
    try {
      var RENUMBER_MAP = window.RENUMBER_MAP || null;
      if (RENUMBER_MAP && !localStorage.getItem(MIGRATION_KEY)) {
        var migrated = {};
        Object.keys(done).forEach(function (k) {
          var entry = RENUMBER_MAP[k];
          var nid = entry && entry.new_id;
          if (nid) migrated[nid] = true;
        });
        done = migrated;
        saveDone();
        localStorage.setItem(MIGRATION_KEY, '1');
        return true;
      }
    } catch (e) {}
    return false;
  }
  migrateDone();
  function saveDone() { try { localStorage.setItem(DONE_KEY, JSON.stringify(done)); } catch (e) {} }
  function doneCount() { return LESSONS.filter(function (l) { return done[l.id]; }).length; }
  function lessonById(id) { return LESSONS.find(function (l) { return l.id === id; }); }
  function fa(n) { return String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[+d]; }); }

  var $ = function (id) { return document.getElementById(id); };
  var homeView = $('homeView'), lessonView = $('lessonView'), settingsView = $('settingsView'), chapterView = $('chapterView');
  var currentLesson = null;
  var lastLessonId = null; // درسی که کاربر تازه از آن به لیست برگشته (برای اسکرول + هایلایت)
  var currentChapter = null, lastChapterId = null; // فصلی که باز است / تازه از آن برگشته‌ایم
  var returnTo = null; // درس از کجا باز شده: {view:'home'} یا {view:'chapter', id} — «بازگشت» به همان‌جا می‌رود
  var searchTerm = '';
  var settingsReturn = { view: 'home', lessonId: null }; // جایی که با «بازگشت» از تنظیمات برمی‌گردیم

  /* ---------- تم و سایز فونت (فقط در صفحه تنظیمات) ---------- */
  var THEME_KEY = 'golearn-theme-v1';
  /* ---------- سایز فونت: ۵ پله با کنترل + / − در تنظیمات ---------- */
  var FONT_SIZES = ['xs', 'small', 'medium', 'large', 'xl'];
  var FONT_LABELS = { xs: 'خیلی کوچک', small: 'کوچک', medium: 'متوسط', large: 'بزرگ', xl: 'خیلی بزرگ' };
  var FONT_PREVIEW_PX = { xs: '12px', small: '13px', medium: '15px', large: '18px', xl: '21px' };
  var savedThemeSetting = 'system', savedFontSize = 'medium';
  try { savedThemeSetting = localStorage.getItem(THEME_KEY) || 'system'; } catch (e) {}
  try { savedFontSize = localStorage.getItem(FONT_KEY) || 'medium'; } catch (e) {}
  if (savedThemeSetting !== 'light' && savedThemeSetting !== 'dark' && savedThemeSetting !== 'system') savedThemeSetting = 'system';
  if (FONT_SIZES.indexOf(savedFontSize) === -1) savedFontSize = 'medium';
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
    if (FONT_SIZES.indexOf(size) === -1) size = 'medium';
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
    /* استپر سایز فونت: نام پله فعلی + پیش‌نمایش با همان اندازه + غیرفعال در دو سر */
    var idx = FONT_SIZES.indexOf(savedFontSize);
    var label = $('fontCurrentLabel'), preview = $('fontCurrentPreview');
    var minus = $('fontMinusBtn'), plus = $('fontPlusBtn');
    if (label) label.textContent = FONT_LABELS[savedFontSize];
    if (preview) preview.style.fontSize = FONT_PREVIEW_PX[savedFontSize];
    if (minus) minus.disabled = idx <= 0;
    if (plus) plus.disabled = idx >= FONT_SIZES.length - 1;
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
  $('fontMinusBtn').addEventListener('click', function () {
    var i = FONT_SIZES.indexOf(savedFontSize);
    if (i > 0) applyFontSize(FONT_SIZES[i - 1]);
  });
  $('fontPlusBtn').addEventListener('click', function () {
    var i = FONT_SIZES.indexOf(savedFontSize);
    if (i < FONT_SIZES.length - 1) applyFontSize(FONT_SIZES[i + 1]);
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
      if (searchTerm) {
        var hay = (l.title + ' ' + l.body + ' ' + l.code).toLowerCase();
        if (hay.indexOf(searchTerm) === -1) return false;
      }
      return true;
    });
  }
  function makeLessonCard(l) {
    var b = document.createElement('button');
    b.className = 'lesson-card' + (done[l.id] ? ' done' : '');
    b.setAttribute('data-lesson-id', l.id);
    var cover = 'images/cover-' + String(l.id).padStart(2, '0') + '.jpg';
    b.innerHTML = '<img class="lesson-card-cover" src="' + cover + '" alt="" loading="lazy">' +
      '<span class="lesson-card-body"><span class="lesson-num">' + fa(l.id) + '</span>' +
      '<span><h3>' + l.title + '</h3><p>' + l.summary + '</p>' +
      '<span class="lvl">' + l.level + ' • ' + fa(l.min) + ' دقیقه</span></span>' +
      (done[l.id] ? '<span class="check">✓</span>' : '') + '</span>';
    b.addEventListener('click', function () { openLesson(l.id); });
    return b;
  }
  /* صفحه اول فقط کارت فصل‌هاست (هر فصل پوستر مخصوص خودش را دارد)؛ با زدن
     روی فصل، درس‌های همان فصل باز می‌شوند. جست‌وجو که فعال باشد، درس‌های
     مطابق (در همه فصل‌ها) مثل قبل گروه‌بندی‌شده نشان داده می‌شوند. */
  function renderHome() {
    var box = $('chapters');
    box.innerHTML = '';
    if (!searchTerm) {
      var grid = document.createElement('div');
      grid.className = 'chapter-grid';
      CHAPTERS.forEach(function (ch) {
        var chLessons = LESSONS.filter(function (l) { return l.ch === ch.id; });
        var chDone = chLessons.filter(function (l) { return done[l.id]; }).length;
        var pct = Math.round(chDone / chLessons.length * 100);
        var card = document.createElement('button');
        card.className = 'chapter-card';
        card.setAttribute('data-chapter-id', ch.id);
        card.innerHTML = '<img class="chapter-card-cover" src="images/chapter-' + String(ch.id).padStart(2, '0') + '.jpg" alt="" loading="lazy">' +
          '<span class="chapter-card-body"><h3>فصل ' + fa(ch.id) + ' — ' + ch.title + '</h3>' +
          '<p>' + ch.desc + '</p>' +
          '<span class="chapter-meta">' + fa(chLessons.length) + ' درس • ' + fa(chDone) + ' کامل شده</span>' +
          '<span class="chapter-progress"><span>' + fa(pct) + '٪</span><span class="bar"><i style="width:' + pct + '%"></i></span></span></span>';
        card.addEventListener('click', function () { openChapter(ch.id); });
        grid.appendChild(card);
      });
      box.appendChild(grid);
      $('noResults').hidden = true;
      updateProgress();
      return;
    }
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
      list.forEach(function (l) { grid.appendChild(makeLessonCard(l)); });
      box.appendChild(sec);
    });
    $('noResults').hidden = anyVisible;
    updateProgress();
  }

  /* ---------- نمای فصل ---------- */
  function openChapter(id, opts) {
    var ch = CHAPTERS.find(function (c) { return c.id === id; });
    if (!ch) return;
    currentChapter = ch;
    lastChapterId = id;
    var list = LESSONS.filter(function (l) { return l.ch === id; });
    var chDone = list.filter(function (l) { return done[l.id]; }).length;
    var pct = Math.round(chDone / list.length * 100);
    $('chapterPoster').src = 'images/chapter-' + String(id).padStart(2, '0') + '.jpg';
    $('chapterPoster').alt = 'پوستر فصل: ' + ch.title;
    $('chapterTitle').textContent = 'فصل ' + fa(id) + ' — ' + ch.title;
    $('chapterDesc').textContent = ch.about;
    $('chapterCount').textContent = fa(chDone) + ' از ' + fa(list.length) + ' درس';
    $('chapterBar').style.width = pct + '%';
    $('chapterPct').textContent = fa(pct) + '٪';
    var grid = $('chapterLessons');
    grid.innerHTML = '';
    list.forEach(function (l) { grid.appendChild(makeLessonCard(l)); });
    homeView.hidden = true;
    lessonView.hidden = true;
    settingsView.hidden = true;
    chapterView.hidden = false;
    window.scrollTo(0, 0);
    try {
      if (opts && opts.push === false) history.replaceState({ view: 'chapter', id: id }, '', '#chapter-' + id);
      else history.pushState({ view: 'chapter', id: id }, '', '#chapter-' + id);
    } catch (e) {}
  }
  function highlightCard(card) {
    if (!card) return;
    try { card.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { card.scrollIntoView(); }
    card.classList.add('just-visited');
    setTimeout(function () { card.classList.remove('just-visited'); }, 2500);
  }
  function backToChapters() {
    var hadChapterState = !!(window.history.state && window.history.state.view === 'chapter');
    showHome();
    highlightCard(document.querySelector('.chapter-card[data-chapter-id="' + lastChapterId + '"]'));
    if (hadChapterState) { try { history.back(); } catch (e) {} }
  }
  $('chapterBackBtn').addEventListener('click', backToChapters);

  /* ---------- نمای درس ---------- */
  function openLesson(id, opts) {
    var l = lessonById(id);
    if (!l) return;
    currentLesson = l;
    lastLessonId = id;
    /* درس از نمای فصل باز شده یا از صفحه اول؟ «بازگشت» به همان‌جا می‌رود */
    returnTo = !chapterView.hidden && currentChapter ? { view: 'chapter', id: currentChapter.id } : { view: 'home' };
    var backLabel = returnTo.view === 'chapter' ? 'بازگشت به فصل' : 'بازگشت به لیست آموزش‌ها';
    $('backBtn').textContent = '→ ' + backLabel;
    $('backToListBtn').textContent = backLabel + ' ←';
    var ch = CHAPTERS.find(function (c) { return c.id === l.ch; });
    $('lessonKicker').textContent = 'فصل ' + fa(l.ch) + ' — ' + (ch ? ch.title : '') + ' • درس ' + fa(l.id) + ' از ' + fa(LESSONS.length);
    $('lessonTitle').textContent = l.title;
    $('lessonCover').src = 'images/cover-' + String(l.id).padStart(2, '0') + '.jpg';
    $('lessonCover').alt = 'عکس عنوان درس: ' + l.title;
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
    homeView.hidden = true;
    settingsView.hidden = true;
    chapterView.hidden = true;
    lessonView.hidden = false;
    window.scrollTo(0, 0);
    // هر باز کردن درس یک ورودی تاریخچه می‌سازد تا دکمه برگشت مرورگر/گوشی هم به لیست برگردد
    try {
      if (opts && opts.push === false) history.replaceState({ view: 'lesson', id: id, from: returnTo }, '', '#lesson-' + id);
      else history.pushState({ view: 'lesson', id: id, from: returnTo }, '', '#lesson-' + id);
    } catch (e) {}
  }
  /* ---------- کوییز مرحله‌ای (فقط برای یادگیری؛ در پیشرفت حساب نمی‌شود) ----------
     در هر لحظه فقط یک سوال دیده می‌شود؛ بعد از جواب، «سوال بعدی» می‌آید و در انتها
     نتیجه کلی «X از ۳» با دکمه «تلاش دوباره» نشان داده می‌شود. */
  function renderQuiz(l) {
    var box = $('quizQuestions');
    box.innerHTML = '';
    var quiz = l.quiz || [];
    var correct = 0, qi = 0;
    function showQuestion() {
      box.innerHTML = '';
      if (qi >= quiz.length) { showResult(); return; }
      var item = quiz[qi];
      var qDiv = document.createElement('div');
      qDiv.className = 'quiz-q';
      var prog = document.createElement('p');
      prog.className = 'quiz-progress';
      prog.textContent = 'سوال ' + fa(qi + 1) + ' از ' + fa(quiz.length);
      qDiv.appendChild(prog);
      var qText = document.createElement('p');
      qText.textContent = item.q;
      qDiv.appendChild(qText);
      var opts = document.createElement('div');
      opts.className = 'quiz-opts';
      var why = document.createElement('p');
      why.className = 'quiz-why';
      why.hidden = true;
      var nextWrap = document.createElement('div');
      nextWrap.className = 'quiz-next';
      nextWrap.hidden = true;
      var nextBtn = document.createElement('button');
      nextBtn.className = 'btn primary';
      nextBtn.type = 'button';
      nextBtn.textContent = qi === quiz.length - 1 ? 'دیدن نتیجه' : 'سوال بعدی';
      nextBtn.addEventListener('click', function () { qi++; showQuestion(); });
      nextWrap.appendChild(nextBtn);
      item.options.forEach(function (opt, oi) {
        var b = document.createElement('button');
        b.className = 'quiz-opt';
        b.type = 'button';
        b.textContent = opt;
        b.addEventListener('click', function () {
          if (b.disabled) return;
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
          nextWrap.hidden = false;
          $('quizScore').textContent = fa(correct) + ' از ' + fa(quiz.length) + ' درست';
        });
        opts.appendChild(b);
      });
      qDiv.appendChild(opts);
      qDiv.appendChild(why);
      qDiv.appendChild(nextWrap);
      box.appendChild(qDiv);
      $('quizScore').textContent = 'سوال ' + fa(qi + 1) + ' از ' + fa(quiz.length);
    }
    function showResult() {
      box.innerHTML = '';
      var res = document.createElement('div');
      res.className = 'quiz-result';
      var p = document.createElement('p');
      p.textContent = 'نتیجه کوییز: ' + fa(correct) + ' از ' + fa(quiz.length) + ' درست';
      var retry = document.createElement('button');
      retry.className = 'btn ghost';
      retry.type = 'button';
      retry.textContent = 'تلاش دوباره';
      retry.addEventListener('click', function () { correct = 0; qi = 0; showQuestion(); });
      res.appendChild(p);
      res.appendChild(retry);
      box.appendChild(res);
      $('quizScore').textContent = fa(correct) + ' از ' + fa(quiz.length) + ' درست';
    }
    showQuestion();
  }

  function syncDoneBtn() {
    var b = $('doneBtn');
    if (!currentLesson) return;
    if (done[currentLesson.id]) { b.textContent = 'کامل کردی ✓ (لغو)'; b.classList.add('done'); }
    else { b.textContent = 'این درس را کامل کردم ✓'; b.classList.remove('done'); }
  }
  /* ---------- بازگشت به لیست آموزش‌ها ----------
     دکمه‌های «درس بعدی/قبلی» حذف شده‌اند؛ تنها مسیر برگشت، دکمه «بازگشت به لیست
     آموزش‌ها» است. بعد از برگشت، لیست به همان درس اسکرول می‌شود و کارتش با حلقه
     مشخص می‌شود تا کاربر سریع درس بعدی را پیدا کند. */
  function showHome(scrollToId) {
    lessonView.hidden = true;
    settingsView.hidden = true;
    chapterView.hidden = true;
    homeView.hidden = false;
    currentLesson = null;
    currentChapter = null;
    renderHome();
    window.scrollTo(0, 0);
    var target = scrollToId || lastLessonId;
    if (target) {
      var card = document.querySelector('.lesson-card[data-lesson-id="' + target + '"]');
      if (!card) {
        var tl = lessonById(target);
        if (tl) card = document.querySelector('.chapter-card[data-chapter-id="' + tl.ch + '"]');
      }
      highlightCard(card);
    }
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
  }
  function backToList() {
    if (currentLesson) lastLessonId = currentLesson.id;
    var hadLessonState = !!(window.history.state && window.history.state.view === 'lesson');
    var from = returnTo || (window.history.state && window.history.state.from);
    if (from && from.view === 'chapter') {
      openChapter(from.id, { push: false });
      highlightCard(document.querySelector('#chapterLessons .lesson-card[data-lesson-id="' + lastLessonId + '"]'));
    } else {
      showHome(lastLessonId);
    }
    // ورودی تاریخچه‌ای که openLesson ساخته بود را مصرف کن تا انباشته نشود؛
    // popstate بعدش دوباره showHome را صدا می‌زند (بی‌ضرر است).
    if (hadLessonState) { try { history.back(); } catch (e) {} }
  }
  // دکمه برگشت مرورگر/گوشی: از درس به لیست (با اسکرول + هایلایت)، از لیست کاری نمی‌کند
  window.addEventListener('popstate', function (e) {
    var st = e.state;
    if (st && st.view === 'chapter' && CHAPTERS.find(function (c) { return c.id === st.id; })) { openChapter(st.id, { push: false }); return; }
    if (st && st.view === 'lesson' && lessonById(st.id)) { returnTo = st.from || null; openLesson(st.id, { push: false }); return; }
    if (!lessonView.hidden || !settingsView.hidden || !chapterView.hidden) showHome(lastLessonId);
  });

  /* ---------- نمای تنظیمات ---------- */
  function showSettings() {
    settingsReturn = !chapterView.hidden && currentChapter
      ? { view: 'chapter', chapterId: currentChapter.id }
      : (!lessonView.hidden && currentLesson
        ? { view: 'lesson', lessonId: currentLesson.id }
        : { view: 'home', lessonId: null });
    homeView.hidden = true;
    lessonView.hidden = true;
    chapterView.hidden = true;
    settingsView.hidden = false;
    syncSettingOptions();
    syncRefreshUI();
    $('installedVersion').textContent = window.APP_VERSION ? 'نسخه ' + window.APP_VERSION : '—';
    window.scrollTo(0, 0);
    try { history.replaceState(null, '', '#settings'); } catch (e) {}
  }
  function backFromSettings() {
    settingsView.hidden = true;
    if (settingsReturn.view === 'chapter' && settingsReturn.chapterId) openChapter(settingsReturn.chapterId, { push: false });
    else if (settingsReturn.view === 'lesson' && settingsReturn.lessonId) openLesson(settingsReturn.lessonId, { push: false });
    else showHome();
  }
  $('settingsBtn').addEventListener('click', showSettings);
  $('settingsBackBtn').addEventListener('click', backFromSettings);

  $('homeBtn').addEventListener('click', function () { if (currentLesson) backToList(); else showHome(); });
  $('backBtn').addEventListener('click', backToList);
  $('backToListBtn').addEventListener('click', backToList);
  $('doneBtn').addEventListener('click', function () {
    if (!currentLesson) return;
    if (done[currentLesson.id]) delete done[currentLesson.id]; else done[currentLesson.id] = true;
    saveDone(); syncDoneBtn(); updateProgress();
    syncSaveSoon(); // اگر کد سینک دارد، پیشرفت کمی بعد به سرور می‌رود
  });
  // دکمه‌های «درس قبلی/بعدی» حذف شده‌اند؛ ناوبری فقط «بازگشت به لیست آموزش‌ها» است.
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

  if (window.APP_VERSION) $('appVersion').textContent = window.APP_VERSION;

  /* ---------- همگام‌سازی پیشرفت با کد عددی (TiDB Data Service) ----------
     Data App جدا «golearn-sync» با دو endpoint ثابت (get/save) و کلید
     ReadAndWrite همان اپ؛ کلید به دیتابیس devx دسترسی ندارد و endpointها
     فقط همین دو SQL ثابت را اجرا می‌کنند، پس کسی با کلید نمی‌تواند جدول
     دیگری را بخواند یا SQL دلخواه بزند. کد ۸ رقمی فقط کلید جست‌وجوست؛
     هر کس کد را داشته باشد می‌تواند آن پیشرفت را ببیند/عوض کند. */
  var SYNC_CODE_KEY = 'golearn-sync-code-v1';
  var SYNC_UPDATED_KEY = 'golearn-sync-updated-v1';
  var SYNC_CONFIG = { appId: 'dataapp-QIddLhxy', pub: '03LS8CP0', priv: '23aa88f6-f8ea-471a-9f39-dc8cb6f93e88' };
  var SYNC_BASE = 'https://ap-southeast-1.data.tidbcloud.com/api/v1beta/app/';
  var syncCode = '';
  try { syncCode = localStorage.getItem(SYNC_CODE_KEY) || ''; } catch (e) {}
  function faToEnDigits(s) {
    return String(s || '').replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
  }
  function normalizeCode(s) {
    var c = faToEnDigits(s).replace(/\D/g, '');
    return c.length === 8 ? c : '';
  }
  function generateCode() {
    var buf = new Uint32Array(1);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(buf);
    else buf[0] = Math.floor(Math.random() * 4294967295);
    return String(10000000 + (buf[0] % 90000000));
  }
  function buildPayload() {
    var ids = Object.keys(done).map(Number).filter(function (n) { return n >= 1 && n <= 480; }).sort(function (a, b) { return a - b; });
    return { v: 1, completed: ids, theme: savedThemeSetting, font: savedFontSize, updatedAt: new Date().toISOString() };
  }
  function mergePayload(local, remote) {
    var out = { v: 1, completed: [], theme: local.theme, font: local.font, updatedAt: local.updatedAt };
    var set = {};
    (local.completed || []).concat(remote.completed || []).forEach(function (id) { if (id >= 1 && id <= 480) set[id] = true; });
    out.completed = Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
    if (remote.updatedAt && (!local.updatedAt || remote.updatedAt > local.updatedAt)) {
      if (remote.theme) out.theme = remote.theme;
      if (remote.font) out.font = remote.font;
      out.updatedAt = remote.updatedAt;
    }
    return out;
  }
  function applyPayload(p) {
    done = {};
    (p.completed || []).forEach(function (id) { done[id] = true; });
    saveDone();
    if (p.theme && ['light', 'dark', 'system'].indexOf(p.theme) !== -1) applyThemeSetting(p.theme);
    if (p.font && FONT_SIZES.indexOf(p.font) !== -1) applyFontSize(p.font);
    try { localStorage.setItem(SYNC_UPDATED_KEY, p.updatedAt || ''); } catch (e) {}
    updateProgress();
    if (!$('lessonView').hidden && currentLesson) syncDoneBtn();
    if (!$('homeView').hidden) renderHome();
  }
  function syncSetStatus(msg, kind) {
    var el = $('syncStatus');
    if (!el) return;
    el.textContent = msg;
    el.className = 'update-status ' + (kind || 'info');
  }
  function syncRefreshUI() {
    var has = !!syncCode;
    $('syncNoCode').hidden = has;
    $('syncHasCode').hidden = !has;
    if (has) $('syncCodeShown').textContent = fa(syncCode);
  }
  function syncCall(path, params) {
    var isSave = path === '/sync/save';
    var url = SYNC_BASE + SYNC_CONFIG.appId + '/endpoint' + path;
    var opts = { method: isSave ? 'POST' : 'GET',
      headers: { Authorization: 'Basic ' + btoa(SYNC_CONFIG.pub + ':' + SYNC_CONFIG.priv) } };
    if (isSave) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(params);
    } else {
      url += '?' + Object.keys(params).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
    }
    return fetch(url, opts)
      .then(function (res) { return res.text().then(function (text) {
        var json = null; try { json = JSON.parse(text); } catch (e) {}
        if (!res.ok) throw new Error('سرور ' + res.status);
        var d = (json && json.data) || {};
        if (d.result && d.result.code && Number(d.result.code) !== 200) throw new Error('سرور ' + d.result.code);
        return Array.isArray(d.rows) ? d.rows : [];
      }); });
  }
  function syncSave(code, payload) {
    var body = JSON.stringify(payload);
    if (body.length > 10000) return Promise.reject(new Error('پیشرفت خیلی بزرگ است'));
    return syncCall('/sync/save', { code: code, data: body }).then(function () {
      try { localStorage.setItem(SYNC_UPDATED_KEY, payload.updatedAt); } catch (e) {}
    });
  }
  function syncLoadRemote(code) {
    return syncCall('/sync/get', { code: code }).then(function (rows) {
      if (!rows.length) return null;
      var raw = rows[0].data;
      if (typeof raw === 'string') { try { return JSON.parse(raw); } catch (e) { return null; } }
      return raw;
    });
  }
  function syncSaveQuiet() {
    if (!syncCode || !SYNC_CONFIG.appId || SYNC_CONFIG.appId === 'SYNC_APP_ID') return;
    syncSave(syncCode, buildPayload()).catch(function () { /* خطا فقط در تنظیمات نشان داده می‌شود */ });
  }
  var syncSaveTimer = null;
  function syncSaveSoon() {
    if (syncSaveTimer) clearTimeout(syncSaveTimer);
    syncSaveTimer = setTimeout(syncSaveQuiet, 1200);
  }
  function syncLoadIntoApp(code) {
    syncSetStatus('در حال بارگذاری پیشرفت…', 'info');
    return syncLoadRemote(code).then(function (remote) {
      if (!remote) { syncSetStatus('کدی با این شماره پیدا نشد. شماره را دوباره چک کن.', 'error'); return false; }
      var local = buildPayload();
      try { local.updatedAt = localStorage.getItem(SYNC_UPDATED_KEY) || local.updatedAt; } catch (e) {}
      var merged = mergePayload(local, remote);
      applyPayload(merged);
      if (JSON.stringify(merged.completed) !== JSON.stringify(remote.completed) ||
          merged.theme !== remote.theme || merged.font !== remote.font) {
        syncSave(code, merged).catch(function () {});
      }
      syncSetStatus('پیشرفت لود شد ✓ — ' + fa(merged.completed.length) + ' درس کامل شده.', 'ok');
      return true;
    }).catch(function () {
      syncSetStatus('بارگذاری ممکن نشد — به اینترنت وصل نیستی یا سرور در دسترس نیست.', 'error');
      return false;
    });
  }
  function syncCreateCode() {
    syncSetStatus('در حال ساختن کد…', 'info');
    var btn = $('syncCreateBtn');
    btn.disabled = true;
    var tries = 0;
    function attempt() {
      var code = generateCode();
      tries++;
      return syncLoadRemote(code).then(function (existing) {
        if (existing) {
          if (tries >= 5) throw new Error('busy');
          return attempt();
        }
        return syncSave(code, buildPayload()).then(function () {
          syncCode = code;
          try { localStorage.setItem(SYNC_CODE_KEY, code); } catch (e) {}
          syncRefreshUI();
          syncSetStatus('کد تو ساخته شد: ' + fa(code) + ' — آن را نگه دار؛ با همین کد روی دستگاه دیگر پیشرفتت لود می‌شود.', 'ok');
        });
      });
    }
    return attempt().catch(function () {
      syncSetStatus('ساختن کد ممکن نشد — اینترنت را چک کن و دوباره تلاش کن.', 'error');
    }).then(function () { btn.disabled = false; });
  }
  $('syncCreateBtn').addEventListener('click', syncCreateCode);
  $('syncLoadBtn').addEventListener('click', function () {
    var code = normalizeCode($('syncCodeInput').value);
    if (!code) { syncSetStatus('کد باید ۸ رقم باشد.', 'error'); return; }
    syncLoadIntoApp(code).then(function (ok) {
      if (ok) {
        syncCode = code;
        try { localStorage.setItem(SYNC_CODE_KEY, code); } catch (e) {}
        syncRefreshUI();
      }
    });
  });
  $('syncSaveBtn').addEventListener('click', function () {
    syncSetStatus('در حال ذخیره…', 'info');
    syncSave(syncCode, buildPayload()).then(function () {
      syncSetStatus('پیشرفت ذخیره شد ✓ — حالا با همین کد روی دستگاه دیگر لود می‌شود.', 'ok');
    }).catch(function () {
      syncSetStatus('ذخیره ممکن نشد — اینترنت را چک کن و دوباره تلاش کن.', 'error');
    });
  });
  $('syncReloadBtn').addEventListener('click', function () { syncLoadIntoApp(syncCode); });
  $('syncUnlinkBtn').addEventListener('click', function () {
    if (!window.confirm('اتصال این دستگاه از کد قطع شود؟ پیشرفت روی سرور می‌ماند و با همان کد دوباره می‌توانی وصل شوی.')) return;
    syncCode = '';
    try { localStorage.removeItem(SYNC_CODE_KEY); } catch (e) {}
    syncRefreshUI();
    syncSetStatus('از کد جدا شدی؛ برای سینک دوباره کد را بزن یا کد جدید بساز.', 'info');
  });
  syncRefreshUI();
  /* اگر قبلاً کد دارد، در شروع یک بار پیشرفت را از سرور بگیر و ادغام کن */
  if (syncCode) {
    syncLoadRemote(syncCode).then(function (remote) {
      if (!remote) return;
      var local = buildPayload();
      try { local.updatedAt = localStorage.getItem(SYNC_UPDATED_KEY) || local.updatedAt; } catch (e) {}
      var merged = mergePayload(local, remote);
      if (JSON.stringify(merged) !== JSON.stringify(local)) applyPayload(merged);
    }).catch(function () {});
  }
  window.__sync = { normalizeCode: normalizeCode, generateCode: generateCode, buildPayload: buildPayload, mergePayload: mergePayload };

  /* ---------- بررسی و اعمال به‌روزرسانی (فقط در تنظیمات) ---------- */
  function setUpdateStatus(msg, kind) {
    var el = $('updateStatus');
    el.textContent = msg;
    el.className = 'update-status ' + (kind || 'info');
  }
  /* نوار پیشرفت دانلود نسخه جدید: سرویس‌ورکر موقع نصب بعد از هر دسته فایل
     پیام UPDATE_PROGRESS می‌فرستد و این نوار درصد + تعداد فایل را نشان می‌دهد.
     فایل‌های بدون تغییر هم در done حساب می‌شوند، پس آپدیت کوچک سریع جلو می‌رود. */
  function showUpdateProgress(done, total) {
    var wrap = $('updateProgressWrap'), bar = $('updateProgressBar'), txt = $('updateProgressText');
    if (!wrap || !bar || !txt) return;
    var pct = total > 0 ? Math.round((done / total) * 100) : 0;
    wrap.hidden = false;
    bar.value = pct;
    txt.textContent = total > 0
      ? 'در حال دانلود نسخه جدید… ' + pct + '٪ (' + done + ' از ' + total + ' فایل)'
      : 'در حال دانلود نسخه جدید…';
  }
  function hideUpdateProgress() { var wrap = $('updateProgressWrap'); if (wrap) wrap.hidden = true; }
  /* نگهبان به‌روزرسانی سرویس‌ورکر: شنونده‌ها را باید «قبل» از reg.update وصل
     کرد؛ وگرنه رویداد updatefound که همان موقع شلیک می‌شود از دست می‌رود و
     دکمه برای همیشه می‌گوید «هنوز دانلود نشده» (باگ نسخه‌های تا ۲٫۲٫۰).
     این نگهبان فقط گوش می‌دهد و چیزی را منتظر نمی‌ماند؛ صبر کردن واقعی را
     checkForUpdate فقط وقتی نسخه جدید هست شروع می‌کند. */
  function armUpdateWatcher(reg) {
    var settled = false, resolveFn, promise = new Promise(function (res) { resolveFn = res; });
    function settle(ok) { if (!settled) { settled = true; resolveFn(ok); } }
    function watch(w) {
      if (!w) return;
      if (w.state === 'installed' && reg.waiting) { settle(true); return; }
      w.addEventListener('statechange', function () {
        if (w.state === 'installed' && reg.waiting) settle(true);
      });
    }
    if (reg.waiting) settle(true);
    watch(reg.installing);
    try { reg.addEventListener('updatefound', function () { watch(reg.installing); }); } catch (e) {}
    return { promise: promise, cancel: function () { settle(false); } };
  }
  function offerApply(reg) {
    hideUpdateProgress();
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
    var watcher = null;
    var regPromise = Promise.resolve(null);
    if ('serviceWorker' in navigator) {
      regPromise = navigator.serviceWorker.getRegistration()
        .then(function (reg) {
          if (!reg) return null;
          watcher = armUpdateWatcher(reg); // شنونده قبل از update، نه بعدش
          return reg.update().then(function () { return reg; }, function () { return reg; });
        })
        .catch(function () { return null; });
    }
    return regPromise.then(function (reg) {
      if (reg && reg.waiting) { if (watcher) watcher.cancel(); offerApply(reg); return; }
      return fetch('version.json', { cache: 'no-store' }).then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        return res.json();
      }).then(function (data) {
        var latest = String((data && data.version) || '');
        var current = String(window.APP_VERSION || '');
        if (reg && reg.waiting) { if (watcher) watcher.cancel(); offerApply(reg); return; }
        if (latest && current && latest !== current) {
          if (reg && watcher) {
            /* دانلود نسخه جدید ۳۶ مگابایت عکس و فایل است؛ روی موبایل ممکن است
               یکی دو دقیقه طول بکشد — تا ۱۲۰ ثانیه صبر کن و وضعیت را نشان بده */
            var waited = 0;
            setUpdateStatus('در حال دانلود نسخه جدید (' + latest + ')… لطفاً همین صفحه را باز نگه دار.', 'info');
            showUpdateProgress(0, 0);
            var tick = setInterval(function () {
              waited += 15;
              setUpdateStatus('در حال دانلود نسخه جدید (' + latest + ')… ' + waited + ' ثانیه گذشت؛ لطفاً صفحه را باز نگه دار.', 'info');
            }, 15000);
            var timeout = setTimeout(function () { watcher.cancel(); }, 120000);
            return watcher.promise.then(function (ready) {
              clearInterval(tick); clearTimeout(timeout);
              if (ready) offerApply(reg);
              else { hideUpdateProgress(); setUpdateStatus('دانلود نسخه جدید (' + latest + ') هنوز تمام نشده؛ دانلود در پس‌زمینه ادامه دارد — چند دقیقه دیگر دوباره بررسی کن.', 'info'); }
            });
          }
          setUpdateStatus('نسخه جدید (' + latest + ') منتشر شده است؛ برای گرفتن آن صفحه را رفرش کن.', 'info');
        } else {
          if (watcher) watcher.cancel();
          hideUpdateProgress();
          setUpdateStatus('به‌روز هستی ✓ — نسخه ' + (current || latest) + ' آخرین نسخه است.', 'ok');
        }
      });
    }).catch(function () {
      if (watcher) watcher.cancel();
      hideUpdateProgress();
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
    t('تعداد درس‌ها ۴۸۰ است', LESSONS.length === 480);
    t('تعداد فصل‌ها ۱۸ است', CHAPTERS.length === 18);
    t('همه درس‌ها عنوان دارند', LESSONS.every(function (l) { return l.title && l.title.length > 2; }));
    t('همه درس‌ها متن آموزشی دارند', LESSONS.every(function (l) { return l.body && l.body.length > 80; }));
    t('همه درس‌ها کد دارند', LESSONS.every(function (l) { return l.code && l.code.length > 20; }));
    t('همه درس‌ها نکته و تمرین دارند', LESSONS.every(function (l) { return l.tip && l.ex; }));
    t('هیچ undefined در رندر نیست', document.body.innerHTML.indexOf('undefined') === -1);
    t('بدون سرریز افقی', document.documentElement.scrollWidth <= window.innerWidth + 1);
    t('هایلایتر کلمه کلیدی را رنگ می‌کند', highlight('package main').indexOf('tok-k') !== -1);
    openLesson(1);
    t('دکمه‌های درس بعدی/قبلی حذف شده‌اند', !$('prevBtn') && !$('nextBtn'));
    t('دکمه بازگشت به لیست آموزش‌ها بالا و پایین درس هست', (function () {
      return $('backBtn') && $('backToListBtn') &&
        $('backBtn').textContent.indexOf('لیست آموزش‌ها') !== -1 &&
        $('backToListBtn').textContent.indexOf('لیست آموزش‌ها') !== -1;
    })());
    t('عکس عنوان درس ۱ تنظیم شده است', (function () {
      var im = $('lessonCover');
      return im && im.getAttribute('src') === 'images/cover-01.jpg' && im.alt.indexOf(LESSONS[0].title) !== -1;
    })());
    t('عکس گوفر رسمی در هدر و هیرو هست', (function () {
      var b = document.querySelector('.brand-gopher');
      var h = document.querySelector('.gopher-big');
      return b && b.getAttribute('src') === 'images/gopher-official.png' &&
        h && h.getAttribute('src') === 'images/gopher-official.png';
    })());
    /* تست کامل‌کردن درس باید مستقل از وضعیت قبلی درس ۱ باشد: اگر درس ۱
       از قبل (مثلاً از سینک) کامل شده، اول خالی‌اش کن و آخر برگردان */
    var done1Before = !!done[1];
    if (done[1]) { delete done[1]; saveDone(); syncDoneBtn(); updateProgress(); }
    var before = doneCount();
    if (!done[1]) { $('doneBtn').click(); }
    t('کامل‌کردن درس درصد را بالا می‌برد', doneCount() === before + 1 && $('ringPct').textContent.indexOf('٪') !== -1);
    if (done[1]) { $('doneBtn').click(); }
    t('لغو کامل‌کردن برمی‌گردد', doneCount() === before);
    if (done1Before) { done[1] = true; saveDone(); syncDoneBtn(); updateProgress(); }
    /* تست عکس گوفر زیر نکته‌ها */
    t('همه نکته‌های درون‌متنی درس عکس گوفر زیرشان دارند', (function () {
      var tips = document.querySelectorAll('.tip-inline');
      if (tips.length !== 2) return false;
      for (var i = 0; i < tips.length; i++) {
        if (!tips[i].querySelector('img.tip-gopher-below[src="images/gopher-official.png"]')) return false;
      }
      return true;
    })());
    t('نکته گوفر پایانی هم عکس گوفر زیر متن دارد', !!document.querySelector('.tip img.tip-gopher-below[src="images/gopher-official.png"]'));
    t('عکس گوفر زیر متن نکته است، نه کنارش', (function () {
      var tip = document.querySelector('.tip');
      var img = tip.querySelector('img.tip-gopher-below');
      var txt = tip.querySelector('.tip-text');
      return !!(img && txt && (img.compareDocumentPosition(txt) & Node.DOCUMENT_POSITION_PRECEDING));
    })());
    /* تست پالت کد در دو تم */
    t('رنگ‌بندی کد در تم روشن و تاریک فرق می‌کند', (function () {
      var codeEl = document.querySelector('.code-block');
      var tok = document.querySelector('.code-block code .tok-k');
      if (!codeEl || !tok) return false;
      var savedBefore = savedThemeSetting;
      var cur = document.documentElement.getAttribute('data-theme');
      var bg1 = window.getComputedStyle(codeEl).backgroundColor;
      var col1 = window.getComputedStyle(tok).color;
      applyThemeSetting(cur === 'dark' ? 'light' : 'dark', false);
      var bg2 = window.getComputedStyle(codeEl).backgroundColor;
      var col2 = window.getComputedStyle(tok).color;
      applyThemeSetting(savedBefore, false);
      return bg1 !== bg2 && col1 !== col2;
    })());
    /* تست یکدستی بلوک کد درون‌متنی با بلوک کد اصلی (باگ اسکرین‌شات کاربر:
       قبلاً <code> داخل pre چیپ inline-block با پس‌زمینه --surface2 بود و فقط
       به‌اندازه طولانی‌ترین خط رنگ می‌شد — نیمه چپ فیروزه‌ای، نیمه راست مشکی) */
    t('کد درون‌متنی تمام‌عرض و هم‌استایل بلوک کد اصلی است (هر دو تم)', (function () {
      function check() {
        var pre = document.querySelector('.code-sample');
        var code = pre && pre.querySelector('code');
        var main = document.querySelector('.code-block');
        if (!pre || !code || !main) return false;
        var csPre = window.getComputedStyle(pre), csCode = window.getComputedStyle(code),
            csMain = window.getComputedStyle(main), csMainCode = window.getComputedStyle(main.querySelector('code'));
        if (csPre.backgroundColor !== csMain.backgroundColor) return false;
        if (csPre.borderRadius !== csMain.borderRadius) return false;
        if (csCode.backgroundColor !== 'rgba(0, 0, 0, 0)' && csCode.backgroundColor !== 'transparent') return false;
        if (csCode.fontSize !== csMainCode.fontSize) return false;
        var preW = pre.getBoundingClientRect().width, codeW = code.getBoundingClientRect().width;
        if (codeW < preW - 40) return false; // کد باید تقریباً تمام عرض pre باشد، نه فقط طولانی‌ترین خط
        var out = document.querySelector('.output-sample');
        var outMain = document.querySelector('.output-block');
        if (!out || !outMain) return false;
        if (window.getComputedStyle(out).backgroundColor !== window.getComputedStyle(outMain).backgroundColor) return false;
        if (window.getComputedStyle(out).borderRadius !== window.getComputedStyle(outMain).borderRadius) return false;
        return true;
      }
      var saved = savedThemeSetting;
      var ok1 = check();
      applyThemeSetting(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', false);
      var ok2 = check();
      applyThemeSetting(saved, false);
      return ok1 && ok2;
    })());
    /* تست کوییز مرحله‌ای */
    var doneBeforeQuiz = doneCount();
    t('کوییز در هر لحظه فقط یک سوال نشان می‌دهد', document.querySelectorAll('.quiz-q').length === 1);
    t('نشانگر پیشرفت کوییز «سوال ۱ از ۳» است', (function () {
      var p = document.querySelector('.quiz-progress');
      return p && p.textContent.indexOf('۱ از ۳') !== -1;
    })());
    var q0opts = document.querySelectorAll('.quiz-q .quiz-opt');
    t('سوال اول کوییز ۴ گزینه دارد', q0opts.length === 4);
    q0opts[LESSONS[0].quiz[0].answer].click();
    t('جواب درست کوییز سبز و توضیح را نشان می‌دهد',
      q0opts[LESSONS[0].quiz[0].answer].classList.contains('correct') &&
      !document.querySelector('.quiz-why').hidden &&
      document.querySelector('.quiz-why').textContent.indexOf(LESSONS[0].quiz[0].why.slice(0, 12)) !== -1);
    t('بعد از جواب، دکمه «سوال بعدی» می‌آید', (function () {
      var w = document.querySelector('.quiz-next');
      var b = w && w.querySelector('button');
      return w && !w.hidden && b && b.textContent.indexOf('سوال بعدی') !== -1;
    })());
    t('امتیاز کوییز بعد از یک جواب درست', $('quizScore').textContent.indexOf('۱ از ۳ درست') !== -1);
    document.querySelector('.quiz-next button').click();
    t('دکمه «سوال بعدی» فقط سوال ۲ را نشان می‌دهد',
      document.querySelectorAll('.quiz-q').length === 1 &&
      document.querySelector('.quiz-progress').textContent.indexOf('۲ از ۳') !== -1);
    var q1opts = document.querySelectorAll('.quiz-q .quiz-opt');
    var wrongIdx = (LESSONS[0].quiz[1].answer + 1) % 4;
    q1opts[wrongIdx].click();
    t('جواب غلط کوییز قرمز و جواب درست را مشخص می‌کند',
      q1opts[wrongIdx].classList.contains('wrong') &&
      q1opts[LESSONS[0].quiz[1].answer].classList.contains('correct') &&
      !document.querySelector('.quiz-why').hidden);
    document.querySelector('.quiz-next button').click();
    t('بعد از «سوال بعدی»، سوال ۳ نشان داده می‌شود',
      document.querySelectorAll('.quiz-q').length === 1 &&
      document.querySelector('.quiz-progress').textContent.indexOf('۳ از ۳') !== -1);
    var q2opts = document.querySelectorAll('.quiz-q .quiz-opt');
    q2opts[LESSONS[0].quiz[2].answer].click();
    t('بعد از سوال آخر دکمه «دیدن نتیجه» می‌آید', (function () {
      var b = document.querySelector('.quiz-next button');
      return b && b.textContent.indexOf('دیدن نتیجه') !== -1;
    })());
    document.querySelector('.quiz-next button').click();
    t('نتیجه نهایی «۲ از ۳ درست» نشان داده می‌شود', (function () {
      var r = document.querySelector('.quiz-result');
      return r && r.textContent.indexOf('۲ از ۳') !== -1;
    })());
    t('دکمه «تلاش دوباره» در نتیجه هست', (function () {
      var b = document.querySelector('.quiz-result button');
      return b && b.textContent.indexOf('تلاش دوباره') !== -1;
    })());
    document.querySelector('.quiz-result button').click();
    t('«تلاش دوباره» کوییز را از سوال ۱ شروع می‌کند',
      document.querySelectorAll('.quiz-q').length === 1 &&
      document.querySelector('.quiz-progress').textContent.indexOf('۱ از ۳') !== -1 &&
      $('quizScore').textContent.indexOf('سوال ۱ از ۳') !== -1);
    t('کوییز در پروگرس ترکر حساب نمی‌شود', doneCount() === doneBeforeQuiz);
    t('همه ۳۰۰ درس کوییز ۳ سواله دارند', LESSONS.every(function (l) {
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
      var outsiders = document.querySelectorAll('[data-theme-option], #fontMinusBtn, #fontPlusBtn, #themeBtn');
      for (var i = 0; i < outsiders.length; i++) {
        if (!outsiders[i].closest('#settingsView')) return false;
      }
      return outsiders.length > 0;
    })());
    $('settingsBtn').click();
    t('باز شدن صفحه تنظیمات', !$('settingsView').hidden && homeView.hidden);
    t('نسخه نصب‌شده در تنظیمات نشان داده می‌شود', $('installedVersion').textContent.indexOf(window.APP_VERSION) !== -1);
    t('نوار پیشرفت دانلود در تنظیمات هست و اول مخفی است', !!$('updateProgressBar') && !!$('updateProgressWrap') && $('updateProgressWrap').hidden);
    var darkOpt = document.querySelector('[data-theme-option="dark"]');
    darkOpt.click();
    t('انتخاب تم تاریک در تنظیمات', document.documentElement.getAttribute('data-theme') === 'dark' &&
      localStorage.getItem(THEME_KEY) === 'dark' && darkOpt.classList.contains('selected'));
    var lightOpt = document.querySelector('[data-theme-option="light"]');
    lightOpt.click();
    t('انتخاب تم روشن در تنظیمات', document.documentElement.getAttribute('data-theme') === 'light');
    var bodyBefore = window.getComputedStyle(document.querySelector('.lesson-body p') || document.body).fontSize;
    $('fontPlusBtn').click();
    t('دکمه + سایز را یک پله بزرگ می‌کند', document.documentElement.getAttribute('data-font-size') === 'large' &&
      localStorage.getItem(FONT_KEY) === 'large' && $('fontCurrentLabel').textContent.indexOf('بزرگ') !== -1);
    var bodyAfter = window.getComputedStyle(document.querySelector('.lesson-body p') || document.body).fontSize;
    t('سایز بزرگ متن درس را بزرگ‌تر می‌کند', parseFloat(bodyAfter) > parseFloat(bodyBefore));
    var codeBefore = window.getComputedStyle(document.querySelector('.code-block code')).fontSize;
    t('سایز فونت اندازه کد را خراب نمی‌کند', codeBefore === '13.5px');
    $('fontPlusBtn').click();
    t('دکمه + به خیلی بزرگ می‌رسد و بعد غیرفعال می‌شود',
      document.documentElement.getAttribute('data-font-size') === 'xl' && $('fontPlusBtn').disabled);
    $('fontMinusBtn').click(); $('fontMinusBtn').click(); $('fontMinusBtn').click(); $('fontMinusBtn').click();
    t('دکمه − چهار پله به خیلی کوچک می‌رسد و بعد غیرفعال می‌شود',
      document.documentElement.getAttribute('data-font-size') === 'xs' && $('fontMinusBtn').disabled &&
      $('fontCurrentLabel').textContent.indexOf('خیلی کوچک') !== -1);
    t('در پله خیلی کوچک متن درس نمی‌شکند (بدون سرریز افقی)', document.documentElement.scrollWidth <= window.innerWidth + 1);
    $('fontPlusBtn').click(); $('fontPlusBtn').click();
    t('بازگشت سایز به متوسط با +', document.documentElement.getAttribute('data-font-size') === 'medium');
    $('checkUpdateBtn').click();
    sleep(4000).then(function () {
      var st = $('updateStatus').textContent;
      t('بررسی به‌روزرسانی پیام فارسی نشان می‌دهد', st.length > 3 &&
        (st.indexOf('به‌روز') !== -1 || st.indexOf('آفلاین') !== -1 || st.indexOf('نسخه جدید') !== -1 || st.indexOf('اینترنت') !== -1));
      t('بعد از بررسی، دکمه دوباره فعال است یا دانلود در جریان است (با نوار پیشرفت)', !$('checkUpdateBtn').disabled || (st.indexOf('در حال دانلود') !== -1 && !$('updateProgressWrap').hidden));
      $('settingsBackBtn').click();
      t('بازگشت از تنظیمات به صفحه قبل (درس ۱)', !$('lessonView').hidden && $('settingsView').hidden &&
        $('lessonTitle').textContent === LESSONS[0].title);
      $('backBtn').click();
      t('بازگشت از درس به خانه', !$('homeView').hidden && $('lessonView').hidden);
      t('بعد از برگشت، کارت فصل ۱ هایلایت می‌شود', (function () {
        var c = document.querySelector('.chapter-card[data-chapter-id="1"]');
        return !!(c && c.classList.contains('just-visited'));
      })());
      t('همه کارت‌های درس عکس عنوان همان درس را دارند', (function () {
        for (var ci = 1; ci <= 18; ci++) {
          openChapter(ci, { push: false });
          var cards = document.querySelectorAll('#chapterLessons .lesson-card');
          var list = LESSONS.filter(function (l) { return l.ch === ci; });
          if (cards.length !== list.length) return false;
          for (var i = 0; i < cards.length; i++) {
            var id = cards[i].getAttribute('data-lesson-id');
            var img = cards[i].querySelector('img.lesson-card-cover');
            if (!id || !img) return false;
            if (img.getAttribute('src') !== 'images/cover-' + String(+id).padStart(2, '0') + '.jpg') return false;
          }
        }
        return true;
      })());
      t('عکس کارت همان عکس نمای درس است', (function () {
        openChapter(1, { push: false });
        var img = document.querySelector('#chapterLessons .lesson-card[data-lesson-id="1"] img.lesson-card-cover');
        return img && img.getAttribute('src') === 'images/cover-01.jpg';
      })());
      t('نمای فصل پوستر مخصوص فصل و همه درس‌هایش را دارد', (function () {
        return !$('chapterView').hidden && $('chapterPoster').getAttribute('src') === 'images/chapter-01.jpg' &&
          document.querySelectorAll('#chapterLessons .lesson-card').length === LESSONS.filter(function (l) { return l.ch === 1; }).length;
      })());
      $('chapterBackBtn').click();
      t('بازگشت از فصل به خانه کارت فصل‌ها را نشان می‌دهد', !$('homeView').hidden && $('chapterView').hidden &&
        document.querySelectorAll('.chapter-card').length === 18);
      $('searchInput').value = 'چنل';
      $('searchInput').dispatchEvent(new Event('input'));
      t('جست‌وجوی «چنل» نتیجه دارد', document.querySelectorAll('.lesson-card').length > 0);
      $('searchInput').value = '';
      $('searchInput').dispatchEvent(new Event('input'));
      t('بازگشت به خانه همه فصل‌ها را نشان می‌دهد', document.querySelectorAll('.chapter-card').length === 18 &&
        document.querySelectorAll('.chapter-card-cover').length === 18 &&
        document.querySelector('.chapter-card[data-chapter-id="1"] img').getAttribute('src') === 'images/chapter-01.jpg');
      /* قانون ترتیب (از ۱٫۴٫۰): شماره درس = ترتیب آموزشی؛ کارت‌ها در کل اپ ۱ تا ۴۸۰ به ترتیب‌اند */
      t('ترتیب کارت‌ها در کل اپ ۱ تا ۴۸۰ به ترتیب است (درس ۴۸۰ آخرین است)', (function () {
        var seen = 0;
        for (var ci = 1; ci <= 18; ci++) {
          openChapter(ci, { push: false });
          var cards = document.querySelectorAll('#chapterLessons .lesson-card');
          for (var j = 0; j < cards.length; j++) {
            if (+cards[j].getAttribute('data-lesson-id') !== seen + 1) return false;
            seen++;
          }
        }
        return seen === 480;
      })());
      $('chapterBackBtn').click();
      t('مهاجرت پیشرفت: پروگرس قدیمی با نقشه شماره‌گذاری منتقل می‌شود', (function () {
        try {
          var map = window.RENUMBER_MAP;
          if (!map || map['50'].new_id !== 150 || map['32'].new_id !== 92) return false;
          /* شبیه‌سازی پیشرفت قدیمی: درس‌های ۵۰ و ۳۲ و ۱ کامل شده‌اند */
          localStorage.setItem('golearn-done-v1', JSON.stringify({ '50': true, '32': true, '1': true }));
          localStorage.removeItem('golearn-renumber-migrated-1.4.0');
          done = JSON.parse(localStorage.getItem('golearn-done-v1'));
          if (!migrateDone()) return false;
          var after = JSON.parse(localStorage.getItem('golearn-done-v1') || '{}');
          var ok = after['150'] && after['92'] && after['1'] && !after['50'] && !after['32'] &&
            localStorage.getItem('golearn-renumber-migrated-1.4.0') === '1';
          /* وضعیت تست را به حالت قبل برگردان تا تست‌های بعدی پیشرفت خراب نشود */
          localStorage.setItem('golearn-done-v1', JSON.stringify({}));
          localStorage.removeItem('golearn-renumber-migrated-1.4.0');
          done = {};
          migrateDone();
          return ok;
        } catch (e) { return false; }
      })());
      /* تست سینک با کد عددی (توابع خالص؛ بدون تماس شبکه) */
      t('سینک: ارقام فارسی کد به انگلیسی تبدیل می‌شوند', window.__sync.normalizeCode('۱۲۳۴۵۶۷۸') === '12345678');
      t('سینک: کد کوتاه یا ناقص رد می‌شود', window.__sync.normalizeCode('1234') === '' && window.__sync.normalizeCode('') === '');
      t('سینک: کد ساخته‌شده ۸ رقمی است', /^\d{8}$/.test(window.__sync.generateCode()));
      t('سینک: ادغام پیشرفت، اجتماع درس‌هاست', (function () {
        var m = window.__sync.mergePayload(
          { completed: [1, 2], theme: 'light', font: 'medium', updatedAt: '2026-12-01T10:00:00.000Z' },
          { completed: [2, 3], theme: 'dark', font: 'large', updatedAt: '2026-12-01T11:00:00.000Z' });
        return JSON.stringify(m.completed) === '[1,2,3]' && m.theme === 'dark' && m.font === 'large';
      })());
      t('سینک: تنظیمات قدیمی‌تر روی محلی نمی‌نشیند', (function () {
        var m = window.__sync.mergePayload(
          { completed: [1], theme: 'dark', font: 'large', updatedAt: '2026-12-01T11:00:00.000Z' },
          { completed: [2], theme: 'light', font: 'small', updatedAt: '2026-12-01T10:00:00.000Z' });
        return m.theme === 'dark' && m.font === 'large' && JSON.stringify(m.completed) === '[1,2]';
      })());
      t('سینک: بخش سینک در تنظیمات هست', !!$('syncCodeInput') && !!$('syncCreateBtn') && !!$('syncLoadBtn') && !!$('syncStatus'));
      applyThemeSetting(theme0 === 'dark' ? 'dark' : (theme0 === 'light' ? 'light' : 'system'));
      showHome();
      finish();
    });
  }

  renderHome();
  if (location.hash.indexOf('#chapter-') === 0) {
    var cn = parseInt(location.hash.replace('#chapter-', ''), 10);
    if (cn >= 1 && cn <= CHAPTERS.length) openChapter(cn, { push: false });
  }
  if (location.hash.indexOf('#lesson-') === 0) {
    var n = parseInt(location.hash.replace('#lesson-', ''), 10);
    if (n >= 1 && n <= LESSONS.length) openLesson(n, { push: false });
  }
  if (location.hash === '#settings') showSettings();
  if (location.search.indexOf('test=1') !== -1) { setTimeout(runTests, 50); }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (event) {
      var d = event.data || {};
      if (d.type === 'UPDATE_PROGRESS') showUpdateProgress(d.done, d.total);
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {});
    });
  }
})();
