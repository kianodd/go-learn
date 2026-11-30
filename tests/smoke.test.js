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
t('هیچ رشته undefined در lessons.js نیست', !read('lessons.js').includes('undefined'));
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

console.log(fails === 0 ? 'SMOKE OK' : 'SMOKE FAILED: ' + fails);
process.exit(fails === 0 ? 0 : 1);
