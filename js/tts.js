// 낭독(TTS): 브라우저 speechSynthesis. 한 절씩 순서대로 읽는다.
// 쓸 수 있는 목소리는 기기(아이폰·안드로이드·PC)에 설치된 음성에 따라 다르다.
let token = 0;
export const ttsSupported = () => 'speechSynthesis' in window;
export function stop() { token++; try { speechSynthesis.cancel(); } catch {} }

const MALE = /injoon|인준|minsu|민수|hyunsu|현수|bongjin|봉진|gookmin|국민|jinho|진호|male|남성|남자|ko-kr-x-(ism|jmh)/i;
const FEMALE = /sunhi|선희|yuna|유나|sora|소라|heami|해미|jimin|지민|seohyeon|서현|suhyun|수현|female|여성|여자|google|ko-kr-x-(kob|koc|kod)/i;
/** 이름으로 짐작한 성별: 'm' | 'f' | '' (확실하지 않으면 빈 값) */
export const genderOf = (v) => (MALE.test(v.name + ' ' + v.voiceURI) ? 'm' : FEMALE.test(v.name + ' ' + v.voiceURI) ? 'f' : '');

/** 이 기기의 한국어 목소리 목록 (목록이 늦게 채워지는 브라우저를 위해 잠시 기다린다) */
export function koVoices(timeout = 1500) {
  if (!ttsSupported()) return Promise.resolve([]);
  const pick = () => speechSynthesis.getVoices().filter((v) => /^ko/i.test(v.lang));
  const now = pick();
  if (now.length) return Promise.resolve(sortVoices(now));
  return new Promise((res) => {
    const done = () => { speechSynthesis.removeEventListener?.('voiceschanged', done); clearTimeout(t); res(sortVoices(pick())); };
    const t = setTimeout(done, timeout);
    speechSynthesis.addEventListener?.('voiceschanged', done);
  });
}
function sortVoices(l) {   // 고품질(Natural·향상됨) 먼저, 그다음 여성·남성 순
  const q = (v) => (/natural|neural|enhanced|premium|향상|고품질/i.test(v.name) ? 0 : 1);
  return l.slice().sort((a, b) => q(a) - q(b) || a.name.localeCompare(b.name, 'ko'));
}
const findVoice = (uri) => (uri ? speechSynthesis.getVoices().find((v) => v.voiceURI === uri || v.name === uri) : null);

/** opts: { rate, pitch, voice(voiceURI) } */
export function speak(items, opts, onItem, onEnd) {
  stop(); const my = token; let i = 0;
  const { rate = 0.9, pitch = 1, voice = '' } = typeof opts === 'number' ? { rate: opts } : opts || {};
  const v = findVoice(voice) || speechSynthesis.getVoices().find((x) => /^ko/i.test(x.lang));
  const next = () => {
    if (my !== token) return;
    if (i >= items.length) { onEnd && onEnd(); return; }
    const it = items[i++]; onItem && onItem(it);
    const u = new SpeechSynthesisUtterance(it.text); u.lang = 'ko-KR'; u.rate = rate; u.pitch = pitch; if (v) u.voice = v;
    u.onend = next; u.onerror = () => { if (my === token) onEnd && onEnd(); };
    speechSynthesis.speak(u);
  };
  next();
}
/** 들어보기 */
export function sample(voice, rate, pitch) { speak([{ text: '여호와는 나의 목자시니 내가 부족함이 없으리로다' }], { voice, rate, pitch }); }
