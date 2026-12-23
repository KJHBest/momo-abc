"""Qwen3-TTS (VoiceDesign) 로 게임 음성을 만들고, 스스로 듣고 검사합니다.
보통은 tools/make_voices.bat 를 실행하세요.

  python make_voices.py                  # 아직 없는 음성만 생성
  python make_voices.py --only en/word/apple ko/say/start   # 특정 음성만 다시 생성
  python make_voices.py --match ko/word/  # 경로에 글자가 포함된 것만 다시 생성
  python make_voices.py --force          # 전부 다시 생성 (손으로 만든 음성은 제외)
  python make_voices.py --audit          # 있는 음성을 전부 검사만 함 (--match, --only 와 함께 사용 가능)
  python make_voices.py --audit --fix    # 검사하고, 불합격한 음성만 다시 생성
  python make_voices.py --level          # 있는 음성의 크기를 고르게 맞춤 (다시 생성하지 않음)
  python make_voices.py --manifest       # manifest.json 만 다시 만듦

만드는 방법: 한 문장마다 후보를 8개(--tries) 만들어 검사하고 가장 좋은 것을 남깁니다.
전부 불합격이면 새 시드로 더 만들고(--rounds), 그래도 안 되면 가장 나은 것을 쓰고 끝에 알려 줍니다.
검사: 길이, 중간의 긴 침묵, 멈추지 않고 끝까지 간 생성, 목소리가 나는 시간, 갑자기 잘린 끝,
      받아쓰기(whisper 가 있으면), 목소리 닮은 정도(Base 모델이 있으면)
"""
import argparse, fnmatch, io, json, os, re, sys, tempfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..'))
AUDIO = os.path.join(ROOT, 'assets', 'audio')
QWEN = os.environ.get('QWEN_TTS_DIR', r'D:\sd\qwen3-tts')
os.environ.setdefault('HF_HOME', os.path.join(QWEN, 'hf'))
os.environ.setdefault('HF_HUB_OFFLINE', '1')
sys.path.insert(0, os.path.join(QWEN, 'site'))
for s in (sys.stdout, sys.stderr):
    if hasattr(s, 'reconfigure'):
        s.reconfigure(encoding='utf-8', errors='replace')

import numpy as np
import soundfile as sf
from scipy.signal import lfilter

def stub(name, **attrs):
    """설치에 빠진 모듈을 빈 모듈로 대체 (12Hz 모델 음성 생성에는 쓰이지 않음)"""
    import importlib.machinery, importlib.util, types
    if importlib.util.find_spec(name) is not None:
        return
    m = types.ModuleType(name)
    m.__spec__ = importlib.machinery.ModuleSpec(name, None)
    m.__dict__.update(attrs)
    sys.modules[name] = m


stub('onnxruntime')  # 25Hz 토크나이저 전용
stub('platformdirs', user_cache_dir=lambda *a, **k: os.path.join(tempfile.gettempdir(), 'pooch-cache'))  # librosa → pooch 캐시 경로용

LANG = {'en': 'english', 'ko': 'korean'}
TOK_RATE = 12.5          # 1초 = 12.5 토큰
LOUD = -15.0             # 말하는 부분의 크기 목표 (K 가중, dB)
PEAK = 0.89              # 최대 진폭 (약 -1 dBFS)

# 손으로 만들었거나 다른 도구(make_sounds.py)가 만든 음성: 이 스크립트가 절대 덮어쓰지 않음
HANDMADE = ['en/snd/*', 'en/tok/a', 'en/tok/the']

# 낱말만 시키면 'ay', 'thee' 로 읽는 것: 문장 녹음(tools/voice_src)에서 그 자리만 잘라 /ə/, /ðə/ 로 만듦 (--cut)
#   경로: (문장 파일, 시작, 끝, 모음이 시작되는 곳, 늘린 뒤 길이)  — 말 속의 모음은 0.1초뿐이라 아이가 들을 수 있게 늘림
CUT = {
    'en/tok/a': ('that_is_a_cake.flac', 0.485, 0.605, 0.02, 0.28),
    'en/tok/the': ('it_is_the_cat.flac', 0.335, 0.485, 0.05, 0.32),
}

CALM = ' Her voice stays calm and natural at a medium pitch, pronouncing one single word very distinctly.'

# 소리가 같은 낱말: 받아쓰기에서 같은 것으로 봄
SAME = [s.split() for s in (
    'sea see c|sun son|knight night|mail male|pear pair pare|bear bare|tea tee t|bee be b|high hi|rose rows|six sicks 6|ten 10|five 5|'
    'three 3|zero 0|red read|hay hey|plane plain|rain reign rein|feet feat|ring wring|rock roc|in inn|not knot|nose knows|key quay|wet whet|'
    'whale wail|here hear|are r|you u|pink pinks|eggs egg\'s|pals pal\'s|ox oxe|dice dyes|bowl bole|fries frys|clam klam|wag wagg|'
    'gate gait|horse hoarse|bread bred|flower flour|mule mewl|links lynx|jet jett|photo foto|yo-yo yoyo|x-ray xray|momo momo\'s|mug mugg|'
    'bat batt|cap capp|fin finn|flea flee|mute moot|wig whig|whisk wisk|den denn|pop popp|net nett|vet vett|blink blinc|sky skye|fun phun|'
    'clock clocc|tag tagg|tub tubb|log logg|rug rugg|fig figg|pin pinn|bin binn|cute qt|cube qube|wind win\'d|check czech|boot boote|coat cote|'
    'boat bote|corn korn|ship shipp|tap tapp|grin grinn|spin spinn|bus buss|jar jarr|car carr|king kingg|pan pann|web webb|horn horne|tray trey'
    '|게 개|배 베|새 세|해 헤|영 0|셋 3|열 10|여섯 6|다섯 5|귀여운 기여운|펑 펑펑').split('|')]
LETTER = dict(zip('abcdefghijklmnopqrstuvwxyz', (
    'A Ay|B Bee Be|C See Sea|D Dee|E Ee|F Eff|G Gee|H Aitch|I Eye|J Jay|K Kay|L El Elle|M Em|N En|O Oh|P Pee Pea|Q Queue Cue|R Are|S Ess|T Tea Tee|'
    'U You|V Vee|W|X Ex|Y Why|Z Zee').split('|')))


# ─────────────────────────── 소리 재기 ───────────────────────────
def kweight(x, sr):
    """사람 귀에 맞춘 크기 필터 (ITU-R BS.1770)"""
    for f0, g, q, shelf in ((1681.974, 3.99984, 0.7071752, True), (38.13547, 0, 0.5003270, False)):
        k = np.tan(np.pi * f0 / sr)
        a0 = 1 + k / q + k * k
        a = [1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0]
        if shelf:
            vh = 10 ** (g / 20); vb = vh ** 0.4996667741545416
            b = [(vh + vb * k / q + k * k) / a0, 2 * (k * k - vh) / a0, (vh - vb * k / q + k * k) / a0]
        else:
            b = [1, -2, 1]
        x = lfilter(b, a, x)
    return x


def frames(x, sr, win=0.01):
    n = max(1, int(sr * win)); m = len(x) // n
    return np.sqrt(np.mean(np.asarray(x[:m * n], dtype=np.float64).reshape(m, n) ** 2, axis=1) + 1e-14) if m else np.zeros(1)


def loudness(x, sr):
    """말소리가 나는 부분만의 크기 (dB). 앞뒤 침묵과 문장 속 쉼은 빼고 잼"""
    p = frames(kweight(x, sr), sr, 0.02) ** 2
    return -0.691 + 10 * np.log10(p[p > p.max() * 10 ** -2.0].mean())


def level(x, sr):
    """크기를 고르게. 넘치는 꼭대기만 부드럽게 눌러 찌그러짐을 막음"""
    x = np.asarray(x, dtype=np.float32)
    knee = PEAK * 0.7
    for _ in range(4):
        x = x * 10 ** (np.clip(LOUD - loudness(x, sr), -30, 30) / 20)
        over = np.abs(x) > knee
        x[over] = np.sign(x[over]) * (knee + (PEAK - knee) * np.tanh((np.abs(x[over]) - knee) / (PEAK - knee)))
    return x


def trim(x, sr):
    """앞뒤 침묵 자르기. 첫소리 h·f·s 의 여린 바람 소리와 끝소리 t·k·s 의 여운이 잘리지 않게,
    큰 소리에서 바깥쪽으로 아직 소리가 이어지는 데까지 넓힌 뒤 여유(앞 30ms, 뒤 60ms)를 둠"""
    x = np.asarray(x, dtype=np.float32).flatten()
    r = frames(x, sr); w = int(sr * 0.01)
    on = np.where(r > max(r.max() * 0.03, 1e-4))[0]
    if not on.size:
        return x
    a, b = on[0], on[-1]; soft = max(r.max() * 0.006, 1e-4)
    while a > 0 and on[0] - a < 15 and r[a - 1] > soft: a -= 1
    while b < len(r) - 1 and b - on[-1] < 25 and r[b + 1] > soft: b += 1
    x = x[max(0, (a - 3) * w):min(len(x), (b + 7) * w)].copy()
    a, b = min(len(x) // 4, int(sr * 0.012)), min(len(x) // 4, int(sr * 0.04))
    if a:
        x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b)
    return x


def voicing(x, sr):
    """10ms 마다 목소리 높이(Hz). 목소리가 아니면 0"""
    n, h = int(sr * 0.04), int(sr * 0.01)
    if len(x) < n:
        return np.zeros(1)
    f = np.lib.stride_tricks.sliding_window_view(x, n)[::h] * np.hanning(n)
    e = np.sqrt((f ** 2).mean(1))
    ac = np.fft.irfft(np.abs(np.fft.rfft(f, 2 * n)) ** 2)[:, :n] / (np.correlate(np.hanning(n), np.hanning(n), 'full')[n - 1:] / (np.hanning(n) ** 2).sum() + 1e-3)
    lo, hi = int(sr / 500), int(sr / 90)
    k = ac[:, lo:hi].argmax(1) + lo
    r = ac[np.arange(len(k)), k] / (ac[:, 0] + 1e-12)
    return np.where((r > 0.6) & (e > e.max() * 0.06), sr / k, 0)


def gaps(x, sr):
    """소리 사이의 침묵 길이들 (초)"""
    r = frames(x, sr); on = r > max(np.percentile(r, 95) * 0.035, 1e-4)
    idx = np.where(on)[0]
    if not idx.size:
        return [9.0]
    d = np.diff(idx) - 1
    return [round(float(v) * 0.01, 2) for v in d if v >= 6]


def kind(path):
    return path.split('/')[1]


def limits(job):
    """이 글을 읽는 데 걸릴 수 있는 가장 짧은/긴 시간 (초)"""
    t = job['text']; ko = job['lang'] == 'ko'
    n = len(re.findall('[가-힣]', t)) if ko else len(re.findall('[A-Za-z]', t))
    if kind(job['path']) == 'letter':
        return 0.22, 1.25 if job['path'].endswith('/w') else 0.95
    if kind(job['path']) in ('word', 'tok'):
        return (0.16 + 0.06 * n, 0.6 + 0.3 * n + 0.25 * t.count(' ')) if ko else (0.22 + 0.02 * n, 0.6 + 0.12 * n + 0.15 * t.count(' '))
    stops = len(re.findall(r'[.!?,]', t))
    return (0.10 * n, 0.9 + 0.27 * n + 0.45 * stops) if ko else (0.035 * n, 0.9 + 0.095 * n + 0.45 * stops)


def measure(job, x, sr, capped=False):
    """불합격 이유 목록과 잰 값"""
    word = kind(job['path']) in ('word', 'tok', 'letter')
    lo, hi = limits(job); dur = len(x) / sr; g = gaps(x, sr); f0 = voicing(x, sr); r = frames(x, sr)
    m = dict(dur=round(dur, 2), gap=max(g, default=0), voiced=round(float((f0 > 0).sum()) * 0.01, 2), f0=round(float(np.median(f0[f0 > 0])) if (f0 > 0).any() else 0))
    bad = []
    if capped: bad.append('멈추지 않음')
    if dur > hi: bad.append(f'너무 김 {dur:.2f}>{hi:.2f}')
    if dur < lo: bad.append(f'너무 짧음 {dur:.2f}<{lo:.2f}')
    if m['gap'] > (0.4 if word else 1.1): bad.append(f"중간 침묵 {m['gap']:.2f}")
    if m['voiced'] < min(0.10 if word else 0.4, dur * 0.3): bad.append(f"목소리 {m['voiced']:.2f}초뿐")
    if len(r) > 8 and r[-6:-3].max() > r.max() * 0.25: bad.append('끝이 잘림')
    if m['f0'] > 470 or 0 < m['f0'] < 170: bad.append(f"높이 {m['f0']}Hz")
    return bad, m


# ─────────────────────────── 받아쓰기 ───────────────────────────
plain = lambda s: re.sub(r'[^0-9a-z가-힣]', '', s.lower())
NUM = {'zero': '0', 'three': '3', 'five': '5', 'six': '6', 'ten': '10', '열개': '10개', '세개': '3개', '세마리': '3마리'}
KO_ABC = dict(zip('abcdefghijklmnopqrstuvwxyz', '에이 비 씨 디 이 에프 지 에이치 아이 제이 케이 엘 엠 엔 오 피 큐 알 에스 티 유 브이 더블유 엑스 와이 제트'.split()))
CHO, JUNG = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', 'ㅏㅐㅑㅐㅓㅐㅕㅐㅗㅘㅚㅚㅛㅜㅝㅚㅟㅠㅡㅢㅣ'     # ㅔㅐ, ㅙㅚㅞ 는 같은 소리로
JONG = ' ㄱ ㄲ ㄱㅅ ㄴ ㄴㅈ ㄴㅎ ㄷ ㄹ ㄹㄱ ㄹㅁ ㄹㅂ ㄹㅅ ㄹㅌ ㄹㅍ ㄹㅎ ㅁ ㅂ ㅂㅅ ㅅ ㅆ ㅇ ㅈ ㅊ ㅋ ㅌ ㅍ ㅎ'.split(' ')
STOP = dict(zip('ㄱㄲㅋㄷㅅㅆㅈㅊㅌㅂㅍ', 'ㄱㄱㄱㄷㄷㄷㄷㄷㄷㅂㅂ')); HARD = dict(zip('ㄱㄷㅂㅅㅈ', 'ㄲㄸㅃㅆㅉ'))


def sound_ko(s):
    """한글을 소리대로: 이어 읽기(그물=금을), 받침(붓=붇), 된소리(박쥐=박쮜)"""
    syl = [[CHO[(c - 0xAC00) // 588], JUNG[(c - 0xAC00) // 28 % 21], JONG[(c - 0xAC00) % 28]] if 0xAC00 <= c <= 0xD7A3 else [chr(c), '', ''] for c in map(ord, s)]
    for a, b in zip(syl, syl[1:] + [['', '', '']]):
        if a[2] and b[0] == 'ㅇ' and a[2] != 'ㅇ': b[0] = a[2][-1] if a[2][-1] != 'ㅎ' else (a[2][:-1] or 'ㅇ'); a[2] = a[2][:-1] if len(a[2]) > 1 and a[2][-1] != 'ㅎ' else ''
        t = a[2] if a[2] == 'ㄲ' or len(a[2]) < 2 else ('ㄱ' if a[2] == 'ㄹㄱ' else a[2][0])
        if any(c in STOP for c in a[2]): b[0] = HARD.get(b[0], b[0])
        a[2] = STOP.get(t, '' if t == 'ㅎ' else t)
    return ''.join(''.join(v) for v in syl)


def spell(s, lang):
    """비교용 글: 한국어는 소리대로 풀고, 숫자와 알파벳 이름을 통일"""
    s = plain(s)
    if lang == 'ko': s = ''.join(KO_ABC.get(c, c) for c in s)
    s = re.sub('|'.join(NUM), lambda m: NUM[m[0]], s)
    return sound_ko(s) if lang == 'ko' else s


def distance(a, b):
    """글자 틀린 비율"""
    d = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, cb in enumerate(b, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (ca != cb))
    return d[-1] / max(1, len(b))


class Ears:
    """whisper 받아쓰기 + 게임의 낱말 전체 가운데 목표 낱말이 1등인지 확인"""
    def __init__(self, jobs):
        import site, torch
        try:
            import whisper
        except ImportError:                      # -s 로 실행해도 사용자 폴더의 whisper 를 빌려 씀
            sys.path.append(site.getusersitepackages())
            import whisper
        self.T, self.W = torch, whisper
        size = next((s for s in ('large-v3', 'large-v3-turbo', 'medium', 'small', 'base') if os.path.exists(os.path.join(os.path.expanduser('~'), '.cache', 'whisper', s + '.pt'))), None)
        if not size:
            raise ImportError('whisper 모델 파일 없음')
        self.m = whisper.load_model(size, device='cuda')
        print('받아쓰기: whisper', size)
        same = {}
        for g in SAME:
            for w in g:
                same.setdefault(plain(w), set()).update(plain(v) for v in g)
        self.same = lambda w: same.get(w, {w}) | {w}
        self.pool, self.packed = {}, {}
        for lang in ('en', 'ko'):
            tk = whisper.tokenizer.get_tokenizer(True, language=lang, task='transcribe')
            ws = {j['text'] for j in jobs if j['lang'] == lang and kind(j['path']) in ('word', 'tok')}
            if lang == 'en':
                ws |= {v for s in LETTER.values() for v in s.split()} | {'uh', 'ah', 'eh', 'oh', 'the', 'thee'}
            ws |= {w for g in SAME for w in g if bool(re.search('[가-힣]', w)) == (lang == 'ko') and not w.isdigit()}
            self.pool[lang] = (tk, self._table(tk, sorted(ws)))

    def _table(self, tk, words):
        rows = [(w, s) for w in words for s in (f' {w[:1].upper()}{w[1:]}.', f' {w}')]
        seq = [[*tk.sot_sequence_including_notimestamps, *tk.encode(s), tk.eot] for _, s in rows]
        return [w for w, _ in rows], seq

    def _score(self, feat, seq):
        """낱말마다 이 소리일 확률(로그)"""
        T = self.T; key = id(seq)
        if key not in self.packed:                   # 낱말표는 한 번만 GPU 로 보냄
            n = max(map(len, seq)); rows = T.tensor([s + [50257] * (n - len(s)) for s in seq]).cuda()
            keep = T.tensor([[4 <= i < len(s) for i in range(n)] for s in seq]).cuda()
            if len(seq) < 9: return self._run(feat, rows, keep)
            self.packed[key] = rows, keep
        return self._run(feat, *self.packed[key])

    def _run(self, feat, rows, keep):
        out = []
        for t, k in zip(rows.split(256), keep.split(256)):
            lp = self.m.decoder(t[:, :-1], feat.expand(len(t), -1, -1)).float().log_softmax(-1).gather(-1, t[:, 1:, None])[..., 0]
            out.append((lp * k[:, 1:]).sum(1))
        return self.T.cat(out).cpu().numpy()

    def hear(self, job, x, sr):
        """(받아쓴 글, 점수, 합격). 점수: 낱말은 다른 낱말보다 앞선 정도, 문장은 -틀린 비율.
        빠르기를 바꿔 가며 네 번 듣고(마지막은 잡음을 섞어) 평균을 냄 (높은 목소리는 느리게 해야 잘 알아들음)"""
        import librosa
        T, W = self.T, self.W
        word = kind(job['path']) in ('word', 'tok', 'letter'); want = plain(job['text']); txt, val, hits = [], [], []
        for rate, noise in ((1, 0), (0.88, 0), (0.8, 0), (0.94, 0.004)):
            y = librosa.resample(np.asarray(x, dtype=np.float32), orig_sr=int(sr * rate), target_sr=16000)
            y = np.concatenate([np.zeros(6400, np.float32), y, np.zeros(4800, np.float32)])
            if noise: y = y + np.random.default_rng(0).normal(0, noise, len(y)).astype(np.float32)
            with T.no_grad():
                feat = self.m.encoder(W.log_mel_spectrogram(W.pad_or_trim(T.tensor(y)), n_mels=self.m.dims.n_mels).cuda()[None].half())
                got = W.decode(self.m, feat[0], W.DecodingOptions(language=job['lang'], without_timestamps=True, temperature=0, sample_len=90)).text.strip()[:200]
                txt.append(got)
                if not word:
                    e = distance(spell(got, job['lang']), spell(job['text'], job['lang']))
                    val.append(-e); hits.append(e <= 0.1)
                    continue
                tk, (words, seq) = self.pool[job['lang']]
                ok = {plain(v) for v in LETTER[want].split()} if kind(job['path']) == 'letter' else self.same(want)
                free = plain(got) in ok or spell(got, job['lang']) == spell(job['text'], job['lang']); feat = feat[:, :len(y) // 320 + 200]     # 뒤쪽 침묵은 잘라 빠르게
                s = self._score(feat, seq)
                hit = np.array([plain(w) in ok for w in words])
                m = s[hit].max() - s[~hit].max()
                if not free and plain(got): m = min(m, 1.5 + s[hit].max() - self._score(feat, [[*tk.sot_sequence_including_notimestamps, *tk.encode(' ' + got, disallowed_special=())[:20], tk.eot]])[0])
                val.append(float(m) + (3 if free else 0)); hits.append(free or m > 0)
                if not free: txt[-1] += f' (<{words[int(np.where(hit, -1e9, s).argmax())]})'
        return ' | '.join(dict.fromkeys(txt)), float(np.mean(val)), any(hits) and np.mean(val) > (0 if word else -0.13)


class Voice:
    """목소리 닮은 정도: 이미 있는 선생님 목소리의 평균과 비교 (Base 모델의 화자 인코더만 사용)"""
    def __init__(self):
        import torch, glob
        from huggingface_hub import snapshot_download
        from safetensors import safe_open
        from qwen_tts.core.models.configuration_qwen3_tts import Qwen3TTSConfig
        from qwen_tts.core.models.modeling_qwen3_tts import Qwen3TTSSpeakerEncoder, mel_spectrogram
        d = snapshot_download('Qwen/Qwen3-TTS-12Hz-1.7B-Base')
        cfg = Qwen3TTSConfig.from_pretrained(d).speaker_encoder_config
        self.net = Qwen3TTSSpeakerEncoder(cfg).cuda().eval(); self.mel = mel_spectrogram; self.T = torch
        with safe_open(glob.glob(os.path.join(d, 'model*.safetensors'))[0], 'pt') as f:
            self.net.load_state_dict({k[16:]: f.get_tensor(k).float() for k in f.keys() if k.startswith('speaker_encoder.')})
        self.ref = {}

    def vec(self, x, sr):
        import librosa
        x = np.asarray(x, dtype=np.float32)
        if sr != 24000: x = librosa.resample(x, orig_sr=sr, target_sr=24000)
        if len(x) < 24000: x = np.tile(x, 24000 // len(x) + 1)
        with self.T.no_grad():
            m = self.mel(self.T.from_numpy(x)[None], n_fft=1024, num_mels=128, sampling_rate=24000, hop_size=256, win_size=1024, fmin=0, fmax=12000).transpose(1, 2)
            v = self.net(m.cuda().float())[0].cpu().numpy()
        return v / np.linalg.norm(v)

    def like(self, job, x, sr):
        k = 'npc' if 'say/npc' in job['path'] else '/'.join(job['path'].split('/')[:2])
        if k not in self.ref:
            fs = []
            pre = 'en/say/npc' if k == 'npc' else k + '/'
            for dp, _, fns in os.walk(AUDIO):
                fs += [os.path.join(dp, f) for f in fns if f.endswith('.mp3') and os.path.relpath(os.path.join(dp, f), AUDIO).replace('\\', '/').startswith(pre)]
            fs = sorted(fs)[::max(1, len(fs) // 60)]
            if len(fs) < 5:
                return self.like(dict(path='en/word/x' if job['lang'] == 'en' else 'ko/word/x'), x, sr)
            c = np.mean([self.vec(*sf.read(f, dtype='float32')) for f in fs], 0)
            self.ref[k] = c / np.linalg.norm(c)
        return float(self.vec(x, sr) @ self.ref[k])


class Judge:
    def __init__(self, jobs, asr=True):
        self.ears = self.voice = None
        if asr:
            try: self.ears = Ears(jobs)
            except Exception as e: print('받아쓰기 검사는 건너뜀:', e)
        try: self.voice = Voice()
        except Exception as e: print('목소리 비교는 건너뜀:', e)

    def __call__(self, job, x, sr, capped=False, quick=False):
        """{bad: [이유], cost: 낮을수록 좋음, ...}"""
        bad, m = measure(job, x, sr, capped); cost = 10.0 * len(bad)
        if self.voice:
            m['like'] = round(self.voice.like(job, x, sr), 3)
            cost += max(0, 0.975 - m['like']) * 40
            if m['like'] < 0.925: bad.append(f"다른 목소리 {m['like']}"); cost += 10
        if self.ears and not (quick and bad):        # 이미 불합격인 후보는 받아쓰지 않음
            m['txt'], s, ok = self.ears.hear(job, x, sr)
            m['asr'] = round(s, 2)
            cost += -min(s, 6) * 0.5 if kind(job['path']) in ('word', 'tok', 'letter') else -s * 40
            if not ok: bad.append('다르게 들림'); cost += 12
        elif self.ears: cost += 15
        if m['f0']: cost += abs(np.log2(m['f0'] / 310)) * 2      # 평소 말하는 높이에 가까울수록 좋음
        lo, hi = limits(job)
        cost += abs((m['dur'] - lo) / (hi - lo) - 0.5) * 1.5
        return dict(m, bad=bad, cost=round(cost, 2))


# ─────────────────────────── 파일 ───────────────────────────
def save(path, x, sr):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    buf = io.BytesIO(); sf.write(buf, x, sr, format='MP3', bitrate_mode='VARIABLE', compression_level=0.2)
    with open(path + '.tmp', 'wb') as f: f.write(buf.getvalue())
    os.replace(path + '.tmp', path)


def write_manifest():
    files = []
    for dp, _, fns in os.walk(AUDIO):
        for fn in fns:
            if fn.endswith('.mp3'):
                files.append(os.path.relpath(os.path.join(dp, fn), AUDIO).replace('\\', '/')[:-4])
    files.sort()
    with open(os.path.join(AUDIO, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump({'files': files, 'updated': time.strftime('%Y-%m-%d %H:%M')}, f, ensure_ascii=False)
    print(f'manifest.json: {len(files)} clips')


def handmade(path):
    return any(fnmatch.fnmatch(path, p) for p in HANDMADE)


out = lambda j: os.path.join(AUDIO, *j['path'].split('/')) + '.mp3'


# ─────────────────────────── 만들기 ───────────────────────────
class Teacher:
    def __init__(self, styles):
        import torch
        from huggingface_hub import snapshot_download
        from qwen_tts import Qwen3TTSModel
        import transformers; transformers.logging.set_verbosity_error()
        self.torch, self.styles = torch, styles
        self.tts = Qwen3TTSModel.from_pretrained(snapshot_download('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'), device_map='cuda:0', dtype=torch.bfloat16, attn_implementation='sdpa')

    def say(self, jobs, n, seed, r=0):
        """글마다 n 번씩 읽게 함 → 글마다 [(소리, 멈추지 못했나)], 샘플레이트. 비슷한 길이의 글끼리 한 번에 부를 것.
        다시 할 때(r>0)는 낱말에 마침표를 붙이고 차분한 높이로 읽게 해서 또렷하게 만듦 (한국어 ㄱㄷㅂ 은 높으면 ㅋㅌㅍ 처럼 들림)"""
        text = lambda j: j['text'] + ('.' if r % 2 and re.search('[A-Za-z가-힣]$', j['text']) else '')
        tone = lambda j: self.styles[j['style']] + (CALM if r and kind(j['path']) in ('word', 'tok', 'letter') else '')
        cap = int((max(limits(j)[1] for j in jobs) + 1.0) * TOK_RATE) + 4     # 앞뒤 침묵 1초 여유. 여기에 닿으면 멈추지 못한 것
        self.torch.manual_seed(seed); js = [j for j in jobs for _ in range(n)]
        wavs, sr = self.tts.generate_voice_design(text=[text(j) for j in js], language=[LANG[j['lang']] for j in js], instruct=[tone(j) for j in js], max_new_tokens=cap)
        out = [(np.asarray(w, dtype=np.float32).flatten(), len(w) / sr * TOK_RATE >= cap - 1.5) for w in wavs]
        return [out[i * n:(i + 1) * n] for i in range(len(jobs))], sr


def hold(x, sr, start, dur):
    """start 초 뒤의 모음을 늘여 전체를 dur 초로 (높이와 음색은 그대로: 목소리 한 주기씩 겹쳐 붙이기)"""
    f0 = voicing(x, sr); per = sr / np.median(f0[f0 > 0]); i = int(start * sr)
    marks = [i + int(np.argmax(x[i:i + int(per)]))]
    while marks[-1] + 2.5 * per < len(x):            # 바로 앞 주기와 가장 닮은 자리가 다음 주기
        m = marks[-1]; h = int(per); ref = x[m - h:m + h]
        lags = range(int(per * 0.75), int(per * 1.3))
        fit = [float(np.dot(ref, x[m - h + g:m + h + g]) / (np.linalg.norm(x[m - h + g:m + h + g]) + 1e-6)) if m + h + g <= len(x) else -1 for g in lags]
        per = 0.6 * per + 0.4 * lags[int(np.argmax(fit))]; marks.append(m + lags[int(np.argmax(fit))])
    n = int(dur * sr); y = np.zeros(n + sr // 5, np.float32); at = marks[0]; y[:at] = x[:at]
    g = marks[1] - marks[0]; y[at:at + g] = x[at:at + g] * np.hanning(2 * g + 1)[g:-1]
    while at + 2 * per < n:
        k = 1 + int((at - marks[0]) / (n - marks[0]) * (len(marks) - 3)); g = marks[k] - marks[k - 1]
        at += g; y[at - g:at + g] += x[marks[k] - g:marks[k] + g] * np.hanning(2 * g + 1)[:-1]
    y = y[:n]; f = int(sr * 0.08); y[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)); f = sr // 100; y[:f] *= np.linspace(0, 1, f)
    return y


def make_cut():
    for path, (src, a, b, start, dur) in CUT.items():
        x, sr = sf.read(os.path.join(HERE, 'voice_src', src), dtype='float32')
        y = hold(x[int(a * sr):int(b * sr)].copy(), sr, start, dur)
        save(os.path.join(AUDIO, *path.split('/')) + '.mp3', level(y, sr), sr)
        print(path, round(len(y) / sr, 2), '초')


def main():
    ap = argparse.ArgumentParser(formatter_class=argparse.RawDescriptionHelpFormatter, description=__doc__)
    ap.add_argument('--force', action='store_true')
    ap.add_argument('--only', nargs='*')
    ap.add_argument('--match')
    ap.add_argument('--limit', type=int)
    ap.add_argument('--tries', type=int, default=8, help='한 번에 만드는 후보 수')
    ap.add_argument('--batch', type=int, default=6, help='한 번에 읽는 글 수 (후보 수만큼 곱해짐)')
    ap.add_argument('--rounds', type=int, default=3, help='전부 불합격이면 새 시드로 다시 하는 횟수')
    ap.add_argument('--seed', type=int, default=1234)
    ap.add_argument('--audit', action='store_true')
    ap.add_argument('--fix', action='store_true')
    ap.add_argument('--weak', action='store_true', help='--fix 때 합격이지만 애매한 음성도 다시 만들어 더 좋은 것으로 바꿈')
    ap.add_argument('--level', action='store_true')
    ap.add_argument('--manifest', action='store_true')
    ap.add_argument('--cut', action='store_true', help='en/tok/a, the 다시 만들기')
    ap.add_argument('--no-asr', action='store_true')
    ap.add_argument('--report', help='검사 결과를 저장할 json 파일')
    a = ap.parse_args()
    if a.cut:
        make_cut()
        return write_manifest()
    if a.manifest:
        return write_manifest()

    spec = json.load(open(os.path.join(HERE, 'voice_jobs.json'), encoding='utf-8'))
    styles, alljobs = spec['styles'], spec['jobs']
    jobs = [j for j in alljobs if not handmade(j['path'])]
    if a.only is not None:
        jobs = [j for j in jobs if j['path'] in set(a.only)]
    elif a.match:
        jobs = [j for j in jobs if a.match in j['path']]
    elif not (a.force or a.audit or a.level):
        jobs = [j for j in jobs if not os.path.exists(out(j))]
    if a.limit:
        jobs = jobs[:a.limit]

    if a.level:                                      # 1 dB 넘게 다른 것만 고침 (mp3 재압축을 줄이려고)
        n = 0
        for j in jobs:
            if not os.path.exists(out(j)): continue
            x, sr = sf.read(out(j), dtype='float32')
            if abs(loudness(x, sr) - LOUD) > 1:
                save(out(j), level(x, sr), sr); n += 1
        return print(f'크기를 맞춘 음성: {n}/{len(jobs)}')

    report = {}; old = {}
    weak = lambda j, q: q['bad'] or q.get('asr', 9) < (3 if kind(j['path']) in ('word', 'tok', 'letter') else -0.06)
    judge = Judge(alljobs, not a.no_asr) if jobs else None
    if a.audit:
        for j in jobs:
            if not os.path.exists(out(j)):
                report[j['path']] = dict(text=j['text'], bad=['파일 없음'])
                continue
            x, sr = sf.read(out(j), dtype='float32')
            report[j['path']] = dict(judge(j, x, sr), text=j['text'], loud=round(float(loudness(x, sr)), 1))
        fails = {p: r for p, r in report.items() if r['bad']}
        for p, r in fails.items():
            print(p, repr(r['text']), '→', repr(r.get('txt', '')), r['bad'])
        print(f'검사 {len(report)}개, 불합격 {len(fails)}개')
        if a.report:
            json.dump(report, open(a.report, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
        jobs = [j for j in jobs if j['path'] in fails or a.weak and weak(j, report[j['path']])] if a.fix else []
    old = {p: r for p, r in report.items() if 'cost' in r}
    if not jobs:
        print('nothing to generate')
        return None if a.audit and not a.fix else write_manifest()

    print(f'{len(jobs)} clips to generate')
    t0 = time.time(); teacher = Teacher(styles); left = []
    print(f'model loaded in {time.time() - t0:.1f}s')
    best = {}; wait = jobs; better = lambda q, o: (len(q['bad']) > 0, q['cost']) < (len(o['bad']) > 0, o['cost'])
    for r in range(a.rounds):
        wait = sorted(wait, key=lambda j: (j['style'], limits(j)[1]))
        for i in range(0, len(wait), a.batch):
            part = wait[i:i + a.batch]
            takes, sr = teacher.say(part, a.tries, a.seed + 1000 * r + i, r)
            for j, cands in zip(part, takes):
                p = j['path']; was = best.get(p)
                for x, capped in cands:
                    x = trim(x, sr)
                    if len(x) < sr * 0.08: continue
                    q = judge(j, x, sr, capped, quick=True)
                    if p not in best or better(q, best[p]): best[p] = q; keep = x
                if p not in best or best[p] is was: continue
                q = best[p]
                if p in old and not better(q, old[p]): continue
                save(out(j), level(keep, sr), sr)
                print(f"[{r + 1}회 {i + len(part)}/{len(wait)}] {p} '{j['text'][:24]}' {q['dur']}s {q.get('txt', '')[:40]!r} {q.get('asr', '')} {q.get('like', '')}" + (f"  !! {q['bad']}" if q['bad'] else ''), flush=True)
        wait = [j for j in wait if j['path'] not in best or weak(j, best[j['path']])]     # 불합격이거나 애매하면 한 번 더
        if not wait: break
    for j in jobs:
        p = j['path']; q = best.get(p)
        if p in old and (not q or not better(q, old[p])): q = old[p]
        if q: report[p] = dict(q, text=j['text'])
        if not q or q['bad']: left.append((p, repr(j['text']), (q or {}).get('txt', '후보 없음'), (q or {}).get('bad')))
    print(f'done in {time.time() - t0:.0f}s')
    if a.report and not a.audit:
        json.dump(report, open(a.report, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    if left:
        print('사람이 들어 봐야 할 음성:')
        for l in left: print('  ', *l)
    write_manifest()


if __name__ == '__main__':
    main()
