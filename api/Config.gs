// ========================================
// Config.gs — 상수 및 설정값 관리
// ========================================

// --- Gmail 검색 설정 ---
const GMAIL_SENDER = 'vpass.ne.jp';
const GMAIL_SEARCH_SUBJECT = 'subject:(ご利用のお知らせ OR ご利用明細のお知らせ)';
const GMAIL_SEARCH_MAX_THREADS = 50;
const GMAIL_PARSED_LABEL_NAME = 'parsed';

// 검색 시작점을 과거로 당기는 안전 마진 (초). 중복은 mail_id로 걸러진다.
const GMAIL_SEARCH_OVERLAP_SEC = 600;         // 10분
// 커서가 없거나 너무 오래되었을 때의 최대 소급 범위 (초)
const GMAIL_SEARCH_MAX_LOOKBACK_SEC = 7 * 24 * 60 * 60;   // 7일

// --- Sheets 시트명 ---
const SHEET_SUMMARY = 'summary';
const SHEET_LOG = 'log';
const SHEET_TOTAL = 'total';

// --- summary 시트 헤더 (A~J) ---
const SUMMARY_HEADERS = [
  'current_month', 'total_amount', 'transaction_count',
  'last_updated', 'last_txn_date', 'last_txn_store',
  'last_txn_amount', 'daily_average', 'projected_month_total',
  'days_remaining'
];

// --- log 시트 헤더 ---
const LOG_HEADERS = ['timestamp', 'action', 'detail', 'duration_ms'];

// --- yyyyMM 시트 헤더 ---
const TRANSACTION_HEADERS = [
  'date', 'store', 'amount', 'card_type',
  'mail_id', 'parse_status', 'is_declined'
];

// --- total 시트 헤더 ---
const TOTAL_HEADERS = ['month', 'total_amount'];

// --- 로그 보존 기간 (일) ---
const LOG_RETENTION_DAYS = 40;

// --- 카드 종류 식별자 ---
const CARD_TYPE_GENERAL = 'GENERAL';
const CARD_TYPE_GOLD = 'GOLD';

// --- 파싱 상태 ---
const PARSE_STATUS_OK = 'OK';
const PARSE_STATUS_PARTIAL = 'PARTIAL';

// --- manualSync 안전장치 ---
const MANUAL_SYNC_MAX_MONTHS_AGO = 12;

// --- 무시해야 할 메일 패턴 (본문에 포함 시) ---
const SKIP_PATTERN_CUMULATIVE = 'ご利用累計金額到達日';
const DECLINED_PATTERN = 'カードがご利用いただけなかった';

// --- 거래 추출용 정규식 패턴 ---
// 플레인 텍스트에서 ◇利用日：~ ◇利用金額： 블록을 반복 추출
const REGEX_TRANSACTION_BLOCK = /◇利用日[：:](.+?)[\r\n]+.*?◇利用先[：:](.+?)[\r\n]+.*?◇利用取引[：:](.+?)[\r\n]+.*?◇利用金額[：:](.+?)[\r\n]/gs;

// 금액 파싱: "-5,800円" 또는 "1,280.00JPY"
const REGEX_AMOUNT = /(-?[\d,]+(?:\.\d+)?)\s*(?:円|JPY)/;

// 카드 종류 판별
const REGEX_CARD_GOLD = /ゴールド/;

// 이용처 불명 판별 (Visa加盟店 등)
const REGEX_STORE_UNKNOWN = /^(Visa加盟店|Mastercard加盟店|VISA加盟店)$/;
