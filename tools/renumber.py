# -*- coding: utf-8 -*-
"""شماره‌گذاری دوباره همه ۱۵۰ درس از ساده به پیچیده (نسخه ۱٫۴٫۰).

قانون جدید (جایگزین قانون ۱٫۳٫۱ که فقط شماره‌ها را صعودی می‌کرد):
شماره درس = ترتیب آموزشی واقعی؛ مبتدی → متوسط → پیشرفته → حرفه‌ای،
بدون اینکه درسی قبل از پیش‌نیازش بیاید. شماره قبلی ملاک نیست.

NEW_ORDER: فهرست شناسه‌های قدیمی به ترتیب جدید، فصل‌به‌فصل.
فصل‌ها (تعداد جدید): ۱: ۱۸، ۲: ۱۷، ۳: ۲۲، ۴: ۱۵، ۵: ۱۸، ۶: ۱۸، ۷: ۲۴، ۸: ۱۸.
تنها درسی که فصلش عوض می‌شود: ۷۱ (تابع کمکی برای شرط) از فصل ۲ به فصل ۳
می‌رود، چون پیش‌نیازش تابع است که در فصل ۳ یاد گرفته می‌شود.
درس ۵۰ قبلی (پروژه نهایی API وبلاگ) شماره ۱۵۰ می‌گیرد و آخرین درس می‌ماند.

این اسکریپت چه می‌کند:
- tools/renumber-map.json می‌سازد: {old_id: {new_id, new_ch, title}}
- در tools/batch*.py شناسه و فصل هر فراخوانی lesson() را عوض می‌کند و
  همه ارجاع‌های «درس N» داخل متن‌ها (ارقام فارسی) را به شماره جدید می‌برد.
  جایگذاری با re.sub تک‌گذره انجام می‌شود، پس نگاشت آبشاری نمی‌شود.
- tools/order-plan.json را با فصل‌بندی جدید می‌نویسد.
- عکس‌های images/cover-XX.jpg را دنبال درسشان می‌برد (تغییر نام).

بعد از این اسکریپت: python3 tools/assemble.py && python3 tools/build-lessons.py
اجرا: python3 tools/renumber.py (از ریشه پروژه)
"""
import json
import os
import re
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOLS = os.path.join(ROOT, "tools")

FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹"


def fa(n):
    return "".join(FA_DIGITS[int(d)] for d in str(n))


def parse_fa(s):
    return int("".join(str(FA_DIGITS.index(c)) for c in s))


# ترتیب جدید: شناسه‌های قدیمی به ترتیب ساده‌به‌پیچیده، فصل‌به‌فصل.
NEW_ORDER = [
    # فصل ۱ — شروع با Go (۱۸): نصب و ابزار، بعد نوع‌ها، بعد ورودی/خروجی، بعد پروژه
    [1, 2, 60, 59, 61, 3, 4, 56, 51, 52, 53, 5, 54, 55, 57, 58, 6, 62],
    # فصل ۲ — کنترل جریان (۱۷): شرط، بعد حلقه، بعد switch، بعد تمرین‌ها و پروژه
    [7, 63, 64, 8, 65, 66, 67, 9, 68, 10, 11, 69, 70, 74, 73, 72, 12],
    # فصل ۳ — توابع و داده‌ها (۲۲): تابع، بعد داده‌ها، بعد تابع‌های پیشرفته، بعد پروژه‌ها
    [13, 71, 15, 16, 17, 18, 88, 85, 75, 76, 77, 78, 14, 79, 80, 81, 82, 83, 84, 86, 87, 19],
    # فصل ۴ — اشاره‌گر، متد و اینترفیس (۱۵)
    [20, 89, 90, 21, 91, 92, 22, 93, 94, 95, 23, 24, 96, 97, 98],
    # فصل ۵ — خطا، ماژول و تست (۱۸): log ساده اول، بعد خطا، بعد ماژول، بعد تست
    [102, 25, 99, 101, 100, 26, 27, 103, 28, 29, 105, 104, 106, 107, 108, 30, 109, 110],
    # فصل ۶ — همزمانی (۱۸): گوروتین، چنل پایه و عمیق، select، همگام‌سازی، الگوها، پروژه
    [31, 32, 111, 112, 113, 33, 114, 34, 115, 116, 35, 117, 118, 119, 120, 121, 36, 122],
    # فصل ۷ — وب و لایبرری‌ها (۲۴): سرور پایه، روتینگ، JSON، Gin، دیتابیس، تست، ابزارها، gRPC، پروژه
    [37, 123, 124, 38, 125, 126, 39, 127, 128, 129, 130, 40, 131, 132, 133, 134, 135, 136, 42, 137, 41, 43, 44, 138],
    # فصل ۸ — حرفه‌ای شدن (۱۸): تمرین و ابزارها، بعد تست/پروفایل، بعد دپلوی، بعد پروژه‌ها
    [148, 149, 147, 142, 141, 146, 47, 45, 139, 46, 140, 143, 144, 145, 48, 49, 150, 50],
]


def main():
    flat = [old for ch in NEW_ORDER for old in ch]
    assert sorted(flat) == list(range(1, 151)), "ترتیب جدید باید دقیقاً ۱ تا ۱۵۰ را یک بار داشته باشد"
    assert len(flat) == len(set(flat)), "شناسه تکراری در ترتیب جدید"

    # عنوان هر درس قدیمی را از lessons.js فعلی بخوان (برای نگاشت)
    import subprocess
    out = subprocess.run(["node", "-e",
        "const fs=require('fs');const vm=require('vm');const c={window:{}};"
        "vm.runInNewContext(fs.readFileSync('lessons.js','utf8'),c);"
        "console.log(JSON.stringify(c.window.LESSONS.map(l=>[l.id,l.title,l.ch])))"],
        cwd=ROOT, capture_output=True, text=True, check=True).stdout
    titles = {i: (t, ch) for i, t, ch in json.loads(out)}

    renumber = {}
    plan = {}
    for ch_no, ids in enumerate(NEW_ORDER, start=1):
        plan[str(ch_no)] = []
        for pos, old in enumerate(ids):
            new = sum(len(c) for c in NEW_ORDER[:ch_no - 1]) + pos + 1
            renumber[old] = {"new_id": new, "new_ch": ch_no, "title": titles[old][0]}
            plan[str(ch_no)].append(new)

    changed = sum(1 for old, v in renumber.items() if v["new_id"] != old)
    print(f"درس‌هایی که شماره‌شان عوض می‌شود: {changed} از ۱۵۰ (بدون تغییر: {150 - changed})")

    # ۱) نگاشت را ذخیره کن
    with open(os.path.join(TOOLS, "renumber-map.json"), "w", encoding="utf-8") as f:
        json.dump({str(k): v for k, v in renumber.items()}, f, ensure_ascii=False, indent=1)

    # ۲) order-plan.json جدید (با شماره‌های جدید)
    with open(os.path.join(TOOLS, "order-plan.json"), "w", encoding="utf-8") as f:
        json.dump(plan, f, ensure_ascii=False)

    # ۳) batch*.py: شناسه و فصل فراخوانی + ارجاع‌های «درس N» در متن
    def ref_sub(m):
        old = parse_fa(m.group(1))
        assert old in renumber, f"ارجاع به درس ناموجود: {old}"
        return "درس " + fa(renumber[old]["new_id"])

    for n in range(1, 10):
        path = os.path.join(TOOLS, f"batch{n}.py")
        text = open(path, encoding="utf-8").read()

        def call_sub(m):
            old = int(m.group(1))
            v = renumber[old]
            return f"lesson({v['new_id']}, {v['new_ch']},"

        text2, n_calls = re.subn(r"lesson\(\s*(\d+)\s*,\s*(\d+)\s*,", call_sub, text)
        assert n_calls > 0, f"فراخوانی lesson در {path} پیدا نشد"
        text2, n_refs = re.subn(r"درس\s*([۰-۹]+)", ref_sub, text2)
        open(path, "w", encoding="utf-8").write(text2)
        print(f"batch{n}.py: {n_calls} فراخوانی، {n_refs} ارجاع «درس N» به‌روز شد")

    # ۴) عکس‌ها: cover قدیم → cover جدید (اول به پوشه موقت، بعد برگردان)
    tmpdir = os.path.join(ROOT, ".renumber-tmp")
    os.makedirs(tmpdir, exist_ok=True)
    for old, v in renumber.items():
        src = os.path.join(ROOT, "images", f"cover-{old:02d}.jpg")
        assert os.path.isfile(src), f"عکس درس {old} نیست: {src}"
        shutil.move(src, os.path.join(tmpdir, f"cover-{v['new_id']:02d}.jpg"))
    for name in os.listdir(tmpdir):
        shutil.move(os.path.join(tmpdir, name), os.path.join(ROOT, "images", name))
    os.rmdir(tmpdir)
    print("عکس‌ها تغییر نام دادند: ۱۵۰ فایل cover-XX.jpg")

    print("OK: renumber-map.json و order-plan.json و batch*.py و عکس‌ها به‌روز شدند")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
