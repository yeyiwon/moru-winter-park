## 2026-12-25 자동 화질과 GPU 비용

장소별 전후 수치와 조건: [performance-recovery.md](performance-recovery.md)

## v61 피날레

기존 51,840개 입자 버퍼·24 shell·Points 한 개 유지. 3곡×32 seed 동시 사용 최대 18/18/17. 실제 PC high 피날레 40.0–60.2 FPS, 터치 에뮬레이션 low 55.8 FPS이며 실물 기기 보장 수치가 아니다. 반복 공연 후 geometry/texture 증가 없음. [측정·한계](finale-v61.md).

## v60 채팅·탑승 프레임

채팅·설정창에서도 월드를 렌더하므로 정지 화면보다 GPU 작업은 늘어난다. 새 mesh·texture·shader·버퍼 없이 기존 품질 예산과 비활성 탭 절약을 유지한다. 곤돌라 8초/481프레임에서 객실/탑승자 최대 오차 0.0230m→5.86e-14m, 카메라 상대 높이 변화 범위 1.681m→2.13e-14m로 측정됐다. 이는 같은 시야의 상대 안정성 측정이며 실물 모바일 FPS·발열 결과가 아니다. [원본·조건](chat-world-v60.md).

v59 8초 격리 WebSocket 부하: 10명 800/800, 100명 7,921/7,921 응답, 거절·오류 0, 공연 1개·좌석 1개 승인 유지. 채팅 p95 57.8/236.53ms, 100명 RTT p95 134.64ms. 100명 채팅은 200ms 목표를 초과하므로 무지연을 보증하지 않는다. 3D 전체 테스트와 동시에 실행한 앞선 표본은 채팅 p95 615.74ms였으며 [별도 원본](../qa/platform-v59/load-during-suite.json)을 보존한다. CPU 경쟁이 없는 재측정 [원본](../qa/platform-v59/load.json). 운영 인터넷·수 시간 부하·Worker CPU는 UNKNOWN.

v59 세 브라우저의 로컬 채팅 제출→미리보기 표시: [33,30,30], [40,43,40], [118,116,106]ms. 같은 메시지의 세 화면 차이는 3–12ms. 실제 인터넷/실물 기기의 지연 보증은 아니다. 배포 자산 core 37,361,240B / 제한 37,748,736B, code gzip 1,183,926B / 제한 1,280,000B. [용량](../qa/platform-v59/budget.json).

## v59 변경과 측정 범위

- 로딩 자산 합계 783,865B. 1,500ms 메인 스레드 정지 중 최종 animated WebP의 서로 다른 15프레임 표시를 Chrome compositor에서 관찰했다. 기존 SVG/JS 진행은 같은 조건에서 멈췄다. [증거](../qa/platform-v59/loading-final-asset-compositor.json).
- 회전/문구/중간 밀도 변경은 기존 GPU 입자 버퍼(24 slots)와 draw call 구조를 유지한다. [32개 seed 용량 검사](../qa/platform-v59/firework-score.json).
- Mac Chrome 원거리 전체 월드 시야: PC off 45.87FPS / middle 43.98FPS, 모바일 화면 에뮬레이션 off 55.21FPS / middle 49.59FPS. p95 33.3–33.4ms. 이전 다른 시야의 수치와 직접 성능 향상/저하로 비교하지 않는다. 반복 종료 시 입자 0, geometry/texture 수 유지. 실물 모바일·Windows FPS 및 발열은 UNKNOWN.

# v58 최종 성능 기록

Mac Chrome GPU, PC 및 모바일 터치 화면 에뮬레이션에서 측정했다. 실물 Windows/Edge·Galaxy·iPhone/Safari·발열·GPU 메모리 byte는 UNKNOWN이다.

| 대상 | 변경/결과 | 근거 |
|---|---|---|
| 근거리 지형 9청크 | 12,663→8,487 정점, 22,428→14,076 triangles, 생성 중앙값 126→51.48ms | `qa/mountain-v58` |
| 메인 슬로프 | 길이 2,335.828m 유지, 실제 활강 57.592초 / 59.99FPS / p95 16.8ms | `qa/final-v58/descent/desktop-descent-final.json` |
| 운영 2인 곤돌라/정상 | 같은 Mac에서 두 화면 동시 실행: PC 56.19FPS, 터치 화면 51.19FPS, 정상 PC 44.94FPS, p95 33.3–33.4ms | `qa/final-v58/production-transport-final/integration.json` |
| 2인 곤돌라 | 탑승 전환 977ms, PC/모바일 약 60.1FPS / p95 16.7–16.8ms | `qa/final-v58/transport/integration.json` |
| 공연 전체 구간 | PC 60.13–60.26FPS / 모바일 약 60.2FPS, p95 16.7ms | `qa/final-v58/show-final` |
| 공연 반복 6회 | geometry/texture PC 923/37, 모바일 818/34 유지, 종료 입자 0 | 위와 같음 |
| 100명 로컬 WebSocket | RTT 평균 20ms/p95 38.21ms, 이동 평균 51.53ms/p95 100ms, 채팅 평균 132.33ms/p95 150.63ms | `qa/final-v57/load.json` |

10/25/50/100명 각각 20초의 격리된 실제 WebSocket 시험이다. 25명 채팅 p95 268.59ms는 목표 200ms를 초과한 표본으로 숨기지 않는다. 100명 시험은 운영 최대 인원·수 시간 안정성을 보증하지 않는다. 테스트 실행 프로세스 RSS 215→267MB는 부하 드라이버를 포함하며 Worker 단독 CPU/메모리로 해석하지 않는다.

최종 변경 후 사전 빌드 예산: core 36,575,562 bytes, 공연 음원 10,004,547 bytes, 코드 gzip 1,183,716 bytes로 기존 36MiB / 10MiB / 1,280,000 bytes 한도 이내다. 음원은 선택 재생 시 읽으므로 전체 아티팩트 크기가 최초 다운로드 크기는 아니다.

운영에서 같은 기기의 두 3D 화면을 동시에 실행한 결과는 각각 별도의 실물 기기로 나눈 측정이 아니다. 60FPS 고정이나 무지연을 보장하지 않는다.

정적 지형 생성과 LOD, 고정 불꽃 버퍼, 인스턴스 재사용, 미응답 위치 전송 합치기, 원거리 1Hz 갱신으로 비용을 제한했다. UI 테마는 월드 색감에 영향을 주지 않는다.

---

> v57 최종 추가: 돌 포장을 디딤돌 43개로 줄였다. 사용자 제공 BGM 두 파일(7.77MiB)은 재생할 때 읽으며 core artifact 한도만 36MiB로 조정한다. 코드 gzip 1,250KiB와 공연 음원 10MiB 상한은 유지한다.

## v57 추가 마감 예산

료칸 정적 자산 검사: 99 meshes, 179,557 triangles로 기존 <100 / <180,000 제한을 유지했다. 작은 등롱 고리의 원주 분할을 줄여 디테일 추가 비용을 상쇄했다. 공연 Trepak 추가로 on-demand show audio 예산만 10MiB로 조정했다.

# v57 료칸·실시간 측정

초기 v57 표본은 60.00FPS / geometry 707 / texture 21이었다. 이후 마감·소품 추가 후 최종 수치는 `qa/ryokan-v57/report.json`에 기록한다. 전역 GPU 첫 업로드 수와 실제 료칸 geometry identity를 구분한다. 실제 기기·GPU 실행시간·VRAM byte는 UNKNOWN. [조건·비용·부하 결과](ryokan-world-v57.md).

# v55 관측 공간·공연

같은 medium 품질·관람 위치에서 v54와 비교한다. 레이저는 한 배치 24개를 유지하고 빔별 교차면을 4개에서 1개로 줄였다. 안내자는 30Hz 이하로 갱신하며 별·입자 버퍼와 캐릭터 공유 geometry/material을 재사용한다. [측정 원본·한계](observatory-show-v55.md). 같은 조건의 천문대 전후 FPS는 PC·모바일 화면 모두 60.00, p95는 16.7~16.8ms였다. PC 공연 high 46.84~47.73FPS, 모바일 화면 medium 60.19~60.25FPS. 두 환경의 공연 6회 재시작 뒤 자원 수는 일정했고 종료 효과가 남지 않았다. 상세 Draw Calls/Triangles와 측정 조건은 위 기록을 참조한다. 실물 모바일과 GPU 메모리 byte는 UNKNOWN.

# v54 천문대 측정

Mac Chrome GPU, PC 1440×900 / 모바일 터치 에뮬레이션 390×844, medium 품질, 같은 카메라 위치와 300프레임 표본.

| 조건 | 평균 FPS | p95 프레임 시간 | Draw Call 표본 | Triangles 표본 |
| --- | ---: | ---: | ---: | ---: |
| PC 변경 전 | 60.00 | 16.7ms | 80 | 524,315 |
| PC 변경 후 | 60.00 | 16.7ms | 47 | 453,573 |
| 모바일 화면 변경 전 | 60.00 | 16.7ms | 128 | 485,544 |
| 모바일 화면 변경 후 | 60.00 | 16.8ms | 25 | 254,609 |

[변경 전 원본](../qa/observatory-v54/controlled-before/report.json) · [변경 후 원본](../qa/observatory-v54/controlled-after/report.json). FPS는 화면 갱신율에 제한되어 성능 향상 배수를 산출하지 않는다. Draw Call/Triangles는 마지막 한 프레임이며 주기적 그림자 갱신 여부가 다를 수 있다. GPU 시간·메모리 byte와 실물 Windows/휴대전화 FPS는 UNKNOWN. 세 차례 천문대 해제 후 geometry 594 / texture 21로 일정했다. shader program 수는 205→207→207로 두 번째 방문 후 일정했다. [반복 진입 검사](../qa/observatory-v54/experience/report.json). 최종 별빛 재질에서 다시 측정한 값이다.

10/25/50/100명 각각 20초의 로컬 실제 WebSocket 부하에서 전달 성공률 100%, 거부·오류 0, p95 왕복 5.01 / 13.95 / 17.43 / 25.64ms였다. 좌석 경쟁·공연 ID 공유·재접속도 통과했다. 운영 최대 인원을 보증하는 시험은 아니다. [원본](../qa/observatory-v54/load.json).

---

# v53 성능 측정

Mac Chrome, PC 1280×800/high, 모바일 화면 390×844/medium. 같은 v53 seed·카메라·구간의 성 표면 shader 계산을 줄이기 전후 비교다.

| 조건 | 평균 FPS 범위 | 구간 중 가장 높은 p95 |
| --- | --- | --- |
| desktop-before-shader | 51.34–60.16 FPS | 33.4ms |
| desktop | 59.51–60.34 FPS | 16.8ms |
| mobile | 58.35–60.36 FPS | 16.8ms |

PC·모바일 각각 6회 공연 재진입 후 geometry/texture 수 증가 없음. [PC 원본](../qa/gameplay-v53/show/desktop.json) · [이전 계산](../qa/gameplay-v53/show/desktop-before-shader.json) · [모바일 화면](../qa/gameplay-v53/show/mobile.json). 실제 Windows·휴대전화 FPS, GPU 메모리 byte·발열·수 시간 안정성은 UNKNOWN. 새 MP3 BGM 3.74MB 때문에 core 아티팩트 한도를 24→28MiB로 명시 조정했고 코드 gzip 1250KiB·공연 8MiB는 유지한다. 초기 로딩에서 전체 음악을 받는 것은 아니다. 최종 core 26,507,216 bytes / 공연 음원 8,258,036 bytes / 코드 gzip 1,069,139 bytes로 한도 이내다.

실제 localhost WebSocket 10/25/50/100명 각각 15초: 전송 성공률 100%, p95 왕복 **5.81 / 12.78 / 16.72 / 25.35ms**, 재접속·좌석 경쟁·공연 ID 공유 통과. 100명 HTTP 처리 p95 177.37ms. 로컬 합성 부하이며 운영 최대 인원 보증은 아니다. [원본](../qa/gameplay-v53/load.json).

---

# v52 성능 측정

Mac Chrome 실제 활강 57.997초 / 60.02 FPS / p95 16.7ms. 공연 PC 60.16–60.24 FPS, 모바일 화면 에뮬레이션 60.10–60.19 FPS. 실물 Windows·모바일은 UNKNOWN. 최대 불꽃 버퍼 정점 50,400→38,880, 지상 구슬 제거, 음악은 선택한 한 파일만 스트리밍. [조건·비교·반복 리소스 결과](release-v52.md#검증과-성능). 이전 기록은 별도 조건의 역사적 측정이다.

배포 결과물: core 22,757,213 bytes / 선택적 공연 MP3 7,543,327 bytes / 코드 gzip 1,064,854 bytes. 정한 24MiB / 8MiB / 1250KiB 예산 이내다. 이 값은 최초 다운로드 용량이나 실물 FPS를 의미하지 않는다.

실제 localhost WebSocket 10/25/50/100명 각각 15초: 전송 성공률 100%, p95 왕복 5.46 / 11.67 / 18.29 / 30.70ms, 재접속·좌석 경쟁·공연 ID 공유 통과. 100명 HTTP 처리 p95 311.35ms. 이는 로컬 합성 부하이며 운영 최대 인원을 보증하지 않는다. [전체 결과](../qa/platform-v52/load.json).

---

# v51 — 1분 스키장·곤돌라·성 공연 수정

정상 실제 활강 58.21초, 직선 곤돌라·고정 9대 운행·승차장 평탄화, 구역별 성 조명과 지상 빔·GPU 빛 알갱이를 반영했다. 음악과 운영 데이터는 유지한다. [원인·변경·실측·검증 범위](alpine-show-v51.md). 실제 Windows/휴대전화는 미검증이며 운영 배포는 보류다. 아래는 이전 버전 기록이다.

---

# v50 스키장 축소·빠른 이동 — 로컬 검증

최신 요청에 따라 스키장만 후속 수정했다. 메인 3.72km·낙차 1,404m, 실제 정상 활강 91.71초, 가까운 베이스 승강장과 빠른 리프트·곤돌라, 점프대 7곳, 이정표·파란 펜스 조명·나무 반짝임. [변경 내용·측정·검증 범위](alpine-compact-v50.md). 절벽 안쪽 승차장·중간 쉼터→정상 리프트·열린 정상 설면·지도 위치를 맞췄으며, 전체 검사 523개와 PC/터치 화면 보행·탑승을 검증했다. 실제 휴대전화·Windows 하드웨어는 미검증. main 통합·운영 배포 없음. 아래는 이전 버전 기록이다.

---

# v49 후속 수정 — 미배포 검증 브랜치

지도 투영·이름표, 연속 트리 편집 종료 시점, 채팅 닫기 제거, 고지대 달·오로라와 74초 성 공연을 수정했다. [원인·구현·실제 검사·남은 제한](castle-show-v49.md). v48 설산 작업과 같은 별도 브랜치에 보관하며 main 통합·운영 배포는 하지 않았다. 아래는 이전 작업 기록이다.

---

# v48 설산 리조트 — 별도 검증 브랜치

실제 5.6km 코스, 스키/스노보드, 6인 곤돌라, 좌우·중턱 리프트, 청크 지형과 공유 지도를 구현·검증 중이다. 최신 피드백에 따라 낙차 1,800m, 정상 활강 약 3분대, 선택 점프대 4곳으로 조정하고 중턱 재탑승·노선 분리를 개선했다. 기존 베이스와 다른 월드 구역을 유지한다. [설계·측정·검증 상태](alpine-resort-v48.md). 운영 배포와 main 통합은 하지 않았다. 아래 운영 기록은 이전 버전의 이력이다.

v48 실제 5.6km 활강은 182.61초. macOS Chrome 1280×800 실측 평균 39.14FPS, p95 50ms, Draw Calls 100–1,245, 상세 청크 최대 28개. 앞선 700m/저속 버전보다 이 표본의 프레임은 느려졌으므로 성능 개선으로 보고하지 않는다. 경사·곡률·시야가 달라 동일 장면 비교가 아니다. 실물 모바일/Windows GPU·장시간 메모리는 UNKNOWN. [원시 요약과 측정 조건](alpine-resort-v48.md#최종-브라우저-실측--급경사레이싱-조정-후).

---

# v46 운영 반영 완료 — 2026-11-19

## v47 — 장식 색상 미리보기 큐

빠른 색상 입력의 중간 GPU 썸네일 요청을 버리고 현재 선택만 그린다. 기존 3D 이미지는 새 결과가 올 때까지 유지한다. 자동 검사 100회 입력 → GPU 1회, 실제 Chrome 최종 이미지 PC 599ms/모바일 화면 496ms(100ms polling 포함). FPS 개선율·실물 모바일 수치는 UNKNOWN. [변경 및 검증](ui-camera-comfort-v47.md).

실행 소스 `0fe286b8e25ddab2315c5b3a2df0d55b6f78d663`: GitHub main, Sites 61, Vercel production, 무료 Cloudflare 실시간 서버에 반영했다. 전체 489개 자동 검사·17개 원격 브라우저 검사·20개 실제 운영 검사 PASS. 사용자가 공식 `/admin` 로그인 후 관리 화면을 확인했다. 기존 소원·장식·소유자 데이터 보존. 실물 Windows/iOS/Android와 운영 장시간 성능은 UNKNOWN이다.

[최종 배포·검증 기록](release-v46-production.md). 이 문서는 운영 후 증거 브랜치에 보관하며, 아래는 이전 작업 이력이다.

---

# v46 성능 상태 — 2026-11-19

[현재 변경 및 확인 범위](official-ui-v46.md)

Cloudflare 무료 SQLite 실시간 서버의 10개 연결 사전 검증을 통과했다. 유료 Render 서버는 생성하지 않았다. 전체 487개·운영 브라우저 17개·추가 UI 15개·캐시 4개 검사 PASS. 운영 전환 결과는 별도로 기록하며 아래 본문은 과거 이력이다.

---

# 공개 운영 수정본 실측 — 2026-11-19

이 절이 이번 변경의 측정이다. 아래 과거 기록은 각각의 당시 결과다. 실제 운영 서버·물리 스마트폰·Windows의 성능을 대신하지 않는다.

## 렌더링과 초기 진입

Mac Apple M2, Chrome 157, production 변환된 전체 모듈 그래프, 동일 격리 API, medium 고정. PC 1280×800 DPR 1, 모바일 에뮬레이션 390×844 기기 DPR 3/실제 렌더 DPR 1. 각각 광장/트리를 8초 측정했다. 이전은 Sites `59e7ec4` 전체 클라이언트, 이후는 이번 통합본이다. 새 익명 세션을 사전 발급했으므로 `readyMs`는 최초 서버 세션 발급 비용을 포함하지 않는다. 표본은 각 1회이며 통계적 일반화를 하지 않는다.

| 조건·장면 | FPS 전→후 | 최저 단일 프레임 FPS 전→후 | p95 ms 전→후 | draw calls 전→후 | triangles 전→후 |
|---|---:|---:|---:|---:|---:|
| PC 광장 | 60.00→60.00 | 59.52→59.52 | 16.7→16.8 | 527→529 | 3.521M→3.535M |
| PC 트리 | 60.00→60.00 | 59.52→59.52 | 16.7→16.7 | 581→580 | 4.358M→4.358M |
| 모바일 화면 광장 | 60.00→60.00 | 59.52→59.52 | 16.8→16.8 | 292→293 | 2.230M→2.236M |
| 모바일 화면 트리 | 60.00→60.00 | 59.52→59.52 | 16.7→16.7 | 339→339 | 2.995M→2.998M |

최저 FPS는 표본에서 가장 긴 단일 frame interval의 역수이며 지속적인 최저 성능/1% low와 다르다. 애니메이션 시점에 따른 calls/triangle 차이가 있고 주요 장면/품질을 삭제하지 않았다. PC 게임 callback CPU는 광장 2.73→3.55ms, 트리 2.89→3.62ms로 증가한 단기 표본도 숨기지 않는다. 같은 Mac GPU를 사용한 모바일 에뮬레이션 60fps는 iPhone/Android 30fps 목표 달성을 뜻하지 않는다.

| 초기 진입 | 이전 | 이후 |
|---|---:|---:|
| PC 최대 Long Task | 2,029ms | 370ms |
| PC 준비 완료 | 2,610ms | 3,683ms |
| 모바일 화면 최대 Long Task | 2,048ms | 358ms |
| 모바일 화면 준비 완료 | 2,701ms | 3,562ms |

geometry 생성과 병합을 나눠 브라우저가 로딩 화면을 그릴 기회를 준다. 개별 모델 생성·shader 준비의 300ms 이상 멈춤은 남아 있다. 전체 초기화가 빨라졌다고 주장하지 않는다.

PC 트리 표본 JS heap 340.5→357.0MB, 모바일 화면 332.9→365.3MB. GC 시점과 모듈 구성이 다른 단기 표본이므로 메모리 절감/누수 없음의 근거가 아니다. GPU elapsed/실제 GPU 메모리/발열·배터리/30분 플레이는 UNKNOWN. 기존 품질 예산·DPR·LOD·파티클 및 실내 해제 정책을 유지했다.

원시값: [PC 이전](../qa/operations-v45/before-desktop.json), [PC 이후](../qa/operations-v45/after-desktop.json), [모바일 화면 이전](../qa/operations-v45/before-mobile.json), [이후](../qa/operations-v45/after-mobile.json). 같은 카메라의 PNG도 같은 디렉터리에 저장했다.

## 실제 WebSocket 부하

로컬 Cloudflare workerd + 격리 SQLite, 네트워크 WebSocket, HTTP handler는 같은 Node 프로세스 호출. 15초씩 10Hz 이동·점프, 5건씩 채팅/장식/퀴즈 읽기, 3명의 동일 좌석 경쟁, 1회 재접속, 최대 10명의 동시 불꽃 요청을 실행했다. 모든 플레이어가 같은 관심 구역에 모인 조건이다. 실제 사람 100명의 WebGL 렌더링 또는 인터넷/D1 지연 시험은 아니다.

| 연결 | 응답/송신 | p50 / p95 / p99 ms | 최대 ms | 출력 JSON bytes | pose DB 쓰기 |
|---|---:|---:|---:|---:|---:|
| 10 | 1,500/1,500 | 3.49 / 5.47 / 9.94 | 15.85 | 2,243,954 | 10 |
| 25 | 3,750/3,750 | 7.79 / 14.25 / 16.73 | 24.94 | 13,482,026 | 25 |
| 50 | 7,450/7,450 | 12.90 / 21.01 / 23.44 | 26.66 | 35,357,280 | 50 |
| 100 | 15,000/15,000 | 15.39 / 27.19 / 32.97 | 39.36 | 72,213,303 | 100 |

네 단계 모두 연결·응답 성공 100%, 거부 0, 데이터 저장 오류 0, 공연 ID 1개, 재접속 성공. 동일 좌석은 200 한 건/409 두 건. 100명에서 15,000 이동 패킷 동안 pose DB 쓰기는 100회 checkpoint뿐이었다. 총 DB 호출 1,020/변경 statement 336이며 D1의 billable rows가 아니다. [원시 load.json](../qa/operations-v45/load.json).

초기 full profile 구현의 100명/15초 출력 182.19MB에서 변경 필드 전송 후 72.21MB로 약 60% 감소했다. 초기 비교는 좌석 시나리오 추가 전이며 동일 코드·동일 부하의 엄밀한 A/B가 아니므로 RTT 개선율은 계산하지 않는다. [초기 기록](../qa/operations-v45/load-before-delta.json). 현재 100명 군집에서 약 4.81MB/s 전체 송신(1인 평균 약 48KB/s)이므로 모바일 데이터 사용과 혼잡 지역 최적화는 여전히 중요하다.

Node test harness RSS 214.7→238.3MB, Node CPU 3.06초/15초. **이는 Worker CPU/RAM이 아니다.** Worker handler p95 1ms는 workerd 시계 해상도에 제한된다. 실제 Worker CPU·메모리·provider 청구 지표는 UNKNOWN이다. 장시간/운영 100명 SLA를 선언하지 않는다.

## 세션 갱신 지속 검사

같은 workerd/격리 SQLite에서 100명을 140초 유지했다. 120초 lease보다 길게 실행하며 40초 간격 갱신 3회, 10초 DB checkpoint, 한 클라이언트 재접속을 포함한다. 이동 응답 139,000/139,000, 거부·저장 오류 0, 활성 연결 100, 공연 ID 1개, 좌석 경쟁 200 한 건/409 두 건. p50/p95/p99 13.25/27.79/33.52ms, 최대 140.86ms. 출력 664,388,726bytes, pose DB 쓰기 1,300회. [원시 자료](../qa/operations-v45/lease-stability.json).

Node harness RSS 185.2→211.5MB, Node CPU 24.33초/140초. Worker CPU/RAM은 UNKNOWN이며 이 표본으로 30분·수시간 누수 없음이나 배포 중 복구를 선언하지 않는다.

## 운영 비용 추정의 범위

2026-11-19 확인한 공식 요금: [Workers](https://developers.cloudflare.com/workers/platform/pricing/), [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/), [D1](https://developers.cloudflare.com/d1/platform/pricing/). Workers Paid 최소 $5/월, DO는 월 1M 요청 포함 후 $0.15/M, incoming WS message는 20:1 계수, outgoing은 별도 요청 과금 없음. DO duration은 월 400k GB-s 포함 후 $12.50/M GB-s다. 포함량은 계정 전체 사용과 공유하며 과금 단위 반올림도 적용된다.

가정: 100명이 계속 10Hz 이동, 30일간 매일 1시간이면 108M incoming message → 5.4M DO 요청 상당. **WS 메시지 부분만 약 $0.75/월 추가**다. 매일 24시간이면 129.6M 요청 상당으로 이 부분만 약 $19.35/월 추가다. Paid 기본료를 합치면 각각 약 $5.75/$24.35이지만 **총 운영 비용 견적이 아니다**. handshake·signed RPC·DO 저장·다른 계정 사용·Sites/D1·Vercel·외부 모니터링·세금이 제외됐다. CPU/저장량이 실측되지 않아 합계는 UNKNOWN이다.

D1 Paid에는 25B read rows/50M write rows/5GB가 포함되고 초과는 $0.001/M reads, $1/M writes, $0.75/GB-month다. 이 프로젝트 DB는 Sites 관리이므로 해당 가격을 실제 Sites 청구액으로 간주하지 않는다. 이번 작업에서 유료 리소스를 생성하지 않았다.

---

# v44 · 초기화 Long Task 비교

| 조건 | 항목 (ms) | 이전 | 이후 |
|---|---|---:|---:|
| PC 1280×800 | 최대 Long Task | 2262 | 207 |
| PC 1280×800 | 최대 화면 프레임 간격 | 2266 | 183 |
| PC 1280×800 | Long Task 합계 | 2456 | 1247 |
| PC 1280×800 | 월드 준비 완료 | 3414 | 4239 |
| 모바일 화면 390×844 | 최대 Long Task | 2349 | 212 |
| 모바일 화면 390×844 | 최대 화면 프레임 간격 | 2350 | 183 |
| 모바일 화면 390×844 | Long Task 합계 | 2556 | 1252 |
| 모바일 화면 390×844 | 월드 준비 완료 | 3352 | 4225 |

각 조건 3회 중앙값, Mac M2 / Chrome 157 / DPR 1 / 동일 로컬 DB. 이전 전체 모듈 그래프 `38544a2`. 모바일 화면은 touch 에뮬레이션이며 실물 성능이 아니다. 최대 Long Task 약 91% 감소, 전체 준비는 약 0.8~0.9초 증가. 남은 200ms 안팎 작업을 완전 해결로 보고하지 않는다. 게임 FPS·GPU 메모리·실물 Windows/모바일은 이번 작업에서 UNKNOWN. [조건·스크립트·원시값](camera-interactions-v44.md#초기화-분할과-실제-측정).

---

# v43 · 공개 입장과 입력 안정화의 성능 측정

2026-11-19. Mac M2/Chrome 157, 1280×800 DPR 1, medium 고정, 12초씩 비교. 광장 FPS 60.00→60.00, CPU 6.00→5.05ms, GPU 11.52→11.25ms. 트리 FPS 60.00→60.00, CPU 3.41→3.35ms, GPU 8.93→10.51ms. 트리 GPU 증가도 포함한 단기 표본이며 모든 기기 성능 향상은 주장하지 않는다. 실제 Windows/스마트폰 GPU·장시간 안정성 UNKNOWN. 정지 pose DB 쓰기만 8초 heartbeat로 줄이고 기존 렌더/VFX 품질 정책을 유지했다. [조건·원시값](public-world-v43.md#동기화와-성능).

# v44 개발 미리보기의 성능 범위 — 2026-11-19

**v44의 실제 FPS·GPU 시간·실물 모바일 및 Windows 성능은 UNKNOWN이다.** 현재 Chrome은 GL_VENDOR/GL_RENDERER가 `Disabled`여서 WebGLRenderer를 생성하지 못했다. 아래 v42/v41/v38 수치를 이번 버전의 실측으로 사용하지 않는다. 전체 자동 검사 448개가 63.006초에 통과한 결과도 게임 프레임 성능을 뜻하지 않는다.

## 확인한 비용과 구조

- 불꽃은 기존 고정 입자 용량·공유 score·품질별 draw range를 사용하고, 요청을 서버의 한 공연 일정으로 합친다. 신청 기능 때문에 렌더러나 매 프레임 네트워크 호출을 추가하지 않는다.
- 수족관은 기존 물고기 low/medium/high 12/24/32와 기포 20/40/64의 예산을 유지한다. 기존 shader와 instance에 모션·물빛을 보강하고 별도 reflection 렌더 패스를 추가하지 않았다. shader 변경의 실제 GPU 비용은 미측정이다.
- 료칸 마감은 저장된 mesh 삼각형 **92,153 → 96,149**, mesh 객체 **88 → 96**이며 광원 객체 3개는 유지한다. 이 계산은 InstancedMesh의 원형 geometry를 한 번만 세므로 실제 draw call 또는 화면에 그린 삼각형 수가 아니다. [료칸 측정 방법](ryokan-craft-v44.md).
- 천문대는 mesh 삼각형 **143,355 → 142,735**, geometry가 있는 renderable 객체 **63 → 88**, 투명 renderable 객체 **5 → 13**, 광원 2개 유지다. 삼각형 감소만으로 성능 향상을 주장하지 않는다. [천문대 구성·수명 관리](museum-interior-v44.md).
- 좌석 표면 picking은 사용자가 탭할 때만 수행하며 실제 mesh 가림에는 기존 triangle BVH를 재사용한다. 새로운 상시 picking 루프나 렌더 패스는 없다. 서버 예약은 기존 좌석 테이블과 유일성 제약을 사용한다.
- 실내 lazy 생성·해제, 품질별 입자/모션 제한, reduced motion과 비활성 장면 갱신 제한을 유지한다. 실제 장시간 누수 없음이나 모든 기기의 무끊김을 보장하지 않는다.

## 시야 수치와 UI 검증의 의미

완성된 료칸 mesh의 room 제한·cameraClearance·setCamera를 통과한 카메라 거리는 입장 **15.000m**, 오마카세 세 자리 각각 **14.921m**, pitch 모두 **0.650rad**다. 이는 형상과 충돌 수치이며 FPS나 체감 멀미 측정은 아니다. [시야·좌석 근거](seating-and-indoor-view-v44.md), [카메라 정책](stable-camera-v44.md).

390×844·320×640·844×390에서 실제 CSS 배치와 게스트 퀴즈 저장·불꽃 신청 UI를 검사했다. 물리 스마트폰의 렌더·키보드·오디오 성능 검사가 아니다. [브라우저 원시 근거와 WebGL 차단 원인](../qa/resort-v44/browser-checks.json). 최종 빌드 후 로컬 서버를 재시작한 뒤에도 기존 게스트의 저장 기록과 퀴즈 재진입을 확인했다. 1363×936 퀴즈 중심 오차 `[0, -0.0078125]`px는 CSS 배치 수치이며 프레임 성능이 아니다. [최종 UI 화면](../qa/resort-v44/quiz-centered-final.jpg).

CPU 형상 스틸은 모델 겹침과 구조를 보기 위한 자료다. 브라우저 런타임 완성 화면이나 물·유리 shader 성능의 증거로 사용하지 않는다. 이번 변경은 활성 로컬 미리보기만 유지하며 공개 업로드·커밋·프로덕션 배포는 수행하지 않았다.

## 최종 로컬 빌드 용량

`npm run build`, `npm run build:vercel`, `npm run test:budget`, `git diff --check`가 모두 PASS했다. Worker build는 static assets 228개를 생성했고, 용량 검사는 파일 229개를 집계했다. 빌드 후 신규 CSS/JS와 SW 자산 등록도 보존됐다.

| 용량 검사 항목 | 실제 값 | 한도 |
| --- | ---: | ---: |
| 전체 파일 | 22,543,964 bytes | 25,165,824 bytes |
| Code gzip | 1,014,070 bytes | 1,280,000 bytes |
| 오디오 | 16,329,873 bytes | 별도 한도 미기재 |

용량 예산 통과는 실제 다운로드 시간, 프레임 시간, CPU/GPU 비용이나 실물 기기의 무끊김 보장이 아니다. 기존 성능 수치와 다른 종류의 검사로 구분한다.

---

# v42 · 기능 회귀 수정의 성능 범위

새 FPS/GPU/물리 기기 측정은 UNKNOWN이다. 불꽃은 기존 74,880개 고정 용량·1 Points 객체·품질별 draw range를 유지하며 새 광원이나 Geometry를 추가하지 않았다. 모션 감소에서도 기본 보행과 눈 낙하를 갱신한다. UI blur는 품질별 팔레트 차이를 피하려고 8px로 통일했다. 실제 저사양 기기의 메뉴 합성 비용은 추가 확인이 필요하다. 배포 용량 22,380,312 bytes, code gzip 982,914 bytes로 기존 예산 통과. 아래 v41/v38 측정치를 v42 실측으로 사용하지 않는다.

---

# v41 측정 — 2026-11-19

Apple M2 / Chrome 157 / 같은 localhost SQLite 테스트 월드. 실제 모바일 GPU 결과가 아니다.

## 동일 조건 PC 전후

1280×800 DPR 1, low 고정, 독립 Chrome context 두 개, 준비 완료 후 8초 워밍업 및 8초 실제 game animate 표본. 이전 전체 프런트 모듈 그래프는 `a35e42d`, 두 검사 모두 현재 로컬 backend를 사용했다.

| 항목 | 이전 | 이후 |
|---|---:|---:|
| 평균 FPS | 60.00 | 60.00 |
| p95/p99 frame ms | 16.8 / 16.8 | 16.8 / 16.8 |
| animate CPU 평균 ms | 5.50 | 4.27 |
| 측정 중 50ms 이상 Long Task | 0 | 0 |
| 두 게스트 초기 준비 ms | 3155 / 3306 | 2967 / 3377 |

프레임 CPU는 이 표본에서 약 22% 감소했다. FPS 향상·모든 기기 성능 개선·초기 로딩 시간 단축의 증거는 아니다. OS 부하·shader cache 영향이 있으며 1회 단기 비교다. [이전 원시값](../qa/browser-v41/pc-before.json), [이후](../qa/browser-v41/pc-after.json).

## 모바일 화면과 1·2·5명

390×844, 기기 DPR 3 에뮬레이션, 실제 renderer DPR 1.5/high. 한 WebGL 클라이언트와 최대 4개의 API 기반 움직이는 게스트. localhost 서버이므로 운영 서버 처리량/인터넷 지연을 뜻하지 않는다.

| 인원 | 표본 | FPS | p95 ms | CPU ms | 평균 draw calls | 평균 triangles |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 12초 | 60.00 | 16.8 | 3.63 | 466 | 2.91M |
| 2 | 12초 | 60.00 | 16.7 | 3.70 | 473 | 2.93M |
| 5 이동 | 60초 | 60.00 | 16.7 | 3.76 | 490 | 2.99M |

50ms 이상 Long Task 0. 5명에서 원격 4명 이동 유지, 정지 후 3초간 좌표 동일·속도 0, 퇴장 후 원격 0명. 5명 측정 전후 Geometry 591→591, texture 18→18, program 197→197, JS heap 364.8→341.3MB. 퇴장 후 Geometry 575(처음 574), texture 18. 자원 무한 증가의 증거는 관측하지 않았지만 이 짧은 검사로 장시간 누수 없음은 단정하지 않는다.

5명 표본의 관찰 클라이언트 presence 80회/60초, JSON body 총 126,692 bytes(약 2.1KB/s), status 모두 200. HTTP header/TLS 비용·다른 클라이언트 총량은 제외. 처음 probe에서 request 종료 전 시각을 읽어 RTT가 부정확했으므로 RTT는 UNKNOWN으로 보존하고 probe를 수정했다. GPU elapsed·GPU 총 메모리·운영 서버 CPU/RSS는 UNKNOWN. [원시 자료](../qa/browser-v41/crowd.json).

독립된 실제 브라우저 2개를 사용한 모바일 기능 검사에서도 8초 표본 60.00fps/p95 16.7ms/CPU 3.33ms/Long Task 0. [기능·측정 자료](../qa/browser-v41/mobile.json). 물리 스마트폰, Windows GPU, 30분 발열·배터리, 실제 인터넷 5명 서버 부하는 UNKNOWN.

초기 진단에서 화질 변경 중 수 초 shader stall이 관측되어 HDR와 직접 출력 variant 사전 준비를 추가했다. 수정 전후의 다른 화질/워밍업 표본을 동일 조건 성능 비교로 섞지 않는다.

## 운영 주소 표본

Mac Chrome에서 사용자 제공 초대로 독립 브라우저 두 개를 실행했다. PC 1280×800 자동 medium: 8초 평균 **38.55fps**, p95 **33.4ms**, p99 **50.1ms**, CPU **6.36ms**, Long Task **120/315ms**. 모바일 화면 390×844 자동 high: **60.00fps**, p95 **16.7ms**, p99 **16.8ms**, CPU **3.45ms**, Long Task 0. 초기 준비는 PC 4,170/4,050ms, 모바일 5,170/4,124ms.

PC 자동 화질에서는 프레임 저하가 남아 있으며 모든 장면의 60fps를 달성했다고 주장하지 않는다. 위 low 고정 전후 비교와 품질·네트워크·동시 실행 조건이 달라 직접 비교하지 않는다. 모바일 화면 검사는 같은 Mac GPU이므로 스마트폰 성능을 뜻하지 않는다. [PC 원시값](../qa/browser-v41/production/pc.json), [모바일 원시값](../qa/browser-v41/production/mobile.json).

---

# v39 성능 범위

이번 변경은 접속 권한과 단일 월드 라우팅이다. 월드 Geometry·조명·VFX·LOD·렌더 DPR은 변경하지 않았다. 초대 해시 인덱스와 방문자/초대/차단 JOIN을 사용하고, 기존 presence 주기와 최대 12명 정책을 유지한다.

v39 FPS·GPU·메모리·실물 모바일 전후 비교는 **UNKNOWN**. 자동 검사/실제 브라우저 기능 성공은 성능 향상 수치가 아니다. 아래 v38 측정과 장면별 한계를 이전 버전 기록으로 보존한다.

---

# v38 성능 측정

## 환경과 방법

Mac Apple M2, Chrome 157, 같은 격리 로컬 서버와 게스트 방. PC 1280×800 / DPR 1, 모바일 에뮬레이션 390×844 / 기기 DPR 3 / 렌더 DPR 1.25. 비교 시 수동 high, 동일 production 변환, 같은 GPU query와 장면 순서, 각 6초 표본을 사용한다. 이전은 운영 `0720494`, 이후는 최종 v38 코드다. 자동 품질·DPR 변화의 영향을 제거하기 위한 제한된 비교이며 실물 휴대폰 결과가 아니다.

실제 게임 animate callback을 측정한다. 평균 FPS, p95/p99, callback CPU, GPU timer, draw calls/triangles, Geometry 추정 바이트, JS heap, 초기 진입 시간을 JSON에 기록한다. Geometry 추정량은 GPU 총점유량이 아니다. GPU 드라이버의 전체 메모리 점유량은 UNKNOWN.

## 결과

### 동일 설정의 짧은 비교

평균 FPS / p95 frame ms. PC 료칸은 전환 완료를 기다린 별도 재측정값이다.

| 구역 | PC 이전 → 이후 FPS | PC p95 이전 → 이후 | 모바일 에뮬레이션 FPS | 모바일 p95 |
|---|---:|---:|---:|---:|
| tree | 32.8 → 46.7 | 50.0 → 33.4 | 57.2 → 59.7 | 16.8 → 16.8 |
| castle | 27.4 → 28.8 | 50.0 → 50.0 | 57.7 → 40.6 | 16.8 → 33.4 |
| ski | 29.1 → 30.3 | 50.0 → 50.0 | 52.6 → 44.8 | 33.4 → 33.4 |
| onsen | 60.0 → 59.8 | 16.8 → 16.8 | 60.0 → 60.0 | 16.7 → 16.7 |
| crowd | 23.6 → 24.7 | 66.7 → 66.7 | 36.2 → 38.4 | 33.4 → 50.0 |

트리의 PC GPU 평균은 24.63→15.30ms, 삼각형은 456만→430만, draw call은 458→432였다. 모바일 트리 57.2→59.7fps, 군중 36.2→38.4fps였지만 **모바일 성 57.7→40.6, 스키 52.6→44.8fps로 느린 표본도 관측**됐다. 해당 구역 CPU callback 시간은 감소했으나 GPU 시간은 증가했다. 후속 확인 시 호스트 iCloud 동기화 프로세스가 약 85% CPU를 사용하고 있었다. 이것이 편차의 유일한 원인이라고 확정하지 않으며, 모든 구역의 성능 개선을 주장하지 않는다.

첫 PC 료칸 표본은 async 입장 완료 전 캡처를 시작해 34fps/낮은 p95라는 불일치가 있었다. profiler가 입장 Promise를 기다리도록 고쳐 같은 설정으로 재측정한 결과 60.0→59.8fps였다. 원래 JSON도 보존하며 steady-state 수치로 사용하지 않는다.

초기 준비 시간은 PC 11.24→13.08초, 모바일 크기 8.89→8.95초. **로딩 시간 단축은 확인되지 않았다.** 최초 생성/컴파일 지연은 남은 병목이다. 그래픽 품질 자동 조정, 선명도 하한과 입력 안정성이 이번 최적화의 주된 개선이며, 수동 high에서 모든 장면의 60fps를 보장하지 않는다.

원시 자료: `qa/browser-v38/{pc,mobile}-controlled-{before,after}.json`, `pc-room-{before,after}.json`. GPU/CPU/p99/draw calls/triangles/heap/버퍼 수와 실제 DPR이 포함된다. 품질 설정의 목표 DPR과 별도로 비교용 실제 renderer DPR을 강제로 고정했다.

이전 자동 모드 측정은 [customization-mobile-v38.md](customization-mobile-v38.md)에 별도로 보존한다. 자동 모드의 다른 화질/운영체제 부하 조건에서 나온 수치를 순수 코드 성능 향상으로 해석하지 않는다.

## 한계

- 짧은 단일 측정이며 OS 부하와 shader cache에 영향을 받는다. FPS가 비슷한 장면에서도 높은 선명도와 하위 프레임을 함께 본다.
- 초기 WebGL/큰 월드 생성은 메인 스레드에서 실행되는 구간이 남아 있다. 로딩 재시도·timeout 정합성 개선이 초기화 전체의 비동기화를 뜻하지 않는다.
- 실물 iOS Safari/Android GPU, 발열·배터리·30분 이상 안정성 UNKNOWN.
- 기존 outdoor 영역의 완전한 자산 streaming은 미구현이다. 실내 lazy loading/해제, 공간별 컬링과 LOD를 사용한다.

## 자동 품질 · 꼬리 착용 12인 연속 실행

최종 production 변환 / 390×844 DPR 3 에뮬레이션 / 본인+원격 11명 / 고양이 귀·꼬리 / 180초. 평균 **50.46 FPS**, p95 **33.4ms**, p99 **49.9ms**, GPU 평균 **9.42ms**, draw calls 평균 **712**. 프레임 측정 중 실제 render DPR은 1을 유지하며 자동 품질은 medium에서 low로 내려갔다. 이는 12인 고화질 60fps의 증거가 아니라 부하에 반응하는 품질 조정의 실측이다.

시작→끝 Geometry 개수 673→673, texture 19→17, Geometry 바이트 추정 225,273,740→224,731,532, JS heap 446,070,206→382,897,402. 셰이더 program은 71→132로 늘었다(품질/광원 조합 변경 중 variant 컴파일). 이 한 번의 3분 결과만으로 장시간 누수가 없다고 단정하지 않는다. 원격 11명은 시작/끝 모두 유지됐고 page/scenario 오류 0건. `qa/browser-v38/tail-soak.json`.

별도 옵션 반복 검사에서는 워밍업 뒤 GPU buffer 생성 수가 173→173으로 유지됐다. 자원 해제 자동 검사는 선택했던 눈·귀·소품까지 정확히 한 번 해제하는지 확인한다.
