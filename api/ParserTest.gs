// ========================================
// ParserTest.gs — 파서 단위 테스트
// GAS 에디터에서 runAllTests() 실행으로 검증
// 실제 메일 본문 패턴을 기반으로 작성
// ========================================

/**
 * 모든 파서 테스트를 실행한다
 */
function runAllTests() {
  var passed = 0;
  var failed = 0;
  var results = [];

  var tests = [
    testPaymentPattern1_Refund_General,
    testPaymentPattern2_MultiRefund_Gold,
    testPaymentPattern3_Purchase_Gold_WithTime,
    testPaymentPattern4_HighAmount,
    testPaymentPattern5_PurchaseAndRefundMixed,
    testPaymentPattern6_JPYFormat,
    testPaymentPattern7_Purchase_General,
    testPaymentPattern8_ZeroAmount_Gold,
    testNonPayment1_PaymentNotice,
    testNonPayment2_CumulativeAmount,
    testNonPayment3_PaymentNotice_General,
    testDeclined1_General,
    testAmountParsing,
    testCardTypeParsing,
    testToIsoTxnDate,
    testToBool,
    testStoreNormalizationApplied
  ];

  for (var i = 0; i < tests.length; i++) {
    try {
      tests[i]();
      passed++;
      results.push('✅ ' + tests[i].name);
    } catch (e) {
      failed++;
      results.push('❌ ' + tests[i].name + ': ' + e.message);
    }
  }

  var summary = '\n===== 파서 테스트 결과 =====\n'
    + '통과: ' + passed + ', 실패: ' + failed + ', 전체: ' + tests.length + '\n'
    + results.join('\n') + '\n';

  Logger.log(summary);

  if (failed > 0) {
    throw new Error(failed + '개 테스트 실패');
  }
}

// --- 헬퍼 함수 ---
function assertEqual(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error(msg + ' — expected: ' + JSON.stringify(expected) + ', actual: ' + JSON.stringify(actual));
  }
}

// ========================================
// 결제 패턴 테스트
// ========================================

/** 결제 패턴1: 一般 카드, 返品(환불), -5800円, 날짜만 */
function testPaymentPattern1_Refund_General() {
  var body = 'Ｏｌｉｖｅ会員　様\n'
    + 'ご利用カード：Ｏｌｉｖｅ／クレジット\n'
    + '◇利用日：2025/12/31\n'
    + '◇利用先：ＳＱ＊アップクジョン\n'
    + '◇利用取引：返品\n'
    + '◇利用金額：-5,800円\n';

  var txs = parseTransactions(body);
  assertEqual(txs.length, 1, '거래 수');
  assertEqual(txs[0].date, '2025/12/31', '날짜');
  assertEqual(txs[0].store, 'SQ*アップクジョン', '이용처');
  assertEqual(txs[0].amount, -5800, '금액');
  assertEqual(txs[0].cardType, CARD_TYPE_GENERAL, '카드');
  assertEqual(txs[0].isDeclined, false, '승인거절');
}

/** 결제 패턴2: GOLD, 返品 2건 (1메일 복수거래) */
function testPaymentPattern2_MultiRefund_Gold() {
  var body = 'Ｏｌｉｖｅ　ゴールド会員　様\n'
    + 'ご利用カード：Ｏｌｉｖｅ  ゴールド／クレジット\n'
    + '◇利用日：2026/04/08\n'
    + '◇利用先：ＡＭＡＺＯＮ．ＣＯ．ＪＰ\n'
    + '◇利用取引：返品\n'
    + '◇利用金額：-5,380円\n'
    + '◇利用日：2026/04/08\n'
    + '◇利用先：ＡＭＡＺＯＮ．ＣＯ．ＪＰ\n'
    + '◇利用取引：返品\n'
    + '◇利用金額：-5,586円\n';

  var txs = parseTransactions(body);
  assertEqual(txs.length, 2, '거래 수');
  assertEqual(txs[0].amount, -5380, '1번 금액');
  assertEqual(txs[1].amount, -5586, '2번 금액');
  assertEqual(txs[0].cardType, CARD_TYPE_GOLD, '카드');
}

/** 결제 패턴3: GOLD, 買物, 날짜+시간 */
function testPaymentPattern3_Purchase_Gold_WithTime() {
  var body = 'Ｏｌｉｖｅ　ゴールド会員　様\n'
    + 'ご利用カード：Ｏｌｉｖｅ  ゴールド／クレジット\n'
    + '◇利用日：2026/04/13 11:41\n'
    + '◇利用先：セブン−イレブン\n'
    + '◇利用取引：買物\n'
    + '◇利用金額：1,409円\n';

  var txs = parseTransactions(body);
  assertEqual(txs.length, 1, '거래 수');
  assertEqual(txs[0].date, '2026/04/13 11:41', '날짜+시간');
  assertEqual(txs[0].store, 'セブン-イレブン', '이용처');
  assertEqual(txs[0].amount, 1409, '금액');
  assertEqual(txs[0].cardType, CARD_TYPE_GOLD, '카드');
  assertEqual(txs[0].parseStatus, PARSE_STATUS_OK, '파싱상태');
}

/** 결제 패턴4: GOLD, 고액 거래 */
function testPaymentPattern4_HighAmount() {
  var body = 'ご利用カード：Ｏｌｉｖｅ  ゴールド／クレジット\n'
    + '◇利用日：2026/04/09 00:17\n'
    + '◇利用先：Trip.com\n'
    + '◇利用取引：買物\n'
    + '◇利用金額：105,270円\n';

  var txs = parseTransactions(body);
  assertEqual(txs.length, 1, '거래 수');
  assertEqual(txs[0].amount, 105270, '고액 금액');
}

/** 결제 패턴5: 1메일에 買物+返品 혼재 */
function testPaymentPattern5_PurchaseAndRefundMixed() {
  var body = 'ご利用カード：Ｏｌｉｖｅ  ゴールド／クレジット\n'
    + '◇利用日：2026/04/01\n'
    + '◇利用先：アソビュー！\n'
    + '◇利用取引：買物\n'
    + '◇利用金額：1,000円\n'
    + '◇利用日：2026/04/01\n'
    + '◇利用先：アソビュー！\n'
    + '◇利用取引：返品\n'
    + '◇利用金額：-1,000円\n';

  var txs = parseTransactions(body);
  assertEqual(txs.length, 2, '거래 수');
  assertEqual(txs[0].amount, 1000, '구매 금액');
  assertEqual(txs[1].amount, -1000, '환불 금액');
}

/** 결제 패턴6: JPY 표기 (소수점 포함) */
function testPaymentPattern6_JPYFormat() {
  var body = 'ご利用カード：Ｏｌｉｖｅ  ゴールド／クレジット\n'
    + '◇利用日：2026/02/08 23:59\n'
    + '◇利用先：GOOGLE*YOUTUBEPREMIUM\n'
    + '◇利用取引：買物\n'
    + '◇利用金額：1,280.00JPY\n';

  var txs = parseTransactions(body);
  assertEqual(txs.length, 1, '거래 수');
  assertEqual(txs[0].amount, 1280, 'JPY 금액 (소수점 버림)');
  assertEqual(txs[0].store, 'GOOGLE*YOUTUBEPREMIUM', '이용처');
}

/** 결제 패턴7: 一般 카드, 買物 */
function testPaymentPattern7_Purchase_General() {
  var body = 'ご利用カード：Ｏｌｉｖｅ／クレジット\n'
    + '◇利用日：2026/01/09 12:52\n'
    + '◇利用先：SEVEN-ELEVEN\n'
    + '◇利用取引：買物\n'
    + '◇利用金額：6,716円\n';

  var txs = parseTransactions(body);
  assertEqual(txs.length, 1, '거래 수');
  assertEqual(txs[0].amount, 6716, '금액');
  assertEqual(txs[0].cardType, CARD_TYPE_GENERAL, '카드');
}

/** 결제 패턴8: GOLD, 0엔 모의 결제 */
function testPaymentPattern8_ZeroAmount_Gold() {
  var body = 'Ｏｌｉｖｅ　ゴールド会員　様\n'
    + 'ご利用カード：Ｏｌｉｖｅ　ゴールド／クレジット\n'
    + '◇利用日：2026/08/07 12:00\n'
    + '◇利用先：SIMULATED PAYMENT\n'
    + '◇利用取引：買物\n'
    + '◇利用金額：0円\n';

  var txs = parseTransactions(body);
  assertEqual(txs.length, 1, '거래 수');
  assertEqual(txs[0].amount, 0, '0엔 금액');
  assertEqual(txs[0].store, 'SIMULATED PAYMENT', '이용처');
  assertEqual(txs[0].cardType, CARD_TYPE_GOLD, '카드');
  assertEqual(txs[0].isDeclined, false, '승인거절');
}

// ========================================
// 비결제 패턴 테스트 (반드시 무시해야 함)
// ========================================

/** 비결제 패턴1: 다음 결제 안내 (◇利用日 없음) */
function testNonPayment1_PaymentNotice() {
  var body = 'Ｏｌｉｖｅ　ゴールド／クレジット会員 様\n'
    + '次回のお支払い金額のお知らせです。\n'
    + 'Vpassアプリ・LINE・Webのいずれかで、ご利用明細をご確認ください。\n';

  var txs = parseTransactions(body);
  assertEqual(txs.length, 0, '무시해야 함');
}

/** 비결제 패턴2: 누적 이용금액 도달 알림 */
function testNonPayment2_CumulativeAmount() {
  var body = 'Ｏｌｉｖｅ　ゴールド会員　様\n'
    + 'お客様のカードご利用累計金額が一定金額に到達しましたのでお知らせいたします。\n'
    + '◇ご利用累計金額到達日：2026/04/09\n'
    + '◇ご利用累計金額：142,539円\n'
    + '◇通知設定金額：50,000円\n';

  var txs = parseTransactions(body);
  assertEqual(txs.length, 0, '누적 알림은 무시');
}

/** 비결제 패턴3: 다음 결제 안내 (一般) */
function testNonPayment3_PaymentNotice_General() {
  var body = 'Ｏｌｉｖｅ／クレジット会員 様\n'
    + '次回のお支払い金額のお知らせです。\n';

  var txs = parseTransactions(body);
  assertEqual(txs.length, 0, '무시해야 함');
}

// ========================================
// 승인거절 패턴 테스트
// ========================================

/** 승인거절 패턴1: 기록하되 isDeclined=true */
function testDeclined1_General() {
  var body = 'Ｏｌｉｖｅ会員 様\n'
    + 'カードがご利用いただけなかったお取引がございましたのでお知らせいたします。\n'
    + 'ご利用カード：Ｏｌｉｖｅ／クレジット\n'
    + '◇利用日：2025/09/13 23:24\n'
    + '◇利用先：SEVEN-ELEVEN\n'
    + '◇利用取引：買物\n'
    + '◇利用金額：6,400円\n';

  var txs = parseTransactions(body);
  assertEqual(txs.length, 1, '승인거절도 1건 추출');
  assertEqual(txs[0].amount, 6400, '금액');
  assertEqual(txs[0].isDeclined, true, '승인거절 플래그');
  assertEqual(txs[0].cardType, CARD_TYPE_GENERAL, '카드');
}

// ========================================
// 개별 함수 테스트
// ========================================

/** 금액 파싱 다양한 케이스 */
function testAmountParsing() {
  assertEqual(parseAmount('1,409円'), 1409, '콤마+円');
  assertEqual(parseAmount('-5,800円'), -5800, '마이너스+콤마+円');
  assertEqual(parseAmount('105,270円'), 105270, '고액');
  assertEqual(parseAmount('1,280.00JPY'), 1280, 'JPY+소수점');
  assertEqual(parseAmount('-5,380円'), -5380, '마이너스 환불');
  assertEqual(parseAmount('1,000円'), 1000, '정수');
  assertEqual(parseAmount('-1,000円'), -1000, '마이너스 정수');
}

/** 카드 종류 판별 */
function testCardTypeParsing() {
  assertEqual(parseCardType('Ｏｌｉｖｅ／クレジット'), CARD_TYPE_GENERAL, '一般');
  assertEqual(parseCardType('Ｏｌｉｖｅ　ゴールド／クレジット'), CARD_TYPE_GOLD, 'GOLD');
  assertEqual(parseCardType('Ｏｌｉｖｅ  ゴールド会員'), CARD_TYPE_GOLD, 'GOLD 회원');
  assertEqual(parseCardType('何もない本文'), CARD_TYPE_GENERAL, '기본값 一般');
}

/** 날짜 정규화 */
function testToIsoTxnDate() {
  assertEqual(toIsoTxnDate('2026/08/02 18:04'), '2026-08-02T18:04:00+09:00', '시각 포함');
  assertEqual(toIsoTxnDate('2026/07/19'), '2026-07-19T00:00:00+09:00', '시각 없음');
  assertEqual(toIsoTxnDate('2026/07/05 1:39'), '2026-07-05T01:39:00+09:00', '한 자리 시각');
  assertEqual(toIsoTxnDate(''), '', '빈 값');
  assertEqual(toIsoTxnDate('알 수 없음'), '알 수 없음', '파싱 불가 시 원본');
}

/** boolean 정규화 */
function testToBool() {
  assertEqual(toBool(true), true, 'boolean true');
  assertEqual(toBool('TRUE'), true, '문자열 TRUE');
  assertEqual(toBool('true'), true, '소문자 true');
  assertEqual(toBool(false), false, 'boolean false');
  assertEqual(toBool(''), false, '빈 값');
}

/** 점포명 정규화가 저장값에 반영되는지 */
function testStoreNormalizationApplied() {
  var body = 'ご利用カード：Ｏｌｉｖｅ　ゴールド／クレジット\n'
    + '◇利用日：2026/07/19\n'
    + '◇利用先：ＡＭＡＺＯＮ．ＣＯ．ＪＰ\n'
    + '◇利用取引：返品\n'
    + '◇利用金額：-2,871円\n';

  var txs = parseTransactions(body);
  assertEqual(txs.length, 1, '거래 수');
  assertEqual(txs[0].store, 'AMAZON.CO.JP', '전각 → 반각 저장');
}
