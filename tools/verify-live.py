#!/usr/bin/env python3
"""تایید لایو go-learn: مقایسه SHA کل درخت ریموت با لوکال + نمونه tail از سایت لایو."""
import hashlib, json, os, sys, urllib.request

REPO = 'kianodd/go-learn'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://kianodd.github.io/go-learn/'
GH = os.path.expanduser('~/workspace/custom-connectors/custom.github-pat/bin/gh.py')
sys.path.insert(0, os.path.dirname(GH))

def git_blob_sha(data: bytes) -> str:
    return hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()

def gh_json(method, path):
    import subprocess
    out = subprocess.run(['python3', GH, method, path], capture_output=True, text=True, timeout=120)
    return json.loads(out.stdout)

expected = json.load(open(os.path.join(ROOT, 'expected-sha.json'), encoding='utf-8'))
print(f'Expected files: {len(expected)}')

# ۱) درخت ریموت
tree = gh_json('GET', f'/repos/{REPO}/git/trees/main?recursive=1')
items = ((tree.get('result') or {}).get('tree')) or []
remote = {t['path']: t['sha'] for t in items if t.get('type') == 'blob'}
missing, mismatch = [], []
for rel, sha in expected.items():
    if rel not in remote:
        missing.append(rel)
    elif remote[rel] != sha:
        mismatch.append(rel)
print(f'Remote tree: {len(remote)} blobs; missing={len(missing)} {missing}; mismatch={len(mismatch)} {mismatch}')

# ۲) نمونه tail از سایت لایو
def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'go-learn-verify/1.0'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.status, r.read()

fails = 0
for rel in ['index.html', 'lessons.js', 'sw.js', 'manifest.webmanifest']:
    try:
        status, body = fetch(SITE + rel)
        local = open(os.path.join(ROOT, rel), 'rb').read()
        same_tail = body[-200:] == local[-200:]
        same_full = body == local
        print(f'LIVE {rel}: http={status} full_match={same_full} tail_match={same_tail}')
        if status != 200 or not same_tail:
            fails += 1
    except Exception as e:
        print(f'LIVE {rel}: ERROR {e}'); fails += 1

ok = not missing and not mismatch and fails == 0
print('VERIFY ' + ('LIVE ✓' if ok else 'FAILED ✗'))
sys.exit(0 if ok else 1)
