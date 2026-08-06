// ========================================
// PushService.gs — Web Push 발신 서비스
// ========================================

/**
 * 신규 거래를 게이트웨이의 발신 엔드포인트로 전달한다.
 * 푸시 실패가 동기화 전체를 실패시키지 않도록 예외를 삼킨다.
 * @param {Array<{date: string, store: string, amount: number, isDeclined: boolean}>} transactions
 */
function sendPushForNewTransactions(transactions) {
  if (!transactions || transactions.length === 0) {
    return;
  }

  var props = PropertiesService.getScriptProperties();
  var endpoint = props.getProperty('PUSH_ENDPOINT');
  var token = props.getProperty('PUSH_SEND_TOKEN');

  if (!endpoint || !token) {
    writeLog('PUSH_SKIP', 'PUSH_ENDPOINT or PUSH_SEND_TOKEN not configured', 0);
    return;
  }

  var start = new Date();
  try {
    var summary = handleGetSummary();
    var monthlyTotal = Number(summary.total_amount) || 0;
    var notifications = [];
    for (var i = 0; i < transactions.length; i++) {
      var tx = transactions[i];
      notifications.push({
        title: 'Olive Flexible Pay Gold',
        body: tx.store + ' ¥' + Math.abs(tx.amount).toLocaleString()
          + '\n이번달 사용금액: ¥' + monthlyTotal.toLocaleString(),
        url: '/'
      });
    }

    var res = UrlFetchApp.fetch(endpoint, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'X-Olive-Push-Token': token },
      payload: JSON.stringify({ notifications: notifications }),
      muteHttpExceptions: true
    });

    writeLog('PUSH_SENT', notifications.length + ' sent, status=' + res.getResponseCode(), getElapsedMs(start));
  } catch (e) {
    writeLog('ERROR', 'push send failed: ' + e.message, getElapsedMs(start));
  }
}

/**
 * 실제 결제 없이 Vpass 형식의 0엔 결제를 파싱해 Web Push 전체 경로를 점검한다.
 * 거래 시트와 합계에는 기록하지 않으며 GAS 편집기에서 수동으로만 실행한다.
 */
function testSimulatedPaymentPush() {
  var paymentDate = Utilities.formatDate(
    new Date(),
    Session.getScriptTimeZone(),
    'yyyy/MM/dd HH:mm'
  );
  var body = 'Ｏｌｉｖｅ　ゴールド会員　様\n'
    + 'ご利用カード：Ｏｌｉｖｅ　ゴールド／クレジット\n'
    + '◇利用日：' + paymentDate + '\n'
    + '◇利用先：SIMULATED PAYMENT\n'
    + '◇利用取引：買物\n'
    + '◇利用金額：0円\n';
  var transactions = parseTransactions(body);

  if (transactions.length !== 1 || transactions[0].amount !== 0) {
    throw new Error('모의 결제 파싱 실패');
  }

  writeLog('TEST_PAYMENT', 'Simulated ¥0 payment parsed; sending Web Push', 0);
  sendPushForNewTransactions(transactions);
}
