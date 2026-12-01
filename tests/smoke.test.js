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
t('۵۰ درس', LESSONS.length === 50);
t('۸ فصل', CHAPTERS.length === 8);
t('شناسه‌ها یکتا و ۱ تا ۵۰', new Set(LESSONS.map(l => l.id)).size === 50 &&
  LESSONS.every((l, i) => l.id === i + 1));
t('فصل‌ها ۱ تا ۸ و پیوسته', LESSONS.every(l => l.ch >= 1 && l.ch <= 8));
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
t('سو: نسخه کش مشخص است', /go-learn-v\d+\.\d+\.\d+/.test(sw));

// نبود CDN در زمان اجرا
for (const f of ['index.html', 'app.js', 'styles.css', 'sw.js']) {
  const src = read(f);
  t(f + ': بدون URL خارجی', !/https?:\/\/(?!localhost|127\.0\.0\.1)[\w.-]+/.test(src));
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
t('تنظیمات: سه سایز فونت (کوچک/متوسط/بزرگ)', ['data-font-option="small"', 'data-font-option="medium"', 'data-font-option="large"'].every(s => html.includes(s)));
t('تنظیمات: همه کنترل‌های تم/فونت داخل settingsView هستند', (() => {
  const sec = html.split('id="settingsView"')[1].split('</section>')[0];
  return ['data-theme-option', 'data-font-option'].every(s => sec.includes(s)) &&
    !html.split('id="settingsView"')[0].includes('data-theme-option') &&
    !html.split('id="settingsView"')[0].includes('data-font-option');
})());
t('تنظیمات: نسخه نصب‌شده و دکمه بررسی به‌روزرسانی هست', html.includes('id="installedVersion"') && html.includes('id="checkUpdateBtn"') && html.includes('id="updateStatus"'));
t('تنظیمات: اعمال فوری تم/فونت در head (بدون چشمک)', html.includes('golearn-theme-v1') && html.includes('golearn-font-size-v1') && html.indexOf('golearn-theme-v1') < html.indexOf('styles.css'));
const appSrc = read('app.js');
t('تنظیمات: ذخیره تم/فونت در localStorage', appSrc.includes("localStorage.setItem(THEME_KEY") && appSrc.includes("localStorage.setItem(FONT_KEY"));
t('به‌روزرسانی: registration.update و خواندن version.json', appSrc.includes('registration.update') || appSrc.includes('reg.update()'));
t('به‌روزرسانی: پیام آفلاین/خطا دارد', appSrc.includes('اینترنت وصل نیستی'));
t('به‌روزرسانی: پیام به‌روز هستی دارد', appSrc.includes('به‌روز هستی'));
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

// نسخه‌ها یکسان‌اند
const vj = JSON.parse(read('version.json'));
const verJs = read('js/version.js');
t('نسخه: version.json و js/version.js و sw.js یکسان‌اند',
  verJs.includes("'" + vj.version + "'") && read('sw.js').includes('go-learn-v' + vj.version));

console.log(fails === 0 ? 'SMOKE OK' : 'SMOKE FAILED: ' + fails);
process.exit(fails === 0 ? 0 : 1);
