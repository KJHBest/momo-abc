"""파닉스 소리(en/snd)를 진짜 낱말에서 잘라 만듭니다.

TTS 에 'suh', 'ng' 같은 글자를 읽히면 모음이 붙거나 글자 이름을 읽으므로, 선생님 목소리로 낱말(sad, grass, ring …)을
또박또박 읽힌 뒤 필요한 소리만 잘라 냅니다. 고른 소리는 음높이 주기 단위(PSOLA)로, 바람 소리는 짧은 조각을 섞어 길이를 늘립니다.

  "%PY%" -s make_sounds.py                 # tools/snd_src 의 원본으로 전부 다시 만들기 (GPU 필요 없음)
  "%PY%" -s make_sounds.py --only s sh at  # 일부만
  "%PY%" -s make_sounds.py --out DIR       # 다른 폴더에 만들어 보기
  "%PY%" -s make_sounds.py --takes DIR --words "Cat. Sad." --seeds 1,2 --refs f   # 새 원본 낱말 생성 (Qwen3-TTS Base, 목소리 복제)
(PY = make_voices.bat 의 ComfyUI python_embeded)

원본: tools/snd_src/<낱말>_<기준목소리><시드>.flac, 기준 목소리 ref_*.mp3 는 게임의 선생님 녹음에서 가져온 것.
make_voices.py 는 en/snd 를 다시 만들면 안 됩니다 (이 파일이 담당).
"""
import argparse, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
SRC = os.path.join(HERE, 'snd_src')
OUT = os.path.normpath(os.path.join(HERE, '..', 'assets', 'audio', 'en', 'snd'))
sys.path.insert(0, os.path.join(os.environ.get('QWEN_TTS_DIR', r'D:\sd\qwen3-tts'), 'site'))
import numpy as np
import soundfile as sf
import soxr

SR, UP = 24000, 4
REFS = {'p': ('ref_pig4', 'Momo sits on a rock. Momo is not wet.'),
        'f': ('ref_fox5', 'It is hot. They nap in the box.'),
        'y': ('ref_y', 'Which one starts with the letter Y?')}


# ───────── 원본 낱말 생성 ─────────
def generate(words, seeds, refs, out, batch=32):
    import importlib.machinery, importlib.util, tempfile, types
    import make_voices  # noqa: F401  (모델 경로 환경 변수 설정)
    import torch

    def stub(name, **attrs):
        if importlib.util.find_spec(name) is None:
            m = types.ModuleType(name); m.__spec__ = importlib.machinery.ModuleSpec(name, None); m.__dict__.update(attrs); sys.modules[name] = m
    stub('onnxruntime'); stub('platformdirs', user_cache_dir=lambda *a, **k: tempfile.gettempdir())
    from huggingface_hub import snapshot_download
    from qwen_tts import Qwen3TTSModel
    tts = Qwen3TTSModel.from_pretrained(snapshot_download('Qwen/Qwen3-TTS-12Hz-1.7B-Base'), device_map='cuda:0', dtype=torch.bfloat16, attn_implementation='sdpa')
    os.makedirs(out, exist_ok=True)
    words = sorted(words, key=len)
    for r in refs:
        f, text = REFS[r]
        x, sr = sf.read(os.path.join(SRC, f + '.mp3'), dtype='float32')
        prompt = tts.create_voice_clone_prompt(ref_audio=(x if x.ndim == 1 else x.mean(1), sr), ref_text=text)[0]
        for s in seeds:
            for i in range(0, len(words), batch):
                c = words[i:i + batch]
                torch.manual_seed(s * 1000 + i)
                ws, sr = tts.generate_voice_clone(text=c, language=['english'] * len(c), voice_clone_prompt=[prompt] * len(c), max_new_tokens=60)
                for w, y in zip(c, ws):
                    sf.write(os.path.join(out, ''.join(q for q in w.lower() if q.isalnum()) + f'_{r}{s}.flac'), np.asarray(y, np.float32), sr)


# ───────── 소리 다듬기 ─────────
def load(name, src=None):
    x, sr = sf.read(os.path.join(src or SRC, name + '.flac'))
    x = x if x.ndim == 1 else x.mean(1)
    return x if sr == SR else soxr.resample(x, sr, SR)


def ramp(n):
    return .5 - .5 * np.cos(np.pi * (np.arange(n) + .5) / n) if n > 0 else np.zeros(0)


def fade(x, a, b):
    """앞뒤 a, b 밀리초 부드럽게"""
    x = x.copy(); a, b = min(len(x) // 2, int(a * SR / 1000)), min(len(x) // 2, int(b * SR / 1000))
    x[:a] *= ramp(a); x[len(x) - b:] *= ramp(b)[::-1]
    return x


def join(parts, xf):
    """조각들을 xf 밀리초 겹쳐 잇기"""
    y = parts[0]
    for p in parts[1:]:
        n = min(int(xf * SR / 1000), len(y), len(p)); r = ramp(n)
        y = np.concatenate([y[:len(y) - n], y[len(y) - n:] * (1 - r) + p[:n] * r, p[n:]])
    return y


def band(x, f, high, width=400):
    """위상 변화 없는 분할 필터 (합치면 원래 소리)"""
    X = np.fft.rfft(x, len(x) + 2048); fr = np.fft.rfftfreq(len(x) + 2048, 1 / SR)
    g = np.clip((fr - f) / width + .5, 0, 1); g = .5 - .5 * np.cos(np.pi * g)
    return np.fft.irfft(X * (g if high else 1 - g))[:len(x)]


def pitch_marks(x, a, b):
    """a~b 초 안의 성대 울림 위치 (4배 표본화한 표본 번호)"""
    y = soxr.resample(x, SR, SR * UP); sr = SR * UP
    lo = soxr.resample(band(x, 1200, False), SR, sr)
    mid = int((a + b) / 2 * sr); n = int(.03 * sr); f = lo[max(0, mid - n):mid + n]; f = f - f.mean()
    A = np.fft.irfft(np.abs(np.fft.rfft(f * np.hanning(len(f)), 4 * n)) ** 2); k0, k1 = int(sr / 480), int(sr / 160)
    T = k0 + int((A[k0:k1] * (1 + .15 * np.linspace(1, 0, k1 - k0))).argmax())
    c = mid - T // 2 + int(np.abs(lo[mid - T // 2:mid + T // 2]).argmax())
    marks = [c]
    for d in (1, -1):
        p, t = c, float(T)
        while True:
            w = int(t * .6); q0 = p + d * int(t); r = int(t * .14)
            if q0 - w - r < max(0, int(a * sr) - int(t)) or q0 + w + r > min(len(y), int(b * sr) + int(t)): break
            ref = lo[p - w:p + w]; best, bq = -2, q0
            for q in range(q0 - r, q0 + r + 1, 2):
                s = lo[q - w:q + w]; v = ref @ s / (np.linalg.norm(ref) * np.linalg.norm(s) + 1e-9)
                if v > best: best, bq = v, q
            if best < .3: break
            t = .7 * t + .3 * abs(bq - p); p = bq
            (marks.append if d > 0 else lambda v: marks.insert(0, v))(bq)
    m = [v for v in marks if a * sr <= v <= b * sr]
    return y, np.array(m)


def hold(x, a, b, ms, f0=(250, 226), seed=7, even=.8, keep=1.):
    """유성음 a~b 초를 ms 밀리초로 늘리기 (TD-PSOLA). f0: 시작, 끝 음높이. even: 조각마다 다른 크기를 고르게 하는 정도"""
    y, m = pitch_marks(x, a, b); sr = SR * UP; rng = np.random.default_rng(seed)
    if len(m) < 5: raise ValueError(f'too few pitch marks: {len(m)}')
    N = int(ms * sr / 1000); out = np.zeros(N + sr // 10); T = np.diff(m); T = np.r_[T, T[-1]].astype(float)
    if keep < 1:   # 나머지와 음색이 다른 조각은 빼기 (많이 늘릴 때 얼룩이 되풀이되지 않게)
        L = np.array([np.log(np.abs(np.fft.rfft(np.pad(y[max(0, q - int(t)):q + int(t)], (0, 2048))[:2048]))[4:180:2] + 1e-4) for q, t in zip(m, T)])
        L -= L.mean(1, keepdims=True); d = np.abs(L - np.median(L, 0)).mean(1); ok = np.sort(np.argsort(d)[:max(5, int(np.ceil(len(m) * keep)))]); m, T = m[ok], T[ok]
    g = []
    for q, t in zip(m, T):
        w = int(t); s = y[max(0, q - w):q + w]; g.append(np.sqrt((s ** 2).mean()) + 1e-9)
    g = np.array(g); ref = np.median(g); gain = (ref / g) ** even
    M = len(m); pos = 0.; last = -1; ratio = (b - a) * 1000 / ms; k = 0
    while pos < N:
        u = pos / N
        i = int(np.clip(round(u * (M - 1) + rng.normal(0, .6 if ratio > .7 else 1.3)), 0, M - 1))   # 원본을 천천히 한 번 훑으며 이웃 조각을 섞어 씀
        if i == last and M > 3: i = i + 1 if i < M - 1 else i - 1
        last = i; q, w = m[i], int(T[i]); s = np.zeros(2 * w); lo, hi = max(0, q - w), min(len(y), q + w); s[lo - q + w:hi - q + w] = y[lo:hi]
        p = int(pos); s = s * np.hanning(2 * w) * gain[i]; i0 = max(0, p - w); s = s[i0 - (p - w):][:max(0, len(out) - i0)]; out[i0:i0 + len(s)] += s
        pos += sr / ((f0[0] + (f0[1] - f0[0]) * u) * (1 + rng.normal(0, .004))); k += 1
    return soxr.resample(out[:N], sr, SR)


def noise(x, a, b, ms, seed=3, grain=36):
    """바람 소리 a~b 초를 ms 밀리초로 늘리기: 짧은 조각을 무작위 위치에서 가져와 겹침 (되풀이 티가 나지 않음)"""
    s = x[int(a * SR):int(b * SR)]; n = min(int(grain * SR / 1000), len(s) // 2) // 2 * 2; h = n // 2; N = int(ms * SR / 1000)
    w = np.sin(np.pi * (np.arange(n) + .5) / n); rng = np.random.default_rng(seed); out = np.zeros(N + 2 * n); last = -10 ** 9
    e = np.sqrt(np.convolve(s ** 2, np.ones(n) / n, 'valid') + 1e-12); ref = np.median(e)
    for p in range(0, N + n, h):
        for _ in range(20):
            i = int(rng.integers(0, len(s) - n + 1))
            if abs(i - last - h) > h // 3: break
        last = i; out[p:p + n] += s[i:i + n] * w * ref / e[i]
    return out[h:h + N]


def buzz(x, a, b, ms, f0=(236, 220), split=2600, seed=5, keep=1., hiss=0.):
    """z, v: 낮은 울림은 hold, 높은 마찰음은 noise 로 따로 늘려서 합치기. hiss: 마찰음 크기 조절(dB)"""
    lo, hi = band(x, split, False), band(x, split, True)
    return hold(lo, a, b, ms, f0, seed, keep=keep) + noise(hi, a, b, ms, seed) * 10 ** (hiss / 20)


def cut(x, a, b): return x[int(a * SR):int(b * SR)].copy()


# ───────── 크기 맞추기 ─────────
def loud(x):
    """귀에 들리는 크기: K 가중 후 가장 센 120 ms 의 dB"""
    n = int(.12 * SR); y = np.pad(x, (n, n)); X = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR) + 1e-3
    g = (f ** 2 / (f ** 2 + 60 ** 2)) * np.sqrt((1 + (f / 1500) ** 2 * 1.585) / (1 + (f / 1500) ** 2))
    p = np.convolve(np.fft.irfft(X * g, len(y)) ** 2, np.ones(n) / n, 'valid')
    return 10 * np.log10(p.max() + 1e-12)


def peak_db(x): return 20 * np.log10(np.abs(soxr.resample(x, SR, SR * 4)).max() + 1e-9)


def level(x, target, peak=-1.):
    """목표 크기로 맞추되 꼭짓점은 peak dBFS 를 넘지 않게"""
    return x * 10 ** (min(target - loud(x), peak - peak_db(x)) / 20)


# ───────── 조립 ─────────
KINDS = {'hold': hold, 'noise': noise, 'buzz': buzz}
WORD = -9.3   # en/word 녹음 264개의 중앙값 (loud 기준)


def build(r, src=None):
    """r = {'p': [조각…], 'xf': 겹침 ms, 'fade': (앞, 뒤) ms, 'lv': 낱말 대비 dB, 'push'}. 조각 = (종류, 원본, 시작, 끝[, 길이 ms[, 옵션]])"""
    parts = []
    for kind, name, a, b, *rest in r['p']:
        x = load(name, src); o = dict(rest[1]) if len(rest) > 1 else {}; g = 10 ** (o.pop('db', 0) / 20)
        parts.append((cut(x, a, b) if kind == 'cut' else KINDS[kind](x, a, b, rest[0], **o)) * g)
    y = join(parts, r.get('xf', 12)); y = y - y.mean()
    y = band(y, 60, True, 60) if r.get('hp', True) else y
    y = level(fade(y, *r.get('fade', (12, 12))), WORD + r.get('lv', 0))
    if 'push' in r:   # 꼭짓점 하나 때문에 너무 작아지는 터짐소리: 꼭짓점만 부드럽게 눌러 push dB 키움
        y = level(np.tanh(y * 10 ** (r['push'] / 20) * 1.2) / 1.2, WORD + r.get('lv', 0))
    return y



# 후보를 소리마다 2~16개 만들어 스펙트럼, 울림, 포먼트를 재고, 이어 붙인 낱말을 Whisper 가 어떻게 듣는지로 고른 것.
# 사람이 귀로 고른 것은 아님. 원본은 모두 기준 목소리 f 이고, 시드는 함께 생성한 낱말 묶음에 따라 달라지므로 snd_src 의 flac 이 진짜 원본.
RECIPES = {
    # 짧은 모음
    'a': {'p': [('hold', 'dad_f1', 0.23, 0.47, 430, {'f0': (250, 222)})], 'fade': (18, 90)},
    'e': {'p': [('hold', 'said_f6', 0.3, 0.46, 430, {'f0': (250, 222)})], 'fade': (18, 90)},
    'i': {'p': [('hold', 'hid_f2', 0.24, 0.39, 430, {'f0': (250, 222)})], 'fade': (18, 90)},
    'o': {'p': [('hold', 'og_f2', 0.08, 0.3, 430, {'f0': (250, 222)})], 'fade': (18, 90)},
    'u': {'p': [('hold', 'dug_f1', 0.35, 0.53, 430, {'f0': (250, 222)})], 'fade': (18, 90)},
    # 긴 모음, 이중 모음, r 모음
    'ee': {'p': [('hold', 'bee_f4', 0.6, 0.78, 460, {'f0': (250, 222)})], 'fade': (18, 90)},
    'oo': {'p': [('hold', 'ooh_f2', 0.45, 0.85, 460, {'f0': (250, 222)})], 'fade': (18, 90)},
    'er': {'p': [('hold', 'err_f4', 0.65, 0.92, 460, {'f0': (250, 222)})], 'fade': (18, 90)},
    'ay': {'p': [('cut', 'hay_f2', 0.2, 0.55)], 'fade': (15, 60), 'lv': 0},
    'oa': {'p': [('cut', 'oh_f1', 0.165, 0.54)], 'fade': (8, 60), 'lv': 0},
    'igh': {'p': [('cut', 'i_f6', 0.23, 0.6)], 'fade': (8, 60), 'lv': 0},
    'ou': {'p': [('cut', 'how_f1', 0.17, 0.51)], 'fade': (15, 60), 'lv': 0},
    'yoo': {'p': [('cut', 'you_f2', 0.31, 0.62)], 'fade': (15, 50), 'lv': 0},
    'ar': {'p': [('cut', 'car_f6', 0.47, 0.8)], 'fade': (15, 60), 'lv': 0},
    'or': {'p': [('cut', 'or_f4', 0.24, 0.63)], 'fade': (8, 60), 'lv': 0},
    'air': {'p': [('cut', 'air_f6', 0.11, 0.42)], 'fade': (8, 60), 'lv': 0},
    # 길게 끄는 자음 (뒤에 모음 없음)
    's': {'p': [('noise', 'dress_f2', 0.5, 0.68, 550)], 'fade': (25, 70), 'lv': -5},
    'sh': {'p': [('noise', 'fish_f6', 0.33, 0.56, 540)], 'fade': (25, 70), 'lv': -5},
    'f': {'p': [('noise', 'leaf_f1', 0.49, 0.68, 500)], 'fade': (25, 70), 'lv': -7},
    'th': {'p': [('noise', 'teeth_f4', 0.53, 0.72, 500)], 'fade': (25, 70), 'lv': -7},
    'z': {'p': [('buzz', 'zip_f3', 0.03, 0.17, 530, {'split': 2600, 'keep': 0.6, 'hiss': -6})], 'fade': (25, 80), 'lv': -3},
    'v': {'p': [('buzz', 'van_f4', 0.165, 0.245, 530, {'split': 2500, 'keep': 0.6, 'hiss': 8})], 'fade': (25, 80), 'lv': -3},
    'h': {'p': [('noise', 'hot_f4', 0.16, 0.38, 260)], 'fade': (25, 70), 'lv': -6},   # 숨소리만
    'm': {'p': [('hold', 'him_f3', 0.37, 0.5, 540, {'f0': (236, 214), 'keep': 0.6, 'even': 1.0})], 'fade': (25, 90), 'lv': -1.5},
    'n': {'p': [('hold', 'nut_f4', 0.09, 0.185, 540, {'f0': (236, 214), 'keep': 0.6, 'even': 1.0})], 'fade': (25, 90), 'lv': -1.5},
    'ng': {'p': [('hold', 'sing_f3', 0.36, 0.49, 540, {'f0': (236, 214), 'keep': 0.6, 'even': 1.0})], 'fade': (25, 90), 'lv': -1.5},
    'l': {'p': [('hold', 'leg_f6', 0.125, 0.21, 540, {'f0': (236, 214), 'keep': 0.6, 'even': 1.0})], 'fade': (25, 90), 'lv': -1.5},   # 첫소리 l (밝은 소리)
    'll': {'p': [('hold', 'shell_f6', 0.66, 0.8, 540, {'f0': (236, 214), 'keep': 0.6, 'even': 1.0})], 'fade': (25, 90), 'lv': -1.5},   # 낱말 끝 l (shell)
    'r': {'p': [('hold', 'frog_f2', 0.22, 0.28, 540, {'f0': (236, 214), 'keep': 0.6, 'even': 1.0})], 'fade': (25, 90), 'lv': -1.5},
    # 미끄러지는 소리, 터지는 소리
    'w': {'p': [('cut', 'wet_f2', 0.15, 0.275)], 'fade': (20, 45), 'lv': 0},
    'y': {'p': [('cut', 'young_f4', 0.12, 0.29)], 'fade': (20, 50), 'lv': 0},
    'p': {'p': [('cut', 'pup_f2', 0.445, 0.53)], 'fade': (3, 30), 'lv': -7, 'push': 4},
    't': {'p': [('cut', 'cut_f2', 0.575, 0.7)], 'fade': (3, 50), 'lv': -6},
    'k': {'p': [('cut', 'cup_f5', 0.2, 0.3)], 'fade': (3, 45), 'lv': -6},   # 첫소리 k (cup)
    'ck': {'p': [('cut', 'back_f2', 0.545, 0.625)], 'fade': (3, 40), 'lv': -6, 'push': 4},   # 낱말 끝 k (back)
    'b': {'p': [('cut', 'bus_f5', 0.09, 0.225)], 'fade': (15, 55), 'lv': -1, 'push': 3},
    'd': {'p': [('hold', 'gum_f4', 0.13, 0.27, 60, {'f0': (215, 215)}), ('cut', 'dug_f5', 0.108, 0.205)], 'fade': (15, 50), 'xf': 5, 'lv': -1},
    'g': {'p': [('cut', 'gum_f4', 0.225, 0.375)], 'fade': (20, 55), 'lv': -1},
    'j': {'p': [('hold', 'gum_f4', 0.13, 0.27, 60, {'f0': (215, 215)}), ('cut', 'jug_f6', 0.185, 0.3)], 'fade': (15, 50), 'xf': 8, 'lv': -1.5},
    'ch': {'p': [('cut', 'chip_f6', 0.295, 0.415)], 'fade': (3, 45), 'lv': -5},
    'x': {'p': [('cut', 'ax_f5', 0.5, 0.72)], 'fade': (3, 70), 'lv': -5},
    'q': {'p': [('cut', 'quick_f2', 0.08, 0.205)], 'fade': (5, 40), 'lv': -3},
    # 자음 두 개
    'bl': {'p': [('cut', 'blue_f2', 0.1, 0.145), ('hold', 'blue_f2', 0.125, 0.195, 230, {'f0': (236, 212), 'keep': 0.7})], 'fade': (5, 90), 'xf': 12, 'lv': -1.5},
    'cl': {'p': [('cut', 'club_f3', 0.125, 0.285), ('hold', 'club_f3', 0.265, 0.325, 230, {'f0': (236, 212), 'keep': 0.7})], 'fade': (5, 90), 'xf': 12, 'lv': -1.5},
    'fl': {'p': [('cut', 'floor_f1', 0.39, 0.515), ('hold', 'floor_f1', 0.495, 0.56, 230, {'f0': (236, 212), 'keep': 0.7})], 'fade': (5, 90), 'xf': 12, 'lv': -1.5},
    'pl': {'p': [('cut', 'plug_f1', 0.235, 0.35), ('hold', 'let_f1', 0.215, 0.31, 230, {'f0': (236, 212), 'keep': 0.7})], 'fade': (5, 90), 'xf': 12, 'lv': -1.5},
    'sl': {'p': [('cut', 'sled_f4', 0.065, 0.25), ('hold', 'sled_f4', 0.235, 0.3, 230, {'f0': (236, 212), 'keep': 0.7})], 'fade': (5, 90), 'xf': 12, 'lv': -1.5},
    'br': {'p': [('cut', 'bread_f3', 0.14, 0.18), ('hold', 'bread_f3', 0.16, 0.215, 230, {'f0': (236, 212), 'keep': 0.7})], 'fade': (5, 90), 'xf': 12, 'lv': -1.5},
    'cr': {'p': [('cut', 'crown_f1', 0.03, 0.175), ('hold', 'crown_f1', 0.155, 0.2, 230, {'f0': (236, 212), 'keep': 0.7})], 'fade': (5, 90), 'xf': 12, 'lv': -1.5},
    'dr': {'p': [('cut', 'drum_f2', 0.155, 0.225), ('hold', 'drum_f2', 0.205, 0.28, 230, {'f0': (236, 212), 'keep': 0.7})], 'fade': (5, 90), 'xf': 12, 'lv': -1.5},
    'fr': {'p': [('cut', 'from_f3', 0.095, 0.235), ('hold', 'from_f3', 0.225, 0.27, 230, {'f0': (236, 212), 'keep': 0.7})], 'fade': (5, 90), 'xf': 12, 'lv': -1.5},
    'gr': {'p': [('cut', 'green_f3', 0.1, 0.16), ('hold', 'green_f3', 0.14, 0.215, 230, {'f0': (236, 212), 'keep': 0.7})], 'fade': (5, 90), 'xf': 12, 'lv': -1.5},
    'tr': {'p': [('cut', 'truck_f2', 0.09, 0.23), ('hold', 'truck_f2', 0.215, 0.26, 230, {'f0': (236, 212), 'keep': 0.7})], 'fade': (5, 90), 'xf': 12, 'lv': -1.5},
    'sn': {'p': [('cut', 'snug_f1', 0.05, 0.265), ('hold', 'snug_f1', 0.25, 0.315, 230, {'f0': (236, 212), 'keep': 0.7})], 'fade': (5, 90), 'xf': 12, 'lv': -1.5},
    'sw': {'p': [('cut', 'swim_f4', 0.14, 0.325), ('hold', 'swim_f4', 0.31, 0.385, 200, {'f0': (236, 212), 'keep': 0.7})], 'fade': (5, 90), 'xf': 12, 'lv': -1.5},
    'st': {'p': [('cut', 'fast_f4', 0.47, 0.735)], 'fade': (30, 40), 'lv': -4},   # fast 의 끝
    'sp': {'p': [('cut', 'wasp_f2', 0.45, 0.68)], 'fade': (20, 30), 'lv': -4},   # wasp 의 끝
    # 라임 (모음 + 끝소리)
    'at': {'p': [('cut', 'at_f6', 0.2, 0.64)], 'fade': (6, 40), 'lv': 0},
    'an': {'p': [('cut', 'an_f4', 0.14, 0.6)], 'fade': (6, 60), 'lv': 0},
    'ap': {'p': [('cut', 'app_f4', 0.135, 0.55)], 'fade': (6, 20), 'lv': 0},
    'ag': {'p': [('cut', 'ag_f3', 0.13, 0.62)], 'fade': (6, 30), 'lv': 0},
    'en': {'p': [('cut', 'en_f2', 0.05, 0.5)], 'fade': (6, 40), 'lv': 0},
    'et': {'p': [('cut', 'het_f3', 0.1, 0.53)], 'fade': (6, 30), 'lv': 0},   # het
    'ed': {'p': [('cut', 'ed_f5', 0.1, 0.49)], 'fade': (6, 30), 'lv': 0},
    'ig': {'p': [('cut', 'big_f2', 0.155, 0.57)], 'fade': (6, 40), 'lv': 0},   # big
    'in': {'p': [('cut', 'in_f1', 0.3, 0.64)], 'fade': (6, 40), 'lv': 0},
    'it': {'p': [('cut', 'it_f2', 0.065, 0.43)], 'fade': (6, 30), 'lv': 0},
    'ip': {'p': [('cut', 'hip_f4', 0.128, 0.43)], 'fade': (6, 30), 'lv': 0},
    'og': {'p': [('cut', 'og_f1', 0.39, 0.86)], 'fade': (6, 30), 'lv': 0},
    'op': {'p': [('cut', 'hop_f4', 0.3, 0.7)], 'fade': (6, 25), 'lv': 0},   # hop
    'ot': {'p': [('cut', 'ott_f4', 0.125, 0.56)], 'fade': (6, 30), 'lv': 0},
    'ug': {'p': [('cut', 'ug_f2', 0.415, 0.82)], 'fade': (6, 30), 'lv': 0},
    'un': {'p': [('cut', 'hun_f2', 0.2, 0.67)], 'fade': (6, 40), 'lv': 0},   # hun
}
# 같은 소리는 같은 파일 내용
ALIAS = {'c': 'k', 'ss': 's', 'zz': 'z', 'ff': 'f', 'ph': 'f', 'ea': 'ee', 'ai': 'ay', 'ow': 'oa', 'ir': 'er', 'ur': 'er',
         'wh': 'w', 'qu': 'q', 'dge': 'j', 'tch': 'ch'}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', nargs='*'); ap.add_argument('--out', default=OUT); ap.add_argument('--src', default=SRC)
    ap.add_argument('--takes', help='새 원본 낱말을 만들 폴더'); ap.add_argument('--words'); ap.add_argument('--seeds', default='1,2'); ap.add_argument('--refs', default='f')
    a = ap.parse_args()
    if a.takes:
        return generate([w.strip() + '.' for w in (a.words or '').replace(',', '.').split('.') if w.strip()], [int(s) for s in a.seeds.split(',')], a.refs.split(','), a.takes)
    keys = {**{k: k for k in RECIPES}, **ALIAS}
    if a.only and (bad := set(a.only) - set(keys)): ap.error('모르는 소리: ' + ' '.join(sorted(bad)))
    os.makedirs(a.out, exist_ok=True); done = {}
    for k, r in keys.items():
        if a.only and k not in a.only: continue
        if r not in done: done[r] = build(RECIPES[r], a.src)
        x = np.r_[np.zeros(int(.004 * SR)), done[r], np.zeros(int(.012 * SR))]
        sf.write(os.path.join(a.out, k + '.mp3'), x.astype(np.float32), SR, format='MP3', bitrate_mode='CONSTANT', compression_level=0.)
        print(f'{k:4s} {len(x) / SR * 1000:4.0f} ms  loud {loud(x) - WORD:+5.1f} dB  peak {peak_db(x):5.1f}', flush=True)


if __name__ == '__main__':
    main()
