# Castle of Lights (2026-12-24)

브랜치 `feature/castle-show-map`. 기준은 운영판 `fd2ee85`. 운영 배포는 사용자 승인 전이다.

범위는 성, 불꽃놀이 조명 쇼, 지도 정보 표시뿐이다. 지형, 성의 위치와 통로, 충돌 범위, 캐릭터, 다른 구역은 그대로다.

## 무엇이 문제였고 어떻게 고쳤나

| 영역 | 원인 | 변경 | 파일 |
|---|---|---|---|
| 성의 모습 | 높이가 비슷한 탑과 얼음색 네온 고리가 겹쳐 실루엣이 약하고 장난감처럼 보였다 | 가운데가 솟는 왕관 모양 실루엣(높이 44.6 → 60 m), 열린 등불 전망대, 큰 장미창, 공중 버팀벽, 받침돌. 네온 고리와 지붕 얼음선은 제거 | `castle-layout.js`, `castle-model.js` |
| 재질 | 석재가 회갈색이고 지붕 눈이 고르게 덮였다 | 아이보리 석재, 짙은 청색 슬레이트, 바람 방향으로 쌓인 눈, 처마와 띠돌림에 숨긴 샴페인 골드 조명 | `castle-masonry.js` |
| 조명 쇼 | 초록·보라로 색만 바뀌었다 | 막마다 다른 그림의 프로젝션: 눈 결정이 피는 막, 건축선을 따라 달리는 빛, 오로라 커튼, 황금, 대피날레. 첨탑의 무빙 라이트는 좌우 대칭의 정해진 도형을 그린다 | `castle-show.js`, `castle-lighting.js`, `castle-show-score.js` |
| 불꽃 반응 | 성은 불꽃과 따로 움직였다 | 지금 가장 밝은 불꽃 3발의 실제 위치와 색이 성벽을 그 방향에서 비춘다. 창문과 벽 조명도 박자와 막에 따라 순서대로 바뀐다 | `winter-fireworks.js`, `castle-show.js` |
| 불꽃 색 | 무지개색 | 샴페인 골드, 실버, 화이트, 아이스 블루. 타는 도중 금색과 얼음색이 서로 바뀐다. 앞뒤 46 m로 깊이를 벌렸다 | `firework-score.js`, `winter-fireworks.js` |
| 호수 | 불꽃 빛이 수면에 고르게 덧칠됐다 | 불꽃을 향한 물결만 반짝인다 | `lake.js` |
| 지도 | 장소를 고르면 설명이 왼쪽 목록 안에서 펼쳐져 시선이 되돌아갔다 | 고른 장소 바로 옆 카드에 이름, 거리와 시간, 구간별 경로, 이동 버튼. 경로를 가장 적게 가리는 쪽에 놓인다. 휴대폰은 하단 패널이며 지도와 같은 파란 표시로 잇는다 | `world-map.js`, `world-map.css` |
| 지도 모형 | 옛 성이 그려져 있었다 | 새 성으로 다시 렌더링. 좌표 변환값은 바뀌지 않았다 | `winter-world-map.webp`, `scripts/world-map/miniature.js` |

## 고치면서 찾은 결함

- 불꽃 빛 슬롯이 비어 있을 때 좌표가 없어 성 전체가 검게 나왔다. 빈 슬롯은 0으로 둔다.
- 셰이더의 `pow(.5+.5*sin)`이 반올림으로 음수가 되면 흰 점과 검은 점이 튀었다. 0 아래를 막는 `hump()` 하나로 모았다.
- 첨탑 조명 일부가 지붕에 걸렸다. 막마다 빛줄기가 성에 닿지 않는지 자동 검사로 확인한다.
- 황금 막에서 눈밭과 호수가 갈색이 됐다. 불꽃 중심은 흰색에 가깝게 타므로 주변에 닿는 빛의 색을 옅게 했다.
- **기존 결함**: 프레임이 밀린 기기에서 지도를 열면 시간이 음수로 계산되어 지도가 화면 밖으로 날아갔다. 음수 시간을 막고 검사를 추가했다.

## 참고한 자료

- 실루엣: [노이슈반슈타인 성의 구성(illustrarch)](https://illustrarch.com/history-heritage/78420-neuschwanstein-castle-architecture.html)
- 건축 조명: [역사 건축 외부 조명(Building Conservation)](https://buildingconservation.com/articles/exterior-lighting-design/exterior-lighting-design.htm), [외벽 조명(ERCO)](https://www.erco.com/en/guide/outdoor-lighting/facade-1857/)

형태를 복제하지 않고 높이의 단계와 첨탑 비율만 분석했다.
