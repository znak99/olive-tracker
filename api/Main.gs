// ========================================
// Main.gs — 진입점 함수 (autoSync, manualSync, doGet)
// ========================================

/**
 * 자동 실행 진입점 (5분 간격 트리거)
 * Gmail에서 미처리 이용통지 메일을 검색하여 파싱 → 기록 → 갱신
 */
function autoSync() {
  var startTime = new Date();

  try {
    // 1단계: Gmail 검색
    var searchStart = new Date();
    var threads = searchNewMailThreads();
    var messages = extractMessagesFromThreads(threads);
    writeLog('SEARCH', 'Found ' + threads.length + ' threads, ' + messages.length + ' messages', getElapsedMs(searchStart));

    if (messages.length === 0) {
      return;
    }

    // 2단계: 파싱 + 기록
    var result = processMessages(messages);

    // 3단계: 처리 완료 라벨 부착
    markThreadsAsParsed(threads);

    // 4단계: summary / total 갱신
    refreshSummary();
    refreshTotalForMonth(getCurrentYearMonth());

    // 5단계: 오래된 로그 삭제
    var cleanupStart = new Date();
    var deletedLogs = cleanupOldLogs();
    if (deletedLogs > 0) {
      writeLog('CLEANUP', 'Deleted ' + deletedLogs + ' rows older than ' + LOG_RETENTION_DAYS + ' days', getElapsedMs(cleanupStart));
    }

    // 6단계: 푸시 알림 (Phase 4에서 실제 구현)
    sendPushForNewTransactions(result.newTransactions);

    writeLog('SYNC_COMPLETE', 'auto: ' + result.newCount + ' new, ' + result.skipCount + ' skip', getElapsedMs(startTime));

  } catch (e) {
    writeLog('ERROR', 'autoSync: ' + e.message, getElapsedMs(startTime));
    throw e;
  }
}

/**
 * 수동 실행 진입점: 특정 월의 이용내역을 전체 재검색하여 기록한다
 * GAS 에디터에서 직접 실행하거나 wrapper 함수를 통해 호출
 * @param {string} yyyyMM - 대상 월 (예: "202604")
 */
function manualSync(yyyyMM) {
  var startTime = new Date();

  try {
    // 파라미터 검증
    validateManualSyncParam(yyyyMM);

    writeLog('MANUAL_SYNC', 'Start: ' + yyyyMM, 0);

    // 1단계: 해당 월 전체 메일 검색
    var searchStart = new Date();
    var threads = searchMailThreadsByMonth(yyyyMM);
    var messages = extractMessagesFromThreads(threads);
    writeLog('SEARCH', 'Manual ' + yyyyMM + ': ' + threads.length + ' threads, ' + messages.length + ' messages', getElapsedMs(searchStart));

    if (messages.length === 0) {
      writeLog('MANUAL_SYNC', 'Complete: ' + yyyyMM + ' — no mails found', getElapsedMs(startTime));
      return;
    }

    // 2단계: 파싱 + 기록
    var result = processMessages(messages);

    // 3단계: 해당 월에 parsed 라벨 부착
    markThreadsAsParsed(threads);

    // 4단계: total 갱신
    refreshTotalForMonth(yyyyMM);

    // 현재 월이면 summary도 갱신
    if (yyyyMM === getCurrentYearMonth()) {
      refreshSummary();
    }

    writeLog('MANUAL_SYNC', 'Complete: ' + yyyyMM + ' — ' + result.newCount + ' new, ' + result.skipCount + ' skip', getElapsedMs(startTime));

  } catch (e) {
    writeLog('ERROR', 'manualSync(' + yyyyMM + '): ' + e.message, getElapsedMs(startTime));
    throw e;
  }
}

/**
 * manualSync 파라미터를 검증한다
 * @param {string} yyyyMM
 * @throws {Error} 유효하지 않은 파라미터
 */
function validateManualSyncParam(yyyyMM) {
  if (!isValidYearMonth(yyyyMM)) {
    throw new Error('잘못된 형식: ' + yyyyMM + ' (yyyyMM 형식 필요)');
  }

  // 미래 월 거부
  var currentMonth = getCurrentYearMonth();
  if (yyyyMM > currentMonth) {
    throw new Error('미래 월은 처리할 수 없습니다: ' + yyyyMM);
  }

  // 너무 과거 월 경고
  var year = parseInt(yyyyMM.substring(0, 4), 10);
  var month = parseInt(yyyyMM.substring(4, 6), 10);
  var targetDate = new Date(year, month - 1, 1);
  var limitDate = new Date();
  limitDate.setMonth(limitDate.getMonth() - MANUAL_SYNC_MAX_MONTHS_AGO);

  if (targetDate < limitDate) {
    throw new Error(MANUAL_SYNC_MAX_MONTHS_AGO + '개월 이전의 데이터는 처리할 수 없습니다: ' + yyyyMM);
  }
}

/**
 * 메시지 배열을 파싱하고 Sheets에 기록한다
 * autoSync와 manualSync 모두에서 사용하는 공통 처리 로직
 * @param {GmailMessage[]} messages
 * @returns {{ newCount: number, skipCount: number, newTransactions: Array }}
 */
function processMessages(messages) {
  // 월별로 그룹화할 거래 버퍼: { "202604": [row, row, ...], ... }
  var monthBuffers = {};
  // 월별 기존 mail_id 캐시: { "202604": { "id1": true, ... }, ... }
  var existingIdCache = {};
  var newCount = 0;
  var skipCount = 0;
  var newTransactions = [];

  for (var i = 0; i < messages.length; i++) {
    var parseStart = new Date();
    var message = messages[i];
    var mailId = getMailId(message);
    var body = getMailBody(message);

    // 파싱
    var transactions = parseTransactions(body);

    if (transactions.length === 0) {
      skipCount++;
      writeLog('PARSE', 'Skip (non-transaction mail): ' + mailId, getElapsedMs(parseStart));
      continue;
    }

    // 각 거래를 해당 월의 시트에 분배
    for (var j = 0; j < transactions.length; j++) {
      var tx = transactions[j];
      var targetMonth = extractYearMonthFromDate(tx.date);

      if (!targetMonth) {
        writeLog('PARSE', 'Date parse failed: ' + tx.date + ' in mail ' + mailId, getElapsedMs(parseStart));
        continue;
      }

      // 해당 월의 기존 mail_id Set을 캐시에서 가져오거나 로드
      if (!existingIdCache[targetMonth]) {
        var txSheet = getOrCreateTransactionSheet(targetMonth);
        // mail_id는 5번째 열 (0-based index 4)
        existingIdCache[targetMonth] = getColumnAsSet(txSheet, 4);
      }

      // 중복 체크: 동일 mail_id가 이미 존재하면 스킵
      if (existingIdCache[targetMonth][mailId]) {
        skipCount++;
        continue;
      }

      // 월별 버퍼에 행 추가
      if (!monthBuffers[targetMonth]) {
        monthBuffers[targetMonth] = [];
      }

      var row = [
        tx.date,
        tx.store,
        tx.amount,
        tx.cardType,
        mailId,
        tx.parseStatus,
        tx.isDeclined
      ];

      monthBuffers[targetMonth].push(row);
      newCount++;

      // 푸시 알림용 데이터 수집
      newTransactions.push({
        date: tx.date,
        store: tx.store,
        amount: tx.amount,
        isDeclined: tx.isDeclined
      });
    }

    // 동일 메일의 여러 거래가 같은 mail_id를 가지므로, 캐시에 등록
    for (var month in existingIdCache) {
      existingIdCache[month][mailId] = true;
    }

    writeLog('PARSE', 'Parsed ' + transactions.length + ' tx from mail ' + mailId, getElapsedMs(parseStart));
  }

  // 월별 batch write
  var writeStart = new Date();
  for (var ym in monthBuffers) {
    var sheet = getOrCreateTransactionSheet(ym);
    appendRows(sheet, monthBuffers[ym]);
  }

  if (newCount > 0) {
    writeLog('WRITE', newCount + ' rows written', getElapsedMs(writeStart));
  }

  return {
    newCount: newCount,
    skipCount: skipCount,
    newTransactions: newTransactions
  };
}

// ========================================
// 수동 실행 wrapper 함수
// GAS 에디터에서 함수 선택 드롭다운에 표시하기 위한 용도
// ========================================

/** 현재 월 수동 동기화 */
function syncCurrentMonth() {
  manualSync(getCurrentYearMonth());
}

// ========================================
// 트리거 등록 함수 (최초 1회만 실행)
// ========================================

/**
 * autoSync를 5분 간격으로 실행하는 트리거를 등록한다
 * 중복 등록 방지를 위해 기존 트리거를 먼저 확인
 */
function setupTrigger() {
  // 기존 autoSync 트리거 제거
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'autoSync') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }

  // 5분 간격 트리거 신규 등록
  ScriptApp.newTrigger('autoSync')
    .timeBased()
    .everyMinutes(5)
    .create();

  writeLog('SETUP', 'autoSync trigger registered (every 5 min)', 0);
}

/**
 * 모든 시트를 초기화한다 (최초 1회 실행)
 * summary, log, total, 현재 월 시트를 생성
 */
function initializeSheets() {
  getOrCreateSheet(SHEET_SUMMARY, SUMMARY_HEADERS);
  getOrCreateSheet(SHEET_LOG, LOG_HEADERS);
  getOrCreateSheet(SHEET_TOTAL, TOTAL_HEADERS);
  getOrCreateTransactionSheet(getCurrentYearMonth());

  // summary 초기값 설정
  refreshSummary();

  writeLog('SETUP', 'All sheets initialized', 0);
}
