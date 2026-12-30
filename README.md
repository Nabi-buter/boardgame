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

친구와 하려면 인터넷에 서버를 올려야 한다. `render.yaml`(Render)이나 `Dockerfile`(그 밖의 서비스)을 쓰면 된다.
방 정보는 서버 메모리에만 있으므로 **서버는 한 대만** 띄워야 하고, 재시작하면 열려 있던 방은 사라진다.

## 흐름

1. **방**: 방 만들기(공개/비공개), 코드로 참가, 온라인으로 찾기. 방장은 AI를 추가하고 내보낼 수 있다. 최대 8명.
2. **책장**: 현재 인원에 맞는 게임이 꽂힌다. 위의 인원 버튼으로 더 적은 인원의 책장으로 넘어간다. 상자를 누르면 3D로 돌려 보고, 방장은 시작하고 나머지는 추천한다.
3. **플레이**: 시점을 자유롭게 돌리고, 물건을 누르면 집어 들어 볼 수 있다.

책장 단계부터 들어온 사람은 이번 판을 관전하고 다음 게임 고르기부터 참가한다. 연결이 끊기면 60초 동안 자리를 지키고, 그 사이 차례는 AI가 대신 둔다.

## 구조

| 위치 | 하는 일 |
| --- | --- |
| `shared/catalog.ts` | 책장에 꽂히는 게임 목록과 설명 |
| `shared/games/` | 게임 규칙과 AI. 화면과 무관하다 |
| `shared/hub.ts` | 방, 추천, 차례, AI 진행. 서버와 체험판이 함께 쓴다 |
| `server/` | HTTP + WebSocket |
| `client/three/` | 3D 장면. 표지 그림은 `covers.ts`, 게임별 테이블은 `views/` |
| `client/ui/` | 버튼과 패널 |

### 게임 추가하기

1. `shared/games/`에 `GameEngine`을 구현하고 `games/index.ts`에 등록한다. 숨겨야 할 정보는 `view()`에서 뺀다.
2. `client/three/views/`에 `GameView`를 만들고 `stage.ts`의 `VIEWS`에 등록한다.
3. 버튼이 필요하면 `client/ui/play.tsx`에 넣고, `catalog.ts`에서 `ready: true`로 바꾼다.

## 표지와 글꼴

상자 표지는 모두 이 프로젝트용으로 코드로 그린 원본이다. 시판 보드게임의 표지, 로고, 이름은 저작권과 상표권이 있어 쓰지 않았다.
글꼴은 Black Han Sans(SIL OFL 1.1, `client/fonts/OFL.txt`).
