"""ComfyUI 로 만든 큰 PNG 를 iPad 용으로 줄입니다 (원본은 assets_src 에 보관 권장).
사용법:
  python tools/optimize_images.py <ComfyUI 출력 폴더 또는 파일들> --kind words
  python tools/optimize_images.py out/*.png --kind bg
  --kind : words | cat | bg | story | ui   (저장 위치 assets/<kind>/)
  --name : 파일 하나일 때 저장 이름 (예: apple). 생략하면 원본 파일명 사용.
긴 변 기준 크기: words/cat 640px, bg/story/ui 1600px.
"""
import argparse, glob, os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
MAX = {'words': 640, 'cat': 640, 'bg': 1600, 'story': 1600, 'ui': 1600}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('inputs', nargs='+')
    ap.add_argument('--kind', required=True, choices=MAX.keys())
    ap.add_argument('--name')
    a = ap.parse_args()
    files = []
    for p in a.inputs:
        if os.path.isdir(p):
            files += sorted(glob.glob(os.path.join(p, '*.png')) + glob.glob(os.path.join(p, '*.jpg')) + glob.glob(os.path.join(p, '*.webp')))
        else:
            files += glob.glob(p)
    if not files:
        sys.exit('no input images')
    out_dir = os.path.join(ROOT, a.kind); os.makedirs(out_dir, exist_ok=True)
    for f in files:
        im = Image.open(f)
        im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
        im.thumbnail((MAX[a.kind], MAX[a.kind]), Image.LANCZOS)
        name = a.name if (a.name and len(files) == 1) else os.path.splitext(os.path.basename(f))[0]
        dst = os.path.join(out_dir, name.lower() + '.png')
        im.save(dst, optimize=True)
        print(f'{os.path.basename(f)} -> assets/{a.kind}/{name.lower()}.png {im.size}')

if __name__ == '__main__':
    main()
