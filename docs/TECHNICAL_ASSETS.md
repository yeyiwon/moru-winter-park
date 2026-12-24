# 재사용 기술 자산

WINTERLIGHT에서 다른 프로젝트로 옮길 만한 기술의 원본 위치와 구현 방법이다. 2026-12-24 기준이며 원본은 이 저장소의 커밋 `bd092e7`에서 언제든 꺼낼 수 있다(`git show bd092e7:dist/<파일>`).

공통 조건: Three.js r170 `WebGLRenderer`, ES 모듈, 번들러 없음. 단위는 미터와 초. 아래 파일은 모두 `dist/`에 있고 `./vendor/three.module.js`를 직접 import하므로 옮길 때 그 경로만 바꾼다. "분리"는 다른 프로젝트로 떼어 낼 때 드는 수고다.

| 자산 | 원본 | 테스트 | 분리 |
|---|---|---|---|
| 스키·보드 물리, 드리프트 | `winter-rides.js`, `ski-tuning.js` | `ski-feel`, `ski-jumps` | 중간: 지형 함수 필요 |
| 추격 카메라 | `ski-camera.js` | `ski-feel` | 쉬움 |
| 눈가루와 스키 자국 | `ski-trails.js` | `trails` | 중간: 지형 높이 함수 필요 |
| 불꽃놀이 | `winter-fireworks.js`, `firework-smoke.js`, `firework-shapes.js`, `firework-score.js` | `fireworks`, `show-v52` | 중간: 성 조명 쇼와 음악 큐에 연결됨 |
| 오로라 | `aurora.js` | `aurora-curtains` | 쉬움 |
| 호수 | `lake.js`, `frame-history.js` | 없음(화면으로만 확인) | 중간: 이전 프레임 버퍼 필요 |
| 온천 수면 | `onsen-water.js`, `onsen-response.js`, `onsen-waterfall.js` | `onsen-v34` | 쉬움(저품질), 중간(반사) |
| 수족관 물과 물고기 | `aquarium-water.js`, `aquarium-fish.js`, `ryokan-aquarium.js` | `ryokan-v33`(무리 이동만) | 중간: 창 위치가 상수 |
| 화면 합성 | `glow-pass.js`, `frame-history.js` | 없음(화면으로만 확인) | 중간 |
| 별과 망원경 | `sky-stars.js`, `telescope-*.js`, `observatory-astronomy.js` | `telescope`, `observatory-astronomy` | 쉬움 |
| 설면 재질 | `snow-surface.js` | 없음(화면으로만 확인) | 쉬움 |
| 내리는 눈 | `snowfall.js` | 없음(화면으로만 확인) | 쉬움 |
| 가문비나무 | `conifer.js` | `photoreal-winter`, `visual-upgrade-2` | 쉬움 |
| 비눗방울 막 | `soap-film.js` | 없음 | 쉬움(GLSL 조각) |

## 스키 물리와 드리프트

`createRideController(routes)`가 상태를 들고 `update(dt, input)`이 자세를 돌려준다. 렌더러와 무관해 Node에서 그대로 돌아간다. 한 번에 최대 0.025초씩 나눠 적분하므로 프레임률이 달라도 결과가 비슷하다.

- **방향 두 개**: `heading`(스키가 향한 쪽)과 `course`(실제로 가는 쪽)를 따로 둔다. `course`는 `grip` 속도로 `heading`을 따라간다. 드리프트는 이 값을 낮추는 것뿐이다(스키 9 → 2.3).
- **힘**: 사면 중력(15.2 m/s² 기준), 속도 제곱 저항, 마찰, 옆으로 미끄러진 각의 제곱만큼 감속. 상수는 `skiPhysics`에 스키와 보드가 따로 있다.
- **카빙**: 날을 유지하면 하중이 쌓이고, 반대 날로 넘기면 그 하중이 속도로 돌아온다. 이어서 도는 편이 직진보다 빠르다.
- **드리프트와 부스트**: 돌면서 Shift, 시속 약 25 km 이상에서 시작한다. 미끄러진 각만큼 충전되고 `driftTiers`의 0.75초분과 1.7초분을 넘으면 놓을 때 0.8초 또는 1.5초 부스트가 나온다.
- **쉬운 완주**: 키를 놓으면 스키가 코스 방향으로 돌아온다. 코스 폭의 68%를 넘으면 안쪽으로 밀고, 그물은 충돌 대신 부드러운 둑으로 돌려보낸다. 점프대 쪽으로 가면 살짝 정렬한다.
- **급정지**: `stance`가 스키를 진행 방향에서 1.2라디안 돌린다. 눈가루가 이 각을 그대로 쓴다.
- **점프**: 공중 높이를 월드 좌표에서 적분한다. 사면을 기준으로 적분하면 내려가는 지형이 몸을 끌어내린다.
- **조정**: 주소에 `?tune=ski`를 붙이면 12개 값의 슬라이더가 뜬다. `ski-tuning.js`가 기본값이다.
- **검사**: `tests/ski-novice.mjs`는 반응이 0.25초 늦고 조준이 부정확한 초보를 흉내 낸다. 조작을 바꾸면 이것부터 돌린다.

떼어 낼 때: `resort-layout.js`의 `alpineHeight`, `skiRunCenter`, `skiRunHalfWidth`, `skiRuns`, `skiJumps`를 새 지형의 함수로 바꾼다.

## 추격 카메라

`createSkiCamera(baseFov).update(ride, dt, still, slope)`가 `fov, distance, pitch, yaw, roll, x, y`를 돌려준다. 속도에 따라 시야각이 최대 17도(부스트 7도 추가) 넓어지고, 착지는 감쇠 스프링으로 눌린다. 사면 경사를 따라 시선을 숙여 앞길이 화면에 찬다. 동작 줄이기(`still`)에서는 시야각, 기울기, 흔들림을 끈다.

## 눈가루와 스키 자국

핵심 규칙은 하나다. **옆으로 긁는 속도 `speed·sin(course − yaw)`와 날의 기울기가 양, 속도, 높이를 정한다.** 직진, 카빙, 드리프트, 급정지를 따로 만들지 않는다.

- 알갱이(초당 `60·속도비 + 260·날 + 165·긁힘`)와 먼지 두 종류를 `Points` 하나로 그린다. 최대 3000, 중간 1500, 낮음 600개.
- 시작점은 몸이 아니라 스키 중심에서 ±0.27 m(보드 ±0.3 m), 스키 길이 전체다. 지난 프레임과 이번 프레임 사이에 흩어 놓아 빠를 때 뭉치지 않는다.
- 속도에 사면 기울기를 더한다(`lift + gx·vx + gz·vz`). 이 항이 없으면 눈이 비탈에서 하늘로 솟는다. 이전 버전의 결함이 이것이었다.
- 비행은 정점 셰이더가 공기 저항이 있는 포물선의 해로 계산한다. CPU는 새로 생긴 구간만 `addUpdateRange`로 올린다. **실제로 그려진 뒤에만 구간을 비운다**(`onBeforeRender`). 아니면 그리지 않은 프레임의 눈이 사라진다.
- 1.5픽셀보다 작은 알갱이는 크기 대신 밝기를 낮춰 깜빡임을 막는다.
- 자국은 인스턴스 1536개의 고리 버퍼다. 조각마다 끝 단면을 저장해 다음 조각의 시작과 맞추고, 미끄러진 각만큼 폭을 넓힌다. 12초 뒤 사라진다.

## 불꽃놀이

- **별 하나가 인스턴스 하나**: 자기 궤적을 따라가는 가는 리본과 빛나는 머리. 360개 × 24발 고정 버퍼라 공연 중 할당이 없다.
- **궤적**: 셸 종류별 `rate`(공기 저항), `reach`, `fall`(낙하 종단 속도), `tail`(꼬리 길이). `starFlight()`와 셰이더가 같은 수를 쓰고 테스트가 확인한다. 종류는 국화, 모란, 버드나무, 고리, 글리터, 크로셋, 글자 등 12가지.
- **색이 하얗게 뜨지 않게**: 터진 직후 별이 몇 픽셀에 모일 때 밝기와 후광을 줄이고 퍼지면서 되돌린다. 전체 블룸을 올리지 않는다.
- **연기**: 색이 거의 없고 최근 폭발 4개가 빛을 준다.
- **주변 반응**: 터질 때의 빛을 `festivalLight` 하나에 모아 설면과 호수가 읽는다. 공연 중에는 오로라를 낮춘다(`winter-sky.js`의 `duck`).
- **동기화**: 서버가 시드와 시작 시각만 정하고 각 기기가 같은 난수로 같은 공연을 만든다. 프레임별 전송이 없다.

## 오로라

얇게 접힌 막을 부피로 적분해 하늘 지도(가로 방위각, 세로 고도) 한 장에 그린다. 돔, 호수, 온천이 이 지도를 읽으므로 비용이 화면 크기와 무관하다.

- `auroraTiers`: 최고 1280×384에 48단계 매 프레임, 높음 1024×320에 34단계 2프레임마다, 낮음 448×144에 22단계 6프레임마다.
- 갱신마다 적분 시작점을 황금비로 옮기고 이전 결과와 섞어 층 자국을 없앤다.
- 확대할 때 3차 B-스플라인으로 읽는다. 기본 보간은 지도의 격자가 네모로 보인다.
- 색은 높이로 정한다. 아래는 산소의 초록, 위로 갈수록 청록과 보라, 맨 아래 가장자리는 분홍.

사용: `createAurora(scene)`, 매 프레임 장면을 그리기 전에 `prepare(renderer)`.

## 물

세 가지 물은 쓰임이 달라 구현도 다르다.

- **호수 `lake.js`**: 원 하나에 파도 4개를 합친 법선. 반사는 `frame-history.js`의 `mirrored()`가 **지난 프레임의 절반 크기 색과 거리**를 따라가며 찾고, 못 찾으면 하늘색과 오로라 지도로 돌아간다. 장면을 두 번 그리지 않는다. 해안 거리는 시작할 때 192×192 텍스처에 한 번 굽고 얼음과 물빛이 이를 쓴다. 단계 수는 최고 44, 높음 28, 중간 14, 낮음 0.
- **온천 `onsen-water.js`**: 바닥 돌, 물결 빛, 깊이별 흡수(`exp`), 등불 하이라이트를 셰이더 하나에서 근사한다. 걷기와 입수는 물결 8개(낮음 4개)의 고리 버퍼로 보낸다. 실제 굴절이 아니라 근사다.
- **수족관 `aquarium-water.js`**: 유리면에서 스넬의 법칙을 정점마다 이분법 12회로 푼다. 걸으면 물속 물체가 실제처럼 밀려 보인다. 색은 미터당 빨강 0.17, 초록 0.045, 파랑 0.034로 흡수한다. `submerge(material, key)`가 일반 재질에 그대로 붙는다. 물결 빛과 흡수 모델은 PELAGIA의 방식을 참고했다.
- **물고기 `aquarium-fish.js`**: 꼬리로 갈수록 커지는 파동을 정점 셰이더에서 준다. 종마다 `InstancedMesh` 하나. 무리 이동은 `ryokan-aquarium.js`의 `createFishSchool`.

## 그 밖의 자산

- **화면 합성 `glow-pass.js`**: 장면은 한 번만 그리고 절반 크기 색·거리, 접촉 음영, 하이라이트, 최종 합성을 잇는다. 밤 그라디언트의 띠는 합성 단계의 디더로 없앤다. HDR 버퍼가 없는 기기는 자동으로 단순 경로를 쓴다.
- **자동 화질 `render-budget.js`**: 해상도를 먼저 낮추고, 낮춰도 빨라지지 않으면 되돌린다.
- **그림자 `shadow-casters.js`**: 화면에 닿을 수 없는 그림자만 건너뛰고, 그림자 지도를 텍셀 단위로 옮겨 걸을 때 가장자리가 흔들리지 않는다.
- **별 `sky-stars.js`**: 실제 별 목록 5,041개를 화면 픽셀 크기로 그린다.
- **망원경 `telescope-targets.js`, `telescope-shader.js`**: 행성 위치는 JPL 근사 궤도 요소, 두 단계 셰이더로 초점과 대기 흔들림을 재현한다. 목성 위성은 궤도에서 약 10도까지 어긋날 수 있다.
- **설면 `snow-surface.js`**: `applySnowSurface(material)`가 기존 `MeshStandardMaterial`에 바람 자국과 결정 반짝임을 더한다. 텍스처나 추가 패스가 없다.
- **내리는 눈 `snowfall.js`**: 눈송이가 카메라 둘레를 도는 월드 격자에 있어 달리면 눈 속을 지나간다.
- **시작 작업 분할 `startup-work.js`**: 무거운 생성을 제너레이터로 쓰고 24 ms씩 진행한다.

## 원본 파일과 라이선스

- 코드로 만든 것(셰이더, 지형, 나무, 불꽃)은 위 `.js`가 원본이다. 따로 보관한 3D 파일은 없다.
- 회전목마 말은 `scripts/sculpt-carousel-horses.py`, 공룡 옷은 `scripts/assets/dino-suit.py`가 Blender로 다시 만든다. 월드맵 그림은 `scripts/render-world-map.mjs`와 `scripts/world-map/`.
- **물고기 모델은 Babylon.js Assets, CC BY 4.0**이다. 다른 곳에 쓸 때도 출처를 적는다. 달 표면은 NASA 자료다. 전체 표기는 `dist/textures/ATTRIBUTION.txt`.
- **별 목록은 HYG v4.1과 Stellarium 자료를 바탕으로 한 CC BY-SA 4.0**이다. 고쳐서 배포하면 같은 조건을 따른다. [자세한 표기](observatory-data-v54.md).
- 음악은 곡마다 조건이 다르다. 다른 프로젝트로 옮기기 전에 `dist/audio/LICENSE.txt`를 확인한다.
- 고화질 스틸과 영상은 저장소 밖 로컬 `~/Developer/winterlight-review/rc/`에 있다.

## 한계

성능 수치는 모두 Mac의 Chrome에서 쟀다. 실제 휴대폰에서의 성능과 화면은 **미검증(UNKNOWN)** 이다. 측정값은 [visual-gameplay-refinement.md](visual-gameplay-refinement.md)에 있다.
