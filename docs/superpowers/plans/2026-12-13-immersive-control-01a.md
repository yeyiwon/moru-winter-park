# Immersive Control 01-A (데스크톱 마우스 룩·이동) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 3인칭 시점을 유지한 채 포인터 잠금 마우스 룩, 즉시 반응하는 시점 회전, 감도 설정, 미끄러지는 충돌 이동을 데스크톱에 적용한다.

**Architecture:** 시점 소유권은 기존 `camera-policy.js`에 둔다. 입력(`game-input.js`)이 회전량을 만들고 `park.js`가 정책이 돌려준 실제 적용량을 화면 시점에 같은 프레임에 더한다. 새 모듈 파일은 만들지 않는다(`sw.js` 스크립트 목록과 배포 예산을 건드리지 않기 위해).

**Tech Stack:** Vanilla JS ES modules, Three.js r170, `node --test` + jsdom, Playwright(헤드리스 Chrome).

**Spec:** `docs/superpowers/specs/2026-12-13-immersive-control-design.md`

## Global Constraints

- 3인칭 유지. 1인칭·게임패드 없음.
- 서버, 실시간 프로토콜, DB, 월드 배치·충돌 데이터 변경 없음.
- 기본 구도(거리 16.5, pitch 0.48, FOV 50)는 바꾸지 않는다. 후보는 스크린샷으로만 제시.
- 감도 40~200%, 기본 100%. 마우스 룩 0.0024rad/px, 드래그·터치 0.004rad/px(수평), 수직은 기존 비율 0.75배.
- 이벤트당 이동량 ±200px 제한.
- 가속 11/s, 감속 16/s.
- 미끄러짐 각도 ±35°, ±70°.
- `localStorage` 키: `winter-look-mode`(`mouse`|`drag`), `winter-look-sensitivity`(정수 %).
- 기존 598개 검사 통과 유지. AGENTS.md에 따라 README·CHANGELOG·docs 갱신. 측정하지 않은 성능은 UNKNOWN.

## Review Focus

1. Esc로 잠금을 푼 직후 바로 다시 클릭 → 브라우저가 잠금을 거부해도 마우스 룩이 영구히 꺼지면 안 된다. (Task 2 검사)
2. 설정·채팅·지도를 연 상태의 마우스 이동 → 시점이 돌면 안 된다. (Task 2, Task 5 검사)
3. 드래그로 시점을 돌린 뒤 버튼을 떼면 발생하는 `click` → 잠금이 시작되면 안 된다. (Task 2 검사)
4. 트리 프레이밍·스키 자동 추적 중 첫 수동 회전 → 화면 시점이 튀지 않고 그 자리에서 이어져야 한다. (Task 1 검사)
5. 벽과 장애물 사이 모서리에서 미끄러짐 → 서 있을 수 없는 좌표로 들어가면 안 된다. (Task 4 검사)

---

### Task 1: 수동 회전의 즉시 적용

**Files:** Modify `dist/camera-policy.js`, `dist/park.js` · Test `tests/camera-policy.test.mjs`

**Interfaces:** Produces `cameraPolicy.orbit(dx,dy,renderedYaw) -> {yaw:number,pitch:number}` — 이번 호출이 요청 시점에 실제로 더한 라디안(클램프 반영, 입력이 유효하지 않으면 0,0). `dx`,`dy`는 이미 감도가 곱해진 픽셀 상당값.

- [x] 실패 검사: `orbit(100,0)`은 `{yaw:-0.4,pitch:0}`; pitch 상한 1.08에서 `orbit(0,1000).pitch`는 남은 여유만큼; 트리 프레이밍(`beginTree({yaw:1,pitch:.1,distance:30})`) 중 `orbit(10,0,1)`의 `yaw`는 `-0.04`(프레이밍 yaw 기준); 스키 자동 추적 중 `orbit(10,0,2.5)` 후 `snapshot().yaw===2.46`.
- [x] `orbit`이 병합(트리/스키) 이후 값을 기준으로 변화량을 계산해 반환.
- [x] `park.js`의 `orbitCamera(dx,dy)`가 반환값을 화면 `yaw`,`pitch`에 더한다(전환 보간 `cameraTransition`은 기존대로 먼저 중단).
- [x] `node --test tests/camera-policy.test.mjs tests/runtime.test.mjs` 통과, 커밋.

### Task 2: 입력 계층 — 감도·모드 설정, 견고한 포인터 잠금

**Files:** Modify `dist/game-input.js` · Create `tests/mouse-look-v67.test.mjs` · Modify `tests/input-boundaries-v43.test.mjs`

**Interfaces (Produces):**
- `lookScale(source:'mouse'|'drag', sensitivityPercent:number) -> number` — `orbit`에 넘길 픽셀 배율. `drag`=감도/100, `mouse`=0.6×감도/100. 감도는 40~200으로 클램프.
- `clampLookDelta(value:number) -> number` — ±200, 비유한수는 0.
- `createLookSettings({storage,finePointer}) -> {mode, sensitivity, setMode(v), setSensitivity(v)}` — 저장값이 없으면 `finePointer?'mouse':'drag'`, 100. 잘못된 저장값은 기본값.
- `createMouseLook({canvas,status,locked,enabled,onOrbit,onTap,doc,win,now})` — 추가 계약: `enabled()`가 false면 아무것도 하지 않음; `onTap(point,{locked:boolean})`이 true면 잠금 시작 안 함; pointerdown~click 사이 7px 초과 이동이면 잠금 시작 안 함; 마지막 해제 후 1500ms 안의 거부는 실패로 세지 않음; 그 밖의 거부가 연속 2회면 `canvas.dataset.mouseDrag='true'`; 잠금 성공 시 실패 횟수 초기화. 반환 `{exit,dispose,get active}`.
- `createTouchControls({...,mouseTap=()=>true})` — `pointerType==='mouse'`인 탭은 `mouseTap()`이 true일 때만 `onTap` 호출.

- [x] 위 계약별 실패 검사 작성(Review Focus 1·2·3 포함: 해제 직후 거부 → `mouseDrag` 없음, `locked()` 중 mousemove → `onOrbit` 0회, 드래그 후 click → `requestPointerLock` 0회).
- [x] 구현. 기존 `input-boundaries-v43`의 "1회 거부 → 드래그 전환" 기대를 "2회"로 갱신.
- [x] `node --test tests/mouse-look-v67.test.mjs tests/input-boundaries-v43.test.mjs tests/free-camera-input.test.mjs tests/metaverse-controls.test.mjs` 통과, 커밋.

### Task 3: 월드 연결과 설정 UI

**Files:** Modify `dist/park.js`, `dist/index.html`, `dist/ui-system.css` · Test `tests/runtime.test.mjs`(또는 같은 하네스를 쓰는 새 파일)

**Interfaces (Consumes):** Task 1·2 전부.

- [x] `index.html` `#pane-light`의 `시각 효과` 뒤에 `select#look-mode`(마우스 룩/드래그), `input#look-sensitivity[type=range][min=40][max=200][step=5]`, `output#look-sensitivity-value`; `#park-canvas` 옆에 `div#look-reticle[aria-hidden=true]`.
- [x] CSS: `#look-reticle`은 `body.mouse-look`에서만 보이는 6px 점; `(pointer:coarse)`에서 `look-mode` 줄 숨김.
- [x] `park.js`: `tapWorld(e,{travel=true})`가 처리 여부(boolean)를 반환하고 `travel:false`면 `moveTo`를 호출하지 않는다. `createMouseLook`을 `enabled:()=>settings.mode==='mouse'`, `onTap:(p,{locked})=>tapWorld(p,{travel:false})`로 연결. `createTouchControls`에 `mouseTap:()=>settings.mode!=='mouse'`. `orbitCamera(dx,dy,source='drag')`가 `clampLookDelta`와 `lookScale`을 적용.
- [x] 런타임 검사: 잠금 상태 mousemove 1회 후 같은 프레임의 `getWinterCameraState().rendered.yaw`가 요청값과 같다; `드래그` 모드에서는 클릭이 잠금을 요청하지 않는다.
- [x] `npm test` 전체 통과, 커밋.

### Task 4: 이동 — 가속·감속 분리와 미끄러짐

**Files:** Modify `dist/movement.js`, `dist/park.js` · Test `tests/movement.test.mjs`

**Interfaces (Produces):**
- `approachVelocity(current:{x,z}, wanted:{x,z}, dt) -> {x,z}` — `|wanted|>=|current|`이면 11/s, 아니면 16/s 지수 접근.
- `moveOnGround(position,velocity,dt)` — 기존 시그니처. 한 스텝에서 x·z 모두 막히면 ±35°, ±70° 순으로 회전한 같은 길이 스텝을 시도.

- [x] 실패 검사: 0→4.3 가속 0.1초 뒤 속도 ≈ 4.3×(1−e^−1.1); 4.3→0 감속 0.1초 뒤 ≈ 4.3×e^−1.6; 트리 장애물(반경 9.4) 가장자리로 45° 접근 시 1초 뒤 이동 거리 > 1.5m이고 모든 중간 좌표가 `canStandAt`; 막힌 모서리에서 좌표 불변(Review Focus 5).
- [x] 구현, `park.js`의 속도 갱신을 `approachVelocity`로 교체.
- [x] `node --test tests/movement.test.mjs tests/navigation.test.mjs tests/runtime.test.mjs` 통과, 커밋.

### Task 5: 실제 브라우저 검증과 기록

**Files:** Create `scripts/verify-immersive-control.mjs`, `docs/immersive-control-v67.md`, `qa/immersive-v67/*` · Modify `README.md`, `CHANGELOG.md`

- [x] 스크립트(환경변수 `PLAYWRIGHT_MODULE`, `CHROME_PATH`, `PROFILE_URL`; localhost만 허용): 클릭 → 잠금, mousemove → yaw 변화, Esc/설정 열기 → 해제와 회전 정지, 휠 줌, WASD 이동, 감도 저장·복원, `드래그` 모드 회귀, 페이지 오류 0. 결과 `qa/immersive-v67/report.json`과 스크린샷.
- [x] 구도 후보(현재 / 낮은 시점 / 가까운 시점) 스크린샷.
- [x] `npm test`, `npm run check`, `npm run build:vercel`, `npm run test:budget`.
- [x] 문서 3종 갱신(원인, 선택 이유, 변경 파일, 실제 검증, 한계·UNKNOWN), 커밋.
