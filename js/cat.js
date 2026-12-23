/* =========================================================
   cat: 글자 화면(안내판·노선도·창)에 나오는 모모
   게임 속 3D 모모를 그대로 찍은 투명 사진이라 거리에서 만나는 모모와 똑같이 생겼습니다.
   다시 찍기: tools/photos.html
   ========================================================= */
const MOMO = { walk: 'assets/ui/momo-walk.webp', sit: 'assets/ui/momo-sit.webp', hello: 'assets/ui/momo-hello.webp' };
/** 모모 사진 한 장: walk(배낭 메고 걷기) · sit(앉기) · hello(손 흔들기) */
const momoImg = (pose = 'sit') => `<img class="momo-img ${pose}" src="${MOMO[pose] || MOMO.sit}" alt="" draggable="false">`;
/** 제자리에서 걷는 모모 (8컷 띠를 CSS 로 넘김) */
const momoSteps = () => '<span class="momo-steps" aria-hidden="true"></span>';
/** 예전 이름 (결과 창에서 씀) */
const catSVG = () => momoImg('sit');
