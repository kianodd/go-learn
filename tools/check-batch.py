# -*- coding: utf-8 -*-
"""اعتبارسنجی یک بچ درس (batchN.py) بدون دست زدن به فایل‌های مشترک.
اجرا: python3 tools/check-batch.py tools/batch6.py 51 74
- بچ را با lesson() ساختگی اجرا می‌کند و همه فراخوان‌ها را جمع می‌کند.
- همان assertهای سازنده اصلی را روی هر درس اعمال می‌کند (متن، نکته، کد، کوییز).
- شناسه‌ها باید دقیقاً بازه داده‌شده و یکتا باشند.
"""
import ast
import sys

def main():
    path, lo, hi = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    src = open(path, encoding='utf-8').read()
    tree = ast.parse(src)
    calls = []
    for node in tree.body:
        if (isinstance(node, ast.Expr) and isinstance(node.value, ast.Call)
                and isinstance(node.value.func, ast.Name) and node.value.func.id == 'lesson'):
            calls.append(ast.get_source_segment(src, node))
    collected = []
    def lesson(id, ch, title, level, min, summary, body, code, out, tip, ex, quiz):
        body = body.replace('</p></aside>',
            '</p><img class="tip-gopher-below" src="images/gopher-official.png" alt="گوفر، مسکات Go" loading="lazy"></aside>')
        collected.append({'id': id, 'ch': ch, 'title': title, 'level': level, 'min': min,
                          'summary': summary, 'body': body, 'code': code, 'out': out,
                          'tip': tip, 'ex': ex, 'quiz': quiz})
    exec(compile(tree, path, 'exec'), {'lesson': lesson})
    assert len(collected) == len(calls) and len(collected) == hi - lo + 1, \
        f'تعداد درس‌ها {len(collected)} است، انتظار {hi - lo + 1}'
    ids = [l['id'] for l in collected]
    assert ids == list(range(lo, hi + 1)), f'شناسه‌ها باید {lo}..{hi} پشت سر هم باشند: {ids}'
    for les in collected:
        assert les['title'] and len(les['body']) > 600, (les['id'], 'body کوتاه')
        assert les['summary'], (les['id'], 'summary ندارد')
        assert len(les['code']) > 20, (les['id'], 'code کوتاه')
        assert les['tip'] and les['tip'].startswith('گوفر: '), (les['id'], 'tip باید با «گوفر: » شروع شود')
        assert les['ex'], (les['id'], 'ex ندارد')
        assert les['level'] in ('مبتدی', 'متوسط', 'پیشرفته'), (les['id'], 'level نامعتبر')
        n_inline = les['body'].count('tip-inline')
        assert 1 <= n_inline <= 3, (les['id'], 'tip-inline:', n_inline)
        assert les['body'].count('tip-gopher-below') == n_inline, (les['id'], 'عکس گوفر زیر نکته‌ها نیست')
        assert les['body'].count('code-sample') >= 1, (les['id'], 'code-sample ندارد')
        assert les['body'].count('output-sample') >= 1, (les['id'], 'output-sample ندارد')
        q = les['quiz']
        assert isinstance(q, list) and len(q) == 3, (les['id'], 'کوییز باید ۳ سوال باشد')
        for item in q:
            assert item['q'] and len(item['options']) == 4, (les['id'], 'هر سوال ۴ گزینه')
            assert all(o for o in item['options']) and len(set(item['options'])) == 4, (les['id'], 'گزینه‌ها تکراری/خالی')
            assert isinstance(item['answer'], int) and 0 <= item['answer'] <= 3, (les['id'], 'answer نامعتبر')
            assert item['why'] and len(item['why']) > 10, (les['id'], 'why کوتاه')
    titles = [l['title'] for l in collected]
    assert len(set(titles)) == len(titles), 'عنوان تکراری در بچ'
    print(f'OK: {path} — {len(collected)} درس، ids {lo}..{hi}، همه assertها پاس شدند')

if __name__ == '__main__':
    main()
