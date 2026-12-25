# Draws the app icons: python tools/icons.py
import math, os
from PIL import Image, ImageDraw
OUT, RED, K = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'), (167, 49, 33), 4
def mark(size, scale, back):  # a white location mark with a round hole, centred by eye
    n = size * K; im = Image.new('RGBA', (n, n), back + (255,) if back else (0, 0, 0, 0)); m = Image.new('L', (n, n), 0); d = ImageDraw.Draw(m)
    r = n * scale * .37; h = n * scale; cx, top = n / 2, (n - h) / 2; cy = top + r; tip = top + h; a = math.asin(r / (tip - cy))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255); x, y = r * math.cos(a), cy + r * math.sin(a); d.polygon([(cx - x, y), (cx + x, y), (cx, tip)], fill=255)
    q = r * .42; d.ellipse([cx - q, cy - q, cx + q, cy + q], fill=0)
    im.paste((255, 255, 255, 255), (0, 0), m); return im.resize((size, size), Image.LANCZOS)
mark(1024, .60, RED).convert('RGB').save(os.path.join(OUT, 'icon.png')); mark(1024, .42, None).save(os.path.join(OUT, 'android-icon-foreground.png')); mark(64, .78, RED).save(os.path.join(OUT, 'favicon.png'))
