// 번역본별 본문: data/versions.json(목록) → data/<id>/index.json + books/<번호>.json (한 권씩 필요할 때 로드)
let versions = null, current = null, index = null;
const books = new Map();

export async function loadVersions() {
  if (!versions) { const r = await fetch('data/versions.json'); if (!r.ok) throw new Error('versions'); versions = await r.json(); }
  return versions;
}
export const usable = () => (versions ? versions.versions.filter((v) => v.available) : []);
export const currentVersion = () => current;

/** 번역본 선택. 쓸 수 없는 번역본이면 기본 번역본으로 돌아간다. 실제로 선택된 id 를 돌려준다. */
export async function useVersion(id) {
  await loadVersions();
  const ok = usable().some((v) => v.id === id);
  const next = ok ? id : versions.default;
  if (next !== current) { current = next; index = null; books.clear(); }
  try { await loadIndex(); }
  catch (e) { if (current === versions.default) throw e; current = versions.default; index = null; books.clear(); await loadIndex(); }
  return current;
}
export async function loadIndex() {
  if (!index) { const r = await fetch(`data/${current}/index.json`); if (!r.ok) throw new Error('index'); index = await r.json(); }
  return index;
}
export async function loadBook(id) {
  if (!books.has(id)) { const r = await fetch(`data/${current}/books/${id}.json`); if (!r.ok) throw new Error('book ' + id); books.set(id, await r.json()); }
  return books.get(id);
}
/** parseRef 에 넘기는 절 수 조회 (색인이 로드된 뒤 사용) */
export const verseCount = (b, c) => (index && index.counts[b] && index.counts[b][c - 1]) || null;
