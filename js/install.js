// 설치 환경 판별 + 설치 프롬프트 (홈 배너와 install.html 이 함께 사용)
let deferred = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; window.dispatchEvent(new Event('installready')); });
window.addEventListener('appinstalled', () => { deferred = null; });

export function env() {
  const ua = navigator.userAgent || '';
  const kakao = /KAKAOTALK/i.test(ua);
  const naver = /NAVER\(inapp/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const iosSafari = ios && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line/i.test(ua);
  return { kakao, naver, ios, android, standalone, iosSafari, inapp: kakao || naver || /Instagram|FBAN|FBAV|Line\//i.test(ua) };
}
export const canPromptInstall = () => !!deferred;
export async function promptInstall() {
  if (!deferred) return 'unavailable';
  deferred.prompt(); const r = await deferred.userChoice; deferred = null; return r.outcome;
}
/** 카카오톡 인앱 브라우저에서 기본 브라우저로 다시 열기 */
export function openExternalUrl(url) {
  return 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url);
}
/** Android 인앱 브라우저 → Chrome 으로 열기(intent) */
export function chromeIntentUrl(url) {
  const u = new URL(url);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=${u.protocol.replace(':', '')};package=com.android.chrome;end`;
}
