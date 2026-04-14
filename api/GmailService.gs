// ========================================
// GmailService.gs — Gmail 검색, 메일 본문 추출
// ========================================

/**
 * 자동 실행용: 최근 미처리 이용통지 메일 스레드를 검색한다
 * parsed 라벨이 없고, 최근 1시간 이내 메일만 대상
 * @returns {GmailThread[]}
 */
function searchNewMailThreads() {
  return GmailApp.search(GMAIL_SEARCH_QUERY_AUTO, 0, GMAIL_SEARCH_MAX_THREADS);
}

/**
 * 수동 실행용: 특정 월의 모든 이용통지 메일 스레드를 검색한다
 * parsed 라벨 여부와 무관하게 전체 검색
 * @param {string} yyyyMM - 대상 월 (예: "202604")
 * @returns {GmailThread[]}
 */
function searchMailThreadsByMonth(yyyyMM) {
  const range = getMonthDateRange(yyyyMM);

  // parsed 라벨을 제외하지 않음 — 전체 재검색
  const query = 'from:' + GMAIL_SENDER
    + ' subject:(ご利用のお知らせ OR ご利用明細のお知らせ)'
    + ' after:' + range.start
    + ' before:' + range.end;

  return GmailApp.search(query, 0, GMAIL_SEARCH_MAX_THREADS);
}

/**
 * 스레드 배열에서 모든 개별 메시지를 추출한다
 * @param {GmailThread[]} threads
 * @returns {GmailMessage[]}
 */
function extractMessagesFromThreads(threads) {
  const messages = [];

  for (var i = 0; i < threads.length; i++) {
    var threadMessages = threads[i].getMessages();
    for (var j = 0; j < threadMessages.length; j++) {
      messages.push(threadMessages[j]);
    }
  }

  return messages;
}

/**
 * 메시지에서 플레인 텍스트 본문을 추출한다
 * @param {GmailMessage} message
 * @returns {string}
 */
function getMailBody(message) {
  return message.getPlainBody();
}

/**
 * 메시지의 고유 ID를 반환한다 (중복 방지 키)
 * @param {GmailMessage} message
 * @returns {string}
 */
function getMailId(message) {
  return message.getId();
}

/**
 * 처리 완료된 스레드에 parsed 라벨을 부착한다
 * 라벨이 존재하지 않으면 자동 생성
 * @param {GmailThread[]} threads
 */
function markThreadsAsParsed(threads) {
  if (threads.length === 0) {
    return;
  }

  var label = GmailApp.getUserLabelByName(GMAIL_PARSED_LABEL_NAME);

  // 라벨이 없으면 생성
  if (!label) {
    label = GmailApp.createLabel(GMAIL_PARSED_LABEL_NAME);
  }

  for (var i = 0; i < threads.length; i++) {
    label.addToThread(threads[i]);
  }
}
