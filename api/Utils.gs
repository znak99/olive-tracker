// ========================================
// Utils.gs — 날짜 포맷, 공통 유틸리티
// ========================================

/**
 * 현재 시각을 ISO 8601 형식(JST)으로 반환한다
 * @returns {string} 예: "2026-04-13T14:32:05+09:00"
 */
function getNowIso() {
  return Utilities.formatDate(new Date(), 'Asia/Tokyo', "yyyy-MM-dd'T'HH:mm:ss'+09:00'");
}

/**
 * 현재 연월을 yyyyMM 형식으로 반환한다
 * @returns {string} 예: "202604"
 */
function getCurrentYearMonth() {
  return Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyyMM');
}

/**
 * Date 객체를 yyyyMM 형식으로 변환한다
 * @param {Date} date
 * @returns {string}
 */
function formatYearMonth(date) {
  return Utilities.formatDate(date, 'Asia/Tokyo', 'yyyyMM');
}

/**
 * yyyyMM 문자열의 형식을 검증한다
 * @param {string} yyyyMM
 * @returns {boolean}
 */
function isValidYearMonth(yyyyMM) {
  return /^\d{6}$/.test(yyyyMM);
}

/**
 * yyyyMM 문자열에서 해당 월의 시작일과 다음 월 시작일을 반환한다
 * Gmail 검색의 after/before 쿼리에 사용
 * @param {string} yyyyMM - 예: "202604"
 * @returns {{ start: string, end: string }} 예: { start: "2026/04/01", end: "2026/05/01" }
 */
function getMonthDateRange(yyyyMM) {
  const year = parseInt(yyyyMM.substring(0, 4), 10);
  const month = parseInt(yyyyMM.substring(4, 6), 10);

  const start = Utilities.formatDate(
    new Date(year, month - 1, 1), 'Asia/Tokyo', 'yyyy/MM/dd'
  );
  // 다음 달 1일
  const end = Utilities.formatDate(
    new Date(year, month, 1), 'Asia/Tokyo', 'yyyy/MM/dd'
  );

  return { start: start, end: end };
}

/**
 * yyyyMM 문자열에서 해당 월의 총 일수를 반환한다
 * @param {string} yyyyMM
 * @returns {number}
 */
function getDaysInMonth(yyyyMM) {
  const year = parseInt(yyyyMM.substring(0, 4), 10);
  const month = parseInt(yyyyMM.substring(4, 6), 10);
  // 다음 달 0일 = 해당 월 마지막 날
  return new Date(year, month, 0).getDate();
}

/**
 * 현재 월에서 경과한 일수를 반환한다 (오늘 포함)
 * @returns {number}
 */
function getElapsedDaysThisMonth() {
  const now = new Date();
  const today = parseInt(Utilities.formatDate(now, 'Asia/Tokyo', 'dd'), 10);
  return today;
}

/**
 * 경과 시간을 밀리초로 계산한다
 * @param {Date} startTime
 * @returns {number}
 */
function getElapsedMs(startTime) {
  return new Date().getTime() - startTime.getTime();
}

/**
 * 전각 영숫자를 반각으로 변환한다
 * 이용처명에 전각 문자가 포함되어 있으므로 정규화에 사용
 * @param {string} str
 * @returns {string}
 */
function fullWidthToHalf(str) {
  return str.replace(/[Ａ-Ｚａ-ｚ０-９]/g, function(s) {
    return String.fromCharCode(s.charCodeAt(0) - 0xFEE0);
  }).replace(/　/g, ' ') // 전각 공백 → 반각
    .replace(/．/g, '.')  // 전각 마침표
    .replace(/＊/g, '*')  // 전각 별표
    .replace(/−/g, '-')   // 전각 하이픈
    .replace(/！/g, '!')  // 전각 느낌표
    .replace(/／/g, '/'); // 전각 슬래시
}

/**
 * 거래 날짜 값을 ISO 8601(JST) 문자열로 정규화한다.
 * Sheets가 Date 객체로 자동 변환한 값과 원본 문자열을 모두 처리한다.
 * "2026/08/02 18:04" → "2026-08-02T18:04:00+09:00"
 * "2026/07/19"       → "2026-07-19T00:00:00+09:00"
 * @param {Date|string} value
 * @returns {string} 정규화 실패 시 원본 문자열
 */
function toIsoTxnDate(value) {
  if (value instanceof Date) {
    return Utilities.formatDate(value, 'Asia/Tokyo', "yyyy-MM-dd'T'HH:mm:ss'+09:00'");
  }

  var s = String(value == null ? '' : value).trim();
  if (!s) {
    return '';
  }

  var m = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})(?:\s+(\d{1,2}):(\d{1,2}))?$/);
  if (!m) {
    return s;
  }

  return m[1] + '-' + pad2(m[2]) + '-' + pad2(m[3])
    + 'T' + pad2(m[4] || 0) + ':' + pad2(m[5] || 0) + ':00+09:00';
}

/**
 * 한 자리 수를 두 자리로 채운다
 * @param {number|string} n
 * @returns {string}
 */
function pad2(n) {
  return ('0' + n).slice(-2);
}

/**
 * is_declined 열의 값을 boolean으로 정규화한다.
 * 시트는 boolean, 'TRUE', 'true', 빈 값 등을 섞어 반환할 수 있다.
 * @param {any} value
 * @returns {boolean}
 */
function toBool(value) {
  if (value === true) {
    return true;
  }
  return String(value).toUpperCase() === 'TRUE';
}
