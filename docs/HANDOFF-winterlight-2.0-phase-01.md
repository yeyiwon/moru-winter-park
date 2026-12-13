# WINTERLIGHT 2.0 Phase 01 — 인수인계 (Claude → ChatGPT/Codex)

작성 2026-12-13 10:30 KST. 이 문서만 읽고 이어서 작업할 수 있도록 썼다. 여기 적힌 내용도 그대로 믿지 말고 "독립 검증 요청" 항목부터 직접 확인해 달라.

## 한 줄 상태

Phase 01-A(데스크톱 마우스 룩·이동), 야외 기본 구도 변경, 01-B(모바일 가로 조작)를 구현했고 자동 검사와 에뮬레이션 브라우저 검사는 통과했다. **실제 GPU 화면과 실물 휴대폰에서는 한 번도 실행되지 않았고, 사용자 검수도 아직 없다.**

## 저장소 위치

| 항목 | 값 |
|---|---|
| GitHub | `yeyiwon/moru-winter-park` (공개), `main` = `1654906` (v66) |
| 작업 브랜치 | `winterlight-2.0/phase-01-immersive-control` |
| 브랜치 위치 | **Mac 로컬 `~/Dev/moru-winter-park`에만 있다. GitHub에 push하지 않았다.** |
| 브랜치 커밋 | `main` 위에 12개. 이 문서를 추가한 커밋이 HEAD이고 바로 앞이 `e27eebc` |
| 운영 배포 | 하지 않았다. 공식 주소는 v66 상태 그대로다 |

ChatGPT 웹에서는 이 브랜치가 보이지 않는다. Mac에서 실행되는 Codex는 위 폴더를 바로 열 수 있다. GitHub에서 작업하려면 사용자가 먼저 브랜치를 push해야 한다.

## 사용자가 확정한 것 (바꾸지 말 것)

- 기존 프로젝트를 폐기하거나 처음부터 다시 만들지 않는다.
- 겨울, 눈, 빛, 휴식, 불꽃놀이가 정체성이다. 스키장, 료칸, 천문대, 불꽃놀이 공간을 발전시킨다.
- 료칸 내부 수족관은 유지하고 별도 아쿠아리움은 추가하지 않는다. PELAGIA·돌고래 프로젝트와 병합하지 않는다.
- 공간 규모보다 그래픽, 조작감, 몰입감, 디테일을 우선한다.
- **3인칭 유지 + FPS식 마우스 룩.** 1인칭 전환이 아니다.
- 이번 Phase에서 새 공간 추가, 전체 디자인 변경, 엔진 교체·마이그레이션, 운영 배포를 하지 않는다.
- iOS Safari 제한 때문에 화면 방향 강제 잠금과 전체 화면 API에 의존하지 않는다.
- 단계마다 사용자 검수 후 다음 단계로 넘어간다.

사용자는 01-A 보고 뒤 "알아서 잘 하도록"이라고 답했다. 그래서 기본 구도 선택과 01-B 진행은 Claude가 결정했다. 사용자가 직접 화면을 보고 승인한 것은 아니다.

## 프로젝트 구조에서 알아야 할 것

- Three.js r170 `WebGLRenderer`, 번들러 없는 vanilla ES 모듈. **소스가 `dist/`에 직접 있다.** 빌드 산출물이 아니다.
- 코드가 한 줄에 길게 압축된 스타일이다. 수정은 정확한 문자열 치환으로 하고 줄 전체를 다시 쓰지 않는 편이 안전하다.
- `dist/sw.js`에 스크립트 목록이 있다. 새 모듈 파일을 만들면 목록과 배포 예산에 영향을 준다. 이번 작업은 새 `dist` 모듈을 만들지 않았다.
- `AGENTS.md` 규칙: 변경마다 README, CHANGELOG, 관련 docs를 함께 갱신한다. 측정하지 않은 성능은 UNKNOWN으로 적는다.
- 서버는 `dist/movement.js`의 `canStandAt`만 가져다 쓴다(`server/api.js`, `server/pose-validation.js`). 이동 로직을 바꿔도 결과 좌표가 `canStandAt`을 통과하면 서버 검증과 충돌하지 않는다.

## 구현한 것

| 영역 | 내용 | 파일 |
|---|---|---|
| 시점 응답 | `cameraPolicy.orbit(dx,dy,renderedYaw)`가 실제 적용한 `{yaw,pitch}`를 반환하고, `park.js`가 그 값을 화면 시점에 같은 프레임에 더한다. 자동 변화(스키 추적, 실내 전환, 트리 프레이밍)의 보간은 그대로 | `camera-policy.js`, `park.js` |
| 마우스 룩 | `createMouseLook` 연결. 커서가 풀린 상태의 클릭: 가까운 좌석·장식·시설이면 기존 동작, 그 외는 포인터 잠금. 잠금 중 클릭은 동작 없음. Esc·설정·지도·채팅·트리 장식·창 이탈·텍스트 포커스에서 해제. 메뉴가 열린 채 마우스가 움직이면 회전하지 않고 잠금 해제 | `game-input.js`, `park.js` |
| 잠금 거부 처리 | 해제 후 1.5초 안의 거부는 무시. 그 밖의 연속 2회 거부에서만 드래그로 전환 | `game-input.js` |
| 설정 | `시점 조작`(`mouse`/`drag`), `시점 감도` 40~200%. `localStorage`: `winter-look-mode`, `winter-look-sensitivity`. 정밀 포인터 기기의 기본값은 `mouse` | `game-input.js`, `index.html`, `ui-system.css` |
| 감도 기준 | `lookScale`: 마우스 0.0024rad/count, 드래그·터치 0.004rad/px. `clampLookDelta`: 이벤트당 ±200 | `game-input.js` |
| 클릭 이동 | `tapWorld(e,{travel})`가 처리 여부를 반환. 마우스 룩 모드에서는 빈 땅 클릭 이동 없음. 드래그 모드와 터치는 유지 | `park.js` |
| 이동 | `approachVelocity`: 가속 11/s, 감속 16/s. `moveOnGround`: 두 축이 모두 막히면 ±35°, ±70°로 돌린 스텝을 시도하고 한쪽만 열려 있을 때만 미끄러짐 | `movement.js` |
| 야외 기본 구도 | 거리 16.5→11, 내려다보는 각 0.48→0.22rad, FOV 50→55, 초점 높이 0.45→1.3. 실내는 `interiorFocusHeight` 0.45와 기존 각도·거리 유지 | `camera-policy.js` |
| 모바일 HUD | 리퀴드 글래스 스타일(틴트·테두리·하이라이트). 실제 `backdrop-filter`는 `:root[data-render-quality=high]`에서만 | `mobile-ui.css` 끝의 `/* v67 touch HUD` 블록 |
| HUD 약화 | `createHudIdle`: 모든 손가락이 4초간 떨어지면 `body.hud-idle` | `game-input.js` |
| 세로 안내 | `createRotateHint`: 세로 + coarse 포인터에서 세션당 한 번, 7초. `sessionStorage: winter-rotate-hint` | `game-input.js`, `index.html` |

원래 있던 것(다시 만들지 않음): 조이스틱, 달리기 토글, 점프, 제동, 포인터별 소유권, 핀치 줌, Safe Area, DPR 상한, `render-budget.js`의 자동 품질 4단계.

## 검증 상태

| 항목 | 결과 |
|---|---|
| `npm test` | 615/615 (v66 기준 598) |
| `npm run check`, `npm run build:vercel`, `npm run test:budget` | 통과 |
| `scripts/verify-immersive-control.mjs` (PC) | 22/22 |
| `scripts/verify-mobile-landscape.mjs` (터치) | 23/23 |

브라우저 검사 환경은 **Linux 헤드리스 Chrome + 소프트웨어 렌더링(llvmpipe, 약 3fps)** 이다. 동작의 정확성만 확인했다.

**UNKNOWN (아무도 확인하지 않음)**
- 실제 GPU에서의 프레임, 부드러움, 마우스 룩의 멀미 여부
- Safari, Firefox, Windows의 포인터 잠금
- 실물 iPhone, Android 전부: 노치·홈 인디케이터 여백, iOS Safari 주소창, 터치 지연, 발열, 배터리, `high` 품질에서의 blur 비용
- 낮아진 구도에서 벽·가로등에 카메라가 당겨지는 빈도. 탑승과 트리 장식은 자동 검사로만, 스키는 출발 화면까지만 확인
- 미끄러짐을 실제 화면에서 장애물별로 걸어 본 것

## 실행과 검증 명령

```sh
cd ~/Dev/moru-winter-park
npm ci
npm run dev          # http://127.0.0.1:4173, 로컬 SQLite 사용
npm test
git checkout qa/scene-metrics.json   # 테스트가 이 파일을 다시 쓴다. 커밋하지 말 것

# 브라우저 검사 (Mac의 실제 Chrome 사용 시 CHROME_ARGS 없이)
PLAYWRIGHT_MODULE=<playwright-core 경로>/index.mjs node scripts/verify-immersive-control.mjs
PLAYWRIGHT_MODULE=<playwright-core 경로>/index.mjs node scripts/verify-mobile-landscape.mjs
```

기존 검사 스크립트들은 `/Users/yeiwon/Documents/Codex/winter-qa-tools/node_modules/playwright-core`를 쓴다. 새 스크립트 두 개는 `PLAYWRIGHT_MODULE`, `CHROME_PATH`, `CHROME_ARGS`, `PROFILE_URL`, `QA_OUTPUT` 환경변수를 받는다. localhost만 허용한다.

## 독립 검증 요청

Claude의 판단이 들어간 부분이다. 동의하지 않으면 근거와 함께 되돌려도 된다.

1. **마우스 룩 모드에서 빈 땅 클릭 이동을 없앤 것.** 같은 클릭이 잠금과 이동을 동시에 맡을 수 없어서 내린 결정이다. 더 나은 조합이 있는지 본다.
2. **조준점과 잠금 중 클릭 상호작용을 넣지 않은 것.** 3인칭에서 화면 중앙이 캐릭터와 겹친다는 이유다.
3. **야외 기본 구도 수치.** 취향이 크게 작용한다. `camera-policy.js`의 `cameraDefaults` 한 줄이다. 실내 FOV도 50→55로 함께 넓어졌는데 실내 화면을 직접 보지는 않았다.
4. **미끄러짐 규칙.** 양쪽이 모두 열려 있으면 정면 충돌로 보고 멈춘다. 모서리에서 어색한 경우가 있는지 본다.
5. **`createMouseLook`이 `locked()` 상태의 mousemove에서 잠금을 해제하는 것.** 원격 이벤트로 대화상자가 뜨는 경우를 위한 것이다.
6. **글래스 HUD의 대비.** 밝은 눈 위에서 아이콘이 충분히 보이는지, 약화 42%가 과한지 본다.
7. `tests/runtime.test.mjs`의 jsdom은 정밀 포인터가 없다고 보고하므로 `drag` 모드로 시작한다. 마우스 룩 연결은 그 안에서 모드를 바꿔 확인한다.

## 남은 문제

- 옆걸음·뒷걸음 자세가 없다(캐릭터가 이동 방향으로 몸을 돌린다).
- 경사에 따른 속도 변화, 게임패드가 없다.
- 모바일 시점 드래그는 화면 전체에서 동작한다. 짧게 누르면 그 지점으로 걷기 시작할 수 있다.
- 스키 중에는 기존 규칙대로 설정 버튼이 숨겨져 감도를 바꿀 수 없다.
- 세로 화면은 가로 시야가 약 27°로 좁다.
- `scripts/dev-server.mjs`가 `127.0.0.1`에만 바인딩한다. 같은 Wi-Fi의 휴대폰에서 접속할 수 없다.

## 다음 작업 (우선순위)

1. **실기기 검수 경로 열기.** dev 서버에 `HOST` 환경변수를 추가해 LAN에서 접속할 수 있게 한다. 운영 DB가 아닌 로컬 SQLite를 계속 쓰는지 확인한다. Vercel preview는 운영 API를 프록시하므로 검수용으로 쓰지 않는다.
2. **사용자 검수 지원.** 실제 GPU의 PC 조작, 실물 휴대폰 가로·세로를 확인하고 결과를 `docs/immersive-control-v67.md`의 UNKNOWN 항목에 기록한다.
3. **검수 피드백 반영.** 구도, 감도 기본값, 클릭 이동, HUD 대비.
4. **01-C.** 기기별 품질 단계 점검, 그래픽 기술 한계, Unreal Engine 독립 버전 가능성 검토(검토만, 마이그레이션 없음).

## 하지 말 것

- `main`에 직접 커밋하거나 운영에 배포하지 않는다.
- 엔진 교체, 새 공간, 전체 디자인 변경을 시작하지 않는다.
- 서버, 실시간 프로토콜, DB 스키마, 월드 배치·충돌 데이터를 바꾸지 않는다.
- 에뮬레이션 결과를 실기기 결과로 적지 않는다.
- 사용자 검수 전에 01-C로 넘어가지 않는다.

## 관련 문서

- 변경·검증·한계 전체: `docs/immersive-control-v67.md`
- 설계: `docs/superpowers/specs/2026-12-13-immersive-control-design.md`
- 01-A 계획: `docs/superpowers/plans/2026-12-13-immersive-control-01a.md`
- 화면과 원시 결과: `qa/immersive-v67/` (PC), `qa/immersive-v67/mobile/`
- 이전 카메라 결정의 배경: `docs/stable-camera-v44.md`, `docs/ui-camera-comfort-v47.md`
