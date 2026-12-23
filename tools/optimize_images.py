"""직접 만든 그림(ComfyUI 등)을 게임용으로 줄여 넣고, 목록 assets/images.json 을 다시 씁니다.
그림은 선택 사항입니다. 넣지 않은 단어·동화 장면은 게임 속 3D 모형이 그대로 나옵니다.

사용법:
  python tools/optimize_images.py <그림 폴더 또는 파일들> --kind words
  python tools/optimize_images.py out.png --kind words --name apple
  python tools/optimize_images.py --scan        그림은 그대로 두고 목록만 다시 쓰기
                                                (파일을 직접 복사해 넣었거나 지웠을 때)
  --kind : words | story   (저장 위치 assets/<kind>/)
  --name : 파일 하나일 때 저장 이름 (예: apple). 생략하면 원본 파일명 사용.
긴 변 기준 크기: words 640px, story 1600px.

게임은 images.json 에 적힌 파일만 불러옵니다. {"files": ["words/apple.png", "story/hat_1.png"]}
"""
import argparse, glob, json, os, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
MAX = {'words': 640, 'story': 1600}

def write_list():
    files = [f'{k}/{os.path.basename(p)}' for k in MAX for p in sorted(glob.glob(os.path.join(ROOT, k, '*.png')))]
    with open(os.path.join(ROOT, 'images.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'files': files}, f, ensure_ascii=False, indent=2); f.write('\n')
    print(f'assets/images.json: {len(files)} files')

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('inputs', nargs='*')
    ap.add_argument('--kind', choices=MAX.keys())
    ap.add_argument('--name')
    ap.add_argument('--scan', action='store_true')
    a = ap.parse_args()
    if a.scan and not a.inputs:
        return write_list()
    if not a.inputs or not a.kind:
        ap.error('그림 파일과 --kind 를 적거나, 목록만 다시 쓰려면 --scan 을 쓰세요')
    from PIL import Image
    files = []
    for p in a.inputs:
        if os.path.isdir(p):
            for ext in ('png', 'jpg', 'webp'):
                files += sorted(glob.glob(os.path.join(p, '*.' + ext)))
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
    write_list()

if __name__ == '__main__':
    main()
