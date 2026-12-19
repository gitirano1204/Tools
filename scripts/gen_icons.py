#!/usr/bin/env python3
"""멜론 뮤직 PWA 아이콘 생성 (Pillow 필요).

  python3 scripts/gen_icons.py
  -> music/icons/icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
"""
from __future__ import annotations

import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "music", "icons")
G1 = (0, 224, 74)   # 밝은 그린
G2 = (0, 158, 46)   # 진한 그린
WHITE = (255, 255, 255, 255)


def gradient_bg(size: int) -> Image.Image:
    img = Image.new("RGBA", (size, size), G2 + (255,))
    px = img.load()
    for y in range(size):
        t = y / max(1, size - 1)
        r = int(G1[0] + (G2[0] - G1[0]) * t)
        g = int(G1[1] + (G2[1] - G1[1]) * t)
        b = int(G1[2] + (G2[2] - G1[2]) * t)
        for x in range(size):
            # 대각선 그라데이션
            u = (x / size + t) / 2
            r2 = int(G1[0] + (G2[0] - G1[0]) * u)
            g2 = int(G1[1] + (G2[1] - G1[1]) * u)
            b2 = int(G1[2] + (G2[2] - G1[2]) * u)
            px[x, y] = (r2, g2, b2, 255)
    return img


def draw_note(img: Image.Image, scale: float, cx_shift: float = 0.0, cy_shift: float = 0.0) -> None:
    """크기 512 기준으로 그린 뒤 scale 만큼 줄여 중앙에 배치."""
    s = 512
    layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    # 두 개의 음표 머리
    d.ellipse((140, 318, 236, 388), fill=WHITE)
    d.ellipse((292, 282, 388, 352), fill=WHITE)
    # 기둥
    d.rectangle((224, 130, 246, 356), fill=WHITE)
    d.rectangle((376, 94, 398, 320), fill=WHITE)
    # 기둥을 잇는 빔(기울어진 막대)
    d.polygon([(224, 130), (398, 94), (398, 152), (224, 188)], fill=WHITE)
    if scale != 1.0 or cx_shift or cy_shift:
        ns = max(1, int(s * scale))
        layer = layer.resize((ns, ns), Image.LANCZOS)
        canvas = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        canvas.paste(layer, ((s - ns) // 2 + int(cx_shift), (s - ns) // 2 + int(cy_shift)), layer)
        layer = canvas
    img.alpha_composite(layer)


def rounded(img: Image.Image, radius: float) -> Image.Image:
    s = img.size[0]
    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, s - 1, s - 1), radius=int(s * radius), fill=255)
    out = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    # 512 (any) — 모서리 둥근 사각형
    base = gradient_bg(512)
    draw_note(base, 1.0)
    rounded(base, 0.22).save(os.path.join(OUT, "icon-512.png"))
    # 192
    rounded(base, 0.22).resize((192, 192), Image.LANCZOS).save(os.path.join(OUT, "icon-192.png"))
    # maskable 512 — 꽉 찬 배경, 음표는 가운데 70% 안전 영역
    m = gradient_bg(512)
    draw_note(m, 0.72)
    m.save(os.path.join(OUT, "icon-maskable-512.png"))
    # apple-touch-icon 180 — 꽉 찬 배경(OS가 둥글게 처리)
    a = gradient_bg(180)
    note = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    draw_note(note, 0.86)
    a.alpha_composite(note.resize((180, 180), Image.LANCZOS))
    a.convert("RGB").save(os.path.join(OUT, "apple-touch-icon.png"))
    print("아이콘 생성 완료:", sorted(os.listdir(OUT)))


if __name__ == "__main__":
    main()
