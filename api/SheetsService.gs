// ========================================
// SheetsService.gs — Google Sheets 읽기/쓰기 전담
// ========================================

/**
 * 현재 스프레드시트 객체를 반환한다
 * @returns {Spreadsheet}
 */
function getSpreadsheet() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

/**
 * 지정된 이름의 시트를 반환한다. 없으면 null.
 * @param {string} sheetName
 * @returns {Sheet | null}
 */
function getSheet(sheetName) {
  return getSpreadsheet().getSheetByName(sheetName);
}

/**
 * 지정된 이름의 시트를 반환한다. 없으면 헤더와 함께 생성.
 * @param {string} sheetName
 * @param {string[]} headers - 헤더 배열
 * @returns {Sheet}
 */
function getOrCreateSheet(sheetName, headers) {
  var sheet = getSheet(sheetName);

  if (!sheet) {
    sheet = getSpreadsheet().insertSheet(sheetName);
    // 헤더 행 삽입 (batch write)
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    // 헤더 행 굵게 표시
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }

  return sheet;
}

/**
 * yyyyMM 거래 시트를 가져오거나 생성한다
 * @param {string} yyyyMM
 * @returns {Sheet}
 */
function getOrCreateTransactionSheet(yyyyMM) {
  return getOrCreateSheet(yyyyMM, TRANSACTION_HEADERS);
}

/**
 * 시트의 전체 데이터를 2차원 배열로 반환한다 (헤더 제외)
 * @param {Sheet} sheet
 * @returns {Array<Array<any>>}
 */
function getAllDataWithoutHeader(sheet) {
  var lastRow = sheet.getLastRow();

  // 헤더만 있거나 비어있으면 빈 배열 반환
  if (lastRow <= 1) {
    return [];
  }

  var lastCol = sheet.getLastColumn();
  return sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
}

/**
 * 시트에서 특정 열의 모든 값을 Set으로 반환한다 (헤더 제외)
 * 중복 체크용으로 mail_id 컬럼을 빠르게 조회할 때 사용
 * @param {Sheet} sheet
 * @param {number} colIndex - 0-based 열 인덱스
 * @returns {Set<string>}
 */
function getColumnAsSet(sheet, colIndex) {
  var data = getAllDataWithoutHeader(sheet);
  var set = {};

  for (var i = 0; i < data.length; i++) {
    var val = String(data[i][colIndex]);
    if (val) {
      set[val] = true;
    }
  }

  return set;
}

/**
 * 시트 끝에 여러 행을 한 번에 추가한다 (batch write)
 * @param {Sheet} sheet
 * @param {Array<Array<any>>} rows - 추가할 2차원 배열
 */
function appendRows(sheet, rows) {
  if (rows.length === 0) {
    return;
  }

  var lastRow = sheet.getLastRow();
  sheet.getRange(lastRow + 1, 1, rows.length, rows[0].length).setValues(rows);
}

/**
 * 시트의 특정 행 범위를 삭제한다 (로그 정리용)
 * 행 번호는 1-based이며, 아래에서 위로 삭제하여 인덱스 어긋남 방지
 * @param {Sheet} sheet
 * @param {number} startRow - 삭제 시작 행 (1-based, 헤더 제외하려면 2 이상)
 * @param {number} count - 삭제할 행 수
 */
function deleteRows(sheet, startRow, count) {
  if (count <= 0) {
    return;
  }
  sheet.deleteRows(startRow, count);
}

/**
 * summary 시트의 2행 전체를 한 번에 덮어쓴다
 * @param {Array<any>} values - SUMMARY_HEADERS 순서에 맞는 값 배열
 */
function writeSummaryRow(values) {
  var sheet = getOrCreateSheet(SHEET_SUMMARY, SUMMARY_HEADERS);
  sheet.getRange(2, 1, 1, values.length).setValues([values]);
}

/**
 * total 시트에서 특정 월의 행을 찾아 금액을 갱신한다 (upsert)
 * @param {string} yyyyMM
 * @param {number} totalAmount
 */
function upsertTotalRow(yyyyMM, totalAmount) {
  var sheet = getOrCreateSheet(SHEET_TOTAL, TOTAL_HEADERS);
  var data = getAllDataWithoutHeader(sheet);

  // 기존 월 행 탐색
  for (var i = 0; i < data.length; i++) {
    if (String(data[i][0]) === yyyyMM) {
      // 기존 행 갱신 (i+2: 헤더 1행 + 0-based → 1-based)
      sheet.getRange(i + 2, 2).setValue(totalAmount);
      return;
    }
  }

  // 신규 월 추가
  appendRows(sheet, [[yyyyMM, totalAmount]]);
}
