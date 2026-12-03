#!/usr/bin/env python3
"""ساختن لیست precache سرویس‌ورکر از روی فایل‌های واقعی روی دیسک.

چرا این اسکریپت هست: لیست ASSETS در sw.js قبلاً دستی نوشته می‌شد و یک ویرگول
اضافه (`'images/gopher-official.png',,`) یک «سوراخ» در آرایه ساخته بود؛
آرایه سوراخ‌دار در تکرار `undefined` می‌دهد و `cache.addAll` روی آن خطا می‌کند،
پس نصب سرویس‌ورکر کاملاً شکست می‌خورد و هیچ عکسی کش نمی‌شد.
این اسکریپت لیست را از روی دیسک می‌سازد: همه فایل‌های تصویری images/ (jpg/png)،
فونت‌ها و آیکون‌ها — پس با اضافه شدن عکس جدید، خودش در precache می‌آید و
دیگر چیزی دستی جا نمی‌ماند. فایل‌های متادیتا (مثلاً media-generation-*.json در
images/) عکس نیستند و در precache نمی‌آیند.

اجرا: python3 tools/build-sw.py  (از ریشه پروژه)
فقط بلوک‌های `const CACHE` و `const ASSETS` و `const HASHES` در sw.js بازنویسی
می‌شوند؛ منطق install/activate/fetch دست نمی‌خورد.

نصب متناسب (از ۲٫۳٫۰): اسم کش ثابت 'go-learn-v1' است و HASHES برای هر فایل
هش git blob را می‌دهد؛ سرویس‌ورکر موقع نصب فقط فایل‌هایی را دانلود می‌کند که
هش کش‌شده‌شان با مانیفست فرق کرده باشد — پس آپدیت فقط-UI چند ثانیه و آپدیت
محتوا فقط به‌اندازه فایل‌های جدید/عوض‌شده طول می‌کشد.
"""
import hashlib
import json
import os
import re
import sys


def git_blob_sha(data: bytes) -> str:
    return hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SW = os.path.join(ROOT, 'sw.js')

# فایل‌های هسته که همیشه باید کش شوند (به همین ترتیب)
CORE = [
    './',
    'index.html',
    'styles.css',
    'app.js',
    'lessons.js',
    'js/version.js',
    'manifest.webmanifest',
]


def collect(rel_dir, exts):
    d = os.path.join(ROOT, rel_dir)
    out = []
    for name in sorted(os.listdir(d)):
        if any(name.lower().endswith(e) for e in exts):
            out.append(f'{rel_dir}/{name}')
    return out


def main():
    ver_js = open(os.path.join(ROOT, 'js/version.js'), encoding='utf-8').read()
    m = re.search(r"APP_VERSION\s*=\s*'(\d+\.\d+\.\d+)'", ver_js)
    assert m, 'APP_VERSION در js/version.js پیدا نشد'
    version = m.group(1)

    assets = list(CORE)
    assets += collect('fonts', ('.woff2',))
    assets += collect('icons', ('.png',))
    assets += collect('images', ('.jpg', '.jpeg', '.png'))

    # هیچ سوراخ/تکراری و همه فایل‌ها واقعاً روی دیسک باشند
    assert len(assets) == len(set(assets)), 'فایل تکراری در لیست precache'
    for rel in assets:
        p = os.path.join(ROOT, 'index.html' if rel == './' else rel)
        assert os.path.isfile(p), f'فایل precache روی دیسک نیست: {rel}'

    sw = open(SW, encoding='utf-8').read()
    sw_new, n_cache = re.subn(r"const CACHE = 'go-learn-v[0-9a-z.]+';",
                               "const CACHE = 'go-learn-v1';", sw, count=1)
    assert n_cache == 1, 'خط const CACHE در sw.js پیدا نشد'
    sw_new, n_build = re.subn(r"// build: [0-9.]+", f'// build: {version}', sw_new, count=1)
    assert n_build == 1, 'کامنت // build: در sw.js پیدا نشد'
    block = "const ASSETS = [\n" + "".join(f"  '{a}',\n" for a in assets) + "];"
    sw_new, n_assets = re.subn(r"const ASSETS = \[.*?\];", block, sw_new, count=1, flags=re.S)
    assert n_assets == 1, 'بلوک const ASSETS در sw.js پیدا نشد'
    hashes = {}
    for rel in assets:
        p = os.path.join(ROOT, 'index.html' if rel == './' else rel)
        hashes[rel] = git_blob_sha(open(p, 'rb').read())
    hblock = "const HASHES = {\n" + "".join(f"  '{k}': '{v}',\n" for k, v in hashes.items()) + "};"
    sw_new, n_hashes = re.subn(r"const HASHES = \{.*?\};", hblock, sw_new, count=1, flags=re.S)
    assert n_hashes == 1, 'بلوک const HASHES در sw.js پیدا نشد'
    assert ',,' not in sw_new, 'هنوز ویرگول اضافه در sw.js هست'
    open(SW, 'w', encoding='utf-8').write(sw_new)

    images = [a for a in assets if a.startswith('images/')]
    print(f'build-sw: version={version} assets={len(assets)} images={len(images)}')
    print('  ' + '\n  '.join(images))
    return 0


if __name__ == '__main__':
    sys.exit(main())
