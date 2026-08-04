// ========================================
// Parser.gs — 메일 본문 파싱 (거래 정보 추출)
// ========================================

/**
 * 메일 본문을 분석하여 처리 가능한 메일인지 판별한다
 * @param {string} body - getPlainBody()로 얻은 플레인 텍스트
 * @returns {'TRANSACTION' | 'DECLINED' | 'SKIP'}
 */
function classifyMail(body) {
  // 누적 이용금액 도달 알림은 무시
  if (body.indexOf(SKIP_PATTERN_CUMULATIVE) !== -1) {
    return 'SKIP';
  }

  // ◇利用日： 패턴이 없으면 비결제 메일
  if (body.indexOf('◇利用日') === -1) {
    return 'SKIP';
  }

  // 승인거절 판별
  if (body.indexOf(DECLINED_PATTERN) !== -1) {
    return 'DECLINED';
  }

  return 'TRANSACTION';
}

/**
 * 메일 본문에서 카드 종류를 판별한다
 * @param {string} body
 * @returns {string} CARD_TYPE_GENERAL 또는 CARD_TYPE_GOLD
 */
function parseCardType(body) {
  if (REGEX_CARD_GOLD.test(body)) {
    return CARD_TYPE_GOLD;
  }
  return CARD_TYPE_GENERAL;
}

/**
 * 금액 문자열을 숫자로 변환한다
 * "1,409円" → 1409, "-5,800円" → -5800, "1,280.00JPY" → 1280
 * @param {string} amountStr - 금액 원본 문자열
 * @returns {number | null}
 */
function parseAmount(amountStr) {
  const trimmed = amountStr.trim();
  const match = trimmed.match(REGEX_AMOUNT);

  if (!match) {
    return null;
  }

  // 콤마 제거 후 숫자 변환
  const numStr = match[1].replace(/,/g, '');
  const num = parseFloat(numStr);

  // JPY 표기인 경우 소수점 이하 버림 (예: 1280.00 → 1280)
  return Math.trunc(num);
}

/**
 * 메일 본문에서 모든 거래 블록을 추출한다
 * 1개 메일에 복수 거래가 포함될 수 있으므로 배열로 반환
 * @param {string} body - 플레인 텍스트 본문
 * @returns {Array<{ date: string, store: string, amount: number, cardType: string, parseStatus: string, isDeclined: boolean }>}
 */
function parseTransactions(body) {
  const mailType = classifyMail(body);

  if (mailType === 'SKIP') {
    return [];
  }

  const isDeclined = (mailType === 'DECLINED');
  const cardType = parseCardType(body);
  const transactions = [];

  // 정규식으로 ◇利用日 ~ ◇利用金額 블록을 반복 추출
  // GAS에서는 matchAll이 없으므로 exec 루프 사용
  const regex = new RegExp(REGEX_TRANSACTION_BLOCK.source, 'gs');
  let match;

  while ((match = regex.exec(body)) !== null) {
    const rawDate = match[1].trim();
    const rawStore = match[2].trim();
    const rawType = match[3].trim();
    const rawAmount = match[4].trim();

    const amount = parseAmount(rawAmount);

    if (amount === null) {
      // 금액 파싱 실패 시 로그용으로 null 반환 대신 스킵
      continue;
    }

    // 이용처 불명 여부 판정
    const normalizedStore = fullWidthToHalf(rawStore);
    const parseStatus = REGEX_STORE_UNKNOWN.test(normalizedStore)
      ? PARSE_STATUS_PARTIAL
      : PARSE_STATUS_OK;

    transactions.push({
      date: rawDate,
      store: normalizedStore,
      amount: amount,
      cardType: cardType,
      parseStatus: parseStatus,
      isDeclined: isDeclined
    });
  }

  return transactions;
}

/**
 * 거래 날짜 문자열에서 yyyyMM을 추출한다
 * "2026/04/13 11:41" → "202604", "2025/12/31" → "202512"
 * @param {string} dateStr
 * @returns {string | null}
 */
function extractYearMonthFromDate(dateStr) {
  const match = dateStr.match(/(\d{4})\/(\d{2})/);
  if (!match) {
    return null;
  }
  return match[1] + match[2];
}
