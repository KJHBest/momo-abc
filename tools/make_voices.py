"""Qwen3-TTS (VoiceDesign) 로 게임 음성을 만듭니다.
보통은 tools/make_voices.bat 를 실행하세요.

  python make_voices.py                  # 아직 없는 음성만 생성
  python make_voices.py --only en/word/apple ko/say/start   # 특정 음성만 다시 생성
  python make_voices.py --match en/snd/   # 경로에 글자가 포함된 것만 다시 생성
  python make_voices.py --force          # 전부 다시 생성
  python make_voices.py --limit 10       # 시험 삼아 10개만
"""
import argparse, json, os, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
AUDIO = os.path.join(ROOT, 'assets', 'audio')
QWEN = os.environ.get('QWEN_TTS_DIR', r'D:\sd\qwen3-tts')
os.environ.setdefault('HF_HOME', os.path.join(QWEN, 'hf'))
os.environ.setdefault('HF_HUB_OFFLINE', '1')
sys.path.insert(0, os.path.join(QWEN, 'site'))

import numpy as np
import soundfile as sf

LANG = {'en': 'english', 'ko': 'korean'}


def trim_and_normalize(wav, sr):
    wav = np.asarray(wav, dtype=np.float32).flatten()
    if wav.size == 0:
        return wav
    win = max(1, int(sr * 0.01))
    n = len(wav) // win
    if n > 2:
        rms = np.sqrt(np.mean(wav[:n * win].reshape(n, win) ** 2, axis=1))
        th = max(rms.max() * 0.04, 1e-4)
        on = np.where(rms > th)[0]
        if on.size:
            a = max(0, (on[0] - 3) * win)            # 30ms 앞 여유
            b = min(len(wav), (on[-1] + 8) * win)    # 80ms 뒤 여유
            wav = wav[a:b]
    peak = np.abs(wav).max()
    if peak > 0:
        wav = wav / peak * 0.89                      # 약 -1 dBFS
    fade = min(len(wav) // 4, int(sr * 0.012))
    if fade > 0:
        wav[:fade] *= np.linspace(0, 1, fade)
        wav[-fade:] *= np.linspace(1, 0, fade)
    return wav


def write_manifest():
    files = []
    for dp, _, fns in os.walk(AUDIO):
        for fn in fns:
            if fn.endswith('.mp3'):
                rel = os.path.relpath(os.path.join(dp, fn), AUDIO).replace('\\', '/')[:-4]
                files.append(rel)
    files.sort()
    with open(os.path.join(AUDIO, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump({'files': files, 'updated': time.strftime('%Y-%m-%d %H:%M')}, f, ensure_ascii=False)
    print(f'manifest.json: {len(files)} clips')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--only', nargs='*')
    ap.add_argument('--match')
    ap.add_argument('--limit', type=int)
    ap.add_argument('--batch', type=int, default=12)
    ap.add_argument('--seed', type=int, default=1234)
    a = ap.parse_args()

    spec = json.load(open(os.path.join(HERE, 'voice_jobs.json'), encoding='utf-8'))
    styles, jobs = spec['styles'], spec['jobs']
    out = lambda j: os.path.join(AUDIO, *j['path'].split('/')) + '.mp3'
    if a.only:
        jobs = [j for j in jobs if j['path'] in set(a.only)]
    elif a.match:
        jobs = [j for j in jobs if a.match in j['path']]
    elif not a.force:
        jobs = [j for j in jobs if not os.path.exists(out(j))]
    if a.limit:
        jobs = jobs[:a.limit]
    if not jobs:
        print('nothing to generate')
        write_manifest()
        return
    print(f'{len(jobs)} clips to generate')

    import torch, types, importlib.util, importlib.machinery, tempfile

    def stub(name, **attrs):
        """설치에 빠진 모듈을 빈 모듈로 대체 (12Hz 모델 음성 생성에는 쓰이지 않음)"""
        if importlib.util.find_spec(name) is not None:
            return
        m = types.ModuleType(name)
        m.__spec__ = importlib.machinery.ModuleSpec(name, None)
        m.__dict__.update(attrs)
        sys.modules[name] = m
    stub('onnxruntime')  # 25Hz 토크나이저 전용
    stub('platformdirs', user_cache_dir=lambda *a, **k: os.path.join(tempfile.gettempdir(), 'pooch-cache'))  # pooch 캐시 경로용
    from qwen_tts import Qwen3TTSModel
    from huggingface_hub import snapshot_download
    model_dir = snapshot_download('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign')
    t0 = time.time()
    tts = Qwen3TTSModel.from_pretrained(model_dir, device_map='cuda:0', dtype=torch.bfloat16, attn_implementation='sdpa')
    print(f'model loaded in {time.time() - t0:.1f}s')

    # 같은 스타일 + 비슷한 길이끼리 묶어서 생성
    groups = {}
    for j in jobs:
        groups.setdefault(j['style'], []).append(j)
    done = 0
    for style, items in groups.items():
        items.sort(key=lambda j: len(j['text']))
        for i in range(0, len(items), a.batch):
            chunk = items[i:i + a.batch]
            torch.manual_seed(a.seed)
            longest = max(len(j['text']) for j in chunk)
            max_tokens = int(min(900, 60 + longest * 2.2))   # 12Hz 토큰
            wavs, sr = tts.generate_voice_design(
                text=[j['text'] for j in chunk],
                language=[LANG[j['lang']] for j in chunk],
                instruct=[styles[style]] * len(chunk),
                max_new_tokens=max_tokens,
            )
            for j, w in zip(chunk, wavs):
                path = out(j)
                os.makedirs(os.path.dirname(path), exist_ok=True)
                sf.write(path, trim_and_normalize(w, sr), sr, format='MP3')
            done += len(chunk)
            print(f'[{done}/{len(jobs)}] {style}: ' + ', '.join(j['text'][:18] for j in chunk[:4]) + (' ...' if len(chunk) > 4 else ''), flush=True)
    print(f'done in {time.time() - t0:.0f}s')
    write_manifest()


if __name__ == '__main__':
    main()
