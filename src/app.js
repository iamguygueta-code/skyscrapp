/* ===== App ===== */
const $ = id => document.getElementById(id);
if (window.SKY_WEB) document.documentElement.classList.add('web'), document.addEventListener('DOMContentLoaded', () => document.body.classList.add('web'));
function webDownload(filename, data) { const u = URL.createObjectURL(new Blob([data], { type: filename.endsWith('.ics') ? 'text/calendar' : 'application/octet-stream' })); const a = document.createElement('a'); a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FIN = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
function G(s, p = S.p?.pron || 'n') {
  s = String(s ?? '');
  if (window.SKY_EN) return s;
  if (p === 'n') return s;
  s = s.replace(/את\/ה/g, p === 'f' ? 'את' : 'אתה');
  const IRR = { 'כתוב/י': ['כתוב', 'כתבי'], 'תעבור/י': ['תעבור', 'תעברי'], 'ונהנה/ית': ['ונהנה', 'ונהנית'], 'עבורו/ה': ['עבורו', 'עבורה'], 'הצע/י': ['הצע', 'הציעי'], 'הוסף/י': ['הוסף', 'הוסיפי'], 'התאם/י': ['התאם', 'התאימי'], 'הזכר/י': ['הזכר', 'היזכרי'], 'תכלול/י': ['תכלול', 'תכללי'], 'החזר/י': ['החזר', 'החזירי'], 'הזן/י': ['הזן', 'הזיני'] };
  for (const k in IRR) s = s.split(k).join(IRR[k][p === 'f' ? 1 : 0]);
  return s.replace(/([א-ת]+)\/(ית|ת|ה|י)(?![א-ת])/g, (m, w, suf) => {
    if (p === 'm') return w;
    if (suf === 'י' && w.endsWith('ה')) return w.slice(0, -1) + 'י';
    const last = w.slice(-1); return (FIN[last] ? w.slice(0, -1) + FIN[last] : w) + suf;
  });
}
const styleOf = s => (S.p?.pron === 'f' ? s.styleF : s.style) || s.style;
const sym = g => g.length === 1 ? g + '︎' : g;
const sgn = i => SIGNS[i];
const fmtDeg = d => `${Math.floor(d)}°${String(Math.floor((d % 1) * 60)).padStart(2, '0')}′`;
const LS_KEY = window.SKY_EN ? 'skyscrapp-en-v1' : 'skyscrapp-v1';
const GLYPH_FONT = `'Segoe UI Symbol','Noto Sans Symbols 2','Apple Symbols','DejaVu Sans',sans-serif`;

let S = { p: null, num: null, chart: null, dream: null, plan: null, done: [], checkins: [], destiny: '' };
try {
  const raw = localStorage.getItem(LS_KEY) || (window.SKY_EN ? null : localStorage.getItem('kochav-tzafon-v1'));
  if (raw) S = Object.assign(S, JSON.parse(raw));
  else if (window.SKY_EN) { const o = JSON.parse(localStorage.getItem('skyscrapp-v1') || 'null'); if (o && o.p) Object.assign(S, { p: o.p, num: o.num, chart: o.chart }); }
} catch (e) { }
/* language switch (website only) */
function setLang(l) { try { localStorage.setItem('skyscrapp-lang', l); } catch (e) { } location.href = l === 'en' ? '/en/' + location.hash : '/' + location.hash; }
if (window.SKY_WEB && !window.SKY_EN) { try { if (localStorage.getItem('skyscrapp-lang') === 'en' && !/[?&]he\b/.test(location.search)) location.replace('/en/' + location.hash); } catch (e) { } }
const M = () => S.p?.method || 'both';
const useA = () => M() !== 'num', useN = () => M() !== 'astro';
const METHOD_HE = { astro: 'אסטרולוגיה', num: 'נומרולוגיה', both: 'אסטרולוגיה ונומרולוגיה' };

/* ---------- storage (db per-viewer, localStorage fallback) ---------- */
let ref = null, saving = Promise.resolve(), saveT = null;
function save() {
  S._at = Date.now();
  try { const { draft, _dwStep, _editing, _prevId, ...keep } = S; localStorage.setItem(LS_KEY, JSON.stringify(keep)); } catch (e) { }
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    if (!ref) return;
    const body = JSON.parse(JSON.stringify(S)); delete body.draft; delete body._dwStep; delete body._editing; delete body._prevId;
    saving = saving.then(() => ref.set({ state: body, at: body._at })).catch(() => { });
  }, 600);
}
(async () => {
  if (typeof claude === 'undefined' || !claude.use) return;
  try {
    const [u, db] = await Promise.all([claude.use('user'), claude.use('db')]);
    if (!u || !db) return;
    const id = await u.id(); if (!id) return;
    ref = db.doc('data/users/' + id + '/state');
    const snap = await Promise.race([ref.get(), new Promise((_, r) => setTimeout(() => r('t'), 10000))]);
    if (snap && snap.exists) {
      const d = snap.data();
      if (d && d.state && (!S.p || (d.at || 0) > (S._at || 0))) { S = Object.assign(S, d.state); fillForm(); route(); }
    } else if (S.p) save();
  } catch (e) { }
})();

/* ---------- wizard ---------- */
function chips(el, arr, name, multi) {
  $(el).innerHTML = arr.map((t, i) => `<label class="chip"><input type="${multi ? 'checkbox' : 'radio'}" name="${name}" value="${i}"><span>${esc(t)}</span></label>`).join('');
}
chips('c-mood', MOODS, 'mood', true);
$('c-mood').addEventListener('change', e => { const on = vals('mood'); if (on.length > 3) { e.target.checked = false; const h = $('moodHint'); if (h) { h.textContent = 'אפשר לבחור עד 3'; setTimeout(() => { h.textContent = ''; }, 2500); } } }); chips('c-money', MONEY, 'money'); chips('c-traits', TRAITS, 'traits', true);
{
  let tzs = []; try { tzs = Intl.supportedValuesOf('timeZone'); } catch (e) { tzs = [...new Set(CITIES.map(c => c[4]))]; }
  $('f-tz').innerHTML = tzs.map(t => `<option ${t === 'Asia/Jerusalem' ? 'selected' : ''}>${t}</option>`).join('');
}
$('f-hours').addEventListener('input', e => $('hoursOut').textContent = e.target.value);
$('f-notime').addEventListener('change', e => { $('f-time').disabled = e.target.checked; if (e.target.checked) $('f-time').value = ''; });
function findCity(v) { v = v.trim().toLowerCase(); return CITIES.find(c => c[0] === v || c[1].toLowerCase() === v); }
function pickCity(c) {
  $('cityMsg').textContent = c ? `${c[1]} · ${c[2].toFixed(2)}, ${c[3].toFixed(2)} · ${c[4]}` : '';
  if (c) { $('f-lat').value = c[2]; $('f-lon').value = c[3]; $('f-tz').value = c[4]; }
}
function cityList(show) {
  const ul = $('cityList'), v = $('f-city').value.trim().toLowerCase();
  const exact = findCity(v);
  const m = !show || !v || exact ? [] : CITIES.filter(c => c[0].includes(v) || c[1].toLowerCase().includes(v)).sort((x, y) => (x[0].startsWith(v) || x[1].toLowerCase().startsWith(v) ? 0 : 1) - (y[0].startsWith(v) || y[1].toLowerCase().startsWith(v) ? 0 : 1)).slice(0, 6);
  ul.innerHTML = m.map((c, i) => `<li role="option"><button type="button" data-ci="${CITIES.indexOf(c)}" tabindex="-1">${esc(c[0])}${c[1] !== c[0] ? `<small>${esc(c[1])}</small>` : ''}</button></li>`).join('');
  ul.hidden = !m.length; $('f-city').setAttribute('aria-expanded', String(!!m.length));
}
$('f-city').addEventListener('input', e => { pickCity(findCity(e.target.value)); cityList(true); });
$('f-city').addEventListener('focus', () => cityList(true));
$('f-city').addEventListener('blur', () => setTimeout(() => cityList(false), 180));
$('f-city').addEventListener('keydown', e => {
  const bs = [...$('cityList').querySelectorAll('button')]; if (!bs.length) return;
  const i = bs.findIndex(b => b.classList.contains('on'));
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); bs.forEach(b => b.classList.remove('on')); bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].classList.add('on'); }
  else if (e.key === 'Enter' && i >= 0) { e.preventDefault(); bs[i].click(); }
  else if (e.key === 'Escape') cityList(false);
});
$('cityList').addEventListener('pointerdown', e => e.preventDefault());
$('cityList').addEventListener('click', e => {
  const b = e.target.closest('button[data-ci]'); if (!b) return;
  const c = CITIES[+b.dataset.ci]; $('f-city').value = c[0]; pickCity(c); cityList(false);
});
const moodsOf = p => !p || p.mood == null || p.mood === '' ? [] : Array.isArray(p.mood) ? p.mood : [+p.mood];
const val = n => document.querySelector(`input[name=${n}]:checked`)?.value;
const vals = n => [...document.querySelectorAll(`input[name=${n}]:checked`)].map(i => +i.value);
let wStep = 0;
const wMethod = () => val('method') || 'both';
let wFirst = !S.p, wJump = null;
const wSteps = () => wFirst ? (wMethod() === 'num' ? [0, 1] : [0, 1, 2]) : wMethod() === 'num' ? [0, 1, 3] : [0, 1, 2, 3];
function showStep() {
  const seq = wSteps(); if (!seq.includes(wStep)) wStep = seq[0];
  const pos = seq.indexOf(wStep);
  document.querySelectorAll('.wstep').forEach(f => f.hidden = +f.dataset.s !== wStep);
  [...$('stepper').children].forEach((li, i) => {
    li.hidden = !seq.includes(i); li.className = i === wStep ? 'on' : (seq.indexOf(i) < pos && seq.includes(i) ? 'past' : '');
  });
  $('wBack').hidden = pos === 0;
  $('wNext').textContent = pos === seq.length - 1 ? (wFirst ? 'גלו את היסודות שלי' : 'שמירה') : 'הבא';
  $('nameHint').textContent = wMethod() === 'astro' ? '(לפנייה אישית)' : '(כמו בתעודת הלידה; עברית או אנגלית)';
  $('pfErr').textContent = '';
  renderDig(seq, pos);
}
function renderDig(seq, pos) {
  const lv = seq.length, lh = 34, gy = 74, W = 200, x0 = 30, w = 140;
  const labels = seq.map(i => $('stepper').children[i].textContent);
  let s = `<svg viewBox="0 0 ${W} ${gy + lv * lh + 16}" role="img" aria-label="קומות יסוד: ${pos} מתוך ${lv} נוצקו">`;
  s += `<g fill="none" stroke="rgba(220,235,240,.5)" stroke-width="1.2" stroke-dasharray="4 4" stroke-linecap="round"><path d="M100 6v10"/><path d="M90 16h20v8"/><path d="M82 24h36v${gy - 24}"/><path d="M82 24v${gy - 24}"/></g>`;
  s += `<path d="M4 ${gy} Q100 ${gy - 2} 196 ${gy}" fill="none" stroke="#dfe3e8" stroke-width="1.6" stroke-linecap="round"/>`;
  for (let k = 0; k < lv; k++) {
    const y = gy + 6 + k * lh, done = k < pos, cur = k === pos;
    s += `<rect x="${x0}" y="${y}" width="${w}" height="${lh - 8}" rx="3" fill="${done ? '#2f6f9a' : cur ? 'rgba(220,235,240,.14)' : 'rgba(255,255,255,.04)'}" stroke="${done ? '#8ff0ec' : cur ? '#8ff0ec' : 'rgba(255,255,255,.25)'}" stroke-width="${cur ? 1.8 : 1.1}" ${done || cur ? '' : 'stroke-dasharray="4 3"'}/>`;
    if (cur) for (let h = 0; h < 6; h++) s += `<path d="M${x0 + 8 + h * 22} ${y + lh - 12} l10 -12" stroke="rgba(220,235,240,.6)" stroke-width="1.1" stroke-linecap="round"/>`;
    s += `<text x="${x0 + w - 10}" y="${y + (lh - 8) / 2}" font-size="12" font-family="Rubik,sans-serif" font-weight="700" fill="${done ? '#e6f4ff' : '#cfe6ff'}" text-anchor="end" dominant-baseline="central" style="direction:ltr;unicode-bidi:plaintext">−${k + 1}</text>`;
    s += `<text x="${x0 + 10}" y="${y + (lh - 8) / 2}" font-size="12" fill="${done ? '#ffffff' : '#a6b4bd'}" text-anchor="start" dominant-baseline="central" direction="rtl">${done ? '✓' : ''}</text>`;
  }
  s += '</svg>';
  const msg = pos === 0 ? G('מתחילים לחפור') : pos >= lv ? G('היסודות מוכנים') : G(`${pos} מתוך ${lv} קומות יסוד נוצקו. עכשיו: ${labels[pos]}`);
  $('dig').innerHTML = s + `<p>${esc(msg)}</p>`;
}
document.querySelectorAll('input[name=method]').forEach(r => r.addEventListener('change', showStep));
function checkStep(s) {
  if (s === 1) {
    if (!/[A-Za-zא-ת]/.test($('f-name').value)) return wMethod() === 'astro' ? 'איך לקרוא לך? כתוב/י שם.' : 'צריך שם מלא, באותיות עבריות או אנגליות.';
    if (!$('f-date').value) return 'חסר תאריך לידה.';
  }
  if (s === 2) {
    const t = !$('f-notime').checked && $('f-time').value;
    if (t && (isNaN(parseFloat($('f-lat').value)) || isNaN(parseFloat($('f-lon').value)))) return 'כדי לחשב אופק ובתים צריך מקום לידה: בחר/י עיר מהרשימה או הזן/י קואורדינטות.';
    if (!$('f-notime').checked && !$('f-time').value) return 'הזן/י שעת לידה, או סמן/י שאינך יודע/ת.';
  }
  return '';
}
$('wNext').addEventListener('click', () => {
  const p = val('pron') || 'n', e = checkStep(wStep);
  if (e) { $('pfErr').textContent = G(e, p); return; }
  const seq = wSteps(), pos = seq.indexOf(wStep);
  if (pos < seq.length - 1) { wStep = seq[pos + 1]; showStep(); $('v-profile').scrollIntoView({ block: 'start' }); return; }
  finishProfile();
});
$('wBack').addEventListener('click', () => { const seq = wSteps(); wStep = seq[Math.max(0, seq.indexOf(wStep) - 1)]; showStep(); });
$('pf').addEventListener('submit', e => e.preventDefault());
function fillForm() {
  const p = S.p; if (!p) { showStep(); return; }
  const setR = (n, v) => document.querySelectorAll(`input[name=${n}]`).forEach(i => i.checked = Array.isArray(v) ? v.includes(+i.value) : String(i.value) === String(v));
  setR('method', p.method || 'both'); setR('pron', p.pron || 'n');
  $('f-name').value = p.name || ''; $('f-date').value = p.date || '';
  $('f-time').value = p.time || ''; $('f-notime').checked = !p.time && p.method !== 'num'; $('f-time').disabled = $('f-notime').checked;
  $('f-city').value = p.city || ''; $('f-lat').value = p.lat ?? ''; $('f-lon').value = p.lon ?? ''; if (p.tz) $('f-tz').value = p.tz;
  $('f-hours').value = p.hours || 4; $('hoursOut').textContent = p.hours || 4; $('f-ctx').value = p.ctx || '';
  setR('mood', moodsOf(p)); setR('money', p.money); setR('traits', p.traits || []);
  $('cityMsg').textContent = p.city ? `${(+p.lat).toFixed(2)}, ${(+p.lon).toFixed(2)} · ${p.tz}` : '';
  wStep = 0; showStep();
}
function finishProfile() {
  const method = wMethod(), lat = parseFloat($('f-lat').value), lon = parseFloat($('f-lon').value);
  const time = method === 'num' || $('f-notime').checked ? '' : $('f-time').value;
  const prevKey = S.p ? [S.p.name, S.p.date, S.p.time, S.p.method].join('|') : '';
  S.p = { method, pron: val('pron') || 'n', name: $('f-name').value.trim(), date: $('f-date').value, time, city: $('f-city').value.trim(), lat: isNaN(lat) ? 31.778 : lat, lon: isNaN(lon) ? 35.235 : lon, tz: $('f-tz').value || 'Asia/Jerusalem', mood: vals('mood').slice(0, 3), money: vals('money')[0], hours: +$('f-hours').value, traits: vals('traits'), ctx: $('f-ctx').value.trim() };
  compute();
  if (prevKey !== [S.p.name, S.p.date, S.p.time, S.p.method].join('|')) S.destiny = '';
  save();
  document.body.classList.remove('onb');
  if (wFirst) { buildingMoment(showReveal); return; }
  location.hash = 'map';
}
function showReveal() {
  const n = S.num, B = S.chart.bodies, items = [];
  if (useA()) items.push({ q: 'sun', k: 'מזל השמש', big: `<span style="font-family:${GLYPH_FONT}">${sym(sgn(B.sun.sign).g)}</span>`, t: 'שמש ב' + sgn(B.sun.sign).he, d: styleOf(sgn(B.sun.sign)) });
  if (useN()) items.push({ q: 'num:life', k: 'שביל גורל', big: n.life.v, t: NUM[n.life.v].t, d: NUM[n.life.v].e });
  if (useN() && !useA()) items.push({ q: 'num:year', k: 'שנה אישית ' + n.year, big: n.personalYear, t: PYEAR[n.personalYear].split(':')[0], d: PYEAR[n.personalYear].split(':').slice(1).join(':').trim() });
  $('pf').hidden = true; $('stepper').hidden = true;
  $('reveal').innerHTML = `<span class="k">${G('היסוד הראשון נוצק')}</span><h2>${G('נעים להכיר, ' + esc(S.p.name.split(/\s+/)[0]))}</h2>
    <p class="note rvhint">${G('לחיצה על סימן השאלה מסבירה מה כל דבר אומר.')}</p><div class="rv">${items.map(x => `<div class="rvc">${qBtn(x.q)}<span>${x.k}</span><div class="big">${x.big}</div><b>${esc(G(x.t))}</b><p>${esc(G(x.d))}</p></div>`).join('')}</div>
    <p class="why">${G('עכשיו את/ה יודע/ת על מה החלום שלך יכול להישען:')} <b>${esc(G([useA() ? 'השמש שלך ב' + sgn(B.sun.sign).he : '', useN() ? NUM[n.life.v].s : ''].filter(Boolean).join(', וגם ')))}</b>. ${G('בוא/י נבנה אותו.')}</p>
    <div class="actions"><a href="#dream"><button type="button">לבנות את החלום</button></a><a href="#map"><button type="button" class="ghost">למפה המלאה</button></a></div>`;
  $('reveal').hidden = false; renderDig([0, 1], 2); document.body.classList.add('nightmode'); document.body.classList.remove('lightmode'); window.scrollTo(0, 0);
}

/* ---------- compute ---------- */
function compute() {
  const p = S.p; const [y, m, d] = p.date.split('-').map(Number);
  const [h, mi] = p.time ? p.time.split(':').map(Number) : [12, 0];
  S.num = fullNumerology(p.name, y, m, d);
  S.chart = natalChart({ y, mo: m, d, h, mi, hasTime: !!p.time, tz: p.tz, lat: p.lat, lon: p.lon });
}

/* ---------- pictures ---------- */
function wheel(c) {
  const B = c.bodies, base = c.hasTime ? B.asc.lon : 0, cx = 300, cy = 300;
  const P = (r, L) => { const a = (180 + L - base) * Math.PI / 180; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
  const elFill = { 'אש': '#14324a', 'אדמה': '#102a3e', 'אוויר': '#133048', 'מים': '#0e2538' };
  let s = `<svg viewBox="0 0 600 600" role="img" aria-label="מפת הלידה"><circle cx="300" cy="300" r="292" fill="#0b1626"/>`;
  for (let i = 0; i < 12; i++) {
    const [x1, y1] = P(292, i * 30), [x2, y2] = P(292, i * 30 + 30), [x3, y3] = P(236, i * 30 + 30), [x4, y4] = P(236, i * 30);
    s += `<path d="M${x1},${y1} A292,292 0 0 0 ${x2},${y2} L${x3},${y3} A236,236 0 0 1 ${x4},${y4}Z" fill="${elFill[SIGNS[i].el]}" stroke="rgba(200,212,255,.28)" stroke-width="1"/>`;
    const [gx, gy] = P(264, i * 30 + 15);
    s += `<text x="${gx}" y="${gy}" font-size="26" fill="#e6f4ff" text-anchor="middle" dominant-baseline="central" font-family="${GLYPH_FONT}">${sym(SIGNS[i].g)}</text>`;
    if (c.hasTime) { const hn = ((i - Math.floor(base / 30) + 12) % 12) + 1; const [hx, hy] = P(223, i * 30 + 15); s += `<text x="${hx}" y="${hy}" font-size="13" fill="#8fa0ab" text-anchor="middle" dominant-baseline="central">${hn}</text>`; }
  }
  s += `<circle cx="300" cy="300" r="236" fill="#08101d" stroke="rgba(220,235,240,.3)"/><circle cx="300" cy="300" r="150" fill="#0b1626" stroke="rgba(220,235,240,.3)"/>`;
  const pl = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'];
  for (const a of c.aspects) {
    if (a.k === 'conj' || !(pl.includes(a.a) || a.a === 'asc') || !(pl.includes(a.b) || ['asc', 'mc'].includes(a.b))) continue;
    const [x1, y1] = P(150, B[a.a].lon), [x2, y2] = P(150, B[a.b].lon);
    const harm = a.k === 'tri' || a.k === 'sext';
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${harm ? '#cfe6ff' : '#d08bff'}" stroke-width="${a.orb < 2 ? 2 : 1.2}" ${harm ? '' : 'stroke-dasharray="6 4"'} opacity=".8"/>`;
  }
  if (c.hasTime) {
    for (const [k, col] of [['asc', '#c9d3ff'], ['mc', '#ffffff']]) {
      const [x2, y2] = P(298, B[k].lon), [x3, y3] = P(150, B[k].lon + 180);
      s += `<line x1="${x3}" y1="${y3}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="2.4" ${k === 'mc' ? 'stroke-dasharray="5 4"' : ''}/>`;
    }
  }
  const list = pl.concat(['node', 'lilith']).map(k => ({ k, lon: B[k].lon, d: (B[k].lon - base + 360) % 360 })).sort((a, b) => a.d - b.d);
  for (let i = 1; i < list.length; i++) if (list[i].d - list[i - 1].d < 10) list[i].d = list[i - 1].d + 10;
  for (const o of list) {
    const L = o.d + base;
    const [tx1, ty1] = P(236, o.lon), [tx2, ty2] = P(225, o.lon), [gx, gy] = P(196, L), [dx, dy] = P(171, L);
    s += `<line x1="${tx1}" y1="${ty1}" x2="${tx2}" y2="${ty2}" stroke="#e6f4ff" stroke-width="2"/>`;
    s += `<text x="${gx}" y="${gy}" class="pg" font-size="24" fill="${o.k === 'sun' || o.k === 'moon' ? '#e6f4ff' : '#ffffff'}" text-anchor="middle" dominant-baseline="central" font-family="${GLYPH_FONT}">${sym(BODIES[o.k].g)}</text>`;
    s += `<text x="${dx}" y="${dy}" font-size="13" fill="#a6b4bd" text-anchor="middle" dominant-baseline="central">${Math.floor(B[o.k].deg)}°${B[o.k].retro ? 'R' : ''}</text>`;
  }
  if (c.hasTime) {
    const [ax, ay] = P(311, B.asc.lon), [mx, my] = P(310, B.mc.lon);
    s += `<text x="${Math.min(586, Math.max(14, ax))}" y="${ay}" font-size="15" fill="#c9d3ff" text-anchor="middle" dominant-baseline="central" font-weight="700">AC</text>`;
    s += `<text x="${Math.min(586, Math.max(14, mx))}" y="${Math.max(12, Math.min(588, my))}" font-size="15" fill="#ffffff" text-anchor="middle" dominant-baseline="central" font-weight="700">MC</text>`;
  }
  return s + `<circle cx="300" cy="300" r="4" fill="#ffffff"/></svg>`;
}
function towerSVG(total, done) {
  const fh = 22, W = 120, top = 46, H = top + total * fh + 26;
  let s = `<svg viewBox="0 0 180 ${H}" role="img" aria-label="${done} מתוך ${total} קומות נבנו">`;
  s += `<line x1="90" y1="6" x2="90" y2="30" stroke="#8ff0ec" stroke-width="3" stroke-linecap="round"/><circle cx="90" cy="6" r="4" fill="${done === total && total ? '#8ff0ec' : 'rgba(220,235,240,.5)'}"/>`;
  s += `<path d="M66 30h48v${top - 30}h-48z" fill="#2f6f9a"/>`;
  for (let f = 0; f < total; f++) {
    const y = top + (total - 1 - f) * fh, lit = f < done;
    s += `<rect x="30" y="${y}" width="${W}" height="${fh - 2}" rx="3" fill="${lit ? '#2f6f9a' : 'rgba(255,255,255,.05)'}" stroke="rgba(220,235,240,.45)"/>`;
    for (let w = 0; w < 5; w++) s += `<rect class="lit" x="${40 + w * 21}" y="${y + 6}" width="12" height="${fh - 14}" rx="1.5" fill="${lit ? 'rgba(220,235,240,.5)' : '#e9f2fe'}"/>`;
  }
  s += `<rect x="16" y="${top + total * fh}" width="148" height="6" rx="3" fill="#cfe6ff"/></svg>`;
  return s;
}

/* ---------- map view ---------- */
function signLine(k) { const b = S.chart.bodies[k]; return `${sgn(b.sign).he} ${fmtDeg(b.deg)}${b.retro ? ' <span class="pill">נסיגה</span>' : ''}${b.house ? ` <span class="pill">בית ${b.house}</span>` : ''}`; }
function destinyCards() {
  const n = S.num, B = S.chart.bodies, lp = NUM[n.life.v], sg = k => sgn(B[k].sign);
  const gl = k => `<span style="font-family:${GLYPH_FONT}">${sym(sg(k).g)}</span>`;
  const C = {
    life: { k: 'המהות', big: n.life.v, title: `שביל גורל ${n.life.v}: ${lp.t}`, text: lp.e },
    expr: { k: 'הכישרון', big: n.expression.v, title: `ביטוי ${n.expression.v}: ${NUM[n.expression.v].t}`, text: NUM[n.expression.v].s },
    soul: { k: 'מה הלב רוצה', big: n.soul.v, title: `דחף הנשמה ${n.soul.v}`, text: NUM[n.soul.v].e },
    year: { k: 'עכשיו', big: n.personalYear, title: `שנה אישית ${n.personalYear}`, text: PYEAR[n.personalYear].split(':').slice(1).join(':').trim() || PYEAR[n.personalYear] },
    sun: { k: 'המהות', big: gl('sun'), title: `שמש ב${sg('sun').he}`, text: styleOf(sg('sun')) },
    node: { k: 'הכיוון', big: gl('node'), title: `צומת צפוני ב${sg('node').he}`, text: sg('node').growth },
    mc: B.mc ? { k: 'השליחות', big: gl('mc'), title: `אמצע השמיים ב${sg('mc').he}`, text: sg('mc').calling } : { k: 'השליחות', big: gl('sun'), title: `תחומים לשמש ב${sg('sun').he}`, text: sg('sun').calling },
    sat: { k: 'האתגר', big: gl('saturn'), title: `שבתאי ב${sg('saturn').he}`, text: sg('saturn').growth }
  };
  const pick = { both: ['life', 'node', 'sat', 'year'], astro: ['sun', 'node', 'mc', 'sat'], num: ['life', 'expr', 'soul', 'year'] }[M()];
  return pick.map(x => ({ ...C[x], id: x, title: G(C[x].title), text: G(C[x].text) }));
}
function aspectExplain(i) {
  const a = S.chart && S.chart.aspects[i]; if (!a) return null;
  const X = ASP_X[a.k], A = BODIES[a.a], Bb = BODIES[a.b];
  const tight = a.orb < 2 ? 'הדוק מאוד, ולכן מורגש חזק' : a.orb < 4 ? 'מורגש היטב' : 'עדין יותר, ומורגש ברקע';
  return { h: G(`${A.he} ${X.prep}${Bb.he}`), what: G(`${ASP_HE[a.k][0]} (${X.deg}): ${X.what}`),
    you: G(`אצלך יש ${X.rel} בין ${BKW[a.a]} לבין ${BKW[a.b]}. ${PAIR_X[a.a + '|' + a.b] || PAIR_X[a.b + '|' + a.a] || ''} ${X.more} האורב, כלומר הסטייה מהזווית המדויקת, הוא ${a.orb.toFixed(1)}°: ההיבט ${tight}.`),
    dream: G(X.dream) };
}
function infoExplain(id) {
  if (id === 'about:astro') return { h: 'מה זו אסטרולוגיה?', what: 'שיטה עתיקה שקוראת את מיקום השמש, הירח וכוכבי הלכת ברגע שנולדת. התמונה הזו נקראת מפת לידה.', you: G('כל כוכב מייצג תחום בחיים, כמו רגש, אהבה או פעולה, והמזל שבו הוא עומד מתאר את הסגנון שבו התחום הזה פועל אצלך. כדי לחשב את המפה צריך תאריך לידה, ואם אפשר גם שעה ומקום.'), dream: G('המפה מראה מה מניע אותך ועל אילו כוחות טבעיים אפשר להישען, ולפיה נבנים הצעדים.') };
  if (id === 'about:num') return { h: 'מה זו נומרולוגיה?', what: 'שיטה שמתרגמת את השם ואת תאריך הלידה למספרים. לכל מספר מ־1 עד 9 יש משמעות משלו, ויש גם מספרי מאסטר: 11, 22 ו־33.', you: G('המספר המרכזי הוא שביל הגורל, שמחושב מתאריך הלידה ומתאר את הדרך שלך. מהשם המלא מחשבים עוד מספרים, כמו מספר הביטוי ודחף הנשמה.'), dream: G('המספרים מראים באיזו דרך ובאיזה קצב החלום הכי טבעי לך, ודרך השנה והיום האישיים, גם מתי.') };
  if (id === 'sun' && S.chart) { const s = sgn(S.chart.bodies.sun.sign);
    return { h: 'שמש ב' + s.he, what: 'מזל השמש הוא המזל שבו עמדה השמש ביום שנולדת, מה שרוב האנשים מכירים בתור "המזל שלי". הוא מתאר את הזהות והחיוניות.', you: G(`השמש שלך ב${s.he}, מזל ${s.el}, ולכן את/ה נוטה להיות ${styleOf(s)}.`), dream: G('כיוון לצמיחה: ' + s.growth + '.') }; }
  if (id.startsWith('num:') && S.num) {
    const k = id.slice(4), K = NUMKIND[k], n = S.num; if (!K) return null;
    if (k === 'year') { const v = n.personalYear, [t, ...rest] = PYEAR[v].split(':'); return { h: `שנה אישית ${v}: ${t}`, what: K[1], you: G(rest.join(':').trim() + '.'), dream: G('כדאי לתזמן את הצעדים הגדולים של החלום לפי האנרגיה של השנה הזו.') }; }
    const v = n[k].v, N = NUM[v];
    return { h: G(`${K[0]} ${v}: ${N.t}`), what: K[1], you: G(`${v} מייצג ${N.e}. הכוח: ${N.s}. האתגר: ${N.c}.${[11, 22, 33].includes(+v) ? ' זה מספר מאסטר, שנחשב עוצמתי במיוחד.' : ''}`), dream: G(N.p + '.') };
  }
  return null;
}
const qBtn = id => `<button type="button" class="qb" data-pk="${id}" aria-expanded="false" aria-haspopup="dialog" aria-label="מה זה אומר?">?</button>`;
function pillarExplain(id) {
  if (String(id).startsWith('asp:')) return aspectExplain(+id.slice(4));
  { const I = infoExplain(String(id)); if (I) return I; }
  const n = S.num, B = S.chart.bodies, sg = k => sgn(B[k].sign), hs = k => B[k] && B[k].house ? ` בבית ${B[k].house}, כלומר בתחום ${HOUSES[B[k].house]}.` : '';
  const N = v => NUM[v];
  const E = {
    life: { h: `שביל גורל ${n.life.v}: ${N(n.life.v).t}`, what: 'שביל הגורל מחושב מתאריך הלידה המלא. זה המספר המרכזי בנומרולוגיה, והוא מתאר את הדרך שהחיים מזמינים אותך ללכת בה.',
      you: `אצלך: ${N(n.life.v).e}. הכוח שלך הוא ${N(n.life.v).s}, והאתגר הוא ${N(n.life.v).c}.`, dream: N(n.life.v).p + '.' },
    expr: { h: `מספר ביטוי ${n.expression.v}: ${N(n.expression.v).t}`, what: 'מספר הביטוי מחושב מכל האותיות של השם המלא, והוא מתאר את הכישרונות והכלים שבאת איתם.',
      you: `אצלך: ${N(n.expression.v).s}. הנטייה הכללית: ${N(n.expression.v).e}.`, dream: 'בצעדים הקשים, הישען/י על הכישרון הזה.' },
    soul: { h: `דחף הנשמה ${n.soul.v}: ${N(n.soul.v).t}`, what: 'דחף הנשמה מחושב מאותיות הקול שבשם, והוא מתאר מה הלב שלך באמת רוצה, גם כשלא אומרים את זה בקול.',
      you: `אצלך: ${N(n.soul.v).e}.`, dream: 'חלום שמזין את הצורך הזה יחזיק אותך לאורך זמן.' },
    year: { h: `שנה אישית ${n.personalYear}`, what: 'השנה האישית מחושבת מיום וחודש הלידה יחד עם השנה הנוכחית. היא חלק ממחזור של 9 שנים, ומתארת את האנרגיה של התקופה.',
      you: `ב-${n.year}: ${PYEAR[n.personalYear]}. החודש הזה הוא חודש אישי ${n.personalMonth}, ובשנה הבאה תעבור/י לשנה אישית ${n.nextYear}.`, dream: 'כדאי לבחור צעדים שמתאימים לאופי של השנה, ולא להילחם בו.' },
    sun: { h: `שמש ב${sg('sun').he}`, what: 'השמש במפת הלידה מייצגת את הזהות והחיוניות שלך: מה שנותן לך אנרגיה וכיוון.',
      you: `במזל ${sg('sun').he} הסגנון שלך ${sg('sun').style}.${hs('sun')} תחומים שמתאימים לך: ${sg('sun').calling}.`, dream: 'צעדים שמתאימים לסגנון הזה ייתנו לך אנרגיה, ולא ירוקנו אותה.' },
    node: { h: `צומת צפוני ב${sg('node').he}`, what: 'הצומת הצפוני הוא נקודה על מסלול הירח, ובאסטרולוגיה הוא מסמן את כיוון הצמיחה: מה שבאת ללמוד בחיים האלה. זה לא תמיד נוח, אבל שם נמצאת ההתפתחות.',
      you: `במזל ${sg('node').he} הכיוון שלך הוא ${sg('node').growth}.${hs('node')} מולו, הצומת הדרומי ב${sg('snode').he} מסמן את מה שמוכר וקל לך, הסגנון ה${sg('snode').style}. משם יוצאים לדרך, אבל לא נשארים שם.`, dream: 'צעדים שמזיזים אותך לכיוון הזה ירגישו פחות נוחים, אבל הם אלה שיקדמו אותך הכי הרבה.' },
    mc: B.mc ? { h: `אמצע השמיים ב${sg('mc').he}`, what: 'אמצע השמיים (MC) הוא הנקודה הגבוהה במפה. הוא מסמן קריירה, שליחות, ואיך תרצה/י שיכירו אותך בעולם.',
      you: `במזל ${sg('mc').he}: תחומים כמו ${sg('mc').calling}.`, dream: 'התחומים האלה הם רמז לכיוון המקצועי שיכול לשרת את החלום שלך.' }
      : { h: `תחומים לשמש ב${sg('sun').he}`, what: 'בלי שעת לידה אי אפשר לחשב את אמצע השמיים, אז הכיוון המקצועי נגזר כאן מהשמש.', you: `תחומים כמו ${sg('sun').calling}.`, dream: 'כדי לקבל את התמונה המלאה, אפשר להוסיף שעת לידה בפרופיל.' },
    sat: { h: `שבתאי ב${sg('saturn').he}`, what: 'שבתאי הוא המורה הקפדן של המפה. הוא מראה איפה נדרשים סבלנות, משמעת ואחריות. הקושי שבו בונה בסוף יציבות אמיתית.',
      you: `במזל ${sg('saturn').he} השיעור שלך הוא ${sg('saturn').growth}.${hs('saturn')}`, dream: 'שגרה קבועה וצעדים קטנים ועקביים יעבדו כאן טוב יותר מקפיצות גדולות.' }
  }[id];
  return E ? { h: G(E.h), what: G(E.what), you: G(E.you), dream: G(E.dream) } : null;
}
let popFor = null;
function openPop(btn) {
  const id = btn.dataset.pk, E = pillarExplain(id), pop = $('pop'); if (!E) return;
  if (popFor === btn && !pop.hidden) { closePop(); return; }
  if (popFor) popFor.setAttribute('aria-expanded', 'false');
  popFor = btn; btn.setAttribute('aria-expanded', 'true');
  $('popBody').innerHTML = `<h3>${esc(E.h)}</h3><p class="why">${esc(E.what)}</p><p>${esc(E.you)}</p><p class="pdream"><b>${G('בדרך לחלום:')}</b> ${esc(E.dream)}</p>`;
  pop.hidden = false;
  if (window.innerWidth > 600) {
    const r = btn.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
    let left = Math.min(Math.max(12, r.left + r.width / 2 - pw / 2), window.innerWidth - pw - 12);
    let top = r.bottom + 10; if (top + ph > window.innerHeight - 12) top = Math.max(12, r.top - ph - 10);
    pop.style.left = left + 'px'; pop.style.top = top + 'px'; pop.style.bottom = 'auto'; pop.style.right = 'auto';
  } else { pop.style.left = '12px'; pop.style.right = '12px'; pop.style.bottom = '12px'; pop.style.top = 'auto'; }
  $('popX').focus();
}
function closePop() { const pop = $('pop'); if (pop.hidden) return; pop.hidden = true; if (popFor) { popFor.setAttribute('aria-expanded', 'false'); popFor.focus(); } popFor = null; }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pk]'); if (b) { e.preventDefault(); openPop(b); return; }
  if (!$('pop').hidden && !e.target.closest('#pop')) closePop();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closePop(); });
$('popX').addEventListener('click', e => { e.stopPropagation(); closePop(); });
window.addEventListener('resize', closePop);
window.addEventListener('hashchange', closePop);
function destinyText() {
  const n = S.num, B = S.chart.bodies, lp = NUM[n.life.v], parts = [];
  if (useN()) parts.push(`שביל הגורל ${n.life.v}, ${lp.t}: הדרך שלך עוברת דרך ${lp.e}. ${lp.p}.`);
  if (useN()) parts.push(`מספר הביטוי ${n.expression.v} מוסיף כישרון של ${NUM[n.expression.v].s}, ודחף הנשמה ${n.soul.v} מבקש ${NUM[n.soul.v].e}.`);
  if (useA()) {
    parts.push(`השמש ב${sgn(B.sun.sign).he} נותנת לך סגנון ${sgn(B.sun.sign).style}; זה הדלק שלך.`);
    parts.push(`הצומת הצפוני ב${sgn(B.node.sign).he}${B.node.house ? ` (בית ${B.node.house}, ${HOUSES[B.node.house]})` : ''}: כיוון הצמיחה הוא ${sgn(B.node.sign).growth}.`);
    parts.push(B.mc ? `אמצע השמיים ב${sgn(B.mc.sign).he} מצביע על שליחות בתחומים כמו ${sgn(B.mc.sign).calling}.` : `השמש מרמזת על תחומים כמו ${sgn(B.sun.sign).calling}.`);
    parts.push(`שבתאי ב${sgn(B.saturn.sign).he} מראה איפה תצטרך/י משמעת: ${sgn(B.saturn.sign).growth}.`);
  }
  if (useN()) parts.push(`ב-${n.year} את/ה בשנה אישית ${n.personalYear}: ${PYEAR[n.personalYear]}.`);
  if (useN() && n.missing.length) parts.push(`מה שכדאי לתרגל בדרך: ${n.missing.slice(0, 3).map(x => WEAK[x]).join(', ')}.`);
  return G(parts.join('\n'));
}
function dcardsHTML(cs) { return cs.map(c => `<article class="dc"><span class="k">${esc(c.k || '')}</span><div class="big">${c.big ?? ''}</div><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p>${c.id ? `<button type="button" class="pkbtn" data-pk="${c.id}" aria-haspopup="dialog" aria-expanded="false">מה זה אומר?</button>` : ''}</article>`).join(''); }
function renderMap() {
  const o = $('mapOut');
  if (!S.p) { o.innerHTML = `<div class="empty"><h2>עוד אין מפה</h2><p>${G('מלא/י את הפרופיל ונפענח יחד את הדרך שלך.')}</p><a href="#profile"><button type="button">לפרופיל</button></a></div>`; return; }
  if (!S.chart || !S.num) compute();
  const n = S.num, c = S.chart, B = c.bodies, first = S.p.name.trim().split(/\s+/)[0];
  let h = `<h1>${G('המפה של ' + esc(first))}</h1><p class="lead">${G('מבוסס על ' + METHOD_HE[M()] + '.')} ${useA() ? G(c.hasTime ? 'מפה מלאה עם אופק ובתים.' : (c.moonUnsure ? 'הירח החליף מזל ביום הלידה, אז מזל הירח לא ודאי.' : '')) : ''} <a href="#profile">שינוי</a></p>`;
  if (useA()) {
    const b3 = [['sun', 'השמש', 'מי את/ה בבסיס'], ['moon', 'הירח', 'מה את/ה צריך/ה רגשית'], ['asc', 'האופק', 'איך את/ה פוגש/ת את העולם']];
    h += `<div class="hero"><div class="wheel">${wheel(c)}</div><div class="big3">${b3.map(([k, t, d]) => B[k] ? `<div class="b3"><div class="gl" style="font-family:${GLYPH_FONT}">${sym(sgn(B[k].sign).g)}</div><b>${t} ב${sgn(B[k].sign).he}</b><div>${G(d)}: ${G(styleOf(sgn(B[k].sign)))}</div></div>` : `<div class="b3"><div class="gl">?</div><b>${t}</b><div>${G('צריך שעת לידה כדי לחשב. אפשר להוסיף בפרופיל.')}</div></div>`).join('')}
      <p class="note">קווים רציפים בכחול בהיר: זרימה (משולש, משושה). קווים מקווקווים בכחול כהה: מתח שמניע (ריבוע, ניגוד).</p></div></div>`;
  if (useA() && !c.hasTime) h += `<div class="addtime"><div><b>${G('רוצה לראות גם את האופק ואת הבתים?')}</b><span>${G('עם שעת לידה ומקום לידה המפה נעשית מלאה, וגם התוכנית מדויקת יותר.')}</span></div><a href="#profile" data-deep="2"><button type="button" class="ghost">הוספת שעת לידה</button></a></div>`;
  } else {
    const lp = NUM[n.life.v];
    h += `<div class="numhero"><div class="lp">${qBtn('num:life')}<div class="n">${n.life.v}</div><h2>שביל הגורל: ${G(lp.t)}</h2><p>${G(lp.e + '. ' + lp.p + '.')}</p></div>
      <div class="core">${[[n.expression.v, 'ביטוי', NUM[n.expression.v].t, 'expression'], [n.soul.v, 'דחף הנשמה', NUM[n.soul.v].t, 'soul'], [n.personality.v, 'אישיות', NUM[n.personality.v].t, 'personality'], [n.personalYear, 'שנה אישית ' + n.year, PYEAR[n.personalYear].split(':')[0], 'year']].map(([v, k, t, q]) => `<div><b>${v}</b><span><span class="note">${k}</span><br>${G(t)}</span>${qBtn('num:' + q)}</div>`).join('')}</div></div>`;
  }
  const DS = S.destiny && typeof S.destiny === 'object' ? S.destiny : null;
  const dcards = (DS && Array.isArray(DS.cards) && DS.cards.length ? DS.cards.map((c, i) => ({ ...destinyCards()[i], id: destinyCards()[i]?.id, k: c.label || destinyCards()[i]?.k, title: c.title, text: c.text })) : destinyCards());
  h += `<div class="dest sec"><h2>${G('ארבעת עמודי התווך שלך')}</h2><p class="dsub">${G(DS ? 'הפענוח האישי שלך. עליהם יעמוד המגדל.' : 'מה שהמפה מסמנת לך. עליהם יעמוד המגדל.')}</p>
    <div class="dcards" id="dCards">${dcardsHTML(dcards)}</div>
    <details class="dmore"><summary>לקריאה המלאה</summary><p class="out" id="destOut">${esc((DS && DS.full) || (typeof S.destiny === 'string' && S.destiny) || destinyText())}</p></details>
    <div class="actions"><button type="button" id="deepen">${DS ? 'פענוח חדש' : 'העמקה אישית עם Claude'}</button><span id="dMsg" class="note"></span></div></div>`;
  if (useN()) {
    const cards = [
      [n.life.v, 'שביל גורל', NUM[n.life.v].t, NUM[n.life.v].e + '. כוח: ' + NUM[n.life.v].s + '. אתגר: ' + NUM[n.life.v].c + '.', 'life'],
      [n.expression.v, 'מספר ביטוי (כל השם)', NUM[n.expression.v].t, 'הכישרונות שבאת איתם לעולם: ' + NUM[n.expression.v].s + '.', 'expression'],
      [n.soul.v, 'דחף הנשמה (אותיות קול)', NUM[n.soul.v].t, 'מה שהלב שלך באמת רוצה: ' + NUM[n.soul.v].e + '.', 'soul'],
      [n.personality.v, 'אישיות חיצונית (עיצורים)', NUM[n.personality.v].t, 'הרושם הראשון שלך: ' + NUM[n.personality.v].s + '.', 'personality'],
      [n.birthday.v, 'מספר יום הלידה', NUM[n.birthday.v].t, 'מתנה מיוחדת: ' + NUM[n.birthday.v].s + '.', 'birthday'],
      [n.maturity.v, 'מספר הבשלות', NUM[n.maturity.v].t, 'לאן החיים מבשילים אחרי גיל 40: ' + NUM[n.maturity.v].e + '.', 'maturity'],
      [n.personalYear, `שנה אישית ${n.year}`, 'חודש אישי ' + n.personalMonth, PYEAR[n.personalYear] + '. בשנה הבאה: ' + n.nextYear + '.', 'year'],
      [n.strong.join(' · ') || '–', 'מספרים חזקים', 'מה שחוזר בשם שלך', n.strong.map(x => WEAK[x]).join(', ') + ' זמינים לך בשפע.'],
      [n.missing.join(' · ') || 'אין', 'מספרים חלשים (שיעורי קארמה)', 'מה שחסר בשם', n.missing.length ? 'מה ששווה לתרגל: ' + n.missing.map(x => WEAK[x]).join(', ') + '.' : 'כל המספרים מיוצגים בשם שלך, איזון נדיר.']
    ];
    if (n.karmicDebt.length) cards.push([n.karmicDebt.join(' · '), 'חובות קרמתיים', 'שיעורים לעבור', n.karmicDebt.map(x => KARMIC_HE[x]).join('. ') + '.']);
    h += `<h2 class="sec">המספרים שלך ${qBtn('about:num')}</h2><p class="note">${n.hebrew ? 'השם פוענח בגימטריה (מספר קטן); אותיות אהו״י נספרות כאותיות קול.' : 'השם פוענח בשיטה הפיתגוראית.'}</p>
      <div class="grid">${cards.map(([v, k, t, d, q]) => `<div class="card qcard">${q ? qBtn('num:' + q) : ''}<div class="k">${k}</div><div class="n">${v}</div><h3>${G(t)}</h3><p>${G(d)}</p></div>`).join('')}</div>`;
  }
  if (useA()) {
    const rows = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'node', 'snode', 'lilith'].concat(c.hasTime ? ['asc', 'mc'] : []);
    const prow = k => `<tr><td class="g" style="font-family:${GLYPH_FONT}">${sym(BODIES[k].g)}</td><td><b>${BODIES[k].he}</b></td><td>${signLine(k)}</td><td>${G(BODIES[k].dom)}, בסגנון ${G(sgn(B[k].sign).style)}${B[k].house ? `. בתחום: ${HOUSES[B[k].house]}` : ''}.</td></tr>`;
    const pre = ['sun', 'moon', c.hasTime ? 'asc' : 'mercury', 'venus', 'mars'], rest = rows.filter(k => !pre.includes(k));
    const arow = (a, i) => `<button type="button" class="asp" data-pk="asp:${i}" aria-expanded="false" aria-haspopup="dialog"><span><b>${BODIES[a.a].he}</b> <span class="t ${a.k === 'sq' || a.k === 'opp' ? 'x' : ''}">${ASP_HE[a.k][0]}</span> <b>${BODIES[a.b].he}</b><br><span class="note">${ASP_HE[a.k][1]} · אורב ${a.orb.toFixed(1)}°</span></span><span class="aq">מה זה אומר?</span></button>`;
    const asps = c.aspects.slice(0, 14);
    h += `<h2 class="sec">הכוכבים במפה ${qBtn('about:astro')}</h2><p class="note">${G('החשובים ביותר קודם. את כל השאר אפשר לפתוח.')}</p>
      <table class="stack"><thead><tr><th></th><th>גוף</th><th>מיקום</th><th>מה זה אומר</th></tr></thead><tbody>${pre.map(prow).join('')}</tbody><tbody id="pMore" hidden>${rest.map(prow).join('')}</tbody></table>
      <button type="button" class="ghost more" data-more="pMore" aria-expanded="false" aria-controls="pMore" data-l1="הצגת כל הכוכבים (${rows.length})" data-l2="הסתרה">הצגת כל הכוכבים (${rows.length})</button>
      <h2 class="sec">היבטים מרכזיים</h2><p class="note">${G('ההיבטים ההדוקים ביותר במפה שלך. לחיצה על היבט פותחת הסבר.')}</p>
      <div class="aspects">${asps.slice(0, 4).map((x, i) => arow(x, i)).join('')}</div><div class="aspects" id="aMore" hidden style="margin-top:8px">${asps.slice(4).map((x, i) => arow(x, i + 4)).join('')}</div>
      ${asps.length > 4 ? `<button type="button" class="ghost more" data-more="aMore" aria-expanded="false" aria-controls="aMore" data-l1="הצגת כל ההיבטים (${asps.length})" data-l2="הסתרה">הצגת כל ההיבטים (${asps.length})</button>` : ''}`;
  }
  if (useA()) h += `<details class="calc sec"><summary>איך מחושבת המפה?</summary>
    <p>מיקומי הכוכבים מחושבים לפי נוסחאות אסטרונומיות, בדיוק של שבריר מעלה, לפי התאריך, השעה ומקום הלידה שלך.</p>
    <p><b>בתים:</b> האפליקציה משתמשת בשיטת "מזל שלם" (Whole Sign). כל בית הוא מזל אחד שלם, החל מהמזל שעולה באופק ברגע הלידה. זו אחת השיטות הוותיקות והפשוטות לחלוקת המפה.</p>
    <p><b>צמתים ולילית:</b> מחושבים לפי המיקום הממוצע שלהם, אחת משתי השיטות המקובלות. ההבדל מהשיטה השנייה הוא בדרך כלל מעלה או שתיים.</p>
    <p><b>בלי שעת לידה:</b> החישוב נעשה לשעה 12 בצהריים, ולכן אין אופק ובתים, ומיקום הירח עשוי להיות פחות מדויק.</p></details>`;
  h += `<div class="actions sec"><a href="#dream"><button type="button">מכאן לחלום שלי</button></a><a href="#profile"><button type="button" class="ghost">עריכת פרופיל</button></a></div>`;
  o.innerHTML = h;
  $('deepen').addEventListener('click', deepen);
  o.querySelectorAll('[data-more]').forEach(b => b.addEventListener('click', () => { const t = $(b.dataset.more), open = t.hidden; t.hidden = !open; b.setAttribute('aria-expanded', String(open)); b.textContent = open ? b.dataset.l2 : b.dataset.l1; }));
}

/* ---------- AI ---------- */
let sampleP = null;
function getSample() { if (!sampleP) sampleP = (typeof claude !== 'undefined' && claude.use) ? claude.use('sample').catch(() => null) : Promise.resolve(null); return sampleP; }
async function askJSON(prompt) {
  const sm = await getSample(); if (!sm) throw { code: 'none' };
  if (sm.json) { const v = await sm.json(prompt, { modelTier: 'default' }); if (v && typeof v === 'object') return v; }
  const r = await sm(prompt, { modelTier: 'default' }); const t = r.text || ''; const a = t.indexOf('{'), b = t.lastIndexOf('}');
  return JSON.parse(t.slice(a, b + 1));
}
async function askText(prompt, onText) {
  const sm = await getSample(); if (!sm) throw { code: 'none' };
  const r = await sm(prompt, { modelTier: 'default', onText: onText ? ({ text }) => onText(text) : undefined }); return r.text;
}
function profileBrief() {
  const p = S.p, n = S.num, B = S.chart.bodies;
  const pos = k => B[k] ? `${sgn(B[k].sign).he}${B[k].house ? ' בית ' + B[k].house : ''}${B[k].retro ? ' בנסיגה' : ''}` : 'לא ידוע';
  const o = { פנייה: PRON[p.pron], שם_פרטי: p.name.split(/\s+/)[0], שיטה: METHOD_HE[M()] };
  if (useN()) o.נומרולוגיה = { שביל_גורל: n.life.v, ביטוי: n.expression.v, דחף_נשמה: n.soul.v, אישיות: n.personality.v, יום_לידה: n.birthday.v, שנה_אישית: n.personalYear, חודש_אישי: n.personalMonth, מספרים_חזקים: n.strong, מספרים_חסרים: n.missing, חובות_קרמתיים: n.karmicDebt };
  if (useA()) {
    o.אסטרולוגיה = Object.fromEntries(['sun', 'moon', 'asc', 'mc', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'chiron', 'node', 'lilith'].map(k => [BODIES[k].he, pos(k)]));
    o.היבטים_הדוקים = S.chart.aspects.slice(0, 6).map(a => `${BODIES[a.a].he} ${ASP_HE[a.k][0]} ${BODIES[a.b].he}`);
  }
  Object.assign(o, { מצב_רוח: moodsOf(p).length ? moodsOf(p).map(i => MOODS[i]).join(', ') : 'לא צוין', מצב_כלכלי: MONEY[p.money] ?? 'לא צוין', שעות_בשבוע: p.hours, תכונות: (p.traits || []).map(i => TRAITS[i]), מורכבויות: p.ctx || 'אין' });
  return o;
}
const aiRules = () => `כתוב/כתבי בעברית חמה, פשוטה ומעשית, בפנייה לפי השדה "פנייה". המשתמש בחר לבסס את הדרך על ${METHOD_HE[M()]} בלבד: השתמש/י רק בכלי הזה${M() === 'both' ? '' : ' ואל תזכיר/י את השני'}, כשפה של השראה וכיוון, לא כנבואה וללא הבטחות. כבד/י את המצב הכלכלי, הזמן הפנוי, מצב הרוח והמורכבויות: אל תציע/י דבר שעולה כסף למי שאין לו, ואל תעמיס/י על מי שמוצף. אל תיתן/י ייעוץ רפואי או פיננסי מקצועי.`;
async function deepen() {
  const btn = $('deepen'), msg = $('dMsg'); btn.disabled = true; msg.innerHTML = 'מפענח<span class="spin"></span>';
  const base = destinyCards();
  const prompt = `${aiRules()}\n\nהנה פרופיל של אדם:\n${JSON.stringify(profileBrief())}\n\nכתוב/כתבי פענוח ייעוד אישי וממוקד. החזר/י JSON בלבד בצורה:\n{"cards":[${base.map(c => `{"label":"${c.k}","title":"עד 5 מילים, מבוסס על ${c.title.replace(/"/g, '')}","text":"משפט אחד, עד 16 מילים, אישי ומעשי"}`).join(',')}],"full":"פענוח מלא של 120 עד 180 מילים ב-3 פסקאות קצרות"}\nשמור/שמרי על ארבעת הכרטיסים בסדר הזה ועל התוויות. בלי אימוג׳י.`;
  try {
    const r = await askJSON(prompt);
    if (!r || !Array.isArray(r.cards) || r.cards.length < 4) throw 0;
    S.destiny = { cards: r.cards.slice(0, 4).map(c => ({ label: String(c.label || ''), title: String(c.title || ''), text: String(c.text || '') })), full: String(r.full || '') };
    save(); renderMap();
  } catch (e) {
    msg.textContent = e && e.code === 'none' ? 'ההעמקה עם Claude זמינה בדף שפורסם. בינתיים זה הפענוח הבסיסי.' : e && e.code === 'rate_limited' ? G('יותר מדי בקשות, נסה/י שוב בעוד דקה.') : 'לא הצלחתי להעמיק כרגע.';
    btn.disabled = false;
  }
}

/* ---------- fallback plan ---------- */
function localPlan(d) {
  const p = S.p, n = S.num, lp = NUM[n.life.v], low = moodsOf(p).some(i => LOW_MOODS.includes(MOODS[i])), poor = p.money === 0 || p.money === 1;
  const intro = (p.traits || []).includes(0), unit = p.hours <= 3 ? '20 דקות' : p.hours <= 8 ? 'שעה' : 'שעתיים';
  const B = S.chart.bodies;
  const starN = [`שביל גורל ${n.life.v}: ${lp.p}.`, `המספרים החזקים שלך (${n.strong.join(', ')}) הם נקודת הפתיחה.`, `דחף הנשמה ${n.soul.v}: ${NUM[n.soul.v].e}.`, `מספר הביטוי ${n.expression.v}: ${NUM[n.expression.v].s}.`, n.missing.length ? `מספר חסר ${n.missing[0]}: הזדמנות לתרגל ${WEAK[n.missing[0]]}.` : `האיזון במספרים שלך מאפשר התמדה.`, `מספר האישיות ${n.personality.v}: ${NUM[n.personality.v].s}.`, `שנה אישית ${n.personalYear}: ${PYEAR[n.personalYear]}.`];
  const starA = [`השמש ב${sgn(B.sun.sign).he}: להתחיל בסגנון ${sgn(B.sun.sign).style}.`, `הירח ב${sgn(B.moon.sign).he}: לבחור משאבים שנותנים לך ביטחון.`, `מרקורי ב${sgn(B.mercury.sign).he}: ללמוד בסגנון ${sgn(B.mercury.sign).style}.`, `מרס ב${sgn(B.mars.sign).he}: לפעול בסגנון ${sgn(B.mars.sign).style}.`, `שבתאי ב${sgn(B.saturn.sign).he}: ${sgn(B.saturn.sign).growth}.`, `ונוס ב${sgn(B.venus.sign).he}: קשרים שבנויים על ${sgn(B.venus.sign).style}.`, `הצומת הצפוני ב${sgn(B.node.sign).he}: ${sgn(B.node.sign).growth}.`];
  const star = i => M() === 'astro' ? starA[i] : M() === 'num' ? starN[i] : (i % 2 ? starA[i] : starN[i]);
  const steps = [
    { title: 'להגדיר איך נראית הצלחה', action: `לכתוב 3 סימנים קטנים שיראו לך שהחלום "${d.text.slice(0, 50)}" מתקדם, למשל משהו שתוכל/י לראות, לספור או להרגיש.`, why: 'כשיודעים איך נראית התקדמות, קל יותר לזהות אותה.', time: '15 דקות', cost: 'חינם' },
    { title: 'מיפוי מה כבר יש לך', action: 'רשימה של 3 כישורים, 3 אנשים שיכולים לעזור ו-3 משאבים (זמן, מקום, ציוד) שכבר קיימים.', why: 'מתחילים ממה שיש, לא ממה שחסר.', time: '30 דקות', cost: 'חינם' },
    { title: 'ללמוד ממי שכבר עשה את זה', action: intro ? 'למצוא 3 אנשים שהגשימו חלום דומה ולקרוא או לצפות בסיפור שלהם, ואז לשלוח הודעה כתובה אחת לאחד מהם.' : 'למצוא 3 אנשים שהגשימו חלום דומה ולקבוע שיחה של 15 דקות עם אחד מהם.', why: 'הדרך שלהם מקצרת את שלך.', time: unit, cost: 'חינם' },
    { title: 'צעד ניסוי קטן', action: poor ? 'גרסת ניסוי בלי כסף: להשתמש במה שיש (טלפון, ספרייה, קבוצות, משאבים חינמיים) כדי לבדוק את החלום בקטן.' : 'גרסת ניסוי בתקציב קטן וקבוע מראש, כדי לבדוק את החלום בעולם האמיתי לפני השקעה גדולה.', why: 'ניסוי קטן מלמד יותר מחודש של תכנון.', time: `${unit} × 2`, cost: poor ? 'חינם' : 'תקציב קטן' },
    { title: 'שגרה שבועית קבועה', action: `לשריין ${p.hours} שעות בשבוע ביומן, באותם ימים ושעות.${low ? ' בימים קשים: 10 דקות זה מספיק.' : ''}`, why: 'התמדה מנצחת מוטיבציה.', time: `${p.hours} שעות בשבוע`, cost: 'חינם' },
    { title: 'לשתף אדם תומך', action: 'לספר לאדם אחד על החלום ועל הצעד הבא, ולבקש שישאל אותך עליו בעוד שבועיים.', why: 'מחויבות כלפי מישהו מחזקת את המחויבות לעצמך.', time: '15 דקות', cost: 'חינם' },
    { title: 'עצירה וכיוונון', action: 'לעצור ולבדוק: מה עבד, מה לא, ומה הצעד הבא. לעדכן את התוכנית כאן.', why: 'תוכנית טובה משתנה עם הדרך.', time: '30 דקות', cost: 'חינם' }
  ].map((s, i) => ({ ...s, star: star(i) }));
  return { summary: G(`תוכנית בסיסית שמותאמת ל-${p.hours} שעות בשבוע${poor ? ' ובלי הוצאות' : ''}${low ? ', בקצב עדין' : ''}.`), purpose: G(useN() ? `${lp.p}.` : `הכיוון שלך: ${sgn(B.node.sign).growth}.`), steps: steps.map(s => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, G(v)]))), local: true };
}

/* ---------- dream view ---------- */
function personalDay() { const t = new Date(); return reduce(S.num.personalMonth + t.getDate(), false).v; }
function todayLine() {
  const bits = [];
  if (useN()) bits.push(`יום אישי ${personalDay()} · שנה אישית ${S.num.personalYear}`);
  if (useA()) { const sky = skyNow(); bits.push(`הירח היום ב${sgn(sky.moon.sign).he}`); }
  return bits.join(' · ');
}
async function todayStep() {
  const sel = document.querySelector('input[name=tmood]:checked'), out = $('tOut');
  if (!sel) { out.hidden = false; out.textContent = G('בחר/י קודם איך את/ה מרגיש/ה.'); return; }
  const mood = +sel.value, P = S.plan, nextI = P.steps.findIndex((s, i) => !S.done.includes(i));
  const step = P.steps[nextI >= 0 ? nextI : P.steps.length - 1];
  out.hidden = false; out.innerHTML = '<span class="spin"></span>'; $('tgo').disabled = true;
  let text;
  const prompt = `${aiRules()}\n\nפרופיל: ${JSON.stringify(profileBrief())}\nהחלום: ${S.dream.text}\nהצעד הבא בתוכנית: ${JSON.stringify(step)}\nמצב הרוח היום: ${MOODS[mood]}\nהיום: ${todayLine()}\n\nכתוב/כתבי "הצעד להיום": 2 עד 4 משפטים. התאם/י את גודל הצעד למצב הרוח (במצב רוח נמוך: גרסה של 5-10 דקות ומילה מרגיעה; באנרגיה גבוהה: אפשר יותר). הזכר/י בקצרה את נתון היום. בלי כותרות ובלי אימוג׳י.`;
  try { text = (await askText(prompt, t => { out.textContent = t; })).trim(); }
  catch (e) {
    const low = LOW_MOODS.includes(MOODS[mood]);
    text = G(low ? `היום מספיקה גרסה קטנה: 10 דקות של "${step.title}". רק להתחיל, בלי לסיים. גם זה צעד.` : `היום: ${step.title}. ${step.action}`) + ` (${todayLine()})`;
  }
  out.textContent = text; $('tgo').disabled = false;
  const date = new Date().toISOString().slice(0, 10);
  S.checkins = S.checkins.filter(c => c.date !== date).concat([{ date, mood, text }]).slice(-60); save(); if (typeof renderDream === 'function' && !$('v-dream').hidden) renderDream();
}

/* ---------- routing ---------- */
function route() {
  const v = (location.hash || '').slice(1);
  let seen = false; try { seen = !!localStorage.getItem('skyscrapp-welcomed'); } catch (e) { }
  const view = ['welcome', 'home', 'today', 'profile', 'map', 'dream'].includes(v) ? (v === 'home' && !S.p ? (seen ? 'profile' : 'welcome') : v) : (S.p ? 'home' : (seen ? 'profile' : 'welcome'));
  for (const k of ['welcome', 'home', 'today', 'profile', 'map', 'dream']) { const el = $('v-' + k), was = el.hidden; el.hidden = k !== view; if (!el.hidden && was) { el.classList.remove('vin'); void el.offsetWidth; el.classList.add('vin'); } }
  $('homeBack').hidden = !S.p || view === 'home' || view === 'welcome';
  document.body.classList.toggle('onb', !S.p);
  document.body.classList.toggle('welc', view === 'welcome');
  const hr = new Date().getHours();
  const dark = true;
  document.body.classList.toggle('nightmode', dark); document.body.classList.toggle('lightmode', !dark);
  document.querySelectorAll('nav a').forEach(a => { if (a.dataset.v === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  { const av = $('avat'); if (av) { const nm = S.p && S.p.name ? S.p.name.trim()[0] : ''; av.innerHTML = nm ? esc(nm) : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>'; if (view === 'profile') av.setAttribute('aria-current', 'page'); else av.removeAttribute('aria-current'); } }
  if (view === 'profile') { wFirst = !S.p; $('reveal').hidden = true; $('pf').hidden = false; $('stepper').hidden = false; wStep = wJump ?? 0; wJump = null; showStep(); }
  if (view === 'home') renderHome(); if (view === 'map') renderMap(); if (view === 'dream') renderDream(); if (view === 'today') renderToday();
  window.scrollTo(0, 0);
}
document.addEventListener('click', e => { const t = e.target.closest('[data-deep]'); if (t) wJump = +t.dataset.deep; }, true);
$('wGo').addEventListener('click', () => { try { localStorage.setItem('skyscrapp-welcomed', '1'); } catch (e) { } location.hash = 'profile'; });
document.querySelector('nav').addEventListener('click', e => { const l = e.target.closest('a'); if (l && l.getAttribute('href') === location.hash) { e.preventDefault(); route(); } });
let navDepth = 0;
window.addEventListener('hashchange', () => { navDepth++; route(); });
$('avat').addEventListener('click', e => { if (location.hash === '#profile') { e.preventDefault(); route(); } });
$('homeBack').addEventListener('click', () => { location.hash = 'home'; });
$('brandHome').addEventListener('click', e => { e.preventDefault(); location.hash = S.p ? 'home' : 'welcome'; });
function buildingMoment(done) {
  const o = $('building'), lines = [useA() ? 'מחשבים את מפת הלידה' : '', useN() ? 'מתרגמים את השם והתאריך למספרים' : '', 'יוצקים את היסודות'].filter(Boolean);
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return; }
  o.querySelector('.bl').innerHTML = lines.map((t, i) => `<li style="--d:${i * 0.55}s">${t}</li>`).join('');
  o.hidden = false; o.classList.remove('out');
  setTimeout(() => { done(); o.classList.add('out'); setTimeout(() => { o.hidden = true; }, 450); }, 600 + lines.length * 550);
}
fillForm(); route();

/* ---------- star dust ---------- */
(function makeSky() {
  document.body.classList.add('nightmode');
  const el = document.getElementById('sky'); if (!el) return;
  let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  let h = '';
  for (let i = 0; i < 80; i++) {
    const sz = rnd() < .12 ? 2.4 : rnd() < .5 ? 1.6 : 1.1, top = Math.pow(rnd(), 1.5) * 100, tint = rnd() < .3;
    h += `<i class="${tint ? 't' : ''}${sz > 2 ? ' b' : ''}" style="width:${sz}px;height:${sz}px;left:${(rnd() * 100).toFixed(1)}%;top:${top.toFixed(1)}%;--o:${(.35 + rnd() * .55).toFixed(2)};--d:${(3 + rnd() * 5).toFixed(1)}s;--l:-${(rnd() * 6).toFixed(1)}s"></i>`;
  }
  el.innerHTML = h;
})();

/* welcome steps glow */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let i = 0; setInterval(() => { const ns = document.querySelectorAll('.wsteps i'); ns.forEach((n, k) => n.classList.toggle('lit', k === i)); i = (i + 1) % 3; }, 1400);
})();

/* ---------- home lobby ---------- */
function lobbyTower(total, done, curF) {
  const fl=Math.max(1,total), x0=72, x1=128, base=178, top=42, fh=(base-top)/fl, lit=done.filter(i=>i<fl), p=lit.length/fl;
  let h=`<svg width="250" height="238" viewBox="0 0 200 190" aria-hidden="true" style="overflow:visible"><defs>
  <filter id="ltg" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <radialGradient id="ltspill" cx=".5" cy=".7" r=".6"><stop offset="0" stop-color="#ffe9c2" stop-opacity="${(.15+.55*p).toFixed(2)}"/><stop offset=".5" stop-color="#8ff0ec" stop-opacity="${(.06+.25*p).toFixed(2)}"/><stop offset="1" stop-color="#8ff0ec" stop-opacity="0"/></radialGradient>
  <linearGradient id="ltbd" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#13233a"/><stop offset="1" stop-color="#0b1626"/></linearGradient></defs>
  <ellipse cx="100" cy="${base-20}" rx="${70+40*p}" ry="${80+40*p}" fill="url(#ltspill)"/>
  <path d="M100 4V22M90 22H110V${top}" stroke="rgba(220,235,240,.6)" fill="none"/>
  <rect x="${x0}" y="${top}" width="${x1-x0}" height="${base-top}" fill="url(#ltbd)" stroke="rgba(220,235,240,.55)" stroke-width="1"/>`;
  for(let i=0;i<fl;i++){ const y=base-(i+1)*fh+fh*.25, wh=fh*.5, ww=10;
    for(let k=0;k<3;k++){ const x=x0+8+k*((x1-x0-16-ww)/2);
      if(lit.includes(i)) h+=`<rect x="${x}" y="${y.toFixed(1)}" width="${ww}" height="${wh.toFixed(1)}" rx="1" fill="${i===lit[lit.length-1]?'#ffffff':'#ffeccb'}" filter="url(#ltg)"/>`;
      else if(i===curF) h+=`<rect class="st" x="${x}" y="${y.toFixed(1)}" width="${ww}" height="${wh.toFixed(1)}" rx="1" fill="rgba(143,240,236,.35)" stroke="#8ff0ec" stroke-width=".8"/>`;
      else h+=`<rect x="${x}" y="${y.toFixed(1)}" width="${ww}" height="${wh.toFixed(1)}" rx="1" fill="rgba(220,235,240,.07)"/>`; } }
  if(curF>=0&&curF<fl) h+=`<text x="${x1+7}" y="${(base-(curF+.5)*fh+3).toFixed(1)}" font-size="9.5" fill="#a6b4bd" font-family="Assistant">קומה ${curF+1}</text>`;
  h+=`<path d="M58 ${base}H142" stroke="rgba(220,235,240,.6)"/>`;
  h+=`<circle cx="100" cy="4" r="${6+8*p}" fill="#ffe9c2" opacity="${(.25+.5*p).toFixed(2)}" filter="url(#ltg)"/><circle class="st" cx="100" cy="4" r="2.8" fill="#fff"/>`;
  return h+'</svg>';
}
function lobbyWheel() {
  const c = 150, R = 140, ri = 104, rc = 64, G2 = '♈♉♊♋♌♍♎♏♐♑♒♓';
  let h = `<svg class="lspin" viewBox="0 0 300 300" aria-hidden="true"><circle cx="${c}" cy="${c}" r="${R}" fill="rgba(8,23,63,.6)" stroke="rgba(200,212,255,.35)"/><circle cx="${c}" cy="${c}" r="${ri}" fill="rgba(11,29,77,.7)" stroke="rgba(200,212,255,.3)"/><circle cx="${c}" cy="${c}" r="${rc}" fill="rgba(3,6,13,.8)" stroke="rgba(200,212,255,.25)"/>`;
  for (let i = 0; i < 12; i++) { const a = -(i * 30) * Math.PI / 180, a2 = -(i * 30 + 15) * Math.PI / 180; h += `<line x1="${c + ri * Math.cos(a)}" y1="${c + ri * Math.sin(a)}" x2="${c + R * Math.cos(a)}" y2="${c + R * Math.sin(a)}" stroke="rgba(200,212,255,.25)"/><text x="${c + 122 * Math.cos(a2)}" y="${c + 122 * Math.sin(a2)}" text-anchor="middle" dominant-baseline="central" font-size="15" fill="#e6f4ff" font-family="${GLYPH_FONT}">${G2[i]}&#xFE0E;</text>`; }
  if (S.chart && useA()) {
    const B = S.chart.bodies, ks = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'], pos = L => [c + 86 * Math.cos(-L * Math.PI / 180), c + 86 * Math.sin(-L * Math.PI / 180)];
    (S.chart.aspects || []).filter(x => ks.includes(x.a) && ks.includes(x.b)).slice(0, 5).forEach(x => { const A = [c + rc * Math.cos(-B[x.a].lon * Math.PI / 180), c + rc * Math.sin(-B[x.a].lon * Math.PI / 180)], Bb = [c + rc * Math.cos(-B[x.b].lon * Math.PI / 180), c + rc * Math.sin(-B[x.b].lon * Math.PI / 180)]; h += `<line x1="${A[0]}" y1="${A[1]}" x2="${Bb[0]}" y2="${Bb[1]}" stroke="${['sq', 'opp'].includes(x.k) ? '#e8a8d8' : '#8fb3ff'}" stroke-width="1" opacity=".7"/>`; });
    h += `<circle cx="${c}" cy="${c}" r="44" fill="#08173f" stroke="rgba(200,212,255,.25)"/>`;
    ks.forEach(k => { const [x, y] = pos(B[k].lon); h += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="16" fill="${k === 'sun' || k === 'moon' ? '#ffe9a8' : '#fff'}" font-family="${GLYPH_FONT}" style="filter:drop-shadow(0 0 4px rgba(220,235,240,.8))">${sym(BODIES[k].g)}</text>`; });
  } else h += `<circle cx="${c}" cy="${c}" r="44" fill="#08173f" stroke="rgba(200,212,255,.25)"/>`;
  return h + '</svg>';
}
function renderHome() {
  if (!S.p) return;
  if (!S.chart) compute();
  const hr = new Date().getHours(), first = esc(S.p.name.split(/\s+/)[0]);
  const hi = hr < 5 ? 'לילה טוב' : hr < 12 ? 'בוקר טוב' : hr < 17 ? 'צהריים טובים' : hr < 21 ? 'ערב טוב' : 'לילה טוב';
  const r = dayReading(), ms = sgn(r.moonSign), n = S.num;
  const P = S.plan, total = P ? P.steps.length : 0, doneArr = P ? S.done.filter(i => i < total) : [], next = P ? P.steps.findIndex((s, i) => !S.done.includes(i)) : -1;
  const pct = total ? Math.round(doneArr.length / total * 100) : 0;
  const center = useN() ? `<span class="n">${r.pd}</span><small>המספר שלך היום</small>` : `<span class="n" style="font-family:${GLYPH_FONT}">${sym(ms.g)}</span><small>הירח היום</small>`;
  const dreamB = P ? `<a class="lb dream" href="#dream"><span class="k">החלום</span>${esc(S.dream?.text || '')}</a>` : `<a class="lb dream" href="#dream"><span class="k">החלום</span>${G('עוד לא נבנה. בוא/י נתחיל')}</a>`;
  const dayB = `<a class="lb day pulse" href="#today"><span class="k">היום</span>${useA() ? '☾ ירח ב' + ms.he : 'יום אישי ' + r.pd}</a>`;
  const numB = `<a class="lb nums" href="#map"><span class="k">${useN() ? 'המספרים' : 'המפה'}</span>${useN() ? 'שביל גורל ' + n.life.v : 'שמש ב' + sgn(S.chart.bodies.sun.sign).he}</a>`;
  let nextCard;
  if (!P) nextCard = `<div class="lnext"><div class="tx"><span class="k">${G('היסודות מוכנים')}</span><b>${G('עכשיו נבנה את החלום הראשון שלך')}</b></div><a href="#dream"><button type="button">יאללה</button></a></div>`;
  else if (next < 0) nextCard = `<div class="lnext"><div class="tx"><span class="k">${G('המגדל הושלם')}</span><b>${G('הגעת לגג. מה החלום הבא?')}</b></div><a href="#dream"><button type="button">לגג</button></a></div>`;
  else nextCard = `<div class="lnext"><div class="tx"><span class="k">הקומה הבאה · ${next + 1} מתוך ${total}</span><b>${esc(G(P.steps[next].title))}</b><div class="lbar"><i style="width:${Math.max(4, pct)}%"></i></div></div><a href="#dream"><button type="button">יאללה</button></a></div>`;
  $('homeOut').innerHTML = `<div class="lobby">
    <h1 class="hello">${G(hi + ', ' + first)}</h1>
    <div class="lsky">
      <div class="ltower">${lobbyTower(total || 7, P ? doneArr : [], P ? next : -1)}</div>
      <div class="lwheel"><div class="ering"></div><div class="lc"><a class="lcl" href="#today" aria-label="${G('למה שהיום מביא לך, ב״היום שלי״')}">${center}</a></div></div>
      ${dreamB}${dayB}${numB}
    </div>
    ${nextCard}
  </div>`;
}
