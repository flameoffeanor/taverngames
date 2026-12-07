// Grimoire tablası: simgelerin çizimi, sürükleme, ızgaraya yapışma, kilit.
// Konumlar tabla genişliğine oranla saklanır (x, y = merkez / genişlik), böylece ekran boyu değişince düzen korunur.
import { G, $, esc, role, icon, commit, save, uid, syncNow } from './core.js?v=20261207-2329';
import { remTr } from './data.js?v=20261207-2329';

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
// sayıda yer kullanır, böylece simetrik durur; boş bırakılan sıra boşluk olarak kalır. Köşeler boş.
// Yuvarlakta tek halka (o). Konumlar tabla genişliğine oranlı (her cihazda aynı). Hatırlatıcılar yapışmaz.
export const layoutMode = () => (G.S.board.layout && G.S.board.layout.mode) || 'free';
const snappable = t => t.kind === 'role' && !t.free && !t.st && role(t.role).team !== 'fabled';
const STEP = sw => sw + 0.055;                          // iki simge arası en az (isim etiketi payı)
function geo(S = G.S) {
  const sw = roleSize() / W(), band = remSize() / W() * 0.9;
  const m = sw / 2 + band, cg = STEP(sw) * 0.8;
  // kalabalık kenar sığsın diye tabla gerekirse uzar (her cihazda aynı oran)
  const c = slotCounts(S), need = Math.max(c.lr * STEP(sw) + 2 * (m + cg), c.o * STEP(sw) / Math.PI + 2 * m);
  const r = Math.max(S.board.ratio || defaultRatio(), need);
  return { sw, m, cg, r };
}
const pairOf = sd => (sd === 'l' || sd === 'r') ? 'lr' : sd === 'o' ? 'o' : 'tb';
// her kenar çifti için yer sayısı: o çiftte kullanılan en büyük sıra + 1
export function slotCounts(S, except) {
  const c = { lr: 0, tb: 0, o: 0 };
  for (const t of S.tokens) if (t.slot && snappable(t) && t.id !== except) { const k = pairOf(t.slot.s); c[k] = Math.max(c[k], t.slot.i + 1); }
  return c;
}
export function slotXY(sd, i, n) {
  const { m, cg, r } = geo();
  if (sd === 'o') { const a = -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / n; return [0.5 + Math.cos(a) * (0.5 - m), r / 2 + Math.sin(a) * (r / 2 - m)]; }
  // üst/alt: köşe boşluğu sığdığı kadar (telefonda kalabalıksa köşeye doğru açılır, üst üste binmez)
  const { sw } = geo(), ct = Math.max(0, Math.min(cg, (1 - 2 * m - n * STEP(sw)) / 2));
  const L = 1 - 2 * (m + ct), V = r - 2 * (m + cg), f = (i + 0.5) / n;
  if (sd === 't') return [m + ct + f * L, m];
  if (sd === 'b') return [1 - m - ct - f * L, r - m];
  if (sd === 'r') return [1 - m, m + cg + f * V];
  return [m, r - m - cg - f * V];                       // l: aşağıdan yukarı (saat yönü)
}
// bir noktanın en yakın kenarı ve o kenar boyunca konumu (0..1, saat yönünde)
function sideAt(x, y, mode) {
  const { m, cg, r } = geo();
  if (mode === 'circle') { let a = Math.atan2(y - r / 2, x - 0.5) + Math.PI / 2; if (a < 0) a += 2 * Math.PI; return { sd: 'o', f: a / (2 * Math.PI) }; }
  const L = 1 - 2 * (m + cg), V = r - 2 * (m + cg), cl = v => Math.min(1, Math.max(0, v));
  const d = { t: Math.abs(y - m), b: Math.abs(y - (r - m)), l: Math.abs(x - m), r: Math.abs(x - (1 - m)) };
  const sd = Object.keys(d).sort((p, q) => d[p] - d[q])[0];
  const f = sd === 't' ? (x - m - cg) / L : sd === 'b' ? (1 - m - cg - x) / L : sd === 'r' ? (y - m - cg) / V : (r - m - cg - y) / V;
  return { sd, f: cl(f) };
}
// sürükleme sırasında: bırakılırsa nereye gider
export function dropTarget(S, id, x, y) {
  const mode = layoutMode(); if (mode === 'free') return null;
  const { sd, f } = sideAt(x, y, mode), c = slotCounts(S, id), n = c[pairOf(sd)];
  const i = Math.min(n, Math.max(0, Math.floor(f * (n + 1))));
  return { sd, i, n: Math.max(n, i + 1) };
}
// yerleştir: hedef sıra doluysa o kenardaki sonrakiler bir kaydırılır (araya girer)
export function placeSlot(S, t, sd, i) {
  const busy = S.tokens.some(q => q !== t && q.slot && snappable(q) && q.slot.s === sd && q.slot.i === i);
  if (busy) S.tokens.forEach(q => { if (q !== t && q.slot && snappable(q) && q.slot.s === sd && q.slot.i >= i) q.slot = { s: sd, i: q.slot.i + 1 }; });
  t.slot = { s: sd, i };
}
// tüm yapışık simgelerin konumunu yeniden hesapla, bağlı hatırlatıcıları da birlikte taşı
export function relayout(S) {
  const mode = (S.board.layout && S.board.layout.mode) || 'free'; if (mode === 'free') return;
  const c = slotCounts(S), g = geo(S);
  if ((S.board.ratio || defaultRatio()) < g.r - 1e-6) S.board.ratio = Math.round(g.r * 1000) / 1000;
  for (const t of S.tokens) {
    if (!snappable(t) || !t.slot) continue;
    const okSide = mode === 'circle' ? t.slot.s === 'o' : t.slot.s !== 'o';
    if (!okSide) continue;
    const [x, y] = slotXY(t.slot.s, t.slot.i, c[pairOf(t.slot.s)]), dx = x - t.x, dy = y - t.y;
    if (!dx && !dy) continue;
    t.x = x; t.y = y;
    for (const rm of S.tokens) if (rm.kind === 'rem' && rm.owner === t.id) { rm.x += dx; rm.y += dy; }
  }
}
// moda geçince: herkesi şu anki yerine en yakın kenara/sıraya oturt (oturma sırası korunur)
export function setLayoutMode(S, mode) {
  S.board.layout = { mode };
  if (mode === 'free') return;
  const ts = S.tokens.filter(snappable);
  if (mode === 'circle') {
    const order = seatOrder().map(o => ts.find(t => t.id === o.id)).filter(Boolean);
    order.forEach((t, i) => { t.slot = { s: 'o', i }; });
  } else {
    const groups = { t: [], r: [], b: [], l: [] };
    ts.forEach(t => { const { sd, f } = sideAt(t.x, t.y, 'rect'); groups[sd].push([f, t]); });
    for (const sd in groups) groups[sd].sort((p, q) => p[0] - q[0]).forEach(([, t], i) => { t.slot = { s: sd, i }; });
  }
  relayout(S);
}
// "Snap'e bağla": serbest simgeyi en yakın yere ekle
export function snapToken(S, t) {
  delete t.free;
  const d = dropTarget(S, t.id, t.x, t.y);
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
  if (drag.t.kind === 'role' && snappable(drag.t) && layoutMode() !== 'free') showGuides(dropTarget(G.S, drag.t.id, x, y), drag.t.id);
  drag.el.style.left = x * w - s / 2 + 'px';
  drag.el.style.top = y * w - s / 2 + 'px';
  const ddx = (x - drag.ox) * w, ddy = (y - drag.oy) * w; // #tokens içinde: ölçek zaten uygulanıyor
  drag.kids.forEach(k => { k.style.transform = `translate(${ddx}px,${ddy}px)`; });
}
// snap kılavuzları: hedef kenardaki yerler kesik çizgili halka, bırakılacak yer parlak
function showGuides(dt, id) {
  let g = $('slotGuides');
  if (!g) { g = document.createElement('div'); g.id = 'slotGuides'; $('tokens').prepend(g); }
  if (!dt) { g.innerHTML = ''; return; }
  const w = W(), rs = roleSize(), mode = layoutMode(), out = [];
  const sides = mode === 'circle' ? ['o'] : (dt.sd === 'l' || dt.sd === 'r') ? ['l', 'r'] : ['t', 'b'];
  for (const sd of sides) for (let i = 0; i < dt.n; i++) {
    const [x, y] = slotXY(sd, i, dt.n);
    out.push(`<i class="sg${sd === dt.sd && i === dt.i ? ' on' : ''}" style="--s:${rs}px;left:${x * w}px;top:${y * w}px"></i>`);
  }
  g.innerHTML = out.join('');
}
function hideGuides() { const g = $('slotGuides'); if (g) g.remove(); }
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
  hideGuides();
  commit(S => {
    const t = S.tokens.find(q => q.id === d.t.id); if (!t) return;
    const ddx = x - t.x, ddy = y - t.y;
    t.x = x; t.y = y;
    if (t.kind === 'role' && snappable(t) && layoutMode() !== 'free') {
      // yapış: hatırlatıcıları önce sürüklenen yere taşı, sonra yeni yerine birlikte gitsinler
      S.tokens.forEach(r => { if (r.kind === 'rem' && r.owner === t.id) [r.x, r.y] = clampXY(r.x + ddx, r.y + ddy, remSize()); });
      const dt = dropTarget(S, t.id, x, y); if (dt) placeSlot(S, t, dt.sd, dt.i);
      relayout(S);
      return;
    }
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
  if (layoutMode() !== 'free') return commit(S => relayout(S));
  renderBoard();
}

export function initBoard() {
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
