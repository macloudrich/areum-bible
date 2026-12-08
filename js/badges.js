// 배지: 읽기 습관을 응원하는 작은 보상 (기기에만 저장)
import { readlog, streakOf, bookmarks, progress, highlights } from './store.js';
export const BADGES = [
  { id: 'first', name: '첫 걸음', desc: '처음으로 한 장 읽기', icon: 'sunrise', test: (r) => Object.keys(r.chapters).length >= 1 },
  { id: 'ch10', name: '말씀 열 장', desc: '10장 읽기', icon: 'scroll', test: (r) => Object.keys(r.chapters).length >= 10 },
  { id: 'ch50', name: '말씀 오십 장', desc: '50장 읽기', icon: 'crown', test: (r) => Object.keys(r.chapters).length >= 50 },
  { id: 'st3', name: '사흘 연속', desc: '3일 연속 읽기', icon: 'flame', test: (r) => Math.max(r.best, streakOf(r.days)) >= 3 },
  { id: 'st7', name: '한 주 내내', desc: '7일 연속 읽기', icon: 'flame', test: (r) => Math.max(r.best, streakOf(r.days)) >= 7 },
  { id: 'gospel', name: '복음서 여행자', desc: '사복음서를 한 장씩 모두 읽기', icon: 'heart', test: (r) => [39, 40, 41, 42].every((b) => Object.keys(r.chapters).some((k) => k.startsWith(b + ':'))) },
  { id: 'jn21', name: '요한복음 완주', desc: '예수님 처음 만나기 코스 완주', icon: 'award', test: () => progress.of('jn21').done.length >= 21 },
  { id: 'mk16', name: '마가복음 완주', desc: '예수님의 하루하루 코스 완주', icon: 'award', test: () => progress.of('mk16').done.length >= 16 },
  { id: 'bm5', name: '마음에 새김', desc: '북마크 5개 담기', icon: 'mark', test: () => bookmarks.all().length >= 5 },
  { id: 'hl10', name: '색칠하며 읽기', desc: '하이라이트 10개', icon: 'palette', test: () => Object.keys(highlights.all()).length >= 10 },
  { id: 'card', name: '말씀 나눔', desc: '말씀 카드 처음 만들기', icon: 'share', test: (r) => !!r.flags.card },
  { id: 'listen', name: '귀로 듣는 말씀', desc: '처음으로 듣기 사용', icon: 'volume', test: (r) => !!r.flags.listen },
];
export function evaluate() { const r = readlog.get(); return BADGES.filter((b) => b.test(r)).map((b) => b.id); }
/** 새로 받은 배지 목록을 돌려주고 기록한다 */
export function checkNew() {
  const before = new Set(readlog.get().earned), now = evaluate();
  readlog.setEarned(now);
  return BADGES.filter((b) => now.includes(b.id) && !before.has(b.id));
}
