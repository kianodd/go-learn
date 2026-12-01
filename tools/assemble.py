# -*- coding: utf-8 -*-
"""اسمبل build-lessons.py از tools/batch1..5.py — فقط فراخوان‌های lesson() بیرون کشیده می‌شوند.
اجرا: python3 tools/assemble.py (از ریشه پروژه)"""
import ast, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "tools", "build-lessons.py")
src = open(SRC, encoding="utf-8").read()

header_end = None
for marker in ("# ---------- فصل ۱ ----------", "# ---------- بچ 1 "):
    if marker in src:
        header_end = src.index(marker)
        break
assert header_end is not None, "نشان شروع درس‌ها پیدا نشد"
footer_start = src.index("# ---------- خروجی ----------")
header = src[:header_end]
footer = src[footer_start:]

parts = [header.rstrip() + "\n"]
for n in range(1, 6):
    path = os.path.join(ROOT, "tools", f"batch{n}.py")
    text = open(path, encoding="utf-8").read()
    tree = ast.parse(text)
    calls = []
    for node in tree.body:
        if (isinstance(node, ast.Expr) and isinstance(node.value, ast.Call)
                and isinstance(node.value.func, ast.Name) and node.value.func.id == "lesson"):
            seg = ast.get_source_segment(text, node)
            assert seg, f"no source for call in {path}"
            calls.append(seg)
    assert len(calls) == 10, f"{path}: {len(calls)} lesson calls, expected 10"
    ids = []
    for seg in calls:
        t = ast.parse(seg)
        call = t.body[0].value
        ids.append(call.args[0].value)
    assert ids == list(range((n - 1) * 10 + 1, n * 10 + 1)), f"{path}: ids {ids}"
    parts.append(f"\n# ---------- بچ {n} (درس‌های {ids[0]} تا {ids[-1]}) ----------\n")
    parts.append("\n\n".join(calls) + "\n")
    print(f"batch{n}.py: 10 calls, ids {ids[0]}..{ids[-1]} OK")

parts.append("\n" + footer)
open(SRC, "w", encoding="utf-8").write("".join(parts))
print("build-lessons.py reassembled")
