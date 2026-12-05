"""임시 앱 아이콘 생성 (ComfyUI 로 만든 아이콘으로 교체해도 됩니다).
사용법: python tools/make_icons.py [원본이미지.png]
원본을 주면 그 이미지를 정사각형으로 잘라 아이콘 크기별로 저장합니다."""
import sys, os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), '..', 'icons')
SIZES = [180, 192, 512]

def draw_default(S=1024):
    im = Image.new('RGB', (S, S), '#fff3dd')
    d = ImageDraw.Draw(im)
    d.ellipse([S*.05, S*.62, S*.95, S*1.3], fill='#9fd685')
    o, od, cream = '#f6a04d', '#e07f2f', '#fff1dc'
    cx, cy, r = S*.5, S*.52, S*.3
    d.polygon([(cx-r*.95, cy-r*.35), (cx-r*.75, cy-r*1.35), (cx-r*.1, cy-r*.85)], fill=o)
    d.polygon([(cx+r*.95, cy-r*.35), (cx+r*.75, cy-r*1.35), (cx+r*.1, cy-r*.85)], fill=o)
    d.polygon([(cx-r*.8, cy-r*.55), (cx-r*.7, cy-r*1.1), (cx-r*.3, cy-r*.8)], fill='#ffb3b3')
    d.polygon([(cx+r*.8, cy-r*.55), (cx+r*.7, cy-r*1.1), (cx+r*.3, cy-r*.8)], fill='#ffb3b3')
    d.ellipse([cx-r, cy-r, cx+r, cy+r], fill=o)
    for dx in (-.2, 0, .2):
        d.line([(cx+r*dx, cy-r*.95), (cx+r*dx, cy-r*.6)], fill=od, width=int(S*.025))
    d.ellipse([cx-r*.55, cy+r*.05, cx+r*.55, cy+r*.8], fill=cream)
    for sx in (-1, 1):
        ex = cx + sx*r*.4
        d.ellipse([ex-r*.17, cy-r*.35, ex+r*.17, cy+r*.08], fill='#2f3b2a')
        d.ellipse([ex-r*.11, cy-r*.25, ex+r*.11, cy+r*.06], fill='#57b86b')
        d.ellipse([ex-r*.12, cy-r*.32, ex-r*.02, cy-r*.22], fill='white')
    d.polygon([(cx-r*.1, cy+r*.2), (cx+r*.1, cy+r*.2), (cx, cy+r*.32)], fill='#ff8fa0')
    for sx in (-1, 1):
        d.ellipse([cx+sx*r*.72-r*.14, cy+r*.2, cx+sx*r*.72+r*.14, cy+r*.38], fill='#ffb0a8')
    return im

def main():
    os.makedirs(OUT, exist_ok=True)
    if len(sys.argv) > 1:
        src = Image.open(sys.argv[1]).convert('RGB')
        s = min(src.size); l = (src.width - s)//2; t = (src.height - s)//2
        base = src.crop((l, t, l+s, t+s))
    else:
        base = draw_default()
    for n in SIZES:
        base.resize((n, n), Image.LANCZOS).save(os.path.join(OUT, f'icon-{n}.png'))
    print('icons saved to', os.path.abspath(OUT))

if __name__ == '__main__':
    main()
