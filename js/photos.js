// 장면 사진 (Unsplash 무료 라이선스 · 핫링크 방식 · 작가 표기)
// Unsplash 가이드: 사진 주소를 그대로 불러 쓰고(핫링크), 사용 시 다운로드 기록을 남기고, 작가를 밝힌다.
const P = {
  creation: ['photo-1549002942-c6af9c116f79', 'Timo Volz', 'magict1911'],
  noah: ['photo-1778269314838-082702ac4a85', 'Ruedi von Erlach', 'hnoefclbri'],
  stars: ['20/dusty-sky.JPG', 'Tim de Groot', 'timdegroot'],
  redsea: ['photo-1531492715561-556cd1e898ee', 'Jack B', 'nervum'],
  sinai: ['photo-1572376069663-5f52bdd158f2', 'Vlad Kiselov', 'wladkiselev'],
  pasture: ['photo-1598181162450-56296491375c', 'Svetlana Sinitsyna', 'lanas'],
  eagle: ['photo-1531884070720-875c7622d4c6', 'Mathew Schwartz', 'cadop'],
  nativity: ['photo-1595520519880-a86c48ea536c', 'Joshua Woroniecki', 'joshuaworoniecki'],
  mount: ['photo-1780522596522-e5f90b89bd85', 'akhil s', 'mt_fujifilm'],
  galilee: ['photo-1613412984420-1300edb8219f', 'Sylvain Brison', 'sbrison'],
  loaves: ['photo-1581975636249-ff529eba3c28', 'Murielle Hunt', 'picture_taken'],
  vine: ['photo-1537640538966-79f369143f8f', 'David Köhler', 'davidkhlr'],
  cross: ['photo-1775324148616-13c6572f0ddc', 'Ivan Jurilj', 'ijphot'],
  tomb: ['photo-1585632508331-ab2ee86bdb22', 'Fr. Daniel Ciucci', 'dannyboy4125'],
  pentecost: ['photo-1506564461966-4107c88f6d29', 'Sunguk Kim', 'sunyu'],
  love: ['photo-1533907650686-70576141c030', 'Irina Iriser', 'iriser'],
  heaven: ['photo-1438045809872-34a58ff469f6', 'Todd Quackenbush', 'toddquackenbush'],
};
const UTM = 'utm_source=areum_bible&utm_medium=referral';
export const hasPhoto = (id) => !!P[id];
export function photoURL(id, w = 1200) {
  const p = P[id]; if (!p) return null;
  return `https://images.unsplash.com/${p[0]}?ixlib=rb-4.1.0&auto=format&fit=crop&crop=entropy&cs=srgb&w=${w}&q=72`;
}
export function photoCredit(id) {
  const p = P[id]; if (!p) return '';
  return `사진 <a href="https://unsplash.com/@${p[2]}?${UTM}" target="_blank" rel="noopener">${p[1]}</a> · <a href="https://unsplash.com/?${UTM}" target="_blank" rel="noopener">Unsplash</a>`;
}
export const PHOTO_LIST = Object.entries(P).map(([id, [, name, user]]) => ({ id, name, user }));
