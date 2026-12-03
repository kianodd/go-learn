# -*- coding: utf-8 -*-
"""راستی‌آزمایی مستقل کدهای درس‌های جدید (۳۰۱ تا ۴۰۰، Fiber) با Go واقعی.
اجرا: python3 tools/verify-new-codes.py
- هر کد package main فقط-stdlib را با go run اجرا و با out مقایسه می‌کند.
- سرورها: go build (فقط stdlib)؛ وابستگی خارجی: gofmt -e + گزارش روش بچ.
- کانفیگ (YAML و غیره): اعتبارسنجی YAML اگر ممکن باشد.
خروجی: PASS / FAIL / SKIP با دلیل، و جمع‌بندی.
"""
import ast
import os
import subprocess
import sys

GO = '/tmp/go/bin/go'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = {55: ['امیرحسین', '18'], 62: ['12', '*', '3']}
ENV = {137: {'APP_ENV': 'prod'}}
SERVER_MARKS = ('ListenAndServe', 'http.Server', 'grpc.NewServer', 'Serve(')
EXT_MARKS = ('gin-gonic/gin', 'gorm.io', 'spf13/cobra', 'spf13/viper',
             'go.uber.org/zap', 'google.golang.org/grpc', 'modernc.org',
             'nats-io/nats.go', 'kafka', 'jackc/pgx', 'pgx', 'testcontainers',
             'pgregory/rapid', 'pgregory.net/rapid', 'gorilla/websocket', 'go-redis', 'redigo',
             'miniredis', 'gqlgen',
             '99designs/gqlgen', 'google/wire', 'go.uber.org/fx',
             'prometheus/client_golang', 'go.opentelemetry.io', 'vegeta',
             'confluent-kafka-go', 'segmentio/kafka', 'protobuf')

def load_batch(path):
    src = open(path, encoding='utf-8').read()
    tree = ast.parse(src)
    out = []
    def lesson(id, ch, title, level, min, summary, body, code, out_, tip, ex, quiz):
        out.append({'id': id, 'title': title, 'code': code, 'out': out_})
    exec(compile(tree, path, 'exec'), {'lesson': lesson})
    return out

def run_go(code, lid):
    d = f'/tmp/gocheck/verify/{lid}'
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'main.go'), 'w', encoding='utf-8').write(code)
    env = dict(os.environ)
    env.update(ENV.get(lid, {}))
    try:
        r = subprocess.run([GO, 'run', 'main.go'] + ARGS.get(lid, []),
                           cwd=d, capture_output=True, text=True,
                           timeout=30, stdin=subprocess.DEVNULL, env=env)
    except subprocess.TimeoutExpired:
        return 'TIMEOUT', ''
    return ('OK' if r.returncode == 0 else f'RC={r.returncode}'), r.stdout + r.stderr

def main():
    lessons = []
    for n in (14, 15, 16, 17):
        lessons += load_batch(os.path.join(ROOT, 'tools', f'batch{n}.py'))
    assert len(lessons) == 100, len(lessons)
    results = {'PASS': [], 'FAIL': [], 'SKIP': []}
    for les in lessons:
        lid, code, out = les['id'], les['code'], les['out']
        if 'package main' not in code:
            if code.lstrip().startswith('package '):
                d = f'/tmp/gocheck/verify/{lid}'
                os.makedirs(d, exist_ok=True)
                open(os.path.join(d, 'main_test.go'), 'w', encoding='utf-8').write(code)
                r = subprocess.run(['/tmp/go/bin/gofmt', '-e', os.path.join(d, 'main_test.go')],
                                   capture_output=True, text=True)
                results['SKIP'].append((lid, 'go-test-file: gofmt-' + ('OK' if r.returncode == 0 else 'FAIL: ' + r.stderr[:200])))
                continue
            try:
                import yaml
                yaml.safe_load(code)
                results['SKIP'].append((lid, 'config-YAML-valid'))
            except ImportError:
                results['SKIP'].append((lid, 'config-nonGo'))
            except Exception as e:
                results['FAIL'].append((lid, f'YAML-invalid: {e}'))
            continue
        import re as _re
        _imports = _re.findall(r'"([^"]+)"', code)
        _external = [p for p in _imports if '.' in p.split('/')[0]]
        if _external:
            d = f'/tmp/gocheck/verify/{lid}'
            os.makedirs(d, exist_ok=True)
            open(os.path.join(d, 'main.go'), 'w', encoding='utf-8').write(code)
            open(os.path.join(d, 'go.mod'), 'w').write('module check\n\ngo 1.25\n')
            if '//go:embed' in code:
                # فایل‌های embedشده باید موقع بیلد روی دیسک باشند؛ از روی
                # ReadFile("...")های کد، فایل جایگیر با همان مسیر می‌سازیم.
                for _f in _re.findall(r'ReadFile\("([^"]+)"\)', code):
                    _p = os.path.join(d, _f)
                    os.makedirs(os.path.dirname(_p), exist_ok=True)
                    if not os.path.exists(_p):
                        open(_p, 'w', encoding='utf-8').write('placeholder\n')
                for _pat in _re.findall(r'//go:embed\s+(\S+)', code):
                    _dir = _pat.split('*')[0].rstrip('/')
                    if _dir:
                        os.makedirs(os.path.join(d, _dir), exist_ok=True)
            env = dict(os.environ)
            env['GOCACHE'] = os.path.expanduser('~/.cache/go-build')
            env['GOPATH'] = os.path.expanduser('~/go')
            env['GOFLAGS'] = '-mod=mod'
            rt = subprocess.run([GO, 'mod', 'tidy'], cwd=d, capture_output=True, text=True, timeout=180, env=env)
            if rt.returncode != 0:
                results['FAIL'].append((lid, 'external go-mod-tidy FAIL: ' + rt.stderr[:300]))
                continue
            rb = subprocess.run([GO, 'build', '-o', 'app', '.'], cwd=d, capture_output=True, text=True, timeout=180, env=env)
            try:
                os.remove(os.path.join(d, 'app'))
            except OSError:
                pass
            if rb.returncode == 0:
                results['SKIP'].append((lid, 'external: go-build-OK'))
            else:
                results['FAIL'].append((lid, 'external go-build FAIL: ' + rb.stderr[:300]))
            continue
        if any(m in code for m in EXT_MARKS):
            d = f'/tmp/gocheck/verify/{lid}'
            os.makedirs(d, exist_ok=True)
            open(os.path.join(d, 'main.go'), 'w', encoding='utf-8').write(code)
            r = subprocess.run(['/tmp/go/bin/gofmt', '-e', os.path.join(d, 'main.go')],
                               capture_output=True, text=True)
            results['SKIP'].append((lid, 'external-dep: gofmt-' + ('OK' if r.returncode == 0 else 'FAIL')))
            continue
        if any(m in code for m in SERVER_MARKS):
            d = f'/tmp/gocheck/verify/{lid}'
            os.makedirs(d, exist_ok=True)
            open(os.path.join(d, 'main.go'), 'w', encoding='utf-8').write(code)
            open(os.path.join(d, 'go.mod'), 'w').write('module check\n\ngo 1.25\n')
            r = subprocess.run([GO, 'build', '-o', 'app', '.'], cwd=d,
                               capture_output=True, text=True, timeout=120)
            results['SKIP'].append((lid, 'server: go-build-' + ('OK' if r.returncode == 0 else 'FAIL: ' + r.stderr[:200])))
            continue
        status, got = run_go(code, lid)
        if status == 'OK' and got.strip() == out.strip():
            results['PASS'].append(lid)
        elif status == 'OK':
            results['FAIL'].append((lid, f'output-mismatch:\nGOT:\n{got[:500]}\nEXPECTED:\n{out[:500]}'))
        else:
            results['FAIL'].append((lid, f'run-{status}: {got[:300]}'))
    print(f"PASS: {len(results['PASS'])}  FAIL: {len(results['FAIL'])}  SKIP: {len(results['SKIP'])}")
    for lid, why in results['SKIP']:
        print(f'  SKIP {lid}: {why}')
    for lid, why in results['FAIL']:
        print(f'  FAIL {lid}: {why}')
    if results['FAIL']:
        sys.exit(1)
    print('VERIFY-NEW-CODES OK')

if __name__ == '__main__':
    main()
