"""สร้างไอคอนแอป PWA จากสีประจำระบบ — รันซ้ำได้ ไม่ใช้ภาพ AI

pine  #0F4A35 = --primary (oklch 0.33 0.075 162)
brass #C68A2E = --brand-brass
ไฟล์ maskable เว้นขอบ 20% ตามพื้นที่ปลอดภัยที่ Android ครอบรูปเป็นวงกลม/สี่เหลี่ยมมน
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

PINE, BRASS, PAPER = (15, 74, 53), (198, 138, 46), (246, 245, 240)
FONT = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
OUT = Path(__file__).resolve().parent.parent / "public" / "icons"


def draw(size: int, safe: float) -> Image.Image:
    img = Image.new("RGB", (size, size), PINE)
    d = ImageDraw.Draw(img)
    box = size * safe                      # ความกว้างพื้นที่วางตัวอักษร
    font = ImageFont.truetype(FONT, int(box * 0.52))
    text = "SC"
    l, t, r, b = d.textbbox((0, 0), text, font=font)
    w, h = r - l, b - t
    x = (size - w) / 2 - l
    y = (size - h) / 2 - t - box * 0.06
    d.text((x, y), text, font=font, fill=PAPER)
    bar_w, bar_h = box * 0.46, max(2, box * 0.055)
    bx = (size - bar_w) / 2
    by = y + t + h + box * 0.09
    d.rounded_rectangle([bx, by, bx + bar_w, by + bar_h], radius=bar_h / 2, fill=BRASS)
    return img


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, size, safe in [
        ("icon-192.png", 192, 0.86),
        ("icon-512.png", 512, 0.86),
        ("maskable-512.png", 512, 0.62),
        ("apple-touch-icon.png", 180, 0.86),
    ]:
        draw(size, safe).save(OUT / name, optimize=True)
        print(OUT / name)


if __name__ == "__main__":
    main()
