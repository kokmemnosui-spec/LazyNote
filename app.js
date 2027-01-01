(function () {
'use strict';

/* =====================================================================
   LazyNote — Phase 1 (trial build)
   Data lives in this browser (localStorage). All reads/writes go through
   Store + mutate(), so a real database can replace Store later.
   ===================================================================== */

/* ---------- small helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const DAY = 86400000;
const sod = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const fmtDate = ts => new Date(ts).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtTime = ts => new Date(ts).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false });
const fmtMonth = ts => new Date(ts).toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
function fmtRange(a, b) { return b - a <= DAY ? fmtDate(a) : fmtDate(a) + ' – ' + fmtDate(b - 1); }
function daysSince(ts) { return Math.floor((Date.now() - ts) / DAY); }

/* ---------- icons (minimal line) ---------- */
const ICONS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  notes: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  pin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>',
  archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11h14V8M10 12h4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  moon: '<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1"/>',
  bold: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>',
  italic: '<path d="M10 5h8M6 19h8M14 5l-4 14"/>',
  underline: '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  listol: '<path d="M10 6h10M10 12h10M10 18h10M4 5l1-1v4M4 12h2l-2 3h2M4 17h2v1H4v1h2"/>',
  quote: '<path d="M6 17c0-4 1-7 4-9M14 17c0-4 1-7 4-9"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1"/><path d="M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1"/>',
  heading: '<path d="M6 5v14M18 5v14M6 12h12"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9z"/>',
  sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>',
  eraser: '<path d="M4 17l9-9 6 6-5 5H8z"/><path d="M8 21h12"/>',
  logout: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
  rewind: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 8v4l3 2"/>',
  paperclip: '<path d="M20 11l-8.5 8.5a5 5 0 0 1-7-7L13 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L14 7"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 9"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  restore: '<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v4h4"/>'
};
const ic = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* ---------- mascot ---------- */
function penguin(size = 120, o = {}) {
  const eyes = o.sleepy
    ? '<path d="M44 41q5 5 10 0M66 41q5 5 10 0" stroke="#2B2640" stroke-width="2.6" fill="none" stroke-linecap="round"/><text x="88" y="24" font-size="13" font-weight="700" fill="#A78BFA" font-family="sans-serif">z</text><text x="97" y="14" font-size="10" font-weight="700" fill="#A78BFA" font-family="sans-serif">z</text>'
    : '<path d="M44 41q5-6 10 0M66 41q5-6 10 0" stroke="#2B2640" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
  return `<svg class="peng" width="${size}" height="${size}" viewBox="0 0 120 120" role="img" aria-label="เพนกวินมาสคอต LazyNote">
  <circle cx="60" cy="62" r="54" style="fill:var(--halo)"/>
  <ellipse cx="60" cy="109" rx="30" ry="5" fill="rgba(60,40,120,.18)"/>
  <ellipse cx="46" cy="107" rx="10" ry="4.5" fill="#FFAA33"/><ellipse cx="74" cy="107" rx="10" ry="4.5" fill="#FFAA33"/>
  <ellipse cx="28" cy="68" rx="8" ry="20" transform="rotate(14 28 68)" fill="#2B2640"/>
  <ellipse cx="92" cy="68" rx="8" ry="20" transform="rotate(-14 92 68)" fill="#2B2640"/>
  <path d="M60 12c-21 0-33 17-33 42 0 28 11 53 33 53s33-25 33-53c0-25-12-42-33-42z" fill="#2B2640"/>
  <path d="M60 52c-15 0-23 12-23 28 0 17 9 27 23 27s23-10 23-27c0-16-8-28-23-28z" fill="#fff"/>
  <path d="M60 58c-11 0-19-6-21-16 2-9 10-15 21-15s19 6 21 15c-2 10-10 16-21 16z" fill="#fff"/>
  ${eyes}
  <circle cx="41" cy="49" r="4.5" fill="#FFB4C8" opacity=".8"/><circle cx="79" cy="49" r="4.5" fill="#FFB4C8" opacity=".8"/>
  <path d="M53 46h14l-7 8z" fill="#FFAA33" stroke="#FFAA33" stroke-width="2" stroke-linejoin="round"/>
  <g transform="rotate(8 76 86)"><rect x="62" y="70" width="29" height="31" rx="4" fill="#FFD966"/><path d="M67 80h19M67 86h19M67 92h11" stroke="#C9A227" stroke-width="2" stroke-linecap="round"/></g>
  <ellipse cx="62" cy="90" rx="6" ry="9" transform="rotate(-20 62 90)" fill="#2B2640"/>
</svg>`;
}

/* ---------- storage layer (swap this for a database later) ---------- */
const KEY_USERS = 'lazynote:v1:users', KEY_SESSION = 'lazynote:v1:session', KEY_THEME = 'lazynote:v1:theme';
const dataKey = id => 'lazynote:v1:data:' + id;
const KEY_TOKEN = 'lazynote:v1:token';
const API_URL = String(window.LAZYNOTE_API || '').trim();
const CLOUD = !!API_URL;
const Store = (() => {
  let ok = true;
  const mem = {};
  try { const k = '__lz_probe'; localStorage.setItem(k, '1'); localStorage.removeItem(k); } catch (e) { ok = false; }
  return {
    get persistent() { return ok; },
    get(k) {
      if (Object.prototype.hasOwnProperty.call(mem, k)) { try { return JSON.parse(mem[k]); } catch (e) { return null; } }
      try { const v = localStorage.getItem(k); return v === null ? null : JSON.parse(v); } catch (e) { return null; }
    },
    set(k, v) {
      const json = JSON.stringify(v);
      try { localStorage.setItem(k, json); delete mem[k]; ok = true; return true; }
      catch (e) { mem[k] = json; ok = false; return false; }
    },
    remove(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
})();

/* ---------- file storage (IndexedDB keeps big files out of localStorage) ---------- */
const FilesDB = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    if (!window.indexedDB) { rej(new Error('no-idb')); return; }
    let r; try { r = indexedDB.open('lazynote-files', 1); } catch (e) { rej(e); return; }
    r.onupgradeneeded = () => { r.result.createObjectStore('files', { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error || new Error('idb-open'));
    r.onblocked = () => rej(new Error('idb-blocked'));
  }));
  const run = (mode, fn) => open().then(db => new Promise((res, rej) => {
    const t = db.transaction('files', mode); let rq;
    try { rq = fn(t.objectStore('files')); } catch (e) { rej(e); return; }
    t.oncomplete = () => res(rq ? rq.result : undefined);
    t.onerror = () => rej(t.error || new Error('idb-tx'));
    t.onabort = () => rej(t.error || new Error('idb-abort'));
  }));
  return {
    put: (id, userId, blob) => run('readwrite', s => s.put({ id, userId, blob })),
    get: id => run('readonly', s => s.get(id)),
    del: id => run('readwrite', s => s.delete(id)).catch(() => {}),
    clearUser: userId => run('readonly', s => s.getAll()).then(all => Promise.all((all || []).filter(r => r.userId === userId).map(r => run('readwrite', s => s.delete(r.id))))).catch(() => {})
  };
})();
const ATT_MAX = 10 * 1024 * 1024, PHOTO_MAX = 5 * 1024 * 1024, ATT_LIMIT = 10, TEXT_CAP = 20000, TRASH_DAYS = 30;
const ATT_TYPES = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', txt: 'text/plain' };
const extOf = name => (String(name).split('.').pop() || '').toLowerCase();
const fmtSize = b => b < 1024 ? b + ' B' : b < 1048576 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toFixed(1) + ' MB';
const attKind = a => a.type === 'application/pdf' ? 'pdf' : String(a.type).indexOf('image/') === 0 ? 'image' : 'text';
const safePhoto = p => (typeof p === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p)) ? p : '';

/* ---------- constants ---------- */
const PALETTE = ['#7651E8', '#E5588C', '#F08A24', '#E0A800', '#2DA66B', '#1E9BD7', '#5B6CF0', '#7C8396'];
const DEFAULT_CATS = [
  { id: 'c-study', name: 'งานเรียน', color: '#7651E8' },
  { id: 'c-work', name: 'งาน', color: '#1E9BD7' },
  { id: 'c-ideas', name: 'ไอเดีย', color: '#E0A800' },
  { id: 'c-business', name: 'ธุรกิจ', color: '#2DA66B' },
  { id: 'c-personal', name: 'ส่วนตัว', color: '#E5588C' },
  { id: 'c-tech', name: 'เทคโนโลยี', color: '#5B6CF0' },
  { id: 'c-finance', name: 'การเงิน', color: '#F08A24' },
  { id: 'c-other', name: 'อื่นๆ', color: '#7C8396' }
];
const emptyData = () => ({ schema: 1, notes: [], categories: DEFAULT_CATS.map(c => ({ ...c, isDefault: true })), recentSearches: [] });

/* ---------- state ---------- */
const state = {
  user: null, data: null, draft: null,
  ui: { notesCat: 'all', notesSort: 'updated', tlSort: 'desc', tlBy: 'updated', q: '', searchCat: 'all', resetEmail: '', sf: { att: false, pinned: false, arch: false, from: '', to: '' } }
};
const ed = { active: false, note: null, isNew: false, dirty: false, timer: null, baseVersion: 0, tags: [], catId: null, status: 'idle', conflict: null, savedAt: 0, pinned: false, reminder: null, atts: [], indexing: new Set() };

/* ---------- data access ---------- */
function loadData() {
  let d = Store.get(dataKey(state.user.id));
  if (!d || !Array.isArray(d.notes)) { d = emptyData(); Store.set(dataKey(state.user.id), d); }
  if (!Array.isArray(d.categories) || !d.categories.length) d.categories = emptyData().categories;
  if (!Array.isArray(d.recentSearches)) d.recentSearches = [];
  const cut = Date.now() - TRASH_DAYS * DAY;
  const gone = d.notes.filter(n => n.deletedAt && n.deletedAt < cut);
  if (gone.length) {
    d.notes = d.notes.filter(n => gone.indexOf(n) < 0);
    gone.forEach(n => (n.attachments || []).forEach(a => FilesDB.del(a.id)));
    Store.set(dataKey(state.user.id), d);
  }
  state.data = d;
}
function mutate(fn, o) {
  const fresh = Store.get(dataKey(state.user.id)) || emptyData();
  if (!Array.isArray(fresh.notes)) fresh.notes = [];
  if (!Array.isArray(fresh.recentSearches)) fresh.recentSearches = [];
  fn(fresh);
  state.data = fresh;
  const ok = Store.set(dataKey(state.user.id), fresh);
  updateBanner();
  if (CLOUD && !(o && o.quiet)) Sync.touch();
  return ok;
}
const findNote = id => state.data.notes.find(n => n.id === id);
const isLive = n => !n.deletedAt && !n.archivedAt;
const liveNotes = () => state.data.notes.filter(isLive);
const archivedNotes = () => state.data.notes.filter(n => n.archivedAt && !n.deletedAt);
const trashedNotes = () => state.data.notes.filter(n => n.deletedAt);
function fmtRel(ts) {
  const diff = Math.round((sod(ts).getTime() - sod(Date.now()).getTime()) / DAY), tm = fmtTime(ts);
  if (diff === 0) return 'วันนี้ ' + tm;
  if (diff === 1) return 'พรุ่งนี้ ' + tm;
  if (diff === -1) return 'เมื่อวาน ' + tm;
  return fmtDate(ts) + ' ' + tm;
}
function toLocalInput(ts) { const d = new Date(ts), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()); }
function reminderItems() {
  return liveNotes().filter(n => n.reminder && n.reminder.at).map(n => ({ note: n, at: n.reminder.at, done: !!n.reminder.done })).sort((a, b) => a.at - b.at);
}
const overdueCount = () => state.data ? reminderItems().filter(r => !r.done && r.at < Date.now()).length : 0;
function avatarInner(u) { return u.photo ? `<img src="${esc(u.photo)}" alt="">` : esc((u.name || '?').trim().charAt(0).toUpperCase()); }
const hasFiles = e => !!(e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0);
function dateTs(v, endOfDay) { if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return 0; const t = new Date(v + 'T00:00:00').getTime(); return isNaN(t) ? 0 : t + (endOfDay ? DAY : 0); }
function searchOpts() { const sf = state.ui.sf; return { cat: state.ui.searchCat, att: sf.att, pinned: sf.pinned, archived: sf.arch, from: dateTs(sf.from), to: dateTs(sf.to, true) }; }
const sfCount = () => { const sf = state.ui.sf; return (sf.att ? 1 : 0) + (sf.pinned ? 1 : 0) + (sf.arch ? 1 : 0) + (sf.from ? 1 : 0) + (sf.to ? 1 : 0); };
const catById = id => state.data.categories.find(c => c.id === id) || null;
const catOf = n => catById(n.categoryId);
function firstLine(t) { const l = (t || '').split('\n').find(x => x.trim()); return l ? l.trim().slice(0, 70) : ''; }
const noteTitle = n => (n.title || '').trim() || firstLine(n.text) || 'โน้ตไม่มีชื่อ';

/* ---------- html <-> text ---------- */
const BLOCKS = new Set(['P', 'DIV', 'LI', 'H1', 'H2', 'H3', 'BLOCKQUOTE', 'UL', 'OL']);
function htmlToText(html) {
  const doc = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html');
  let out = '';
  (function walk(n) {
    n.childNodes.forEach(c => {
      if (c.nodeType === 3) out += c.nodeValue;
      else if (c.nodeType === 1) {
        if (c.tagName === 'BR') out += '\n';
        else {
          const b = BLOCKS.has(c.tagName);
          if (b && out && !out.endsWith('\n')) out += '\n';
          walk(c);
          if (b && !out.endsWith('\n')) out += '\n';
        }
      }
    });
  })(doc.body);
  return out.replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}
function safeUrl(u) {
  if (!u) return null;
  u = String(u).trim();
  if (!/^https?:\/\//i.test(u) || /\s/.test(u)) return null;
  try {
    const x = new URL(u);
    if (!x.hostname || x.hostname.indexOf('%') >= 0) return null;
    if (x.hostname.indexOf('.') < 0 && x.hostname !== 'localhost') return null;
    return x.href;
  } catch (e) { return null; }
}
function normUrl(s) {
  s = (s || '').trim();
  if (!s) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
  return safeUrl(s);
}
const ALLOWED = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'H2', 'H3', 'P', 'DIV', 'BR', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'A']);
const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'MATH']);
function sanitize(html) {
  const doc = new DOMParser().parseFromString('<body>' + (html || '') + '</body>', 'text/html');
  (function clean(node) {
    Array.from(node.childNodes).forEach(c => {
      if (c.nodeType === 3) return;
      if (c.nodeType !== 1) { c.remove(); return; }
      if (DROP.has(c.tagName.toUpperCase())) { c.remove(); return; }
      if (!ALLOWED.has(c.tagName)) {
        clean(c);
        while (c.firstChild) node.insertBefore(c.firstChild, c);
        c.remove();
        return;
      }
      clean(c);
      const href = c.tagName === 'A' ? c.getAttribute('href') : null;
      Array.from(c.attributes).forEach(a => c.removeAttribute(a.name));
      if (c.tagName === 'A') {
        const u = safeUrl(href);
        if (u) { c.setAttribute('href', u); c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener noreferrer'); }
        else { while (c.firstChild) node.insertBefore(c.firstChild, c); c.remove(); }
      }
    });
  })(doc.body);
  return doc.body.innerHTML;
}
function titleFromUrl(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    const segs = u.pathname.split('/').filter(Boolean);
    let slug = segs.length ? segs[segs.length - 1] : '';
    try { slug = decodeURIComponent(slug); } catch (e) { /* keep raw */ }
    slug = slug.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[-_+]+/g, ' ').trim();
    if (slug.length >= 3 && slug.length <= 60 && !/^\d+$/.test(slug) && !(slug.length > 18 && !/\s/.test(slug) && /\d/.test(slug))) return host + ' › ' + slug;
    return host;
  } catch (e) { return url; }
}
function textToHtml(text) {
  return String(text).split('\n').map(line => {
    if (!line.trim()) return '<div><br></div>';
    const parts = line.split(/(https?:\/\/[^\s<>"']+)/g).map((p, i) => {
      if (i % 2 === 1) { const u = safeUrl(p); return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(titleFromUrl(u))}</a>` : esc(p); }
      return esc(p);
    });
    return '<div>' + parts.join('') + '</div>';
  }).join('');
}

/* ---------- theme ---------- */
function themePref() { return Store.get(KEY_THEME) || 'auto'; }
function applyTheme() { const t = themePref(), r = document.documentElement; if (t === 'auto') r.removeAttribute('data-lz'); else r.setAttribute('data-lz', t); }
function effectiveDark() {
  const r = document.documentElement, lz = r.getAttribute('data-lz');
  if (lz) return lz === 'dark';
  const vt = r.getAttribute('data-theme');
  if (vt) return vt === 'dark';
  return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
}
function setTheme(t) { Store.set(KEY_THEME, t); applyTheme(); updateThemeButtons(); }
function toggleTheme() { setTheme(effectiveDark() ? 'light' : 'dark'); }
function updateThemeButtons() { $$('[data-theme-btn]').forEach(b => { b.innerHTML = ic(effectiveDark() ? 'sun' : 'moon'); }); $$('[data-set-theme]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setTheme === themePref()))); }

/* ---------- auth (local trial: accounts exist only in this browser) ---------- */
const getUsers = () => Store.get(KEY_USERS) || [];
async function hashPw(pw, salt) {
  try {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256);
    return Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    let h = 5381; const s = salt + ':' + pw;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'x' + (h >>> 0).toString(16);
  }
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function startSession(u) { Store.set(KEY_SESSION, u.id); state.user = { id: u.id, name: u.name, email: u.email, photo: safePhoto(u.photo) }; loadData(); }
function endSession() { if (CLOUD) Sync.stop(); Store.remove(KEY_SESSION); state.user = null; state.data = null; state.draft = null; }

/* ---------- toasts & modals ---------- */
function toast(msg, o = {}) {
  const root = $('#toast-root');
  const el = document.createElement('div');
  el.className = 'toast' + (o.kind === 'err' ? ' err' : '');
  el.setAttribute('role', o.kind === 'err' ? 'alert' : 'status');
  el.innerHTML = `<span>${esc(msg)}</span>${o.action ? `<button type="button">${esc(o.action)}</button>` : ''}`;
  root.appendChild(el);
  const kill = () => el.remove();
  if (o.action) el.querySelector('button').addEventListener('click', () => { kill(); o.onAction && o.onAction(); });
  setTimeout(kill, o.ms || (o.action ? 8000 : 3500));
}
let modalEl = null, modalReturn = null;
function openModal(html, o = {}) {
  closeModal(true);
  modalReturn = document.activeElement;
  const ov = document.createElement('div');
  ov.className = 'overlay' + (o.top ? ' top' : '');
  ov.innerHTML = html;
  ov.addEventListener('mousedown', e => { if (e.target === ov && !o.sticky) closeModal(); });
  $('#overlay-root').appendChild(ov);
  modalEl = ov;
  const f = ov.querySelector('[autofocus]') || ov.querySelector('input,textarea,select,button');
  if (f) setTimeout(() => f.focus(), 0);
  return ov;
}
function closeModal(silent) {
  if (!modalEl) return;
  const el = modalEl; modalEl = null;
  if (el._cleanup) { try { el._cleanup(); } catch (e) { /* ignore */ } }
  el.remove();
  if (!silent && modalReturn && document.contains(modalReturn)) { try { modalReturn.focus(); } catch (e) { /* ignore */ } }
  modalReturn = null;
}
function confirmDialog({ title, body, confirm = 'ยืนยัน', danger = false }) {
  return new Promise(res => {
    const ov = openModal(`<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="cd-t">
      <h2 id="cd-t">${esc(title)}</h2><p>${esc(body)}</p>
      <div class="modal-actions"><button class="btn btn-ghost" data-r="0" autofocus>ยกเลิก</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-r="1">${esc(confirm)}</button></div></div>`);
    ov.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { closeModal(); res(b.dataset.r === '1'); } });
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') res(false); });
    ov.addEventListener('mousedown', e => { if (e.target === ov) res(false); });
  });
}

/* ---------- time phrases (natural-language date search) ---------- */
const MONTHS = [['มกราคม', 'ม\\.ค\\.'], ['กุมภาพันธ์', 'ก\\.พ\\.'], ['มีนาคม', 'มี\\.ค\\.'], ['เมษายน', 'เม\\.ย\\.'], ['พฤษภาคม', 'พ\\.ค\\.'], ['มิถุนายน', 'มิ\\.ย\\.'], ['กรกฎาคม', 'ก\\.ค\\.'], ['สิงหาคม', 'ส\\.ค\\.'], ['กันยายน', 'ก\\.ย\\.'], ['ตุลาคม', 'ต\\.ค\\.'], ['พฤศจิกายน', 'พ\\.ย\\.'], ['ธันวาคม', 'ธ\\.ค\\.']];
function weekStart(d) { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return sod(x); }
function parseTime(q) {
  const s = q.toLowerCase(), today = sod(new Date());
  const mk = (a, b, label, m) => ({ start: a.getTime(), end: b.getTime(), label, rest: (q.slice(0, m.index) + ' ' + q.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim() });
  const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  let m;
  if ((m = s.match(/(\d+)\s*(วัน|สัปดาห์|อาทิตย์|เดือน|ปี)\s*(ที่แล้ว|ที่ผ่านมา|ก่อน)/))) {
    const n = +m[1], u = m[2];
    if (u === 'วัน') { const a = addD(today, -n); return mk(a, addD(a, 1), `${n} วันที่แล้ว`, m); }
    if (u === 'สัปดาห์' || u === 'อาทิตย์') { const a = addD(weekStart(today), -7 * n); return mk(a, addD(a, 7), `${n} สัปดาห์ที่แล้ว`, m); }
    if (u === 'เดือน') { const a = new Date(today.getFullYear(), today.getMonth() - n, 1); return mk(a, new Date(a.getFullYear(), a.getMonth() + 1, 1), `${n} เดือนที่แล้ว`, m); }
    const a = new Date(today.getFullYear() - n, 0, 1); return mk(a, new Date(a.getFullYear() + 1, 0, 1), `${n} ปีที่แล้ว`, m);
  }
  if ((m = s.match(/(สัปดาห์|อาทิตย์)(ที่แล้ว|ที่ผ่านมา|ก่อน)|last week/))) { const a = addD(weekStart(today), -7); return mk(a, addD(a, 7), 'สัปดาห์ที่แล้ว', m); }
  if ((m = s.match(/(สัปดาห์|อาทิตย์)นี้|this week/))) { const a = weekStart(today); return mk(a, addD(a, 7), 'สัปดาห์นี้', m); }
  if ((m = s.match(/เดือน(ที่แล้ว|ที่ผ่านมา|ก่อน)|last month/))) { const a = new Date(today.getFullYear(), today.getMonth() - 1, 1); return mk(a, new Date(today.getFullYear(), today.getMonth(), 1), 'เดือนที่แล้ว', m); }
  if ((m = s.match(/เดือนนี้|this month/))) { const a = new Date(today.getFullYear(), today.getMonth(), 1); return mk(a, new Date(today.getFullYear(), today.getMonth() + 1, 1), 'เดือนนี้', m); }
  if ((m = s.match(/ปี(ที่แล้ว|ที่ผ่านมา|ก่อน)|last year/))) { const a = new Date(today.getFullYear() - 1, 0, 1); return mk(a, new Date(today.getFullYear(), 0, 1), 'ปีที่แล้ว', m); }
  if ((m = s.match(/ปีนี้|this year/))) { const a = new Date(today.getFullYear(), 0, 1); return mk(a, new Date(today.getFullYear() + 1, 0, 1), 'ปีนี้', m); }
  if ((m = s.match(/เมื่อวานซืน|วานซืน/))) { const a = addD(today, -2); return mk(a, addD(a, 1), 'เมื่อวานซืน', m); }
  if ((m = s.match(/เมื่อวาน(นี้)?|yesterday/))) { const a = addD(today, -1); return mk(a, today, 'เมื่อวาน', m); }
  if ((m = s.match(/วันนี้|today/))) return mk(today, addD(today, 1), 'วันนี้', m);
  for (let i = 0; i < 12; i++) {
    const re = new RegExp('(?:เดือน\\s*)?(?:' + MONTHS[i][0] + '|' + MONTHS[i][1] + ')(?:\\s*(\\d{4}))?');
    if ((m = s.match(re))) {
      let y;
      if (m[1]) { y = +m[1]; if (y > 2400) y -= 543; } else y = i > today.getMonth() ? today.getFullYear() - 1 : today.getFullYear();
      const a = new Date(y, i, 1);
      return mk(a, new Date(y, i + 1, 1), 'เดือน' + MONTHS[i][0] + ' ' + (y + 543), m);
    }
  }
  return null;
}

/* ---------- search engine ---------- */
const segmenter = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
function words(str) {
  str = (str || '').toLowerCase();
  if (segmenter) { const out = []; for (const s of segmenter.segment(str)) if (s.isWordLike) out.push(s.segment); return out; }
  return str.split(/[\s,.;:!?()[\]{}"'/\\-]+/).filter(Boolean);
}
const FILLERS = new Set(['หา', 'ค้นหา', 'ข้อมูล', 'ที่', 'ฉัน', 'ผม', 'เคย', 'จด', 'ไว้', 'เกี่ยวกับ', 'เรื่อง', 'อะไร', 'บ้าง', 'ของ', 'ใน', 'เมื่อ', 'โน้ต', 'โน๊ต', 'the', 'a', 'of', 'my', 'find', 'about', 'note', 'notes']);
function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i]; let rowMin = i;
    for (let j = 1; j <= n; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur[j] = v; if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[n];
}
const idxCache = new Map();
function idx(n) {
  const key = n.id + ':' + n.version + ':' + n.updatedAt;
  let e = idxCache.get(key);
  if (!e) {
    const title = (n.title || '').toLowerCase(), text = (n.text || '').toLowerCase(), tags = (n.tags || []).map(t => t.toLowerCase());
    const atts = n.attachments || [];
    e = { title, text, tags, attNames: atts.map(a => (a.name || '').toLowerCase()).join(' \n '), attText: atts.map(a => (a.text || '').toLowerCase()).join(' \n '), words: null };
    idxCache.set(key, e);
    if (idxCache.size > 3000) idxCache.clear();
  }
  if (!e.words) e.words = words((n.title || '') + ' ' + (n.tags || []).join(' ') + ' ' + (n.text || '').slice(0, 4000) + ' ' + e.attNames + ' ' + e.attText.slice(0, 3000)).slice(0, 700);
  return e;
}
function inRange(ts, t) { return ts >= t.start && ts < t.end; }
function runSearch(raw, opt = {}) {
  const q = (raw || '').trim();
  const t = q ? parseTime(q) : null;
  let toks = words(t ? t.rest : q);
  const stripped = toks.filter(w => !FILLERS.has(w));
  if (stripped.length) toks = stripped;
  toks = Array.from(new Set(toks));
  let pool = state.data.notes.filter(n => !n.deletedAt && (opt.archived || !n.archivedAt));
  if (opt.pinned) pool = pool.filter(n => n.pinned);
  if (opt.att) pool = pool.filter(n => (n.attachments || []).length);
  if (opt.from) pool = pool.filter(n => n.updatedAt >= opt.from);
  if (opt.to) pool = pool.filter(n => n.updatedAt < opt.to);
  if (t) pool = pool.filter(n => inRange(n.createdAt, t) || inRange(n.updatedAt, t));
  if (opt.cat && opt.cat !== 'all') pool = pool.filter(n => opt.cat === 'none' ? !n.categoryId : n.categoryId === opt.cat);
  if (!toks.length) {
    return { tokens: [], time: t, approx: false, fuzzy: false, results: pool.slice().sort((a, b) => b.updatedAt - a.updatedAt).map(n => ({ note: n, score: 0 })) };
  }
  const catName = {}; state.data.categories.forEach(c => { catName[c.id] = c.name.toLowerCase(); });
  const scoreNote = (n, fuzzy) => {
    const e = idx(n), cn = n.categoryId ? (catName[n.categoryId] || '') : '';
    let score = 0, matched = 0, fz = false;
    for (const tk of toks) {
      let s = 0;
      if (e.title.includes(tk)) s += 10;
      if (e.tags.some(x => x.includes(tk))) s += 8;
      if (cn && cn.includes(tk)) s += 6;
      if (e.text.includes(tk)) s += 4;
      if (e.attNames.includes(tk)) s += 7;
      if (e.attText.includes(tk)) s += 3;
      if (!s && fuzzy && tk.length >= 4) {
        const max = tk.length <= 5 ? 1 : 2;
        if (e.words.some(w => w.length >= 3 && lev(tk, w, max) <= max)) { s = 2; fz = true; }
      }
      if (s) { matched++; score += s; }
    }
    if (Date.now() - n.updatedAt < 30 * DAY) score += 0.5;
    return { score, matched, fz };
  };
  let res = [];
  for (const n of pool) { const r = scoreNote(n, false); if (r.matched === toks.length) res.push({ note: n, score: r.score }); }
  if (res.length < 3) {
    const r2 = [];
    for (const n of pool) { const r = scoreNote(n, true); if (r.matched === toks.length) r2.push({ note: n, score: r.score, fuzzy: r.fz }); }
    if (r2.length >= res.length) res = r2;
  }
  let approx = false;
  if (!res.length) {
    for (const n of pool) { const r = scoreNote(n, true); if (r.matched > 0) res.push({ note: n, score: r.score, fuzzy: r.fz }); }
    approx = res.length > 0;
  }
  res.sort((a, b) => b.score - a.score || b.note.updatedAt - a.note.updatedAt);
  return { tokens: toks, time: t, approx, fuzzy: res.some(r => r.fuzzy), results: res };
}
function hl(text, tokens) {
  const s = esc(text);
  const tk = (tokens || []).filter(x => x && !/[&<>"']/.test(x));
  if (!tk.length) return s;
  const re = new RegExp('(' + tk.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
  return s.replace(re, '<mark>$1</mark>');
}
function snippet(text, tokens, len = 130) {
  const t = (text || '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (tokens && tokens.length) {
    const low = t.toLowerCase(); let at = -1;
    for (const k of tokens) { const i = low.indexOf(k); if (i >= 0 && (at < 0 || i < at)) at = i; }
    if (at > len / 2) { const st = Math.max(0, at - 40); return '…' + t.slice(st, st + len) + (st + len < t.length ? '…' : ''); }
  }
  return t.length > len ? t.slice(0, len) + '…' : t;
}

/* ---------- views: shared pieces ---------- */
const greeting = () => { const h = new Date().getHours(); return h >= 5 && h < 12 ? 'สวัสดีตอนเช้า' : h < 17 && h >= 12 ? 'สวัสดีตอนบ่าย' : h >= 17 && h < 20 ? 'สวัสดีตอนเย็น' : 'สวัสดีตอนค่ำ'; };
const emptyState = (title, text, btns = '', sleepy = false, cls = '') => `<div class="state ${cls}">${penguin(108, { sleepy })}<h3>${esc(title)}</h3><p>${esc(text)}</p><div class="state-actions">${btns}</div></div>`;
function attHit(n, tokens) {
  if (!tokens || !tokens.length) return null;
  const body = ((n.title || '') + ' ' + (n.text || '')).toLowerCase();
  if (tokens.some(k => body.includes(k))) return null;
  for (const a of n.attachments || []) {
    const nm = (a.name || '').toLowerCase(), tx = (a.text || '').toLowerCase();
    if (tokens.some(k => nm.includes(k))) return { name: a.name, snip: '' };
    if (tokens.some(k => tx.includes(k))) return { name: a.name, snip: snippet(a.text, tokens, 110) };
  }
  return null;
}
function noteCard(n, tokens, o = {}) {
  const c = catOf(n), text = n.text || '';
  const body = (n.title || '').trim() ? text : text.split('\n').filter(x => x.trim()).slice(1).join(' ');
  const sn = snippet(body, tokens);
  const hit = o.search ? attHit(n, tokens) : null;
  const na = (n.attachments || []).length, rem = n.reminder && !n.reminder.done ? n.reminder : null;
  const badges = (n.archivedAt && !n.deletedAt ? '<span class="nb txt">เก็บถาวร</span>' : '') +
    (n.pinned ? `<span class="nb pin" title="ปักหมุด">${ic('pin', 15)}</span>` : '') +
    (na ? `<span class="nb" title="ไฟล์แนบ ${na} ไฟล์">${ic('paperclip', 15)}${na}</span>` : '') +
    (rem ? `<span class="nb${rem.at < Date.now() ? ' late' : ''}" title="เตือน ${fmtDate(rem.at)} ${fmtTime(rem.at)}">${ic('bell', 15)}</span>` : '');
  const inner = `
    <div class="note-top">${c ? `<span class="cat-chip"><i class="dot"></i><span>${esc(c.name)}</span></span>` : '<span class="cat-chip none">ยังไม่จัดหมวด</span>'}<span class="note-meta">${badges}<span class="note-date">${o.search ? 'แก้ไข ' : ''}${fmtDate(n.updatedAt)}</span></span></div>
    <h3>${hl(noteTitle(n), tokens)}</h3>
    ${sn ? `<p class="snip">${hl(sn, tokens)}</p>` : ''}
    ${hit ? `<p class="snip att-hit">${ic('file', 14)}<span>พบในไฟล์ <b>${hl(hit.name, tokens)}</b>${hit.snip ? ' · ' + hl(hit.snip, tokens) : ''}</span></p>` : ''}
    ${(n.tags || []).length ? `<div class="tags">${n.tags.slice(0, 4).map(t => `<span class="tag">#${hl(t, tokens)}</span>`).join('')}${n.tags.length > 4 ? `<span class="tag more">+${n.tags.length - 4}</span>` : ''}</div>` : ''}`;
  const style = c ? ` style="--c:${c.color}"` : '';
  if (o.static) return `<div class="note static ${o.cls || ''}"${style}>${inner}</div>`;
  return `<a class="note ${o.cls || ''}" href="#note-${n.id}" ${o.search ? 'data-recent="1"' : ''}${style}>${inner}</a>`;
}
function shell(content, active, opt = {}) {
  const u = state.user;
  const nav = (key, icon, label, href = key) => `<a href="#${href}"${active === key ? ' aria-current="page"' : ''}>${ic(icon)}<span>${label}</span></a>`;
  const late = overdueCount();
  const navRem = `<a id="nav-rem" href="#reminders"${active === 'reminders' ? ' aria-current="page"' : ''}>${ic('bell')}<span>การเตือน</span>${late ? `<span class="count-badge" aria-label="เกินกำหนด ${late} รายการ">${late}</span>` : ''}</a>`;
  const bn = (key, icon, label, href = key) => `<a href="#${href}"${active === key ? ' aria-current="page"' : ''}>${ic(icon, 22)}<span>${label}</span></a>`;
  return `<div class="shell${opt.bare ? ' is-editor' : ''}">
    <aside class="side" aria-label="เมนูหลัก">
      <a class="brand" href="#home">${penguin(40)}<span>Lazy<b>Note</b></span></a>
      <button class="btn btn-primary side-new" data-act="new">${ic('plus')}สร้างโน้ต</button>
      <nav class="nav" aria-label="หน้าหลัก">
        ${nav('home', 'home', 'หน้าหลัก')}${nav('notes', 'notes', 'โน้ตทั้งหมด')}${nav('timeline', 'clock', 'ไทม์ไลน์')}${nav('categories', 'grid', 'หมวดหมู่')}
        <div class="nav-sep">คลังของฉัน</div>
        ${nav('pinned', 'pin', 'ปักหมุด')}${navRem}${nav('archive', 'archive', 'เก็บถาวร')}${nav('trash', 'trash', 'ถังขยะ')}
      </nav>
      <div class="side-foot">
        <nav class="nav" aria-label="บัญชี">${nav('profile', 'settings', 'ตั้งค่า')}</nav>
        <div class="syncnote" id="syncnote"${CLOUD ? ' data-act="sync-now" role="button" tabindex="0"' : ''}>${ic('cloud', 16)}<span>${CLOUD ? esc(Sync.label(false)) : 'ข้อมูลอยู่ในเบราว์เซอร์นี้ ยังไม่ซิงก์ข้ามอุปกรณ์'}</span></div>
      </div>
    </aside>
    <div class="main">
      <div id="storage-banner" class="banner warn" role="alert"${Store.persistent ? ' hidden' : ''}>เบราว์เซอร์นี้ไม่ยอมให้เก็บข้อมูลถาวร โน้ตที่จดตอนนี้จะหายเมื่อปิดหรือรีเฟรชหน้านี้ ลองเปิดแอปในหน้าต่างปกติ (ไม่ใช่ส่วนตัว)</div>
      ${opt.bare ? '' : `<header class="topbar">
        <a class="brand-m" href="#home">${penguin(34)}<span>Lazy<b>Note</b></span></a>
        <button class="searchbtn" data-act="palette" aria-label="เปิดค้นหาและคำสั่ง">${ic('search')}<span>ค้นหาโน้ต…</span></button>
        <span class="spacer"></span>
        ${CLOUD ? `<button class="syncchip" id="sync-chip" data-act="sync-now" data-s="${Sync.status}" title="${esc(Sync.label(false))}" aria-label="${esc(Sync.label(false))}"><span>${esc(Sync.label(true))}</span></button>` : ''}
        <button class="iconbtn" data-act="theme" data-theme-btn aria-label="สลับโหมดสว่างและมืด">${ic(effectiveDark() ? 'sun' : 'moon')}</button>
        <button class="btn btn-primary top-new" data-act="new">${ic('plus')}<span>สร้างโน้ต</span></button>
        <a class="avatar" href="#profile" aria-label="โปรไฟล์ของ ${esc(u.name)}">${avatarInner(u)}</a>
      </header>`}
      <main id="page" tabindex="-1">${content}</main>
    </div>
    ${opt.bare ? '' : `<button class="fab" data-act="new" aria-label="สร้างโน้ตใหม่">${ic('plus', 28)}</button>
    <nav class="bnav" aria-label="เมนูมือถือ">${bn('home', 'home', 'หน้าหลัก')}${bn('search', 'search', 'ค้นหา')}${bn('notes', 'notes', 'โน้ต')}${bn('categories', 'grid', 'หมวดหมู่')}${bn('profile', 'user', 'โปรไฟล์')}</nav>`}
  </div>`;
}
function updateBanner() { const b = $('#storage-banner'); if (b) b.hidden = Store.persistent; }

/* ---------- views: dashboard ---------- */
function memoryLane() {
  const ns = liveNotes(), now = new Date();
  const same = ns.filter(n => { const c = new Date(n.createdAt); return c.getFullYear() < now.getFullYear() && c.getMonth() === now.getMonth() && c.getDate() === now.getDate(); }).slice(0, 3);
  const forgotten = ns.filter(n => !same.includes(n) && Date.now() - (n.openedAt || n.createdAt) > 30 * DAY).sort((a, b) => (a.openedAt || a.createdAt) - (b.openedAt || b.createdAt)).slice(0, 4);
  return { same, forgotten };
}
function viewHome() {
  const d = state.data, ns = liveNotes(), ml = memoryLane();
  const pinned = sortNotes(ns.filter(n => n.pinned), 'updated').slice(0, 4);
  const pinHtml = pinned.length ? `<div class="sec-head"><h2>ปักหมุด</h2><a href="#pinned">ดูทั้งหมด</a></div><div class="grid">${pinned.map(n => noteCard(n)).join('')}</div>` : '';
  const remList = reminderItems().filter(r => !r.done).slice(0, 4);
  const remPanel = `<section class="panel" aria-label="การเตือน"><div class="sec-head"><h2>${ic('bell')}การเตือน</h2><a href="#reminders">ดูทั้งหมด</a></div>${remList.length ? `<div class="mini">${remList.map(r => `<a href="#note-${r.note.id}"><span>${esc(noteTitle(r.note))}</span><small class="${r.at < Date.now() ? 'late' : ''}">${r.at < Date.now() ? 'เกินกำหนด · ' : ''}${fmtRel(r.at)}</small></a>`).join('')}</div>` : '<p class="hint">ยังไม่มีการเตือน เปิดโน้ตแล้วตั้งวันและเวลาได้เลย</p>'}</section>`;
  const week = ns.filter(n => Date.now() - n.updatedAt < 7 * DAY).length;
  const recent = ns.slice().sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6);
  const counts = {}; ns.forEach(n => { const k = n.categoryId || 'none'; counts[k] = (counts[k] || 0) + 1; });
  const catRows = d.categories.map(c => `<a href="#cat-${c.id}" style="--c:${c.color}"><i class="dot"></i><span>${esc(c.name)}</span><span class="n">${counts[c.id] || 0}</span></a>`).join('');
  const lane = (ml.same.length || ml.forgotten.length) ? `<div class="mini">
      ${ml.same.length ? `<div class="grp">วันนี้เมื่อปีก่อน คุณจดไว้ว่า</div>${ml.same.map(n => `<a href="#note-${n.id}"><span>${esc(noteTitle(n))}</span><small>${fmtDate(n.createdAt)}</small></a>`).join('')}` : ''}
      ${ml.forgotten.length ? `<div class="grp">ไม่ได้เปิดมานานแล้ว</div>${ml.forgotten.map(n => `<a href="#note-${n.id}"><span>${esc(noteTitle(n))}</span><small>ไม่ได้เปิด ${daysSince(n.openedAt || n.createdAt)} วัน</small></a>`).join('')}` : ''}
    </div>` : `<p class="hint">${ns.length ? 'ตอนนี้ยังไม่มีโน้ตเก่าที่ถึงเวลาทบทวน' : 'เมื่อคุณมีโน้ตเก่า LazyNote จะหยิบมาเตือนตรงนี้ เช่น “วันนี้เมื่อปีก่อน” และโน้ตที่ไม่ได้เปิดเกิน 30 วัน'}</p>`;
  const body = ns.length
    ? pinHtml + `<div class="sec-head"><h2>โน้ตล่าสุด</h2><a href="#notes">ดูทั้งหมด</a></div><div class="grid">${recent.map(n => noteCard(n)).join('')}</div>`
    : emptyState('ยังไม่มีโน้ต ฝากอะไรไว้ก่อนก็ได้', 'พิมพ์ในช่องด้านบนแล้วกด “ฝากไว้” ได้เลย หรืออยากลองดูก่อน ก็ใส่โน้ตตัวอย่างได้', `<button class="btn btn-primary" data-act="new">${ic('plus')}จดโน้ตแรก</button><button class="btn btn-ghost" data-act="sample-add">${ic('sparkle')}ลองใส่โน้ตตัวอย่าง</button>`, true);
  return shell(`
    <section class="hero" aria-label="ต้อนรับ">
      <div>
        <h1>${greeting()}, ${esc(state.user.name)}</h1>
        <p class="tagline">จำไม่ได้ก็ฝากไว้ เดี๋ยว LazyNote จำให้</p>
        <p class="stat">ตอนนี้ฝากไว้แล้ว <b>${ns.length}</b> โน้ต${ns.length ? ` · อัปเดตในสัปดาห์นี้ <b>${week}</b>` : ''}</p>
        <div class="hero-form">
          <form class="hero-search" data-form="dash-search" role="search">
            <input class="input" name="q" type="search" placeholder="ค้นหา เช่น “ใบเสร็จเดือนที่แล้ว”" aria-label="ค้นหาโน้ต" autocomplete="off" enterkeyhint="search">
            <button class="btn btn-primary" type="submit">${ic('search')}<span class="sr-only">ค้นหา</span></button>
          </form>
          <form class="quick" data-form="quick">
            <textarea id="quick-text" name="t" rows="2" placeholder="พิมพ์อะไรก็ได้ที่กลัวลืม แล้วกด Ctrl+Enter" aria-label="จดด่วน"></textarea>
            <div class="quick-row"><small>จดด่วน ไม่ต้องตั้งชื่อ ไม่ต้องเลือกหมวด</small><button class="btn btn-primary btn-sm" type="submit">ฝากไว้</button></div>
          </form>
        </div>
      </div>
      ${penguin(168)}
    </section>
    <div class="cols">
      <div style="display:flex;flex-direction:column;gap:16px;min-width:0">${body}</div>
      <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
        ${remPanel}
        <section class="panel" aria-label="ความทรงจำที่ซ่อนอยู่"><h2>${ic('rewind')}ความทรงจำที่ซ่อนอยู่</h2><p class="lead">โน้ตเก่าที่อาจลืมไปแล้ว</p>${lane}</section>
        <section class="panel" aria-label="หมวดหมู่"><div class="sec-head"><h2>${ic('grid')}หมวดหมู่</h2><a href="#categories">จัดการ</a></div><div class="cat-list">${catRows}</div></section>
        <div class="tip">${ic('sparkle', 18)}<span>ลองค้นหาแบบพูดตามปกติ เช่น “เมื่อวาน” “เดือนที่แล้ว” หรือ “เดือนธันวาคม” ระบบเข้าใจช่วงเวลา และค้นเจอแม้พิมพ์ผิดเล็กน้อย</span></div>
      </div>
    </div>`, 'home');
}

/* ---------- views: notes list / timeline / categories ---------- */
function sortNotes(list, how) {
  const a = list.slice();
  if (how === 'created') a.sort((x, y) => y.createdAt - x.createdAt);
  else if (how === 'title') a.sort((x, y) => noteTitle(x).localeCompare(noteTitle(y), 'th'));
  else a.sort((x, y) => y.updatedAt - x.updatedAt);
  return a;
}
const catChips = (active, attr, extraNone = true) => `<div class="chips scroll" role="group" aria-label="กรองตามหมวดหมู่">
  <button class="chip" data-${attr}="all" aria-pressed="${active === 'all'}">ทั้งหมด</button>
  ${state.data.categories.map(c => `<button class="chip" style="--c:${c.color}" data-${attr}="${c.id}" aria-pressed="${active === c.id}"><i class="dot"></i>${esc(c.name)}</button>`).join('')}
  ${extraNone ? `<button class="chip" data-${attr}="none" aria-pressed="${active === 'none'}">ยังไม่จัดหมวด</button>` : ''}</div>`;
function filterByCat(list, cat) { return cat === 'all' ? list : list.filter(n => cat === 'none' ? !n.categoryId : n.categoryId === cat); }
function notesGridHtml() {
  const u = state.ui, all = liveNotes();
  let list = sortNotes(filterByCat(all, u.notesCat), u.notesSort);
  list = list.filter(n => n.pinned).concat(list.filter(n => !n.pinned));
  if (!list.length) {
    return all.length
      ? emptyState('ไม่มีโน้ตในหมวดนี้', 'ลองเลือกหมวดอื่น หรือสร้างโน้ตใหม่ในหมวดนี้', `<button class="btn btn-primary" data-act="new">${ic('plus')}สร้างโน้ต</button>`, true)
      : emptyState('ยังไม่มีโน้ต', 'ฝากโน้ตแรกไว้ แล้วกลับมาค้นหาได้เมื่อไรก็ได้', `<button class="btn btn-primary" data-act="new">${ic('plus')}จดโน้ตแรก</button><button class="btn btn-ghost" data-act="sample-add">${ic('sparkle')}ลองใส่โน้ตตัวอย่าง</button>`, true);
  }
  return `<div class="grid">${list.map(n => noteCard(n)).join('')}</div>`;
}
function viewNotes() {
  const u = state.ui;
  return shell(`
    <div class="page-head"><div><h1>โน้ตทั้งหมด</h1><p class="sub" id="notes-count">${liveNotes().length} รายการ</p></div>
      <div class="seg" role="group" aria-label="มุมมอง"><a href="#notes" aria-current="page">การ์ด</a><a href="#timeline">ไทม์ไลน์</a></div></div>
    <div class="toolrow">${catChips(u.notesCat, 'notes-cat')}
      <label class="field" style="min-width:170px"><span class="sr-only">เรียงตาม</span><select class="select" id="notes-sort" aria-label="เรียงตาม"><option value="updated"${u.notesSort === 'updated' ? ' selected' : ''}>แก้ไขล่าสุด</option><option value="created"${u.notesSort === 'created' ? ' selected' : ''}>สร้างล่าสุด</option><option value="title"${u.notesSort === 'title' ? ' selected' : ''}>ชื่อ ก–ฮ</option></select></label></div>
    <div id="notes-body">${notesGridHtml()}</div>`, 'notes');
}
function viewTimeline() {
  const u = state.ui, key = u.tlBy === 'created' ? 'createdAt' : 'updatedAt';
  const list = liveNotes().sort((a, b) => u.tlSort === 'desc' ? b[key] - a[key] : a[key] - b[key]);
  let html = '', lastM = '';
  list.forEach(n => {
    const m = fmtMonth(n[key]);
    if (m !== lastM) { html += `<div class="tl-month">${esc(m)}</div>`; lastM = m; }
    const d = new Date(n[key]);
    html += `<div class="tl-item"><div class="tl-day"><b>${d.getDate()}</b><small>${d.toLocaleDateString('th-TH', { weekday: 'short' })}</small></div>${noteCard(n)}</div>`;
  });
  return shell(`
    <div class="page-head"><div><h1>ไทม์ไลน์</h1><p class="sub">เลื่อนย้อนดูตามช่วงเวลา เหมาะตอนจำชื่อไม่ได้ แต่จำได้ว่า “ช่วงนั้น”</p></div>
      <div class="seg" role="group" aria-label="มุมมอง"><a href="#notes">การ์ด</a><a href="#timeline" aria-current="page">ไทม์ไลน์</a></div></div>
    <div class="toolrow"><div class="seg" role="group" aria-label="เรียงลำดับ"><button data-tl-sort="desc" aria-pressed="${u.tlSort === 'desc'}">ใหม่ → เก่า</button><button data-tl-sort="asc" aria-pressed="${u.tlSort === 'asc'}">เก่า → ใหม่</button></div>
      <div class="seg" role="group" aria-label="อิงจากวันที่"><button data-tl-by="updated" aria-pressed="${u.tlBy === 'updated'}">วันที่แก้ไข</button><button data-tl-by="created" aria-pressed="${u.tlBy === 'created'}">วันที่สร้าง</button></div></div>
    ${list.length ? `<div class="tl">${html}</div>` : emptyState('ยังไม่มีอะไรบนไทม์ไลน์', 'พอมีโน้ต ระบบจะเรียงให้ตามวันที่ตรงนี้', `<button class="btn btn-primary" data-act="new">${ic('plus')}จดโน้ตแรก</button>`, true)}`, 'timeline');
}
function viewCategories() {
  const counts = {}; liveNotes().forEach(n => { const k = n.categoryId || 'none'; counts[k] = (counts[k] || 0) + 1; });
  const card = (id, name, color, n, custom) => `<a class="cat-card" href="#cat-${id}" style="--c:${color}"><div class="top"><i class="dot"></i><span>${esc(name)}</span>${custom ? '<span class="tag" style="margin-left:auto">ของฉัน</span>' : ''}</div><div class="big">${n}</div><small style="color:var(--muted)">โน้ต</small></a>`;
  return shell(`
    <div class="page-head"><div><h1>หมวดหมู่</h1><p class="sub">จัดกลุ่มโน้ตให้หาง่าย</p></div><button class="btn btn-primary" data-act="cat-new">${ic('plus')}สร้างหมวดหมู่</button></div>
    <div class="grid">${state.data.categories.map(c => card(c.id, c.name, c.color, counts[c.id] || 0, !c.isDefault)).join('')}${card('none', 'ยังไม่จัดหมวด', '#7C8396', counts.none || 0, false)}</div>`, 'categories');
}
function viewCategory(id) {
  const isNone = id === 'none', c = isNone ? { id: 'none', name: 'ยังไม่จัดหมวด', color: '#7C8396', isDefault: true } : catById(id);
  if (!c) return shell(emptyState('ไม่พบหมวดหมู่นี้', 'หมวดหมู่นี้อาจถูกลบไปแล้ว', `<a class="btn btn-primary" href="#categories">กลับไปหมวดหมู่</a>`, true, 'err'), 'categories');
  const list = sortNotes(liveNotes().filter(n => isNone ? !n.categoryId : n.categoryId === id), 'updated');
  return shell(`
    <div class="page-head"><div style="display:flex;align-items:center;gap:12px"><a class="iconbtn" href="#categories" aria-label="กลับไปหมวดหมู่">${ic('back')}</a><div><h1 style="display:flex;align-items:center;gap:10px"><i class="dot" style="--c:${c.color};width:14px;height:14px"></i>${esc(c.name)}</h1><p class="sub">${list.length} โน้ต</p></div></div>
      <div class="chips">${!c.isDefault ? `<button class="btn btn-ghost" data-act="cat-edit" data-id="${c.id}">แก้ไข</button><button class="btn btn-ghost" data-act="cat-del" data-id="${c.id}" style="color:var(--danger)">ลบ</button>` : ''}${!isNone ? `<button class="btn btn-primary" data-act="new" data-cat="${c.id}">${ic('plus')}โน้ตใหม่ในหมวดนี้</button>` : ''}</div></div>
    ${list.length ? `<div class="grid">${list.map(n => noteCard(n)).join('')}</div>` : emptyState('หมวดนี้ยังว่างอยู่', 'สร้างโน้ตใหม่แล้วเลือกหมวดนี้ได้เลย', isNone ? '' : `<button class="btn btn-primary" data-act="new" data-cat="${c.id}">${ic('plus')}โน้ตใหม่ในหมวดนี้</button>`, true)}`, 'categories');
}

/* ---------- views: search ---------- */
function viewSearch() {
  return shell(`
    <div class="page-head"><div><h1>ค้นหา</h1><p class="sub">พิมพ์คำที่จำได้ หรือบอกช่วงเวลา เช่น “ใบเสร็จเดือนที่แล้ว”</p></div></div>
    <div class="searchbox" role="search">${ic('search', 22)}<input id="q" type="search" value="${esc(state.ui.q)}" placeholder="ค้นหาชื่อ เนื้อหา แท็ก หมวดหมู่…" aria-label="ค้นหาโน้ต" autocomplete="off" enterkeyhint="search"><button class="iconbtn" data-act="search-clear" aria-label="ล้างคำค้น" style="border:0;background:transparent" ${state.ui.q ? '' : 'hidden'}>${ic('x')}</button></div>
    <details class="filters"${sfCount() ? ' open' : ''}><summary>${ic('settings', 18)}<span>ตัวกรองขั้นสูง</span><span class="count-badge" id="sf-count"${sfCount() ? '' : ' hidden'}>${sfCount()}</span></summary>
      <div class="filters-grid">
        <label class="check"><input type="checkbox" id="sf-att"${state.ui.sf.att ? ' checked' : ''}><span>มีไฟล์แนบ</span></label>
        <label class="check"><input type="checkbox" id="sf-pinned"${state.ui.sf.pinned ? ' checked' : ''}><span>ปักหมุดเท่านั้น</span></label>
        <label class="check"><input type="checkbox" id="sf-arch"${state.ui.sf.arch ? ' checked' : ''}><span>รวมที่เก็บถาวร</span></label>
        <div class="field"><label for="sf-from">แก้ไขตั้งแต่วันที่</label><input class="input" type="date" id="sf-from" value="${esc(state.ui.sf.from)}"></div>
        <div class="field"><label for="sf-to">ถึงวันที่</label><input class="input" type="date" id="sf-to" value="${esc(state.ui.sf.to)}"></div>
        <button class="btn btn-ghost btn-sm" type="button" data-act="sf-clear">ล้างตัวกรอง</button>
      </div></details>
    <div id="search-body" aria-live="polite"></div>`, 'search');
}
function renderSearchBody() {
  const box = $('#search-body'); if (!box) return;
  const q = state.ui.q.trim(), d = state.data;
  const clr = $('[data-act="search-clear"]'); if (clr) clr.hidden = !state.ui.q;
  const scn = $('#sf-count'); if (scn) { scn.hidden = !sfCount(); scn.textContent = sfCount(); }
  if (!q && !sfCount() && state.ui.searchCat === 'all') {
    const tagCount = {}; liveNotes().forEach(n => (n.tags || []).forEach(t => { tagCount[t] = (tagCount[t] || 0) + 1; }));
    const tags = Object.keys(tagCount).sort((a, b) => tagCount[b] - tagCount[a]).slice(0, 8);
    const rec = d.recentSearches || [];
    box.innerHTML = `
      ${rec.length ? `<div><div class="subhead"><span>ค้นหาล่าสุด</span><button data-act="recent-clear">ล้าง</button></div><div class="chips">${rec.map(r => `<button class="chip" data-q="${esc(r)}">${ic('clock', 15)}${esc(r)}</button>`).join('')}</div></div>` : ''}
      <div><div class="subhead"><span>ลองค้นหาด้วยช่วงเวลา</span></div><div class="chips">${['เมื่อวาน', 'สัปดาห์ที่แล้ว', 'เดือนที่แล้ว', 'ปีที่แล้ว'].map(r => `<button class="chip" data-q="${r}">${ic('sparkle', 15)}${r}</button>`).join('')}</div></div>
      ${tags.length ? `<div><div class="subhead"><span>แท็กที่ใช้บ่อย</span></div><div class="chips">${tags.map(t => `<button class="chip" data-q="${esc(t)}">#${esc(t)}</button>`).join('')}</div></div>` : ''}
      ${!liveNotes().length ? emptyState('ยังไม่มีโน้ตให้ค้นหา', 'จดโน้ตแรกไว้ก่อน แล้วกลับมาค้นหาได้เลย', `<button class="btn btn-primary" data-act="new">${ic('plus')}จดโน้ตแรก</button>`, true) : ''}`;
    return;
  }
  const r = runSearch(q, searchOpts());
  const relatedTags = Array.from(new Set(liveNotes().flatMap(n => n.tags || []))).filter(t => r.tokens.some(k => t.toLowerCase().includes(k)) && t.toLowerCase() !== q.toLowerCase()).slice(0, 5);
  const timeChip = r.time ? `<div class="timechip">${ic('clock', 16)}<span>ช่วงเวลา: ${esc(r.time.label)} <small>(${fmtRange(r.time.start, r.time.end)})</small></span><button data-act="time-clear" aria-label="เอาช่วงเวลาออก">${ic('x', 14)}</button></div>` : '';
  let list;
  if (!r.results.length) {
    list = emptyState('ไม่พบสิ่งที่ค้นหา', r.time ? 'ไม่มีโน้ตที่สร้างหรือแก้ไขในช่วงเวลานี้ ลองเอาช่วงเวลาออก หรือเปลี่ยนคำค้น' : 'ลองใช้คำที่สั้นลง คำพ้องความหมาย หรือค้นด้วยช่วงเวลา เช่น “เดือนที่แล้ว”', `<button class="btn btn-ghost" data-act="search-clear">ล้างคำค้น</button>`, true);
  } else {
    list = `<div class="list">${r.results.map(x => noteCard(x.note, r.tokens, { cls: 'result', search: true })).join('')}</div>`;
  }
  box.innerHTML = `
    ${catChips(state.ui.searchCat, 'search-cat')}
    <div class="toolrow"><p class="hint"><b style="color:var(--text)">${r.results.length}</b> ผลลัพธ์${r.approx ? ' (ใกล้เคียง ไม่ตรงทุกคำ)' : ''}${r.fuzzy && !r.approx ? ' · รวมคำที่สะกดใกล้เคียง' : ''}</p>${timeChip}</div>
    ${relatedTags.length ? `<div class="chips">${relatedTags.map(t => `<button class="chip" data-q="${esc(t)}">#${esc(t)}</button>`).join('')}</div>` : ''}
    ${list}`;
}
function saveRecent(q) {
  q = (q || '').trim(); if (!q) return;
  mutate(d => { d.recentSearches = [q].concat((d.recentSearches || []).filter(x => x !== q)).slice(0, 8); });
}

/* ---------- views: library (pinned / reminders / archive / trash) ---------- */
function viewPinned() {
  const list = sortNotes(liveNotes().filter(n => n.pinned), 'updated');
  return shell(`
    <div class="page-head"><div><h1>ปักหมุด</h1><p class="sub">${list.length} โน้ต</p></div></div>
    ${list.length ? `<div class="grid">${list.map(n => noteCard(n)).join('')}</div>` : emptyState('ยังไม่มีโน้ตที่ปักหมุด', 'เปิดโน้ตแล้วกดปุ่ม “ปักหมุด” โน้ตสำคัญจะมาอยู่ตรงนี้และบนหน้าหลัก', `<a class="btn btn-primary" href="#notes">เลือกโน้ตที่จะปักหมุด</a>`, true)}`, 'pinned');
}
function viewReminders() {
  const items = reminderItems(), now = Date.now(), t1 = sod(now).getTime() + DAY;
  const g = { late: [], today: [], soon: [], done: [] };
  items.forEach(r => { if (r.done) g.done.push(r); else if (r.at < now) g.late.push(r); else if (r.at < t1) g.today.push(r); else g.soon.push(r); });
  g.done.reverse();
  const row = r => `<div class="rem-item${r.done ? ' done' : ''}"><button class="check-btn" data-act="rem-toggle" data-id="${r.note.id}" aria-pressed="${r.done}" aria-label="${r.done ? 'ยกเลิกสถานะเสร็จแล้ว' : 'ทำแล้ว'}: ${esc(noteTitle(r.note))}">${ic('check', 16)}</button><a class="rem-main" href="#note-${r.note.id}"><span class="rem-title">${esc(noteTitle(r.note))}</span><small class="${!r.done && r.at < now ? 'late' : ''}">${r.done ? 'เสร็จแล้ว · ' : ''}${fmtRel(r.at)}</small></a></div>`;
  const grp = (title, list, cls) => list.length ? `<section class="panel rem-grp ${cls || ''}"><h2>${title} <span class="count-badge soft">${list.length}</span></h2><div class="rem-list">${list.slice(0, 30).map(row).join('')}</div></section>` : '';
  const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
  const notif = perm === 'granted' ? '<p class="hint">เปิดการแจ้งเตือนของเบราว์เซอร์แล้ว เตือนได้เฉพาะตอนเปิดแอปนี้ค้างไว้</p>'
    : perm === 'unsupported' ? '<p class="hint">เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน จะเตือนในหน้านี้แทน เตือนได้เฉพาะตอนเปิดแอปค้างไว้</p>'
    : `<div class="row-between"><p class="hint" style="flex:1 1 240px">แอปจะเตือนในหน้านี้ตอนถึงเวลา (เฉพาะตอนเปิดแอปค้างไว้) อยากให้เบราว์เซอร์เด้งแจ้งเตือนด้วย กดเปิดได้</p><button class="btn btn-ghost btn-sm" data-act="notif-enable">${ic('bell', 16)}เปิดแจ้งเตือนเบราว์เซอร์</button></div>`;
  return shell(`
    <div class="page-head"><div><h1>การเตือน</h1><p class="sub">${items.filter(r => !r.done).length} รายการที่ยังไม่เสร็จ</p></div></div>
    <div class="tip">${ic('bell', 18)}<div style="flex:1;min-width:0">${notif}</div></div>
    ${items.length ? grp('เกินกำหนด', g.late, 'late') + grp('วันนี้', g.today) + grp('กำลังจะถึง', g.soon) + grp('เสร็จแล้ว', g.done, 'is-done') : emptyState('ยังไม่มีการเตือน', 'เปิดโน้ตแล้วตั้งวันและเวลาในช่อง “เตือนความจำ” โน้ตจะมาอยู่ตรงนี้', `<button class="btn btn-primary" data-act="new">${ic('plus')}สร้างโน้ต</button>`, true)}`, 'reminders');
}
function viewArchive() {
  const list = sortNotes(archivedNotes(), 'updated');
  return shell(`
    <div class="page-head"><div><h1>เก็บถาวร</h1><p class="sub">โน้ตเก่าที่เก็บออกจากหน้าหลัก ยังค้นเจอได้เมื่อเปิดตัวกรอง “รวมที่เก็บถาวร” ในหน้าค้นหา</p></div></div>
    ${list.length ? `<div class="grid">${list.map(n => `<div class="note-wrap">${noteCard(n)}<div class="note-actions"><button class="btn btn-sm btn-ghost" data-act="unarchive" data-id="${n.id}">${ic('restore', 16)}กู้คืน</button><button class="btn btn-sm btn-ghost" data-act="n-trash" data-id="${n.id}">${ic('trash', 16)}ลบ</button></div></div>`).join('')}</div>` : emptyState('ยังไม่มีโน้ตที่เก็บถาวร', 'ในหน้าโน้ต กดปุ่ม “เก็บถาวร” เพื่อเก็บโน้ตเก่าออกจากหน้าหลัก', `<a class="btn btn-primary" href="#notes">ไปที่โน้ตทั้งหมด</a>`, true)}`, 'archive');
}
function viewTrash() {
  const list = trashedNotes().sort((a, b) => b.deletedAt - a.deletedAt);
  return shell(`
    <div class="page-head"><div><h1>ถังขยะ</h1><p class="sub">โน้ตที่ลบจะอยู่ที่นี่ ${TRASH_DAYS} วัน แล้วถูกลบถาวรอัตโนมัติ</p></div>${list.length ? `<button class="btn btn-ghost" data-act="trash-empty" style="color:var(--danger)">${ic('trash', 18)}ล้างถังขยะ</button>` : ''}</div>
    ${list.length ? `<div class="grid">${list.map(n => { const left = Math.max(0, TRASH_DAYS - daysSince(n.deletedAt)); return `<div class="note-wrap">${noteCard(n, null, { static: true })}<div class="note-actions"><span class="hint">ลบถาวรใน ${left} วัน</span><button class="btn btn-sm btn-ghost" data-act="untrash" data-id="${n.id}">${ic('restore', 16)}กู้คืน</button><button class="btn btn-sm btn-ghost" data-act="n-purge" data-id="${n.id}" style="color:var(--danger)">ลบถาวร</button></div></div>`; }).join('')}</div>` : emptyState('ถังขยะว่างเปล่า', `โน้ตที่ลบจะมาอยู่ที่นี่ก่อน กู้คืนได้ภายใน ${TRASH_DAYS} วัน`, '', true)}`, 'trash');
}

/* ---------- views: profile ---------- */
function viewProfile() {
  const u = state.user, ns = liveNotes(), samples = state.data.notes.filter(n => n.sample).length;
  return shell(`
    <div class="page-head"><div><h1>โปรไฟล์และตั้งค่า</h1><p class="sub">${esc(u.email)}</p></div></div>
    <div class="set-grid">
      <section class="panel"><h2>โปรไฟล์</h2>
        <form data-form="profile" style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap" novalidate>
          <div class="field" style="flex:1 1 220px"><label for="pf-name">ชื่อที่ให้เรียก</label><input class="input" id="pf-name" name="name" value="${esc(u.name)}" maxlength="40" autocomplete="nickname"><div class="field-err" id="pf-name-err"></div></div>
          <button class="btn btn-primary" type="submit">บันทึกชื่อ</button></form></section>
      <section class="panel"><h2>รูปโปรไฟล์</h2>
        <div class="photo-row"><span class="avatar big" id="photo-prev">${avatarInner(u)}</span>
          <div class="photo-actions"><div class="chips"><button class="btn btn-ghost" data-act="photo-pick" type="button">${ic('camera', 18)}${u.photo ? 'เปลี่ยนรูป' : 'เลือกรูป'}</button>${u.photo ? '<button class="btn btn-ghost" data-act="photo-del" type="button" style="color:var(--danger)">ลบรูป</button>' : ''}</div>
          <p class="hint">JPG, PNG หรือ WEBP ขนาดไม่เกิน 5 MB ระบบจะครอปเป็นสี่เหลี่ยมจัตุรัสและย่อให้อัตโนมัติ</p></div>
          <input type="file" id="photo-in" hidden accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"></div></section>
      <section class="panel"><h2>คลังของฉัน</h2><div class="cat-list">
        <a href="#pinned">${ic('pin', 18)}<span>ปักหมุด</span><span class="n">${ns.filter(n => n.pinned).length}</span></a>
        <a href="#reminders">${ic('bell', 18)}<span>การเตือน</span><span class="n">${reminderItems().filter(r => !r.done).length}</span></a>
        <a href="#archive">${ic('archive', 18)}<span>เก็บถาวร</span><span class="n">${archivedNotes().length}</span></a>
        <a href="#trash">${ic('trash', 18)}<span>ถังขยะ</span><span class="n">${trashedNotes().length}</span></a></div></section>
      <section class="panel"><h2>ธีม</h2><div class="seg" role="group" aria-label="ธีม">
        <button data-set-theme="auto" aria-pressed="${themePref() === 'auto'}">ตามระบบ</button><button data-set-theme="light" aria-pressed="${themePref() === 'light'}">สว่าง</button><button data-set-theme="dark" aria-pressed="${themePref() === 'dark'}">มืด</button></div></section>
      <section class="panel"><h2>ข้อมูลของคุณ</h2>
        <div class="kv"><span>มี ${ns.length} โน้ต · ${state.data.categories.length} หมวดหมู่</span><small>${CLOUD ? esc('โน้ตเก็บใน Google Sheets ไฟล์แนบเก็บใน Google Drive ของเจ้าของระบบ · ' + Sync.label(false)) : Store.persistent ? 'เก็บอยู่ในเบราว์เซอร์นี้เท่านั้น ถ้าล้างข้อมูลเบราว์เซอร์ โน้ตจะหาย (ซิงก์และสำรองข้อมูลจะมาในเฟสถัดไป)' : 'ตอนนี้เบราว์เซอร์ไม่ให้เก็บข้อมูลถาวร โน้ตจะหายเมื่อปิดหน้า'}</small></div>
        <div class="chips">${CLOUD ? `<button class="btn btn-ghost" data-act="sync-now">${ic('cloud')}ซิงก์ตอนนี้</button>` : ''}${samples ? `<button class="btn btn-ghost" data-act="sample-del">ลบโน้ตตัวอย่าง (${samples})</button>` : `<button class="btn btn-ghost" data-act="sample-add">${ic('sparkle')}ใส่โน้ตตัวอย่าง</button>`}</div></section>
      <section class="panel"><h2>คีย์ลัด</h2><div class="shortcuts"><span><kbd>Ctrl</kbd> <kbd>K</kbd></span><span>ค้นหาและสั่งงาน</span><span><kbd>Alt</kbd> <kbd>N</kbd></span><span>สร้างโน้ตใหม่</span><span><kbd>/</kbd></span><span>ไปหน้าค้นหา</span><span><kbd>Ctrl</kbd> <kbd>Enter</kbd></span><span>ฝากไว้ในช่องจดด่วน</span></div></section>
      <section class="panel"><h2>บัญชี</h2><div class="chips"><button class="btn btn-ghost" data-act="logout">${ic('logout')}ออกจากระบบ</button><button class="btn btn-ghost" data-act="acct-del" style="color:var(--danger)">ลบบัญชีและข้อมูลทั้งหมด</button></div>
        ${CLOUD ? '' : '<p class="hint">เวอร์ชันทดลอง: บัญชีนี้มีอยู่ในเบราว์เซอร์นี้เท่านั้น</p>'}</section>
    </div>`, 'profile');
}

/* ---------- views: editor ---------- */
function editorHtml(n) {
  const cats = state.data.categories, archived = !!n.archivedAt;
  const lock = ed.isNew ? ' disabled' : '';
  return `<section class="editor" aria-label="แก้ไขโน้ต">
    <div class="ed-bar">
      <a class="iconbtn" href="#notes" aria-label="กลับ">${ic('back')}</a>
      <span class="grow"></span>
      <button class="savestat" id="save-status" data-s="idle" type="button" aria-live="polite">${ic('cloud', 16)}<span>พร้อมจด</span></button>
    </div>
    <div id="conflict" class="banner err" role="alert" hidden></div>
    ${archived ? `<div class="banner warn" id="arch-banner">โน้ตนี้อยู่ในที่เก็บถาวร <button class="btn btn-sm btn-ghost" data-act="unarchive-cur" type="button" style="margin-left:8px">กู้คืนไปหน้าหลัก</button></div>` : ''}
    <input class="ed-title" id="ed-title" placeholder="ชื่อโน้ต (ไม่ใส่ก็ได้)" maxlength="200" aria-label="ชื่อโน้ต" autocomplete="off">
    <div class="ed-actions" role="group" aria-label="จัดการโน้ต">
      <button class="btn btn-sm btn-ghost" id="pin-btn" data-act="pin-toggle" aria-pressed="false" type="button">${ic('pin', 16)}<span>ปักหมุด</span></button>
      <button class="btn btn-sm btn-ghost" data-act="attach" type="button">${ic('paperclip', 16)}<span>แนบไฟล์</span></button>
      <button class="btn btn-sm btn-ghost" data-act="dup" type="button"${lock}>${ic('copy', 16)}<span>ทำสำเนา</span></button>
      ${archived ? '' : `<button class="btn btn-sm btn-ghost" data-act="archive" type="button"${lock}>${ic('archive', 16)}<span>เก็บถาวร</span></button>`}
      <button class="btn btn-sm btn-ghost" data-act="del" type="button"${lock}>${ic('trash', 16)}<span>ลบ</span></button>
      <input type="file" id="file-in" hidden multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,application/pdf,image/jpeg,image/png,image/webp,text/plain">
    </div>
    <div class="ed-meta">
      <div class="field"><label for="ed-cat">หมวดหมู่</label><select class="select" id="ed-cat"><option value="">ยังไม่จัดหมวด</option>${cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
      <div class="field" style="flex:1 1 260px"><label for="ed-tag">แท็ก</label><div class="tagbox" id="tagbox"><span id="taglist" style="display:contents"></span><input id="ed-tag" list="tag-suggest" placeholder="พิมพ์แล้วกด Enter" maxlength="30" autocomplete="off" enterkeyhint="done"><datalist id="tag-suggest"></datalist></div></div>
      <div class="field rem-field"><label for="ed-rem">เตือนความจำ</label><div class="rem-row"><input class="input" type="datetime-local" id="ed-rem"><button class="btn btn-ghost btn-sm" type="button" data-act="rem-done" id="rem-done" hidden>ทำแล้ว</button><button class="btn btn-ghost btn-sm" type="button" data-act="rem-clear" id="rem-clear" hidden>ล้าง</button></div><div class="hint" id="rem-hint"></div></div>
    </div>
    <div class="atts" id="att-list" hidden></div>
    <div class="toolbar" id="toolbar" role="toolbar" aria-label="จัดรูปแบบข้อความ">
      <button class="tb" data-cmd="bold" aria-label="ตัวหนา" title="ตัวหนา">${ic('bold')}</button>
      <button class="tb" data-cmd="italic" aria-label="ตัวเอียง" title="ตัวเอียง">${ic('italic')}</button>
      <button class="tb" data-cmd="underline" aria-label="ขีดเส้นใต้" title="ขีดเส้นใต้">${ic('underline')}</button>
      <span class="tb-sep"></span>
      <button class="tb" data-cmd="h2" aria-label="หัวข้อ" title="หัวข้อ">${ic('heading')}</button>
      <button class="tb" data-cmd="ul" aria-label="รายการจุด" title="รายการจุด">${ic('list')}</button>
      <button class="tb" data-cmd="ol" aria-label="รายการเลข" title="รายการเลข">${ic('listol')}</button>
      <button class="tb" data-cmd="quote" aria-label="ข้อความอ้างอิง" title="ข้อความอ้างอิง">${ic('quote')}</button>
      <span class="tb-sep"></span>
      <button class="tb" data-cmd="link" aria-label="ใส่ลิงก์" title="ใส่ลิงก์">${ic('link')}</button>
      <button class="tb" data-cmd="clear" aria-label="ล้างรูปแบบ" title="ล้างรูปแบบ">${ic('eraser')}</button>
    </div>
    <div class="linkbar" id="linkbar" hidden><input class="input" id="link-url" placeholder="วางลิงก์ เช่น example.com" aria-label="ลิงก์" inputmode="url" autocomplete="off"><button class="btn btn-primary btn-sm" data-act="link-ok" type="button">ใส่ลิงก์</button><button class="btn btn-ghost btn-sm" data-act="link-cancel" type="button">ยกเลิก</button><span class="field-err" id="link-err"></span></div>
    <div class="ed-body" id="ed-body" contenteditable="true" role="textbox" aria-multiline="true" aria-label="เนื้อหาโน้ต" data-placeholder="เริ่มพิมพ์ได้เลย… วางลิงก์ได้ ระบบจะแปลงให้อัตโนมัติ หรือลากไฟล์ PDF มาวางตรงนี้ได้" spellcheck="false"></div>
    <div class="ed-foot" id="ed-foot"></div>
  </section>`;
}
function viewEditor(r) {
  let n = findNote(r.id), isNew = false;
  if (!n && state.draft && state.draft.id === r.id) { n = state.draft; isNew = true; }
  if (!n) return shell(emptyState('ไม่พบโน้ตนี้', 'โน้ตอาจถูกลบไปแล้ว หรือยังไม่ได้บันทึกก่อนรีเฟรชหน้า', `<a class="btn btn-primary" href="#notes">ไปที่โน้ตทั้งหมด</a>`, true, 'err'), 'notes');
  if (n.deletedAt) return shell(emptyState('โน้ตนี้อยู่ในถังขยะ', 'กู้คืนก่อนถึงจะเปิดและแก้ไขได้', `<a class="btn btn-primary" href="#trash">ไปที่ถังขยะ</a>`, true, 'err'), 'trash');
  if (!isNew) {
    mutate(d => { const x = d.notes.find(y => y.id === n.id); if (x) x.openedAt = Date.now(); });
    n = findNote(r.id) || n;
  }
  Object.assign(ed, { active: true, note: n, isNew, dirty: false, baseVersion: n.version || 0, tags: (n.tags || []).slice(), catId: n.categoryId || null, status: 'idle', conflict: null, pinned: !!n.pinned, reminder: n.reminder ? { ...n.reminder } : null, atts: (n.attachments || []).map(a => ({ ...a })), indexing: new Set() });
  return shell(editorHtml(n), 'notes', { bare: true });
}
function setStatus(kind) {
  ed.status = kind;
  const el = $('#save-status'); if (!el) return;
  el.dataset.s = kind;
  const map = { idle: ['cloud', 'พร้อมจด'], saving: ['cloud', 'กำลังบันทึก…'], saved: ['check', 'บันทึกแล้ว · ' + fmtTime(ed.savedAt || Date.now())], error: ['x', 'บันทึกไม่สำเร็จ แตะเพื่อลองใหม่'] };
  el.innerHTML = ic(map[kind][0], 16) + '<span>' + esc(map[kind][1]) + '</span>';
}
function renderTags() {
  const box = $('#taglist'); if (!box) return;
  box.innerHTML = ed.tags.map((t, i) => `<span class="tag">#${esc(t)}<button type="button" data-rm-tag="${i}" aria-label="เอาแท็ก ${esc(t)} ออก">${ic('x', 13)}</button></span>`).join('');
  const dl = $('#tag-suggest');
  if (dl) { const all = Array.from(new Set(liveNotes().flatMap(n => n.tags || []))).filter(t => !ed.tags.some(x => x.toLowerCase() === t.toLowerCase())); dl.innerHTML = all.slice(0, 30).map(t => `<option value="${esc(t)}"></option>`).join(''); }
}
function addTag(raw) {
  const t = (raw || '').replace(/^#+/, '').replace(/\s+/g, ' ').trim().slice(0, 30);
  if (!t) return false;
  if (ed.tags.length >= 20) { toast('ใส่แท็กได้สูงสุด 20 แท็กต่อโน้ต'); return false; }
  if (ed.tags.some(x => x.toLowerCase() === t.toLowerCase())) return false;
  ed.tags.push(t); renderTags(); scheduleSave(); return true;
}
function updateFoot() {
  const f = $('#ed-foot'); if (!f || !ed.note) return;
  const n = ed.note;
  f.innerHTML = ed.isNew && !n.text ? '<span>ยังไม่ได้บันทึก จะบันทึกอัตโนมัติเมื่อเริ่มพิมพ์</span>' : `<span>สร้างเมื่อ ${fmtDate(n.createdAt)} ${fmtTime(n.createdAt)}</span><span>แก้ไขล่าสุด ${fmtDate(n.updatedAt)} ${fmtTime(n.updatedAt)}</span>`;
}
function scheduleSave() {
  if (!ed.active) return;
  ed.dirty = true; setStatus('saving');
  clearTimeout(ed.timer); ed.timer = setTimeout(saveNow, 600);
}
function saveNow() {
  clearTimeout(ed.timer);
  if (!ed.active || !ed.note) return true;
  const tEl = $('#ed-title'), bEl = $('#ed-body');
  if (!tEl || !bEl) return true;
  if (!ed.dirty) return true;
  if (ed.conflict) return false;
  const title = tEl.value.trim().slice(0, 200), html = sanitize(bEl.innerHTML), text = htmlToText(html);
  if (ed.isNew && !title && !text && !ed.tags.length && !ed.atts.length && !ed.reminder && !ed.pinned) { ed.dirty = false; setStatus('idle'); return true; }
  const stored = Store.get(dataKey(state.user.id));
  const cur = stored && stored.notes ? stored.notes.find(x => x.id === ed.note.id) : null;
  if (cur && (cur.version || 0) > ed.baseVersion) { showConflict(cur); return false; }
  const now = Date.now();
  const note = { ...ed.note, title, html, text, categoryId: ed.catId || null, tags: ed.tags.slice(), pinned: !!ed.pinned, reminder: ed.reminder ? { ...ed.reminder } : null, attachments: ed.atts.map(a => ({ ...a })), updatedAt: now, version: Math.max(ed.baseVersion, (cur && cur.version) || 0) + 1, openedAt: now };
  const ok = mutate(d => { const i = d.notes.findIndex(x => x.id === note.id); if (i >= 0) d.notes[i] = note; else d.notes.push(note); });
  ed.note = note; ed.baseVersion = note.version;
  if (ed.isNew) { ed.isNew = false; state.draft = null; $$('[data-act="dup"],[data-act="del"],[data-act="archive"]').forEach(b => { b.disabled = false; }); }
  ed.savedAt = now;
  if (ok) { ed.dirty = false; setStatus('saved'); updateFoot(); updateLateBadge(); return true; }
  setStatus('error'); return false;
}
function flushEditor() { if (ed.active && ed.dirty) saveNow(); }
function showConflict(cur) {
  ed.conflict = cur;
  const box = $('#conflict'); if (!box) return;
  box.hidden = false;
  box.innerHTML = `<strong>โน้ตนี้ถูกแก้ไขจากหน้าต่างอื่นไปแล้ว</strong><div>เพื่อไม่ให้ข้อมูลทับกัน ระบบหยุดบันทึกอัตโนมัติไว้ก่อน เลือกได้ว่าจะเก็บฉบับไหน</div><div class="row"><button class="btn btn-sm btn-primary" data-act="conf-mine">ใช้ฉบับของฉัน</button><button class="btn btn-sm btn-ghost" data-act="conf-theirs">โหลดฉบับล่าสุด</button></div>`;
  setStatus('error');
}
let savedRange = null;
function runCmd(cmd) {
  const body = $('#ed-body');
  body.focus();
  switch (cmd) {
    case 'bold': case 'italic': case 'underline': document.execCommand(cmd); break;
    case 'ul': document.execCommand('insertUnorderedList'); break;
    case 'ol': document.execCommand('insertOrderedList'); break;
    case 'h2': case 'quote': {
      const tag = cmd === 'h2' ? 'h2' : 'blockquote';
      const cur = (document.queryCommandValue('formatBlock') || '').toLowerCase().replace(/[<>]/g, '');
      document.execCommand('formatBlock', false, cur === tag ? 'div' : tag); break;
    }
    case 'clear': document.execCommand('removeFormat'); document.execCommand('formatBlock', false, 'div'); break;
    case 'link': {
      const sel = window.getSelection();
      savedRange = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
      const lb = $('#linkbar'); lb.hidden = false; $('#link-err').textContent = ''; $('#link-url').value = ''; $('#link-url').focus(); return;
    }
  }
  scheduleSave(); updateToolbarState();
}
function applyLink() {
  const url = normUrl($('#link-url').value);
  if (!url) { $('#link-err').textContent = 'ลิงก์ไม่ถูกต้อง ลองวางลิงก์ที่ขึ้นต้นด้วย https://'; return; }
  const body = $('#ed-body'); body.focus();
  const sel = window.getSelection();
  if (savedRange) { sel.removeAllRanges(); sel.addRange(savedRange); }
  if (sel.isCollapsed) document.execCommand('insertHTML', false, `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(titleFromUrl(url))}</a>&nbsp;`);
  else document.execCommand('createLink', false, url);
  $('#linkbar').hidden = true; savedRange = null; scheduleSave();
}
function updateToolbarState() {
  if (!ed.active) return;
  const sel = window.getSelection(), body = $('#ed-body');
  if (!body || !sel.rangeCount || !body.contains(sel.anchorNode)) return;
  const st = { bold: 'bold', italic: 'italic', underline: 'underline', ul: 'insertUnorderedList', ol: 'insertOrderedList' };
  $$('#toolbar [data-cmd]').forEach(b => {
    const c = b.dataset.cmd; let on = false;
    try { if (st[c]) on = document.queryCommandState(st[c]); else if (c === 'h2' || c === 'quote') on = (document.queryCommandValue('formatBlock') || '').toLowerCase().replace(/[<>]/g, '') === (c === 'h2' ? 'h2' : 'blockquote'); } catch (e) { /* ignore */ }
    b.setAttribute('aria-pressed', String(on));
  });
}
function mountEditor() {
  const n = ed.note;
  const t = $('#ed-title'), b = $('#ed-body'), cat = $('#ed-cat'), tagIn = $('#ed-tag');
  t.value = n.title || '';
  b.innerHTML = sanitize(n.html || '');
  cat.value = ed.catId && catById(ed.catId) ? ed.catId : '';
  renderTags(); updateFoot(); updatePinBtn(); updateRemUi(); renderAtts();
  const rem = $('#ed-rem');
  rem.addEventListener('change', () => {
    if (!rem.value) ed.reminder = null;
    else { const at = new Date(rem.value).getTime(); if (isNaN(at)) return; ed.reminder = { at, done: false, notified: false }; }
    updateRemUi(); scheduleSave();
  });
  t.addEventListener('input', scheduleSave);
  t.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); b.focus(); } });
  b.addEventListener('input', () => { if (b.innerHTML === '<br>' || b.innerHTML === '<div><br></div>') b.innerHTML = ''; scheduleSave(); });
  b.addEventListener('paste', e => {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData('text/plain');
    if (!text) return;
    const one = text.trim();
    if (/^https?:\/\/\S+$/i.test(one) && safeUrl(one)) {
      const url = safeUrl(one), label = titleFromUrl(url);
      document.execCommand('insertHTML', false, `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>&nbsp;`);
      if (!t.value.trim()) t.value = label;
      toast('แปะเป็นลิงก์ให้แล้ว');
    } else document.execCommand('insertText', false, text);
    scheduleSave();
  });
  cat.addEventListener('change', () => { ed.catId = cat.value || null; scheduleSave(); });
  tagIn.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); if (addTag(tagIn.value)) tagIn.value = ''; else if (!tagIn.value.trim()) tagIn.value = ''; else tagIn.value = ''; }
    else if (e.key === 'Backspace' && !tagIn.value && ed.tags.length) { ed.tags.pop(); renderTags(); scheduleSave(); }
  });
  tagIn.addEventListener('blur', () => { if (tagIn.value.trim()) { addTag(tagIn.value); tagIn.value = ''; } });
  tagIn.addEventListener('change', () => { if (tagIn.value.trim()) { addTag(tagIn.value); tagIn.value = ''; } });
  $('#tagbox').addEventListener('click', e => {
    const rm = e.target.closest('[data-rm-tag]');
    if (rm) { ed.tags.splice(+rm.dataset.rmTag, 1); renderTags(); scheduleSave(); } else if (e.target.id === 'tagbox') tagIn.focus();
  });
  const tb = $('#toolbar');
  tb.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
  tb.addEventListener('click', e => { const bt = e.target.closest('[data-cmd]'); if (bt) runCmd(bt.dataset.cmd); });
  $('#link-url').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); applyLink(); } if (e.key === 'Escape') { $('#linkbar').hidden = true; b.focus(); } });
  $('#save-status').addEventListener('click', () => { if (ed.status === 'error') { ed.dirty = true; saveNow(); } });
  const sec = $('.editor');
  ['dragenter', 'dragover'].forEach(ev => sec.addEventListener(ev, e => { if (hasFiles(e)) { e.preventDefault(); sec.classList.add('dragging'); } }));
  sec.addEventListener('dragleave', e => { if (!sec.contains(e.relatedTarget)) sec.classList.remove('dragging'); });
  sec.addEventListener('drop', e => { if (hasFiles(e)) { e.preventDefault(); sec.classList.remove('dragging'); addFiles(e.dataTransfer.files); } });
  if (ed.isNew) b.focus();
}

/* ---------- views: auth ---------- */
function authShell(inner) {
  if (CLOUD) inner = inner.replace(/<p class="demo-note">[\s\S]*?<\/p>/, '<p class="demo-note">บัญชีและโน้ตของคุณเก็บใน Google Sheets และ Google Drive ของเจ้าของระบบนี้ ลืมรหัสผ่านระบบจะส่งรหัส 6 หลักทางอีเมล</p>');
  return `<div class="auth">
    <section class="auth-art" aria-label="เกี่ยวกับ LazyNote">
      <div class="peng-lg">${penguin(120)}</div>
      <h1>Lazy<b>Note</b></h1>
      <p class="tagline">จำไม่ได้ก็ฝากไว้ เดี๋ยว LazyNote จำให้</p>
      <ul>
        <li>${ic('search', 22)}<div><strong>ค้นหาง่าย พิมพ์แบบคนพูด</strong><span>“ใบเสร็จเดือนที่แล้ว” ก็เจอ แม้พิมพ์ผิดนิดหน่อย</span></div></li>
        <li>${ic('rewind', 22)}<div><strong>ช่วยดึงของเก่าที่ลืมมาเตือน</strong><span>โน้ตที่ไม่ได้เปิดนาน และ “วันนี้เมื่อปีก่อน”</span></div></li>
        <li>${ic('clock', 22)}<div><strong>ไทม์ไลน์</strong><span>จำชื่อไม่ได้ แต่จำได้ว่า “ช่วงนั้น”</span></div></li>
      </ul>
    </section>
    <section class="auth-card"><div class="auth-peng">${penguin(86)}</div>${inner}</section>
  </div>`;
}
const pwField = (id, label, auto) => `<div class="field"><label for="${id}">${label}</label><div class="pw"><input class="input" id="${id}" name="${id}" type="password" autocomplete="${auto}" required><button type="button" data-act="pw-toggle" data-for="${id}" aria-label="แสดงหรือซ่อนรหัสผ่าน">แสดง</button></div><div class="field-err" id="${id}-err"></div></div>`;
function viewLogin() {
  return authShell(`<h2>ยินดีต้อนรับกลับมา</h2>
    <form data-form="login" novalidate>
      <div class="form-err" id="form-err" role="alert"></div>
      <div class="field"><label for="email">อีเมล</label><input class="input" id="email" name="email" type="email" autocomplete="email" inputmode="email" required><div class="field-err" id="email-err"></div></div>
      ${pwField('password', 'รหัสผ่าน', 'current-password')}
      <button class="btn btn-primary" type="submit" id="submit">เข้าสู่ระบบ</button>
    </form>
    <div class="alt"><a href="#forgot">ลืมรหัสผ่าน?</a></div>
    <div class="alt">ยังไม่มีบัญชี? <a href="#signup">สมัครสมาชิก</a></div>
    <p class="demo-note">เวอร์ชันทดลอง: บัญชีและโน้ตเก็บในเบราว์เซอร์นี้เท่านั้น</p>`);
}
function viewSignup() {
  return authShell(`<h2>สร้างบัญชี LazyNote</h2>
    <form data-form="signup" novalidate>
      <div class="form-err" id="form-err" role="alert"></div>
      <div class="field"><label for="name">ชื่อที่ให้เรียก</label><input class="input" id="name" name="name" maxlength="40" autocomplete="nickname" required><div class="field-err" id="name-err"></div></div>
      <div class="field"><label for="email">อีเมล</label><input class="input" id="email" name="email" type="email" autocomplete="email" inputmode="email" required><div class="field-err" id="email-err"></div></div>
      ${pwField('password', 'รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)', 'new-password')}
      <button class="btn btn-primary" type="submit" id="submit">สมัครสมาชิก</button>
    </form>
    <div class="alt">มีบัญชีแล้ว? <a href="#login">เข้าสู่ระบบ</a></div>
    <p class="demo-note">เวอร์ชันทดลอง: บัญชีและโน้ตเก็บในเบราว์เซอร์นี้เท่านั้น ยังไม่ได้เชื่อมฐานข้อมูลจริง</p>`);
}
function viewForgot() {
  return authShell(`<h2>ลืมรหัสผ่าน</h2><p class="hint">ใส่อีเมลที่สมัครไว้ แล้วตั้งรหัสผ่านใหม่</p>
    <form data-form="forgot" novalidate>
      <div class="form-err" id="form-err" role="alert"></div>
      <div class="field"><label for="email">อีเมล</label><input class="input" id="email" name="email" type="email" autocomplete="email" inputmode="email" required><div class="field-err" id="email-err"></div></div>
      <button class="btn btn-primary" type="submit" id="submit">ต่อไป</button>
    </form>
    <div class="alt"><a href="#login">กลับไปเข้าสู่ระบบ</a></div>
    <p class="demo-note">เวอร์ชันทดลอง: ยังไม่ส่งอีเมลจริง จึงให้ตั้งรหัสผ่านใหม่ได้ทันทีในเครื่องนี้ เมื่อเชื่อมระบบหลังบ้านจะเปลี่ยนเป็นส่งลิงก์ทางอีเมล</p>`);
}
function viewReset() {
  return authShell(`<h2>ตั้งรหัสผ่านใหม่</h2><p class="hint">สำหรับ ${esc(state.ui.resetEmail)}</p>
    <form data-form="reset" novalidate>
      <div class="form-err" id="form-err" role="alert"></div>
      ${CLOUD ? '<div class="field"><label for="code">รหัส 6 หลักจากอีเมล</label><input class="input" id="code" name="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required><div class="field-err" id="code-err"></div></div>' : ''}
      ${pwField('password', 'รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)', 'new-password')}
      ${pwField('password2', 'ยืนยันรหัสผ่านใหม่', 'new-password')}
      <button class="btn btn-primary" type="submit" id="submit">บันทึกรหัสผ่านใหม่</button>
    </form>
    <div class="alt"><a href="#login">ยกเลิก</a></div>`);
}

/* ---------- forms ---------- */
function setErr(id, msg) { const i = $('#' + id), e = $('#' + id + '-err'); if (i) i.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (e) e.textContent = msg || ''; }
function setLoading(on, label) { const b = $('#submit'); if (!b) return; b.disabled = on; if (on) { b.dataset.label = b.textContent; b.innerHTML = '<span class="spin"></span><span>กำลังทำงาน…</span>'; } else b.textContent = label || b.dataset.label || b.textContent; }
async function submitForm(f) {
  const kind = f.dataset.form, val = n => (f.elements[n] ? f.elements[n].value : '');
  if (kind === 'dash-search') { state.ui.q = val('q').trim(); go('search'); return; }
  if (kind === 'quick') { quickSave(val('t')); return; }
  if (kind === 'profile') {
    const name = val('name').trim();
    if (!name) { $('#pf-name-err').textContent = 'ใส่ชื่ออย่างน้อย 1 ตัวอักษร'; return; }
    const users = getUsers(), u = users.find(x => x.id === state.user.id);
    if (u) { u.name = name.slice(0, 40); Store.set(KEY_USERS, users); state.user.name = u.name; if (CLOUD) Sync.touch(); }
    toast('บันทึกชื่อแล้ว'); render(); return;
  }
  const fe = $('#form-err'); if (fe) fe.textContent = '';
  if (kind === 'login') {
    const email = val('email').trim().toLowerCase(), pw = val('password');
    let bad = false;
    setErr('email', EMAIL_RE.test(email) ? '' : 'ใส่อีเมลให้ถูกต้อง'); if (!EMAIL_RE.test(email)) bad = true;
    setErr('password', pw ? '' : 'ใส่รหัสผ่าน'); if (!pw) bad = true;
    if (bad) return;
    if (CLOUD) { await cloudAuth('login', { email, pw }); return; }
    setLoading(true);
    const u = getUsers().find(x => x.email === email);
    const h = u ? await hashPw(pw, u.salt) : null;
    if (!u || h !== u.hash) { setLoading(false, 'เข้าสู่ระบบ'); $('#form-err').textContent = 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'; return; }
    startSession(u); go('home'); return;
  }
  if (kind === 'signup') {
    const name = val('name').trim(), email = val('email').trim().toLowerCase(), pw = val('password');
    let bad = false;
    if (!name) { setErr('name', 'ใส่ชื่อที่อยากให้เรียก'); bad = true; } else setErr('name', '');
    if (!EMAIL_RE.test(email)) { setErr('email', 'ใส่อีเมลให้ถูกต้อง เช่น name@example.com'); bad = true; } else setErr('email', '');
    if (pw.length < 8) { setErr('password', 'รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร'); bad = true; } else setErr('password', '');
    if (bad) return;
    if (CLOUD) { await cloudAuth('signup', { name, email, pw }); return; }
    if (getUsers().some(x => x.email === email)) { setErr('email', 'อีเมลนี้สมัครไว้แล้วในเครื่องนี้ ลองเข้าสู่ระบบแทน'); return; }
    setLoading(true);
    const salt = uid('s'), hash = await hashPw(pw, salt);
    const u = { id: uid('u'), name: name.slice(0, 40), email, salt, hash, createdAt: Date.now() };
    const users = getUsers(); users.push(u);
    if (!Store.set(KEY_USERS, users) && !Store.persistent) toast('เบราว์เซอร์ไม่ให้เก็บข้อมูลถาวร บัญชีนี้จะหายเมื่อปิดหน้า', { kind: 'err', ms: 6000 });
    startSession(u); go('home'); toast('สร้างบัญชีแล้ว ยินดีต้อนรับ'); return;
  }
  if (kind === 'forgot') {
    const email = val('email').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) { setErr('email', 'ใส่อีเมลให้ถูกต้อง'); return; }
    if (CLOUD) {
      setLoading(true);
      try { await Cloud.call('forgot', { email }, { noToken: true }); state.ui.resetEmail = email; go('reset'); toast('ส่งรหัส 6 หลักไปที่อีเมลแล้ว (ถ้าอีเมลนี้สมัครไว้)', { ms: 6000 }); }
      catch (e) { setLoading(false, 'ต่อไป'); const fe2 = $('#form-err'); if (fe2) fe2.textContent = Cloud.msg(e); }
      return;
    }
    if (!getUsers().some(x => x.email === email)) { setErr('email', 'ไม่พบอีเมลนี้ในเครื่องนี้'); return; }
    state.ui.resetEmail = email; go('reset'); return;
  }
  if (kind === 'reset') {
    const p1 = val('password'), p2 = val('password2');
    let bad = false;
    if (p1.length < 8) { setErr('password', 'รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร'); bad = true; } else setErr('password', '');
    if (p1 !== p2) { setErr('password2', 'รหัสผ่านสองช่องไม่ตรงกัน'); bad = true; } else setErr('password2', '');
    if (bad) return;
    if (CLOUD) {
      const code = val('code').trim();
      if (!/^\d{6}$/.test(code)) { setErr('code', 'ใส่รหัส 6 หลักที่ได้รับทางอีเมล'); return; } else setErr('code', '');
      setLoading(true);
      try { const proof = await cloudProof(p1, state.ui.resetEmail); await Cloud.call('reset', { email: state.ui.resetEmail, code, proof }, { noToken: true }); state.ui.resetEmail = ''; go('login'); toast('ตั้งรหัสผ่านใหม่แล้ว เข้าสู่ระบบได้เลย'); }
      catch (e) { setLoading(false, 'บันทึกรหัสผ่านใหม่'); const fe2 = $('#form-err'); if (fe2) fe2.textContent = Cloud.msg(e); }
      return;
    }
    setLoading(true);
    const users = getUsers(), u = users.find(x => x.email === state.ui.resetEmail);
    if (!u) { setLoading(false, 'บันทึกรหัสผ่านใหม่'); $('#form-err').textContent = 'ไม่พบบัญชี ลองเริ่มใหม่อีกครั้ง'; return; }
    u.salt = uid('s'); u.hash = await hashPw(p1, u.salt); Store.set(KEY_USERS, users);
    state.ui.resetEmail = ''; go('login'); toast('ตั้งรหัสผ่านใหม่แล้ว เข้าสู่ระบบได้เลย'); return;
  }
}
async function cloudAuth(kind, o) {
  const label = kind === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก';
  setLoading(true);
  try {
    const proof = await cloudProof(o.pw, o.email);
    const r = await Cloud.call(kind, { email: o.email, name: o.name, proof }, { noToken: true });
    Store.set(KEY_TOKEN, r.token);
    const users = getUsers().filter(x => x.id !== r.user.id); users.push({ id: r.user.id, name: r.user.name, email: r.user.email, photo: safePhoto(r.user.photo) }); Store.set(KEY_USERS, users);
    startSession(r.user);
    await Promise.race([Sync.pull({ force: true, silent: true }), new Promise(res => setTimeout(res, 20000))]);
    Sync.start({ noPull: true });
    go('home'); toast(kind === 'signup' ? 'สร้างบัญชีแล้ว ยินดีต้อนรับ' : 'เข้าสู่ระบบแล้ว');
  } catch (e) {
    if (state.user) { Store.remove(KEY_TOKEN); endSession(); }
    setLoading(false, label);
    if (e.code === 'exists') setErr('email', 'อีเมลนี้สมัครไว้แล้ว ลองเข้าสู่ระบบแทน');
    else { const fe = $('#form-err'); if (fe) fe.textContent = Cloud.msg(e); }
  }
}
function quickSave(text) {
  const t = (text || '').trim();
  if (!t) { toast('พิมพ์อะไรสักอย่างก่อนฝากไว้'); const q = $('#quick-text'); if (q) q.focus(); return; }
  const now = Date.now(), html = textToHtml(t);
  const note = { id: uid('n'), title: '', html, text: htmlToText(html), categoryId: null, tags: [], createdAt: now, updatedAt: now, openedAt: now, version: 1 };
  const ok = mutate(d => { d.notes.push(note); });
  const q = $('#quick-text'); if (q) q.value = '';
  if (!ok) toast('บันทึกชั่วคราวเท่านั้น เบราว์เซอร์ไม่ให้เก็บข้อมูลถาวร', { kind: 'err' });
  else toast('ฝากไว้แล้ว', { action: 'เปิดดู', onAction: () => go('note-' + note.id) });
  if (parseRoute().name === 'home') render();
}

/* ---------- sample notes (clearly marked, removable) ---------- */
function sampleNotes() {
  const now = Date.now(), at = (days, h = 10) => { const d = new Date(now - days * DAY); d.setHours(h, 0, 0, 0); return d.getTime(); };
  const lastYear = new Date(); lastYear.setFullYear(lastYear.getFullYear() - 1); lastYear.setHours(10, 30, 0, 0);
  const mk = (title, lines, cat, tags, created, opened) => {
    const html = textToHtml(lines.join('\n'));
    return { id: uid('n'), title, html, text: htmlToText(html), categoryId: cat, tags: tags.concat(['ตัวอย่าง']), createdAt: created, updatedAt: created, openedAt: opened == null ? created : opened, version: 1, sample: true };
  };
  return [
    mk('สรุปเนื้อหาวิชาธุรกิจดิจิทัล', ['หัวข้อที่ต้องจำสอบกลางภาค:', '1. โมเดลธุรกิจแบบสมัครสมาชิก', '2. การทำการตลาดออนไลน์เบื้องต้น', '3. ระบบชำระเงินอิเล็กทรอนิกส์'], 'c-study', ['เรียน', 'สอบ'], at(3)),
    mk('ใบเสร็จค่าอินเทอร์เน็ต', ['ยอดชำระเดือนที่แล้ว 599 บาท', 'จ่ายผ่านแอปธนาคารแล้ว เก็บภาพสลิปไว้ในอัลบั้ม “บิล”'], 'c-finance', ['บิล', 'ค่าใช้จ่าย'], at(34, 14)),
    mk('ไอเดียร้านขายของออนไลน์', ['ขายของมือสองสภาพดี เน้นคอมและอุปกรณ์เสริม', 'ต้องเช็กค่าส่ง และตั้งราคาให้มีกำไร', 'ลองเริ่มจากเพจเล็กๆ ก่อน'], 'c-business', ['ไอเดีย', 'ธุรกิจ'], at(62), at(62)),
    mk('รายการซื้อของสัปดาห์นี้', ['ข้าวสาร', 'ไข่ไก่', 'อาหารสุนัข', 'ถ่านไฟฉาย'], 'c-personal', ['ซื้อของ'], at(1, 18)),
    mk('บทความเรียนเขียนโค้ด', ['ลิงก์ที่อยากอ่านต่อ:', 'https://developer.mozilla.org/en-US/docs/Learn/JavaScript', 'จดไว้ก่อน ว่างแล้วค่อยอ่าน'], 'c-tech', ['โค้ด', 'อ่านทีหลัง'], at(9)),
    mk('เป้าหมายปีที่แล้ว', ['เป้าหมายที่ตั้งไว้ปีที่แล้ว:', 'ฝึกภาษาอังกฤษทุกวัน', 'เก็บเงินเดือนละ 20%', 'เปิดดูอีกทีว่าทำได้กี่ข้อ'], 'c-personal', ['เป้าหมาย'], lastYear.getTime())
  ];
}

/* ---------- command palette ---------- */
function openPalette() {
  if (!state.user) return;
  const acts = [
    { label: 'สร้างโน้ตใหม่', hint: 'Alt N', icon: 'plus', run: () => newNote() },
    { label: 'ไปหน้าหลัก', icon: 'home', run: () => go('home') },
    { label: 'ไปโน้ตทั้งหมด', icon: 'notes', run: () => go('notes') },
    { label: 'ไปไทม์ไลน์', icon: 'clock', run: () => go('timeline') },
    { label: 'ไปหมวดหมู่', icon: 'grid', run: () => go('categories') },
    { label: 'ไปปักหมุด', icon: 'pin', run: () => go('pinned') },
    { label: 'ไปการเตือน', icon: 'bell', run: () => go('reminders') },
    { label: 'ไปเก็บถาวร', icon: 'archive', run: () => go('archive') },
    { label: 'ไปถังขยะ', icon: 'trash', run: () => go('trash') },
    { label: 'เปิดหน้าค้นหา', hint: '/', icon: 'search', run: () => go('search') },
    { label: 'สลับโหมดสว่าง / มืด', icon: 'moon', run: () => toggleTheme() },
    { label: 'โปรไฟล์และตั้งค่า', icon: 'settings', run: () => go('profile') },
    { label: 'ออกจากระบบ', icon: 'logout', run: () => logout() }
  ];
  let items = [], sel = 0;
  const ov = openModal(`<div class="modal palette" role="dialog" aria-modal="true" aria-label="ค้นหาและสั่งงาน">
    <div class="pin">${ic('search', 20)}<input id="pal-q" placeholder="พิมพ์เพื่อค้นหาโน้ต หรือสั่งงาน…" aria-label="ค้นหาโน้ตหรือสั่งงาน" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="pal-list"><kbd>Esc</kbd></div>
    <ul id="pal-list" role="listbox"></ul>
    <div class="foot"><span>↑ ↓ เลือก</span><span>Enter เปิด</span><span>Esc ปิด</span></div></div>`, { top: true });
  const input = $('#pal-q', ov), list = $('#pal-list', ov);
  function build() {
    const q = input.value.trim(), ql = q.toLowerCase();
    items = [];
    const a = acts.filter(x => !q || x.label.toLowerCase().includes(ql));
    const r = q ? runSearch(q).results.slice(0, 6) : liveNotes().sort((x, y) => y.updatedAt - x.updatedAt).slice(0, 4).map(n => ({ note: n }));
    let html = '';
    if (r.length) { html += `<li class="grp" role="presentation">${q ? 'โน้ตที่พบ' : 'โน้ตล่าสุด'}</li>`; r.forEach(x => { items.push({ run: () => go('note-' + x.note.id) }); html += `<li role="option" data-i="${items.length - 1}">${ic('notes', 18)}<span class="lab">${hl(noteTitle(x.note), q ? runSearch(q).tokens : [])}</span><small>${fmtDate(x.note.updatedAt)}</small></li>`; }); }
    if (q) { items.push({ run: () => { state.ui.q = q; go('search'); } }); html += `<li role="option" data-i="${items.length - 1}">${ic('search', 18)}<span class="lab">ดูผลการค้นหา “${esc(q)}” ทั้งหมด</span></li>`; }
    if (a.length) { html += '<li class="grp" role="presentation">คำสั่ง</li>'; a.forEach(x => { items.push(x); html += `<li role="option" data-i="${items.length - 1}">${ic(x.icon, 18)}<span class="lab">${esc(x.label)}</span>${x.hint ? `<small><kbd>${x.hint}</kbd></small>` : ''}</li>`; }); }
    if (!items.length) html = '<li class="grp" role="presentation">ไม่พบผลลัพธ์</li>';
    list.innerHTML = html; sel = Math.min(sel, Math.max(items.length - 1, 0)); mark();
  }
  function mark() { $$('li[data-i]', list).forEach(li => { const on = +li.dataset.i === sel; li.setAttribute('aria-selected', String(on)); if (on) li.scrollIntoView({ block: 'nearest' }); }); }
  function run(i) { const it = items[i]; if (!it) return; closeModal(true); it.run(); }
  input.addEventListener('input', () => { sel = 0; build(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(sel + 1, items.length - 1); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(sel - 1, 0); mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
  });
  list.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) run(+li.dataset.i); });
  list.addEventListener('mousemove', e => { const li = e.target.closest('li[data-i]'); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; mark(); } });
  build();
}

/* ---------- category modal ---------- */
function categoryModal(cat) {
  let color = cat ? cat.color : PALETTE[0];
  const ov = openModal(`<form class="modal" data-cat-form role="dialog" aria-modal="true" aria-labelledby="cm-t" novalidate>
    <h2 id="cm-t">${cat ? 'แก้ไขหมวดหมู่' : 'สร้างหมวดหมู่ใหม่'}</h2>
    <div class="field"><label for="cm-name">ชื่อหมวดหมู่</label><input class="input" id="cm-name" maxlength="30" value="${esc(cat ? cat.name : '')}" autocomplete="off" autofocus><div class="field-err" id="cm-name-err"></div></div>
    <div class="field"><span class="lbl" id="cm-col">สี</span><div class="swatches" role="radiogroup" aria-labelledby="cm-col">${PALETTE.map(c => `<button type="button" class="swatch" role="radio" aria-checked="${c === color}" aria-label="สี ${c}" data-color="${c}" style="--c:${c}">${ic('check', 18)}</button>`).join('')}</div></div>
    <div class="modal-actions"><button type="button" class="btn btn-ghost" data-r="x">ยกเลิก</button><button type="submit" class="btn btn-primary">${cat ? 'บันทึก' : 'สร้างหมวดหมู่'}</button></div></form>`);
  ov.addEventListener('click', e => {
    const s = e.target.closest('[data-color]');
    if (s) { color = s.dataset.color; $$('.swatch', ov).forEach(x => x.setAttribute('aria-checked', String(x === s))); }
    if (e.target.closest('[data-r="x"]')) closeModal();
  });
  ov.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  ov.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#cm-name', ov).value.trim();
    const err = m => { $('#cm-name-err', ov).textContent = m; $('#cm-name', ov).setAttribute('aria-invalid', 'true'); };
    if (!name) return err('ตั้งชื่อหมวดหมู่ก่อน');
    if (state.data.categories.some(c => c.name.toLowerCase() === name.toLowerCase() && (!cat || c.id !== cat.id))) return err('มีหมวดหมู่ชื่อนี้อยู่แล้ว');
    if (cat) mutate(d => { const c = d.categories.find(x => x.id === cat.id); if (c) { c.name = name; c.color = color; } });
    else mutate(d => { d.categories.push({ id: uid('c'), name, color, isDefault: false }); });
    closeModal(); toast(cat ? 'บันทึกหมวดหมู่แล้ว' : 'สร้างหมวดหมู่แล้ว'); render();
  });
}

/* ---------- actions ---------- */
function newNote(catId) {
  const now = Date.now();
  state.draft = { id: uid('n'), title: '', html: '', text: '', categoryId: catId || null, tags: [], createdAt: now, updatedAt: now, openedAt: now, version: 0 };
  go('note-' + state.draft.id);
}
async function logout() {
  flushEditor();
  if (!CLOUD) { endSession(); go('login'); toast('ออกจากระบบแล้ว'); return; }
  const id = state.user.id;
  toast('กำลังส่งข้อมูลขึ้น Google ก่อนออกจากระบบ…', { ms: 3000 });
  await Sync.flush();
  if (Sync.pendingCount() > 0) {
    const ok = await confirmDialog({ title: 'ยังซิงก์ไม่ครบ', body: 'มีการเปลี่ยนแปลงที่ยังส่งขึ้น Google Sheets ไม่สำเร็จ ถ้าออกจากระบบตอนนี้ ส่วนนี้จะหายไป', confirm: 'ออกจากระบบอยู่ดี', danger: true });
    if (!ok) return;
  }
  try { await Cloud.call('logout', {}, { timeout: 10000 }); } catch (e) { /* token expires on its own */ }
  Store.remove(KEY_TOKEN); wipeLocal(id); endSession(); go('login'); toast('ออกจากระบบแล้ว');
}
function patchNote(id, fn) { mutate(d => { const n = d.notes.find(x => x.id === id); if (n) { fn(n); n.version = (n.version || 0) + 1; } }); }
function setNoteFlag(id, patch, msg) { patchNote(id, n => Object.assign(n, patch)); if (msg) toast(msg); render(); updateLateBadge(); }
function trashById(id) {
  patchNote(id, n => { n.deletedAt = Date.now(); });
  render();
  toast('ย้ายไปถังขยะแล้ว', { action: 'เลิกทำ', onAction: () => setNoteFlag(id, { deletedAt: null }, 'กู้โน้ตคืนแล้ว') });
}
function leaveEditor() { clearTimeout(ed.timer); ed.dirty = false; ed.active = false; }
function trashCurrent() {
  if (!ed.note || ed.isNew) return;
  flushEditor();
  const id = ed.note.id;
  leaveEditor(); patchNote(id, n => { n.deletedAt = Date.now(); });
  go('notes');
  toast('ย้ายไปถังขยะแล้ว', { action: 'เลิกทำ', onAction: () => setNoteFlag(id, { deletedAt: null }, 'กู้โน้ตคืนแล้ว') });
}
function archiveCurrent() {
  if (!ed.note || ed.isNew) return;
  flushEditor();
  const id = ed.note.id;
  leaveEditor(); patchNote(id, n => { n.archivedAt = Date.now(); });
  go('notes');
  toast('ย้ายไปเก็บถาวรแล้ว', { action: 'เลิกทำ', onAction: () => setNoteFlag(id, { archivedAt: null }, 'กู้คืนแล้ว') });
}
async function purgeConfirm(ids, all) {
  if (!ids.length) return;
  const ok = await confirmDialog({ title: all ? 'ล้างถังขยะทั้งหมด?' : 'ลบโน้ตนี้ถาวร?', body: all ? `โน้ต ${ids.length} รายการและไฟล์แนบจะถูกลบถาวร กู้คืนไม่ได้` : 'โน้ตและไฟล์แนบจะถูกลบถาวร กู้คืนไม่ได้', confirm: 'ลบถาวร', danger: true });
  if (!ok) return;
  mutate(d => { d.notes = d.notes.filter(n => { if (ids.indexOf(n.id) < 0) return true; (n.attachments || []).forEach(a => FilesDB.del(a.id)); return false; }); });
  toast('ลบถาวรแล้ว'); render();
}
function toggleReminderDone(id) { patchNote(id, n => { if (n.reminder) n.reminder.done = !n.reminder.done; }); render(); updateLateBadge(); }
function duplicateCurrent() {
  flushEditor();
  const n = ed.note; if (!n || ed.isNew) return;
  const now = Date.now(), hadAtt = (n.attachments || []).length > 0;
  const copy = { ...JSON.parse(JSON.stringify(n)), id: uid('n'), title: (n.title || noteTitle(n)) + ' (สำเนา)', createdAt: now, updatedAt: now, openedAt: now, version: 1, sample: false, pinned: false, reminder: null, attachments: [], archivedAt: null, deletedAt: null };
  mutate(d => { d.notes.push(copy); });
  go('note-' + copy.id); toast(hadAtt ? 'ทำสำเนาแล้ว (ไม่รวมไฟล์แนบ)' : 'ทำสำเนาแล้ว');
}

/* ---- editor helpers: pin, reminder, attachments ---- */
function updatePinBtn() {
  const b = $('#pin-btn'); if (!b) return;
  b.setAttribute('aria-pressed', String(!!ed.pinned));
  b.querySelector('span').textContent = ed.pinned ? 'ปักหมุดแล้ว' : 'ปักหมุด';
}
function updateRemUi() {
  const inp = $('#ed-rem'); if (!inp) return;
  const r = ed.reminder;
  inp.value = r ? toLocalInput(r.at) : '';
  $('#rem-clear').hidden = !r; $('#rem-done').hidden = !r;
  if (r) $('#rem-done').textContent = r.done ? 'ยังไม่เสร็จ' : 'ทำแล้ว';
  const h = $('#rem-hint');
  h.className = 'hint' + (r && !r.done && r.at < Date.now() ? ' late' : '');
  h.textContent = !r ? 'ตั้งวันและเวลา แอปจะเตือนตอนเปิดแอปนี้ค้างไว้' : r.done ? 'เสร็จแล้ว' : r.at < Date.now() ? 'เวลานี้ผ่านไปแล้ว จะเตือนทันที' : 'เตือน ' + fmtRel(r.at);
}
function renderAtts() {
  const box = $('#att-list'); if (!box) return;
  box.hidden = !ed.atts.length;
  box.innerHTML = ed.atts.map(a => {
    const k = attKind(a), busy = ed.indexing.has(a.id);
    const sub = [fmtSize(a.size), a.pages ? a.pages + ' หน้า' : '', busy ? 'กำลังอ่านข้อความ…' : (a.textStatus === 'none' && k !== 'image' ? 'ไม่พบข้อความในไฟล์ (อาจเป็นไฟล์สแกน)' : '')].filter(Boolean).join(' · ');
    return `<div class="att"><span class="att-ic ${k}">${ic(k === 'image' ? 'image' : 'file', 20)}<b>${esc(extOf(a.name).slice(0, 4).toUpperCase())}</b></span><div class="att-main"><button class="att-name" type="button" data-act="att-open" data-id="${a.id}">${esc(a.name)}</button><small>${esc(sub)}${a.text ? ' <span class="tag">ค้นหาในไฟล์ได้</span>' : ''}</small></div><button class="iconbtn" type="button" data-act="att-rm" data-id="${a.id}" aria-label="เอาไฟล์ ${esc(a.name)} ออก">${ic('trash')}</button></div>`;
  }).join('');
}
let pdfLibP = null;
function loadPdfLib() {
  if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions.workerSrc) return Promise.resolve(window.pdfjsLib);
  return pdfLibP || (pdfLibP = (async () => {
    const get = u => fetch(u).then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.text(); });
    const [lib, worker] = await Promise.all([get('vendor/pdf.min.js'), get('vendor/pdf.worker.min.js')]);
    const sc = document.createElement('script'); sc.textContent = lib; document.head.appendChild(sc);
    if (!window.pdfjsLib) throw new Error('pdfjs missing');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([worker], { type: 'text/javascript' }));
    return window.pdfjsLib;
  })().catch(e => { pdfLibP = null; throw e; }));
}
async function indexAtt(file, att, noteId) {
  ed.indexing.add(att.id); renderAtts();
  try {
    if (att.type === 'text/plain') {
      const t = (await file.text()).replace(/\s+/g, ' ').trim();
      att.text = t.slice(0, TEXT_CAP); att.textStatus = t ? 'ok' : 'none';
    } else {
      const lib = await loadPdfLib();
      const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
      att.pages = doc.numPages;
      let out = '';
      for (let i = 1; i <= Math.min(doc.numPages, 40) && out.length < TEXT_CAP; i++) {
        const page = await doc.getPage(i), tc = await page.getTextContent();
        out += tc.items.map(x => x.str).join(' ') + ' ';
      }
      try { doc.destroy(); } catch (e) { /* ignore */ }
      out = out.replace(/\s+/g, ' ').trim();
      att.text = out.slice(0, TEXT_CAP); att.textStatus = out ? 'ok' : 'none';
    }
  } catch (e) { att.textStatus = 'fail'; }
  ed.indexing.delete(att.id);
  if (ed.active && ed.note && ed.note.id === noteId && ed.atts.some(a => a.id === att.id)) { renderAtts(); scheduleSave(); }
  else if (state.user) mutate(d => { const n = d.notes.find(x => x.id === noteId), a = n && (n.attachments || []).find(x => x.id === att.id); if (a) { a.text = att.text; a.pages = att.pages; a.textStatus = att.textStatus; } });
}
async function addFiles(files) {
  if (!ed.active || !ed.note) return;
  const noteId = ed.note.id, list = Array.from(files || []);
  for (const f of list) {
    if (ed.atts.length >= ATT_LIMIT) { toast('แนบได้สูงสุด ' + ATT_LIMIT + ' ไฟล์ต่อโน้ต', { kind: 'err' }); break; }
    const type = ATT_TYPES[extOf(f.name)];
    if (!type) { toast(`“${f.name}” แนบไม่ได้ รองรับเฉพาะ PDF, JPG, PNG, WEBP และ TXT`, { kind: 'err', ms: 5000 }); continue; }
    if (!f.size) { toast(`“${f.name}” เป็นไฟล์ว่าง`, { kind: 'err' }); continue; }
    if (f.size > ATT_MAX) { toast(`“${f.name}” ใหญ่เกินไป (${fmtSize(f.size)}) แนบได้ไม่เกิน ${fmtSize(ATT_MAX)} ต่อไฟล์`, { kind: 'err', ms: 5000 }); continue; }
    if (type === 'application/pdf') {
      let head = ''; try { head = await f.slice(0, 5).text(); } catch (e) { /* ignore */ }
      if (head !== '%PDF-') { toast(`“${f.name}” ไม่ใช่ไฟล์ PDF ที่อ่านได้`, { kind: 'err', ms: 5000 }); continue; }
    }
    const id = uid('f');
    try { await FilesDB.put(id, state.user.id, new Blob([f], { type })); }
    catch (e) { toast('เก็บไฟล์ไม่สำเร็จ เบราว์เซอร์อาจไม่อนุญาตหรือพื้นที่เต็ม', { kind: 'err', ms: 5000 }); continue; }
    if (!ed.active || !ed.note || ed.note.id !== noteId) { FilesDB.del(id); return; }
    const att = { id, name: f.name.slice(0, 120), type, size: f.size, addedAt: Date.now(), text: '', textStatus: '' };
    ed.atts.push(att); renderAtts(); scheduleSave();
    if (type !== 'image/jpeg' && type !== 'image/png' && type !== 'image/webp') indexAtt(f, att, noteId);
  }
}
async function removeAtt(id) {
  const a = ed.atts.find(x => x.id === id); if (!a) return;
  const ok = await confirmDialog({ title: 'เอาไฟล์นี้ออก?', body: `“${a.name}” จะถูกลบออกจากโน้ตและจากเบราว์เซอร์นี้`, confirm: 'เอาไฟล์ออก', danger: true });
  if (!ok || !ed.active) return;
  ed.atts = ed.atts.filter(x => x.id !== id); FilesDB.del(id); renderAtts(); scheduleSave();
}
async function openAtt(att) {
  let rec = null;
  try { rec = await FilesDB.get(att.id); } catch (e) { /* handled below */ }
  if ((!rec || !rec.blob) && CLOUD) {
    toast('กำลังดึงไฟล์จาก Google Drive…', { ms: 2500 });
    try {
      const r = await Cloud.call('download', { id: att.id }, { timeout: 240000 }), blob = b64ToBlob(r.b64, r.type || att.type);
      try { await FilesDB.put(att.id, state.user.id, blob); } catch (e) { /* still show it this time */ }
      rec = { blob };
    } catch (e) { toast('ดึงไฟล์จาก Drive ไม่สำเร็จ: ' + Cloud.msg(e), { kind: 'err', ms: 5000 }); return; }
  }
  if (!rec || !rec.blob) { toast('ไม่พบไฟล์นี้ในเบราว์เซอร์ อาจถูกล้างข้อมูลไปแล้ว', { kind: 'err', ms: 5000 }); return; }
  const kind = attKind(att);
  const ov = openModal(`<div class="modal viewer" role="dialog" aria-modal="true" aria-label="ตัวอย่างไฟล์ ${esc(att.name)}">
    <div class="viewer-head"><div class="v-title">${ic(kind === 'image' ? 'image' : 'file', 20)}<span>${esc(att.name)}</span><small>${fmtSize(att.size)}</small></div><button class="iconbtn" type="button" data-act="modal-close" aria-label="ปิดตัวอย่าง" autofocus>${ic('x')}</button></div>
    <div class="viewer-body" id="v-body"><div class="v-load"><span class="spin"></span> กำลังเปิดไฟล์…</div></div></div>`);
  const body = $('#v-body', ov); let url = null, doc = null, alive = true;
  ov._cleanup = () => { alive = false; if (url) URL.revokeObjectURL(url); if (doc) { try { doc.destroy(); } catch (e) { /* ignore */ } } };
  try {
    if (kind === 'image') {
      url = URL.createObjectURL(rec.blob);
      const img = new Image(); img.alt = att.name;
      img.onerror = () => { if (alive) body.innerHTML = '<p class="hint">เปิดรูปนี้ไม่ได้ ไฟล์อาจเสียหาย</p>'; };
      img.src = url; body.innerHTML = ''; body.appendChild(img);
    } else if (kind === 'text') {
      const t = await rec.blob.text();
      if (alive) body.innerHTML = `<pre class="v-text">${esc(t.slice(0, 200000))}</pre>`;
    } else {
      const lib = await loadPdfLib();
      doc = await lib.getDocument({ data: new Uint8Array(await rec.blob.arrayBuffer()), isEvalSupported: false }).promise;
      if (!alive) return;
      const wrap = document.createElement('div'); wrap.className = 'v-pages'; body.innerHTML = ''; body.appendChild(wrap);
      const width = Math.max(240, Math.min(body.clientWidth - 24, 900)), dpr = Math.min(window.devicePixelRatio || 1, 2), max = Math.min(doc.numPages, 60);
      for (let i = 1; i <= max && alive; i++) {
        const page = await doc.getPage(i), v0 = page.getViewport({ scale: 1 }), sc = width / v0.width, vp = page.getViewport({ scale: sc * dpr });
        const c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
        c.style.width = Math.floor(vp.width / dpr) + 'px'; c.style.height = Math.floor(vp.height / dpr) + 'px';
        c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'หน้า ' + i + ' จาก ' + doc.numPages);
        wrap.appendChild(c);
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      }
      if (alive && doc.numPages > max) wrap.insertAdjacentHTML('beforeend', `<p class="hint">แสดง ${max} หน้าแรก จากทั้งหมด ${doc.numPages} หน้า</p>`);
    }
  } catch (e) { if (alive) body.innerHTML = '<p class="hint">เปิดตัวอย่างไม่ได้ ไฟล์อาจเสียหาย มีรหัสผ่าน หรือโหลดตัวอ่าน PDF ไม่สำเร็จ</p>'; }
}

/* ---- profile photo ---- */
async function handlePhoto(f) {
  if (!f) return;
  if (['jpg', 'jpeg', 'png', 'webp'].indexOf(extOf(f.name)) < 0 || (f.type && !/^image\/(jpeg|png|webp)$/.test(f.type))) { toast('ใช้ไฟล์ JPG, PNG หรือ WEBP เท่านั้น', { kind: 'err' }); return; }
  if (f.size > PHOTO_MAX) { toast(`รูปใหญ่เกินไป (${fmtSize(f.size)}) ต้องไม่เกิน 5 MB`, { kind: 'err', ms: 5000 }); return; }
  let bmp;
  try { bmp = await createImageBitmap(f); } catch (e) { toast('เปิดรูปนี้ไม่ได้ ลองเลือกรูปอื่น', { kind: 'err' }); return; }
  const S = 256, c = document.createElement('canvas'); c.width = S; c.height = S;
  const g = c.getContext('2d'), side = Math.min(bmp.width, bmp.height);
  g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  g.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, S, S);
  if (bmp.close) bmp.close();
  let url = c.toDataURL('image/jpeg', 0.85);
  for (let q = 0.75; url.length > 40000 && q > 0.3; q -= 0.1) url = c.toDataURL('image/jpeg', q);
  const users = getUsers(), u = users.find(x => x.id === state.user.id);
  if (!u) return;
  u.photo = url;
  if (!Store.set(KEY_USERS, users) && !Store.persistent) toast('บันทึกรูปชั่วคราวเท่านั้น เบราว์เซอร์ไม่ให้เก็บข้อมูลถาวร', { kind: 'err' });
  state.user.photo = url; if (CLOUD) Sync.touch(); toast('เปลี่ยนรูปโปรไฟล์แล้ว'); render();
}
function removePhoto() {
  const users = getUsers(), u = users.find(x => x.id === state.user.id);
  if (u) { delete u.photo; Store.set(KEY_USERS, users); }
  state.user.photo = ''; if (CLOUD) Sync.touch(); toast('ลบรูปโปรไฟล์แล้ว'); render();
}

/* ---- reminders ---- */
function updateLateBadge() {
  const a = $('#nav-rem'); if (!a || !state.data) return;
  const old = a.querySelector('.count-badge'); if (old) old.remove();
  const n = overdueCount();
  if (n) a.insertAdjacentHTML('beforeend', `<span class="count-badge" aria-label="เกินกำหนด ${n} รายการ">${n}</span>`);
}
function checkReminders() {
  if (!state.user) return;
  const fresh = Store.get(dataKey(state.user.id)); if (!fresh || !Array.isArray(fresh.notes)) return;
  const now = Date.now();
  const due = fresh.notes.filter(n => !n.deletedAt && !n.archivedAt && n.reminder && !n.reminder.done && !n.reminder.notified && n.reminder.at <= now);
  if (!due.length) return;
  const ids = due.map(n => n.id);
  mutate(d => d.notes.forEach(n => { if (ids.indexOf(n.id) >= 0 && n.reminder) n.reminder.notified = true; }));
  if (ed.active && ed.note && ids.indexOf(ed.note.id) >= 0 && ed.reminder) ed.reminder.notified = true;
  due.slice(0, 3).forEach(n => {
    toast('เตือนความจำ: ' + noteTitle(n), { action: 'เปิดโน้ต', onAction: () => go('note-' + n.id), ms: 15000 });
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification('LazyNote เตือนความจำ', { body: noteTitle(n) }); } catch (e) { /* ignore */ }
  });
  if (due.length > 3) toast('และอีก ' + (due.length - 3) + ' การเตือน', { action: 'ดูทั้งหมด', onAction: () => go('reminders') });
  updateLateBadge();
  if (parseRoute().name === 'reminders' && !modalEl) render();
}
async function enableNotif() {
  if (!('Notification' in window)) { toast('เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน จะเตือนในหน้านี้แทน'); return; }
  let p = 'denied'; try { p = await Notification.requestPermission(); } catch (e) { /* denied */ }
  toast(p === 'granted' ? 'เปิดการแจ้งเตือนของเบราว์เซอร์แล้ว' : 'เบราว์เซอร์ไม่อนุญาต จะเตือนในหน้านี้แทน'); render();
}

/* ---------- router ---------- */
function parseRoute() {
  let h = (location.hash || '').replace(/^#/, '');
  try { h = decodeURIComponent(h); } catch (e) { /* keep */ }
  if (h.startsWith('note-')) return { name: 'note', id: h.slice(5) };
  if (h.startsWith('cat-')) return { name: 'cat', id: h.slice(4) };
  return { name: h };
}
function go(name) { if (location.hash === '#' + name) render(); else location.hash = name; }
const AUTH = new Set(['login', 'signup', 'forgot', 'reset']);
function render() {
  if (ed.active) { flushEditor(); ed.active = false; }
  closeModal(true);
  let r = parseRoute();
  const app = $('#app');
  if (!state.user) {
    if (!AUTH.has(r.name)) { if (location.hash !== '#login') { location.replace('#login'); return; } r = { name: 'login' }; }
    if (r.name === 'reset' && !state.ui.resetEmail) { location.replace('#forgot'); return; }
    app.innerHTML = { login: viewLogin, signup: viewSignup, forgot: viewForgot, reset: viewReset }[r.name]();
    const f = $('input'); if (f) f.focus();
    return;
  }
  if (AUTH.has(r.name) || r.name === '') { if (location.hash !== '#home') { location.replace('#home'); return; } r = { name: 'home' }; }
  let html, after;
  switch (r.name) {
    case 'home': html = viewHome(); break;
    case 'notes': html = viewNotes(); break;
    case 'timeline': html = viewTimeline(); break;
    case 'categories': html = viewCategories(); break;
    case 'cat': html = viewCategory(r.id); break;
    case 'search': html = viewSearch(); after = () => { renderSearchBody(); const q = $('#q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }; break;
    case 'profile': html = viewProfile(); break;
    case 'pinned': html = viewPinned(); break;
    case 'reminders': html = viewReminders(); break;
    case 'archive': html = viewArchive(); break;
    case 'trash': html = viewTrash(); break;
    case 'note': html = viewEditor(r); after = () => { if (ed.active) mountEditor(); }; break;
    default: html = shell(emptyState('ไม่พบหน้านี้', 'ลิงก์อาจไม่ถูกต้อง กลับไปหน้าหลักได้เลย', `<a class="btn btn-primary" href="#home">ไปหน้าหลัก</a>`, true, 'err'), '');
  }
  app.innerHTML = html;
  if (after) after();
  updateThemeButtons();
  if (r.name !== 'note' && r.name !== 'search') window.scrollTo(0, 0);
}

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  const a = e.target.closest('[data-act]');
  if (a) {
    const act = a.dataset.act;
    switch (act) {
      case 'new': newNote(a.dataset.cat); break;
      case 'palette': openPalette(); break;
      case 'theme': toggleTheme(); break;
      case 'sync-now': if (CLOUD) { toast('กำลังซิงก์…', { ms: 1500 }); Sync.pull({ force: true }).then(() => Sync.flush()); } break;
      case 'logout': { const ok = await confirmDialog({ title: 'ออกจากระบบ?', body: CLOUD ? 'โน้ตของคุณเก็บใน Google Sheets อยู่แล้ว เข้าสู่ระบบใหม่เมื่อไรก็ได้' : 'โน้ตของคุณยังอยู่ในเบราว์เซอร์นี้ เข้าสู่ระบบใหม่เมื่อไรก็ได้', confirm: 'ออกจากระบบ' }); if (ok) logout(); break; }
      case 'dup': duplicateCurrent(); break;
      case 'del': trashCurrent(); break;
      case 'archive': archiveCurrent(); break;
      case 'unarchive-cur': { flushEditor(); const id = ed.note.id; patchNote(id, n => { n.archivedAt = null; }); toast('กู้คืนจากที่เก็บถาวรแล้ว'); render(); break; }
      case 'pin-toggle': ed.pinned = !ed.pinned; updatePinBtn(); scheduleSave(); break;
      case 'attach': { const fi = $('#file-in'); if (fi) fi.click(); break; }
      case 'att-open': { const at = ed.atts.find(x => x.id === a.dataset.id); if (at) openAtt(at); break; }
      case 'att-rm': removeAtt(a.dataset.id); break;
      case 'rem-clear': ed.reminder = null; updateRemUi(); scheduleSave(); break;
      case 'rem-done': if (ed.reminder) { ed.reminder.done = !ed.reminder.done; updateRemUi(); scheduleSave(); } break;
      case 'rem-toggle': toggleReminderDone(a.dataset.id); break;
      case 'unarchive': setNoteFlag(a.dataset.id, { archivedAt: null }, 'กู้คืนจากที่เก็บถาวรแล้ว'); break;
      case 'untrash': setNoteFlag(a.dataset.id, { deletedAt: null }, 'กู้โน้ตคืนแล้ว'); break;
      case 'n-trash': trashById(a.dataset.id); break;
      case 'n-purge': purgeConfirm([a.dataset.id]); break;
      case 'trash-empty': purgeConfirm(trashedNotes().map(n => n.id), true); break;
      case 'photo-pick': { const pi = $('#photo-in'); if (pi) pi.click(); break; }
      case 'photo-del': removePhoto(); break;
      case 'notif-enable': enableNotif(); break;
      case 'sf-clear': state.ui.sf = { att: false, pinned: false, arch: false, from: '', to: '' }; state.ui.searchCat = 'all'; render(); break;
      case 'modal-close': closeModal(); break;
      case 'cat-new': categoryModal(); break;
      case 'cat-edit': categoryModal(catById(a.dataset.id)); break;
      case 'cat-del': {
        const c = catById(a.dataset.id); if (!c) break;
        const cnt = state.data.notes.filter(n => n.categoryId === c.id).length;
        const ok = await confirmDialog({ title: `ลบหมวด “${c.name}”?`, body: cnt ? `โน้ต ${cnt} รายการในหมวดนี้จะไม่ถูกลบ แต่จะกลายเป็น “ยังไม่จัดหมวด”` : 'หมวดนี้ยังไม่มีโน้ต', confirm: 'ลบหมวดหมู่', danger: true });
        if (ok) { mutate(d => { d.categories = d.categories.filter(x => x.id !== c.id); d.notes.forEach(n => { if (n.categoryId === c.id) n.categoryId = null; }); }); toast('ลบหมวดหมู่แล้ว'); go('categories'); }
        break;
      }
      case 'sample-add': mutate(d => { d.notes.push(...sampleNotes()); }); toast('ใส่โน้ตตัวอย่างแล้ว (ลบได้ในหน้าโปรไฟล์)'); render(); break;
      case 'sample-del': mutate(d => { d.notes = d.notes.filter(n => !n.sample); }); toast('ลบโน้ตตัวอย่างแล้ว'); render(); break;
      case 'acct-del': {
        const ok = await confirmDialog({ title: 'ลบบัญชีและข้อมูลทั้งหมด?', body: CLOUD ? 'โน้ตและไฟล์ทั้งหมดในบัญชีนี้จะถูกลบถาวรจาก Google Sheets และ Drive ย้อนกลับไม่ได้' : 'โน้ตทุกรายการในบัญชีนี้จะถูกลบถาวรจากเบราว์เซอร์นี้ ย้อนกลับไม่ได้', confirm: 'ลบทั้งหมด', danger: true });
        if (ok && CLOUD) { try { await Cloud.call('wipe', {}, { timeout: 120000 }); } catch (e) { toast('ลบบัญชีไม่สำเร็จ: ' + Cloud.msg(e), { kind: 'err', ms: 6000 }); break; } Store.remove(KEY_TOKEN); }
        if (ok) { state.data.notes.forEach(n => (n.attachments || []).forEach(at => FilesDB.del(at.id))); const id = state.user.id; Store.set(KEY_USERS, getUsers().filter(u => u.id !== id)); Store.remove(dataKey(id)); if (CLOUD) wipeLocal(id); endSession(); go('login'); toast('ลบบัญชีแล้ว'); }
        break;
      }
      case 'recent-clear': mutate(d => { d.recentSearches = []; }); renderSearchBody(); break;
      case 'search-clear': state.ui.q = ''; { const q = $('#q'); if (q) { q.value = ''; q.focus(); } } renderSearchBody(); break;
      case 'time-clear': { const t = parseTime(state.ui.q); if (t) { state.ui.q = t.rest; const q = $('#q'); if (q) q.value = t.rest; renderSearchBody(); } break; }
      case 'pw-toggle': { const i = $('#' + a.dataset.for); if (i) { const show = i.type === 'password'; i.type = show ? 'text' : 'password'; a.textContent = show ? 'ซ่อน' : 'แสดง'; } break; }
      case 'link-ok': applyLink(); break;
      case 'link-cancel': $('#linkbar').hidden = true; $('#ed-body').focus(); break;
      case 'conf-mine': { const c = ed.conflict; ed.baseVersion = c.version; ed.conflict = null; $('#conflict').hidden = true; ed.dirty = true; saveNow(); break; }
      case 'conf-theirs': { const c = ed.conflict; ed.conflict = null; ed.dirty = false; ed.active = false; ed.note = null; render(); break; }
    }
    return;
  }
  const chip = e.target.closest('[data-q]');
  if (chip) { state.ui.q = chip.dataset.q; const q = $('#q'); if (q) { q.value = state.ui.q; q.focus(); } renderSearchBody(); return; }
  const nc = e.target.closest('[data-notes-cat]');
  if (nc) { state.ui.notesCat = nc.dataset.notesCat; $$('[data-notes-cat]').forEach(b => b.setAttribute('aria-pressed', String(b === nc))); $('#notes-body').innerHTML = notesGridHtml(); return; }
  const sc = e.target.closest('[data-search-cat]');
  if (sc) { state.ui.searchCat = sc.dataset.searchCat; renderSearchBody(); return; }
  const ts = e.target.closest('[data-tl-sort]'); if (ts) { state.ui.tlSort = ts.dataset.tlSort; render(); return; }
  const tb = e.target.closest('[data-tl-by]'); if (tb) { state.ui.tlBy = tb.dataset.tlBy; render(); return; }
  const st = e.target.closest('[data-set-theme]'); if (st) { setTheme(st.dataset.setTheme); return; }
  const rs = e.target.closest('a.note[data-recent]'); if (rs) saveRecent(state.ui.q);
});
document.addEventListener('submit', e => { const f = e.target.closest('form[data-form]'); if (f) { e.preventDefault(); submitForm(f); } });
document.addEventListener('input', e => {
  if (e.target.id === 'q') { state.ui.q = e.target.value; clearTimeout(render.st); render.st = setTimeout(renderSearchBody, 120); const clr = $('[data-act="search-clear"]'); if (clr) clr.hidden = !e.target.value; }
});
document.addEventListener('change', e => {
  const id = e.target.id;
  if (id === 'file-in') { addFiles(e.target.files).then(() => { e.target.value = ''; }); return; }
  if (id === 'photo-in') { const f = e.target.files && e.target.files[0]; e.target.value = ''; handlePhoto(f); return; }
  const m = /^sf-(att|pinned|arch|from|to)$/.exec(id || '');
  if (m) { state.ui.sf[m[1]] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; renderSearchBody(); return; }
  if (e.target.id === 'notes-sort') { state.ui.notesSort = e.target.value; $('#notes-body').innerHTML = notesGridHtml(); }
});
document.addEventListener('keydown', e => {
  const k = e.key;
  if (k === 'Escape' && modalEl) { e.preventDefault(); closeModal(); return; }
  if (!state.user) return;
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'k') { e.preventDefault(); if (modalEl && $('#pal-q')) closeModal(); else openPalette(); return; }
  if (e.altKey && e.code === 'KeyN') { e.preventDefault(); newNote(); return; }
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
  if (k === '/' && !typing && !modalEl && !e.ctrlKey && !e.metaKey) { e.preventDefault(); go('search'); return; }
  if (e.target.id === 'quick-text' && k === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); quickSave(e.target.value); return; }
  if (e.target.id === 'q' && k === 'Enter') { saveRecent(e.target.value); renderSearchBody(); }
  if (ed.active && (e.ctrlKey || e.metaKey) && k.toLowerCase() === 's') { e.preventDefault(); ed.dirty = true; saveNow(); }
});
document.addEventListener('selectionchange', () => { if (ed.active) updateToolbarState(); });
window.addEventListener('hashchange', render);
window.addEventListener('pagehide', flushEditor);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushEditor(); });
window.addEventListener('beforeunload', flushEditor);
window.addEventListener('storage', e => {
  if (!e.key) return;
  if (e.key === KEY_SESSION) { boot(); return; }
  if (state.user && e.key === dataKey(state.user.id)) {
    const fresh = Store.get(e.key); if (fresh) state.data = fresh;
    if (!ed.active && !modalEl) { const n = parseRoute().name; if (n !== 'search' || true) render(); }
  }
});
if (window.matchMedia) { try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', updateThemeButtons); } catch (e) { /* old browsers */ } }

/* =====================================================================
   Cloud mode: Google Sheets (notes) + Google Drive (files) via Apps Script.
   Turned on when config.js sets window.LAZYNOTE_API. Otherwise the app stays
   in local trial mode. localStorage is a local cache; Sheets is the source of
   truth. Changes are detected by comparing a hash per note with the hash that
   was last confirmed by the server, so no call site needs to know about sync.
   ===================================================================== */
const blobToB64 = blob => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = () => rej(fr.error || new Error('read')); fr.readAsDataURL(blob); });
const b64ToBlob = (b64, type) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type }); };
const hash53 = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = ((a << 5) + a) ^ c; b = ((b << 5) + b) ^ c; } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + s.length.toString(36); };
const ID_RE = /^[\w-]{3,60}$/;

const Cloud = {
  token() { return Store.get(KEY_TOKEN) || ''; },
  async call(action, body = {}, o = {}) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), o.timeout || 60000);
    let res;
    try {
      // text/plain keeps this a "simple" request: Apps Script web apps do not answer CORS preflights
      res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...body, action, token: o.noToken ? undefined : this.token() }), signal: ctl.signal });
    } catch (e) { throw Object.assign(new Error('network'), { code: 'network' }); }
    finally { clearTimeout(t); }
    let j;
    try { j = await res.json(); } catch (e) { throw Object.assign(new Error('bad response'), { code: 'bad_response' }); }
    if (!j || !j.ok) throw Object.assign(new Error((j && j.message) || 'error'), { code: (j && j.error) || 'server' });
    return j;
  },
  msg(e) {
    if (!e) return '';
    if (e.code === 'network') return 'เชื่อมต่อ Google ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่';
    if (e.code === 'bad_response') return 'เซิร์ฟเวอร์ตอบกลับผิดรูปแบบ ตรวจว่าตั้ง URL ใน config.js ถูกต้องและทำให้ใช้งานได้แบบ “ทุกคน” แล้ว';
    return e.message || 'เกิดข้อผิดพลาด';
  }
};
const cloudProof = (pw, email) => hashPw(pw, 'lazynote:v1:' + email);

const Sync = (() => {
  const sk = id => 'lazynote:v1:sync:' + id;
  const blank = () => ({ notes: {}, meta: '', profile: '', files: {}, bad: {}, init: false });
  const st = () => (state.user && Store.get(sk(state.user.id))) || blank();
  const save = s => Store.set(sk(state.user.id), s);
  let status = 'idle', errMsg = '', lastOk = 0, timer = null, tick = null, retry = null, backoff = 0, q = Promise.resolve();
  const enqueue = fn => (q = q.then(fn, fn));
  const metaOf = d => ({ categories: d.categories, recentSearches: d.recentSearches || [] });
  const profOf = () => ({ name: state.user.name, photo: state.user.photo || '' });
  const wire = (n, files) => { const w = JSON.parse(JSON.stringify(n)); (w.attachments || []).forEach(a => { if (files[a.id]) a.driveId = files[a.id]; }); return w; };
  const sigOf = w => { const c = { ...w }; delete c.openedAt; return hash53(JSON.stringify(c)); };

  function setStatus(s, msg) {
    status = s; errMsg = msg || '';
    const chip = $('#sync-chip');
    if (chip) { chip.dataset.s = s; chip.querySelector('span').textContent = label(true); chip.title = label(false); }
    const sn = $('#syncnote span'); if (sn) sn.textContent = label(false);
  }
  function label(short) {
    if (!state.user) return '';
    if (status === 'syncing') return short ? 'กำลังซิงก์…' : 'กำลังซิงก์กับ Google Sheets…';
    if (status === 'offline') return short ? 'ออฟไลน์' : 'ออฟไลน์ ข้อมูลจะซิงก์เมื่อมีอินเทอร์เน็ต';
    if (status === 'error') return short ? 'ซิงก์ไม่สำเร็จ' : 'ซิงก์ไม่สำเร็จ: ' + errMsg + ' (แตะเพื่อลองใหม่)';
    if (status === 'synced') return short ? 'ซิงก์แล้ว' : 'ซิงก์กับ Google Sheets แล้ว ' + fmtTime(lastOk);
    return short ? 'ซิงก์' : 'เชื่อมกับ Google Sheets';
  }
  function pendingCount() {
    if (!state.user || !state.data) return 0;
    const s = st(), d = Store.get(dataKey(state.user.id)); if (!d) return 0;
    const ids = new Set(d.notes.map(n => n.id));
    let c = d.notes.filter(n => s.notes[n.id] !== sigOf(wire(n, s.files))).length + Object.keys(s.notes).filter(id => !ids.has(id)).length;
    if (s.meta !== hash53(JSON.stringify(metaOf(d)))) c++;
    if (s.profile !== hash53(JSON.stringify(profOf()))) c++;
    return c;
  }
  function onAuthLost() {
    if (!state.user) return;
    Store.remove(KEY_TOKEN); wipeLocal(state.user.id); endSession(); go('login');
    toast('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่', { kind: 'err', ms: 6000 });
  }
  function handleErr(e) {
    if (e.code === 'unauthorized') { onAuthLost(); return; }
    if (e.code === 'network') setStatus(navigator.onLine === false ? 'offline' : 'error', Cloud.msg(e));
    else setStatus('error', Cloud.msg(e));
    backoff = Math.min(backoff ? backoff * 3 : 5000, 120000);
    clearTimeout(retry); retry = setTimeout(touch, backoff);
  }

  // ---- send local changes ----
  function flush() {
    return enqueue(async () => {
      if (!CLOUD || !state.user || !Cloud.token()) return;
      if (navigator.onLine === false) { setStatus('offline'); return; }
      const me = state.user.id;
      setStatus('syncing');
      try {
        for (let round = 0; round < 6; round++) {
          if (!state.user || state.user.id !== me) return;
          const s = st(), d = Store.get(dataKey(me)); if (!d) return;
          // 1) upload files that are still only on this device
          for (const n of d.notes) for (const a of (n.attachments || [])) {
            if (s.files[a.id] || s.bad['f:' + a.id]) continue;
            let rec = null; try { rec = await FilesDB.get(a.id); } catch (e) { /* no local copy */ }
            if (!rec || !rec.blob) continue;
            try {
              const r = await Cloud.call('upload', { id: a.id, noteId: n.id, name: a.name, type: a.type, b64: await blobToB64(rec.blob) }, { timeout: 240000 });
              s.files[a.id] = r.driveId; save(s);
            } catch (e) {
              if (e.code === 'too_large' || e.code === 'bad_request' || e.code === 'forbidden') { s.bad['f:' + a.id] = 1; save(s); toast(`อัปโหลด “${a.name}” ขึ้น Drive ไม่ได้: ${e.message}`, { kind: 'err', ms: 6000 }); } else throw e;
            }
          }
          // 2) work out what changed
          const dirty = [], sigs = {}, ids = new Set(d.notes.map(n => n.id));
          d.notes.forEach(n => { if (s.bad['n:' + n.id]) return; const w = wire(n, s.files), g = sigOf(w); if (s.notes[n.id] !== g) { dirty.push(w); sigs[n.id] = g; } });
          const dels = Object.keys(s.notes).filter(id => !ids.has(id));
          const mg = hash53(JSON.stringify(metaOf(d))), pg = hash53(JSON.stringify(profOf()));
          const needMeta = s.meta !== mg, needProf = s.profile !== pg;
          if (!dirty.length && !dels.length && !needMeta && !needProf) break;
          // 3) send in small batches
          const batches = []; for (let i = 0; i < dirty.length; i += 10) batches.push(dirty.slice(i, i + 10));
          if (!batches.length) batches.push([]);
          for (let b = 0; b < batches.length; b++) {
            const body = { notes: batches[b] };
            if (b === 0) { if (dels.length) body.deletes = dels; if (needMeta) body.meta = metaOf(d); if (needProf) body.profile = profOf(); }
            const r = await Cloud.call('push', body, { timeout: 120000 });
            const cur = st();
            (r.saved || []).forEach(id => { if (sigs[id]) cur.notes[id] = sigs[id]; });
            if (b === 0) {
              dels.forEach(id => { delete cur.notes[id]; });
              if (needMeta && !(r.failed || []).some(f => f.id === '_meta')) cur.meta = mg;
              if (needProf && !(r.failed || []).some(f => f.id === '_profile')) cur.profile = pg;
            }
            (r.failed || []).forEach(f => {
              if (f.error === 'too_large' || f.error === 'bad_request' || f.error === 'forbidden') {
                if (f.id && f.id[0] !== '_') cur.bad['n:' + f.id] = 1;
                const nn = d.notes.find(x => x.id === f.id);
                toast(`${nn ? '“' + (nn.title || 'โน้ตไม่มีชื่อ') + '” ' : ''}ซิงก์ขึ้น Sheets ไม่ได้: ${f.message}`, { kind: 'err', ms: 7000 });
              } else throw Object.assign(new Error(f.message || 'push failed'), { code: f.error || 'server' });
            });
            save(cur);
          }
        }
        backoff = 0; lastOk = Date.now(); setStatus('synced');
      } catch (e) { handleErr(e); }
    });
  }
  function touch() { if (!CLOUD || !state.user) return; clearTimeout(timer); timer = setTimeout(flush, 1200); }

  // ---- bring remote changes in ----
  function pull(o = {}) {
    return enqueue(async () => {
      if (!CLOUD || !state.user || !Cloud.token()) return false;
      if (navigator.onLine === false) { setStatus('offline'); return false; }
      const me = state.user.id;
      if (!o.force && ed.active && ed.dirty) return false;
      if (!o.quiet) setStatus('syncing');
      let r;
      try { r = await Cloud.call('pull', {}, { timeout: 120000 }); } catch (e) { handleErr(e); return false; }
      if (!state.user || state.user.id !== me) return false;
      const s = st(), first = !s.init;
      let changed = false;
      const remote = (r.notes || []).filter(n => n && ID_RE.test(String(n.id))).map(n => {
        n.attachments = (Array.isArray(n.attachments) ? n.attachments : []).filter(a => a && ID_RE.test(String(a.id)));
        n.attachments.forEach(a => { if (a.driveId) s.files[a.id] = a.driveId; delete a.driveId; });
        n.tags = Array.isArray(n.tags) ? n.tags : [];
        return n;
      });
      mutate(d => {
        const local = new Map(d.notes.map(n => [n.id, n])), rmap = new Map(remote.map(n => [n.id, n]));
        remote.forEach(rn => {
          const ln = local.get(rn.id), rsig = sigOf(wire(rn, s.files));
          if (!ln) { if (s.notes[rn.id] && !first) return; d.notes.push(rn); s.notes[rn.id] = rsig; changed = true; return; }
          const lsig = sigOf(wire(ln, s.files));
          if (lsig === rsig) { s.notes[rn.id] = rsig; return; }
          const localClean = s.notes[rn.id] === lsig;
          if (localClean || (rn.updatedAt || 0) > (ln.updatedAt || 0)) {
            rn.openedAt = Math.max(rn.openedAt || 0, ln.openedAt || 0) || rn.openedAt;
            d.notes[d.notes.indexOf(ln)] = rn; s.notes[rn.id] = rsig; changed = true;
          }
        });
        const suspicious = remote.length === 0 && Object.keys(s.notes).length > 0;
        if (suspicious) { s.notes = {}; }
        else {
          d.notes = d.notes.filter(n => {
            if (rmap.has(n.id)) return true;
            if (s.notes[n.id] && sigOf(wire(n, s.files)) === s.notes[n.id]) { (n.attachments || []).forEach(a => { FilesDB.del(a.id); delete s.files[a.id]; }); delete s.notes[n.id]; changed = true; return false; }
            return true;
          });
        }
        if (r.meta && Array.isArray(r.meta.categories) && r.meta.categories.length) {
          const lm = hash53(JSON.stringify(metaOf(d))), rm = { categories: r.meta.categories, recentSearches: Array.isArray(r.meta.recentSearches) ? r.meta.recentSearches : [] };
          const rg = hash53(JSON.stringify(rm));
          if (lm === rg) s.meta = rg;
          else if (first || s.meta === lm) { d.categories = rm.categories; d.recentSearches = rm.recentSearches; s.meta = rg; changed = true; }
        }
      }, { quiet: true });
      if (r.user) {
        const lp = hash53(JSON.stringify(profOf())), ru = { name: String(r.user.name || state.user.name).slice(0, 40), photo: safePhoto(r.user.photo) }, rg = hash53(JSON.stringify(ru));
        if (lp === rg) s.profile = rg;
        else if (first || s.profile === lp) {
          state.user.name = ru.name; state.user.photo = ru.photo; s.profile = rg; changed = true;
          const users = getUsers(), cu = users.find(x => x.id === me); if (cu) { cu.name = ru.name; cu.photo = ru.photo; Store.set(KEY_USERS, users); }
        }
      }
      s.init = true; save(s);
      lastOk = Date.now(); if (status !== 'error') setStatus('synced');
      if (changed && !o.silent && !ed.active && !modalEl && !/^(input|textarea|select)$/i.test((document.activeElement || {}).tagName || '')) render();
      touch();
      return changed;
    });
  }

  function start(o = {}) {
    if (!CLOUD || !state.user) return;
    clearInterval(tick);
    if (!o.noPull) pull().then(touch);
    tick = setInterval(() => { if (document.visibilityState === 'visible') pull({ quiet: true }); }, 45000);
  }
  function stop() { clearInterval(tick); clearTimeout(timer); clearTimeout(retry); tick = timer = retry = null; status = 'idle'; backoff = 0; }
  return { touch, flush, pull, start, stop, pendingCount, label, get status() { return status; }, setStatus, get lastOk() { return lastOk; } };
})();
function wipeLocal(id) {
  Store.remove(dataKey(id)); Store.remove('lazynote:v1:sync:' + id);
  FilesDB.clearUser(id);
}
window.addEventListener('online', () => { if (CLOUD && state.user) { Sync.pull({ quiet: true }); Sync.touch(); } });
window.addEventListener('offline', () => { if (CLOUD && state.user) Sync.setStatus('offline'); });
document.addEventListener('visibilitychange', () => { if (CLOUD && state.user && document.visibilityState === 'visible') Sync.pull({ quiet: true }); });

/* ---------- boot ---------- */
function boot() {
  applyTheme();
  const sid = Store.get(KEY_SESSION); let u = sid ? getUsers().find(x => x.id === sid) : null;
  if (u && CLOUD && !Cloud.token()) u = null;
  if (u) { state.user = { id: u.id, name: u.name, email: u.email, photo: safePhoto(u.photo) }; loadData(); } else { state.user = null; state.data = null; }
  render();
  if (CLOUD && state.user) Sync.start();
}
['dragover', 'drop'].forEach(ev => window.addEventListener(ev, e => { if (hasFiles(e)) e.preventDefault(); }));
boot();
setInterval(checkReminders, 20000);
setTimeout(checkReminders, 1200);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkReminders(); });
})();
