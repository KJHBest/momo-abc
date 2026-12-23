"""글꼴을 게임 안에 넣기: 게임에 나오는 글자만 담은 작은 woff2 를 받아 assets/fonts 에 저장합니다.

    python tools/make_fonts.py --list   # 받지 않고, 어떤 글자가 필요한지만 보기
    python tools/make_fonts.py          # 받아서 저장하고 assets/fonts/fonts.css 를 새로 씀

- Andika(영어), Jua(한글), Bungee(간판): 모두 SIL Open Font License 1.1 이라 함께 배포해도 됩니다. 라이선스 글도 같이 저장합니다.
- 글자를 새로 추가했을 때(data.js·voice.js 의 우리말 등) 다시 실행하고, 이어서 python tools/stamp.py 를 실행하세요.
- 추가로 설치할 것 없이 파이썬만 있으면 됩니다.
"""
import re, sys, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/fonts'
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'  # 이 표시가 있어야 woff2 로 줌
ASCII = ''.join(map(chr, range(0x20, 0x7f)))
FONTS = [  # 이름, 굵기, 구글 글꼴 저장소의 폴더
    ('Andika', [400, 700], 'andika'), ('Jua', [400], 'jua'), ('Bungee', [400], 'bungee'),
]
CHUNK = 220  # 주소가 너무 길어지지 않게 한 번에 이만큼씩


def chars():
    """게임 화면에 나올 수 있는 글자 모으기 (주석도 섞이지만 조금 넉넉한 편이 안전)"""
    text = ''.join(p.read_text('utf8') for p in [ROOT / 'index.html', *sorted(ROOT.glob('js/*.js')), *sorted(ROOT.glob('js/world/**/*.js'))])
    # 주석에만 있는 한글은 빼서 크기를 줄임
    text = re.sub(r'/\*.*?\*/', '', text, flags=re.S); text = re.sub(r'(^|\s)//[^\n]*', '', text)
    ko = ''.join(sorted({c for c in text if '\uac00' <= c <= '\ud7a3' or c in 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'}))
    sign = ''.join(sorted({c for c in text if c in '·…–—’‘“”×÷→←↑↓•°!?~āēīōūəðθ'}))
    return {'Andika': ASCII + sign, 'Jua': ASCII + sign + ko, 'Bungee': ASCII}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as r: return r.read()


def urange(s):
    """unicode-range 표기"""
    c = sorted(map(ord, s)); out, a = [], c[0]
    for i, v in enumerate(c):
        if i + 1 == len(c) or c[i + 1] != v + 1: out.append(f'U+{a:X}' + (f'-{v:X}' if v != a else '')); a = c[i + 1] if i + 1 < len(c) else 0
    return ', '.join(out)


def main():
    sys.stdout.reconfigure(encoding='utf-8'); need = chars()
    for k, v in need.items(): print(f'{k}: {len(v)}자')
    if '--list' in sys.argv: print(need['Jua']); return
    OUT.mkdir(parents=True, exist_ok=True); new, css = {}, ['/* tools/make_fonts.py 가 만든 파일입니다. 글꼴은 모두 SIL Open Font License 1.1 (OFL-*.txt) */']
    for name, weights, folder in FONTS:
        s = ''.join(dict.fromkeys(need[name])); parts = [s[i:i + CHUNK] for i in range(0, len(s), CHUNK)]
        for w in weights:
            for n, part in enumerate(parts):
                sheet = get(f'https://fonts.googleapis.com/css2?family={name}:wght@{w}&display=swap&text={urllib.parse.quote(part)}').decode()
                m = re.search(r"url\((https://fonts\.gstatic\.com/[^)]+)\)\s*format\('woff2'\)", sheet)
                if not m: sys.exit(f'{name} {w}: woff2 주소를 찾지 못했어요. 기존 글꼴은 그대로 두었습니다.')
                data = get(m[1])
                if data[:4] != b'wOF2': sys.exit(f'{name} {w}: 받은 파일이 woff2 가 아니에요. 기존 글꼴은 그대로 두었습니다.')
                f = f'{folder}-{w}{f"-{n + 1}" if len(parts) > 1 else ""}.woff2'; new[f] = data
                css.append(f"@font-face {{ font-family: '{name}'; font-weight: {w}; font-style: normal; font-display: swap; src: url({f}) format('woff2'); unicode-range: {urange(part)}; }}")
                print(f, f'{len(data) / 1024:.1f}KB')
        lic = get(f'https://raw.githubusercontent.com/google/fonts/main/ofl/{folder}/OFL.txt')
        if b'SIL OPEN FONT LICENSE' not in lic.upper(): sys.exit(f'{name}: 라이선스 글을 받지 못했어요.')
        new[f'OFL-{name}.txt'] = lic
    # 모두 받은 뒤에만 한꺼번에 바꿈
    for f in OUT.glob('*.woff2'): f.unlink()
    for f, d in new.items(): (OUT / f).write_bytes(d)
    (OUT / 'fonts.css').write_text('\n'.join(css) + '\n', 'utf8', newline='\n')
    print('assets/fonts 에 저장했어요. 이어서 python tools/stamp.py 를 실행하세요.')


if __name__ == '__main__': main()
