# 케어푸드 쇼핑 연구 (Study 2 실험 웹 앱)

- 참여자용 주소: https://justlikeazoo.github.io/DSR_IT-P-paper/ (`js/data.js`의 `CONFIG`에 문의 전화번호와 엠브레인 값을 채우기 전에는 테스트 화면으로 열림. 모두 채우면 본 실험 화면이 됨)
- 연구자 테스트 주소: https://justlikeazoo.github.io/DSR_IT-P-paper/?test=1 (유형 판정, 배정 순서, 모인 자료가 보이고 단계를 건너뛸 수 있음. 구글 시트의 Apps Script를 새 버전으로 바꾸기 전에는 답이 저장되지 않음)
- `?test=1`이 없는 주소에서는 연구자 칸이 보이지 않음. `js/data.js`의 빈 값을 다 채우기 전에는 이 주소도 시험용으로만 열리고, 모인 답은 본 실험 자료로 쓰지 않음
- 공저자 점검용 주소: https://claude.ai/artifact/NwFg8mfGh2R8pDJUFty3dE (같은 앱. 답은 저장되지 않음)
- 예비 실험 주소: https://justlikeazoo.github.io/DSR_IT-P-paper/?pilot=1 (Apps Script를 바꾼 뒤 사용)
- 조사 업체용 진행 현황(인원수만): https://justlikeazoo.github.io/DSR_IT-P-paper/status.html
- 처음 시제품(시작 화면만): `prototype.html`

## 설문 흐름
성별·출생연도 → 참여 자격 확인 2문항 → 동의 → 유형 9문항(Study 1 기준) → 순서 배정 → [과제 안내 → 쇼핑 → 앱별 설문 3쪽] × 3 → 마무리 설문 → 지역·자유 의견 → 저장 확인

* 자격이 안 되거나 동의하지 않은 사람의 답은 저장하지 않음
- 3가지 조건: 기존 앱(할인·인기순, 가격 먼저), 맞춤 앱(참여자 유형의 첫 화면), 불일치 앱(반대 유형의 첫 화면)
- 액티브 첫 화면: 건강 목표 → 구매 이유(간편하게 / 맛있고 다양하게 / 믿을 수 있는 브랜드로)
- 비액티브 첫 화면: 건강 목표 → 건강·맛·한 끼 가격 비교
- 맞춤·불일치 앱의 상품 상세: 식감·인증·원산지·영양이 먼저, 한 끼 가격 함께 (DP3, DP4)
- 상품 상세의 정보는 세 앱이 같고, 보여 주는 순서와 강조만 다름
- 첫 화면 유형을 바꾸는 "다른 기준으로 보기" 버튼은 없음. 누르면 맞춤 앱과 불일치 앱의 비교가 섞이기 때문 (12/27 뺌. 설계 원칙 DP5는 유지)
- 상품 세트는 화면 순서(1·2·3번째)마다 다름. 세트마다 12개: 액티브 시니어가 좋아할 상품 4(A1 건강·편의 2, A2 맛·브랜드 2), 비액티브 시니어가 좋아할 상품 4(N), 비교용 일반 상품 4(C)
  * 상품 세트 = 한 쇼핑몰 진열대에 놓인 상품
- 순서: 유형별로 6가지 순서 × 2명 (구글 시트가 덜 찬 순서를 골라 줌. 주소가 없으면 무작위)

## 응답 저장 (구글 시트)
1. 구글 시트에서 `확장 프로그램 → Apps Script` 열기
2. `apps-script/Code.gs` 내용을 붙여 넣고 저장
3. 처음이면 `배포 → 새 배포 → 유형: 웹 앱`, 실행 사용자 `나`, 액세스 `모든 사용자`로 배포
4. 이미 배포했다면 `배포 → 배포 관리 → 수정(연필) → 버전: 새 버전`으로 바꾸기 (주소가 그대로 유지됨)
5. 나온 주소(`https://script.google.com/macros/s/.../exec`)를 `js/data.js`의 `endpoint`에 넣기

시트에 생기는 탭
- `responses`: 참여자별 요약. 앱 하나가 끝날 때마다 한 줄 추가되므로 같은 pid의 `stage=final` 줄을 분석에 사용
- `events`: 화면 이동·누른 곳 원자료
- `slots2`: 순서 배정과 완료 기록
- `panel`: 패널 ID와 참여 상태. 응답과 따로 보관하고 정산 뒤 삭제
- 시험 자료와 예비 실험 자료는 `test_`, `pilot_`이 붙은 탭에 따로 저장

## responses 주요 열
- 참여자: `pid, type(A/N), health/social/indep(기준 충족), score, order, birth, sex`
- 유형 9문항: `dq9, dq10, dq101, dq11, dq12, dq13, dq3, dq4, dq5`
- 앱별: `aK_cond, aK_set, aK_layout, aK_sec(과제 시간), aK_views, aK_taps, aK_items, aK_total, aK_fitshare(자기 유형에 맞는 상품 비율), aK_cart, aK_sat1~3, aK_mc(조작 점검), aK_at_*(속성 충족 8), aK_dq_1~3(의사결정의 질)`
- 마무리: `dc1~3, ta1~2, region, memo`
