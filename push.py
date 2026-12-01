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
FILES = ['index.html', 'README.md', 'version.json', 'styles.css', 'app.js', 'lessons.js',
         'js/version.js',
         'fonts/Vazirmatn-Regular.woff2', 'fonts/Vazirmatn-Medium.woff2', 'fonts/Vazirmatn-Bold.woff2',
         'manifest.webmanifest', 'sw.js',
         'images/gopher-official.png',
         'images/cover-01.jpg',
         'images/cover-02.jpg',
         'images/cover-03.jpg',
         'images/cover-04.jpg',
         'images/cover-05.jpg',
         'images/cover-06.jpg',
         'images/cover-07.jpg',
         'images/cover-08.jpg',
         'images/cover-09.jpg',
         'images/cover-10.jpg',
         'images/cover-11.jpg',
         'images/cover-12.jpg',
         'images/cover-13.jpg',
         'images/cover-14.jpg',
         'images/cover-15.jpg',
         'images/cover-16.jpg',
         'images/cover-17.jpg',
         'images/cover-18.jpg',
         'images/cover-19.jpg',
         'images/cover-20.jpg',
         'images/cover-21.jpg',
         'images/cover-22.jpg',
         'images/cover-23.jpg',
         'images/cover-24.jpg',
         'images/cover-25.jpg',
         'images/cover-26.jpg',
         'images/cover-27.jpg',
         'images/cover-28.jpg',
         'images/cover-29.jpg',
         'images/cover-30.jpg',
         'images/cover-31.jpg',
         'images/cover-32.jpg',
         'images/cover-33.jpg',
         'images/cover-34.jpg',
         'images/cover-35.jpg',
         'images/cover-36.jpg',
         'images/cover-37.jpg',
         'images/cover-38.jpg',
         'images/cover-39.jpg',
         'images/cover-40.jpg',
         'images/cover-41.jpg',
         'images/cover-42.jpg',
         'images/cover-43.jpg',
         'images/cover-44.jpg',
         'images/cover-45.jpg',
         'images/cover-46.jpg',
         'images/cover-47.jpg',
         'images/cover-48.jpg',
         'images/cover-49.jpg',
         'images/cover-50.jpg',
         'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
         'tests/smoke.test.js', 'tools/build-lessons.py', 'tools/build-icons.py',
         'tools/assemble.py', 'tools/batch1.py', 'tools/batch2.py', 'tools/batch3.py',
         'tools/batch4.py', 'tools/batch5.py', 'LESSON_STYLE.md',
         'push.py', 'tools/verify-live.py']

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
    sw = re.sub(r'go-learn-v[0-9.]+', f'go-learn-v{new}', sw, count=1)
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
        'description': 'آموزش گولنگ — Go از صفر تا صد با ۵۰ درس فارسی، PWA آفلاین واقعی',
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

# ۳) آپلود سریالی
for rel in FILES:
    path = os.path.join(ROOT, rel)
    data = open(path, 'rb').read()
    local_sha = expected[rel]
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

# ۵) پول کردن وضعیت دیپلوی Pages تا success
print('Polling Pages deployments ...')
ok_deploy = False
for attempt in range(30):
    deps = gh('GET', f'/repos/{REPO}/pages/deployments?per_page=5')
    items = (deps.get('result') or {}).get('items') or []
    if items:
        latest = items[0]
        st = latest.get('status')
        print(f'  attempt {attempt+1}: deploy status={st} id={latest.get("id")}')
        if st == 'success':
            ok_deploy = True; break
        if st in ('failure', 'error'):
            print('FAIL: Pages deploy failed'); sys.exit(1)
    else:
        print(f'  attempt {attempt+1}: no deployments yet')
    time.sleep(10)
print('Pages deploy success:', ok_deploy)
if not ok_deploy:
    print('WARN: deploy status not confirmed in time — run tools/verify-live.py later')
print('DONE — now run: python3 tools/verify-live.py')
