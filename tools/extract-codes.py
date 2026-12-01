# -*- coding: utf-8 -*-
"""استخراج کد اصلی هر درس یک بچ به فایل‌های Go جداگانه برای اجرا و مقایسه خروجی.
اجرا: python3 tools/extract-codes.py tools/batch6.py /tmp/gocheck/batch6
خروجی: برای هر درس یک پوشه <id>/ با main.go (یا code.txt اگر کد main نیست)
و چاپ خروجی موردانتظار (out) همان درس.
"""
import ast
import os
import sys

def main():
    path, outdir = sys.argv[1], sys.argv[2]
    src = open(path, encoding='utf-8').read()
    tree = ast.parse(src)
    collected = []
    def lesson(id, ch, title, level, min, summary, body, code, out, tip, ex, quiz):
        collected.append({'id': id, 'title': title, 'code': code, 'out': out})
    exec(compile(tree, path, 'exec'), {'lesson': lesson})
    for les in collected:
        d = os.path.join(outdir, str(les['id']))
        os.makedirs(d, exist_ok=True)
        fname = 'main.go' if 'package main' in les['code'] else 'code.txt'
        open(os.path.join(d, fname), 'w', encoding='utf-8').write(les['code'])
        print(f"--- lesson {les['id']}: {les['title']} [{fname}] expected out:")
        print(les['out'])
    print(f'extracted {len(collected)} lessons to {outdir}')

if __name__ == '__main__':
    main()
