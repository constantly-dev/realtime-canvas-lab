# realtime-lab

학습용 사이드 프로젝트. 기능보다 docs/troubleshooting 기록이 중요하다.
작업 목록과 일정은 PLAN.md에 있다.

## 진행 방식

- PLAN.md의 체크리스트 한 항목씩만 진행한다. 다음 항목 코드는 미리 만들지 않는다.
- 각 항목은 plan 모드로 계획을 먼저 보여주고, 승인 후 구현한다.
- 구현 후 "무엇을 하는 코드인지 / 어떤 순서로 동작하는지 / 장단점"을 짧게 설명한다.
- 내가 이해하고 승인하기 전에는 커밋하지 않는다.

## 고정

- 패키지 매니저: pnpm / 서버 실행: tsx
- yjs 13.6.x, y-websocket 3.1.x, @y/websocket-server 0.1.1 — 버전 올리지 않는다
- yjs는 한 벌만 설치되어야 한다 (pnpm why yjs로 확인)
- 서버는 server/index.ts 한 파일
- Zustand, DB, 로그인, 줌/팬, 실제 AI API, 배포 설정 추가 금지
- PLAN.md, CLAUDE.md는 지우거나 덮어쓰지 않는다

## 기록

- 측정값과 관찰을 추측으로 채우지 않는다. 실행 결과가 없으면 비워둔다.
