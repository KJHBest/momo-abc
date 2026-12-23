/* =========================================================
   sw: 한 번 열어 본 뒤에는 인터넷이 없어도 켜지게 하는 저장소 관리
   - 화면·코드(html·css·js·json): 언제나 인터넷에서 먼저. 안 되면 저장해 둔 것
   - 목소리·글꼴·그림·three.js: 저장해 둔 것 먼저 (파일마다 내용 지문이 붙어서 바뀐 파일은 새로 받음)
   - 파일 목록과 지문은 sw-files.js 에 있고 tools/stamp.py 가 만듭니다. 올리기 전에 한 번 실행하세요.
   - 옛 코드와 새 코드가 섞이지 않게:
     · 코드는 지문이 모두 맞을 때만 한꺼번에 저장 (하나라도 다르면 저장하지 않고 다음에 다시)
     · 인터넷에서 연 화면이 저장본과 다른 버전이면 그 화면에는 저장본을 섞어 주지 않음
     · 저장본으로 연 화면은 끝까지 저장본만 씀
   ========================================================= */
importScripts('sw-files.js');
const { v: V, code: CODE, media: MEDIA } = self.MOMO_FILES;
const ROOT = new URL('./', self.location).href, APP = 'momo-app-' + V, MED = 'momo-media', STATE = 'momo-state';
const rel = (url) => { const u = url.split(/[?#]/)[0]; return u.startsWith(ROOT) ? decodeURIComponent(u.slice(ROOT.length)) || 'index.html' : null; };
const key = (p) => ROOT + encodeURI(p), mkey = (p) => key(p) + '?h=' + MEDIA[p];

/** 내용 지문 (tools/stamp.py 와 같은 계산: 글 파일은 줄바꿈을 \n 으로 맞춘 SHA-256 앞 12자리) */
async function hash(p, buf) {
  if (/\.(html|css|js|json|webmanifest|txt)$/.test(p)) { const a = new Uint8Array(buf), o = new Uint8Array(a.length); let n = 0; for (let i = 0; i < a.length; i++) if (!(a[i] === 13 && a[i + 1] === 10)) o[n++] = a[i]; buf = o.subarray(0, n); }
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', buf))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
}
async function each(list, n, fn) { const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); }

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(APP);
  try {
    await each(Object.keys(CODE), 6, async p => {
      const r = await fetch(key(p), { cache: 'no-cache' }); if (!r.ok) throw new Error(p + ' ' + r.status);
      if (await hash(p, await r.clone().arrayBuffer()) !== CODE[p]) throw new Error('version mismatch: ' + p);
      await c.put(key(p), r);
    });
    // 첫 화면에 꼭 있어야 하는 큰 파일
    await each(Object.keys(MEDIA).filter(p => /^(vendor|icons|assets\/(ui|fonts))\//.test(p)), 4, p => getMedia(p));
  } catch (err) { await caches.delete(APP); throw err; }
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('momo-app-') && k !== APP) await caches.delete(k);
  const m = await caches.open(MED), keep = new Set(Object.keys(MEDIA).map(mkey)); // 바뀌거나 없어진 파일 버리기
  for (const r of await m.keys()) if (!keep.has(r.url)) await m.delete(r);
  await self.clients.claim();
})()));

/** 바뀌지 않는 큰 파일: 저장본 먼저 */
async function getMedia(p, id) {
  const m = await caches.open(MED), hit = await m.match(mkey(p)), mode = id ? await getMode(id) : '';
  if (mode.startsWith('net:') && mode !== 'net:' + V) { // 화면이 이 목록보다 새 버전: 새 파일을 받아 줌 (three.js 만은 옛것으로 대신하지 않음)
    try { const r = await fetch(key(p), { cache: 'no-cache' }); if (r.ok) return r; } catch (err) { if (!hit || p.startsWith('vendor/')) throw err; }
  }
  if (hit) return hit;
  let r = await fetch(key(p), { cache: 'no-cache' });
  if (r.status === 200 && await hash(p, await r.clone().arrayBuffer()) === MEDIA[p]) await m.put(mkey(p), r.clone()); // 목록보다 새 파일이면 저장하지 않고 그대로 전달
  return r;
}

/* 화면(탭)마다 어느 버전으로 열렸는지: 'net:버전' = 인터넷, 'app' = 저장본 */
const seen = new Map();
async function setMode(id, mode) { if (!id) return; seen.set(id, mode); const c = await caches.open(STATE); for (const r of (await c.keys()).slice(0, -20)) await c.delete(r); await c.put(ROOT + '__tab/' + id, new Response(mode)); }
async function getMode(id) { if (!id) return ''; if (!seen.has(id)) { const r = await (await caches.open(STATE)).match(ROOT + '__tab/' + id); seen.set(id, r ? await r.text() : ''); } return seen.get(id); }
const slow = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('slow')), ms); p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); }); });

async function openPage(e) {
  const saved = await (await caches.open(APP)).match(key('index.html'));
  try {
    const net = fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }), r = await (saved ? slow(net, 6000) : net);
    if (!r.ok && saved) throw new Error(r.status);
    const ver = ((await r.clone().text()).match(/name="app-version" content="([^"]*)"/) || [])[1] || '?';
    await setMode(e.resultingClientId, 'net:' + ver); return r;
  } catch (err) { if (!saved) throw err; await setMode(e.resultingClientId, 'app'); return saved; }
}
async function getCode(e, p) {
  const mode = await getMode(e.clientId), saved = () => caches.open(APP).then(c => c.match(key(p)));
  if (mode === 'app') { const s = await saved(); if (s) return s; }
  const same = mode === 'net:' + V || !mode; // 저장본과 같은 버전일 때만 저장본으로 대신할 수 있음
  try { const net = fetch(key(p), { cache: 'no-cache' }), r = await (same ? slow(net, 8000) : net); if (r.ok || !same) return r; return await saved() || r; }
  catch (err) { const s = same && await saved(); if (s) return s; throw err; }
}

self.addEventListener('fetch', e => {
  const q = e.request, p = q.method === 'GET' ? rel(q.url) : null; if (p === null || q.headers.has('range')) return;
  if (q.mode === 'navigate') { if (p === 'index.html') e.respondWith(openPage(e)); return; }
  if (p in CODE) e.respondWith(getCode(e, p)); else if (p in MEDIA) e.respondWith(getMedia(p, e.clientId));
});

/** 목소리 파일을 조금씩 미리 저장 (게임이 켜지고 20초 뒤에 부탁받음) */
self.addEventListener('message', e => {
  if (e.data !== 'warm') return;
  e.waitUntil((async () => { let bad = 0; await each(Object.keys(MEDIA), 2, async p => { if (bad > 3) return; try { await getMedia(p); } catch (x) { bad++; } }); })());
});
