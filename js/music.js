/* =========================================================
   music: 코드로 연주하는 뉴욕 재즈 + 거리 소리 (음원 파일 없음)
   말소리가 나오면 자동으로 작아져서 파닉스 듣기를 방해하지 않습니다.
   ========================================================= */
const Music = {
  mood: null, on: false, vol: .5, timer: 0,
  // 동네별 분위기: [빠르기, 조옮김, 밤, 종소리]
  MOODS: { village: [92, 0, 0, 0], soho: [84, -2, 0, 0], alphabet: [104, 2, 0, 0], dumbo: [88, 0, 0, 0], autumn: [76, -3, 0, 0], chinatown: [86, 3, 1, 1], broadway: [96, -1, 1, 0], snow: [80, 5, 1, 1] },
  // ii–V–I–vi 를 조금씩 바꾼 8마디 (근음, 코드음)
  SONG: [[2, [5, 9, 12, 16]], [7, [5, 9, 11, 16]], [0, [4, 7, 11, 14]], [9, [4, 7, 13, 16]], [2, [5, 9, 12, 16]], [7, [5, 8, 11, 15]], [4, [7, 11, 14, 18]], [9, [5, 7, 13, 16]]],

  play(mood) { this.mood = this.MOODS[mood] ? mood : 'soho'; this.want = true; this.refresh(); },
  stop() { this.want = false; this.refresh(); },
  /** 오디오 장치가 새로 만들어졌을 때 (Sfx.touch) */
  reset() { clearInterval(this.timer); this.on = false; this.out = null; this.noise = null; this.refresh(); },
  refresh() {
    const ok = this.want && Store.set.music !== false && Sfx.ctx;
    if (this.want && !Sfx.ctx) { Sfx.unlock(); if (Sfx.ctx) return this.refresh(); }
    if (ok && !this.on) this._start(); else if (!ok && this.on) this._stop();
    else if (ok) { const m = this.MOODS[this.mood]; this.bpm = m[0]; }
  },
  _start() {
    const c = Sfx.ctx; this.on = true; const m = this.MOODS[this.mood]; this.bpm = m[0];
    this.out = c.createGain(); this.out.gain.value = 0; this.out.connect(c.destination);
    this.bus = c.createBiquadFilter(); this.bus.type = 'lowpass'; this.bus.frequency.value = 5200; this.bus.connect(this.out);
    // 짧은 잔향
    const ir = c.createBuffer(2, c.sampleRate * 1.4, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .22; this.rev.connect(rg).connect(this.out);
    if (!this.noise) { this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    // 멀리서 들리는 도시 소리
    this.hum = c.createBufferSource(); this.hum.buffer = this.noise; this.hum.loop = true; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 230; const hg = c.createGain(); hg.gain.value = .11; this.hum.connect(f).connect(hg).connect(this.out); this.hum.start();
    this.next = c.currentTime + .25; this.step = 0; clearInterval(this.timer); this.timer = setInterval(() => this._tick(), 90);
  },
  _stop() {
    this.on = false; clearInterval(this.timer); const c = Sfx.ctx, o = this.out, h = this.hum; if (!o) return;
    o.gain.cancelScheduledValues(c.currentTime); o.gain.setTargetAtTime(0, c.currentTime, .25); setTimeout(() => { try { h.stop(); } catch (e) { } o.disconnect(); }, 1400); this.out = null;
  },
  _tick() {
    const c = Sfx.ctx; if (!this.out || c.state !== 'running') return;
    const talk = Speech.talking, open = document.getElementById('overlay').classList.contains('show');
    const v = document.hidden ? 0 : this.vol * (talk ? .22 : open ? .5 : 1); this.out.gain.setTargetAtTime(v, c.currentTime, talk ? .08 : .5);
    if (document.hidden) { this.next = c.currentTime + .2; return; }
    if (this.next < c.currentTime) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .4) { this._beat(this.step, this.next); const s = 60 / this.bpm / 2; this.next += this.step % 2 ? s * .72 : s * 1.28; this.step = (this.step + 1) % 512; }
  },
  /** 8분음표 하나 (스윙) */
  _beat(n, t) {
    const m = this.MOODS[this.mood], tr = m[1], bar = Math.floor(n / 8), e = n % 8, [root, ch] = this.SONG[bar % 8], next = this.SONG[(bar + 1) % 8][0], r = Math.random;
    // 워킹 베이스
    if (e % 2 === 0) { const b = e / 2, w = [root, root + (ch[0] - root > 0 ? ch[0] - root : 4), root + 7, next + (r() < .5 ? 1 : -1)][b]; this._bass(36 + tr + ((w % 12) + 12) % 12, t, 60 / this.bpm * .92); }
    // 브러시 + 라이드
    if (e === 2 || e === 6) this._brush(t, .16, .05); if (e % 2 === 0) this._ride(t, .022); else if (e === 3 || e === 7) this._ride(t, .013);
    // 일렉트릭 피아노 반주
    const hit = [[0, 5], [3], [0, 7], [2, 5]][bar % 4]; if (hit.includes(e)) ch.forEach((q, i) => this._keys(60 + tr + q - (q > 14 ? 12 : 0), t + i * .008, e === 0 ? 1.1 : .42, .034));
    // 한가로운 멜로디: 쉬는 마디가 더 많음
    if (bar % 4 !== 1 && r() < (e % 2 ? .2 : .26)) { const sc = [0, 2, 4, 7, 9, 12, 14, 16], q = this._mel = Math.max(0, Math.min(7, (this._mel === undefined ? 4 : this._mel) + Math.floor(r() * 5) - 2)); (m[3] ? this._bell : this._vibe).call(this, 72 + tr + sc[q], t, .05); }
    // 가끔 먼 경적이나 새소리
    if (e === 0 && r() < .045) { if (m[2]) this._horn(t); else this._bird(t); }
  },
  _f(n) { return 440 * Math.pow(2, (n - 69) / 12); },
  _env(g, t, a, d, v) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); },
  _osc(type, f, t, d, v, a = .006, dst) { const c = Sfx.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); this._env(g, t, a, d, v); o.connect(g).connect(dst || this.bus); if (!dst) g.connect(this.rev); o.start(t); o.stop(t + d + .05); return o; },
  _bass(n, t, d) { const f = this._f(n), c = Sfx.ctx, lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(220, t + d); lp.connect(this.bus); this._osc('triangle', f, t, d, .24, .012, lp); this._osc('sine', f, t, d, .16, .01, lp); },
  _keys(n, t, d, v) { const f = this._f(n); this._osc('sine', f, t, d, v, .008); this._osc('sine', f * 2, t, d * .5, v * .35, .004); this._osc('triangle', f * 4, t, .09, v * .22, .002); },
  _vibe(n, t, v) { const f = this._f(n); this._osc('sine', f, t, .9, v, .004); this._osc('sine', f * 4, t, .22, v * .2, .002); },
  _bell(n, t, v) { const f = this._f(n); this._osc('sine', f, t, 1.3, v * .8, .003); this._osc('sine', f * 2.76, t, .5, v * .25, .002); },
  _noise(t, d, v, type, freq, q = 1) { const c = Sfx.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q; this._env(g, t, .004, d, v); s.connect(f).connect(g).connect(this.bus); s.start(t, Math.random() * 1.5, d + .1); },
  _brush(t, d, v) { this._noise(t, d, v, 'bandpass', 2600, .6); }, _ride(t, v) { this._noise(t, .11, v, 'highpass', 7000); },
  _horn(t) { [392, 494].forEach(f => this._osc('triangle', f, t, .32, .012, .03)); },
  _bird(t) { for (let i = 0; i < 3; i++) { const o = this._osc('sine', 2600 + Math.random() * 700, t + i * .13, .1, .012, .01); o.frequency.exponentialRampToValueAtTime(3600, t + i * .13 + .08); } },
};

window.Music = Music; // const 는 window 에 안 붙으므로 직접 (다른 파일은 window.Music 으로 확인)

/* ---------- 3D 산책용 효과음 ---------- */
Object.assign(Sfx, {
  coin(n = 0) { const s = [0, 2, 4, 7, 9, 12, 14, 16][n % 8], f = 784 * Math.pow(2, s / 12); this.tone(f, .1, 'sine', .11); this.tone(f * 1.5, .2, 'sine', .1, .07); },
  neon() { [0, .09, .2, .34].forEach((t, i) => this.tone(118 + i * 6, .05 + i * .03, 'sawtooth', .035, t)); [659, 988, 1319].forEach((f, i) => this.tone(f, .5, 'sine', .07, .42 + i * .06)); },
  meow() { this.tone(620, .16, 'triangle', .12, 0, 1.55); this.tone(960, .28, 'triangle', .12, .14, .55); },
  honk() { this.tone(415, .14, 'triangle', .035); this.tone(523, .14, 'triangle', .035); },
  flutter() { for (let i = 0; i < 5; i++) this.tone(260 + Math.random() * 160, .035, 'triangle', .035, i * .05); },
});
