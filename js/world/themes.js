/* =========================================================
   themes: 뉴욕 동네 8곳의 빛·색·분위기
   night 0~1 = 창문·네온·가로등이 켜진 정도, wet 0~1 = 젖은 바닥 반사, snow 0~1 = 쌓인 눈
   ========================================================= */
export const THEMES = {
  village: { ko: '그리니치 빌리지', en: 'Greenwich Village', night: 0, wet: 0, snow: 0, tree: 'green', weather: 'petals',
    sky: { top: '#4fa8ee', mid: '#a9dbff', low: '#fff0d8', cloud: '#ffffff' }, sun: { c: '#fff0d2', i: 3.1, dir: [.55, .9, .42] }, hemi: { sky: '#cfe8ff', ground: '#c9a88a', i: .9 }, fog: { c: '#dcecf5', near: 45, far: 190 }, exposure: 1.0,
    walls: ['#a4553f', '#8c4a3a', '#b8694c', '#c98c6b', '#d9b38c'], trim: ['#f3e3cd', '#5a3a30', '#e9d2b4'], styles: ['brownstone', 'brownstone', 'tenement'], awn: ['#2f7d4f', '#d9483b', '#2d4a8a'], shops: ['BOOKS', 'BAGELS', 'FLOWERS', 'TEA'], floor: { alley: 'brick', road: '#5d6069', walk: '#c9c2b8' }, vista: 'empire' },
  soho: { ko: '소호', en: 'SoHo', night: .25, wet: 0, snow: 0, tree: 'green', weather: 'none',
    sky: { top: '#5b8fd6', mid: '#ffc98f', low: '#ffe3b0', cloud: '#ffe9d0' }, sun: { c: '#ffc27a', i: 3.6, dir: [.75, .55, .45] }, hemi: { sky: '#ffdcb8', ground: '#b98a72', i: .85 }, fog: { c: '#ffd9ad', near: 40, far: 170 }, exposure: 1.02,
    walls: ['#e8d3b8', '#c8573f', '#d98f6a', '#8fa3ad', '#b34a3a'], trim: ['#fff1dc', '#3c4a52', '#8a3b2c'], styles: ['castiron', 'tenement', 'castiron'], awn: ['#d9483b', '#f5b82e', '#2b2530'], shops: ['CAFE', 'ART', 'SHOES', 'PIZZA'], floor: { alley: 'cobble', road: '#625b5c', walk: '#c8b9a8' }, vista: 'wtc' },
  alphabet: { ko: '알파벳 시티', en: 'Alphabet City', night: 0, wet: 0, snow: 0, tree: 'green', weather: 'none',
    sky: { top: '#38a0ea', mid: '#8fd4fb', low: '#e8f7ff', cloud: '#ffffff' }, sun: { c: '#fff6e2', i: 3.2, dir: [-.5, 1, .5] }, hemi: { sky: '#cdebff', ground: '#c2b08e', i: .95 }, fog: { c: '#d5ecf8', near: 45, far: 190 }, exposure: 1.0,
    walls: ['#d9583f', '#3f9fb0', '#f2b544', '#c4574f', '#7f6fc2'], trim: ['#fff4e2', '#2f3b52', '#f7d9a8'], styles: ['tenement', 'tenement', 'brickwalk'], awn: ['#ff7a5c', '#2fb5a6', '#ffd23f'], shops: ['DELI', 'TOYS', 'TACOS', 'MUSIC'], floor: { alley: 'asphalt', road: '#5a606b', walk: '#cdc8c0' }, vista: 'chrysler' },
  dumbo: { ko: '덤보 · 브루클린', en: 'DUMBO', night: 0, wet: .2, snow: 0, tree: 'green', weather: 'none',
    sky: { top: '#3f86d8', mid: '#9fd2f5', low: '#ffe9dc', cloud: '#ffffff' }, sun: { c: '#fff2dc', i: 3.2, dir: [.5, .8, .6] }, hemi: { sky: '#cfe6fb', ground: '#ad9684', i: .9 }, fog: { c: '#d6e6f0', near: 45, far: 200 }, exposure: 1.0,
    walls: ['#a34a38', '#b5563f', '#8d4334', '#c37a58', '#9b6b57'], trim: ['#e8d6bf', '#394a57', '#d8b994'], styles: ['brickwalk', 'tenement', 'brickwalk'], awn: ['#2d4a8a', '#d9483b', '#2fb5a6'], shops: ['PIZZA', 'ICE CREAM', 'BIKES', 'BREAD'], floor: { alley: 'cobble', road: '#6b6762', walk: '#c4bbb0' }, vista: 'bridge' },
  autumn: { ko: '센트럴 파크 옆길', en: 'Central Park West', night: 0, wet: .15, snow: 0, tree: 'autumn', weather: 'leaves',
    sky: { top: '#5fa3dd', mid: '#c3dff0', low: '#ffe6bd', cloud: '#fff6e8' }, sun: { c: '#ffd9a0', i: 3.3, dir: [.7, .65, .4] }, hemi: { sky: '#ffe9cc', ground: '#c08a5a', i: .85 }, fog: { c: '#f4e2c6', near: 40, far: 175 }, exposure: 1.0,
    walls: ['#c9a27c', '#a8654a', '#d8c0a0', '#8f5442', '#b98663'], trim: ['#fff0da', '#6a4032', '#efd9b8'], styles: ['brownstone', 'castiron', 'brownstone'], awn: ['#2f7d4f', '#8a3b2c', '#e0902f'], shops: ['BAKERY', 'BOOKS', 'HOT COCOA', 'HATS'], floor: { alley: 'brick', road: '#5f5a58', walk: '#c9bdac' }, vista: 'empire' },
  chinatown: { ko: '차이나타운', en: 'Chinatown', night: .7, wet: .55, snow: 0, tree: null, weather: 'none', lanterns: true,
    sky: { top: '#3a3f8f', mid: '#c9649a', low: '#ffb27a', cloud: '#ffb0a0' }, sun: { c: '#ffab7d', i: 1.9, dir: [.8, .42, .35] }, hemi: { sky: '#b7a0e8', ground: '#b0645a', i: 1.15 }, fog: { c: '#c98a9f', near: 34, far: 150 }, exposure: 1.1,
    walls: ['#c23f35', '#d98a3f', '#2f8f7a', '#a8453c', '#e0b25a'], trim: ['#ffd98a', '#2f5a48', '#fff0cf'], styles: ['tenement', 'tenement', 'castiron'], awn: ['#e8453c', '#f5b82e', '#2f7d4f'], shops: ['DUMPLINGS', 'NOODLES', 'TEA', 'FISH'], floor: { alley: 'asphalt', road: '#4b4a58', walk: '#a79a98' }, vista: 'wtc' },
  broadway: { ko: '브로드웨이의 밤', en: 'Broadway', night: 1, wet: .85, snow: 0, tree: null, weather: 'none',
    sky: { top: '#141a4a', mid: '#38398f', low: '#a45bc0', cloud: '#5a4fa8' }, sun: { c: '#a9b8ff', i: 1.25, dir: [-.4, .9, .5] }, hemi: { sky: '#8f8cff', ground: '#a05a90', i: 1.35 }, fog: { c: '#4a3f8c', near: 30, far: 140 }, exposure: 1.2,
    walls: ['#7a4a6a', '#4f5a9a', '#8a5560', '#5b4a86', '#a0665a'], trim: ['#ffd9a8', '#c7b4ff', '#3a3568'], styles: ['tenement', 'castiron', 'brickwalk'], awn: ['#ff5d7a', '#ffd23f', '#3d86e0'], shops: ['THEATER', 'PIZZA', 'JAZZ', 'POPCORN'], floor: { alley: 'asphalt', road: '#34365a', walk: '#7b769c' }, vista: 'empire' },
  snow: { ko: '눈 오는 5번가', en: 'Fifth Avenue', night: .6, wet: .1, snow: 1, tree: 'pine', weather: 'snow',
    sky: { top: '#5a7fc0', mid: '#a9c4ea', low: '#ffdfe0', cloud: '#eef4ff' }, sun: { c: '#ffe3cf', i: 2.0, dir: [.6, .6, .5] }, hemi: { sky: '#d5e4ff', ground: '#b9b4d0', i: 1.15 }, fog: { c: '#cfdcf0', near: 28, far: 130 }, exposure: 1.05,
    walls: ['#a8544a', '#c9a58c', '#7f6a78', '#b86a55', '#d9c2ae'], trim: ['#fff6ea', '#5a4550', '#f0d9c8'], styles: ['brownstone', 'castiron', 'brownstone'], awn: ['#d9483b', '#2f7d4f', '#f5b82e'], shops: ['TOYS', 'HOT COCOA', 'COOKIES', 'MITTENS'], floor: { alley: 'cobble', road: '#8d93a6', walk: '#e9eef8' }, vista: 'chrysler' },
};
/** 예전 배경 이름(biome) → 뉴욕 동네 */
export const BIOME_THEME = { meadow: 'alphabet', farm: 'village', forest: 'autumn', beach: 'dumbo', garden: 'soho', town: 'chinatown', snow: 'snow', night: 'broadway' };
