/* =========================================================
   모모의 ABC 산책 — 콘텐츠 데이터
   - 이미지가 없으면 이모지로 대신 보여줍니다.
   - 이미지 파일명 = assets/<종류>/<id>.png  (CONFIG.imgExt 로 확장자 변경)
   ========================================================= */

const CONFIG = {
  base: 'assets/',
  imgExt: 'png',          // 이미지를 webp 로 변환했다면 'webp'
  catAutoCutout: true,    // 고양이 이미지의 흰 배경을 자동으로 투명하게
};

/* ---------- 그림체 (ComfyUI / Qwen-Image 2512 프롬프트) ---------- */
const STYLE = {
  cat: 'Momo, a small round chubby orange tabby kitten with soft darker orange stripes, big round sparkling green eyes, cream white muzzle, chest and paws, small pink nose, short stubby legs, a long fluffy curled tail, wearing a small light blue scarf',
  book: "children's picture book illustration, soft watercolor and colored pencil texture, warm pastel colors, gentle rounded shapes, thin soft brown outlines, cozy, cute and friendly, storybook style",
  object: 'single subject centered, simple composition, generous empty margin around it, plain pure white background, no shadow on background',
  noText: 'no text, no letters, no words, no watermark',
  negative: 'text, letters, words, watermark, signature, logo, photo, photorealistic, 3d render, dark, scary, gloomy, blurry, cropped, cut off, frame, border, extra limbs, deformed',
};

/* ---------- 배경 (biome) ---------- */
const BIOMES = {
  meadow: { ko: '들판', sky: ['#a9dcff', '#eaf7ff'], hill: ['#b9e59a', '#94d06f'], ground: '#86c95f', deco: ['🌼', '🌳', '🌷', '🌿', '🌳', '🌼'],
    prompt: 'a sunny green meadow with gentle rolling hills, scattered wildflowers, a few round fluffy trees, soft white clouds in a blue sky' },
  forest: { ko: '숲', sky: ['#c6ead0', '#f1fbef'], hill: ['#8fcf86', '#6db467'], ground: '#5fa458', deco: ['🌲', '🍄', '🌳', '🌲', '🌿', '🍄'],
    prompt: 'a friendly bright forest clearing with tall pine trees, mushrooms, ferns and soft sunbeams' },
  beach: { ko: '바닷가', sky: ['#8fd6ff', '#e6f8ff'], hill: ['#7fd0f0', '#5bbfe6'], ground: '#f2d993', deco: ['🌴', '🐚', '⛱️', '🌴', '🦀', '🐚'],
    prompt: 'a bright sandy beach with calm turquoise sea, palm trees, seashells and a small sailboat far away' },
  farm: { ko: '농장', sky: ['#b5e1ff', '#f3fbff'], hill: ['#cfe79a', '#a9d46c'], ground: '#9bcb5e', deco: ['🌻', '🌾', '🏡', '🌳', '🌻', '🌾'],
    prompt: 'a cozy countryside farm with a red barn, wooden fences, round haystacks and a sunflower field' },
  town: { ko: '마을', sky: ['#bfe3ff', '#f5fbff'], hill: ['#d8e8c8', '#b9d6a6'], ground: '#d9c7a4', deco: ['🏠', '🌳', '🏡', '🏪', '🌳', '🏠'],
    prompt: 'a cute small town street with colorful little houses, a bakery, round trees and a cobblestone path' },
  garden: { ko: '꽃정원', sky: ['#ffd9ec', '#fff5fb'], hill: ['#bfe6a8', '#9fd685'], ground: '#8fcc72', deco: ['🌸', '🌹', '🪴', '🌷', '🦋', '🌸'],
    prompt: 'a magical flower garden with rose arches, tulips, butterflies and a little stone path' },
  snow: { ko: '눈마을', sky: ['#cfe6ff', '#f7fbff'], hill: ['#ffffff', '#e6f0fb'], ground: '#f4f8ff', deco: ['⛄', '🌲', '❄️', '🌲', '⛄', '❄️'],
    prompt: 'a soft snowy winter landscape with snowy pine trees, a snowman and gentle snowfall' },
  night: { ko: '밤하늘', sky: ['#28366e', '#5b70b5'], hill: ['#3f6c66', '#2f5752'], ground: '#3f6b55', deco: ['🌳', '🍄', '🌙', '🌳', '✨', '🍄'], dark: true,
    prompt: 'a calm starry night meadow with a big friendly moon, fireflies and gentle dark blue hills' },
};
const BIOME_ORDER = ['meadow', 'farm', 'forest', 'beach', 'garden', 'town', 'snow', 'night'];

/* ---------- 소리 (TTS 근사값; 녹음 mp3 가 있으면 assets/audio/phonics/<key>.mp3 사용) ---------- */
const SOUND = {
  a: 'ah', b: 'buh', c: 'kuh', d: 'duh', e: 'eh', f: 'fuh', g: 'guh', h: 'huh', i: 'ih', j: 'juh',
  k: 'kuh', l: 'luh', m: 'muh', n: 'nuh', o: 'aw', p: 'puh', q: 'kwuh', r: 'ruh', s: 'suh', t: 'tuh',
  u: 'uh', v: 'vuh', w: 'wuh', x: 'ks', y: 'yuh', z: 'zuh',
  sh: 'shh', ch: 'chuh', th: 'thuh', wh: 'wuh', ck: 'kuh', ng: 'ng', ph: 'fuh', qu: 'kwuh', dge: 'juh', tch: 'chuh',
  ss: 'suh', ll: 'luh', ff: 'fuh', zz: 'zuh',
  ee: 'ee', ea: 'ee', ai: 'ay', ay: 'ay', oa: 'oh', ow: 'oh', oo: 'ooh', igh: 'eye',
  ar: 'ar', or: 'or', er: 'er', ir: 'er', ur: 'er', air: 'air', yoo: 'you', ou: 'ow',
};
// 단어 가족(-at)과 자음 이어 읽기(st)도 통째로 녹음해 둔 소리가 있음 (en/snd/at, en/snd/st …)
const RIMES = ['at', 'an', 'ap', 'ag', 'en', 'et', 'ed', 'ig', 'in', 'it', 'ip', 'og', 'op', 'ot', 'ug', 'un'];
const BLENDS = ['bl', 'cl', 'fl', 'pl', 'sl', 'br', 'cr', 'dr', 'fr', 'gr', 'tr', 'st', 'sn', 'sp', 'sw'];
const LETTER_NAME = {
  a: 'ay', b: 'bee', c: 'see', d: 'dee', e: 'ee', f: 'eff', g: 'jee', h: 'aitch', i: 'eye', j: 'jay',
  k: 'kay', l: 'el', m: 'em', n: 'en', o: 'oh', p: 'pee', q: 'cue', r: 'ar', s: 'ess', t: 'tee',
  u: 'you', v: 'vee', w: 'double you', x: 'ex', y: 'why', z: 'zee',
};
// 자동 분해 순서(긴 것부터)
const GRAPHEMES = ['igh', 'dge', 'tch', 'sh', 'ch', 'th', 'wh', 'ck', 'ng', 'ph', 'qu', 'ee', 'ea', 'ai', 'ay', 'oa', 'ow', 'oo', 'ar', 'or', 'er', 'ir', 'ur', 'ss', 'll', 'ff', 'zz'];

/* ---------- 단어 사전 ----------
   W(id, 한국어, 이모지, [그림 프롬프트 주제], [소리 조각], [표기])
   소리 조각: 공백 구분. 'a=ay' 는 a 를 'ay' 소리로, 'e=' 는 소리 안 나는 글자.          */
const WORDS = {};
function W(id, ko, emoji, prompt, g, word) {
  WORDS[id] = { id, word: word || id, ko, emoji, prompt: prompt || null, g: g || null };
}

// ── Alphabet
W('apple', '사과', '🍎'); W('ant', '개미', '🐜', 'a cute little red ant'); W('alligator', '악어', '🐊', 'a friendly smiling green alligator'); W('astronaut', '우주비행사', '🧑‍🚀', 'a cute child astronaut in a white space suit');
W('bear', '곰', '🐻', 'a cuddly brown bear'); W('banana', '바나나', '🍌'); W('bus', '버스', '🚌', 'a cute yellow bus'); W('balloon', '풍선', '🎈', 'a shiny red balloon with a string');
W('cat', '고양이', '🐱', 'a cute gray kitten sitting'); W('car', '자동차', '🚗', 'a cute little red car'); W('cake', '케이크', '🍰', 'a strawberry birthday cake', 'c a=ay k e='); W('cow', '소', '🐄', 'a friendly black and white cow');
W('dog', '개', '🐶', 'a happy brown puppy dog'); W('duck', '오리', '🦆', 'a cute yellow duck'); W('drum', '북', '🥁', 'a red toy drum with two drumsticks'); W('door', '문', '🚪', 'a round-top wooden door with a brass knob');
W('egg', '달걀', '🥚', 'a white egg'); W('elephant', '코끼리', '🐘', 'a cute gray baby elephant'); W('elf', '요정', '🧝', 'a tiny friendly elf with pointy ears and a green hat'); W('envelope', '봉투', '✉️', 'a sealed letter envelope with a heart sticker');
W('fish', '물고기', '🐟', 'a cute orange fish'); W('frog', '개구리', '🐸', 'a cute green frog'); W('fox', '여우', '🦊', 'a cute orange fox'); W('feather', '깃털', '🪶', 'a soft colorful feather');
W('goat', '염소', '🐐', 'a cute white goat'); W('gift', '선물', '🎁', 'a wrapped gift box with a big ribbon bow'); W('grapes', '포도', '🍇', 'a bunch of purple grapes', 'g r a=ay p e= s'); W('guitar', '기타', '🎸', 'a wooden acoustic guitar');
W('hat', '모자', '🎩', 'a red hat with a little flower'); W('horse', '말', '🐴', 'a friendly brown horse'); W('house', '집', '🏠', 'a cozy little house with a red roof'); W('hen', '암탉', '🐔', 'a plump red hen');
W('igloo', '이글루', '🛖', 'a round snow igloo'); W('insect', '곤충', '🐞', 'a cute ladybug insect'); W('iguana', '이구아나', '🦎', 'a friendly green iguana'); W('ink', '잉크', '🖋️', 'a glass bottle of blue ink with a feather pen');
W('jellyfish', '해파리', '🪼', 'a cute pink jellyfish'); W('juice', '주스', '🧃', 'a glass of orange juice with a straw'); W('jar', '병', '🫙', 'a glass jar of strawberry jam'); W('jet', '제트기', '✈️', 'a small cute jet airplane');
W('kite', '연', '🪁', 'a colorful diamond kite with a ribbon tail', 'k i=igh t e='); W('key', '열쇠', '🔑', 'a golden old-fashioned key'); W('kangaroo', '캥거루', '🦘', 'a kangaroo with a baby in its pouch'); W('koala', '코알라', '🐨', 'a cute koala hugging a branch');
W('lion', '사자', '🦁', 'a friendly lion with a fluffy mane'); W('lemon', '레몬', '🍋', 'a yellow lemon with a leaf'); W('leaf', '나뭇잎', '🍃', 'a single green leaf'); W('log', '통나무', '🪵', 'a wooden log');
W('moon', '달', '🌙', 'a smiling crescent moon'); W('monkey', '원숭이', '🐒', 'a playful little monkey'); W('milk', '우유', '🥛', 'a glass of milk'); W('mouse', '생쥐', '🐭', 'a tiny gray mouse with big ears');
W('nest', '둥지', '🪺', 'a bird nest with three blue eggs'); W('nose', '코', '👃', 'a cute cartoon nose', 'n o=oa s=z e='); W('nut', '견과', '🥜', 'a brown acorn nut'); W('net', '그물', '🥅', 'a butterfly net');
W('octopus', '문어', '🐙', 'a cute purple octopus'); W('ox', '황소', '🐂', 'a strong friendly brown ox'); W('otter', '수달', '🦦', 'a cute otter floating on its back'); W('olive', '올리브', '🫒', 'green olives on a little branch');
W('pig', '돼지', '🐷', 'a cute pink pig'); W('pizza', '피자', '🍕', 'a slice of cheese pizza'); W('panda', '판다', '🐼', 'a cute panda eating bamboo'); W('pear', '배', '🍐', 'a green pear');
W('queen', '여왕', '👸', 'a kind young queen with a golden crown'); W('quilt', '누비이불', '🛏️', 'a colorful patchwork quilt folded'); W('quarter', '동전', '🪙', 'a shiny silver coin'); W('quiet', '조용히', '🤫', 'a kitten holding a finger to its lips saying shh');
W('rabbit', '토끼', '🐰', 'a fluffy white rabbit'); W('rainbow', '무지개', '🌈', 'a rainbow with two little clouds'); W('robot', '로봇', '🤖', 'a friendly round toy robot'); W('rose', '장미', '🌹', 'a red rose', 'r o=oa s=z e=');
W('sun', '해', '☀️', 'a smiling yellow sun'); W('snake', '뱀', '🐍', 'a friendly green snake', 's n a=ay k e='); W('star', '별', '⭐', 'a smiling golden star'); W('sock', '양말', '🧦', 'a striped sock');
W('tiger', '호랑이', '🐯', 'a cute baby tiger'); W('tree', '나무', '🌳', 'a round green tree'); W('tomato', '토마토', '🍅', 'a red tomato'); W('turtle', '거북', '🐢', 'a cute green turtle');
W('umbrella', '우산', '☂️', 'an open red umbrella'); W('up', '위로', '⬆️', 'a balloon floating up into the sky with a big arrow pointing up'); W('under', '아래에', '⬇️', 'a kitten hiding under a wooden table'); W('upset', '속상한', '😣', 'a little upset kitten with a pouting face');
W('van', '승합차', '🚐', 'a cute camper van'); W('violin', '바이올린', '🎻', 'a violin with a bow'); W('vase', '꽃병', '🏺', 'a vase with flowers'); W('volcano', '화산', '🌋', 'a cute small volcano puffing a little smoke');
W('watermelon', '수박', '🍉', 'a slice of watermelon'); W('worm', '지렁이', '🪱', 'a cute pink worm'); W('wolf', '늑대', '🐺', 'a friendly gray wolf'); W('web', '거미줄', '🕸️', 'a spider web with dew drops');
W('box', '상자', '📦', 'a cardboard box'); W('six', '여섯', '6️⃣', 'six colorful balls in a row'); W('taxi', '택시', '🚕', 'a yellow taxi car'); W('xray', '엑스레이', '🩻', 'an x-ray picture of a fish skeleton', null, 'x-ray');
W('yoyo', '요요', '🪀', 'a red yo-yo toy', null, 'yo-yo'); W('yak', '야크', '🐃', 'a fluffy brown yak'); W('yarn', '털실', '🧶', 'a ball of pink yarn'); W('yellow', '노란색', '💛', 'a yellow paint splash with yellow flowers');
W('zebra', '얼룩말', '🦓', 'a cute zebra'); W('zipper', '지퍼', '🤐', 'a zipper on a blue jacket'); W('zero', '영', '0️⃣', 'a big round number zero made of donut'); W('zoo', '동물원', '🦒', 'a zoo entrance gate with a giraffe peeking out');

// ── Short vowels
W('bat', '박쥐', '🦇', 'a cute little bat animal with wings open'); W('rat', '큰 쥐', '🐀', 'a cute little gray rat');
W('fan', '선풍기', '🪭', 'a small electric fan'); W('can', '깡통', '🥫', 'a tin can'); W('pan', '프라이팬', '🍳', 'a frying pan with an egg');
W('cap', '야구모자', '🧢', 'a blue baseball cap'); W('map', '지도', '🗺️', 'a treasure map'); W('nap', '낮잠', '😴', 'a kitten taking a nap on a cushion'); W('tap', '수도꼭지', '🚰', 'a water tap dripping water');
W('bag', '가방', '👜', 'a red school bag'); W('tag', '꼬리표', '🏷️', 'a price tag with a string'); W('wag', '꼬리 흔들기', '🐕', 'a happy puppy wagging its tail'); W('rag', '걸레', '🧽', 'a folded cleaning rag cloth');
W('pen', '펜', '🖊️', 'a blue pen'); W('ten', '열', '🔟', 'ten colorful balls in two rows'); W('den', '굴', '🕳️', 'a cozy animal den in a grassy hillside');
W('pet', '반려동물', '🐕', 'a child hugging a pet puppy'); W('wet', '젖은', '💦', 'a wet puppy standing in the rain'); W('vet', '수의사', '🩺', 'a kind animal doctor holding a kitten');
W('bed', '침대', '🛏️', 'a cozy bed with a pillow'); W('red', '빨간색', '🔴', 'a red paint splash with red berries'); W('fed', '먹이를 줬어요', '🥣', 'a child feeding a bowl of food to a kitten');
W('dig', '파다', '⛏️', 'a puppy digging a hole in the dirt'); W('wig', '가발', '💇', 'a curly rainbow wig'); W('fig', '무화과', '🟣', 'a purple fig fruit cut in half');
W('pin', '핀', '📌', 'a red push pin'); W('fin', '지느러미', '🦈', "a shark's fin above blue water"); W('bin', '쓰레기통', '🗑️', 'a small green trash bin'); W('win', '이기다', '🏆', 'a gold trophy cup');
W('sit', '앉다', '🪑', 'a kitten sitting on a little chair'); W('kit', '구급상자', '🧰', 'a first aid kit box'); W('hit', '치다', '⚾', 'a baseball bat hitting a baseball');
W('lip', '입술', '👄', 'a pair of smiling pink lips'); W('zip', '지퍼 잠그기', '🤐', 'a zipper being zipped up on a backpack'); W('dip', '찍어 먹기', '🥣', 'a carrot stick dipping into a bowl of sauce'); W('sip', '한 모금', '🥤', 'a cup of juice with a straw');
W('jog', '조깅', '🏃', 'a child jogging in the park'); W('fog', '안개', '🌫️', 'a foggy morning field with soft mist');
W('mop', '대걸레', '🧹', 'a mop and a bucket'); W('top', '팽이', '🪀', 'a spinning wooden top toy'); W('hop', '깡충', '🐇', 'a bunny hopping'); W('pop', '펑!', '🎈', 'a balloon popping with confetti');
W('pot', '냄비', '🍲', 'a cooking pot with soup'); W('hot', '뜨거운', '🔥', 'a steaming hot bowl of soup'); W('dot', '점', '🔵', 'colorful polka dots');
W('bug', '벌레', '🐛', 'a cute green bug'); W('mug', '머그컵', '☕', 'a mug of hot cocoa'); W('hug', '안아주기', '🤗', 'two kittens hugging'); W('rug', '깔개', '🟫', 'a round cozy rug carpet');
W('bun', '둥근 빵', '🍞', 'a soft round bread bun'); W('run', '달리다', '🏃', 'a child running fast'); W('fun', '재미', '🎉', 'children having fun with confetti and balloons');
W('cub', '새끼 곰', '🐻', 'a baby bear cub'); W('tub', '욕조', '🛁', 'a bathtub full of bubbles'); W('cup', '컵', '🥤', 'a cup'); W('pup', '강아지', '🐶', 'a tiny puppy');

// ── Digraphs
W('ship', '배', '🚢', 'a big ship on the sea'); W('shell', '조개껍데기', '🐚', 'a pink seashell'); W('shoe', '신발', '👟', 'a sneaker shoe', 'sh oe=oo');
W('chick', '병아리', '🐥', 'a fluffy yellow chick'); W('cheese', '치즈', '🧀', 'a wedge of cheese with holes', 'ch ee s=z e='); W('chair', '의자', '🪑', 'a wooden chair', 'ch air'); W('peach', '복숭아', '🍑', 'a pink peach');
W('three', '셋', '3️⃣', 'three cute ducklings in a row'); W('thumb', '엄지', '👍', 'a hand giving a thumbs up', 'th u m b='); W('bath', '목욕', '🛁', 'a puppy taking a bubble bath'); W('teeth', '이빨', '🦷', 'a big smile with white teeth');
W('whale', '고래', '🐳', 'a cute blue whale spouting water', 'wh a=ay l e='); W('wheel', '바퀴', '🛞', 'a wooden wagon wheel'); W('whisk', '거품기', '🥄', 'a kitchen whisk');
W('clock', '시계', '🕰️', 'a round alarm clock'); W('rock', '바위', '🪨', 'a gray rock');
W('ring', '반지', '💍', 'a gold ring with a gem'); W('king', '왕', '🤴', 'a kind young king with a crown'); W('wing', '날개', '🪽', 'a white bird wing'); W('swing', '그네', '🛝', 'a wooden swing hanging from a tree branch');
W('phone', '전화기', '📱', 'a cute retro telephone', 'ph o=oa n e='); W('photo', '사진', '📷', 'a camera and a photo', 'ph o=oa t o=oa'); W('dolphin', '돌고래', '🐬', 'a happy jumping dolphin');

// ── Blends
W('block', '블록', '🧱', 'colorful toy building blocks'); W('blue', '파란색', '🔵', 'a blue paint splash with blueberries', 'b l ue=oo'); W('blink', '눈 깜빡', '😉', 'a kitten winking one eye');
W('clap', '박수', '👏', 'two hands clapping'); W('clam', '조개', '🦪', 'a cute clam shell');
W('flag', '깃발', '🚩', 'a red flag on a pole'); W('fly', '파리', '🪰', 'a cute cartoon fly', 'f l y=igh'); W('flame', '불꽃', '🔥', 'a candle flame', 'f l a=ay m e=');
W('plane', '비행기', '✈️', 'a cute airplane', 'p l a=ay n e='); W('plate', '접시', '🍽️', 'a white plate with a fork and spoon', 'p l a=ay t e='); W('plant', '식물', '🪴', 'a green plant in a pot');
W('sled', '썰매', '🛷', 'a wooden sled on snow'); W('slide', '미끄럼틀', '🛝', 'a playground slide', 's l i=igh d e='); W('sleep', '잠자기', '😴', 'a kitten sleeping in a basket');
W('bread', '빵', '🍞', 'a loaf of bread', 'b r ea=e d'); W('brush', '붓', '🖌️', 'a paintbrush with wet red paint on its tip'); W('bridge', '다리', '🌉', 'a small wooden bridge over a stream');
W('crab', '게', '🦀', 'a cute red crab'); W('crown', '왕관', '👑', 'a golden crown with jewels', 'c r ow=ou n'); W('cricket', '귀뚜라미', '🦗', 'a cute green cricket');
W('dress', '드레스', '👗', 'a pink dress'); W('drip', '똑똑 물방울', '💧', 'a water drop dripping from a tap');
W('frame', '액자', '🖼️', 'an empty wooden picture frame', 'f r a=ay m e='); W('fries', '감자튀김', '🍟', 'french fries in a red box', 'f r ie=igh s=z');
W('grass', '풀', '🌿', 'a patch of green grass'); W('grin', '활짝 웃음', '😁', 'a kitten with a big happy grin');
W('train', '기차', '🚂', 'a cute steam train'); W('truck', '트럭', '🚚', 'a cute red truck');
W('stop', '멈춰', '🛑', 'a red stop sign without letters'); W('stick', '막대기', '🥢', 'a wooden stick');
W('snail', '달팽이', '🐌', 'a cute snail with a spiral shell'); W('snow', '눈', '❄️', 'falling snowflakes and a little snow pile');
W('spoon', '숟가락', '🥄', 'a silver spoon'); W('spider', '거미', '🕷️', 'a cute friendly spider', 's p i=igh d er'); W('spin', '빙글빙글', '🌀', 'a kitten spinning around happily');
W('swim', '수영', '🏊', 'a child swimming in a pool'); W('swan', '백조', '🦢', 'a white swan floating on a pond', 's w a=o n');

// ── Long vowels / R-controlled
W('gate', '대문', '🚧', 'a wooden garden gate', 'g a=ay t e='); W('game', '게임', '🎮', 'a colorful toy video game controller', 'g a=ay m e='); W('cape', '망토', '🦸', 'a red superhero cape', 'c a=ay p e=');
W('bike', '자전거', '🚲', 'a cute bicycle', 'b i=igh k e='); W('five', '다섯', '5️⃣', 'five colorful stars', 'f i=igh v e='); W('dice', '주사위', '🎲', 'two dice', 'd i=igh c=s e=');
W('bone', '뼈다귀', '🦴', 'a dog bone', 'b o=oa n e='); W('home', '우리 집', '🏡', 'a cozy home with a garden', 'h o=oa m e=');
W('cube', '정육면체', '🧊', 'a colorful toy cube', 'c u=yoo b e='); W('cute', '귀여운', '🥰', 'a tiny baby bunny with big shiny eyes and hearts', 'c u=yoo t e='); W('mule', '노새', '🫏', 'a cute gray mule', 'm u=yoo l e='); W('mute', '음소거', '🔇', 'a loudspeaker with a red slash across it', 'm u=yoo t e=');
W('bee', '벌', '🐝', 'a cute bumble bee'); W('sheep', '양', '🐑', 'a fluffy white sheep'); W('feet', '발', '🦶', 'two little bare feet');
W('tea', '차', '🍵', 'a cup of tea'); W('sea', '바다', '🌊', 'blue sea waves');
W('rain', '비', '🌧️', 'a raincloud with raindrops'); W('mail', '우편', '📬', 'a mailbox with letters');
W('day', '낮', '🌞', 'a bright sunny day in a meadow'); W('hay', '건초', '🌾', 'a pile of golden hay'); W('tray', '쟁반', '🍽️', 'a wooden serving tray with cookies'); W('play', '놀이', '🧸', 'kids playing with toys');
W('boat', '보트', '⛵', 'a little sailboat'); W('coat', '외투', '🧥', 'a warm red coat'); W('soap', '비누', '🧼', 'a bar of soap with bubbles');
W('bowl', '그릇', '🥣', 'a bowl of cereal'); W('window', '창문', '🪟', 'a cozy window with curtains'); W('pillow', '베개', '🛏️', 'a fluffy pillow', 'p i ll ow');
W('light', '불빛', '💡', 'a glowing light bulb'); W('night', '밤', '🌃', 'a starry night sky with a moon'); W('knight', '기사', '🛡️', 'a cute little knight in shiny armor', 'k= n igh t'); W('high', '높은', '🪁', 'a kite flying high in the sky');
W('boot', '장화', '👢', 'a yellow rain boot');
W('shark', '상어', '🦈', 'a friendly cartoon shark'); W('farm', '농장', '🚜', 'a little farm with a tractor');
W('fork', '포크', '🍴', 'a silver fork'); W('corn', '옥수수', '🌽', 'an ear of corn'); W('horn', '나팔', '📯', 'a golden horn instrument'); W('storm', '폭풍', '⛈️', 'a storm cloud with lightning');
W('bird', '새', '🐦', 'a cute blue bird', 'b ir d'); W('girl', '소녀', '👧', 'a smiling little girl', 'g ir l'); W('shirt', '셔츠', '👕', 'a striped t-shirt', 'sh ir t'); W('purse', '핸드백', '👛', 'a cute pink purse', 'p ur s e=');

/* ---------- 그림만 봤을 때 떠오르는 다른 이름 ----------
   퀴즈의 틀린 보기로 "답도 될 수 있는 그림"이 나오지 않게 거르는 데 씀. (단어 자기 이름은 적지 않아도 됨) */
const LOOKS = {
  quiet: ['cat'], under: ['cat'], upset: ['cat'], nap: ['cat', 'sleep'], sleep: ['nap', 'bed'], sip: ['cat', 'juice', 'cup'], sit: ['cat', 'chair'], fed: ['cat', 'bowl'], blink: ['cat', 'wink'], grin: ['cat'], spin: ['cat'], cape: ['cat', 'hero'], hug: ['cat'], vet: ['cat', 'doctor'], up: ['balloon'],
  pup: ['dog'], wag: ['dog'], dig: ['dog'], wet: ['dog'], pet: ['dog'], bath: ['dog', 'tub'], tub: ['bath'], dog: ['pup'],
  mug: ['cup', 'cocoa'], cup: ['mug'], tea: ['cup', 'mug'], win: ['cup', 'trophy'], hot: ['pot', 'soup', 'bowl'], pot: ['soup'], bowl: ['cereal'], dip: ['carrot', 'bowl'],
  zip: ['zipper', 'jacket'], zipper: ['zip'], coat: ['jacket'], bag: ['backpack'], purse: ['bag'], taxi: ['car', 'cab'], van: ['car'], car: ['taxi'],
  envelope: ['letter', 'mail'], mail: ['letter', 'envelope'], insect: ['bug', 'ladybug'], bug: ['insect'], cricket: ['bug', 'insect'], fly: ['bug', 'insect'], nut: ['acorn'], gift: ['box', 'present'], box: ['gift'], juice: ['orange'], jar: ['cookie'], olive: ['fruit'],
  run: ['jog'], jog: ['run'], rain: ['storm', 'cloud'], storm: ['rain', 'cloud'], high: ['tower', 'cat'], cub: ['bear'], den: ['bear', 'cub', 'cave'], bear: ['cub'], home: ['house'], house: ['home'], rat: ['mouse'], mouse: ['rat'],
  hen: ['chicken'], chick: ['bird'], duck: ['bird'], swan: ['duck', 'bird'], wing: ['bird'], bird: ['chick'], shell: ['clam'], clam: ['shell'], shark: ['fish'], fin: ['shark'], whale: ['fish'], dolphin: ['fish'], fish: ['dolphin'], sea: ['wave', 'fish'],
  mule: ['donkey', 'horse'], horse: ['mule'], hop: ['rabbit', 'bunny'], rabbit: ['bunny'], cute: ['rabbit', 'bunny'], feet: ['foot'], teeth: ['mouth'], lip: ['mouth'], nose: ['face'], bread: ['bun', 'toast'], bun: ['bread'], flame: ['fire'], hit: ['bat', 'baseball'], bat: ['animal'], ship: ['boat'], boat: ['ship'], jet: ['plane', 'airplane'], plane: ['jet', 'airplane'],
  photo: ['camera'], snow: ['snowman', 'ice'], day: ['sun'], sun: ['day'], night: ['moon'], moon: ['night'], red: ['apple', 'paint'], yellow: ['banana', 'lemon', 'paint'], blue: ['paint'], brush: ['paint'], play: ['toy', 'kid'], fun: ['kid'], girl: ['kid'], swim: ['pool'], king: ['crown'], crown: ['king'], queen: ['crown'], bin: ['trash'], shirt: ['clothes'], plant: ['leaf', 'pot'], leaf: ['plant'], grass: ['plant'], three: ['duck'], corn: ['vegetable'],
};

/* ---------- 챕터 / 스테이지 ---------- */
const ALPHA_WORDS = {
  a: ['apple', 'ant', 'alligator', 'astronaut'], b: ['bear', 'banana', 'bus', 'balloon'], c: ['cat', 'car', 'cake', 'cow'],
  d: ['dog', 'duck', 'drum', 'door'], e: ['egg', 'elephant', 'elf', 'envelope'], f: ['fish', 'frog', 'fox', 'feather'],
  g: ['goat', 'gift', 'grapes', 'guitar'], h: ['hat', 'horse', 'house', 'hen'], i: ['igloo', 'insect', 'iguana', 'ink'],
  j: ['jellyfish', 'juice', 'jar', 'jet'], k: ['kite', 'key', 'kangaroo', 'koala'], l: ['lion', 'lemon', 'leaf', 'log'],
  m: ['moon', 'monkey', 'milk', 'mouse'], n: ['nest', 'nose', 'nut', 'net'], o: ['octopus', 'ox', 'otter', 'olive'],
  p: ['pig', 'pizza', 'panda', 'pear'], q: ['queen', 'quilt', 'quarter', 'quiet'], r: ['rabbit', 'rainbow', 'robot', 'rose'],
  s: ['sun', 'snake', 'star', 'sock'], t: ['tiger', 'tree', 'tomato', 'turtle'], u: ['umbrella', 'up', 'under', 'upset'],
  v: ['van', 'violin', 'vase', 'volcano'], w: ['watermelon', 'worm', 'wolf', 'web'], x: ['box', 'six', 'taxi', 'xray'],
  y: ['yoyo', 'yak', 'yarn', 'yellow'], z: ['zebra', 'zipper', 'zero', 'zoo'],
};

const CHAPTERS = [
  {
    id: 'abc', type: 'alphabet', title: 'Alphabet Avenue', ko: '알파벳 애비뉴', line: 'A', emoji: '🔤', color: '#ff9f6b',
    desc: 'A부터 Z까지 글자 이름과 첫소리',
    stages: Object.keys(ALPHA_WORDS).map((L, i) => ({
      id: 'abc-' + L, label: L.toUpperCase() + L, letter: L,
      words: ALPHA_WORDS[L], hl: [L], hlMode: L === 'x' ? 'all' : 'first',
      rule: L === 'x' ? 'has' : 'first', biome: BIOME_ORDER[i % BIOME_ORDER.length],
    })),
  },
  {
    id: 'short', type: 'phonics', title: 'Short Vowel Street', ko: '짧은 모음 스트리트', line: 'a', emoji: '🏘️', color: '#5cc8a8',
    desc: 'cat, pig, dog… 세 글자 단어 소리 합치기',
    stages: [
      ['at', ['cat', 'hat', 'bat', 'rat'], '짧은 a'], ['an', ['fan', 'van', 'can', 'pan'], '짧은 a'],
      ['ap', ['cap', 'map', 'nap', 'tap'], '짧은 a'], ['ag', ['bag', 'tag', 'wag', 'rag'], '짧은 a'],
      ['en', ['hen', 'pen', 'ten', 'den'], '짧은 e'], ['et', ['jet', 'pet', 'wet', 'vet'], '짧은 e'],
      ['ed', ['bed', 'red', 'fed'], '짧은 e'], ['ig', ['pig', 'dig', 'wig', 'fig'], '짧은 i'],
      ['in', ['pin', 'fin', 'bin', 'win'], '짧은 i'], ['it', ['sit', 'kit', 'hit'], '짧은 i'],
      ['ip', ['lip', 'zip', 'dip', 'sip'], '짧은 i'], ['og', ['dog', 'log', 'jog', 'fog'], '짧은 o'],
      ['op', ['mop', 'top', 'hop', 'pop'], '짧은 o'], ['ot', ['pot', 'hot', 'dot'], '짧은 o'],
      ['ug', ['bug', 'mug', 'hug', 'rug'], '짧은 u'], ['un', ['sun', 'bun', 'run', 'fun'], '짧은 u'],
      ['u', ['cub', 'tub', 'cup', 'pup'], '짧은 u'],
    ].map(([k, words, ko], i) => ({
      id: 'short-' + k, label: k.length > 1 ? '-' + k : k, ko, words, hl: [k], biome: BIOME_ORDER[(i + 5) % BIOME_ORDER.length],
    })),
  },
  {
    id: 'digraph', type: 'phonics', title: 'Buddy Letters Bridge', ko: '단짝 글자 브리지', line: 'sh', emoji: '🌉', color: '#59a9f0',
    desc: 'sh, ch, th… 두 글자가 한 소리',
    stages: [
      ['sh', ['ship', 'shell', 'shoe', 'fish']], ['ch', ['chick', 'cheese', 'chair', 'peach']],
      ['th', ['three', 'thumb', 'bath', 'teeth']], ['wh', ['whale', 'wheel', 'whisk']],
      ['ck', ['duck', 'sock', 'clock', 'rock']], ['ng', ['ring', 'king', 'wing', 'swing']],
      ['ph', ['phone', 'photo', 'dolphin', 'elephant']],
    ].map(([k, words], i) => ({
      id: 'dg-' + k, label: k, ko: '두 글자 한 소리', words, hl: [k], biome: ['beach', 'farm', 'garden', 'beach', 'meadow', 'town', 'beach'][i],
    })),
  },
  {
    id: 'blend', type: 'phonics', title: 'Blend Broadway', ko: '이어 읽기 브로드웨이', line: 'bl', emoji: '🎭', color: '#a487f0',
    desc: 'bl, tr, st… 두 소리를 빠르게 이어요',
    stages: [
      ['bl', ['block', 'blue', 'blink']], ['cl', ['clock', 'clap', 'clam']], ['fl', ['flag', 'fly', 'flame']],
      ['pl', ['plane', 'plate', 'plant']], ['sl', ['sled', 'slide', 'sleep']], ['br', ['bread', 'brush', 'bridge']],
      ['cr', ['crab', 'crown', 'cricket']], ['dr', ['drum', 'dress', 'drip']], ['fr', ['frog', 'frame', 'fries']],
      ['gr', ['grapes', 'grass', 'grin']], ['tr', ['train', 'tree', 'truck']], ['st', ['star', 'stop', 'stick']],
      ['sn', ['snake', 'snail', 'snow']], ['sp', ['spoon', 'spider', 'spin']], ['sw', ['swim', 'swan', 'swing']],
    ].map(([k, words], i) => ({
      id: 'bl-' + k, label: k, ko: '자음 이어 읽기', words, hl: [k], hlMode: 'first', biome: BIOME_ORDER[(i + 2) % BIOME_ORDER.length],
    })),
  },
  {
    id: 'long', type: 'phonics', title: 'Long Vowel Skyline', ko: '긴 모음 스카이라인', line: 'ee', emoji: '🏙️', color: '#f2b53a',
    desc: '매직 e, ee, ai, oa… 모음이 제 이름을 말해요',
    stages: [
      ['a_e', ['cake', 'gate', 'game', 'cape'], ['a', 'e'], '매직 e: a'], ['i_e', ['kite', 'bike', 'five', 'dice'], ['i', 'e'], '매직 e: i'],
      ['o_e', ['rose', 'bone', 'nose', 'home'], ['o', 'e'], '매직 e: o'], ['u_e', ['cube', 'mule', 'cute', 'mute'], ['u', 'e'], '매직 e: u'],
      ['ee', ['bee', 'tree', 'sheep', 'feet']], ['ea', ['leaf', 'tea', 'sea', 'peach']],
      ['ai', ['rain', 'snail', 'train', 'mail']], ['ay', ['day', 'hay', 'tray', 'play']],
      ['oa', ['boat', 'goat', 'coat', 'soap']], ['ow', ['snow', 'bowl', 'window', 'pillow']],
      ['igh', ['light', 'night', 'knight', 'high']], ['oo', ['moon', 'spoon', 'zoo', 'boot']],
      ['ar', ['car', 'star', 'shark', 'farm'], null, 'r 모음'], ['or', ['fork', 'corn', 'horn', 'storm'], null, 'r 모음'],
      ['ir', ['bird', 'girl', 'shirt', 'purse'], ['ir', 'ur'], 'r 모음: ir · ur'],
    ].map(([k, words, hl, ko], i) => ({
      id: 'lv-' + k, label: k === 'ir' ? 'ir·ur' : k, ko: ko || '긴 모음', words, hl: hl || [k],
      biome: ['garden', 'meadow', 'garden', 'snow', 'meadow', 'beach', 'town', 'farm', 'beach', 'snow', 'night', 'night', 'town', 'farm', 'forest'][i],
    })),
  },
  {
    id: 'story', type: 'story', title: 'Rooftop Stories', ko: '모모의 옥상 그림책', line: '', emoji: '📖', color: '#ef7fa8',
    desc: '배운 소리로 짧은 동화 읽기',
    stages: [], // 아래 STORIES 로 채움
  },
];

/* ---------- 동화 ----------
   page: [영어 문장, 한국어, 이모지, 그림 장면 프롬프트]   */
const STORIES = [
  { id: 'hat', title: "Momo's Hat", ko: '모모의 모자', emoji: '🎩', focus: '짧은 a', pages: [
    ['Momo is a cat.', '모모는 고양이예요.', '🐱', 'Momo standing happily in a sunny meadow, waving a paw'],
    ['Momo has a red hat.', '모모는 빨간 모자가 있어요.', '🐱🎩', 'Momo proudly wearing a small red hat with a flower'],
    ['The wind is fast!', '바람이 빨라요!', '🌬️🎩', 'a strong gust of wind blowing Momo\'s red hat up into the air, Momo surprised'],
    ['The hat lands on a bat.', '모자가 박쥐 위에 떨어졌어요.', '🦇🎩', 'a cute little bat hanging from a tree branch wearing Momo\'s red hat, Momo looking up'],
    ['The bat and the cat nap. The end!', '박쥐와 고양이는 낮잠을 자요. 끝!', '🐱🦇😴', 'Momo and the little bat napping together under a tree, the red hat covering both of them'],
  ] },
  { id: 'hen', title: 'The Red Hen', ko: '빨간 암탉', emoji: '🐔', focus: '짧은 e', pages: [
    ['A red hen has a nest.', '빨간 암탉에게 둥지가 있어요.', '🐔🪺', 'a plump red hen sitting proudly beside her straw nest, Momo watching from behind a fence'],
    ['Ten eggs are in the nest.', '둥지 안에 달걀이 열 개 있어요.', '🥚🔟', 'a straw nest with ten white eggs, Momo counting them with a paw'],
    ['The hen sits and sits.', '암탉은 앉고 또 앉아요.', '🐔⏳', 'the red hen sitting patiently on the nest while the sun sets, Momo yawning'],
    ['Peck, peck, peck!', '톡, 톡, 톡!', '🥚🐣', 'eggs cracking open in the nest with little beaks peeking out, Momo amazed'],
    ['Ten little chicks! Yes!', '아기 병아리 열 마리! 야호!', '🐥🐥🐥', 'ten fluffy yellow chicks following the red hen and Momo in a happy line'],
  ] },
  { id: 'pig', title: 'The Big Pig', ko: '커다란 돼지', emoji: '🐷', focus: '짧은 i', pages: [
    ['A big pig digs.', '커다란 돼지가 땅을 파요.', '🐷⛏️', 'a big pink pig happily digging with its snout in a farmyard, Momo watching'],
    ['The pig digs in the mud.', '돼지는 진흙을 파요.', '🐷🟫', 'the pig rolling in a muddy puddle, mud splashing'],
    ['The pig is wet and pink.', '돼지는 젖었고 분홍색이에요.', '🐷💦', 'the pig being washed with water, shiny and pink, little bubbles'],
    ['Momo sits on a rock. Momo is not wet.', '모모는 바위에 앉아요. 모모는 안 젖었어요.', '🐱🪨', 'Momo sitting on a dry rock keeping clean, giggling at the pig'],
    ['The pig and Momo grin.', '돼지와 모모가 활짝 웃어요.', '🐷🐱😁', 'the clean pink pig and Momo grinning at each other in the sunset'],
  ] },
  { id: 'fox', title: 'Fox in a Box', ko: '상자 속 여우', emoji: '🦊', focus: '짧은 o', pages: [
    ['A fox is in a box.', '여우가 상자 안에 있어요.', '🦊📦', 'a cute orange fox peeking out of a cardboard box, Momo surprised'],
    ['The fox hops on a log.', '여우가 통나무 위로 깡충 뛰어요.', '🦊🪵', 'the fox hopping onto a mossy log in a forest'],
    ['A frog sits on top.', '개구리가 위에 앉아 있어요.', '🐸🪵', 'a little green frog sitting on top of the log next to the fox'],
    ['The fox and the frog jog.', '여우와 개구리가 달려요.', '🦊🐸🏃', 'the fox and the frog jogging together on a forest path, Momo running behind'],
    ['It is hot. They nap in the box.', '더워요. 모두 상자 안에서 낮잠을 자요.', '🦊🐸📦😴', 'the fox, the frog and Momo napping together inside the cardboard box'],
  ] },
  { id: 'bug', title: 'Bug on a Rug', ko: '깔개 위의 벌레', emoji: '🐛', focus: '짧은 u', pages: [
    ['A bug is on a rug.', '벌레가 깔개 위에 있어요.', '🐛🟫', 'a cute little green bug standing on a round cozy rug in a living room'],
    ['Up, up, up! The bug runs up a cup.', '위로, 위로! 벌레가 컵 위로 달려요.', '🐛🥤', 'the bug climbing up the side of a cup on a table'],
    ['A pup sees the bug.', '강아지가 벌레를 봐요.', '🐶🐛', 'a tiny puppy looking curiously at the bug on the cup, Momo next to the puppy'],
    ['The pup and the bug have fun.', '강아지와 벌레가 재미있게 놀아요.', '🐶🐛🎉', 'the puppy and the bug playing together with a little ball'],
    ['Hug! The bug and the pup are pals.', '꼭 안아요! 벌레와 강아지는 친구예요.', '🤗🐶🐛', 'the puppy gently hugging the little bug, Momo smiling, hearts in the air'],
  ] },
  { id: 'ship', title: 'Momo and the Ship', ko: '모모와 큰 배', emoji: '🚢', focus: 'sh · ch · th · wh', pages: [
    ['Momo sees a big ship.', '모모가 큰 배를 봐요.', '🐱🚢', 'Momo standing on a pier looking at a big friendly ship'],
    ['Fish splash in the sea.', '물고기들이 바다에서 첨벙거려요.', '🐟🌊', 'colorful fish jumping and splashing in the blue sea'],
    ['A whale says hi with a big splash!', '고래가 큰 물보라로 인사해요!', '🐳💦', 'a cute blue whale spouting water and smiling at Momo on the ship'],
    ['Momo finds a shell on the beach.', '모모가 바닷가에서 조개껍데기를 찾아요.', '🐱🐚', 'Momo on a sandy beach holding a pink seashell'],
    ['What a fun trip! Thank you, ship!', '정말 즐거운 여행! 고마워, 배야!', '🐱🚢💖', 'Momo waving goodbye to the big ship at sunset'],
  ] },
  { id: 'snail', title: 'Snail on a Train', ko: '기차 탄 달팽이', emoji: '🐌', focus: '긴 모음 ai · oa · ee', pages: [
    ['A snail waits in the rain.', '달팽이가 빗속에서 기다려요.', '🐌🌧️', 'a little snail waiting at a tiny train station in the rain, holding a leaf umbrella'],
    ['Here comes the train!', '기차가 와요!', '🚂', 'a cute steam train arriving at the station, puffing clouds'],
    ['Momo and the snail ride the train.', '모모와 달팽이가 기차를 타요.', '🐱🐌🚂', 'Momo and the snail sitting by the train window together, smiling'],
    ['They see a goat, a boat, and three sheep.', '염소와 보트와 양 세 마리를 봐요.', '🐐⛵🐑', 'view from the train window of a goat on a hill, a boat on a lake and three sheep'],
    ['Home at night. Sweet dreams!', '밤이 되어 집에 왔어요. 잘 자요!', '🏡🌙', 'Momo and the snail sleeping at home under a starry night sky'],
  ] },
  { id: 'star', title: "Momo's Star", ko: '모모의 별', emoji: '⭐', focus: 'ar · or · ir', pages: [
    ['At night, Momo sees a star.', '밤에 모모가 별을 봐요.', '🐱⭐', 'Momo sitting on a hill at night looking up at one bright star'],
    ['The star is far, far away.', '별은 아주 아주 멀리 있어요.', '✨🌌', 'a tiny bright star far away in a big dark blue sky full of stars'],
    ['A bird comes. "Hop on, Momo!"', '새가 와요. "올라타, 모모!"', '🐦🐱', 'a big friendly blue bird landing next to Momo, offering a ride'],
    ['Up, up, up they fly, high in the sky.', '높이 높이 하늘로 날아가요.', '🐦🐱☁️', 'Momo riding on the back of the blue bird flying high among clouds and stars'],
    ['The star smiles. "Good night, Momo!"', '별이 웃어요. "잘 자, 모모!"', '🌟🌙', 'a smiling star glowing next to Momo and the bird in the night sky'],
  ] },
];
CHAPTERS.find(c => c.id === 'story').stages = STORIES.map((s, i) => ({
  id: 'story-' + s.id, label: s.emoji, title: s.title, ko: s.ko, story: s, biome: BIOME_ORDER[i % BIOME_ORDER.length],
}));

/* ---------- 앱 그림 (선택) ---------- */
const UI_ART = [
  { id: 'title', ko: '타이틀 화면', ratio: '16:9 (1664×928)', prompt: 'Momo the kitten walking happily along a winding path through a meadow full of giant alphabet-shaped flowers and trees, morning light, wide landscape' },
  { id: 'cover_abc', ko: '챕터 표지: 알파벳 숲길', ratio: '4:3 (1472×1104)', prompt: 'Momo the kitten entering a bright friendly forest path with wooden signposts' },
  { id: 'cover_short', ko: '챕터 표지: 짧은 모음 마을', ratio: '4:3 (1472×1104)', prompt: 'Momo the kitten walking into a tiny colorful village of round houses' },
  { id: 'cover_digraph', ko: '챕터 표지: 단짝 글자 바닷가', ratio: '4:3 (1472×1104)', prompt: 'Momo the kitten and a friendly crab holding hands on a sunny beach' },
  { id: 'cover_blend', ko: '챕터 표지: 이어 읽기 언덕', ratio: '4:3 (1472×1104)', prompt: 'Momo the kitten climbing gentle purple and green hills with a little backpack' },
  { id: 'cover_long', ko: '챕터 표지: 긴 모음 하늘길', ratio: '4:3 (1472×1104)', prompt: 'Momo the kitten walking on a rainbow bridge among fluffy clouds' },
  { id: 'cover_story', ko: '챕터 표지: 모모의 그림책', ratio: '4:3 (1472×1104)', prompt: 'Momo the kitten reading a big open picture book under a tree' },
];
const CAT_ART = [
  { id: 'cat_idle', ko: '모모 - 서 있기 (오른쪽 보기)', pose: 'standing on four legs in side view facing right, calm happy smile, full body' },
  { id: 'cat_walk1', ko: '모모 - 걷기 1 (오른쪽 보기)', pose: 'walking in side view facing right, left front paw stepping forward, full body' },
  { id: 'cat_walk2', ko: '모모 - 걷기 2 (오른쪽 보기)', pose: 'walking in side view facing right, right front paw stepping forward, full body' },
  { id: 'cat_happy', ko: '모모 - 기뻐하기', pose: 'jumping with joy in side view facing right, eyes closed happily, paws up, full body' },
];
