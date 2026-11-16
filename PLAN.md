# realtime-lab — 작게 가는 계획 (v2)

> 레포 루트에 `PLAN.md`로 두고, 7장은 `CLAUDE.md`에 복사한다.
> 기간: 11/15(일) ~ 11/18(수), 4일. 11/18 또는 11/19 제출.

---

## 0. 한 줄 정의

**"AI 이미지 생성 결과를 여러 명이 같은 보드에서 실시간으로 다루면 어떤 문제가 생길까?"를 직접 작게 만들어보며 확인하는 학습용 사이드 프로젝트.**

- 넥슨 공고(멀티모달 생성형 AI, 실시간 협업)를 보고 직접 경험해본 적이 없어 **공부 목적으로 만들었다**고 그대로 밝힌다.
- 기능은 최소, 대신 **트러블슈팅 2개**를 수치와 함께 남긴다.

---

## 1. 정한 것 (바꾸고 싶으면 여기만 고치면 됨)

| #   | 결정            | 선택                                                                                             | 이유                                                                             |
| --- | --------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| 1   | 무엇을 만드나   | 공유 보드 + 카드 드래그 + 카드별 "가짜 이미지 생성"                                              | 공고의 캔버스, 드래그, 생성, 협업을 가장 작게 담음                               |
| 2   | 서버            | `@y/websocket-server@0.1.1`의 `setupWSConnection`을 내 Node 서버에 붙임 (서버 파일 1개, 약 50줄) | 서버를 처음부터 짜지 않음. 대신 그 소스(`utils.js`, 약 300줄)를 공부 자료로 읽음 |
| 3   | 클라이언트 상태 | Zustand 없이 **Y.Doc을 직접 구독** (`useSyncExternalStore`)                                      | 바인딩까지 만들면 커짐                                                           |
| 4   | AI              | **가짜 생성기** (랜덤 지연 1~8초, 20% 실패, 노이즈 PNG)                                          | 비용 0, 문제 재현에는 충분                                                       |
| 5   | 트러블슈팅      | ① 이미지를 문서에 넣으면 무거워짐 ② 요청자가 나가면 '생성 중'이 남음                             | 둘 다 공고의 "생성 + 협업"과 직접 연결                                           |
| 6   | 배포            | **안 함.** 데모 GIF + 로컬 실행 방법만                                                           | 서버 호스팅 고민 제거                                                            |
| 7   | 레포            | 새 public 레포, 단일 앱 (workspace 안 씀)                                                        | 작게                                                                             |

**하지 않는 것**: 순수 WebSocket 버전 따로 만들기, Zustand 바인딩, 줌/팬, 로그인, 실제 AI API, DB, 배포, 노드/엣지 형태, 넥슨 과제 코드 재사용

---

## 2. 구조

```
realtime-lab/
├── server/
│   └── index.ts        http(이미지 업로드·서빙) + WebSocket(Yjs) 한 파일, port 1234
├── src/
│   ├── yjs/
│   │   ├── doc.ts      Y.Doc, WebsocketProvider, awareness 생성
│   │   └── useCard.ts  카드 하나만 구독하는 훅 (useSyncExternalStore)
│   ├── fake/
│   │   └── generate.ts 가짜 생성기
│   ├── components/
│   │   ├── Board.tsx
│   │   ├── CardView.tsx
│   │   └── DebugPanel.tsx  측정값 표시 (문서 크기, 동기화 시간)
│   └── main.tsx
├── docs/
│   └── troubleshooting/
│       ├── 01-image-in-doc.md
│       └── 02-orphaned-generation.md
└── README.md
```

### 버전 고정

| 패키지                    | 버전                                                          |
| ------------------------- | ------------------------------------------------------------- |
| yjs                       | 13.6.x                                                        |
| y-websocket               | 3.1.x (클라이언트)                                            |
| @y/websocket-server       | **0.1.1** (최신 0.1.5는 yjs 14 prerelease에 의존해서 안 맞음) |
| y-protocols               | 1.0.x                                                         |
| ws                        | 8.x                                                           |
| react / vite / typescript | 19 / 8 / 5                                                    |

설치 후 `pnpm why yjs`(또는 `npm ls yjs`)로 **yjs가 한 벌만** 있는지 확인한다.
(두 벌이면 Yjs가 경고를 내고 동기화가 깨질 수 있다. 채널톡 2편의 모듈 중복 로딩 문제와 같은 종류.)

### 서버 뼈대 (참고용)

```ts
// server/index.ts
import http from "node:http";
import { WebSocketServer } from "ws";
import { setupWSConnection } from "@y/websocket-server/utils";

const server = http.createServer((req, res) => {
  // POST /assets  → 바디 저장, sha256을 이름으로, { url } 반환   (트러블슈팅 ①의 해결 단계에서 추가)
  // GET  /assets/:hash → 저장된 이미지 반환
});

const wss = new WebSocketServer({ noServer: true });
wss.on("connection", setupWSConnection);
server.on("upgrade", (req, socket, head) => {
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
});
server.listen(1234);
```

### 데이터 모델

```ts
// ydoc.getMap('cards') 안에 카드별 Y.Map
type Card = {
  id: string;
  x: number;
  y: number;
  status: "idle" | "generating" | "done" | "failed";
  imageData?: string; // ① 재현용 (base64 직접 저장, 일부러 나쁜 방식)
  imageUrl?: string; // ① 해결 후 (참조만 저장)
  ownerClientId?: number; // ② 생성을 요청한 클라이언트
  requestId?: string;
};

// awareness (문서에 저장 안 됨)
type Presence = {
  name: string;
  color: string;
  cursor?: { x: number; y: number };
};
```

---

## 3. 일정

### Day 1 — 11/15(일): 공부 + 동기화되는 보드

**공부 (3시간 안쪽)**

- MDN WebSocket API: 연결 과정(HTTP 업그레이드), 이벤트, close 코드
- docs.yjs.dev: Y.Doc, Y.Map, Document Updates, Awareness
- `@y/websocket-server@0.1.1`의 `src/utils.js` 전부 읽기
  - 접속 시 sync step 1/2 (state vector로 빠진 부분만 주고받기)
  - awareness 중계
  - 30초 ping, 연결 종료 시 그 사람의 awareness 삭제
- 채널톡 기술블로그 동시편집 1편·2편 (같은 흐름을 실제 서비스에서 어떻게 했는지)

**구현**

- [ ] 레포 세팅, 버전 고정 설치, yjs 한 벌 확인
- [ ] 서버 파일 (WebSocket 부분만)
- [ ] 보드에 카드 추가 + 드래그 → 탭 2개에서 동기화
- [ ] awareness로 상대 커서와 이름 표시
- [ ] 드래그 중에는 awareness로만 위치를 보내고, 드롭할 때만 문서에 쓰기 (문서 업데이트 수 비교해서 한 줄 메모)

**끝 조건**: 탭 2~3개에서 카드와 커서가 실시간으로 보임

---

### Day 2 — 11/16(월): 트러블슈팅 ① 이미지를 문서에 넣으면?

- [ ] 가짜 생성기 + 카드 "생성" 버튼 + 상태 표시
- [ ] **재현**: 결과 PNG를 base64로 `imageData`에 저장
- [ ] **측정** (DebugPanel에 표시)
  - 이미지 1장 저장 시 update 크기
  - 이미지 1 / 5 / 10장일 때 `Y.encodeStateAsUpdate(doc).byteLength`
  - 새 탭이 들어와서 provider `sync` 이벤트까지 걸린 시간
  - 이미지를 지운 뒤 문서 크기가 줄어드는지
- [ ] **해결**: 서버에 `POST /assets`, `GET /assets/:hash` 추가 → 문서에는 `imageUrl`만 저장
- [ ] **같은 측정 반복**, 전후 비교
- [ ] 새로 생긴 문제 한 줄: 업로드는 실패했는데 카드는 완료로 보이면? (처리 방식 기록)
- [ ] `docs/troubleshooting/01-image-in-doc.md` 작성

---

### Day 3 — 11/17(화): 트러블슈팅 ② 요청자가 나가면?

- [ ] **재현**: 생성은 요청한 탭에서 돌고, 상태(`generating`, `ownerClientId`)만 문서에 씀 → 생성 중에 그 탭을 닫음 → 다른 탭에서 계속 `generating`인지 확인
- [ ] **해결**: awareness에서 `ownerClientId`가 사라지면 그 카드를 `failed`(재시도 가능)로 바꿈
  - 결정할 것: 남은 사람 여러 명이 동시에 바꾸면? (같은 값이라 괜찮은지 / clientID가 가장 작은 한 명만 처리할지) → 고른 이유 기록
  - 재시도는 `failed` 카드만, 새 `requestId`로
- [ ] **측정**: 감지까지 걸린 시간
  - 탭 정상 종료
  - DevTools Offline (네트워크만 끊김)
  - 소스상 서버 ping 주기와 awareness 만료가 30초라 둘이 다를 것으로 **예상** → 실제 값을 재서 기록
- [ ] `docs/troubleshooting/02-orphaned-generation.md` 작성

---

### Day 4 — 11/18(수): 정리 + 서류

- [ ] README: 왜 만들었나(공부 목적) / 구조 그림 / 실행 방법 / 트러블슈팅 2개 요약 표 / 한계
- [ ] GIF 1개: 탭 2개 동시 드래그 → 생성 → 요청자 탭 닫기 → 다른 탭에서 '재시도 가능'
- [ ] 서류 수정 (6장)
- [ ] 공고 열려 있는지 확인 후 제출 (늦어도 11/19)

**밀리면**: Day 1의 "드래그 중 awareness" 메모 → ①의 "새로 생긴 문제" 순으로 버린다. **①②의 재현·해결·측정은 버리지 않는다.**

---

## 4. 트러블슈팅 기록 템플릿

```md
# 제목

## 상황

무엇을 만들다가

## 가설

이럴 것 같았다 (왜)

## 재현

단계

## 관찰 (수치)

실제로 본 것. 예상과 다르면 다르다고 쓴다.

## 원인

소스/문서 근거

## 해결

한 것, 버린 대안과 이유

## 해결 후 수치

## 한계
```

**규칙: 실제로 측정한 값만 쓴다. 측정 안 했으면 비워둔다.**

---

## 5. 면접에서 받을 질문 (Day 1~3 하면서 답 만들어두기)

- WebSocket은 HTTP와 어떻게 다르게 연결되나? SSE나 폴링 대신 왜 WebSocket인가?
- ping/pong은 왜 필요한가?
- Yjs는 무엇을 보장하고 무엇은 보장하지 않나?
- 같은 카드를 두 명이 동시에 옮기면 Yjs에서 누가 이기나? 시간 순서인가?
- awareness와 문서는 왜 분리되어 있나? 커서를 문서에 넣으면?
- 새로 들어온 사람은 어떻게 기존 상태를 받나? (state vector)
- 이미지를 참조로 바꾸면 생기는 새 문제는?
- 요청자 이탈 감지 시간이 상황마다 다른 이유는? 더 빠르게 하려면 무엇을 포기하나?
- 생성 작업을 서버가 맡으면 무엇이 달라지나? 이번엔 왜 안 했나?

---

## 6. 서류 문장 뼈대 ([ ]는 측정 후 채움)

> 공고에서 생성형 AI 결과물을 실시간으로 함께 다루는 제작 도구를 만든다는 내용을 보고, 직접 경험해본 적이 없어 작은 사이드 프로젝트로 공부해봤습니다. 여러 명이 같은 보드에서 카드를 옮기고 가짜 이미지를 생성하는 앱을 Yjs와 WebSocket으로 만들며 두 가지 문제를 직접 겪었습니다. 첫째, 생성된 이미지를 문서에 그대로 담자 새 참여자의 초기 동기화가 [측정값]까지 늘어났고, 문서에는 이미지 주소만 두고 파일은 HTTP로 분리해 [측정값]으로 줄였습니다. 둘째, 생성을 요청한 사람이 탭을 닫으면 다른 사람 화면에 '생성 중'이 계속 남았는데, awareness로 요청자의 접속 여부를 감지해 재시도 가능 상태로 바꿔 해결했습니다. 이 과정에서 [관찰: 정상 종료와 네트워크 끊김의 감지 시간 차이 등]도 확인했습니다.

→ 자소서 Q3 마지막 문단("WebSocket이나 Yjs… 경험 없음")을 이 문단으로 교체
→ 프로젝트 이력에 레포 링크와 함께 한 줄 추가

---

## 7. Claude Code 작업 규칙 (→ CLAUDE.md)

```md
# realtime-lab

학습용 사이드 프로젝트. 기능보다 docs/troubleshooting 기록이 중요하다.

## 진행 방식

- PLAN.md의 체크리스트 한 항목씩만 진행한다. 다음 항목 코드는 미리 만들지 않는다.
- 각 항목은 plan 모드로 계획을 먼저 보여주고, 승인 후 구현한다.
- 구현 후 "무엇을 하는 코드인지 / 어떤 순서로 동작하는지 / 장단점"을 짧게 설명한다.
- 내가 이해하고 승인하기 전에는 커밋하지 않는다.

## 고정

- yjs 13.6.x, y-websocket 3.1.x, @y/websocket-server 0.1.1 — 버전 올리지 않는다
- Zustand, DB, 로그인, 줌/팬, 실제 AI API, 배포 설정 추가 금지
- 서버는 server/index.ts 한 파일

## 기록

- 측정값과 관찰을 추측으로 채우지 않는다. 실행 결과가 없으면 비워둔다.
```

---

## 8. 첫 프롬프트

```
PLAN.md와 CLAUDE.md를 읽어줘.
Day 1 구현의 첫 항목(레포 세팅, 버전 고정 설치, yjs 한 벌 확인)만 할 거야.
plan 모드로 계획부터 보여줘.
```
