/* =========================================================
   음성 대사표 (게임과 Qwen3-TTS 생성 스크립트가 함께 사용)
   - 녹음 파일: assets/audio/<en|ko>/<종류>/<id>.mp3
   - tools/make_voices.bat 로 생성 → assets/audio/manifest.json 갱신
   ========================================================= */

const VOICE_STYLE = {
  en: 'A warm, gentle young female kindergarten teacher with a clear American English accent. She speaks slowly and very clearly, with a bright, cheerful and encouraging tone, like reading a picture book to a five-year-old.',
  ko: 'A warm, gentle young Korean female kindergarten teacher speaking standard Seoul Korean. She speaks slowly and clearly with a bright, affectionate and encouraging tone, like reading a picture book to a five-year-old.',
  npc: 'A cheerful, friendly cartoon animal character with a clear American English accent, greeting a small child on a New York street. Playful, bright and warm, speaking slowly and clearly.',
  phonics: 'A warm, gentle young female kindergarten teacher with a clear American English accent, demonstrating a single phonics sound for a child: short, crisp and clear, with no extra words.',
};

// 한국어로 읽는 알파벳 이름 (조사 계산용)
const KO_LETTER = { a: '에이', b: '비', c: '씨', d: '디', e: '이', f: '에프', g: '지', h: '에이치', i: '아이', j: '제이', k: '케이', l: '엘', m: '엠', n: '엔', o: '오', p: '피', q: '큐', r: '알', s: '에스', t: '티', u: '유', v: '브이', w: '더블유', x: '엑스', y: '와이', z: '제트' };
function josa(word, withBatchim, without) {
  const c = word.charCodeAt(word.length - 1) - 0xAC00;
  if (c < 0 || c > 11171) return without;
  const jong = c % 28;
  if (withBatchim === '으로') return (jong === 0 || jong === 8) ? '로' : '으로';
  return jong === 0 ? without : withBatchim;
}

// 고정 대사: id → [영어, 한국어]
const SAY = {
  start: ["Let's explore New York!", '모모랑 뉴욕 골목을 탐험하자!'],
  hello: ['Hello, I am Momo!', '안녕, 나는 고양이 모모야!'],
  tapPics: ['Find the words!', '골목에서 단어를 찾아봐!'],
  collect: ["Let's collect the sounds!", '소리를 모아 보자!'],
  openGift: ['Great! Open the gift!', '잘했어! 이제 선물 상자를 열어 보자!'],
  needAll: ['Find all the words first!', '단어를 모두 모아야 선물 상자가 열려요.'],
  great: ['Great!', '잘했어!'],
  yes: ['Yes!', '맞았어!'],
  goodJob: ['Good job!', '참 잘했어!'],
  super: ['Super!', '최고야!'],
  tryAgain: ['Try again!', '다시 한번 해 볼까?'],
  findPic: ['Listen and find the picture!', '잘 듣고 알맞은 그림을 찾아봐!'],
  spellIt: ['Spell the word!', '소리를 듣고 글자를 차례로 눌러 봐!'],
  didIt: ['You did it!', '해냈어!'],
  greatSpelling: ['Great spelling!', '철자 박사구나!'],
  wonderful: ['Wonderful!', '정말 멋져!'],
  beautiful: ['Beautiful!', '예쁘게 잘 썼어!'],
  greatWriting: ['Great writing!', '글씨 최고!'],
  perfect: ['Perfect!', '완벽해!'],
  traceMore: ['Trace a little more!', '선을 따라 조금 더 써 볼까?'],
  resPerfect: ['Perfect! Three stars!', '완벽해! 별 세 개야!'],
  resGreat: ['Great job!', '참 잘했어!'],
  resGood: ['Good try!', '잘했어! 한 번 더 해 볼까?'],
  theEnd: ['The end! Great reading!', '끝! 정말 잘 읽었어!'],
  magicE: ['Magic e!', '매직 이! 끝의 이는 소리가 안 나고, 앞의 모음이 자기 이름을 말해요.'],
  digraph: ['Two letters, one sound!', '두 글자가 만나서 한 소리를 내요.'],
  blend: ['Blend the sounds together!', '두 소리를 빠르게 이어서 읽어요.'],
  findOnWalk: ['Find it on your walk!', '산책하면서 찾아봐!'],
  crossing: ['Look both ways!', '길을 건널 땐 양쪽을 잘 봐!'],
  // 길 안내
  tapWalk: ['Tap the ground. Momo will walk!', '바닥을 톡 눌러 봐! 모모가 걸어가!'],
  tapWord: ['Tap it!', '반짝이는 걸 눌러 봐!'],
  follow: ['This way! Follow the paw prints!', '이쪽이야! 발자국을 따라가 봐!'],
  giftAgain: ['Tap the gift box again!', '선물 상자를 다시 눌러 봐!'],
  pickLine: ['Pick a street!', '어느 거리로 갈까? 하나 눌러 봐!'],
  pickStop: ['Pick a stop!', '어느 역으로 갈까? 반짝이는 역을 눌러 봐!'],
  keepGoing: ['Keep walking?', '산책을 더 할까?'],
  // 퀴즈 도움말
  stayOnLine: ['Stay on the line!', '선을 따라 천천히 써 봐!'],
  silent: ['Shh! This letter is quiet.', '쉿! 이 글자는 소리가 안 나.'],
  whichSound: ['Which letters make this sound?', '이 소리는 어떤 글자일까?'],
  // 거리에서 만나는 이웃들의 인사
  npc1: ['Hi, Momo!', '안녕, 모모!'],
  npc2: ['Nice to meet you!', '만나서 반가워!'],
  npc3: ['Welcome to New York!', '뉴욕에 온 걸 환영해!'],
  npc4: ['I like your scarf!', '목도리가 참 예쁘다!'],
  npc5: ['Have a great day!', '좋은 하루 보내!'],
  npc6: ['How are you today?', '오늘 기분이 어때?'],
};

// 글자별 대사 (퀴즈/따라 쓰기)
function voiceText(key) {
  if (SAY[key]) return SAY[key];
  const [kind, L] = key.split('_');
  const U = L ? L.toUpperCase() : '';
  const k = L ? KO_LETTER[L] : '';
  if (kind === 'qFirst') return [`Which one starts with the letter ${U}?`, `${k}${josa(k, '으로', '로')} 시작하는 그림은 뭘까?`];
  if (kind === 'qHas') return [`Which one has the letter ${U}?`, `${k}${josa(k, '이', '가')} 들어 있는 그림은 뭘까?`];
  if (kind === 'traceU') return [`Let's write capital ${U}.`, `대문자 ${k}${josa(k, '을', '를')} 따라 써 볼까?`];
  if (kind === 'traceL') return [`Let's write small ${L}.`, `소문자 ${k}${josa(k, '을', '를')} 따라 써 볼까?`];
  return [key, ''];
}
function letterSayKeys() {
  const keys = [];
  'abcdefghijklmnopqrstuvwxyz'.split('').forEach(L => keys.push('qFirst_' + L, 'traceU_' + L, 'traceL_' + L));
  keys.push('qHas_x');
  return keys;
}

/** 동화 낱말 가운데 WORDS 에 없는 것: 소문자, 앞뒤 문장부호 제거 */
function storyTokens() {
  const s = new Set();
  STORIES.forEach(st => st.pages.forEach(pg => pg[0].split(/\s+/).forEach(tok => { const id = tok.replace(/[^A-Za-z'-]/g, '').toLowerCase(); if (id && !WORDS[id]) s.add(id); })));
  return [...s];
}

/** 생성할 전체 목록: [{path, text, lang, style}] */
function voiceJobs() {
  const jobs = [];
  const add = (path, text, lang, style) => { if (text) jobs.push({ path, text, lang, style: style || lang }); };
  // 단어 (영어 + 한국어 뜻)
  Object.values(WORDS).forEach(w => {
    add(`en/word/${w.id}`, w.word.replace(/-/g, ' '), 'en');
    add(`ko/word/${w.id}`, w.ko, 'ko');
  });
  // 알파벳 이름
  'abcdefghijklmnopqrstuvwxyz'.split('').forEach(L => add(`en/letter/${L}`, `${L.toUpperCase()}.`, 'en'));
  // 파닉스 소리
  Object.entries(SOUND).forEach(([k, txt]) => add(`en/snd/${k}`, txt, 'en', 'phonics'));
  [...RIMES, ...BLENDS].forEach(k => add(`en/snd/${k}`, k, 'en', 'phonics'));
  // 동화에서 누르는 낱말 중 단어장에 없는 것 (단어장에 있으면 en/word 를 씀)
  storyTokens().forEach(t => add(`en/tok/${t}`, t, 'en'));
  // 동화
  STORIES.forEach(st => st.pages.forEach((pg, i) => {
    add(`en/story/${st.id}_${i + 1}`, pg[0], 'en');
    add(`ko/story/${st.id}_${i + 1}`, pg[1], 'ko');
  }));
  // 대사
  [...Object.keys(SAY), ...letterSayKeys()].forEach(key => {
    const [en, ko] = voiceText(key);
    add(`en/say/${key}`, en, 'en', /^npc/.test(key) ? 'npc' : 'en');
    add(`ko/say/${key}`, ko, 'ko');
  });
  return jobs;
}
