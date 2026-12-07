// Grimoire tablası: simgelerin çizimi, sürükleme, ızgaraya yapışma, kilit.
// Konumlar tabla genişliğine oranla saklanır (x, y = merkez / genişlik), böylece ekran boyu değişince düzen korunur.
import { G, $, esc, role, icon, commit, save, uid, syncNow } from './core.js?v=20261208-0034';
import { remTr } from './data.js?v=20261208-0034';

// Simge boyu tabla genişliğine göre ölçeklenir (telefon ≈ 60px, tablet ≈ 90px), ayar kaydırıcısı bunu çarpar
// Token boyu tabla genişliğine oranlı: telefonda ve tablette dizilim aynı görünür
const base = () => W() * 0.16;
export const roleSize = () => Math.round(base() * G.S.board.roleScale);
export const remSize = () => Math.round(base() * 0.68 * G.S.board.remScale);
const sizeOf = t => (t.kind === 'rem' ? remSize() : roleSize());

let handlers = { tapRole: () => {}, tapRem: () => {} };
export const onTap = h => { handlers = { ...handlers, ...h }; };

const board = () => $('board');
export const W = () => board().clientWidth || 320;
export const H = () => (board().clientHeight || 400) / SCALE;
// Gece adımlarında tabla, üst panel ve alt düğmeler arasına orantılı küçültülerek sığdırılır
export let SCALE = 1;
// Gece adımlarında iki parmakla yakınlaştırma / tek parmakla kaydırma (boş alanda)
export let ZOOM = 1;
let PX = 0, PY = 0;
function applyTf() {
  const k = SCALE * ZOOM;
  $('tokens').style.transform = k !== 1 || PX || PY ? `translate(${PX}px,${PY}px) scale(${k})` : '';
  document.dispatchEvent(new CustomEvent('boardzoom', { detail: ZOOM }));
}
export function resetZoom() { ZOOM = 1; PX = 0; PY = 0; applyTf(); }
const zoomable = () => $('boardWrap').classList.contains('stepping');
const pts = new Map();
let pinch = null, pan = null, lastTapEmpty = 0;
function clampPan() {
  const b = board(), bw = b.clientWidth, bh = b.clientHeight, k = SCALE * ZOOM;
  const cw = bw * k, ch = stepNeed(bw) * k;
  PX = Math.min(Math.max(PX, Math.min(0, bw - cw) - 30), Math.max(0, bw - cw) + 30);
  PY = Math.min(Math.max(PY, Math.min(0, bh - ch) - 30), Math.max(0, bh - ch) + 30);
}
function zDown(e) {
  if (!zoomable()) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2) {
    // ikinci parmak: varsa token sürüklemeyi iptal et, yakınlaştırmaya geç
    if (drag) { clearTimeout(drag.holdT); drag.el.classList.remove('drag'); drag = null; renderBoard(); }
    const [a, c] = [...pts.values()], r = board().getBoundingClientRect();
    pinch = { d0: Math.hypot(a.x - c.x, a.y - c.y) || 1, mx: (a.x + c.x) / 2 - r.left, my: (a.y + c.y) / 2 - r.top, z0: ZOOM, px: PX, py: PY };
    pan = null; window.__tapAt = Date.now();
    e.stopImmediatePropagation(); e.preventDefault();
  } else if (pts.size === 1 && !e.target.closest('.tok')) {
    const now = Date.now();
    if (now - lastTapEmpty < 300 && ZOOM !== 1) { resetZoom(); lastTapEmpty = 0; return; } // boşluğa çift dokun: sıfırla
    lastTapEmpty = now;
    if (ZOOM > 1) pan = { sx: e.clientX, sy: e.clientY, px: PX, py: PY };
  }
}
function zMove(e) {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pts.size >= 2) {
    const [a, c] = [...pts.values()], r = board().getBoundingClientRect();
    const d = Math.hypot(a.x - c.x, a.y - c.y), mx = (a.x + c.x) / 2 - r.left, my = (a.y + c.y) / 2 - r.top;
    const z = Math.min(4, Math.max(1, pinch.z0 * d / pinch.d0));
    const k0 = SCALE * pinch.z0, k = SCALE * z;
    const qx = (pinch.mx - pinch.px) / k0, qy = (pinch.my - pinch.py) / k0; // parmakların altındaki tabla noktası
    ZOOM = z; PX = mx - k * qx; PY = my - k * qy;
    if (ZOOM === 1) { PX = 0; PY = 0; } else clampPan();
    applyTf();
    e.stopImmediatePropagation(); e.preventDefault();
  } else if (pan) {
    PX = pan.px + e.clientX - pan.sx; PY = pan.py + e.clientY - pan.sy; clampPan(); applyTf();
    e.preventDefault();
  }
}
function zUp(e) {
  pts.delete(e.pointerId);
  if (pts.size < 2 && pinch) { pinch = null; window.__tapAt = Date.now(); e.stopImmediatePropagation(); }
  if (!pts.size) pan = null;
}
export const defaultRatio = () => (window.innerHeight > window.innerWidth ? 1.25 : 0.72);
// tablanın doğal yüksekliği (ana sayfadaki oranı ya da en alttaki token), genişlik bw iken
export function stepNeed(bw) {
  const rs = roleSize();
  const low = G.S.tokens.reduce((m, t) => Math.max(m, t.y * bw + (t.kind === 'rem' ? remSize() : rs) / 2 + (t.kind === 'role' ? 16 : 4)), 0);
  return Math.max((G.S.board.ratio || defaultRatio()) * bw, low);
}
export function applyHeight() {
  const b = board(), wrap = $('boardWrap');
  if (wrap.classList.contains('full')) {
    b.style.height = '';
    let k = 1;
    if (wrap.classList.contains('stepping')) {
      const need = stepNeed(b.clientWidth || 320);
      k = Math.min(1, (b.clientHeight || need) / need, G.stepMaxK || 1);
    }
    SCALE = k;
    if (!wrap.classList.contains('stepping')) { ZOOM = 1; PX = 0; PY = 0; }
    applyTf();
    return;
  }
  SCALE = 1; ZOOM = 1; PX = 0; PY = 0; applyTf();
  const r = G.S.board.ratio || defaultRatio();
  b.style.height = Math.round(b.clientWidth * r) + 'px';
}

// ---- gece sırası numaraları ----
export function nightNumbers() {
  const play = new Set(G.S.tokens.filter(t => t.kind === 'role').map(t => t.role));
  const out = { first: {}, other: {} };
  for (const [k, list] of [['first', G.D.night.firstNight], ['other', G.D.night.otherNight]]) {
    let n = 0;
    for (const id of list) {
      if (!play.has(id)) continue;
      const txt = k === 'first' ? role(id).first : role(id).other;
      if (!txt) continue;
      out[k][id] = ++n;
    }
  }
  return out;
}

const THUMB = 'M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z';
export function glyphHTML(g) {
  if (g === '👍') return `<svg class="thumb up" viewBox="0 0 24 24"><path d="${THUMB}"/></svg>`;
  if (g === '👎') return `<svg class="thumb down" viewBox="0 0 24 24"><path d="${THUMB}" transform="rotate(180 12 12)"/></svg>`;
  return esc(g || '');
}
export function arcText(txt, path, base) {
  const s = String(txt || '');
  const long = s.length > 11;
  return `<text class="arc" font-size="${long ? Math.max(6.5, base * 11 / s.length) : base}"><textPath href="#${path}" startOffset="50%" text-anchor="middle">${esc(s)}</textPath></text>`;
}

function roleHTML(t, nums) {
  const r = role(t.role), s = roleSize(), w = W();
  const f = G.S.board.nums && nums.first[t.role], o = G.S.board.nums && nums.other[t.role];
  const linked = G.S.tokens.some(q => q.kind === 'rem' && q.owner === t.id);
  const imp = impairOf(t);
  return `<div class="tok role t-${r.team}${t.dead ? ' dead' : ''}${t.flip ? ' flip' : ''}${linked ? ' linked' : ''}${imp.length ? ' impaired' : ''}${G.turn && G.turn.has(t.id) ? ' turn' : ''}${t.st ? ' st' : ''}" data-id="${t.id}"
      style="--s:${s}px;z-index:${2 + (t.z || 0)};${linked ? `--gc:${colorOf(t.id)};` : ''}left:${t.x * w - s / 2}px;top:${t.y * w - s / 2}px">
    <div class="disc">${icon(t.role, 'ic')}<svg viewBox="0 0 100 100" aria-hidden="true">${arcText(r.name, 'arcB', 12.5)}</svg></div>
    ${f ? `<span class="nb nf">${f}</span>` : ''}${o ? `<span class="nb no">${o}</span>` : ''}
    ${t.dead ? `<svg class="dx${t.voteUsed ? ' used' : ''}" viewBox="0 0 100 100" aria-hidden="true"><path d="M16 16 84 84M84 16 16 84"/></svg>` : ''}
    ${t.name ? `<span class="pname">${esc(t.name)}</span>` : ''}
    ${t.st ? '<span class="stb">🎩</span>' : ''}
    ${imp.length ? `<span class="impb">${imp.map(i => i.kind === 'Zehirli' ? 'Z' : 'S').join('')}</span>` : ''}
  </div>`;
}
// Sarhoş / zehirli: oyuncunun yanındaki hatırlatıcılardan anlaşılır
const IMP_RE = /^(poisoned|drunk( \d)?|is the drunk)$/i;
export function impairOf(t) {
  return G.S.tokens.filter(x => x.kind === 'rem' && x.owner === t.id && IMP_RE.test(String(x.text || '').trim()))
    .map(x => ({ kind: /poison/i.test(x.text) ? 'Zehirli' : 'Sarhoş', src: x.role || '' }));
}
function remHTML(t) {
  const s = remSize(), w = W();
  const top = t.role ? role(t.role).name : '';
  const gc = t.owner && colorOf(t.owner);
  return `<div class="tok rem${t.tone ? ' ' + t.tone : ''}${gc ? ' linked' : ''}" data-id="${t.id}" style="--s:${s}px;${gc ? `--gc:${gc};` : ''}left:${t.x * w - s / 2}px;top:${t.y * w - s / 2}px">
    <div class="disc">${t.role ? icon(t.role, 'ic') : `<span class="rtxt">${glyphHTML(t.glyph)}</span>`}
    <svg viewBox="0 0 100 100" aria-hidden="true">${top ? arcText(top, 'arcT', 13) : ''}${arcText(remTr(t.text), 'arcB', 13.5)}</svg></div>
  </div>`;
}

// Her karakter simgesinin kendi rengi var; ona bağlı hatırlatıcılar da aynı renkle çerçevelenir
const PALETTE = ['#e8a838', '#4fc3a1', '#e56fa5', '#6fa8ff', '#b58cf0', '#9ccc4a', '#ff8a5c', '#38c9d8',
  '#d8c13a', '#c46fe0', '#7fd6a0', '#d89b6a', '#8aa0ff', '#f0a0c8', '#6fd0ff', '#b8d86a'];
export function colorOf(roleTokId) {
  const i = G.S.tokens.filter(t => t.kind === 'role').findIndex(t => t.id === roleTokId);
  return i < 0 ? null : PALETTE[i % PALETTE.length];
}

// isim etiketi sığmazsa yazı küçülür (… ile kesilmez)
function fitNames() {
  document.querySelectorAll('#tokens .pname').forEach(el => {
    if (!el.clientWidth) return;                         // tabla görünmüyorken ölçülemez
    el.style.removeProperty('--fk'); el.style.letterSpacing = '';
    if (el.scrollWidth <= el.clientWidth + 1) return;
    el.style.letterSpacing = '0';
    for (let k = 1, f = 1; k < 14 && el.scrollWidth > el.clientWidth + 1 && f > 0.5; k++) { f *= 0.92; el.style.setProperty('--fk', f.toFixed(3)); }
  });
}
export function renderBoard() {
  const S = G.S, b = board();
  applyHeight();
  const nums = nightNumbers();
  const rs = roleSize(), w = W();
  // sırası gelenin parıltısı: tüm tokenların altında ayrı katman
  const glows = G.turn ? S.tokens.filter(t => t.kind === 'role' && G.turn.has(t.id)).map(t => `<span class="tglow" style="--s:${rs}px;left:${t.x * w}px;top:${t.y * w}px"></span>`).join('') : '';
  const roles = glows + S.tokens.filter(t => t.kind === 'role').map(t => roleHTML(t, nums)).join('');
  const rems = S.tokens.filter(t => t.kind === 'rem').map(t => remHTML(t)).join('');
  $('tokens').innerHTML = roles + rems;
  fitNames();
  b.classList.toggle('locked', !!S.board.locked);
  $('boardWrap').classList.toggle('locked', !!S.board.locked);
  $('wrapLock').classList.toggle('on', !!S.board.locked);
  $('wrapLock').innerHTML = S.board.locked ? '🔒' : '🔓';
  $('boardWrap').classList.toggle('veiled', !!S.board.hidden);
  $('emptyHint').hidden = S.tokens.length > 0;
}

// ---- yerleştirme ----
const clampXY = (x, y, s) => {
  const w = W(), h = H(), m = s / 2 / w;
  return [Math.min(Math.max(x, m), 1 - m), Math.min(Math.max(y, m), h / w - m)];
};

// Sürüklenen hatırlatıcının kenarı, bir karakter simgesinin ya da ona bağlı başka bir hatırlatıcının kenarına
// TOL px'ten yakınsa (üst üste binmek dahil) o karaktere bağlanır. Yapışma/hizalama yok, yer olduğu gibi kalır.
const TOL = 3;
function nearestOwner(x, y, selfId) {
  const w = W(), rs = remSize() / 2;
  let best = null, bg = Infinity;
  for (const o of G.S.tokens) {
    if (o.id === selfId) continue;
    let owner, r;
    if (o.kind === 'role') { owner = o.id; r = roleSize() / 2; }
    else if (o.owner) { owner = o.owner; r = remSize() / 2; }
    else continue;
    const gap = Math.hypot((o.x - x) * w, (o.y - y) * w) - r - rs;
    if (gap <= TOL && gap < bg) { best = owner; bg = gap; }
  }
  return best ? G.S.tokens.find(t => t.id === best) : null;
}

// Yeni simge için tablada boş yer bul (ortadan başlayıp spiral)
export function freeSpot(kind = 'role') {
  const w = W(), h = H(), s = kind === 'rem' ? remSize() : roleSize();
  const cx = 0.5, cy = h / w / 2;
  const taken = G.S.tokens.map(t => [t.x, t.y]);
  const min = (s * 0.95) / w;
  for (let i = 0; i < 400; i++) {
    const a = i * 0.9, r = (i * s * 0.08) / w;
    let x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    [x, y] = clampXY(x, y, s);
    if (taken.every(([tx, ty]) => Math.hypot(tx - x, ty - y) > min)) return [x, y];
  }
  return [cx, cy];
}

// Karakterleri tabla kenarına oval diz (saat 12'den başlayıp saat yönünde)
export function ovalSpots(n) {
  const w = W(), h = H(), s = roleSize(), m = (s * 0.62) / w;
  const rx = 0.5 - m, ry = h / w / 2 - m, cy = h / w / 2;
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    let x = 0.5 + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
    return clampXY(x, y, s);
  });
}

// Bir karakter simgesine bağlı hatırlatıcı için konum: simgeden tabla merkezine doğru, sıraya göre yelpaze
export function remSpot(owner, exceptId) {
  const w = W(), h = H(), rs = roleSize(), ms = remSize();
  const cx = 0.5, cy = h / w / 2;
  const base = Math.atan2(cy - owner.y, cx - owner.x);
  const k = G.S.tokens.filter(t => t.kind === 'rem' && t.owner === owner.id && t.id !== exceptId).length;
  const steps = [0, 1, -1, 2, -2, 3, -3, 4, -4];
  const a = base + (steps[k % steps.length] * Math.PI) / 4.2;
  const d = (rs / 2 + ms / 2 + 3 + Math.floor(k / steps.length) * ms) / w;
  return clampXY(owner.x + Math.cos(a) * d, owner.y + Math.sin(a) * d, ms);
}

// Saat yönünde oturma sırası (tabla merkezine göre açı, saat 12'den başlayarak)
export function clockwise() {
  const w = W(), cy = H() / w / 2;
  const ang = t => { let a = Math.atan2(t.y - cy, t.x - 0.5) + Math.PI / 2; if (a < 0) a += 2 * Math.PI; return a; };
  return G.S.tokens.filter(t => t.kind === 'role' && role(t.role).team !== 'fabled').sort((a, b) => ang(a) - ang(b));
}

// Siteye gönderilen oturma sırası: masanın ortası tokenların ortası alınır (dikdörtgen/kaymış masada da doğru)
export function seatOrder() {
  const ts = G.S.tokens.filter(t => t.kind === 'role' && !t.st && role(t.role).team !== 'fabled');
  if (!ts.length) return [];
  const xs = ts.map(t => t.x), ys = ts.map(t => t.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const ang = t => { let a = Math.atan2(t.y - cy, t.x - cx) + Math.PI / 2; if (a < 0) a += 2 * Math.PI; return a; };
  return ts.sort((a, b) => ang(a) - ang(b));
}

// ---- Masa düzeni (snap): Serbest / Dikdörtgen / Yuvarlak ----
// Dikdörtgende her oyuncu bir kenarın (t/r/b/l) bir sırasına yapışır. Karşılıklı kenarlar (sol-sağ, üst-alt) aynı
// sayıda yer kullanır, böylece simetrik durur; aradaki boş sıra boşluk olarak kalır. Köşeler boş.
// Yuvarlakta tek halka (o). Tabla yüksekliği kenar sayısına göre kendiliğinden ayarlanır. Hatırlatıcılar yapışmaz.
export const layoutMode = () => (G.S.board.layout && G.S.board.layout.mode) || 'free';
const snappable = t => t.kind === 'role' && !t.free && !t.st && role(t.role).team !== 'fabled';
const pairOf = sd => (sd === 'l' || sd === 'r') ? 'lr' : sd === 'o' ? 'o' : 'tb';
const STEP = sw => sw + 0.055;                          // iki simge arası (isim etiketi payı)
export function slotCounts(S) {
  const c = { lr: 0, tb: 0, o: 0 };
  for (const t of S.tokens) if (t.slot && snappable(t)) { const k = pairOf(t.slot.s); c[k] = Math.max(c[k], t.slot.i + 1); }
  return c;
}
function sbase(S = G.S) {
  const sw = roleSize() / W(), band = remSize() / W() * 0.9, m = sw / 2 + band, cg = STEP(sw) * 0.8;
  const ntb = slotCounts(S).tb, ct = Math.max(0, Math.min(cg, (1 - 2 * m - ntb * STEP(sw)) / 2));
  // üst/alt sıra tablanın kenarına yakın; yan sütunlar onlara yakın başlar (köşe kalabalıksa biraz daha aşağıdan)
  const yT = sw / 2 + 0.035, yBi = sw / 2 + 0.085, d0 = STEP(sw) * (ct >= cg * 0.98 ? 0.9 : 1);
  return { sw, m, cg, yT, yBi, d0 };
}
// snap modunda tabla oranı: uzun kenara göre (kısalınca da kısalır)
export function snapRatio(S = G.S) {
  const mode = (S.board.layout && S.board.layout.mode) || 'free';
  const { sw, m, yT, yBi, d0 } = sbase(S), c = slotCounts(S);
  if (mode === 'circle') return Math.max(1, c.o * STEP(sw) / Math.PI + 2 * m);
  return yT + yBi + Math.max(1.5 * STEP(sw), 2 * d0 + Math.max(0, c.lr - 1) * STEP(sw));
}
function geo(S = G.S) { const g = sbase(S); g.r = S.board.ratio || defaultRatio(); return g; }
export function slotXY(sd, i, n) {
  const { sw, m, cg, r, yT, yBi, d0 } = geo();
  if (sd === 'o') { const a = -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / n; return [0.5 + Math.cos(a) * (0.5 - m), r / 2 + Math.sin(a) * (r / 2 - m)]; }
  const yB = r - yBi;
  if (sd === 't' || sd === 'b') {
    // köşe boşluğu sığdığı kadar (dar ekranda kalabalıksa köşeye doğru açılır)
    const ct = Math.max(0, Math.min(cg, (1 - 2 * m - n * STEP(sw)) / 2)), L = 1 - 2 * (m + ct), f = (i + 0.5) / n;
    return sd === 't' ? [m + ct + f * L, yT] : [1 - m - ct - f * L, yB];
  }
  const sp = n > 1 ? (yB - yT - 2 * d0) / (n - 1) : 0, off = n > 1 ? d0 + i * sp : (yB - yT) / 2;
  return sd === 'r' ? [1 - m, yT + off] : [m, yB - off];   // l: aşağıdan yukarı (saat yönü)
}
function nearestSide(x, y) {
  const { m, r, yT, yBi } = geo();
  const d = { t: Math.abs(y - yT), b: Math.abs(y - (r - yBi)), l: Math.abs(x - m), r: Math.abs(x - (1 - m)) };
  return Object.keys(d).sort((p, q) => d[p] - d[q])[0];
}
// G.S'yi geçici olarak başka bir duruma çevirip hesap yap (geo() G.S'den okur)
function withS(S, fn) { const w0 = G.S; G.S = S; try { return fn(); } finally { G.S = w0; } }
const cloneS = S => ({ tokens: structuredClone(S.tokens), board: structuredClone(S.board) });
// sürükleme başında: sürüklenen simge kalkmış hali (diğerleri boşluğu kapatır)
export function dragBase(S, id) {
  const B = cloneS(S), t = B.tokens.find(q => q.id === id);
  unslot(B, t); relayout(B);
  return B;
}
// bırakılırsa nereye girer: boş yerin üstündeyse oraya, değilse en yakın iki simgenin ARASINA
export function dropTarget(B, x, y) {
  const mode = (B.board.layout && B.board.layout.mode) || 'free'; if (mode === 'free') return null;
  return withS(B, () => {
    const sd = mode === 'circle' ? 'o' : nearestSide(x, y), n = slotCounts(B)[pairOf(sd)];
    if (!n) return { sd, i: 0 };
    const busy = new Set(B.tokens.filter(q => q.slot && snappable(q) && q.slot.s === sd).map(q => q.slot.i));
    let p;
    if (sd === 'o') {
      const { r } = geo(); let a = Math.atan2(y - r / 2, x - 0.5) + Math.PI / 2; if (a < 0) a += 2 * Math.PI;
      p = a / (2 * Math.PI) * n - 0.5; if (p < -0.5) p += n;
    } else {
      const al = ([px, py]) => sd === 't' ? px : sd === 'b' ? -px : sd === 'r' ? py : -py;
      const a0 = al(slotXY(sd, 0, n)), d = n > 1 ? al(slotXY(sd, 1, n)) - a0 : STEP(geo().sw);
      p = (al([x, y]) - a0) / d;
    }
    const c = Math.round(p);
    if (c >= 0 && c < n && !busy.has(c) && Math.abs(p - c) < 0.42) return { sd, i: c };
    const k = Math.min(n, Math.max(0, Math.round(p + 0.5)));   // k. aralık: k-1 ile k arası
    if (k > 0 && !busy.has(k - 1)) return { sd, i: k - 1 };
    return { sd, i: k };
  });
}
// önizleme: hedefe yerleşmiş hali
export function dragPreview(B, id, tg) {
  const P = cloneS(B), t = P.tokens.find(q => q.id === id);
  placeSlot(P, t, tg.sd, tg.i); relayout(P);
  return P;
}
// bir simge kenardan ayrılınca yeri kapanır: arkasındakiler (ilk boşluğa kadar) bir öne kayar
export function unslot(S, t) {
  if (!t.slot) return;
  const { s: sd, i } = t.slot; delete t.slot;
  const at = new Map(); S.tokens.forEach(q => { if (q.slot && snappable(q) && q.slot.s === sd) at.set(q.slot.i, q); });
  for (let k = i + 1; at.has(k); k++) at.get(k).slot = { s: sd, i: k - 1 };
}
// yerleştir: hedef doluysa o simgenin önüne girer, ilk boşluğa kadar olanlar bir kayar (boşluklar korunur)
export function placeSlot(S, t, sd, i) {
  if (t.slot && t.slot.s === sd && t.slot.i === i) return;
  const occ = () => { const m = new Map(); S.tokens.forEach(q => { if (q !== t && q.slot && snappable(q) && q.slot.s === sd) m.set(q.slot.i, q); }); return m; };
  const who = occ().get(i);                             // hedefteki simge (kaymadan önce)
  unslot(S, t);
  if (who) i = who.slot.i;                              // eski yer kapanınca o simgenin yeni sırası
  const at = occ();
  for (let k = i; at.has(k); k++) at.get(k).slot = { s: sd, i: k + 1 };
  t.slot = { s: sd, i };
}
// baştaki boşlukları at (her iki karşı kenar da boşsa), sonra konumları yeniden hesapla
export function relayout(S) {
  const mode = (S.board.layout && S.board.layout.mode) || 'free'; if (mode === 'free') return;
  const ts = S.tokens.filter(t => snappable(t) && t.slot && (mode === 'circle') === (t.slot.s === 'o'));
  for (const pr of ['lr', 'tb', 'o']) {
    const g = ts.filter(t => pairOf(t.slot.s) === pr); if (!g.length) continue;
    const mn = Math.min(...g.map(t => t.slot.i));
    if (mn > 0) g.forEach(t => { t.slot = { s: t.slot.s, i: t.slot.i - mn }; });
  }
  S.board.ratio = Math.round(snapRatio(S) * 1000) / 1000;
  const c = slotCounts(S);
  withS(S, () => {
    for (const t of ts) {
      const [x, y] = slotXY(t.slot.s, t.slot.i, c[pairOf(t.slot.s)]), dx = x - t.x, dy = y - t.y;
      if (!dx && !dy) continue;
      t.x = x; t.y = y;
      for (const rm of S.tokens) if (rm.kind === 'rem' && rm.owner === t.id) { rm.x += dx; rm.y += dy; }
    }
  });
}
// moda geçince: herkesi şu anki yerine en yakın kenara/sıraya oturt (oturma sırası korunur)
export function setLayoutMode(S, mode) {
  S.board.layout = { mode };
  if (mode === 'free') return;
  const ts = S.tokens.filter(snappable);
  if (mode === 'circle') {
    const order = seatOrder().map(o => ts.find(t => t.id === o.id)).filter(Boolean);
    ts.filter(t => !order.includes(t)).forEach(t => order.push(t));
    order.forEach((t, i) => { t.slot = { s: 'o', i }; });
  } else {
    // en yakın kenar: tabla merkezine göre açı/oranla (ilk geçişte oran henüz eski)
    const r = S.board.ratio || defaultRatio(), groups = { t: [], r: [], b: [], l: [] };
    ts.forEach(t => {
      const u = t.x - 0.5, v = (t.y - r / 2) / r;     // -0.5..0.5 normalize
      const sd = Math.abs(u) > Math.abs(v) ? (u > 0 ? 'r' : 'l') : (v > 0 ? 'b' : 't');
      const f = sd === 't' ? t.x : sd === 'b' ? -t.x : sd === 'r' ? t.y : -t.y;
      groups[sd].push([f, t]);
    });
    for (const sd in groups) groups[sd].sort((p, q) => p[0] - q[0]).forEach(([, t], i) => { t.slot = { s: sd, i }; });
  }
  relayout(S);
}
// "Tablaya diz": dikdörtgen masa, üstte ve altta 2'şer kişi, kalanlar sağa ve sola (saat yönünde sırayla)
export function seatRect(S, ts) {
  S.board.layout = { mode: 'rect' };
  const n = ts.length, tb = n >= 6 ? 2 : n >= 3 ? 1 : 0, rest = n - 2 * tb, rn = Math.ceil(rest / 2);
  const plan = [['t', tb], ['r', rn], ['b', tb], ['l', rest - rn]];
  let k = 0;
  for (const [sd, c] of plan) for (let i = 0; i < c; i++) ts[k++].slot = { s: sd, i };
  relayout(S);
}
// "Snap'e bağla": serbest simgeyi en yakın yere ekle
export function snapToken(S, t) {
  delete t.free;
  const d = dropTarget(dragBase(S, t.id), t.x, t.y);
  if (d) placeSlot(S, t, d.sd, d.i);
  relayout(S);
}

// ---- sürükleme ----
let drag = null;
export const isDragging = () => !!drag;
function down(e) {
  const el = e.target.closest('.tok');
  if (!el || e.button > 0) return;
  const t = G.S.tokens.find(x => x.id === el.dataset.id);
  if (!t) return;
  const movable = t.kind === 'rem' || !G.S.board.locked;
  drag = { el, t, sx: e.clientX, sy: e.clientY, moved: false, movable, pid: e.pointerId, ox: t.x, oy: t.y,
    kids: t.kind === 'role' ? [...document.querySelectorAll('#tokens .tok.rem')].filter(r => G.S.tokens.find(x => x.id === r.dataset.id)?.owner === t.id) : [] };
  if (movable) { el.setPointerCapture(e.pointerId); e.preventDefault(); }
  if (t.kind === 'role') {
    // en son dokunulan simge üstte kalsın (hatırlatıcılar her zaman daha üstte)
    t.z = Math.max(0, ...G.S.tokens.map(q => q.z || 0)) + 1;
    el.style.zIndex = 2 + t.z; save(); syncNow();
    // basılı tutunca büyük göster
    const d = drag;
    d.holdT = setTimeout(() => {
      if (drag !== d || d.moved) return;
      d.held = true; window.__tapAt = Date.now();
      if (navigator.vibrate) try { navigator.vibrate(25); } catch (er) {}
      handlers.holdRole && handlers.holdRole(d.t);
    }, 480);
  }
}
function setPreview(o, on) {
  const el = document.querySelector(`#tokens .tok[data-id="${o.id}"]`); if (!el) return;
  el.classList.toggle('linked', on || G.S.tokens.some(q => q.kind === 'rem' && q.owner === o.id && q.id !== drag?.t.id));
  if (on) el.style.setProperty('--gc', colorOf(o.id));
}
function move(e) {
  if (!drag || e.pointerId !== drag.pid || !drag.movable) return;
  const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
  if (!drag.moved && Math.hypot(dx, dy) < 6) return;
  if (!drag.moved) { clearTimeout(drag.holdT); drag.moved = true; drag.el.classList.add('drag'); }
  const w = W(), s = sizeOf(drag.t);
  let [x, y] = clampXY(drag.ox + dx / (w * SCALE * ZOOM), drag.oy + dy / (w * SCALE * ZOOM), s);
  if (drag.t.kind === 'rem') {
    // canlı önizleme: yaklaşınca renk değişir, uzaklaşınca eski haline döner
    const o = nearestOwner(x, y, drag.t.id), prev = drag.target;
    drag.target = o;
    if ((o && o.id) !== (prev && prev.id)) {
      if (prev) setPreview(prev, false);
      if (o) setPreview(o, true);
      const c = o && colorOf(o.id);
      drag.el.classList.toggle('linked', !!c);
      c ? drag.el.style.setProperty('--gc', c) : drag.el.style.removeProperty('--gc');
    }
  }
  drag.nx = x; drag.ny = y;
  if (drag.t.kind === 'role' && snappable(drag.t) && layoutMode() !== 'free') snapLive(x, y);
  drag.el.style.left = x * w - s / 2 + 'px';
  drag.el.style.top = y * w - s / 2 + 'px';
  const ddx = (x - drag.ox) * w, ddy = (y - drag.oy) * w; // #tokens içinde: ölçek zaten uygulanıyor
  drag.kids.forEach(k => { k.style.transform = `translate(${ddx}px,${ddy}px)`; });
}
// sürüklerken canlı önizleme: diğer simgeler kayarak yer açar, inilecek yer altın halka
function snapLive(x, y) {
  const d = drag;
  if (!d.B) { d.B = dragBase(G.S, d.t.id); $('tokens').classList.add('snapanim'); board().classList.add('snapanim'); }
  const tg = dropTarget(d.B, x, y); if (!tg) return;
  const key = tg.sd + tg.i; if (key === d.key) return;
  d.key = key; d.tg = tg; d.P = dragPreview(d.B, d.t.id, tg);
  const w = W(), P = d.P, byId = new Map(P.tokens.map(q => [q.id, q]));
  document.querySelectorAll('#tokens .tok').forEach(el => {
    const q = byId.get(el.dataset.id); if (!q || q.id === d.t.id || (q.kind === 'rem' && q.owner === d.t.id)) return;
    const sz = sizeOf(q); el.style.left = q.x * w - sz / 2 + 'px'; el.style.top = q.y * w - sz / 2 + 'px';
  });
  board().style.height = Math.round(w * P.board.ratio) + 'px';
  const me = byId.get(d.t.id); d.land = [me.x, me.y];
  let g = $('slotGuides');
  if (!g) { g = document.createElement('div'); g.id = 'slotGuides'; $('tokens').prepend(g); }
  g.innerHTML = `<i class="sg on" style="--s:${roleSize()}px;left:${me.x * w}px;top:${me.y * w}px"></i>`;
}
function hideGuides() { const g = $('slotGuides'); if (g) g.remove(); $('tokens').classList.remove('snapanim'); board().classList.remove('snapanim'); }
function up(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  const d = drag; drag = null; clearTimeout(d.holdT);
  d.el.classList.remove('drag');
  if (d.held) { window.__tapAt = Date.now(); return; }
  if (!d.moved) {
    if (e.type === 'pointercancel') return;
    window.__tapAt = Date.now(); // pencere açılınca parmağın altına düşen hayalet 'click'i engellemek için
    return d.t.kind === 'rem' ? handlers.tapRem(d.t) : handlers.tapRole(d.t);
  }
  const x = d.nx, y = d.ny;
  if (d.tg && d.land) {
    // yerine kayarak otursun, sonra kaydet
    const w = W(), sz = sizeOf(d.t), [lx, ly] = d.land, tg = d.tg;
    d.el.classList.add('landing');
    d.el.style.left = lx * w - sz / 2 + 'px'; d.el.style.top = ly * w - sz / 2 + 'px';
    const kx = (lx - d.ox) * w, ky = (ly - d.oy) * w;
    d.kids.forEach(k => { k.style.transition = 'transform .2s ease'; k.style.transform = `translate(${kx}px,${ky}px)`; });
    const g = $('slotGuides'); if (g) g.innerHTML = '';
    setTimeout(() => {
      hideGuides();
      commit(S => {
        const t = S.tokens.find(q => q.id === d.t.id); if (!t) return;
        const ddx = x - t.x, ddy = y - t.y;
        t.x = x; t.y = y;
        S.tokens.forEach(r => { if (r.kind === 'rem' && r.owner === t.id) { r.x += ddx; r.y += ddy; } });
        unslot(S, t); relayout(S); placeSlot(S, t, tg.sd, tg.i); relayout(S);
      });
    }, 210);
    return;
  }
  hideGuides();
  commit(S => {
    const t = S.tokens.find(q => q.id === d.t.id); if (!t) return;
    const ddx = x - t.x, ddy = y - t.y;
    t.x = x; t.y = y;
    // hatırlatıcı: yakına bırakıldıysa yapış, uzağa bırakıldıysa ayrıl
    if (t.kind === 'rem') t.owner = d.target ? d.target.id : null;
    if (t.kind === 'role') S.tokens.forEach(r => {
      if (r.kind === 'rem' && r.owner === t.id) [r.x, r.y] = clampXY(r.x + ddx, r.y + ddy, remSize());
    });
  });
}

// ---- tabla yüksekliği tutamacı ----
let rz = null;
function rzDown(e) { if (G.S.board.locked) return; rz = { y: e.clientY, h: H(), pid: e.pointerId }; e.target.setPointerCapture(e.pointerId); e.preventDefault(); }
function rzMove(e) {
  if (!rz || e.pointerId !== rz.pid) return;
  const h = Math.max(220, rz.h + e.clientY - rz.y);
  board().style.height = h + 'px';
}
function rzUp(e) {
  if (!rz || e.pointerId !== rz.pid) return;
  rz = null;
  G.S.board.ratio = H() / W(); save();
  renderBoard();
}

export function initBoard() {
  if (window.ResizeObserver) new ResizeObserver(() => fitNames()).observe(board());
  const t = $('tokens');
  const bd = board();
  bd.addEventListener('pointerdown', zDown, true);
  bd.addEventListener('pointermove', zMove, true);
  bd.addEventListener('pointerup', zUp, true);
  bd.addEventListener('pointercancel', zUp, true);
  t.addEventListener('contextmenu', e => e.preventDefault());
  t.addEventListener('pointerdown', down);
  t.addEventListener('pointermove', move);
  t.addEventListener('pointerup', up);
  t.addEventListener('pointercancel', up);
  const g = $('boardGrip');
  g.addEventListener('pointerdown', rzDown);
  g.addEventListener('pointermove', rzMove);
  g.addEventListener('pointerup', rzUp);
  g.addEventListener('pointercancel', rzUp);
  let lastW = 0;
  new ResizeObserver(() => { const w = W(); if (w !== lastW) { lastW = w; renderBoard(); } }).observe(board());
}

export function addRoleToken(roleId, at) {
  const [x, y] = at || freeSpot('role');
  const t = { id: uid(), kind: 'role', role: roleId, x, y, dead: false, flip: false, voteUsed: false, name: '' };
  G.S.tokens.push(t);
  return t;
}
