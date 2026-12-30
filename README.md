# 보드게임방

브라우저에서 바로 하는 3D 보드게임 카페. 방을 만들고, 책장에서 게임 상자를 꺼내 고르고, 같은 테이블에 둘러앉아 플레이한다. 빈자리는 AI가 채운다.

## 실행

```bash
npm install
npm run dev        # 개발: http://localhost:5173
npm run build && npm start   # 실제 서비스: http://localhost:3000 (PORT로 변경)
npm test           # 규칙 엔진과 방 진행 테스트
npm run build:demo # 서버 없이 AI와만 하는 HTML 파일 하나 (dist-demo/index.html)
```

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Nabi-buter/boardgame)

친구와 하려면 인터넷에 서버를 올려야 한다. `render.yaml`(Render)이나 `Dockerfile`(그 밖의 서비스)을 쓰면 된다.
방 정보는 서버 메모리에만 있으므로 **서버는 한 대만** 띄워야 하고, 재시작하면 열려 있던 방은 사라진다.

## 흐름

1. **방**: 방 만들기(공개/비공개), 코드로 참가, 온라인으로 찾기. 방장은 AI를 추가하고 내보낼 수 있다. 최대 8명.
2. **책장**: 현재 인원에 맞는 게임이 꽂힌다. 위의 인원 버튼으로 더 적은 인원의 책장으로 넘어간다. 상자를 누르면 3D로 돌려 보고, 방장은 시작하고 나머지는 추천한다.
3. **플레이**: 시점을 자유롭게 돌리며, 카드나 말, 판의 칸을 직접 눌러 진행한다.

책장 단계부터 들어온 사람은 이번 판을 관전하고 다음 게임 고르기부터 참가한다. 연결이 끊기면 60초 동안 자리를 지키고, 그 사이 차례는 AI가 대신 둔다.

## 들어 있는 게임

| 게임 | 인원 | 비슷한 재미 |
| --- | --- | --- |
| 은하 부동산 | 2~6 | 부루마블 |
| 숫자 잇기 | 2~4 | 루미큐브 |
| 달빛 해적선 | 4~8 | 뱅! |
| 새싹 섬 | 2~4 | 카탄 |
| 물약 공방 | 2~4 | 스플렌더 |
| 철길 잇기 | 2~5 | 티켓 투 라이드 |
| 양 떼 몰이 | 2~8 | 젝스님트 |
| 비밀 금고 | 2~4 | 다빈치 코드 |
| 진주와 문어 | 3~6 | 스컬 |
| 분식 한 상 | 2~5 | 스시고 |
| 황금 광산 | 2~5 | 라스베가스 |
| 토끼 울타리 | 2~4 | 쿼리도 |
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

### 게임 추가하기

1. `shared/games/`에 `GameEngine`을 구현하고 `games/index.ts`에 등록한다. 숨겨야 할 정보는 `view()`에서 뺀다.
2. `client/three/views/`에 `TableView`를 상속해 '지금 있어야 할 물건 목록'을 돌려주는 `layout()`을 만들고 `stage.ts`의 `VIEWS`에 등록한다.
3. 안내와 버튼은 `client/ui/prompts.tsx`에, 소개는 `catalog.ts`에, 자세한 규칙은 `rules.ts`에 적는다. 표지는 `client/assets/covers/`에 둔다.

## 표지와 글꼴

상자 표지는 모두 이 프로젝트용으로 3D 장면을 만들어 렌더링한 원본이다. 시판 보드게임의 표지, 로고, 카드 문구, 캐릭터는 저작권과 상표권이 있어 쓰지 않았다. 새 게임들은 잘 알려진 장르의 재미를 참고해 이름, 배경, 카드, 숫자를 새로 짰고, 유명한 게임 이름은 취향을 고르는 데 도움이 되도록 설명에만 나온다.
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
