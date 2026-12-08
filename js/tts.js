// 낭독(TTS): 브라우저 speechSynthesis. 한 절씩 순서대로 읽는다.
let token = 0;
export const ttsSupported = () => 'speechSynthesis' in window;
export function stop() { token++; try { speechSynthesis.cancel(); } catch {} }
export function speak(items, rate, onItem, onEnd) {
  stop(); const my = token; let i = 0;
  const voices = speechSynthesis.getVoices(); const ko = voices.find((v) => /^ko/i.test(v.lang));
  const next = () => {
    if (my !== token) return;
    if (i >= items.length) { onEnd && onEnd(); return; }
    const it = items[i++]; onItem && onItem(it);
    const u = new SpeechSynthesisUtterance(it.text); u.lang = 'ko-KR'; u.rate = rate; if (ko) u.voice = ko;
    u.onend = next; u.onerror = () => { if (my === token) onEnd && onEnd(); };
    speechSynthesis.speak(u);
  };
  next();
}
