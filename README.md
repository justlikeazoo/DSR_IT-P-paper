# 케어푸드 쇼핑 연구 (Study 2 실험 웹 앱)

- 참여자용 주소: `https://justlikeazoo.github.io/DSR_IT-P-paper/`
- 연구자 테스트 주소: `https://justlikeazoo.github.io/DSR_IT-P-paper/?test=1` (오른쪽에 유형 판정, 배정 순서, 모인 자료가 보이고 단계를 건너뛸 수 있음)
- 처음 시제품(시작 화면만): `prototype.html`

## 흐름
동의 → 자격 확인 3문항 → 유형 9문항(Study 1 기준) → 순서 배정 → [과제 안내 → 쇼핑 → 앱별 설문 3쪽] × 3 → 마무리 설문 → 성별·지역·자유 의견 → 끝(상품권 양식 안내)

- 세 조건: 기존 앱(할인·인기순, 가격 먼저), 맞춤 앱(참여자 유형의 첫 화면), 불일치 앱(반대 유형의 첫 화면)
- 액티브 첫 화면: 건강 목표 → 구매 이유(간편하게 / 맛있고 다양하게 / 믿을 수 있는 브랜드로)
- 비액티브 첫 화면: 건강 목표 → 건강·맛·한 끼 가격 비교
- 맞춤·불일치 앱의 상품 상세: 식감·인증·원산지·영양이 먼저, 한 끼 가격 함께 (DP3, DP4)
- "다른 기준으로 보기"로 첫 화면 유형을 바꿀 수 있음 (DP5, 기록됨)
- 상품 세트는 화면 순서(1·2·3번째)마다 다름. 세트마다 12개: 액티브 조합 4(A1 건강·편의 2, A2 맛·브랜드 2), 비액티브 조합 2(N), 비교용 6(C)
- 순서: 유형별로 6가지 순서 × 2명 (구글 시트가 덜 찬 순서를 골라 줌. 주소가 없으면 무작위)

## 바꿀 곳
`js/data.js` 맨 위 `CONFIG`
- `endpoint`: 아래 Apps Script 웹 앱 주소
- `rewardForm`: 상품권 번호를 받는 별도 양식 주소 (연구 응답과 분리)
- 상품, 문항 문구도 같은 파일에 있습니다.

## 응답 저장 (구글 시트)
1. 구글 시트를 새로 만들고 `확장 프로그램 → Apps Script`를 엽니다.
2. `apps-script/Code.gs` 내용을 붙여 넣고 저장합니다.
3. `배포 → 새 배포 → 유형: 웹 앱`, 실행 사용자 `나`, 액세스 `모든 사용자`로 배포합니다.
4. 나온 주소(`https://script.google.com/macros/s/.../exec`)를 `js/data.js`의 `endpoint`에 넣습니다.

시트에는 `responses`(참여자별 요약 한 줄, 앱 하나 끝날 때마다 한 줄 추가되므로 같은 pid의 `stage=final` 줄을 분석에 사용), `events`(화면 이동·누른 곳 원자료), `slots`(순서 배정 기록)가 생깁니다.

## responses 주요 열
`pid, type(A/N), health/social/indep(기준 충족), score, order`, 앱별 `aK_cond, aK_set, aK_layout, aK_sec(과제 시간), aK_views, aK_taps, aK_switch, aK_items, aK_total, aK_fitshare(자기 유형에 맞는 상품 비율), aK_cart, aK_sat1~3, aK_mc(조작 점검), aK_at_*(속성 충족 8), aK_dq_1~3(의사결정의 질)`, 마무리 `dc1~3, dr1, ta1~2, sex, region, memo`
