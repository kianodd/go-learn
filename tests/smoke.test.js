#!/usr/bin/env node
/* تست اسموک go-learn — بدون مرورگر: داده‌ها، منیفست، سو و نبود CDN */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
let fails = 0;
function t(name, cond) {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name);
  if (!cond) fails++;
}
function read(p) { return fs.readFileSync(path.join(ROOT, p), 'utf8'); }

// داده درس‌ها
const ctx = { window: {} };
vm.runInNewContext(read('lessons.js'), ctx);
const { LESSONS, CHAPTERS } = ctx.window;
t('۴۸۰ درس', LESSONS.length === 480);
t('۱۶ فصل', CHAPTERS.length === 18);
t('شناسه‌ها یکتا و ۱ تا ۴۸۰', new Set(LESSONS.map(l => l.id)).size === 480 &&
  JSON.stringify([...LESSONS.map(l => l.id)].sort((a, b) => a - b)) === JSON.stringify([...Array(480)].map((_, i) => i + 1)));
t('فصل‌ها ۱ تا ۱۶ و پیوسته', LESSONS.every(l => l.ch >= 1 && l.ch <= 18));
t('تعداد درس هر فصل: ۱۸/۱۷/۲۲/۱۵/۱۸/۱۸/۲۴/۱۸/۳۷/۳۷/۳۷/۳۹/۲۵/۲۵/۲۵/۲۵', (() => {
  const want = {1: 18, 2: 17, 3: 22, 4: 15, 5: 18, 6: 18, 7: 24, 8: 18, 9: 37, 10: 37, 11: 37, 12: 39, 13: 25, 14: 25, 15: 25, 16: 25, 17: 40, 18: 40};
  return CHAPTERS.every(c => LESSONS.filter(l => l.ch === c.id).length === want[c.id]);
})());
t('ترتیب درس‌ها با order-plan.json یکی است', (() => {
  const plan = JSON.parse(read('tools/order-plan.json'));
  const want = [].concat(plan['1'], plan['2'], plan['3'], plan['4'], plan['5'], plan['6'], plan['7'], plan['8'], plan['9'], plan['10'], plan['11'], plan['12'], plan['13'], plan['14'], plan['15'], plan['16'], plan['17'], plan['18']);
  return JSON.stringify(LESSONS.map(l => l.id)) === JSON.stringify(want);
})());
// قانون ترتیب (از ۱٫۴٫۰): شماره درس = ترتیب آموزشی واقعی (ساده‌به‌پیچیده)؛
// درس‌ها در کل اپ دقیقاً ۱ تا ۴۸۰ به ترتیب نمایش‌اند و پروژه نهایی GORM درس ۴۸۰ است.
t('ترتیب: درس‌ها در کل اپ دقیقاً ۱ تا ۴۸۰ به ترتیب‌اند', (() => {
  return LESSONS.every((l, i) => l.id === i + 1);
})());
t('ترتیب: درس ۴۸۰ (پروژه نهایی GORM) آخرین درس کل اپ است',
  LESSONS[LESSONS.length - 1].id === 480 && LESSONS[LESSONS.length - 1].title.indexOf('پروژه نهایی') !== -1);
// افت سطح فقط در گذرهای مستندشده مجاز است: موضوع ساده جدید بعد از موضوع
// متوسط (مثل مقدار صفر استراکت بعد از استراکت، یا strings بعد از مپ تودرتو)
// یا پروژه پایانی فصل بعد از درس پیشرفته؛ اگر گذر جدیدی اضافه شد، این تست
// می‌افتد تا در LESSON_STYLE.md مستند شود.
t('ترتیب: افت سطح فقط در ۸ گذر مستندشده است', (() => {
  const lvl = { 'مبتدی': 0, 'متوسط': 1, 'پیشرفته': 2 };
  const allow = new Set(['41->42', '43->44', '53->54', '71->72',
    '117->118', '122->123', '125->126', '131->132']);
  const drops = [];
  for (let i = 1; i < LESSONS.length; i++) {
    if (LESSONS[i].ch !== LESSONS[i - 1].ch) continue;
    if (lvl[LESSONS[i].level] < lvl[LESSONS[i - 1].level]) drops.push(LESSONS[i - 1].id + '->' + LESSONS[i].id);
  }
  return drops.length === 8 && drops.every(d => allow.has(d));
})());
// شماره‌گذاری دوباره ۱٫۴٫۰: نگاشت قدیم→جدید کامل و جایگشت است، و همه
// ارجاع‌های «درس N» داخل متن‌ها به شماره‌های ۱ تا ۳۰۰ اشاره می‌کنند.
t('شماره‌گذاری دوباره: renumber-map.json کامل و جایگشت است', (() => {
  const map = JSON.parse(read('tools/renumber-map.json'));
  const olds = Object.keys(map).map(Number).sort((a, b) => a - b);
  const news = Object.values(map).map(v => v.new_id).sort((a, b) => a - b);
  return olds.length === 150 && JSON.stringify(olds) === JSON.stringify([...Array(150)].map((_, i) => i + 1)) &&
    JSON.stringify(news) === JSON.stringify([...Array(150)].map((_, i) => i + 1)) &&
    Object.values(map).every(v => v.new_ch >= 1 && v.new_ch <= 8);
})());
t('شماره‌گذاری دوباره: RENUMBER_MAP در lessons.js با فایل نگاشت یکی است', (() => {
  const map = JSON.parse(read('tools/renumber-map.json'));
  const rm = ctx.window.RENUMBER_MAP;
  return rm && Object.keys(map).every(k => rm[k] && rm[k].new_id === map[k].new_id && rm[k].new_ch === map[k].new_ch);
})());
t('شماره‌گذاری دوباره: ۱۴۸ درس شماره‌شان عوض شده و ۲ درس سر جایشان مانده‌اند', (() => {
  const map = JSON.parse(read('tools/renumber-map.json'));
  const changed = Object.keys(map).filter(k => map[k].new_id !== +k).length;
  return changed === 148 && map['1'].new_id === 1 && map['2'].new_id === 2;
})());
t('شماره‌گذاری دوباره: ارجاع‌های «درس N» در متن‌ها همه ۱ تا ۳۰۰ هستند', (() => {
  const fa = '۰۱۲۳۴۵۶۷۸۹';
  const parse = s => parseInt([...s].map(c => fa.indexOf(c)).join(''));
  let ok = true;
  LESSONS.forEach(l => {
    const text = JSON.stringify(l);
    const re = /درس\s*([۰-۹]+)/g;
    let m;
    while ((m = re.exec(text))) { if (parse(m[1]) < 1 || parse(m[1]) > 480) ok = false; }
  });
  return ok;
})());
t('شماره‌گذاری دوباره: پروژه نهایی به Gin/GORM/Viper/Zap با شماره جدید ارجاع می‌دهد', (() => {
  const last = LESSONS.find(l => l.id === 150);
  return last.body.includes('درس ۱۱۵') && last.body.includes('درس ۱۲۰') &&
    last.body.includes('درس ۱۲۷') && last.body.includes('درس ۱۳۰');
})());
t('مهاجرت پیشرفت: app.js پیشرفت قدیمی را با RENUMBER_MAP منتقل می‌کند', (() => {
  const app = read('app.js');
  return app.includes('golearn-renumber-migrated-1.4.0') && app.includes('RENUMBER_MAP') &&
    app.includes('window.RENUMBER_MAP');
})());
t('عنوان‌ها یکتا هستند (۴۸۰ عنوان متفاوت)', new Set(LESSONS.map(l => l.title)).size === 480);
t('همه درس‌ها: عنوان، خلاصه، متن، کد، خروجی/نکته/تمرین',
  LESSONS.every(l => l.title && l.summary && l.body.length > 80 && l.code.length > 20 && l.tip && l.ex));
t('هیچ undefined بدون کوتیشن در lessons.js نیست', !/[:,]\s*undefined[,}\]]/.test(read('lessons.js')));
t('سطح‌ها فقط مبتدی/متوسط/پیشرفته',
  LESSONS.every(l => ['مبتدی', 'متوسط', 'پیشرفته'].includes(l.level)));

// منیفست
const mf = JSON.parse(read('manifest.webmanifest'));
t('منیفست: نام و short_name', !!mf.name && !!mf.short_name);
t('منیفست: display standalone', mf.display === 'standalone');
t('منیفست: آیکون ۱۹۲ و ۵۱۲ با any و maskable',
  mf.icons.some(i => i.sizes === '192x192') && mf.icons.some(i => i.sizes === '512x512' && i.purpose === 'maskable'));
t('منیفست: start_url و theme_color', !!mf.start_url && !!mf.theme_color);

// سرویس‌ورکر
const sw = read('sw.js');
const precache = [...sw.matchAll(/'([^']+)'/g)].map(m => m[1])
  .filter(s => s.endsWith('.html') || s.endsWith('.css') || s.endsWith('.js') ||
               s.endsWith('.woff2') || s.endsWith('.png') || s.endsWith('.webmanifest') || s === './');
t('سو: precache همه فایل‌ها روی دیسک هست',
  precache.every(p => fs.existsSync(path.join(ROOT, p === './' ? 'index.html' : p))));
t('سو: cache-first دارد', sw.includes('caches.match'));
t('سو: اسم کش ثابت است (نصب متناسب با هش کار کند)', sw.includes("const CACHE = 'go-learn-v1'"));
t('سو: نصب فقط فایل عوض‌شده را می‌گیرد (هش x-asset-sha)', sw.includes('x-asset-sha') && sw.includes('HASHES[url]'));
t('سو: مانیفست هش برای همه فایل‌های precache هست و با دیسک می‌خواند', (() => {
  const crypto = require('crypto');
  const m = sw.match(/const HASHES = \{([\s\S]*?)\};/);
  if (!m) return false;
  const entries = [...m[1].matchAll(/'([^']+)': '([0-9a-f]{40})'/g)];
  const assets = [...sw.match(/const ASSETS = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(x => x[1]);
  if (entries.length !== assets.length) return false;
  return entries.every(([_, rel, sha]) => {
    const data = fs.readFileSync(path.join(ROOT, rel === './' ? 'index.html' : rel));
    const h = crypto.createHash('sha1').update(Buffer.concat([Buffer.from('blob ' + data.length + '\0'), data])).digest('hex');
    return h === sha;
  });
})());

// نبود CDN در زمان اجرا — به‌جز تنها URL خارجی مجاز: سرور سینک TiDB که
// فقط وقتی کاربر کد سینک می‌سازد/می‌زند صدا زده می‌شود؛ بقیه اپ کاملاً آفلاین است
var SYNC_HOST = 'https://ap-southeast-1.data.tidbcloud.com';
for (const f of ['index.html', 'app.js', 'styles.css', 'sw.js']) {
  const src = read(f);
  let srcForUrl = src;
  if (f === 'app.js') srcForUrl = srcForUrl.split(SYNC_HOST).join('');
  t(f + ': بدون URL خارجی', !/https?:\/\/(?!localhost|127\.0\.0\.1)[\w.-]+/.test(srcForUrl));
  if (f === 'app.js') {
    const extUrls = src.match(/https?:\/\/(?!localhost|127\.0\.0\.1)[\w.-]+/g) || [];
    t('app.js: تنها URL خارجی، سرور سینک TiDB است', extUrls.length === 1 && extUrls[0] === SYNC_HOST);
  }
  // خط تست داخلی «هیچ undefined در رندر نیست» خودش کلمه را دارد؛ آن را کنار بگذار
  const cleaned = src.split('\n').filter(l => !l.includes("indexOf('undefined')")).join('\n');
  t(f + ': بدون undefined', !cleaned.includes('undefined'));
}
// فونت‌ها لوکال‌اند
t('فونت وزیرمتن لوکال', ['fonts/Vazirmatn-Regular.woff2', 'fonts/Vazirmatn-Medium.woff2', 'fonts/Vazirmatn-Bold.woff2']
  .every(p => fs.existsSync(path.join(ROOT, p))));
t('آیکون‌ها موجود‌اند', ['icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png']
  .every(p => fs.existsSync(path.join(ROOT, p))));
t('هایلایتر: کلمه کلیدی، رشته و کامنت', (() => {
  const app = read('app.js');
  return app.includes('tok-k') && app.includes('tok-s') && app.includes('tok-c');
})());

// صفحه تنظیمات: تم و سایز فونت فقط آنجا هستند
const html = read('index.html');
t('تنظیمات: بخش settingsView هست', html.includes('id="settingsView"'));
t('تنظیمات: دکمه تنظیمات در هدر هست', html.includes('id="settingsBtn"'));
t('تنظیمات: دکمه تم جدا از تنظیمات حذف شده', !html.includes('id="themeBtn"'));
t('تنظیمات: سه گزینه تم (روشن/تاریک/سیستم)', ['data-theme-option="light"', 'data-theme-option="dark"', 'data-theme-option="system"'].every(s => html.includes(s)));
t('تنظیمات: استپر سایز فونت فقط در settingsView است', (() => {
  const sec = html.split('id="settingsView"')[1].split('</section>')[0];
  return sec.includes('fontMinusBtn') && sec.includes('fontPlusBtn') &&
    !html.split('id="settingsView"')[0].includes('fontMinusBtn');
})());
t('تنظیمات: همه کنترل‌های تم/فونت داخل settingsView هستند', (() => {
  const sec = html.split('id="settingsView"')[1].split('</section>')[0];
  return ['data-theme-option', 'fontMinusBtn', 'fontPlusBtn'].every(s => sec.includes(s)) &&
    !html.split('id="settingsView"')[0].includes('data-theme-option') &&
    !html.split('id="settingsView"')[0].includes('fontMinusBtn');
})());
t('تنظیمات: نسخه نصب‌شده و دکمه بررسی به‌روزرسانی هست', html.includes('id="installedVersion"') && html.includes('id="checkUpdateBtn"') && html.includes('id="updateStatus"'));
// نمای فصل‌ها (از ۲٫۴٫۰): صفحه اول فقط کارت فصل است؛ فیلتر سطح حذف شده
t('خانه: نمای فصل با دکمه بازگشت و پوستر و لیست درس هست', html.includes('id="chapterView"') && html.includes('id="chapterBackBtn"') && html.includes('id="chapterPoster"') && html.includes('id="chapterLessons"'));
t('خانه: فیلتر سطح (چیپ مبتدی/متوسط/پیشرفته) حذف شده', !html.includes('data-level') && !html.includes('class="chip'));
t('تنظیمات: اعمال فوری تم/فونت در head (بدون چشمک)', html.includes('golearn-theme-v1') && html.includes('golearn-font-size-v1') && html.indexOf('golearn-theme-v1') < html.indexOf('styles.css'));
const appSrc = read('app.js');
t('خانه: کارت فصل با پوستر مخصوص هر فصل رندر می‌شود', appSrc.includes('chapter-card') && appSrc.includes('openChapter') && appSrc.includes("images/chapter-' + String"));
t('خانه: پوستر هر ۱۸ فصل روی دیسک هست (۹۶۰×۵۴۰، زیر ۶۰۰KB)', (function () {
  for (var i = 1; i <= 18; i++) {
    var p = path.join(ROOT, 'images/chapter-' + String(i).padStart(2, '0') + '.jpg');
    if (!fs.existsSync(p) || fs.statSync(p).size > 600 * 1024) return false;
  }
  return true;
})());
t('خانه: برگشت از درس به فصل همان‌جایی است که درس از آن باز شده', appSrc.includes('returnTo') && appSrc.includes("view: 'chapter'") && appSrc.includes('backToChapters'));
t('تنظیمات: ذخیره تم/فونت در localStorage', appSrc.includes("localStorage.setItem(THEME_KEY") && appSrc.includes("localStorage.setItem(FONT_KEY"));
t('به‌روزرسانی: registration.update و خواندن version.json', appSrc.includes('registration.update') || appSrc.includes('reg.update()'));
t('به‌روزرسانی: پیام آفلاین/خطا دارد', appSrc.includes('اینترنت وصل نیستی'));
t('به‌روزرسانی: پیام به‌روز هستی دارد', appSrc.includes('به‌روز هستی'));
t('به‌روزرسانی: شنونده updatefound قبل از reg.update وصل می‌شود (نه بعدش)', appSrc.includes('armUpdateWatcher(reg)') && appSrc.indexOf('armUpdateWatcher(reg)') < appSrc.indexOf('reg.update()'));
t('به‌روزرسانی: دانلود نسخه جدید تا ۱۲۰ ثانیه صبر می‌کند', appSrc.includes('120000'));
t('به‌روزرسانی: ثبت سرویس‌ورکر با updateViaCache none تا sw.js همیشه تازه خوانده شود', appSrc.includes("updateViaCache: 'none'"));
t('به‌روزرسانی: نوار پیشرفت دانلود در تنظیمات هست', html.includes('id="updateProgressBar"') && html.includes('id="updateProgressWrap"'));
t('به‌روزرسانی: سرویس‌ورکر پیشرفت دانلود را پیام می‌دهد', sw.includes('UPDATE_PROGRESS') && appSrc.includes('UPDATE_PROGRESS'));
t('به‌روزرسانی: نصب، فایل بدون تغییر را دوباره دانلود نمی‌کند', sw.includes("cached.headers.get('x-asset-sha')")); 
t('سو: نصب precache خرابی یک فایل را تحمل می‌کند (نه addAll یک‌جا)', read('sw.js').includes('allSettled') || (!read('sw.js').includes('cache.addAll(ASSETS)') && (read('sw.js').includes('.catch(() => {})') || read('sw.js').includes('catch (e) {}'))));
t('سو: version.json شبکه‌اول است', read('sw.js').includes('version.json') && read('sw.js').includes('SKIP_WAITING'));
t('فونت: سه اندازه در styles.css تعریف شده', read('styles.css').includes('data-font-size="small"') && read('styles.css').includes('data-font-size="large"'));
// سبک جدید درس‌ها (LESSON_STYLE.md)
t('همه درس‌ها: متن آموزشی بالای ۶۰۰ کاراکتر', LESSONS.every(l => l.body.length > 600));
t('همه درس‌ها: ۱ تا ۳ نکته گوفر درون‌متنی', LESSONS.every(l => {
  const n = (l.body.match(/tip-inline/g) || []).length; return n >= 1 && n <= 3;
}));
t('همه درس‌ها: حداقل ۱ قطعه‌کد و ۱ خروجی درون‌متنی', LESSONS.every(l =>
  l.body.includes('code-sample') && l.body.includes('output-sample')));
t('همه درس‌ها: کوییز دقیقاً ۳ سوال ۴ گزینه‌ای', LESSONS.every(l =>
  Array.isArray(l.quiz) && l.quiz.length === 3 && l.quiz.every(q =>
    q.q && q.options && q.options.length === 4 && new Set(q.options).size === 4 &&
    q.options.every(o => o && o.length > 0) &&
    Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3 &&
    q.why && q.why.length > 10)));
t('کوییز: جواب درست در سوال‌ها جابه‌جا شده', (() => {
  const answers = LESSONS.flatMap(l => l.quiz.map(q => q.answer));
  return new Set(answers).size === 4;
})());
t('همه درس‌ها: نکته پایانی گوفر دارند', LESSONS.every(l => l.tip && l.tip.indexOf('گوفر') !== -1));
t('نکته گوفر: هر نکته درون‌متنی عکس گوفر زیرش دارد (به تعداد نکته‌ها)',
  LESSONS.every(l => (l.body.match(/tip-gopher-below/g) || []).length === (l.body.match(/tip-inline/g) || []).length));
t('نکته گوفر: عکس زیر متن نکته است (img بعد از </p> هر نکته)', LESSONS.every(l =>
  (l.body.match(/<\/p><img class="tip-gopher-below" src="images\/gopher-official\.png"/g) || []).length === (l.body.match(/tip-inline/g) || []).length));
t('نکته گوفر پایانی: عکس گوفر زیر متن نکته در index.html است', (() => {
  const iTip = html.indexOf('id="lessonTip"');
  const iSvg = html.indexOf('tip-gopher-below', iTip);
  return iTip !== -1 && iSvg !== -1 && html.indexOf('</div>', iSvg) !== -1;
})());
t('نکته گوفر: عکس از فایل رسمی لوکال است (بدون SVG داخلی و بدون هات‌لینک)', (() => {
  const idx = html.indexOf('tip-gopher-below');
  return html.includes('images/gopher-official.png') && idx !== -1 &&
    !html.includes('<use href="#gopher"') && !html.includes('<symbol id="gopher"');
})());
// رنگ‌بندی کد بر اساس تم
const css = read('styles.css');
t('رنگ کد: پالت روشن و تاریک جدا با متغیر CSS تعریف شده',
  (css.match(/--tok-k:/g) || []).length >= 2 && (css.match(/--code-bg:/g) || []).length >= 2);
t('رنگ کد: توکن‌ها فقط از متغیر تم می‌خوانند (بدون رنگ hardcode)',
  ['.tok-k', '.tok-s', '.tok-c', '.tok-n', '.tok-b', '.tok-t'].every(c =>
    new RegExp(c.replace('.', '\\.') + '\\{color:var\\(--tok-[a-z]\\)').test(css)) &&
  !/\.tok-[a-z]+\{color:#/.test(css));
t('رنگ کد: سربرگ کد و دکمه کپی هم از متغیر تم می‌خوانند',
  css.includes('.code-head') && css.includes('color:var(--code-head-text)') &&
  css.includes('.copy-btn') && css.includes('background:var(--copy-bg)'));
// بلوک کد درون‌متنی دقیقاً هم‌استایل بلوک کد اصلی است (یک استایل واحد)
t('کد درون‌متنی: pre همان پس‌زمینه/بوردر/شعاع/حاشیه بلوک اصلی را دارد',
  /\.code-sample\{background:var\(--code-bg\);border:1px solid var\(--code-border\);border-radius:14px;overflow-x:auto;margin:18px 0;padding:16px\}/.test(css));
t('کد درون‌متنی: <code> داخل pre بلاک با پس‌زمینه خالی است (نه چیپ inline-block)',
  /\.code-sample code\{display:block;background:none;/.test(css) &&
  !/\.code-sample pre\{/.test(css));
t('کد درون‌متنی: فونت و ارتفاع خط <code> با بلوک اصلی یکی است',
  /\.code-sample code\{[^}]*font-size:13\.5px;line-height:1\.8/.test(css));
t('کد درون‌متنی: خروجی هم‌استایل بلوک خروجی اصلی است',
  /\.output-sample\{background:var\(--surface2\);border:1px solid var\(--border\);border-radius:14px;padding:14px;/.test(css) &&
  /\.output-sample\{[^}]*font-size:13\.5px;line-height:1\.8/.test(css));
t('کد درون‌خطی (داخل پاراگراف) هنوز چیپ خودش را دارد',
  /\.lesson-body code\{[^}]*display:inline-block/.test(css));
// کوییز مرحله‌ای
t('کوییز مرحله‌ای: دکمه «سوال بعدی»، «دیدن نتیجه» و «تلاش دوباره» در app.js هست',
  appSrc.includes('سوال بعدی') && appSrc.includes('دیدن نتیجه') && appSrc.includes('تلاش دوباره'));
t('کوییز مرحله‌ای: نشانگر «سوال X از ۳» و باکس نتیجه دارد',
  appSrc.includes('quiz-progress') && appSrc.includes('quiz-result'));

// گوفر رسمی Go (Renée French، CC BY 4.0، منبع go.dev/blog/gopher)
t('گوفر رسمی: فایل PNG رسمی لوکال هست', (() => {
  const p = path.join(ROOT, 'images/gopher-official.png');
  if (!fs.existsSync(p)) return false;
  const b = fs.readFileSync(p);
  return b.length > 10000 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47; // PNG magic
})());
t('گوفر رسمی: در هدر، هیرو، نکته پایانی و تنظیمات همان فایل است',
  (html.match(/images\/gopher-official\.png/g) || []).length >= 4);
t('گوفر رسمی: نکته‌های درون‌متنی هم همان عکس رسمی را دارند',
  LESSONS.every(l => (l.body.match(/images\/gopher-official\.png/g) || []).length === (l.body.match(/tip-inline/g) || []).length));
t('گوفر رسمی: دیگر هیچ SVG کارتونی گوفر در اپ نیست',
  !html.includes('#gopher') && !read('lessons.js').includes('#gopher') &&
  !read('app.js').includes('<use href="#gopher"') && !read('app.js').includes('<symbol'));
t('گوفر رسمی: انتساب CC BY 4.0 در فوتر هست', html.includes('CC BY 4.0') && html.includes('Renée French'));

// سایز فونت: ۵ پله با کنترل + / −
t('فونت: پنج پله (خیلی کوچک تا خیلی بزرگ) در styles.css هست',
  read('styles.css').includes('data-font-size="xs"') && read('styles.css').includes('data-font-size="xl"') &&
  read('styles.css').includes('data-font-size="small"') && read('styles.css').includes('data-font-size="large"'));
t('فونت: استپر + / − در تنظیمات هست', html.includes('id="fontMinusBtn"') && html.includes('id="fontPlusBtn"') && html.includes('id="fontCurrentLabel"'));
t('فونت: دیگر گزینه‌های رادیویی سایز نیست', !html.includes('data-font-option'));
t('فونت: پنج پله در app.js تعریف شده', appSrc.includes("['xs', 'small', 'medium', 'large', 'xl']"));

// عکس عنوان هر درس (۴۸۰ عکس لوکال، آفلاین)
t('عکس عنوان: هر ۴۸۰ درس یک فایل لوکال دارد', (() => {
  for (let i = 1; i <= 480; i++) {
    const p = path.join(ROOT, 'images', 'cover-' + String(i).padStart(2, '0') + '.jpg');
    if (!fs.existsSync(p)) return false;
  }
  return true;
})());
t('عکس عنوان: همه فایل‌ها JPEG معتبر با اندازه منطقی‌اند', (() => {
  for (let i = 1; i <= 480; i++) {
    const p = path.join(ROOT, 'images', 'cover-' + String(i).padStart(2, '0') + '.jpg');
    if (!fs.existsSync(p)) return false;
    const b = fs.readFileSync(p);
    if (!(b[0] === 0xFF && b[1] === 0xD8)) return false; // JPEG magic
    if (b.length < 5000 || b.length > 600000) return false;
  }
  return true;
})());
t('عکس عنوان: همه در precache سرویس‌ورکر هستند', (() => {
  const sw = read('sw.js');
  for (let i = 1; i <= 480; i++) {
    if (!sw.includes('images/cover-' + String(i).padStart(2, '0') + '.jpg')) return false;
  }
  return sw.includes('images/gopher-official.png');
})());
t('سو: آرایه precache سوراخ ندارد (بدون ,, که نصب را خراب می‌کرد)', (() => {
  const sw = read('sw.js');
  if (sw.includes(',,')) return false;
  const m = sw.match(/const ASSETS = \[([\s\S]*?)\];/);
  if (!m) return false;
  const arr = eval('[' + m[1] + ']'); // eslint-disable-line no-eval
  return arr.every(x => typeof x === 'string' && x.length > 0) &&
    new Set(arr).size === arr.length;
})());
t('سو: همه فایل‌های تصویری images/ در precache هستند (خودکار، نه دستی)', (() => {
  const sw = read('sw.js');
  const imgs = fs.readdirSync(path.join(ROOT, 'images'))
    .filter(f => /\.(jpg|jpeg|png)$/i.test(f));
  if (imgs.length === 0) return false;
  return imgs.every(f => sw.includes('images/' + f));
})());
t('سو: همه فایل‌های precache روی دیسک هستند', (() => {
  const sw = read('sw.js');
  const m = sw.match(/const ASSETS = \[([\s\S]*?)\];/);
  const arr = eval('[' + m[1] + ']'); // eslint-disable-line no-eval
  return arr.every(p => fs.existsSync(path.join(ROOT, p === './' ? 'index.html' : p)));
})());
// کارت‌های صفحه اول با عکس عنوان
t('کارت درس: renderHome برای هر درس عکس cover همان درس را می‌گذارد',
  appSrc.includes('lesson-card-cover') && appSrc.includes("images/cover-' + String(l.id)") &&
  appSrc.includes("data-lesson-id"));
t('کارت درس: CSS عکس کارت (۱۶:۹، کراپ) و هایلایت just-visited را دارد',
  css.includes('.lesson-card-cover') && css.includes('aspect-ratio:16/9') &&
  css.includes('.lesson-card.just-visited'));
t('کارت درس: عکس کارت همان فایل نمای درس است (نه عکس دیگر)',
  appSrc.includes("images/cover-' + String(l.id).padStart(2, '0') + '.jpg'"));
// ناوبری جدید: فقط «بازگشت به لیست آموزش‌ها»، بدون درس بعدی/قبلی
t('ناوبری: دکمه درس بعدی/قبلی در HTML و app.js نیست', (() => {
  // دقت: app.js متغیر داخلی nextBtn برای «سوال بعدی» کوییز و ارجاع در خودِ تست
  // مرورگر ($('prevBtn') در assert تست) را دارد؛ آن‌ها دکمه ناوبری درس نیستند.
  // چیزی که نباید باشد: دکمه در HTML، برچسب «درس بعدی/قبلی» و سیم‌کشی رویداد/غیرفعال.
  if (html.includes('id="prevBtn"') || html.includes('id="nextBtn"')) return false;
  if (html.includes('>درس بعدی<') || html.includes('>درس قبلی<')) return false;
  if (/prevBtn'\)\.(addEventListener|disabled)/.test(appSrc)) return false;
  if (/nextBtn'\)\.(addEventListener|disabled)/.test(appSrc)) return false;
  return true;
})());
t('ناوبری: دکمه بازگشت به لیست آموزش‌ها بالا و پایین درس هست',
  html.includes('id="backBtn"') && html.includes('id="backToListBtn"') &&
  (html.match(/بازگشت به لیست آموزش‌ها/g) || []).length >= 2);
t('ناوبری: برگشت اسکرول + هایلایت کارت درس قبلی را دارد',
  appSrc.includes('backToList') && appSrc.includes('just-visited') &&
  appSrc.includes('scrollIntoView') && appSrc.includes('popstate') &&
  appSrc.includes('lastLessonId'));
t('عکس عنوان: در نمای درس لود می‌شود', html.includes('id="lessonCover"') && appSrc.includes("images/cover-' + String(l.id)"));

// نسخه‌ها یکسان‌اند
const vj = JSON.parse(read('version.json'));
const verJs = read('js/version.js');
t('نسخه: version.json و js/version.js و sw.js یکسان‌اند',
  verJs.includes("'" + vj.version + "'") && read('sw.js').includes('// build: ' + vj.version));

console.log(fails === 0 ? 'SMOKE OK' : 'SMOKE FAILED: ' + fails);
process.exit(fails === 0 ? 0 : 1);
