// ========================================
// ApiService.gs — doGet JSON API 엔드포인트
// PWA 프론트엔드에서 호출하는 API
// ========================================

/**
 * Web App의 GET 요청을 처리한다
 * action 파라미터로 분기: summary / transactions / monthly / notifications
 * @param {Object} e - 이벤트 객체 (e.parameter.action 등)
 * @returns {TextOutput} JSON 응답
 */
function doGet(e) {
  try {
    var expected = PropertiesService.getScriptProperties().getProperty('GAS_TOKEN');
    var given = (e && e.parameter && e.parameter.token) ? e.parameter.token : '';
    if (!expected || given !== expected) {
      return createJsonResponse({ error: 'unauthorized' });
    }

    var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : '';

    var result;

    switch (action) {
      case 'summary':
        result = handleGetSummary();
        break;
      case 'transactions':
        var month = (e.parameter.month) ? e.parameter.month : getCurrentYearMonth();
        result = handleGetTransactions(month);
        break;
      case 'monthly':
        result = handleGetMonthly();
        break;
      case 'notifications':
        // lastChecked 파라미터 이후의 신규 알림만 반환
        var lastChecked = (e.parameter.lastChecked) ? e.parameter.lastChecked : '';
        result = getNewNotifications(lastChecked);
        break;
      default:
        result = { error: 'Unknown action: ' + action, validActions: ['summary', 'transactions', 'monthly', 'notifications'] };
    }

    return createJsonResponse(result);

  } catch (err) {
    return createJsonResponse({ error: err.message });
  }
}

/**
 * summary 시트 데이터를 JSON 객체로 반환한다
 * @returns {Object}
 */
function handleGetSummary() {
  var sheet = getSheet(SHEET_SUMMARY);

  if (!sheet || sheet.getLastRow() < 2) {
    return { error: 'summary sheet not found or empty' };
  }

  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var values = sheet.getRange(2, 1, 1, sheet.getLastColumn()).getValues()[0];

  var obj = {};
  for (var i = 0; i < headers.length; i++) {
    obj[headers[i]] = values[i];
  }

  return obj;
}

/**
 * 특정 월의 거래 내역을 JSON 배열로 반환한다
 * @param {string} month - yyyyMM
 * @returns {Array<Object>}
 */
function handleGetTransactions(month) {
  if (!isValidYearMonth(month)) {
    return { error: 'Invalid month format: ' + month };
  }

  var sheet = getSheet(month);
  if (!sheet) {
    return [];
  }

  var data = getAllDataWithoutHeader(sheet);
  var transactions = [];

  for (var i = 0; i < data.length; i++) {
    var mailId = String(data[i][4]);
    transactions.push({
      id: mailId + '#' + (i + 2),
      date: toIsoTxnDate(data[i][0]),
      store: String(data[i][1]),
      amount: Number(data[i][2]),
      cardType: String(data[i][3]),
      mailId: mailId,
      parseStatus: String(data[i][5]),
      isDeclined: toBool(data[i][6]),
      rowIndex: i + 2
    });
  }

  // 날짜 내림차순. 동률이면 나중에 기록된 행이 앞으로 온다.
  transactions.sort(function (a, b) {
    if (a.date !== b.date) {
      return a.date < b.date ? 1 : -1;
    }
    return b.rowIndex - a.rowIndex;
  });

  for (var k = 0; k < transactions.length; k++) {
    delete transactions[k].rowIndex;
  }

  return transactions;
}

/**
 * total 시트의 전체 월별 합산 데이터를 JSON 배열로 반환한다
 * @returns {Array<Object>}
 */
function handleGetMonthly() {
  var sheet = getSheet(SHEET_TOTAL);

  if (!sheet) {
    return [];
  }

  var data = getAllDataWithoutHeader(sheet);
  var monthly = [];

  for (var i = 0; i < data.length; i++) {
    monthly.push({
      month: data[i][0],
      totalAmount: data[i][1]
    });
  }

  return monthly;
}

/**
 * JSON 응답 TextOutput을 생성한다
 * @param {Object} data
 * @returns {TextOutput}
 */
function createJsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
