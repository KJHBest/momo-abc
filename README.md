# 🐱 모모의 뉴욕 ABC 산책 (Momo's ABC Walk)

고양이 모모와 **3D 뉴욕 골목을 직접 걸어 다니며** 알파벳과 파닉스를 배우는 웹게임입니다.
아이패드 Safari(가로)와 PC 브라우저에서 설치 없이 돌아갑니다. 대상은 유아부터 초등 저학년까지입니다.

**바로 하기: https://kjhbest.github.io/momo-abc/**

![게임 화면](docs/screenshot.jpg)

## 콘텐츠 (6챕터 · 88스테이지 · 단어 264개 · 동화 8편)

| 챕터 | 내용 | 스테이지 |
|---|---|---|
| 알파벳 애비뉴 | A–Z 글자 이름 + 첫소리, 글자마다 단어 4개, 대·소문자 따라 쓰기 | 26 |
| 짧은 모음 스트리트 | -at, -an, -ig, -op, -ug … 단어 가족 (CVC 소리 합치기) | 17 |
| 단짝 글자 브리지 | sh, ch, th, wh, ck, ng, ph | 7 |
| 이어 읽기 브로드웨이 | bl, cl, fl, pl, sl, br, cr, dr, fr, gr, tr, st, sn, sp, sw | 15 |
| 긴 모음 스카이라인 | 매직 e(a_e, i_e, o_e, u_e), ee, ea, ai, ay, oa, ow, igh, oo, ar, or, ir·ur | 15 |
| 모모의 옥상 그림책 | 배운 소리로 읽는 5쪽짜리 동화 8편 (단어를 누르면 읽어 줌, 한국어 해석) | 8 |

**한 스테이지의 흐름**
1. 하늘에서 골목으로 내려오며 시작합니다. 벽에는 오늘의 글자가 벽화로 그려져 있습니다.
2. 걸으면서 글자 동전을 모읍니다. 동전을 먹을 때 그 글자의 소리가 납니다.
3. 받침대 위의 3D 단어에 다가가면 단어 카드가 열립니다. 모형을 손가락으로 돌려 보고, 단어 읽기와 소리 조각 이어 읽기를 합니다.
4. 스테이지마다 단어 하나는 나무 상자 속이나 풍선, 비눗방울에 숨어 있습니다. 다가가면 나타납니다.
5. 단어를 모으면 벽에 그 단어의 **네온사인**이 켜집니다.
6. 단어를 다 모으면 선물 상자가 열리고 도전 과제가 나옵니다.
   - 알파벳: 첫소리 퀴즈 + 대문자·소문자 따라 쓰기
   - 파닉스: 듣고 그림 고르기 + 철자 맞추기
7. 결과로 별 1~3개를 받습니다. 중간에 나가도 모은 단어와 동전은 그대로 남아 이어 할 수 있습니다. 진행 기록은 기기에 저장되고, 예전 2D 버전의 기록도 그대로 이어집니다.

**뉴욕 동네 8곳:** 그리니치 빌리지, 소호, 알파벳 시티, 덤보, 센트럴 파크 옆길, 차이나타운, 밤의 브로드웨이, 눈 오는 5번가.
골목 모양은 12가지이고, 스테이지마다 가게와 소품이 다르게 놓입니다.

**조작**

| | 아이패드 | PC |
|---|---|---|
| 걷기 | 가고 싶은 곳 탭, 길게 누르면 따라감, 왼쪽 아래를 끌면 조이스틱 | 클릭, 방향키 / WASD |
| 둘러보기 | 화면을 옆으로 밀기 | 마우스 끌기 |
| 말 걸기 | 모모·이웃·단어 탭 | 클릭, 스페이스 |

5초쯤 가만히 있으면 발자국이 다음 목적지까지 길을 보여 줍니다. 위쪽의 그림자 칸을 누르면 그 단어의 이름과 길을 알려 줍니다.

---

## ▶ 실행하기

### PC에서 확인하기
```powershell
cd "E:\1_WORK\게임 기획들\catstory"
python -m http.server 8000
```
브라우저에서 http://localhost:8000 을 엽니다.

### 아이패드에서 쓰기
**같은 와이파이에서 쓰는 방법**
1. PC에서 다음 명령을 실행합니다.
   ```powershell
   python -m http.server 8000 --bind 0.0.0.0
   ```
   방화벽 허용 창이 뜨면 "개인 네트워크"를 허용합니다.
2. PC IP를 확인합니다. `ipconfig` 결과의 IPv4 주소(예: 192.168.0.12)입니다.
3. 아이패드 Safari에서 `http://192.168.0.12:8000` 을 엽니다.
4. 공유 버튼에서 **홈 화면에 추가**를 누르면 전체 화면 앱처럼 실행됩니다.

**어디서나 쓰는 방법 (GitHub Pages)**
- 주소: **https://kjhbest.github.io/momo-abc/**
- 저장소: https://github.com/KJHBest/momo-abc (공개)

아이패드 Safari에서 이 주소를 열고 **공유 → 홈 화면에 추가**를 누르세요.

내용을 고친 뒤 다시 올리려면 이 폴더에서 아래 명령을 실행합니다.
```powershell
python tools/stamp.py
git add -A
git commit -m "내용 수정"
git push
```
1~2분 뒤 사이트에 반영됩니다. `stamp.py` 는 인터넷 없이 켤 때 쓰는 저장본을 새 버전으로 바꿔 줍니다. 처음 한 번 온라인으로 연 뒤에는 지나온 화면을 오프라인에서도 열 수 있습니다. 아이패드에서 예전 화면이 보이면 앱을 완전히 닫았다가 다시 여세요.

---

## 🎨 내 그림 넣기 (선택)

단어 264개와 동화 장면은 모두 코드로 만든 3D 모형이라 **그림 파일이 하나도 필요 없습니다.**
ComfyUI(Qwen-Image 등)로 만든 그림을 쓰고 싶으면 그 단어나 장면만 내 그림으로 바꿀 수 있습니다.

1. 서버를 켜고 **http://localhost:8000/assets.html** 을 엽니다. 파일명, 크기, 완성 프롬프트가 모두 있습니다.
2. 만든 그림을 줄여서 넣습니다. 목록(`assets/images.json`)도 함께 갱신됩니다.
   ```powershell
   python tools/optimize_images.py "C:\ComfyUI\output\words" --kind words
   ```
   단어는 `--kind words`, 동화는 `--kind story` 입니다.
3. 파일을 직접 복사해 넣었거나 지웠다면 목록만 다시 만듭니다.
   ```powershell
   python tools/optimize_images.py --scan
   ```

---

## 🔊 음성 (Qwen3-TTS, 영어 + 한국어)
모든 음성은 PC에 받아 둔 **Qwen3-TTS 1.7B VoiceDesign**(`D:\sd\qwen3-tts`)으로 미리 만들어 `assets/audio/` 에 mp3로 넣습니다.
아이패드에서는 이 녹음을 재생하고, 녹음이 없는 문장만 iPad 내장 음성으로 읽습니다.

**만들어 두는 음성 (1,029개, 약 13MB)**

| 경로 | 내용 |
|---|---|
| `en/word/`, `ko/word/` | 단어 264개 (영어) + 한국어 뜻 |
| `en/letter/` | 알파벳 이름 A–Z |
| `en/snd/` | 파닉스 소리 87개 (b, sh, ee, igh, 이어 읽기 bl·st, 단어 가족 at·ig …). 실제 단어 녹음에서 그 소리만 잘라 만듦 |
| `en/story/`, `ko/story/` | 동화 40쪽 (영어 문장 + 한국어 해석) |
| `en/tok/` | 동화에서 단어를 눌렀을 때 읽어 주는 낱말 |
| `en/say/`, `ko/say/` | 안내·칭찬 말 ("B로 시작하는 그림은 뭘까?", "잘했어!" …) |

**읽어 주는 순서:** 영어 다음에 한국어. 예를 들어 단어 카드는 "apple → 사과 → A, /a/ /a/, apple", 동화는 영어 문장 → 한국어 해석 순서입니다.
설정의 **한국어** 항목으로 바꿀 수 있습니다: `글자 + 읽어주기` / `글자만` / `끄기`.

**음성 다시 만들기** (대사를 고쳤거나 마음에 안 드는 소리가 있을 때)
```powershell
cd "E:\1_WORK\게임 기획들\catstory\tools"
.\make_voices.bat
```
- 인자 없이 실행하면 없는 음성만 만듭니다. 한 문장마다 후보 8개를 만들고, 받아쓰기·길이·잡음 검사를 해서 가장 좋은 것을 남깁니다.
- `.\make_voices.bat --match ko/word/` 처럼 경로 일부를 주면 그 부분만 다시 만듭니다.
- `.\make_voices.bat --only ko/word/apple` 은 한 개만 다시 만듭니다.
- `.\make_voices.bat --audit --fix` 는 전부 검사해서 불합격한 것만 다시 만듭니다.
- 파닉스 소리(`en/snd/`)는 `tools/make_sounds.py` 가 따로 만듭니다. 위 명령으로는 덮어쓰지 않습니다.
- 목소리 설명(VoiceDesign 지시문)과 대사는 `js/voice.js` 에 있습니다. 고친 뒤 bat을 다시 실행하면 됩니다.

> 생성에는 ComfyUI v044의 Python(3.13 + CUDA torch)을 그대로 빌려 씁니다. ComfyUI에는 아무것도 설치하지 않습니다.
> qwen3-tts 폴더에 빠져 있던 `onnxruntime`, `platformdirs` 는 이 모델에서 쓰지 않아 실행할 때 빈 모듈로 대신합니다.

**알아 둘 점**
- **파닉스 소리**(/b/, /sh/, -at …)는 `tools/snd_src/` 의 단어 녹음에서 잘라 낸 것입니다. 어색한 소리는 `make_sounds.py` 에서 자르는 위치를 고친 뒤 `--only sh` 처럼 그 소리만 다시 만드세요.
- 음성은 받아쓰기 프로그램과 측정값으로 검사했고 사람이 전부 들어 보지는 않았습니다.
- **VoiceDesign은 매번 목소리를 설명으로 새로 만드는 방식**이라, 클립마다 음색이 조금씩 다를 수 있습니다.
  완전히 같은 목소리가 필요하면 Qwen3-TTS **Base** 모델(목소리 복제용)을 추가로 받아 한 목소리로 맞추는 방법이 있습니다.

## 🛠 수정하기
학습 내용은 모두 `js/data.js` 한 파일에 있습니다.
- 단어 추가: `W('id', '한국어', '이모지', '그림 프롬프트', '소리 조각')` 을 넣고, `js/world/words/` 에 같은 id로 3D 모형을 만듭니다. 모형이 없으면 이모지가 나옵니다.
- 스테이지 추가: `CHAPTERS` 배열에 항목을 넣습니다.
- 동화 추가: `STORIES` 에 쪽을 추가합니다.

모형은 http://localhost:8000/tools/viewer.html?ids=apple,cat 처럼 주소에 id를 적어 확인합니다.

```
catstory/
├ index.html            게임
├ assets.html           내 그림 넣기 · 프롬프트
├ css/                  style.css(화면), activities.css(카드·퀴즈)
├ js/data.js            ★ 학습 내용·프롬프트·설정
├ js/voice.js           ★ 음성 대사표(영/한) · 목소리 설명
├ js/core.js            저장·그림·효과음·음성 재생
├ js/music.js           동네별 배경 음악 (코드로 연주)
├ js/game.js            화면·지도·동화·도감·설정
├ js/activities.js      단어 카드·퀴즈·철자·따라 쓰기·결과
├ js/letters.js         따라 쓰기 획 순서
├ js/scene3d.js         3D 산책 (카메라·조작·진행)
├ js/world/             3D 세계
│  ├ kit.js             모형 만드는 도구
│  ├ layout.js          골목 모양 · 길 찾기
│  ├ themes.js          동네 8곳의 빛과 색
│  ├ momo.js            모모
│  ├ city/              건물·거리·하늘·소품·이웃과 자동차
│  ├ words/             단어 모형 264개
│  ├ diorama.js         동화 장면을 움직이는 무대
│  └ stories/           동화 8편 40쪽
├ vendor/three.min.js   three.js r188 (MIT)
├ assets/audio/         녹음된 음성
├ sw.js, sw-files.js    오프라인용 저장
└ tools/                make_voices.bat(음성), make_sounds.py(파닉스 소리), stamp.py(올리기 전 버전 찍기),
                        viewer.html(모형 보기), photos.html(동네 사진 찍기), optimize_images.py, make_icons.py
```

## 사용한 것
- [three.js](https://threejs.org) r188, MIT 라이선스 (`vendor/three.LICENSE.txt`)
- 글꼴: Jua, Andika, Bungee (SIL Open Font License 1.1, `assets/fonts/OFL-*.txt`). 게임에 나오는 글자만 담아 넣었으므로, 새 한글 문구를 추가하면 `python tools/make_fonts.py` 를 다시 실행하세요
