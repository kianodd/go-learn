#!/usr/bin/env python3
"""انتشار سریالی go-learn روی GitHub Pages با PAT helper + تأیید SHA.

الگو: ~/workspace/iran-civ/push.py — آپلود سریالی، مقایسه SHA قبل از آپلود،
فعال‌سازی Pages، و پول کردن وضعیت دیپلوی تا success.
با --bump شماره patch در js/version.js و مهر build در sw.js بالا می‌رود.
"""
import base64, hashlib, json, os, re, subprocess, sys, time, urllib.request

GH = os.path.expanduser('~/workspace/custom-connectors/custom.github-pat/bin/gh.py')
REPO = 'kianodd/go-learn'
ROOT = os.path.dirname(os.path.abspath(__file__))
# لیست فایل‌ها نیمه‌داینامیک است: فایل‌های هسته ثابت‌اند، ولی فونت‌ها/آیکون‌ها/
# عکس‌ها از روی دیسک جمع می‌شوند تا عکس جدید آینده هم خودکار آپلود و در
# precache (tools/build-sw.py) بیاید و دستی جا نماند. متادیتای images/*.json
# (خروجی ابزار تولید تصویر) عکس نیست و آپلود نمی‌شود.
CORE_FILES = ['index.html', 'README.md', 'version.json', 'styles.css', 'app.js', 'lessons.js',
         'js/version.js',
         'manifest.webmanifest', 'sw.js',
         'tests/smoke.test.js', 'tools/build-lessons.py', 'tools/build-icons.py',
         'tools/assemble.py', 'tools/batch1.py', 'tools/batch2.py', 'tools/batch3.py',
         'tools/batch4.py', 'tools/batch5.py', 'tools/batch6.py', 'tools/batch7.py',
         'tools/batch8.py', 'tools/batch9.py', 'tools/order-plan.json',
         'tools/check-batch.py', 'tools/extract-codes.py', 'tools/verify-new-codes.py',
         'tools/build-sw.py', 'tools/renumber.py', 'tools/renumber-map.json', 'LESSON_STYLE.md',
         'push.py', 'tools/verify-live.py']


def build_file_list():
    files = list(CORE_FILES)
    for d, exts in (('fonts', ('.woff2',)), ('icons', ('.png',)),
                    ('images', ('.jpg', '.jpeg', '.png'))):
        for name in sorted(os.listdir(os.path.join(ROOT, d))):
            if name.lower().endswith(exts):
                files.append(f'{d}/{name}')
    return files


FILES = build_file_list()

def bump_version():
    vpath = os.path.join(ROOT, 'js/version.js')
    src = open(vpath, encoding='utf-8').read()
    m = re.search(r"APP_VERSION\s*=\s*'(\d+)\.(\d+)\.(\d+)'", src)
    if not m:
        print('WARN: APP_VERSION not found'); return None
    major, minor, patch = int(m.group(1)), int(m.group(2)), int(m.group(3)) + 1
    new = f'{major}.{minor}.{patch}'
    open(vpath, 'w', encoding='utf-8').write(src[:m.start()] + f"APP_VERSION = '{new}'" + src[m.end():])
    vj = os.path.join(ROOT, 'version.json')
    vjdata = json.load(open(vj, encoding='utf-8'))
    vjdata['version'] = new
    from datetime import date
    vjdata['buildDate'] = date.today().isoformat()
    json.dump(vjdata, open(vj, 'w', encoding='utf-8'), ensure_ascii=False)
    swpath = os.path.join(ROOT, 'sw.js')
    sw = open(swpath, encoding='utf-8').read()
    sw = re.sub(r'// build: [0-9.]+', f'// build: {new}', sw, count=1)
    # توجه: اسم کش عمداً ثابت 'go-learn-v1' است (نصب متناسب با هش) — اینجا
    # هرگز به نسخه برده نمی‌شود؛ فقط کامنت build به‌روز می‌شود.
    open(swpath, 'w', encoding='utf-8').write(sw)
    print(f'VERSION bumped -> {new}')
    return new

if '--bump' in sys.argv:
    bump_version()

def gh(method, path, body=None):
    args = ['python3', GH, method, path]
    if body is not None:
        tmp = '/tmp/gl-body.json'
        with open(tmp, 'w', encoding='utf-8') as f: json.dump(body, f)
        args.append('@' + tmp)
    out = subprocess.run(args, capture_output=True, text=True, timeout=120)
    return json.loads(out.stdout)

def git_blob_sha(data: bytes) -> str:
    return hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()

# ۱) اگر ریپو نیست، بساز
repo = gh('GET', f'/repos/{REPO}')
if repo.get('status') == 404:
    print('Repo not found — creating kianodd/go-learn ...')
    r = gh('POST', '/user/repos', {'name': 'go-learn',
        'description': 'آموزش گولنگ — Go از صفر تا صد با ۱۵۰ درس فارسی، PWA آفلاین واقعی',
        'public': True, 'has_issues': False, 'has_wiki': False})
    print('create repo:', r.get('status'), r.get('message'))
    if r.get('status') != 201:
        sys.exit(1)
    time.sleep(3)
elif repo.get('status') != 200:
    print('FAIL repo check:', repo); sys.exit(1)
else:
    print('Repo exists:', repo.get('result', {}).get('full_name'))

# ۲) لیست SHA لوکال را ثبت کن
expected = {}
for rel in FILES:
    data = open(os.path.join(ROOT, rel), 'rb').read()
    expected[rel] = git_blob_sha(data)
with open(os.path.join(ROOT, 'expected-sha.json'), 'w', encoding='utf-8') as f:
    json.dump(expected, f, ensure_ascii=False, indent=1, sort_keys=True)
print(f'Local file list: {len(expected)} files')

# ۳) آپلود سریالی — SHA همه فایل‌ها با یک درخواست Trees API (به‌جای ۵۲۰ درخواست جدا)
tree = gh('GET', f'/repos/{REPO}/git/trees/main?recursive=1')
remote_shas = {}
if tree.get('status') == 200:
    for item in (tree.get('result') or {}).get('tree') or []:
        if item.get('type') == 'blob':
            remote_shas[item.get('path')] = item.get('sha')
    print(f'Remote tree: {len(remote_shas)} blobs (one Trees call)')
else:
    print('WARN: trees API failed, falling back to per-file checks')
for rel in FILES:
    path = os.path.join(ROOT, rel)
    data = open(path, 'rb').read()
    local_sha = expected[rel]
    remote_sha = remote_shas.get(rel)
    if remote_sha is None and not remote_shas:
        cur = gh('GET', f'/repos/{REPO}/contents/{rel}')
        remote_sha = (cur.get('result') or {}).get('sha') if cur.get('status') == 200 else None
    if remote_sha == local_sha:
        print(f'SKIP (same SHA) {rel}'); continue
    body = {'message': f'go-learn: {rel}', 'content': base64.b64encode(data).decode()}
    if remote_sha: body['sha'] = remote_sha
    res = gh('PUT', f'/repos/{REPO}/contents/{rel}', body)
    new_sha = ((res.get('result') or {}).get('content') or {}).get('sha')
    ok = res.get('status') in (200, 201) and new_sha == local_sha
    print(('OK  ' if ok else 'FAIL') + f' {rel} status={res.get("status")} sha_match={new_sha == local_sha}')
    if not ok:
        print(res.get('message')); sys.exit(1)

# ۴) فعال‌سازی GitHub Pages
pages = gh('GET', f'/repos/{REPO}/pages')
if pages.get('status') != 200:
    r = gh('POST', f'/repos/{REPO}/pages', {'source': {'branch': 'main', 'path': '/'}})
    print('Pages enable:', r.get('status'), r.get('message'))
else:
    print('Pages already enabled:', (pages.get('result') or {}).get('html_url'))

# ۵) به‌جای پول کردن لیست دیپلوی‌های Pages (که در این ریپو همیشه خالی
# برمی‌گردد و ۵ دقیقه الکی طول می‌کشد)، مستقیم version.json لایو را چک کن
# تا نسخه جدید دیده شود
target = json.load(open(os.path.join(ROOT, 'version.json'), encoding='utf-8'))['version']
print('Polling live version.json ...')
ok_deploy = False
for attempt in range(18):
    try:
        live = json.load(urllib.request.urlopen('https://kianodd.github.io/go-learn/version.json', timeout=15))
        print(f'  attempt {attempt+1}: live version={live.get("version")}')
        if str(live.get('version')) == str(target):
            ok_deploy = True; break
    except Exception as e:
        print(f'  attempt {attempt+1}: live not reachable yet ({e})')
    time.sleep(10)
print('Pages deploy success:', ok_deploy)
if not ok_deploy:
    print('WARN: deploy status not confirmed in time — run tools/verify-live.py later')
print('DONE — now run: python3 tools/verify-live.py')
