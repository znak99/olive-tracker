// ========================================
// generate-vapid-keys.cjs — VAPID 키 쌍 생성 스크립트
// 최초 1회만 실행. 생성된 키를 Cloudflare Pages에 설정한다.
//
// 실행 방법:
//   npm i
//   node generate-vapid-keys.cjs
// ========================================

const webpush = require('web-push');
const keys = webpush.generateVAPIDKeys();

console.log('===== VAPID Keys 생성 완료 =====');
console.log('');
console.log('Public Key:');
console.log(keys.publicKey);
console.log('');
console.log('Private Key:');
console.log(keys.privateKey);
console.log('');
console.log('===== 설정 방법 =====');
console.log('1. Pages 환경변수 VITE_VAPID_PUBLIC_KEY → Public Key');
console.log('2. Pages 시크릿 VAPID_PUBLIC_KEY → Public Key');
console.log('3. Pages 시크릿 VAPID_PRIVATE_KEY → Private Key');
console.log('4. 키를 저장한 평문 파일은 남기지 마세요.');
