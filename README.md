# 보드게임방

브라우저에서 바로 하는 3D 보드게임 카페. 방을 만들고, 책장에서 게임 상자를 꺼내 고르고, 같은 테이블에 둘러앉아 플레이한다. 빈자리는 AI가 채운다.

## 실행

```bash
npm install
npm run dev        # 개발: http://localhost:5173
npm run build && npm start   # 실제 서비스: http://localhost:3000 (PORT로 변경)
npm test           # 규칙 엔진과 방 진행 테스트
npm run build:pages # GitHub Pages 버전 (dist-pages)
npm run build:demo # 서버 없이 AI와만 하는 HTML 파일 하나 (dist-demo/index.html)
```

## 배포

기본 브랜치에 올리면 `.github/workflows/pages.yml`이 시험을 돌리고 GitHub Pages에 배포한다.
GitHub Pages는 파일만 내어 주므로, 이 버전(`npm run build:pages`)에서는 **방장의 브라우저가 서버 노릇**을 한다(`client/p2p.ts`). 친구들은 방 코드로 방장을 찾아 WebRTC로 직접 이어진다. 서로를 찾을 때만 공개 Nostr 중계망을 거친다.

직접 연결이 막힌 통신망에서는 공개 중계 서버(HiveMQ, EMQX)를 거쳐 이어져요(`client/relay.ts`). 내용은 암호화해서 보내요. `test/net`은 서로 다른 컴퓨터 두 대로 실제 인터넷 연결을 확인하는 점검이에요.

- 방장이 창을 닫거나 나가면 방이 닫힌다. 새로고침은 괜찮다.
- 일부 회사·학교·이동통신망에서는 직접 연결이 막힐 수 있다.

늘 켜져 있는 서버가 필요하면 `Dockerfile`이나 `render.yaml`로 올린다. 방 정보는 메모리에만 있으므로 한 대만 띄운다.

## 흐름

1. **방**: 방 만들기(공개/비공개), 코드로 참가, 온라인으로 찾기. 방장은 AI를 추가하고 내보낼 수 있다. 최대 8명.
2. **책장**: 현재 인원에 맞는 게임이 꽂힌다. 인기순(한국 고등학생 기준으로 어림잡은 순서)과 가나다순으로 정렬할 수 있다. 위의 인원 버튼으로 더 적은 인원의 책장으로 넘어간다. 상자를 누르면 3D로 돌려 보고, 방장은 시작하고 나머지는 추천한다.
3. **플레이**: 시점을 자유롭게 돌리며, 카드나 말, 판의 칸을 직접 눌러 진행한다.

책장 단계부터 들어온 사람은 이번 판을 관전하고 다음 게임 고르기부터 참가한다. 연결이 끊기면 2분 30초 동안 자리를 지키고, 그 사이 차례는 AI가 대신 둔다.

## 들어 있는 게임

| 게임 | 인원 | 원작처럼 즐기는 게임 |
| --- | --- | --- |
| 황야의 결투 | 4~8 | 뱅! |
| 보석 상인 | 2~4 | 스플렌더 |
| 세계 한 바퀴 | 2~6 | 부루마블 |
| 숫자 잇기 | 2~4 | 루미큐브 |
| 개척자의 섬 | 2~4 | 카탄 |
| 철길 잇기 | 2~5 | 티켓 투 라이드 |
| 황소 줄 세우기 | 2~8 | 젝스님트 |
| 비밀 금고 | 2~4 | 다빈치 코드 |
| 장미와 해골 | 3~6 | 스컬 |
| 회전 초밥 | 2~5 | 스시고 |
| 카지노 거리 | 2~5 | 라스베가스 |
| 벽과 미로 | 2~4 | 쿼리도 |
| 땡! 과일종 | 2~6 | 할리갈리 |
| 공주의 편지 | 2~6 | 러브레터 |
| 블록 영토 | 2~4 | 블로커스 |
| 궁전의 타일 | 2~4 | 아줄 |
| 도형 파티 | 2~4 | 큐위클 |
| 번쩍 찾기 | 2~8 | 도블 |
| 펭귄 빙판 | 2~4 | 펭귄 얼음판 게임 |
| 성벽과 길 | 2~5 | 카르카손 |
| 괴수 대격돌 | 2~6 | 킹 오브 도쿄 |
| 가면 궁정 | 2~6 | 쿠 |
| 왕과 농노 | 4~8 | 달무티 |
| 마지막 한 장 | 2~8 | 우노 |
| 폭탄 77 | 2~8 | 로보77 |
| 바퀴벌레 떠넘기기 | 2~6 | 바퀴벌레 포커 |
| 저택의 비밀 | 3~6 | 클루 |
| 금광의 배신자 | 3~8 | 사보타지 |
| 황금 유적 | 3~8 | 잉카의 황금 |
| 작은 왕국 | 2~4 | 킹도미노 |
| 정상을 향해 | 2~4 | 캔트 스톱 |
| 원탁의 원정 | 5~8 | 레지스탕스 아발론 |
| 체스, 장기, 바둑(19줄) | 2 | |
| 윷놀이, 알까기 | 2~4 | |
| 도둑잡기 | 2~8 | |
| 고스톱 | 2~3 | |
| 블랙잭 | 2~7 | |
| 홀덤 | 2~8 | 텍사스 홀덤 |
| 인디언 포커 | 2~6 | |
| 섯다 | 2~6 | |
| 훌라 | 2~6 | |
| 도미노 | 2~4 | |
| 해적왕 | 2~8 | 스컬킹 |
| 사양할게요 | 3~7 | 노 땡스! |
| 김밥 고양이 만두 | 3~8 | 타코 캣 고트 치즈 피자 |
| 숫자 한 줄 | 2~8 | 스트림스 |
| 다섯 탐험대 | 2 | 로스트 시티 |
| 바다 위의 결투 | 2 | 배틀쉽 |
| 다섯 줄 카드 | 2~4 | 시퀀스 |
| 별 건너기 | 2~6 | 다이아몬드 게임 |
| 만칼라 | 2 | |
| 요트 다이스, 라이어 다이스 | 2~8 | |
| 원카드, 뱀과 사다리 | 2~6 | |
| 오목, 사목, 리버시 | 2 | |

## 구조

| 위치 | 하는 일 |
| --- | --- |
| `shared/catalog.ts` | 책장에 꽂히는 게임 목록과 설명 |
| `shared/rules.ts` | 상자를 꺼냈을 때 보이는 자세한 규칙 |
| `shared/games/` | 게임 규칙과 AI. 화면과 무관하다 |
| `shared/hub.ts` | 방, 추천, 차례, AI 진행. 서버와 체험판이 함께 쓴다 |
| `server/` | HTTP + WebSocket |
| `client/three/` | 3D 장면. 상자 인쇄면은 `covers.ts`, 게임별 테이블은 `views/` |
| `client/assets/` | 렌더링해 둔 표지, 재질, 방과 소품 모델 |
| `art/` | 위 그림을 만드는 Blender 스크립트 |
| `client/ui/` | 버튼과 패널 |

### 장면 검사

`npx vite --mode demo`를 켜고 `/test/scene/?ids=onecard,west`를 열면 AI끼리 게임을 돌리며 겹쳐서 떨리는 면과 제자리에 없는 물건을 찾아 준다. `ids`를 빼면 모든 게임을 본다.

같은 서버를 켠 채 Playwright가 있는 곳에서 `node test/scene/hunt.cjs castle:2,kaiju:6 26`을 돌리면 단추와 말을 마구 눌러 판을 끝까지 진행하며 멈춤과 오류를 찾고, `node test/scene/text.cjs west,gems`는 화면 글자와 단추 배치를 본다.

### 게임 추가하기

1. `shared/games/`에 `GameEngine`을 구현하고 `games/index.ts`에 등록한다. 숨겨야 할 정보는 `view()`에서 뺀다.
2. `client/three/views/`에 `TableView`를 상속해 '지금 있어야 할 물건 목록'을 돌려주는 `layout()`을 만들고 `views/index.ts`의 `VIEWS`에 등록한다.
3. 안내와 버튼은 `client/ui/prompts.tsx`에, 소개는 `catalog.ts`에, 자세한 규칙은 `rules.ts`에 적는다. 표지는 `client/assets/covers/`에 두고, `npx vite --port 5199`를 켠 채 `node art/boxes.cjs <게임>`으로 책장용 작은 그림(`client/assets/box/`)을 만든다. 이름, 인원, 시간을 바꿨을 때도 다시 만든다.
4. 그 게임만 쓰는 큰 그림은 `client/three/assets.ts`의 `EXTRA`에 적는다. 나머지 그림은 첫 화면이 뜬 뒤에 저절로 받는다.

## 표지와 글꼴

상자 표지는 모두 이 프로젝트용으로 3D 장면을 만들어 렌더링한 원본이다. 시판 보드게임의 표지, 로고, 카드 문구, 캐릭터는 저작권과 상표권이 있어 쓰지 않았다. 게임의 배경과 도구는 원작의 분위기를 따르되 이름, 카드 그림, 문구는 새로 만들었고, 유명한 게임 이름은 취향을 고르는 데 도움이 되도록 설명에만 나온다.
나무·천·가죽 재질, 화분·시계 같은 소품, 표지에 쓴 배·체스 말·랜턴은 [Poly Haven](https://polyhaven.com)의 CC0 자료다.
글꼴은 Black Han Sans(SIL OFL 1.1, `client/fonts/OFL.txt`).

### 그림 다시 만들기

게임을 실행하는 데는 필요 없다. 표지나 방을 고칠 때만 Python 3.11과 `bpy`(Blender 5), `pillow`를 설치하고 돌린다.

```bash
export PH=/tmp/ph ART_FONT=/path/to/BlackHanSans.ttf
python art/fetch.py $PH                     # 재질과 모델 받기
python art/covers.py /tmp/art 640 48        # 표지 장면 (뒤에 게임 id를 적으면 그것만)
python art/titles.py /tmp/titles            # 로고
python art/compose.py /tmp/art /tmp/titles client/assets/covers
python art/room.py /tmp/room 32             # 책장과 방, 구운 빛
python art/props.py /tmp/room               # 소품
# art/things.py: 표지와 작은 그림(client/assets/icons)이 함께 쓰는 모형들
python art/cards.py client/assets/tex       # 카드 앞면
```

`room.glb`와 `props.glb`는 `gltf-transform quantize`로 줄여 `client/assets/room/`에 넣었다.
