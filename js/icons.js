/* =========================================================
   icons: 화면에 쓰는 그림 기호 (전부 인라인 SVG, 색은 글자색을 따라감)
   - ICON.이름 → svg 문자열.  HTML 에서는 <i data-icon="back"></i>
   - 24칸 격자 · 둥근 선 2.6 · 면은 살짝 비치는 같은 색으로 통일
   ========================================================= */
const ICON = (() => {
  const S = (body, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  const F = 'fill="currentColor"', T = 'fill="currentColor" fill-opacity=".24"', N = 'stroke="none"';
  const STAR = 'M12 2.6l2.75 5.7 6.25.85-4.55 4.35 1.1 6.2L12 16.75 6.45 19.7l1.1-6.2L3 9.15l6.25-.85z';
  const teeth = Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); return `M${(12 + c * 7).toFixed(2)} ${(12 + s * 7).toFixed(2)}L${(12 + c * 9).toFixed(2)} ${(12 + s * 9).toFixed(2)}`; }).join('');
  return {
    back: S('<path d="M19.5 12H5M11.5 5.2L4.6 12l6.9 6.8" stroke-width="3.2"/>'),
    next: S(`<path d="M8.2 5.2v13.6L19 12z" ${F}/>`),
    prev: S(`<path d="M15.8 5.2v13.6L5 12z" ${F}/>`),
    close: S('<path d="M6 6l12 12M18 6L6 18" stroke-width="3.4"/>'),
    check: S('<path d="M4.6 12.8l4.9 4.9L19.6 7" stroke-width="3.6"/>'),
    speaker: S(`<path d="M3.6 9.6v4.8h3.6l5 4.1V5.5l-5 4.1z" ${F}/><path d="M16 9.2c1.4 1.6 1.4 4 0 5.6M18.8 6.4c2.9 3.2 2.9 8 0 11.2"/>`),
    sound: S('<path d="M3.6 10.4v3.2M7.8 7.6v8.8M12 4.6v14.8M16.2 7.6v8.8M20.4 10.4v3.2" stroke-width="2.9"/>'),
    blend: S(`<path d="M4 17h16" stroke-width="2.2"/><circle cx="4" cy="17" r="1.7" ${F}/><circle cx="12" cy="17" r="1.7" ${F}/><circle cx="20" cy="17" r="1.7" ${F}/><path d="M4.400 10.400C8 5 15 4.600 19 9.200M19.800 4.800v4.800H15"/>`),
    star: S(`<path d="${STAR}" ${F} stroke-width="1.8"/>`, 'star'),
    gift: S(`<path d="M4.6 12v7.2c0 .8.6 1.4 1.4 1.4h12c.8 0 1.4-.6 1.4-1.4V12" ${T}/><rect x="3" y="7.6" width="18" height="4.4" rx="1.2" ${T}/><path d="M12 7.6v13M12 7.4C9 7.4 6.6 6.6 6.6 4.8 6.6 2 11.4 2.6 12 7.4zM12 7.4c3 0 5.4-.8 5.4-2.6 0-2.8-4.8-2.2-5.4 2.6z"/>`),
    gear: S(`<circle cx="12" cy="12" r="5.2" ${T} stroke-width="3.4"/><path d="${teeth}" stroke-width="3.8"/>`),
    book: S(`<path d="M12 6.4C9.6 4.6 6.4 4.2 3 4.6v13.2c3.4-.4 6.6 0 9 1.8 2.4-1.8 5.6-2.2 9-1.8V4.6c-3.4-.4-6.6 0-9 1.8z" ${T}/><path d="M12 6.4v13"/>`),
    map: S(`<path d="M5 18.2h4.2l5.8-9.4 4-3.2"/><circle cx="4.8" cy="18.2" r="2.6" fill="#fff"/><circle cx="19" cy="5.6" r="2.6" fill="#fff"/><circle cx="12.2" cy="13.4" r="1.5" ${F}/>`),
    train: S(`<rect x="4.6" y="3" width="14.8" height="15.4" rx="4" ${T}/><path d="M4.6 11.6h14.8M12 3.4v8M7 21.4l1.6-2.8M17 21.4l-1.6-2.8"/><path d="M8.4 15h.02M15.6 15h.02" stroke-width="3.2"/>`),
    replay: S('<path d="M19.6 12.6a7.7 7.7 0 1 1-2.3-6.1L20 9M20.2 3.8V9h-5.2" stroke-width="2.9"/>'),
    trash: S(`<path d="M5.8 7.4l1 12c.1.9.7 1.4 1.5 1.4h7.4c.8 0 1.4-.5 1.5-1.4l1-12" ${T}/><path d="M3.6 7h16.8M9 6.6V4.4c0-.6.4-1 1-1h4c.6 0 1 .4 1 1v2.2M10.2 11v5.6M13.8 11v5.6"/>`),
    eraser: S(`<path d="M13.6 4.4l6 6c.8.8.8 2 0 2.8L13 19.8H8.6l-4.2-4.2c-.8-.8-.8-2 0-2.8l6.4-8.4c.8-.8 2-.8 2.8 0z" ${T}/><path d="M8.2 8.6l7.6 7.8M7 19.8h13.4"/>`),
    pencil: S(`<path d="M4 20l1.2-4.8L15.6 4.8c.9-.9 2.3-.9 3.2 0l.4.4c.9.9.9 2.3 0 3.2L8.8 18.8z" ${T}/><path d="M13.4 7l3.6 3.6"/>`),
    music: S(`<path d="M9 17.6V5.4l10.4-2v12"/><circle cx="6.4" cy="17.6" r="2.7" ${F}/><circle cx="16.8" cy="15.4" r="2.7" ${F}/>`),
    speed: S(`<path d="M4.4 18.2a9 9 0 1 1 15.2 0" /><path d="M12 14l4-5.4"/><circle cx="12" cy="14.2" r="1.9" ${F}/>`),
    globe: S(`<path d="M4 5.4h16c.8 0 1.4.6 1.4 1.4v8.8c0 .8-.6 1.4-1.4 1.4h-7.4L8 21v-4H4c-.8 0-1.4-.6-1.4-1.4V6.8c0-.8.6-1.4 1.4-1.4z" ${T}/><path d="M7.6 9h8.8M7.6 13h5.4"/>`),
    sparkle: S(`<path d="M10.4 3.6c.8 4.4 2.4 6 6.8 6.8-4.4.8-6 2.4-6.8 6.8-.8-4.4-2.4-6-6.8-6.8 4.4-.8 6-2.4 6.8-6.8z" ${T}/><path d="M18.6 15.6v5M16.1 18.1h5"/>`),
    spin: S(`<path d="M3.800 9.400c.7 4.200 4 7 8.200 7s7.500-2.800 8.200-7M1.800 12.800l2-3.800 3.800 2M22.200 12.800l-2-3.800-3.800 2"/>`),
    lock: S(`<rect x="4.8" y="10.6" width="14.4" height="10" rx="2.4" ${T}/><path d="M8 10.4V7.6a4 4 0 0 1 8 0v2.8M12 14.6v2.2"/>`),
    link: S('<path d="M13.4 4.4h6.2v6.2M19.2 4.8l-8 8M17.6 14v4.6c0 .6-.4 1-1 1H5.4c-.6 0-1-.4-1-1V7.4c0-.6.4-1 1-1H10"/>'),
    cone: S(`<path d="M10 4.2c.2-.8.8-1.2 2-1.2s1.8.4 2 1.2L18 19H6z" ${T}/><path d="M3.4 20.6h17.2M8.6 9.6h6.8M7.2 14.4h9.6"/>`),
    rotate: S(`<rect x="8" y="2.6" width="8" height="13" rx="2" ${T} opacity=".45"/><rect x="5" y="12" width="14.6" height="9" rx="2" ${T}/><path d="M3 9.4C3 6 4.6 4 7 3.2" stroke-width="2"/>`),
    coin: `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.4" fill="#d98510"/><circle cx="12" cy="11.4" r="9.8" fill="#ffc62e"/><circle cx="12" cy="11.6" r="7.2" fill="none" stroke="#e89a12" stroke-width="1.6"/><g fill="#a85a08"><ellipse cx="12" cy="14.3" rx="3.5" ry="2.8"/><ellipse cx="7.5" cy="11.2" rx="1.3" ry="1.8" transform="rotate(-24 7.5 11.2)"/><ellipse cx="10.3" cy="8.6" rx="1.35" ry="1.95" transform="rotate(-7 10.3 8.6)"/><ellipse cx="13.7" cy="8.6" rx="1.35" ry="1.95" transform="rotate(7 13.7 8.6)"/><ellipse cx="16.5" cy="11.2" rx="1.3" ry="1.8" transform="rotate(24 16.5 11.2)"/></g></svg>`,
    // 톡톡 누르는 손 (집게손가락 끝 = 그림의 (30, 8))
    hand: `<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M22 16c0-11 16-11 16 0v34c2-5 13-5 14 2 3-5 13-4 14 3 4-4 13-2 13 5v20c0 20-10 32-28 32-15 0-22-7-29-19L9 70c-5-9 6-16 12-9l1 1z" fill="#1a1c24" stroke="#1a1c24" stroke-width="11" stroke-linejoin="round"/><path d="M22 16c0-11 16-11 16 0v34c2-5 13-5 14 2 3-5 13-4 14 3 4-4 13-2 13 5v20c0 20-10 32-28 32-15 0-22-7-29-19L9 70c-5-9 6-16 12-9l1 1z" fill="#fffdf6" stroke="#fffdf6" stroke-width="2" stroke-linejoin="round"/><path d="M38 50v17M52 53v14M66 56v11" fill="none" stroke="#cdbb9d" stroke-width="4" stroke-linecap="round"/><path d="M26 13.500c1.500-2.600 6.500-2.600 8 0v7c-2.400 1.400-5.600 1.400-8 0z" fill="#ffc9b8"/></svg>`,
    arrowUp: `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8L90 52H67v34c0 4-3 7-7 7H40c-4 0-7-3-7-7V52H10z" fill="#1a1c24" stroke="#1a1c24" stroke-width="14" stroke-linejoin="round"/><path d="M50 8L90 52H67v34c0 4-3 7-7 7H40c-4 0-7-3-7-7V52H10z" fill="#ffc629" stroke="#fff" stroke-width="6" stroke-linejoin="round"/></svg>`,
  };
})();
window.ICON = ICON;
document.querySelectorAll('[data-icon]').forEach(e => { e.innerHTML = ICON[e.dataset.icon] || ''; });

/** 별 세 개 (받은 만큼 금색) */
const starsHTML = (n, of = 3) => Array.from({ length: of }, (_, k) => `<i class="${k < n ? 'on' : ''}">${ICON.star}</i>`).join('');

/* ---------- 타이틀 네온 간판 ----------
   글자를 하나씩 놓아서 글꼴이 늦게 와도 자리가 흐트러지지 않습니다. */
function logoSVG() {
  // [글자, x, y, 크기, 색]
  const row = (str, cx, y, size, adv, cols) => { const w = [...str].reduce((n, c) => n + (c === "'" ? .42 : c === ' ' ? .5 : 1) * adv, 0); let x = cx - w / 2, k = 0; return [...str].map(c => { const a = (c === "'" ? .42 : c === ' ' ? .5 : 1) * adv; x += a; if (c === ' ') return null; return [c, x - a / 2, y, size, cols[k++ % cols.length]]; }).filter(Boolean); };
  const top = row("MOMO'S", 500, 126, 74, 64, ['#ff9430']);
  const big = [...row('ABC', 264, 264, 150, 126, ['#ff4a40', '#ffc92e', '#22a4ff']), ...row('WALK', 694, 264, 122, 108, ['#ff6fb0'])];
  const text = (l, cls) => l.map(([c, x, y, s]) => `<text x="${x.toFixed(1)}" y="${y}" font-size="${s}" class="${cls}">${c}</text>`).join('');
  const tube = (l, k) => l.map(([c, x, y, s, col], i) => `<g class="nl${k}${i}" style="--n:${col}"><text x="${x.toFixed(1)}" y="${y}" font-size="${s}" class="g1">${c}</text><text x="${x.toFixed(1)}" y="${y}" font-size="${s}" class="g2">${c}</text><text x="${x.toFixed(1)}" y="${y}" font-size="${s}" class="g3">${c}</text><text x="${x.toFixed(1)}" y="${y}" font-size="${s}" class="g4">${c}</text></g>`).join('');
  const bulbs = (cls, off) => `<rect x="33" y="33" width="934" height="272" rx="34" fill="none" class="${cls}" pathLength="96" stroke-dasharray="0 2" stroke-dashoffset="${off}"/>`;
  const star = (x, y, s, r, c) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" fill="none" stroke="${c}" stroke-linejoin="round"><path d="M0-10l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L0 5.1l-5.9 3.1 1.2-6.6L-9.5-3l6.6-.9z" stroke-width="4.5" opacity=".28"/><path d="M0-10l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L0 5.1l-5.9 3.1 1.2-6.6L-9.5-3l6.6-.9z" stroke-width="1.5"/></g>`;
  return `<svg class="logo" viewBox="0 0 1000 452" role="img" aria-label="Momo's ABC Walk, 모모의 뉴욕 ABC 산책">
<defs>
<linearGradient id="lg-board" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2f55"/><stop offset=".55" stop-color="#1b1e3a"/><stop offset="1" stop-color="#141629"/></linearGradient>
<linearGradient id="lg-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset=".5" stop-color="#f0aa2c"/><stop offset="1" stop-color="#b8701a"/></linearGradient>
<linearGradient id="lg-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e84b3c"/><stop offset="1" stop-color="#b52b2a"/></linearGradient>
<radialGradient id="lg-box" cx=".5" cy=".4" r=".75"><stop offset="0" stop-color="#fffef4"/><stop offset=".6" stop-color="#fff3cf"/><stop offset="1" stop-color="#ffdf9a"/></radialGradient>
</defs>
<path d="M70 300H930L974 432c3 9-3 16-12 16H38c-9 0-15-7-12-16z" fill="#6b1620"/>
<path d="M74 290H926L968 421c3 9-3 16-12 16H44c-9 0-15-7-12-16z" fill="url(#lg-red)"/>
<path d="M92 316H908L938 409c2 6-1 10-7 10H69c-6 0-9-4-7-10z" fill="url(#lg-box)"/>
<path d="M80 353H920M69 388H931" stroke="#d8b878" stroke-width="2.5" opacity=".7"/>
<text x="500" y="397" font-size="62" class="kr">모모의 뉴욕 <tspan class="kr-red">ABC</tspan> 산책</text>
<rect x="8" y="10" width="984" height="318" rx="56" fill="#6b3c10"/>
<rect x="8" y="6" width="984" height="314" rx="56" fill="url(#lg-gold)"/>
<rect x="19" y="17" width="962" height="304" rx="46" fill="#c9372f"/>
<rect x="19" y="17" width="962" height="292" rx="46" fill="#e0493c"/>
<rect x="50" y="50" width="900" height="238" rx="24" fill="#0e1022"/>
<rect x="54" y="55" width="892" height="230" rx="21" fill="url(#lg-board)"/>
${bulbs('bulb-glow', 0)}${bulbs('bulb a', 0)}${bulbs('bulb b', 1)}
${star(112, 100, 2.5, -12, '#6cf2e0')}${star(190, 112, 1.5, 10, '#ffd23f')}${star(888, 100, 2.5, 12, '#6cf2e0')}${star(810, 112, 1.5, -10, '#ffd23f')}
<g class="neon">${tube(top, 't')}${tube(big, 'b')}</g>
</svg>`;
}

/** 옆모습 지하철 (노선 카드의 진행 표시) */
const trainSVG = () => `<svg class="mini-train" viewBox="0 0 64 34" aria-hidden="true"><rect x="2" y="3" width="60" height="24" rx="8" fill="#e9edf2" stroke="#15171d" stroke-width="2.6"/><path d="M3.4 17.5h57.2V20H3.4z" fill="var(--c)"/><path d="M47 7.6h5.6c3.6 0 5.6 2 6 5.6H47z" fill="#2b3550"/><rect x="8" y="7.6" width="9" height="6.6" rx="2" fill="#2b3550"/><rect x="20.5" y="7.6" width="9" height="6.6" rx="2" fill="#2b3550"/><rect x="33" y="7.6" width="9" height="6.6" rx="2" fill="#2b3550"/><circle cx="58" cy="22.6" r="1.8" fill="#ffd23f"/><circle cx="15" cy="28" r="4" fill="#15171d"/><circle cx="24" cy="28" r="4" fill="#15171d"/><circle cx="42" cy="28" r="4" fill="#15171d"/><circle cx="51" cy="28" r="4" fill="#15171d"/></svg>`;

/* ---------- 3D 가 준비되기 전에 보이는 노을 진 뉴욕 하늘선 ---------- */
function skylineSVG() {
  let h = 20260; const r = () => { h = (h * 16807) % 2147483647; return h / 2147483647; };
  const layer = (base, min, max, fill, win, wmin, wmax) => {
    let s = '', x = -20;
    while (x < 1620) {
      const w = wmin + r() * (wmax - wmin), H = min + r() * (max - min), y = base - H, t = r();
      s += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${(w + 1).toFixed(0)}" height="${(H + 400).toFixed(0)}" fill="${fill}"/>`;
      if (t < .2) s += `<path d="M${x + w * .2} ${y}l0-${H * .08}h${w * .6}v${H * .08}zM${x + w / 2 - 2} ${y - H * .08}v-${H * .22}h4v${H * .22}z" fill="${fill}"/>`; // 계단식 첨탑
      else if (t < .42) s += `<path d="M${x + w * .3} ${y}v-16h3v16zm${w * .3} 0v-16h3v16zM${x + w * .24} ${y - 14}v-26l${w * .22}-14 ${w * .22} 14v26z" fill="${fill}"/>`; // 물탱크
      if (win) for (let yy = y + 16; yy < base + 60; yy += 24) for (let xx = x + 12; xx < x + w - 14; xx += 20) if (r() < .5) s += `<rect x="${xx.toFixed(0)}" y="${yy.toFixed(0)}" width="9" height="13" rx="1.5" fill="${win}" opacity="${(.35 + r() * .6).toFixed(2)}"/>`;
      x += w;
    }
    return s;
  };
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3f8f"/><stop offset=".38" stop-color="#9a6bb5"/><stop offset=".62" stop-color="#ff9f86"/><stop offset=".8" stop-color="#ffd49a"/></linearGradient><radialGradient id="ss"><stop offset="0" stop-color="#fff3c4"/><stop offset=".35" stop-color="#ffdf9a" stop-opacity=".8"/><stop offset="1" stop-color="#ffbf8a" stop-opacity="0"/></radialGradient></defs>
<rect width="1600" height="900" fill="url(#sk)"/><circle cx="430" cy="560" r="300" fill="url(#ss)"/>
<g opacity=".9">${layer(640, 60, 270, '#c77f9d', '', 60, 120)}</g>${layer(720, 60, 260, '#7d5590', '#ffd98a', 80, 150)}${layer(830, 40, 210, '#3d3266', '#ffcf6b', 110, 210)}
<rect y="838" width="1600" height="62" fill="#2a2450"/><path d="M0 838H1600" stroke="#6a5a9c" stroke-width="5"/></svg>`;
}
