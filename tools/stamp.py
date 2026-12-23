"""올리기(배포) 전에 한 번 실행: 버전 번호와 파일 목록을 새로 찍습니다.

    python tools/stamp.py          # sw-files.js 와 index.html 의 버전을 새로 씀
    python tools/stamp.py --check  # 바뀐 파일이 있는데 안 찍었으면 알려 줌 (끝낼 때 코드 1)

- 버전은 코드 파일 내용으로 계산하므로, 바뀐 것이 없으면 번호도 그대로입니다.
- 실행하지 않고 올려도 게임은 언제나 최신으로 나옵니다. 다만 인터넷 없이 켜기(오프라인)가 새 버전으로 바뀌지 않아요.
"""
import hashlib, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEXT = {'.html', '.css', '.js', '.json', '.webmanifest', '.txt'}
SKIP = {'sw.js', 'sw-files.js', 'assets.html'}
META = re.compile(rb'(<meta name="app-version" content=")[^"]*(">)')


def digest(p: Path, data: bytes = None) -> str:
    b = p.read_bytes() if data is None else data
    if p.suffix in TEXT: b = b.replace(b'\r\n', b'\n')   # git 이 줄바꿈을 바꿔도 같은 지문
    return hashlib.sha256(b).hexdigest()[:12]


def rel(p: Path) -> str: return p.relative_to(ROOT).as_posix()


def collect():
    code, media = {}, {}
    pats = ['manifest.webmanifest', 'favicon.ico', 'css/**/*.css', 'js/**/*.js', 'assets/images.json', 'assets/fonts/*.css', 'assets/audio/manifest.json',
            'vendor/*.js', 'icons/*.png', 'assets/fonts/*.woff2', 'assets/ui/*', 'assets/audio/**/*.mp3', 'assets/words/*', 'assets/story/*']
    for pat in pats:
        for p in sorted(ROOT.glob(pat)):
            r = rel(p)
            if not p.is_file() or r in SKIP or p.name.startswith('.'): continue
            (code if p.suffix in TEXT and not r.startswith('vendor/') else media)[r] = digest(p)
    # 목소리는 게임이 목록에 적힌 것만 부르므로 그것만
    try: listed = {f'assets/audio/{f}.mp3' for f in json.loads((ROOT / 'assets/audio/manifest.json').read_text('utf8'))['files']}
    except (OSError, KeyError, ValueError): listed = set()
    media = {k: v for k, v in media.items() if not k.startswith('assets/audio/') or k in listed}
    return code, media


def main():
    html = ROOT / 'index.html'; src = html.read_bytes()
    if not META.search(src): sys.exit('index.html 에 <meta name="app-version" content=""> 가 없어요.')
    code, media = collect()
    bare = digest(html, META.sub(rb'\1\2', src))
    v = hashlib.sha256(json.dumps([bare, sorted(code.items()), sorted(media.items())]).encode()).hexdigest()[:10]
    new = META.sub(rb'\g<1>' + v.encode() + rb'\2', src); code['index.html'] = digest(html, new)
    out = '/* tools/stamp.py 가 만든 파일입니다. 손으로 고치지 마세요. */\nself.MOMO_FILES = ' + json.dumps({'v': v, 'code': code, 'media': media}, ensure_ascii=False, separators=(',', ':')).replace('"media":{', '\n"media":{') + ';\n'
    dst = ROOT / 'sw-files.js'; old = dst.read_text('utf8') if dst.exists() else ''
    if '--check' in sys.argv:
        ok = old == out and new == src; print('버전이 맞아요: ' + v if ok else '바뀐 파일이 있어요. python tools/stamp.py 를 실행하세요.'); sys.exit(0 if ok else 1)
    if new != src: html.write_bytes(new)
    dst.write_text(out, 'utf8', newline='\n')
    size = sum((ROOT / p).stat().st_size for p in [*code, *media]) / 1e6
    print(f'버전 {v} · 코드 {len(code)}개 · 큰 파일 {len(media)}개 · 모두 {size:.1f}MB')


if __name__ == '__main__': main()
