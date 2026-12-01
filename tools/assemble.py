# -*- coding: utf-8 -*-
"""اسمبل build-lessons.py از tools/batch1..9.py + ترتیب نمایش tools/order-plan.json.

قانون ترتیب (از ۱٫۳٫۱): در هر فصل درس‌ها دقیقاً بر اساس شماره/شناسه‌شان
مرتب‌اند (صعودی) تا شماره‌ای که کاربر روی کارت می‌بیند همان ترتیب نمایش
باشد و مسیر یادگیری از ساده به پیچیده برود: اول درس‌های هسته ۱ تا ۵۰، بعد
درس‌های عمیق‌کننده ۵۱ تا ۱۵۰ که همان موضوع را یک دور عمیق‌تر می‌کنند.
تنها استثنا: درس ۵۰ (پروژه نهایی: API وبلاگ کامل) با اینکه شماره‌اش کوچک
است، آخرین درس فصل ۸ و آخرین درس کل اپ می‌ماند؛ چون پیش‌نیازش همه فصل‌هاست
و اگر وسط فصل ۸ می‌آمد مسیر یادگیری خراب می‌شد. شناسه هیچ درسی عوض نمی‌شود.

اجرا: python3 tools/assemble.py (از ریشه پروژه)
"""
import ast
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools", "build-lessons.py")
src = open(SRC, encoding="utf-8").read()

header_end = None
for marker in ("# ---------- فصل ۱ ----------", "# ---------- فصل 1 ----------", "# ---------- بچ 1 "):
    if marker in src:
        header_end = src.index(marker)
        break
assert header_end is not None, "نشان شروع درس‌ها پیدا نشد"
footer_start = src.index("# ---------- خروجی ----------")
header = src[:header_end]
footer = src[footer_start:]
footer = footer.replace("assert len(L) == 50", "assert len(L) == 150")

plan = json.load(open(os.path.join(ROOT, "tools", "order-plan.json"), encoding="utf-8"))
assert sorted(int(c) for c in plan) == list(range(1, 9)), "plan باید ۸ فصل داشته باشد"

calls = {}
for n in range(1, 10):
    path = os.path.join(ROOT, "tools", f"batch{n}.py")
    text = open(path, encoding="utf-8").read()
    tree = ast.parse(text)
    found = []
    for node in tree.body:
        if (isinstance(node, ast.Expr) and isinstance(node.value, ast.Call)
                and isinstance(node.value.func, ast.Name) and node.value.func.id == "lesson"):
            seg = ast.get_source_segment(text, node)
            assert seg, f"no source for call in {path}"
            call = ast.parse(seg).body[0].value
            lid = call.args[0].value
            assert lid not in calls, f"شناسه تکراری: {lid}"
            calls[lid] = seg
            found.append(lid)
    print(f"batch{n}.py: {len(found)} calls, ids {found[0]}..{found[-1]} OK")

assert sorted(calls) == list(range(1, 151)), "شناسه‌ها باید دقیقاً ۱ تا ۱۵۰ باشند"
parts = [header.rstrip() + "\n"]
for ch in range(1, 9):
    ids = plan[str(ch)]
    assert len(ids) == len(set(ids)), f"فصل {ch}: شناسه تکراری در plan"
    for lid in ids:
        seg = calls[lid]
        call = ast.parse(seg).body[0].value
        assert call.args[1].value == ch, f"درس {lid}: فصلش {call.args[1].value} است ولی plan آن را در فصل {ch} گذاشته"
    parts.append(f"\n# ---------- فصل {ch} ----------\n")
    parts.append("\n\n".join(calls[lid] for lid in ids) + "\n")
    print(f"فصل {ch}: {len(ids)} درس OK")

parts.append("\n" + footer)
open(SRC, "w", encoding="utf-8").write("".join(parts))
print("build-lessons.py reassembled: 150 lessons")
