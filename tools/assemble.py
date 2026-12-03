# -*- coding: utf-8 -*-
"""اسمبل build-lessons.py از tools/batch1..19.py + ترتیب نمایش tools/order-plan.json.

قانون ترتیب (از ۱٫۴٫۰): شماره درس = ترتیب آموزشی واقعی (ساده‌به‌پیچیده)؛
درس‌ها در کل اپ دقیقاً ۱ تا ۴۸۰ به ترتیب نمایش‌اند و پروژه نهایی GORM درس ۴۸۰
است. ترتیب نمایش از tools/order-plan.json می‌آید و شناسه‌ها با
tools/renumber.py داده شده‌اند؛ نگاشت قدیم→جدید در tools/renumber-map.json
است.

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
footer = footer.replace("assert len(L) == 400", "assert len(L) == 480")
footer = footer.replace("assert len(L) == 300", "assert len(L) == 480")
footer = footer.replace("assert len(L) == 50", "assert len(L) == 480")

plan = json.load(open(os.path.join(ROOT, "tools", "order-plan.json"), encoding="utf-8"))
assert sorted(int(c) for c in plan) == list(range(1, 19)), "plan باید ۱۸ فصل داشته باشد"

calls = {}
for n in range(1, 20):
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

assert sorted(calls) == list(range(1, 481)), "شناسه‌ها باید دقیقاً ۱ تا ۴۸۰ باشند"
parts = [header.rstrip() + "\n"]
for ch in range(1, 19):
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
print("build-lessons.py reassembled: 480 lessons")
