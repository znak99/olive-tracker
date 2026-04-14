// ========================================
// SummaryService.gs — summary, total 시트 계산 및 갱신
// ========================================

/**
 * 현재 월의 거래 데이터를 기반으로 summary 시트를 갱신한다
 * amount 열(index 2)과 is_declined 열(index 6)을 참조하여 합산
 */
function refreshSummary() {
  var currentMonth = getCurrentYearMonth();
  var sheet = getSheet(currentMonth);

  // 현재 월 시트가 없으면 빈 상태로 초기화
  if (!sheet) {
    writeSummaryRow([
      currentMonth, 0, 0, getNowIso(),
      '', '', 0, 0, 0,
      getDaysInMonth(currentMonth)
    ]);
    return;
  }

  var data = getAllDataWithoutHeader(sheet);
  var stats = calculateMonthlyStats(data, currentMonth);

  writeSummaryRow([
    currentMonth,
    stats.totalAmount,
    stats.transactionCount,
    getNowIso(),
    stats.lastTxnDate,
    stats.lastTxnStore,
    stats.lastTxnAmount,
    stats.dailyAverage,
    stats.projectedMonthTotal,
    stats.daysRemaining
  ]);
}

/**
 * 거래 데이터 배열로부터 월간 통계를 계산한다
 * @param {Array<Array<any>>} data - yyyyMM 시트의 데이터 (헤더 제외)
 * @param {string} yyyyMM - 대상 월
 * @returns {{ totalAmount: number, transactionCount: number, lastTxnDate: string, lastTxnStore: string, lastTxnAmount: number, dailyAverage: number, projectedMonthTotal: number, daysRemaining: number }}
 */
function calculateMonthlyStats(data, yyyyMM) {
  var totalAmount = 0;
  var transactionCount = 0;
  var lastTxnDate = '';
  var lastTxnStore = '';
  var lastTxnAmount = 0;

  for (var i = 0; i < data.length; i++) {
    var row = data[i];
    var amount = Number(row[2]);
    var isDeclined = (row[6] === true || row[6] === 'TRUE' || row[6] === true);

    // 승인거절 건은 합산에서 제외
    if (isDeclined) {
      continue;
    }

    totalAmount += amount;
    transactionCount++;

    // 마지막 거래 정보 (배열 순서가 시간순이면 마지막이 최신)
    lastTxnDate = String(row[0]);
    lastTxnStore = String(row[1]);
    lastTxnAmount = amount;
  }

  var daysInMonth = getDaysInMonth(yyyyMM);
  var elapsedDays = getElapsedDaysThisMonth();

  // 경과일이 0이면 나눗셈 방지
  var dailyAverage = (elapsedDays > 0) ? Math.round(totalAmount / elapsedDays) : 0;
  var projectedMonthTotal = dailyAverage * daysInMonth;
  var daysRemaining = daysInMonth - elapsedDays;

  return {
    totalAmount: totalAmount,
    transactionCount: transactionCount,
    lastTxnDate: lastTxnDate,
    lastTxnStore: lastTxnStore,
    lastTxnAmount: lastTxnAmount,
    dailyAverage: dailyAverage,
    projectedMonthTotal: projectedMonthTotal,
    daysRemaining: Math.max(0, daysRemaining)
  };
}

/**
 * 특정 월의 total 시트 데이터를 갱신한다
 * yyyyMM 시트에서 합산 금액을 재계산하여 total 시트에 upsert
 * @param {string} yyyyMM
 */
function refreshTotalForMonth(yyyyMM) {
  var sheet = getSheet(yyyyMM);

  if (!sheet) {
    return;
  }

  var data = getAllDataWithoutHeader(sheet);
  var totalAmount = 0;

  for (var i = 0; i < data.length; i++) {
    var isDeclined = (data[i][6] === true || data[i][6] === 'TRUE');

    // 승인거절 건 제외
    if (isDeclined) {
      continue;
    }

    totalAmount += Number(data[i][2]);
  }

  upsertTotalRow(yyyyMM, totalAmount);
}
