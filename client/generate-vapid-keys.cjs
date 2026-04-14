// ========================================
// generate-vapid-keys.js — VAPID 키 쌍 생성 스크립트
// 최초 1회만 실행. 생성된 키를 GAS와 PWA에 각각 설정한다.
//
// 실행 방법:
//   npm install web-push
//   node generate-vapid-keys.js
// ========================================

const webpush = require('web-push');
const keys = webpush.generateVAPIDKeys();

console.log('===== VAPID Keys 생성 완료 =====');
console.log('');
console.log('Public Key (PWA에 설정):');
console.log(keys.publicKey);
console.log('');
console.log('Private Key (GAS PropertiesService에 설정):');
console.log(keys.privateKey);
console.log('');
console.log('===== 설정 방법 =====');
console.log('1. PWA: src/constants/index.ts → VAPID_PUBLIC_KEY에 Public Key 붙여넣기');
console.log('2. GAS: setupPushKeys() 함수 실행하여 Private Key 저장');
