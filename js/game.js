/* =========================================================
   game: 화면 전환, 노선(챕터)·노선도(스테이지), 지하철 문, 동화, 도감, 설정
   걷기 장면(3D)은 js/scene3d.js 의 window.Scene3D 가 맡습니다.
   ========================================================= */

/** CSS 의 --u 와 같은 기준 길이(px) */
const unit = () => Math.max(Math.min(innerWidth, innerHeight) / 100, 4.2);
/** 노선 기호: 알파벳/파닉스는 글자, 동화는 책 그림 */
const LINE_TEXT = { abc: 'A', short: 'a', digraph: 'sh', blend: 'bl', long: 'ē' };
function bulletHTML(ch, cls = '') {
  const t = ch.type === 'story' ? ICON.book : (ch.line || LINE_TEXT[ch.id] || ch.emoji);
  return `<span class="bullet ${cls}${ch.type !== 'story' && t.length > 1 ? ' two' : ''}">${t}</span>`;
}
/** a_e → a–e (가운데 빈칸이 보이게) */
const labelOf = (s) => s.label.replace('_', '–');
/** 배경 이름(biome) → [동네 사진 assets/ui/hood-*.webp, 우리말 동네 이름] (world/themes.js 와 짝) */
const HOOD = { meadow: ['alphabet', '알파벳 시티'], farm: ['village', '그리니치 빌리지'], forest: ['autumn', '센트럴 파크 옆길'], beach: ['dumbo', '브루클린 덤보'], garden: ['soho', '소호'], town: ['chinatown', '차이나타운'], snow: ['snow', '눈 오는 5번가'], night: ['broadway', '브로드웨이'] };
/** 동네 엽서 사진. 한 노선에 같은 동네가 또 나오면 두 번째 장소(b) 사진을 씀 */
const hoodURL = (id, k = 0) => `assets/ui/hood-${id}${k % 2 ? '-b' : ''}.webp`;
/** 주소에 ?dev=1 을 붙이면 만드는 사람용 정보가 보임 */
const DEV = /[?&]dev=1/.test(location.search);

/* ---------- 지하철 문: Doors.close() / open() 은 다 움직이면 끝나는 약속 ---------- */
const Doors = {
  MS: 560,
  isClosed() { return $('#fade').classList.contains('closed'); },
  _move(on) {
    const f = $('#fade');
    if (f.classList.contains('closed') === on) return this._p || Promise.resolve();
    void f.offsetWidth; f.classList.toggle('closed', on); f.classList.add('busy');
    if (on) Sfx.door();
    const p = this._p = sleep(this.MS + 40).then(() => { if (this._p === p) f.classList.remove('busy'); });
    return p;
  },
  close() { return this._move(true); },
  open() { return this._move(false); },
};

/* ---------- 불러오는 중 안내판 ---------- */
const Loading = {
  tips: ['화면을 톡 누르면 모모가 그곳으로 걸어가요', '손가락으로 밀면 주위를 둘러볼 수 있어요', '왼쪽 아래를 끌면 조이스틱이 나와요', '단어를 모으면 벽에 네온사인이 켜져요', '반짝이는 글자 동전도 모아 보세요', '길을 모르겠으면 노란 화살표를 따라가요', '단어 카드의 장난감은 손가락으로 돌려 봐요', '글자를 누르면 소리가 나요', '횡단보도에서는 양쪽을 잘 살펴요'],
  k: 0,
  /** 어디로 가는지 적어 두기 (보이고 숨기는 것은 .show) */
  set(ch, s) {
    const L = $('#loading'); lineVars(L, ch.color);
    $('.ld-name', L).innerHTML = `${bulletHTML(ch)}<b class="${s.story ? 'title' : ''}">${s.story ? s.title : labelOf(s)}</b>`;
    $('.ld-tip', L).textContent = s.story ? '단어를 누르면 읽어 줘요' : pick(this.tips);
    $('[data-bar]', L).innerHTML = `<span class="ld-cat">${momoSteps()}</span>`; this.k = 0; this.progress(.03);
  },
  /** 진행 막대 (0~1). 뒤로 가지 않음 */
  progress(k) { const b = $('#loading [data-bar]'); this.k = Math.max(this.k, k, k > .03 ? parseFloat(b.style.width) / 100 || 0 : 0); b.style.width = Math.round(this.k * 100) + '%'; }, // scene3d 가 막대를 직접 늘렸으면 그 값부터
  show() {
    const L = $('#loading'); L.classList.remove('slow'); L.classList.add('show');
    // 오래 걸리면 돌아가기 단추를 보여 주고, 기다리는 동안에도 막대가 조금씩 움직이게
    clearInterval(this.timer); const t0 = performance.now();
    this.timer = setInterval(() => {
      if (!L.classList.contains('show')) return clearInterval(this.timer);
      if (performance.now() - t0 > 4000) L.classList.add('slow');
      if (this.k < .16) this.progress(this.k + (.17 - this.k) * .05);
    }, 350);
  },
  hide() { clearInterval(this.timer); $('#loading').classList.remove('show', 'slow'); },
};

const Game = {
  chapter: null,
  stage: null,
  now: 'title',

  init() {
    // 화면이 막 바뀐 직후의 누르기는 앞 화면에 하던 두 번째 톡이므로 버림 (키보드는 detail 이 0)
    document.addEventListener('click', e => { if (e.detail && e.timeStamp < (window._tapLock || 0)) { e.stopPropagation(); e.preventDefault(); } }, true);
    Store.load();
    Speech.init();
    // 소리 켜기: iPad 는 손가락을 뗄 때(pointerup·touchend) 허락해 주고, 전화·잠금 뒤에는 다시 켜야 하므로 계속 듣는다
    const unlock = () => { Sfx.touch(); if (window.Music && !Music.on) Music.refresh(); };
    ['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach(t => document.addEventListener(t, unlock, { passive: true }));
    if ('speechSynthesis' in window) document.addEventListener('pointerup', () => { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }, { once: true });
    // 다른 앱으로 가면 말과 음악을 멈추고, 돌아오면 다시 켬
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { Speech.stop(); if (Sfx.ctx && Sfx.ctx.state === 'running') Sfx.ctx.suspend().catch(() => { }); }
      else if (Sfx.ctx) Sfx.unlock();
    });
    document.addEventListener('gesturestart', e => e.preventDefault());
    document.addEventListener('contextmenu', e => e.preventDefault());
    // 마우스로 누른 단추에 초점이 남으면 스페이스바(말 걸기)가 단추를 또 누르므로 풀어 준다
    document.addEventListener('click', e => { if (e.detail && document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });
    document.addEventListener('keydown', e => { if (e.code === 'Escape') { const x = $('#overlay.show .x-btn, #overlay.show [data-esc]'); if (x) x.click(); } });
    // 키보드: 창이 열려 있으면 Enter·스페이스로 초록 단추 누르기
    document.addEventListener('keydown', e => { if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat && !document.activeElement.closest('#overlay')) { const g = $('#overlay.show .btn.go'); if (g) { e.preventDefault(); e.stopPropagation(); g.click(); } } });
    // '가로로 돌려 주세요'가 떠 있는 동안에는 산책도 말도 멈춤
    const turned = () => { const on = getComputedStyle($('#rotate')).display !== 'none'; if (on === !!this.paused) return; this.paused = on; if (on) { Speech.stop(); if (Sfx.ctx && Sfx.ctx.state === 'running') Sfx.ctx.suspend().catch(() => { }); } else if (Sfx.ctx) Sfx.unlock(); };
    addEventListener('resize', turned); turned(); $('#rotateSkip').addEventListener('click', () => { document.body.classList.add('any-shape'); turned(); });

    $('.marquee').innerHTML = logoSVG();
    $('#backdrop').innerHTML = skylineSVG();
    $$('[data-go]').forEach(b => b.addEventListener('click', () => { Sfx.tap(); this.show(b.dataset.go); }));
    $('#btnStart').addEventListener('click', () => { Sfx.pop(); this.show('chapters', true); });
    $('#btnBook').addEventListener('click', () => { Sfx.tap(); Book.open(); });
    $('#btnSettings').addEventListener('click', () => { Sfx.tap(); Settings.open(); });
    // 3D 가 켜지면 뒤로 가기는 scene3d.js 가 맡고, 못 켰을 때만 여기서 처리
    $('#sceneBack').addEventListener('click', () => { if (!(window.Scene3D && Scene3D.R)) { Sfx.tap(); this.show('stages'); } });
    $('#loadBack').addEventListener('click', () => { Sfx.tap(); this._job++; Loading.hide(); this.show('stages'); Doors.open(); });
    let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (this.now === 'stages') this.renderStages(true); }, 150); });

    Story.init();
    this.backdrop();
    // 안내판에 쓰는 사진은 한가할 때 미리 받아 둠
    setTimeout(() => [...Object.values(MOMO), 'assets/ui/momo-steps.webp', ...Object.values(HOOD).map(h => hoodURL(h[0]))].forEach(u => { new Image().src = u; }), 2500);
    this.offline();
  },

  /** 한 번 열어 본 뒤에는 인터넷이 없어도 켜지게 (sw.js). 내 컴퓨터에서 고치는 중에는 쓰지 않음 (시험: ?sw=1) */
  async offline() {
    if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || /[?&]sw=1/.test(location.search))) return;
    try {
      await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); const reg = await navigator.serviceWorker.ready;
      const c = navigator.connection; if (c && c.saveData) return;
      setTimeout(() => { if (reg.active) reg.active.postMessage('warm'); }, 20000); // 목소리 파일을 천천히 미리 저장
    } catch (e) { console.warn('offline', e); }
  },

  /** 타이틀 뒤의 살아 있는 3D 거리 (준비가 안 됐으면 하늘선 그림이 대신 보임) */
  async backdrop() {
    const S = await Boot.scene();
    if (!S || this.now !== 'title') return;
    try { await S.attract(true); } catch (e) { console.error(e); }
  },

  show(id, hello) {
    const S = window.Scene3D; this.now = id; clearTimeout(this._pt); Story.quiet();
    if (id !== 'scene' && S) { S.stop(); if (id !== 'title') S.attract(false); }
    if (id !== 'scene') Loading.hide();
    if (id !== 'story' && window.Diorama) Diorama.hide();
    Speech.stop();
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    if (id === 'title') this.backdrop();
    if (id === 'chapters') { this.renderChapters(); this.prompt(id, 'pickLine', hello ? [{ say: 'start', lang: 'both' }, { pause: 350 }] : null); }
    if (id === 'stages') { this.renderStages(); this.prompt(id, 'pickStop'); }
    tapLock();
  },
  /** 글을 못 읽는 아이를 위한 말 안내. 가만히 있으면 두 번까지 다시 말해 줌 */
  prompt(id, key, before) {
    let n = 0; const go = () => {
      if (this.now !== id) return;
      if (!document.hidden && !this.paused && !Speech.talking && !Doors.isClosed() && !$('#overlay').classList.contains('show')) Speech.seq([...(!n && before || []), { say: key, lang: n || before ? 'ko' : 'both' }]);
      if (++n < 3) this._pt = setTimeout(go, 15000);
    };
    this._pt = setTimeout(go, before ? 250 : 650);
  },

  /** 산책을 그만둘지 그림으로 묻기 → true 면 노선도로 */
  askLeave() {
    if (this._ask) return this._ask;
    return this._ask = new Promise(res => {
      const S = window.Scene3D, was = S && S.busy; let done = false; if (S) S.busy = true;
      const p = Overlay.open(`<div class="ask"><h3>산책을 더 할까요?</h3><div class="ask-row">
        <button class="ask-btn stay" data-a="stay" data-esc><span class="ask-pic">${momoSteps()}</span><span class="ask-cap">${ICON.next}더 걸을래요</span></button>
        <button class="ask-btn" data-a="map"><span class="ask-pic">${miniMapSVG()}</span><span class="ask-cap">${ICON.map}노선도로</span></button></div></div>`, 'ask-panel');
      const end = (leave) => { if (done) return; done = true; this._ask = null; Overlay.close(); if (S && !leave) S.busy = was; res(leave); };
      Overlay.clean.push(() => end(false)); // 다른 까닭으로 창이 닫혀도 약속은 끝나게
      $$('[data-a]', p).forEach(b => b.addEventListener('click', () => { Sfx.tap(); end(b.dataset.a === 'map'); }));
      Speech.seq([{ say: 'keepGoing', lang: 'both' }]);
    });
  },

  /** 지금 하면 좋은 노선: 마지막에 놀던 곳, 다 끝냈으면 아직 남은 첫 노선 */
  goodChapter() {
    const left = CHAPTERS.filter(c => c.stages.some(s => !Store.stars(s.id)));
    return left.find(c => c.id === Store.d.last) || left[0] || CHAPTERS[0];
  },

  chapterStars(ch) {
    const got = ch.stages.reduce((n, s) => n + Store.stars(s.id), 0);
    return [got, ch.stages.length * 3];
  },

  /* ---------- 노선 안내판 ---------- */
  renderChapters() {
    const LOOK = { abc: ['alphabet', 'apple', 'bear', 'cat'], short: ['village', 'cat', 'hat', 'pig'], digraph: ['dumbo', 'ship', 'fish', 'chick'], blend: ['broadway', 'train', 'crown', 'frog'], long: ['soho', 'kite', 'bee', 'rose'], story: ['snow', 'star', 'hat', 'fox'] };
    const DESC = { short: 'cat, pig, dog… 세 글자 합치기', blend: 'bl, tr, st… 두 소리 이어 읽기', long: '매직 e, ai, oa… 제 이름 소리' }; // 간판 한 줄에 들어가는 길이
    const list = $('.chapter-list'), good = this.goodChapter(); list.innerHTML = '';
    let total = 0;
    CHAPTERS.forEach((ch, k) => {
      const [got, max] = this.chapterStars(ch), [hood, ...toys] = LOOK[ch.id] || ['alphabet']; total += got;
      const done = ch.stages.filter(s => Store.stars(s.id)).length, n = ch.stages.length, here = ch === good;
      const b = lineVars(el('button', 'chapter' + (here ? ' next' : '')), ch.color); b.style.setProperty('--i', k);
      b.innerHTML = `<span class="c-photo" style="background-image:url(${hoodURL(hood)})">${bulletHTML(ch, 'big')}<span class="c-toys">${here ? `<span class="c-momo">${momoImg('hello')}</span>` : ''}</span></span>
        <span class="info"><span class="ko">${ch.ko}</span><span class="en">${ch.title}</span><span class="desc">${DESC[ch.id] || ch.desc}</span></span>
        <span class="c-line"><span class="rail" style="--p:${done / n}"><span class="done"></span>${Array.from({ length: 7 }, (_, j) => `<i class="${done && done / n >= j / 6 ? 'on' : ''}"></i>`).join('')}${trainSVG()}</span></span>
        <span class="c-star">${ICON.star}<b>${got}</b>/${max}</span>`;
      toys.filter(id => WORDS[id]).slice(here ? 1 : 0).forEach(id => $('.c-toys', b).appendChild(Img.word(el('span', 'c-toy'), WORDS[id])));
      b.addEventListener('click', () => { Sfx.pop(); this.chapter = ch; this.show('stages'); });
      list.appendChild(b);
    });
    $('#chapters .total-stars').innerHTML = `${ICON.star}${total}`;
  },

  /* ---------- 노선도 ----------
     구불구불한 노선 하나에 역(동그라미)이 있고, 역마다 동네 사진 + 그 역에서 만날 장난감이 담긴 엽서가 위아래로 번갈아 달림 */
  renderStages(keep) {
    const ch = this.chapter; if (!ch) return;
    const root = lineVars($('#stages'), ch.color), [got, max] = this.chapterStars(ch), story = ch.type === 'story';
    $('.stage-title', root).innerHTML = `${bulletHTML(ch)}<span>${ch.ko}<small>${ch.title}</small></span>`;
    $('.chapter-stars', root).innerHTML = `${ICON.star}${got}<small>/${max}</small>`;
    const path = $('.stage-path'), sc = $('.stage-scroll'), scroll = sc.scrollLeft; path.innerHTML = '';
    const u = unit(), H = sc.clientHeight, n = ch.stages.length, wave = 1.1 * u, mid = H / 2;
    // 엽서 크기: 화면 높이의 반에서 역 동그라미를 뺀 만큼. 역이 적은 노선은 간격을 벌려 화면을 채움
    const cardH = clamp(mid - wave - 10.4 * u, 22 * u, 36 * u), cw = (g) => Math.min(g * 2 - 3 * u, 42 * u), first = (g) => Math.max(22 * u, cw(g) / 2 + 3 * u), last = (g) => Math.max(g, cw(g) / 2 + 12 * u);
    let gap = 26 * u; while (gap > 19.4 * u && first(gap) + (n - 1) * gap + last(gap) + 9 * u > sc.clientWidth) gap -= .1 * u; // 종점까지 한 화면에 들어오는 가장 넓은 간격
    if (gap <= 19.4 * u) gap = 20.5 * u; // 안 들어오면 옆으로 미는 지도
    const cardW = cw(gap), x0 = first(gap);
    path.style.setProperty('--ch', cardH + 'px'); path.style.setProperty('--cw', cardW + 'px');
    const pts = ch.stages.map((s, i) => [x0 + i * gap, mid + (i % 2 ? wave : -wave)]);
    const next = CHAPTERS[CHAPTERS.indexOf(ch) + 1], end = [pts[n - 1][0] + last(gap), mid];
    const W = Math.max(sc.clientWidth, end[0] + 9 * u);
    path.style.width = W + 'px';
    const undone = ch.stages.findIndex(s => !Store.stars(s.id)), all = undone < 0, cur = all ? n - 1 : undone;

    const curve = (ps) => ps.reduce((d, [x, y], i) => { if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`; const [px, py] = ps[i - 1], m = (px + x) / 2; return d + `C${m.toFixed(1)} ${py.toFixed(1)} ${m.toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; }, '');
    const from = [-4 * u, mid], full = curve([from, ...pts, end]), lit = curve([from, ...(all ? [...pts, end] : pts.slice(0, cur + 1))]);
    path.insertAdjacentHTML('beforeend', mapArt(ch, W, H, u) + `<svg class="trail" width="${W}" height="${H}" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="${full}" stroke="#8a7550" stroke-opacity=".22" stroke-width="${7.4 * u}" transform="translate(0 ${.9 * u})"/><path d="${full}" stroke="#fffaf0" stroke-width="${7.2 * u}"/><path d="${full}" stroke="var(--cs)" stroke-width="${4.8 * u}"/>
      <path d="${lit}" stroke="var(--c)" stroke-width="${4.8 * u}"/><path d="${full}" stroke="#fffaf0" stroke-width="${.7 * u}" stroke-dasharray="${1.6 * u} ${2.2 * u}" opacity=".85"/></svg>`);

    // 화면에 들어온 엽서부터 장난감 사진을 채움
    if (this.io) this.io.disconnect();
    this.io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; this.io.unobserve(e.target); $$('.n-toy', e.target).forEach(t => Img.word(t, t._w)); }), { root: sc, rootMargin: '0px 40%' });
    const seen = {};
    ch.stages.forEach((s, i) => {
      const st = Store.stars(s.id), here = i === cur, [hood, place] = HOOD[s.biome] || HOOD.meadow, nth = seen[hood] = (seen[hood] ?? -1) + 1;
      const b = el('button', 'node ' + (i % 2 ? 'low' : 'top') + (st ? ' done' : '') + (here ? ' next' : ''));
      b.style.left = pts[i][0] + 'px'; b.style.top = pts[i][1] + 'px';
      const lbl = labelOf(s), size = lbl.length > 4 ? 'xs' : lbl.length > 2 || /[mw]/.test(lbl) ? 'small' : '';
      b.innerHTML = `<span class="n-card"><span class="n-photo" style="background-image:url(${hoodURL(hood, nth)})"><span class="n-toys"></span></span>
        <span class="n-cap"><span class="st">${starsHTML(st)}</span><span class="sub">${story ? s.ko : place}</span></span></span>
        <span class="disc">${story ? `<span class="lbl">${i + 1}</span>` : `<span class="lbl ${size}">${lbl}</span>`}</span>`;
      const toys = $('.n-toys', b); if (here) toys.appendChild(el('span', 'n-momo', momoImg('walk')));
      (story ? [s.story.id === 'ship' ? 'ship' : s.story.id] : s.words).map(id => WORDS[id]).filter(Boolean).slice(0, story ? 1 : here ? 2 : 3).forEach(w => { const t = el('span', 'n-toy pic wait' + (story ? ' big' : '')); t._w = w; toys.appendChild(t); });
      b.setAttribute('aria-label', s.title || s.label);
      b.addEventListener('click', () => { Sfx.pop(); this.play(ch, s); });
      path.appendChild(b); this.io.observe(b);
    });
    // 출발 간판
    const st0 = el('div', 'transfer depart', `${bulletHTML(ch)}<span>출발</span>`); st0.style.left = 10.6 * u + 'px'; st0.style.top = mid + 9 * u + cardH * .5 + 'px'; path.appendChild(st0);
    // 종점: 다음 노선으로 갈아타기
    const t = el('button', 'transfer', next ? `${bulletHTML(next)}<span>갈아타기</span>` : `<span class="bullet">${ICON.star}</span><span>종점</span>`);
    lineVars(t, next ? next.color : ch.color); t.style.left = end[0] + 'px'; t.style.top = end[1] + 'px';
    t.addEventListener('click', () => { Sfx.pop(); if (next) { this.chapter = next; this.show('stages'); } else this.show('chapters'); });
    path.appendChild(t);
    // 현재 역이 보이게
    const go = () => { sc.scrollLeft = keep ? scroll : Math.max(0, pts[cur][0] - sc.clientWidth * .4); };
    go(); requestAnimationFrame(go);
  },

  _job: 0,
  async play(ch, s) {
    const t = performance.now(); if (this.stage === s && t - (this._pressed || -9e9) < 700) return; this._pressed = t; // 두 번 톡톡 누른 것은 한 번으로
    const job = ++this._job, mine = (now) => job === this._job && this.now === now; // 그사이 뒤로 갔거나 다른 역을 눌렀으면 이 일은 그만
    this.chapter = ch; this.stage = s; clearTimeout(this._pt); if (Store.d.last !== ch.id) { Store.d.last = ch.id; Store.save(); }
    const now = this.now;
    try {
      Loading.set(ch, s);
      if (ch.type === 'story') { await Doors.close(); if (!mine(now)) return; this.show('story'); Story.open(s); await Doors.open(); return; }
      Loading.show(); await Doors.close(); if (!mine(now)) return;
      this.show('scene'); $('#scene').classList.remove('flat');
      const S = await Boot.scene(); if (!mine('scene')) return;
      await Boot.fonts(); if (!mine('scene')) return;
      if (!S) { Loading.hide(); NoScene.open(ch, s); await Doors.open(); return; }
      document.body.classList.add('gl-on'); // 3D 화면 보이기 (끄는 것은 Scene3D.halt). 여기부터는 scene3d 가 문과 안내판을 맡음
      await S.start(ch, s);
    } catch (e) {
      console.error(e); if (job !== this._job) return;
      Loading.hide(); document.body.classList.remove('gl-on');
      if (this.now === 'scene') NoScene.open(ch, s);
      Doors.open();
    }
  },

  nextStage() {
    const ch = this.chapter, i = ch.stages.indexOf(this.stage);
    if (i < ch.stages.length - 1) this.play(ch, ch.stages[i + 1]);
    else { const ci = CHAPTERS.indexOf(ch); if (ci < CHAPTERS.length - 1) { this.chapter = CHAPTERS[ci + 1]; this.show('stages'); } else this.show('chapters'); }
  },
};

/** 꺾은선 → 모서리가 둥근 path */
function roundPath(p, r) {
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], [cx, cy] = p[i + 1], l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by);
    if (l1 < .1 || l2 < .1) continue; const q = Math.min(r, l1 / 2, l2 / 2);
    d += `L${(bx - (bx - ax) / l1 * q).toFixed(1)} ${(by - (by - ay) / l1 * q).toFixed(1)}Q${bx.toFixed(1)} ${by.toFixed(1)} ${(bx + (cx - bx) / l2 * q).toFixed(1)} ${(by + (cy - by) / l2 * q).toFixed(1)}`;
  }
  const e = p[p.length - 1]; return d + `L${e[0].toFixed(1)} ${e[1].toFixed(1)}`;
}

/** 노선도 바탕: 거리·공원·강·흐린 다른 노선 (엽서 사이와 가장자리로 보임) */
function mapArt(ch, W, H, u) {
  const r = seeded('map-' + ch.id), h = H / u, w = W / u, P = (pts, q = 5) => roundPath([...pts, pts[0], pts[1]].map(([x, y]) => [x * u, y * u]), q * u) + 'Z';
  let s = '';
  for (let x = 40 + r() * 30; x < w; x += 118 + r() * 40) { // 강
    const riv = roundPath([[x + 14, -6], [x + 14, h * .3], [x - 10, h * .3 + 24], [x - 10, h + 6]].map(([a, b]) => [a * u, b * u]), 9 * u);
    s += `<path d="${riv}" stroke="#e3d7b6" stroke-width="${23 * u}"/><path d="${riv}" stroke="#a9d8ec" stroke-width="${20.6 * u}"/>`;
    for (let i = 0; i < 16; i++) { const yy = 3 + i * h / 15, t = clamp((yy - h * .3) / 24, 0, 1), cx = x + 14 - t * 24 + (i % 2 ? 3 : -4) + r() * 2; s += `<path d="M${(cx - 2.4) * u} ${yy * u}q${1.2 * u} ${-1.1 * u} ${2.4 * u} 0t${2.4 * u} 0" stroke="#d6eef7" stroke-width="${.6 * u}" stroke-linecap="round"/>`; }
  }
  for (let x = -h; x < w; x += 11) s += `<path d="M${x * u} 0l${h * .36 * u} ${h * u}" stroke="#fffaf0" stroke-width="${.9 * u}"/>`; // 바둑판 거리
  for (let y = 5; y < h; y += 9) s += `<path d="M0 ${y * u}H${W}" stroke="#fffaf0" stroke-width="${.7 * u}"/>`;
  for (let x = -6 + r() * 12, k = 0; x < w; x += 34 + r() * 14, k++) { // 공원: 노선을 따라 나무가 늘어선 초록 땅
    const y = h / 2 + (k % 2 ? 1 : -17), pw = 26 + r() * 10, ph = 16;
    s += `<path d="${P([[x + 5, y], [x + pw, y], [x + pw, y + ph - 6], [x + pw - 6, y + ph], [x, y + ph], [x, y + 5]], 2.6)}" fill="#c9e2ab"/>`;
    for (let i = 0; i < 10; i++) { const tx = x + 3 + r() * (pw - 7), ty = y + 3 + r() * (ph - 6), q = 1.1 + r() * 1; s += `<circle cx="${tx * u}" cy="${(ty + .5) * u}" r="${q * u}" fill="#8fb870" opacity=".5"/><circle cx="${tx * u}" cy="${ty * u}" r="${q * u}" fill="${i % 3 ? '#a9cf87' : '#97c177'}"/>`; }
  }
  CHAPTERS.filter(c => c !== ch).slice(0, 4).forEach((c, k) => { // 흐릿하게 지나가는 다른 노선
    const y = h * [.1, .92, .3, .72][k], a = []; let x = -10, yy = y;
    a.push([x, yy]); while (x < w + 20) { const run = 26 + r() * 40, d = (r() > .5 ? 1 : -1) * (6 + r() * 10); x += run; a.push([x, yy]); const y2 = clamp(yy + d, 4, h - 4); x += Math.abs(y2 - yy); yy = y2; a.push([x, yy]); }
    s += `<path d="${roundPath(a.map(([p, q]) => [p * u, q * u]), 4 * u)}" stroke="${c.color}" stroke-width="${1.7 * u}" opacity=".4"/>`;
  });
  return `<svg class="art" width="${W}" height="${H}" fill="none" aria-hidden="true">${s}</svg>`;
}
/** 창에 쓰는 작은 노선도 그림 */
const miniMapSVG = () => `<svg viewBox="0 0 160 130" aria-hidden="true"><g transform="rotate(-3 80 65)"><path d="M12 18l45-7 46 7 45-7v101l-45 7-46-7-45 7z" fill="#cdbb95"/><path d="M12 14l45-7 46 7 45-7v101l-45 7-46-7-45 7z" fill="#fff8e6"/><path d="M57 7l46 7v101l-46-7z" fill="#f1e6c8"/><path d="M16 84c22-6 26 14 44 10" fill="none" stroke="#a9d8ec" stroke-width="13"/><path d="M110 22h28v24h-28z" fill="#c9e2ab" transform="skewY(-8) translate(0 17)"/><path d="M28 62C46 62 44 36 64 36s20 48 42 48 12-28 30-30" fill="none" stroke="var(--c)" stroke-width="8" stroke-linecap="round"/><g fill="#fff" stroke="#23222e" stroke-width="4.500"><circle cx="28" cy="62" r="8"/><circle cx="64" cy="36" r="8"/><circle cx="106" cy="84" r="8"/><circle cx="136" cy="54" r="8"/></g></g></svg>`;

/* =========================================================
   3D 를 쓸 수 없는 기기: 안내 + 카드만으로 공부하기
   ========================================================= */
const NoScene = {
  open(ch, s) {
    const root = $('#scene'); root.classList.add('flat'); this.dead = false;
    const p = $('.no3d', root);
    p.innerHTML = `<div class="sorry">${momoImg('sit')}<h3>3D 거리를 열지 못했어요</h3>
      <p>인터넷 연결을 확인하고 다시 열어 보세요.<br>오래된 기기라면 카드로도 공부할 수 있어요.</p>
      <div class="row"><button class="btn" data-a="reload">${ICON.replay}<span>다시 열기</span></button><button class="btn go" data-a="cards">${ICON.book}<span>카드로 공부하기</span></button></div></div>`;
    $('[data-a="reload"]', p).addEventListener('click', () => location.reload());
    $('[data-a="cards"]', p).addEventListener('click', () => { Sfx.pop(); this.cards(ch, s, 0); });
  },
  cards(ch, s, i) {
    const words = s.words.map(wordOf).filter(Boolean);
    if (i < words.length) return Activities.wordCard(ch, s, words[i], () => { Store.addWord(words[i].id); Sfx.collect(); setTimeout(() => { if (Game.now === 'scene') this.cards(ch, s, i + 1); }, 250); });
    Activities.stageChallenge(ch, s, words, (stars) => {
      Store.setStars(s.id, stars);
      Activities.result(stars, words, { again: () => this.cards(ch, s, 0), map: () => Game.show('stages'), next: () => Game.nextStage() });
    });
  },
};

/* =========================================================
   동화책
   ========================================================= */
const Story = {
  init() {
    $('#storyBack').addEventListener('click', () => { Sfx.tap(); Game.show('stages'); });
    $('#storyPrev').addEventListener('click', () => this.go(-1));
    $('#storyNext').addEventListener('click', () => this.go(1));
    $('#storyRead').addEventListener('click', () => this.read());
  },
  open(stage) {
    this.st = stage.story; this.i = 0;
    lineVars($('#story'), Game.chapter.color);
    $('#story .story-title').innerHTML = `${bulletHTML(Game.chapter)}<span class="en">${this.st.title}</span><small>${this.st.ko}</small>`;
    this.render(); this.later(900);
  },
  /** 조금 뒤에 읽기. 예약은 언제나 하나뿐 (쪽을 빨리 넘기거나 끝내면 앞의 것은 취소) */
  later(ms) { clearTimeout(this.rt); this.rt = setTimeout(() => { if (Game.now === 'story' && !Game.paused && !$('#overlay').classList.contains('show')) this.read(); }, ms); },
  quiet() { clearTimeout(this.rt); },
  /** 장면 그림: 내 PNG → 움직이는 3D 디오라마 → 이모지 */
  async picture(pic, emo) {
    const my = pic._img = {}, id = this.st.id, i = this.i, live = () => pic._img === my && Game.now === 'story';
    pic.classList.add('pic'); pic.classList.remove('has-img', 'emoji');
    const im = await Img.custom('story', `${id}_${i + 1}`); if (!live()) return;
    if (im) { if (window.Diorama) Diorama.hide(); return Img.put(pic, im.src, '', 'has-img'); }
    if (!window.Diorama) { pic.innerHTML = ''; pic.classList.add('wait'); await Boot.scene(); if (!live()) return;
      // 동화 무대는 책을 처음 펼칠 때만 불러옴. 못 불러와도 이모지 그림으로 이어짐
      if (!window.Diorama) await import('./world/diorama.js').catch(e => { console.warn('diorama', e); return null; }); if (!live()) return; }
    let ok = false;
    if (window.Diorama) { $$('.emo, img', pic).forEach(e => e.remove()); try { ok = (await Diorama.show(pic, id, i)) !== false; } catch (e) { console.warn('diorama', e); } }
    if (!live()) return; pic.classList.remove('wait');
    if (!ok) Img.emoji(pic, emo);
  },
  render() {
    const [en, ko, emo] = this.st.pages[this.i];
    this.picture($('.story-pic'), emo);
    const p = $('.story-en'); p.innerHTML = '';
    en.split(' ').forEach(tok => {
      const s = el('span', 'w', tok); p.appendChild(s); p.appendChild(document.createTextNode(' '));
      s.addEventListener('click', () => {
        this.quiet(); Sfx.tap(); $$('.story-en .w').forEach(x => x.classList.remove('on')); s.classList.add('on');
        const bare = tok.replace(/[^A-Za-z'-]/g, ''); const id = bare.toLowerCase();
        Speech.seq([WORDS[id] ? { word: id } : { clip: 'en/tok/' + id, t: bare, lang: 'en' }]).then(() => s.classList.remove('on'));
      });
    });
    $('.story-ko').textContent = Speech.koText() ? ko : '';
    Speech.preload([`en/story/${this.st.id}_${this.i + 1}`, `ko/story/${this.st.id}_${this.i + 1}`]);
    $('.story-page').innerHTML = `${this.i + 1}<small>/${this.st.pages.length}</small>`;
    $('#storyPrev').classList.toggle('off', !this.i);
    const last = this.i === this.st.pages.length - 1; $('#storyNext').innerHTML = last ? ICON.star : ICON.next; $('#storyNext').classList.toggle('last', last); $('#storyNext').classList.remove('nudge');
  },
  go(d) {
    Sfx.tap();
    if (d > 0 && this.i === this.st.pages.length - 1) return this.finish();
    this.i = clamp(this.i + d, 0, this.st.pages.length - 1);
    Speech.stop(); this.render(); this.later(300);
  },
  async read() {
    this.quiet();
    const ws = $$('.story-en .w');
    Speech.stop();
    const my = Speech.token;
    // 문장 전체를 읽으면서 글자 수 비례로 단어 강조 (녹음이 있으면 실제 길이 기준)
    const [text, ko] = this.st.pages[this.i];
    const key = `${this.st.id}_${this.i + 1}`;
    const total = text.length;
    const clipDur = Speech.has(`en/story/${key}`) ? await Speech.duration(`en/story/${key}`) : 0;
    if (my !== Speech.token) return;
    const dur = clipDur ? clipDur * 1000 * (Store.set.rate === 'slow' ? 1 / 0.9 : 1) * 0.92 : (900 + total * 85) / (Speech.rate() / 0.82);
    let acc = 0;
    const marks = ws.map(w => { const t = acc; acc += w.textContent.length + 1; return t / total * dur; });
    const timers = marks.map((ms, k) => setTimeout(() => { if (my !== Speech.token) return; ws.forEach(x => x.classList.remove('on')); ws[k].classList.add('on'); }, ms));
    const ok = await Speech.seq([{ clip: `en/story/${key}`, t: text, lang: 'en' }], { keep: true });
    timers.forEach(clearTimeout);
    ws.forEach(x => x.classList.remove('on'));
    // 이어서 한국어로
    if (ok && my === Speech.token) {
      $('.story-ko').classList.add('on');
      await Speech.seq([{ pause: 350 }, { clip: `ko/story/${key}`, t: ko, lang: 'ko' }], { keep: true });
      $('.story-ko').classList.remove('on');
    }
    if (my === Speech.token) $('#storyNext').classList.add('nudge'); // 다 읽었으니 다음 쪽으로
  },
  finish() {
    this.quiet();
    Store.setStars('story-' + this.st.id, 3);
    Sfx.fanfare(); confetti(30);
    Speech.seq([{ say: 'theEnd', lang: 'both' }]);
    Activities.toy = this.st.id; // 결과 창 가운데에 이야기 주인공
    Activities.result(3, null, {
      again: () => { this.i = 0; this.render(); this.later(500); },
      map: () => Game.show('stages'),
      next: () => Game.nextStage(),
    }, 'The End!');
  },
};

/* =========================================================
   단어 도감
   ========================================================= */
const Book = {
  open() {
    Game.show('book');
    const tabs = $('.book-tabs'); tabs.innerHTML = '';
    const chs = CHAPTERS.filter(c => c.type !== 'story');
    chs.forEach((c, i) => {
      const b = lineVars(el('button', '', `${bulletHTML(c)}<span>${c.ko}</span>`), c.color);
      b.addEventListener('click', () => { Sfx.tap(); this.show(c); $$('.book-tabs button').forEach(x => x.classList.toggle('on', x === b)); });
      tabs.appendChild(b); if (!i) b.classList.add('on');
    });
    const all = Object.keys(WORDS);
    $('.book-count').innerHTML = `${all.filter(id => Store.hasWord(id)).length}<small>/${all.length}</small>`;
    this.show(chs[0]);
  },
  show(ch) {
    const grid = lineVars($('.book-grid'), ch.color); grid.innerHTML = '';
    // 보이는 칸부터 그림을 채움
    if (this.io) this.io.disconnect();
    this.io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; this.io.unobserve(e.target); Img.word(e.target, e.target._w); }), { root: grid, rootMargin: '30%' });
    const seen = new Set();
    ch.stages.forEach(s => s.words.forEach(id => {
      if (seen.has(id)) return; seen.add(id);
      const w = WORDS[id]; const has = Store.hasWord(id);
      const c = el('button', 'bw' + (has ? '' : ' locked'));
      const p = el('div', 'pic wait'); p._w = w; c.appendChild(p); this.io.observe(p);
      c.appendChild(el('div', 'w', has ? w.word : '?'));
      c.appendChild(el('div', 'k', has ? (Speech.koText() ? w.ko : '') : ''));
      c.addEventListener('click', () => {
        if (!has) { Sfx.bad(); toast('산책하면서 찾아봐요!'); Speech.seq([{ say: 'findOnWalk', lang: 'ko' }]); return; }
        Sfx.tap(); Activities.toyCard(w, ch);
      });
      grid.appendChild(c);
    }));
    grid.scrollTop = 0;
  },
};

/* =========================================================
   설정
   ========================================================= */
const Settings = {
  opt: (icon, name, body) => `<div class="opt"><span>${ICON[icon]}${name}</span>${body}</div>`,
  seg: (k, list) => `<div class="seg" data-k="${k}">${list.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join('')}</div>`,
  head: (icon, name) => `<div class="head"><h3>${ICON[icon]}<span>${name}</span></h3><button class="icon-btn x-btn" aria-label="닫기">${ICON.close}</button></div>`,
  /** 고르는 칸들을 저장된 설정과 잇기 */
  bind(panel) {
    const S = Store.set;
    $$('.seg', panel).forEach(seg => {
      const k = seg.dataset.k, sync = () => $$('button', seg).forEach(b => b.classList.toggle('on', String(S[k]) === b.dataset.v));
      sync();
      $$('button', seg).forEach(b => b.addEventListener('click', () => {
        const v = b.dataset.v; S[k] = v === 'true' ? true : v === 'false' ? false : v; Store.save(); sync(); Sfx.tap();
        if (k === 'music' && window.Music) Music.refresh();
        if (k === 'quality' && window.Scene3D && Scene3D.refreshQuality) Scene3D.refreshQuality();
      }));
    });
    $('.x-btn', panel).addEventListener('click', () => { Sfx.tap(); Overlay.close(); });
  },
  /** 아이도 바꿔도 되는 것들 */
  open() {
    const { opt, seg } = this, onoff = [['true', '켜기'], ['false', '끄기']];
    const panel = Overlay.open(`${this.head('gear', '설정')}
      <div class="settings">
        ${opt('music', '배경음악', seg('music', onoff))}
        ${opt('sound', '효과음', seg('sfx', onoff))}
        ${opt('speed', '말하기 속도', seg('rate', [['slow', '천천히'], ['normal', '보통']]))}
        ${opt('globe', '한국어', seg('korean', [['voice', '글자+소리'], ['text', '글자만'], ['off', '끄기']]))}
        <button class="btn blue" id="testVoice">${ICON.speaker}<span class="en">Hello, I am Momo!</span></button>
        <button class="btn" id="parentBtn">${ICON.lock}<span>보호자용</span></button>
      </div>`, 'wide');
    this.bind(panel);
    $('#testVoice', panel).addEventListener('click', () => Speech.seq([{ say: 'hello', lang: 'both' }]));
    $('#parentBtn', panel).addEventListener('click', async () => { Sfx.tap(); if (await Gate.ask()) this.parent(); });
  },
  /** 어른만: 화질, 기록 지우기 */
  parent() {
    const { opt, seg } = this;
    const panel = Overlay.open(`${this.head('lock', '보호자용')}
      <div class="settings one">
        ${opt('sparkle', '화질', seg('quality', [['auto', '자동'], ['high', '높음'], ['low', '낮음']]))}
        <p class="note">자동으로 두면 기기에 맞춰 부드럽게 움직이도록 조절해요.</p>
        <button class="btn warn" id="resetBtn">${ICON.trash}<span>모은 별과 단어 지우기</span></button>
        ${DEV ? `<div class="note"><a href="assets.html" target="_blank">그림 바꾸기 안내 ${ICON.link}</a> · 녹음 ${Speech.man ? Speech.man.size : 0}개 · 버전 ${($('meta[name="app-version"]') || {}).content || '-'}</div>` : ''}
      </div>`, 'mid');
    this.bind(panel);
    $('#resetBtn', panel).addEventListener('click', () => { Sfx.tap(); this.confirmReset(); });
  },
  confirmReset() {
    const stars = CHAPTERS.reduce((n, c) => n + Game.chapterStars(c)[0], 0), words = Object.keys(WORDS).filter(id => Store.hasWord(id)).length;
    const p = Overlay.open(`<div class="confirm">${momoImg('sit')}<h3>정말 모두 지울까요?</h3><p>별 ${stars}개와 단어 ${words}개가 사라지고, 되돌릴 수 없어요.</p>
      <div class="confirm-row"><button class="btn go big" data-a="no" data-esc><span>그대로 둘래요</span></button><button class="btn danger" data-a="yes">${ICON.trash}<span>지우기</span></button></div></div>`, 'mid');
    $('[data-a="no"]', p).addEventListener('click', () => { Sfx.tap(); this.parent(); });
    $('[data-a="yes"]', p).addEventListener('click', () => { Store.reset(); Overlay.close(); toast('기록을 지웠어요'); });
  },
};

/* ---------- 어른 확인: 두 자리 곱셈 ---------- */
const Gate = {
  ask() {
    return new Promise(res => {
      let a, b, v = '', bad = 0, done = false;
      const p = Overlay.open(`${Settings.head('lock', '어른만 들어올 수 있어요')}
        <div class="gate"><div class="gate-q"><p>답을 눌러 주세요</p><b class="q"></b><output class="gate-v"></output></div>
        <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'del', 0, 'ok'].map(k => `<button class="btn${k === 'ok' ? ' go' : ''}" data-k="${k}" aria-label="${k === 'del' ? '지우기' : k === 'ok' ? '확인' : k}">${k === 'del' ? ICON.eraser : k === 'ok' ? ICON.check : k}</button>`).join('')}</div></div>`, 'mid');
      const end = (ok) => { if (done) return; done = true; res(ok); }, out = $('.gate-v', p);
      const ask = () => { a = 12 + rand(8); b = 4 + rand(6); v = ''; $('.q', p).textContent = `${a} × ${b} = ?`; out.textContent = ''; };
      ask(); Overlay.clean.push(() => end(false)); $('.x-btn', p).addEventListener('click', () => { Sfx.tap(); Overlay.close(); });
      $$('[data-k]', p).forEach(k => k.addEventListener('click', () => {
        const d = k.dataset.k; if (done) return; Sfx.tap();
        if (d === 'del') v = v.slice(0, -1); else if (d !== 'ok') v = (v + d).slice(0, 3);
        else if (+v === a * b) return end(true);
        else { Sfx.bad(); if (++bad >= 3) return Overlay.close(); ask(); out.classList.remove('no'); void out.offsetWidth; out.classList.add('no'); }
        out.textContent = v;
      }));
    });
  },
};

// 모듈(scene3d.js)에서 window.○○ 로도 쓸 수 있게
Object.assign(window, { Game, NoScene, Doors, Loading, Story, Book, Settings, Activities, Overlay, Img, Store, Speech, Sfx, Boot, Music });
// 이 파일은 문서 맨 아래에 있어서 바로 시작해도 됨 (3D 모듈을 기다리지 않음)
Game.init();
