// 음성 인식(지원 브라우저에서만). 안 되면 호출하는 쪽이 글자 입력으로 안내한다.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const voiceSupported = () => !!SR;
export function listen(onResult, onError, onEnd) {
  const r = new SR(); r.lang = 'ko-KR'; r.interimResults = false; r.maxAlternatives = 1;
  r.onresult = (e) => onResult(e.results[0][0].transcript);
  r.onerror = (e) => onError && onError(e.error);
  r.onend = () => onEnd && onEnd();
  r.start(); return () => { try { r.stop(); } catch {} };
}
