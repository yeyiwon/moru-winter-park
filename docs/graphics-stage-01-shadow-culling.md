# WINTERLIGHT 2.0 Graphics 1단계 — 그림자 캐스터 가시성 판정

- 상태: 2026-12-15 운영 반영. main `b0626af`, Vercel production `dpl_EDYnT2rYwTdYMWj5YVmpn5NaTXjs` READY.
- 운영 확인: `https://moru-winter-park.vercel.app/shadow-casters.js` 200(배포한 코드와 같은 내용), `/api/health` `ok:true`. 운영 화면에서 직접 플레이해 보지는 않았다.
- 출처: WINTERLIGHT-Claude 검수본(snowfilm)에서 사용자 승인을 받은 1단계 중, main에 적용 가능한 부분만 옮겼다.

## 원인

달 그림자 맵은 플레이어 주변 96m×96m 범위를 다시 그린다. 이때 범위 안의 캐스터는 카메라에 보이는지와 관계없이 모두 그려진다. 등 뒤의 큰 건물과 나무까지 매 그림자 갱신마다 다시 그리고 있었다.

## 변경

- `dist/shadow-casters.js`(신규): 그림자 갱신 프레임에서만 동작한다.
  - 캐스터의 경계 구를 달빛 방향으로 바닥까지 늘린 캡슐로 보고, 이 캡슐이 넓힌 카메라 절두체(FOV +36°) 밖에 완전히 있을 때만 그 패스에서 제외한다.
  - 먼 거리 기준은 고정값이 아니라 그 프레임의 `scene.fog.far`를 쓴다.
  - `frustumCulled=false`인 메시는 건드리지 않는다.
  - 제외했던 메시는 다시 보이면 즉시 복원한다. 2초마다 다시 스캔해서 실내 전환이나 지연 로딩으로 새로 생긴 메시도 포함한다.
- `dist/park.js`: import 1줄, 생성 1곳, 그림자 갱신 시점의 호출 1곳을 추가했다.
- `dist/sw.js`: 캐시 목록에 `shadow-casters`를 추가했다.
- 검수본에 있던 스키 산 숲 LOD(`snowline-grove`)는 main에 해당 숲이 없어서 옮기지 않았다.

## 실제 검증 (소프트웨어 렌더링: 헤드리스 Chrome, SwiftShader)

| 항목 | 결과 |
|---|---|
| 광장 스폰, 1280×720, 그림자 갱신 프레임 | 삼각형 5.98M → 4.68M (−22%), draw calls 878 → 792 |
| 일반 프레임 | 삼각형 2.87M → 2.85M, draw calls 489 → 488 (사실상 동일) |
| 같은 카메라에서 판정 끔/켬 픽셀 비교 | 최대 차이 0 (캐스터 849개 중 276개 제외) |
| `npm test` | 598/598 통과 |
| `npm run check` | 349개 모듈 구문 검사 통과 |

검수본에서는 광장·스키장 접근로·회전 직후·료칸 실내·모바일 가로/세로 화면까지 36쌍을 비교했고, 그림자 차이는 없었다. 자세한 내용은 검수본의 `docs/claude-graphics/STAGE-01-PERFORMANCE.md`에 있다.

## 알려진 한계

- 실제 GPU의 FPS와 p95 프레임 시간(M2, iPhone)은 UNKNOWN이다.
- 운영 화면을 실제 브라우저·기기로 플레이해 확인하지 않았다. Cloudflare 실시간 서버와 Sites는 이번 변경 대상이 아니다(클라이언트 파일만 변경).

## 원복

`git revert b0626af` 후 main에 푸시하거나, Vercel에서 이전 production 배포(main `1654906`)로 즉시 롤백한다.
