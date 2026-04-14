// ========================================
// LogService.gs — 로그 기록 및 오래된 로그 삭제
// ========================================

/**
 * 로그 시트에 1건의 로그를 기록한다
 * @param {string} action - SEARCH / PARSE / WRITE / ERROR / CLEANUP / MANUAL_SYNC / PUSH_SENT
 * @param {string} detail - 로그 상세 내용
 * @param {number} durationMs - 해당 단계 소요 시간 (밀리초)
 */
function writeLog(action, detail, durationMs) {
  try {
    var sheet = getOrCreateSheet(SHEET_LOG, LOG_HEADERS);
    var timestamp = getNowIso();
    appendRows(sheet, [[timestamp, action, detail, durationMs]]);
  } catch (e) {
    // 로그 기록 실패 시에도 메인 로직을 중단하지 않는다
    Logger.log('로그 기록 실패: ' + e.message);
  }
}

/**
 * LOG_RETENTION_DAYS일 이전의 로그를 삭제한다
 * 로그는 시간순 정렬이므로, 상단부터 순회하여 기준일 이전 행을 카운트한 뒤 일괄 삭제
 * @returns {number} 삭제된 행 수
 */
function cleanupOldLogs() {
  var sheet = getSheet(SHEET_LOG);

  if (!sheet) {
    return 0;
  }

  var data = getAllDataWithoutHeader(sheet);

  if (data.length === 0) {
    return 0;
  }

  // 기준 시각: 현재로부터 LOG_RETENTION_DAYS일 전
  var cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - LOG_RETENTION_DAYS);

  var deleteCount = 0;

  // 로그는 오래된 순서(상단)부터 정렬되어 있으므로,
  // 기준일보다 오래된 행이 연속으로 나타남
  for (var i = 0; i < data.length; i++) {
    var logTimestamp = new Date(data[i][0]);

    // 유효하지 않은 날짜이면 삭제 대상으로 간주
    if (isNaN(logTimestamp.getTime()) || logTimestamp < cutoffDate) {
      deleteCount++;
    } else {
      // 기준일 이후 행이 나오면 이후는 전부 보존 대상
      break;
    }
  }

  if (deleteCount > 0) {
    // 헤더(1행) 다음인 2행부터 deleteCount만큼 삭제
    deleteRows(sheet, 2, deleteCount);
  }

  return deleteCount;
}
