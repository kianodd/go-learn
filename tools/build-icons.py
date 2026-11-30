# -*- coding: utf-8 -*-
"""ساخت آیکون‌های PWA گوفر/Go با PIL — بدون هیچ فایل خارجی."""
from PIL import Image, ImageDraw, ImageFont
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'icons')
os.makedirs(OUT, exist_ok=True)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

def make(size, path, maskable=False):
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pad = int(size * 0.10) if maskable else int(size * 0.04)
    # پس‌زمینه فیروزه‌ای Go با گوشه گرد
    d.rounded_rectangle([pad, pad, size - pad, size - pad], radius=int(size * 0.22), fill=(0, 173, 216, 255))
    # گوش‌های گوفر (قهوه‌ای روشن) بالای مربع
    ear_r = int(size * 0.11)
    for cx in (int(size * 0.30), int(size * 0.70)):
        cy = pad + int(size * 0.10)
        d.ellipse([cx - ear_r, cy - ear_r, cx + ear_r, cy + ear_r], fill=(169, 124, 80, 255))
        d.ellipse([cx - ear_r // 2, cy - ear_r // 2, cx + ear_r // 2, cy + ear_r // 2], fill=(232, 195, 154, 255))
    # متن GO سفید و درشت
    font = ImageFont.truetype(FONT, int(size * 0.34))
    text = 'GO'
    bbox = d.textbbox((0, 0), text, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    d.text(((size - tw) / 2 - bbox[0], (size - th) / 2 - bbox[1] + int(size * 0.06)),
           text, font=font, fill=(255, 255, 255, 255))
    img.save(path)
    print('wrote', path, img.size)

make(192, os.path.join(OUT, 'icon-192.png'))
make(512, os.path.join(OUT, 'icon-512.png'))
make(512, os.path.join(OUT, 'icon-maskable-512.png'), maskable=True)
make(180, os.path.join(OUT, 'apple-touch-icon.png'))
print('OK')
