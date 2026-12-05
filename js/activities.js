/* =========================================================
   activities: 단어 카드, 퀴즈, 철자 맞추기, 따라 쓰기, 결과
   ========================================================= */

const Overlay = {
  open(html) {
    const o = $('#overlay'), p = $('#overlay .panel');
    p.innerHTML = html; o.classList.add('show');
    p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
    return p;
  },
  close() { $('#overlay').classList.remove('show'); Speech.stop(); },
};

const Activities = {
  /* ---------- 단어 카드 ---------- */
  wordCard(ch, s, w, onClose) {
    const isAlpha = ch.type === 'alphabet';
    const mask = hlMask(w.word, s.hl, s.hlMode);
    const tiles = tilesOf(w);
    const long = w.word.length > 7 ? ' long' : '';
    const p = Overlay.open(`
      <div class="card">
        <div class="big-pic"></div>
        <div class="side">
          ${isAlpha ? `<div class="letter-pair">${s.letter.toUpperCase()}${s.letter}</div>` : `<div class="tiles"></div>`}
          <div class="the-word${long}">${wordHTML(w.word, mask)}</div>
          <div class="ko-mean">${Speech.koText() ? w.ko : ''}</div>
          <div class="say-row">
            <button class="btn" data-a="word">🔊 ${w.word}</button>
            ${isAlpha ? `<button class="btn" data-a="sound">🔤 ${s.letter.toUpperCase()} 소리</button>` : `<button class="btn" data-a="blend">🐢 이어 읽기</button>`}
          </div>
          <button class="btn go big" data-a="ok">모았다! ✓</button>
        </div>
      </div>`);
    Img.word($('.big-pic', p), w);

    let tileEls = [];
    if (!isAlpha) {
      const box = $('.tiles', p);
      let pos = 0;
      tileEls = tiles.map(t => {
        const on = mask.slice(pos, pos + t.t.length).some(Boolean); pos += t.t.length;
        const b = el('button', 'tile' + (on ? ' hl' : '') + (t.s === '' ? ' silent' : ''), t.t);
        b.addEventListener('click', () => { Sfx.tap(); flash(b); Speech.seq([{ snd: t.s }]); });
        box.appendChild(b); return b;
      });
    }
    const flash = (b) => { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 450); };

    const blend = async () => {
      Speech.stop(); const my = Speech.token;
      for (let k = 0; k < tiles.length; k++) {
        if (my !== Speech.token) return;
        tileEls[k].classList.add('on');
        if (tiles[k].s) await Speech.sound(tiles[k].s); else await sleep(350);
        tileEls[k].classList.remove('on');
        await sleep(120);
      }
      if (my !== Speech.token) return;
      tileEls.forEach(b => b.classList.add('on'));
      await Speech.word(w.id);
      tileEls.forEach(b => b.classList.remove('on'));
    };
    const alphaIntro = (withKo) => Speech.seq([{ word: w.id }, ...(withKo ? [{ ko: w.id }] : []), { pause: 300 }, { letter: s.letter }, { pause: 120 }, { snd: s.letter }, { snd: s.letter }, { word: w.id }]);

    $$('[data-a]', p).forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.a;
      if (a === 'word') { Sfx.tap(); Speech.seq([{ word: w.id }, { pause: 200 }, { ko: w.id }]); }
      if (a === 'sound') { Sfx.tap(); alphaIntro(false); }
      if (a === 'blend') { Sfx.tap(); blend(); }
      if (a === 'ok') { Sfx.pop(); Overlay.close(); onClose && onClose(); }
    }));
    setTimeout(() => { if (isAlpha) alphaIntro(true); else Speech.seq([{ word: w.id }, { pause: 200 }, { ko: w.id }, { pause: 400 }]).then(ok => ok && blend()); }, 250);
  },

  /* ---------- 스테이지 도전 (선물 상자) ---------- */
  async stageChallenge(ch, s, words, done) {
    let mistakes = 0;
    const miss = () => mistakes++;
    const steps = [];
    if (ch.type === 'alphabet') {
      shuffle(words).slice(0, 3).forEach(w => steps.push(() => this.quizRound(ch, s, w, 'letter', miss)));
      steps.push(() => this.trace(s.letter.toUpperCase(), s.letter));
      steps.push(() => this.trace(s.letter, s.letter));
    } else {
      const spellable = shuffle(words.filter(w => tilesOf(w).length <= 5));
      const lis = shuffle(words).slice(0, 2);
      lis.forEach(w => steps.push(() => this.quizRound(ch, s, w, 'listen', miss)));
      spellable.slice(0, 2).forEach(w => steps.push(() => this.spell(ch, s, w, miss)));
      if (spellable.length < 2) shuffle(words).slice(0, 2 - spellable.length).forEach(w => steps.push(() => this.quizRound(ch, s, w, 'listen', miss)));
    }
    for (let i = 0; i < steps.length; i++) {
      this.stepInfo = { i, n: steps.length };
      const ok = await steps[i]();
      if (ok === false) return; // 닫힘
    }
    const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
    done(stars);
  },

  dots() {
    const { i, n } = this.stepInfo || { i: 0, n: 1 };
    return `<div class="progress-dots">${Array.from({ length: n }, (_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>`;
  },

  /* ---------- 그림 고르기 ---------- */
  quizRound(ch, s, target, mode, miss) {
    return new Promise(resolve => {
      let pool;
      if (mode === 'letter') {
        const L = s.letter;
        const ok = (w) => s.rule === 'has' ? w.word.includes(L) : w.word.startsWith(L);
        pool = Object.values(ALPHA_WORDS).flat().map(id => WORDS[id]).filter(w => !ok(w));
      } else {
        const stageWords = new Set(s.words);
        pool = ch.stages.flatMap(x => x.words).filter(id => !stageWords.has(id)).map(id => WORDS[id]);
        if (pool.length < 4) pool = Object.values(WORDS).filter(w => !stageWords.has(w.id));
      }
      const uniq = [...new Map(pool.map(w => [w.id, w])).values()];
      const choices = shuffle([target, ...shuffle(uniq).slice(0, 2)]);
      const L = s.letter;
      const qHTML = mode === 'letter'
        ? (s.rule === 'has' ? `<span class="q"><b>${L.toUpperCase()}${L}</b> 가 들어 있는 그림은?</span>` : `<span class="q"><b>${L.toUpperCase()}${L}</b> 로 시작하는 그림은?</span>`)
        : `<span class="q">잘 듣고 알맞은 그림을 골라요!</span>`;
      const p = Overlay.open(`
        <button class="icon-btn x-btn">✕</button>
        <div class="quiz-q">${qHTML}<button class="btn round blue" data-a="replay">🔊</button></div>
        <div class="choices"></div>${this.dots()}`);
      // 처음엔 영어+한국어로 묻고, 다시 들을 땐 영어만
      let asked = false;
      const ask = () => {
        const lang = asked ? 'en' : 'both'; asked = true;
        return mode === 'letter'
          ? Speech.seq([{ say: (s.rule === 'has' ? 'qHas_' : 'qFirst_') + L, lang }, { pause: 200 }, ...(s.rule === 'has' ? [{ letter: L }] : [{ snd: L }, { snd: L }])])
          : Speech.seq([...(lang === 'both' ? [{ say: 'findPic', lang: 'both' }, { pause: 250 }] : []), { word: target.id }]);
      };
      let tries = 0, locked = false;
      choices.forEach(w => {
        const c = el('button', 'choice');
        const pic = el('div'); pic.style.cssText = 'width:100%;height:100%'; Img.word(pic, w);
        c.appendChild(pic); c.appendChild(el('div', 'cap', w.word));
        c.addEventListener('click', async () => {
          if (locked || c.classList.contains('wrong')) return;
          if (w === target) {
            locked = true; c.classList.add('right'); Sfx.good(); confetti(10);
            await Speech.seq([{ word: w.id }, { pause: 150 }, { say: pick(['great', 'yes', 'goodJob', 'super']) }]);
            await sleep(250); resolve(true);
          } else {
            tries++; if (tries <= 2) miss();
            c.classList.add('wrong', 'shown'); Sfx.bad();
            await Speech.seq([{ word: w.id }, { pause: 200 }, { say: 'tryAgain', lang: 'both' }]);
            if (!locked) ask();
          }
        });
        $('.choices', p).appendChild(c);
      });
      $('[data-a="replay"]', p).addEventListener('click', () => { Sfx.tap(); ask(); });
      $('.x-btn', p).addEventListener('click', () => { Overlay.close(); Scene.busy = false; resolve(false); });
      setTimeout(ask, 300);
    });
  },

  /* ---------- 철자 맞추기 ---------- */
  spell(ch, s, w, miss) {
    return new Promise(resolve => {
      const tiles = tilesOf(w);
      const inWord = new Set(tiles.map(t => t.t));
      const extraPool = ['a', 'e', 'i', 'o', 'u', 'b', 'd', 'g', 'm', 'n', 'p', 's', 't', 'sh', 'ch', 'th', 'ee', 'ai', 'oa'].filter(t => !inWord.has(t));
      const pool = shuffle([...tiles.map(t => t.t), ...shuffle(extraPool).slice(0, 2)]);
      const p = Overlay.open(`
        <button class="icon-btn x-btn">✕</button>
        <h3>소리를 듣고 글자를 차례로 눌러요</h3>
        <div class="spell">
          <div class="big-pic"></div>
          <div>
            <div class="slots-row">${tiles.map(() => `<div class="sl"></div>`).join('')}</div>
            <div class="tiles pool"></div>
            <div class="row" style="margin-top:3vmin"><button class="btn blue" data-a="replay">🔊 다시 듣기</button></div>
          </div>
        </div>${this.dots()}`);
      Img.word($('.big-pic', p), w);
      const slots = $$('.sl', p);
      let k = 0, errs = 0, finished = false;
      pool.forEach(t => {
        const b = el('button', 'tile', t);
        b.addEventListener('click', async () => {
          if (finished || b.classList.contains('used')) return;
          if (t === tiles[k].t) {
            b.classList.add('used'); slots[k].textContent = t; slots[k].classList.add('filled');
            Sfx.tap(); Speech.seq([{ snd: tiles[k].s }]);
            k++;
            if (k === tiles.length) {
              finished = true; await sleep(500); Sfx.good(); confetti(10);
              await Speech.seq([{ word: w.id }, { pause: 150 }, { say: pick(['didIt', 'greatSpelling', 'wonderful']) }]);
              await sleep(200); resolve(true);
            }
          } else {
            errs++; if (errs <= 2) miss();
            Sfx.bad(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
            // 힌트: 다음 글자 소리
            Speech.seq([{ snd: tiles[k].s }]);
          }
        });
        $('.pool', p).appendChild(b);
      });
      $('[data-a="replay"]', p).addEventListener('click', () => { Sfx.tap(); Speech.seq([{ word: w.id }]); });
      $('.x-btn', p).addEventListener('click', () => { Overlay.close(); Scene.busy = false; resolve(false); });
      setTimeout(() => Speech.seq([{ say: 'spellIt', lang: 'both' }, { pause: 300 }, { word: w.id }]), 300);
    });
  },

  /* ---------- 따라 쓰기 ---------- */
  trace(ch, letter) {
    return new Promise(async resolve => {
      const upper = ch === ch.toUpperCase();
      const p = Overlay.open(`
        <button class="icon-btn x-btn">✕</button>
        <div class="trace-wrap">
          <div class="trace-box"><canvas class="guide"></canvas><canvas class="ink"></canvas></div>
          <div class="trace-side">
            <div class="big">${ch}</div>
            <div style="font-size:4vmin">${upper ? '대문자' : '소문자'} 따라 쓰기</div>
            <div class="meter"><i></i></div>
            <div class="row"><button class="btn" data-a="clear">🧽 지우기</button><button class="btn go" data-a="done">다 했어요 ✓</button></div>
          </div>
        </div>${this.dots()}`);
      try { await Promise.race([document.fonts.load('700 100px Andika'), sleep(1200)]); } catch (e) { }
      const box = $('.trace-box', p), gC = $('canvas.guide', p), iC = $('canvas.ink', p);
      const dpr = Math.min(2, devicePixelRatio || 1);
      const S = box.clientWidth; [gC, iC].forEach(c => { c.width = c.height = S * dpr; });
      const g = gC.getContext('2d'), ink = iC.getContext('2d');
      g.scale(dpr, dpr); ink.scale(dpr, dpr);
      const fontPx = S * 0.82;
      const font = `700 ${fontPx}px Andika, 'Avenir Next Rounded', 'Arial Rounded MT Bold', sans-serif`;
      const drawGuide = (ctx, fill, dashed) => {
        ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        const m = ctx.measureText(ch);
        const asc = m.actualBoundingBoxAscent || fontPx * 0.7, desc = m.actualBoundingBoxDescent || 0;
        const y = S / 2 + (asc - desc) / 2;
        ctx.fillStyle = fill; ctx.fillText(ch, S / 2, y);
        if (dashed) { ctx.setLineDash([S * 0.02, S * 0.02]); ctx.lineWidth = S * 0.008; ctx.strokeStyle = '#c9a7b4'; ctx.strokeText(ch, S / 2, y); }
      };
      drawGuide(g, '#ffe6ec', true);
      // 판정용 격자
      const N = 26, cell = S / N;
      const off = document.createElement('canvas'); off.width = off.height = S;
      const oc = off.getContext('2d'); drawGuide(oc, '#000', false);
      const od = oc.getImageData(0, 0, S, S).data;
      const guide = new Uint8Array(N * N); let guideN = 0;
      for (let cy = 0; cy < N; cy++) for (let cx = 0; cx < N; cx++) {
        let hit = 0, tot = 0;
        for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) {
          const px = Math.floor((cx + (xx + .5) / 4) * cell), py = Math.floor((cy + (yy + .5) / 4) * cell);
          tot++; if (od[(py * S + px) * 4 + 3] > 100) hit++;
        }
        if (hit / tot >= 0.35) { guide[cy * N + cx] = 1; guideN++; }
      }
      let covered = new Uint8Array(N * N), stray = 0;
      const brush = S * 0.085;
      const mark = (x, y) => {
        const r = Math.ceil(brush / 2 / cell);
        const cx0 = Math.floor(x / cell), cy0 = Math.floor(y / cell);
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          const cx = cx0 + dx, cy = cy0 + dy; if (cx < 0 || cy < 0 || cx >= N || cy >= N) continue;
          const i = cy * N + cx; if (covered[i]) continue;
          if (Math.hypot((cx + .5) * cell - x, (cy + .5) * cell - y) > brush / 2 + cell * .3) continue;
          covered[i] = 1; if (!guide[i]) stray++;
        }
      };
      const score = () => { let c = 0; for (let i = 0; i < N * N; i++) if (guide[i] && covered[i]) c++; return c / guideN; };
      const meter = $('.meter i', p);
      let last = null, finished = false;
      ink.lineCap = ink.lineJoin = 'round'; ink.lineWidth = brush; ink.strokeStyle = '#ff9f4a';
      const pos = e => { const r = iC.getBoundingClientRect(); return [(e.clientX - r.left) * S / r.width, (e.clientY - r.top) * S / r.height]; };
      iC.addEventListener('pointerdown', e => { if (finished) return; iC.setPointerCapture(e.pointerId); last = pos(e); ink.beginPath(); ink.arc(last[0], last[1], brush / 2, 0, 7); ink.fillStyle = '#ff9f4a'; ink.fill(); mark(...last); });
      iC.addEventListener('pointermove', e => {
        if (!last || finished) return;
        const q = pos(e);
        ink.beginPath(); ink.moveTo(last[0], last[1]); ink.lineTo(q[0], q[1]); ink.stroke();
        const d = Math.hypot(q[0] - last[0], q[1] - last[1]), n = Math.max(1, Math.ceil(d / (cell / 2)));
        for (let k = 1; k <= n; k++) mark(last[0] + (q[0] - last[0]) * k / n, last[1] + (q[1] - last[1]) * k / n);
        last = q; meter.style.width = Math.min(100, score() / 0.75 * 100) + '%';
      });
      const up = () => { if (!last) return; last = null; check(false); };
      iC.addEventListener('pointerup', up); iC.addEventListener('pointercancel', up);
      const success = async () => {
        finished = true; meter.style.width = '100%'; Sfx.good(); confetti(14);
        await Speech.seq([{ say: pick(['beautiful', 'greatWriting', 'perfect']) }, { pause: 150 }, { letter }]);
        await sleep(300); resolve(true);
      };
      const check = (force) => {
        const sc = score();
        if (sc >= 0.75 && stray < guideN * 1.2) return success();
        if (force) {
          if (sc >= 0.5) return success();
          Sfx.bad(); toast('선을 따라 조금 더 써 볼까요? ✏️'); Speech.seq([{ say: 'traceMore', lang: 'ko' }]);
        }
      };
      const clear = () => { ink.clearRect(0, 0, S, S); covered = new Uint8Array(N * N); stray = 0; meter.style.width = '0'; };
      $('[data-a="clear"]', p).addEventListener('click', () => { Sfx.tap(); clear(); });
      $('[data-a="done"]', p).addEventListener('click', () => { if (!finished) check(true); });
      $('.x-btn', p).addEventListener('click', () => { Overlay.close(); Scene.busy = false; resolve(false); });
      Speech.seq([{ say: (upper ? 'traceU_' : 'traceL_') + letter, lang: 'both' }]);
    });
  },

  /* ---------- 결과 ---------- */
  result(stars, words, cb, title) {
    const msg = title || (stars === 3 ? 'Perfect!' : stars === 2 ? 'Great job!' : 'Good try!');
    const p = Overlay.open(`
      <div class="result">
        <div class="stars">${[1, 2, 3].map(k => `<span class="${k <= stars ? '' : 'off'}" style="animation-delay:${k * .2}s">⭐</span>`).join('')}</div>
        <div class="msg">${msg}</div>
        ${words ? `<div class="got-words"></div>` : ''}
        <div class="row">
          <button class="btn" data-a="again">🔁 다시</button>
          <button class="btn" data-a="map">🗺️ 지도</button>
          <button class="btn go" data-a="next">다음 ▶</button>
        </div>
      </div>`);
    if (words) words.forEach(w => { const d = el('div'); Img.word(d, w); $('.got-words', p).appendChild(d); });
    if (!title) { Sfx.fanfare(); confetti(30); Speech.seq([{ say: stars === 3 ? 'resPerfect' : stars === 2 ? 'resGreat' : 'resGood', lang: 'both' }]); }
    $$('[data-a]', p).forEach(b => b.addEventListener('click', () => { Sfx.tap(); Overlay.close(); cb[b.dataset.a](); }));
  },
};
