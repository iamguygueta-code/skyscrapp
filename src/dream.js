const HORIZONS = [['חודש', 'ניצוץ ראשון: צעד שאפשר להרגיש כבר החודש'], ['3 חודשים', 'עונה אחת: מספיק זמן לשנות הרגל ולבנות בסיס'], ['חצי שנה', 'פרויקט אמיתי עם אבני דרך'], ['שנה', 'שינוי משמעותי בחיים'], ['שנתיים ומעלה', 'חלום גדול שנבנה לאורך זמן']];
const DREAM_CATS = [['קריירה ועבודה', 'למשל: לעבור לעבודה בתחום העיצוב'], ['עסק משלי', 'למשל: לפתוח סטודיו קטן לקרמיקה'], ['יצירה ואמנות', 'למשל: להוציא אלבום ראשון'], ['לימודים וידע', 'למשל: להתחיל תואר בפסיכולוגיה'], ['בריאות וגוף', 'למשל: לרוץ 10 ק״מ'], ['זוגיות ומשפחה', 'למשל: לבנות זוגיות יציבה ואוהבת'], ['בית ומגורים', 'למשל: לעבור לגור ליד הים'], ['כסף וחופש כלכלי', 'למשל: לחסוך לדירה ראשונה'], ['מסעות והרפתקאות', 'למשל: לטייל חודש בדרום אמריקה'], ['רוחניות ותרומה', 'למשל: להקים קבוצת התנדבות בשכונה'], ['משהו אחר', 'כתוב/י את החלום במשפט אחד']];
const MEANINGS = ['חופש', 'ביטחון', 'הגשמה עצמית', 'שמחה והנאה', 'השפעה על אחרים', 'הכרה והערכה', 'שקט פנימי', 'ביטוי יצירתי', 'משפחה וקרבה', 'צמיחה ולמידה', 'להוכיח לעצמי שאני מסוגל/ת', 'יציבות כלכלית', 'נוחות ואיכות חיים', 'בריאות ואנרגיה', 'פשוט רוצה את זה'];

function dreamWizard() {
  const d = S.draft || (S.draft = Object.assign({ when: '', cat: null, text: '', meaning: [], why: '', meaningDone: false, hours: S.p?.hours || 4, money: S.p?.money ?? null }, S.dream || {}), S.draft);
  const step = !d.when ? 0 : (d.cat == null || !d.text) ? 1 : !d.meaningDone ? 2 : 3;
  const st = S._dwStep != null ? Math.min(S._dwStep, step) : step;
  const done = (i, label, val) => `<div class="dsum"><span class="note">${label}</span><b>${esc(val)}</b><button type="button" class="link" data-go="${i}">שינוי</button></div>`;
  const intro = !S.plan && !S._editing && st === 0 && !allTowers().length ? `<div class="dintro"><span class="k">${G('היסודות מוכנים')}</span><h2>${G('עכשיו, החלום שלך')}</h2><p>${G('ארבע שאלות קצרות: מתי, מה, למה ובאיזה קצב. מהתשובות, יחד עם המפה והמספרים שלך, נבנה תוכנית של קומות.')}</p></div>` : '';
  let h = `<div class="col dwiz">${intro}<ol class="stepper">${['אופק זמן', 'החלום', 'המשמעות', 'הקצב שלך'].map((t, i) => `<li class="${i === st ? 'on' : i < st ? 'past' : ''}">${t}</li>`).join('')}</ol>`;
  if (st > 0) h += done(0, 'אופק זמן', d.when);
  if (st > 1) h += done(1, 'החלום', d.text);
  if (st > 2) h += done(2, 'המשמעות', meaningText(d) || '—');
  if (st === 0) h += `<fieldset><legend>${G('תוך כמה זמן את/ה רוצה להגיע לשם?')}</legend><div class="opts">${HORIZONS.map(([t, s]) => `<label class="mcard opt"><input type="radio" name="dw-when" value="${t}" ${d.when === t ? 'checked' : ''}><div class="in">${miniBuilding(t)}<b>${t} · ${BKIND[t].he}</b><span>${s}</span></div></label>`).join('')}</div></fieldset>`;
  if (st === 1) h += `<fieldset><legend>מה החלום?</legend><p class="hint" style="margin-top:0">${G('בחר/י תחום, ואז תאר/י אותו במשפט אחד.')}</p>
    <div class="chips">${DREAM_CATS.map(([t], i) => `<label class="chip"><input type="radio" name="dw-cat" value="${i}" ${d.cat === i ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
    <div id="dwText" ${d.cat == null ? 'hidden' : ''}><label for="dw-text">החלום שלך במשפט אחד</label><input id="dw-text" maxlength="140" value="${esc(d.text)}" placeholder="${esc(G(DREAM_CATS[d.cat ?? 0][1]))}"></div>
    <div class="actions"><button type="button" id="dwNext1" ${d.cat == null || !d.text ? 'disabled' : ''}>המשך</button></div></fieldset>`;
  if (st === 2) h += `<fieldset><legend>${G('מה המשמעות של החלום הזה עבורך?')}</legend><p class="hint" style="margin-top:0">${G('אפשר לבחור כמה. מה ירגיש אחרת כשזה יתגשם?')}</p>
    <div class="chips">${MEANINGS.map((t, i) => `<label class="chip"><input type="checkbox" name="dw-mean" value="${i}" ${d.meaning.includes(i) ? 'checked' : ''}><span>${esc(G(t))}</span></label>`).join('')}</div>
    <label for="dw-why">משהו להוסיף? <span class="hint">(אופציונלי)</span></label><input id="dw-why" maxlength="200" value="${esc(d.why)}" placeholder="${G('למשל: כי יצירה בידיים מרגיעה אותי')}">
    <div class="actions"><button type="button" id="dwNext2" ${d.meaning.length || d.why ? '' : 'disabled'}>המשך</button></div></fieldset>`;
  if (st === 3) h += `<fieldset><legend>${G('באיזה קצב נבנה?')}</legend><p class="hint" style="margin-top:0">${G('שתי שאלות קצרות, כדי שהתוכנית תהיה אפשרית באמת.')}</p>
    <label for="dw-hours">כמה שעות בשבוע אפשר להקדיש לחלום? <b id="dwHoursOut">${d.hours}</b></label><input id="dw-hours" type="range" min="1" max="25" value="${d.hours}">
    <label>כמה כסף אפשר להשקיע בדרך?</label><div class="chips">${MONEY.map((t, i) => `<label class="chip"><input type="radio" name="dw-money" value="${i}" ${d.money === i ? 'checked' : ''}><span>${esc(G(t))}</span></label>`).join('')}</div>
    <p class="note">${G('התוכנית תתבסס על ' + METHOD_HE[M()] + '.')}</p>
    <div class="actions"><button type="button" id="mk">${S.plan ? 'בנייה מחדש של המגדל' : 'בנו לי את המגדל'}</button><span id="mkMsg" class="note" role="status"></span></div></fieldset>`;
  if (S.plan || S._prevId) h += `<div class="actions"><button type="button" class="ghost" id="dwCancel">ביטול וחזרה למגדל</button></div>`;
  if (S.plan && S._editing) h += `<p class="note">${G('שים/י לב: בנייה מחדש מתחילה את המגדל הזה מההתחלה. רוצה חלום נוסף? יש כפתור "חלום חדש" למעלה.')}</p>`;
  return h + '</div>';
}
function bindWizard(rerender) {
  const d = S.draft;
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { S._dwStep = +b.dataset.go; rerender(); }));
  document.querySelectorAll('input[name=dw-when]').forEach(r => r.addEventListener('click', () => { d.when = r.value; S._dwStep = S._editing ? 1 : null; setTimeout(rerender, 180); }));
  document.querySelectorAll('input[name=dw-cat]').forEach(r => r.addEventListener('change', () => {
    if (S.dream && +r.value !== S.dream.cat && !d._cleared) { d.meaning = []; d.why = ''; d.meaningDone = false; d._cleared = true; }
    d.cat = +r.value; $('dwText').hidden = false; const t = $('dw-text'); t.placeholder = G(DREAM_CATS[d.cat][1]); t.focus();
  }));
  const t = $('dw-text'); if (t) {
    t.addEventListener('input', () => { d.text = t.value.trim(); if (S.dream && d.text !== S.dream.text && !d._cleared) { d.meaning = []; d.why = ''; d.meaningDone = false; d._cleared = true; } $('dwNext1').disabled = !(d.cat != null && d.text); });
    t.addEventListener('keydown', e => { if (e.key === 'Enter' && !$('dwNext1').disabled) { e.preventDefault(); $('dwNext1').click(); } });
  }
  $('dwNext1')?.addEventListener('click', () => { S._dwStep = null; rerender(); });
  const upd = () => { d.meaning = [...document.querySelectorAll('input[name=dw-mean]:checked')].map(i => +i.value); d.why = ($('dw-why')?.value || '').trim(); $('dwNext2').disabled = !(d.meaning.length || d.why); };
  $('dwNext2')?.addEventListener('click', () => { d.meaningDone = true; S._dwStep = null; rerender(); });
  $('dw-hours')?.addEventListener('input', e => { d.hours = +e.target.value; $('dwHoursOut').textContent = d.hours; });
  document.querySelectorAll('input[name=dw-money]').forEach(r => r.addEventListener('change', () => d.money = +r.value));
  document.querySelectorAll('input[name=dw-mean]').forEach(c => c.addEventListener('change', upd)); $('dw-why')?.addEventListener('input', upd);
  $('dwCancel')?.addEventListener('click', () => { S.draft = null; S._dwStep = null; S._editing = false; if (!S.plan && S._prevId) { loadTower(S._prevId); S._prevId = null; save(); } rerender(); });
  $('mk')?.addEventListener('click', buildPlan);
}
const TKEYS = ['dream', 'plan', 'done', 'doneAt', 'micro', 'foundation', 'roof', 'planAt'];
function towerOf() { const o = { id: S.dreamId }; TKEYS.forEach(k => o[k] = S[k] ?? null); return o; }
function stashActive() { if (!S.plan) return; if (!S.dreamId) S.dreamId = 'd' + Date.now(); const o = towerOf(); S.towers = (S.towers || []).filter(t => t.id !== o.id).concat([o]); }
function clearActive() { S.dream = null; S.plan = null; S.done = []; S.doneAt = {}; S.micro = {}; S.foundation = null; S.roof = null; S.planAt = null; S.dreamId = null; }
function loadTower(id) { const t = (S.towers || []).find(x => x.id === id); if (!t) return false; TKEYS.forEach(k => S[k] = t[k]); S.done = S.done || []; S.doneAt = S.doneAt || {}; S.micro = S.micro || {}; S.dreamId = id; return true; }
function allTowers() { if (S.plan && !S.dreamId) S.dreamId = 'd' + (S.planAt || Date.now()); const list = (S.towers || []).filter(t => t.id !== S.dreamId); if (S.plan) list.push(towerOf()); return list.sort((a, b) => (a.planAt || 0) - (b.planAt || 0)); }
function startNewDream() { stashActive(); S._prevId = S.dreamId; clearActive(); S.draft = null; S._dwStep = null; S._editing = false; save(); renderDream(); window.scrollTo(0, 0); }
function switchDream(id) { if (id === S.dreamId) return; stashActive(); loadTower(id); S.draft = null; S._editing = false; S._prevId = null; save(); renderDream(); window.scrollTo(0, 0); }
function skylineBar() {
  const list = allTowers(); if (!list.length) return '';
  return `<section class="skyline" aria-label="החלומות שלך"><span class="k">${G('החלומות שלך')}</span><div class="sk"><button type="button" class="tw add" id="newD">+ חלום חדש</button>${list.map(t => { const n = t.plan.steps.length, dn = (t.done || []).filter(i => i < n).length; return `<button type="button" class="tw" data-tw="${t.id}" ${t.id === S.dreamId ? 'aria-current="true"' : ''}><b>${esc((t.dream?.text || '').slice(0, 28))}</b><span>${dn}/${n} קומות</span></button>`; }).join('')}</div></section>`;
}
function bindSkyline() {
  document.querySelectorAll('[data-tw]').forEach(b => b.addEventListener('click', () => switchDream(b.dataset.tw)));
  $('newD')?.addEventListener('click', startNewDream);
}
const meaningText = d => [(d.meaning || []).map(i => G(MEANINGS[i])).join(', '), d.why].filter(Boolean).join('. ');

const PDAY = { 1: 'יום טוב להתחיל משהו חדש וליזום', 2: 'יום טוב לשתף פעולה ולבקש עזרה', 3: 'יום טוב לכתוב, לשתף ולהשמיע את הקול שלך', 4: 'יום טוב לעבודה שקטה ומסודרת', 5: 'יום טוב לנסות דרך אחרת ולצאת מהשגרה', 6: 'יום טוב לשתף את האנשים הקרובים אליך', 7: 'יום טוב ללמוד, לחקור ולחשוב לעומק', 8: 'יום טוב להחלטות מעשיות ולענייני כסף', 9: 'יום טוב לסגור קצוות ולשחרר מה שלא עובד' };
const MOON_EL = { 'אש': 'אנרגיה לפעולה ולהתחלות', 'אדמה': 'יום טוב לצעדים מעשיים ומדידים', 'אוויר': 'יום טוב לשיחות, ללמידה ולשיתוף', 'מים': 'יום טוב לחיבור רגשי ולהקשבה פנימית' };
const HDAYS = { 'חודש': 30, '3 חודשים': 90, 'חצי שנה': 182, 'שנה': 365, 'שנתיים ומעלה': 730 };
const dayKey = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const fmtDate = t => t.toLocaleDateString('he-IL', { day: 'numeric', month: 'short' });
function stepDate(i) {
  const n = S.plan.steps.length, H = HDAYS[S.dream?.when] || 90, start = new Date(S.planAt || Date.now()); start.setHours(9, 0, 0, 0);
  const off = i === 0 ? 0 : Math.round(H * i / Math.max(1, n - 1));
  const t = new Date(start); t.setDate(t.getDate() + off); return t;
}
function timingTips() {
  const tips = [];
  if (useN()) { const pd = personalDay(); tips.push({ k: `יום אישי ${pd}`, t: PDAY[pd] }); }
  if (useA()) {
    const sky = skyNow(), ms = sgn(sky.moon.sign);
    tips.push({ k: `הירח ב${ms.he}`, t: sky.moon.sign === S.chart.bodies.sun.sign ? 'הירח במזל השמש שלך: יום של חיוניות אישית, זמן טוב לצעד שדורש אומץ' : MOON_EL[ms.el] });
  }
  return tips.map(x => ({ k: x.k, t: G(x.t) }));
}
const BKIND = { 'חודש': { k: 'house', he: 'בית', w: 150, fh: 20 }, '3 חודשים': { k: 'building', he: 'בניין', w: 130, fh: 20 }, 'חצי שנה': { k: 'tower', he: 'מגדל', w: 112, fh: 22 }, 'שנה': { k: 'tower', he: 'מגדל', w: 104, fh: 24 }, 'שנתיים ומעלה': { k: 'sky', he: 'גורד שחקים', w: 92, fh: 26 } };
const bkind = () => BKIND[S.dream?.when] || BKIND['3 חודשים'];
function towerSVG2(total, done, found) {
  const K = bkind(), W = K.w, fh = K.fh, cx = 90, x0 = cx - W / 2, roofH = K.k === 'house' ? 34 : K.k === 'building' ? 16 : K.k === 'tower' ? 40 : 62;
  const top = roofH + 8, H = top + total * fh + 32, all = done === total && total > 0;
  const win = Math.max(3, Math.floor((W - 16) / 21));
  let s = `<svg viewBox="0 0 180 ${H}" role="img" aria-label="${K.he}: ${done} מתוך ${total} קומות נבנו">`;
  const ink = '#2f6f9a', soft = 'rgba(220,235,240,.45)', lightOn = all ? '#2f6f9a' : 'rgba(255,255,255,.06)';
  if (K.k === 'house') s += `<path d="M${x0 - 6} ${top} L${cx} 8 L${x0 + W + 6} ${top}Z" fill="${lightOn}" stroke="${soft}" stroke-linejoin="round"/>`;
  if (K.k === 'building') s += `<rect x="${cx - 22}" y="${top - 14}" width="44" height="14" rx="2" fill="${lightOn}" stroke="${soft}"/>`;
  if (K.k === 'tower') s += `<line x1="${cx}" y1="6" x2="${cx}" y2="${top - 14}" stroke="#8ff0ec" stroke-width="3" stroke-linecap="round"/><circle cx="${cx}" cy="6" r="4" fill="${all ? '#8ff0ec' : soft}"/><rect x="${cx - 24}" y="${top - 14}" width="48" height="14" fill="${lightOn}" stroke="${soft}"/>`;
  if (K.k === 'sky') s += `<line x1="${cx}" y1="4" x2="${cx}" y2="${top - 34}" stroke="#8ff0ec" stroke-width="2.5" stroke-linecap="round"/><circle cx="${cx}" cy="4" r="3.5" fill="${all ? '#8ff0ec' : soft}"/><rect x="${cx - 12}" y="${top - 34}" width="24" height="12" fill="${lightOn}" stroke="${soft}"/><rect x="${cx - 26}" y="${top - 22}" width="52" height="22" fill="${lightOn}" stroke="${soft}"/>`;
  for (let f = 0; f < total; f++) {
    const y = top + (total - 1 - f) * fh, lit = S.done.includes(f), cur = !lit && f === S.plan.steps.findIndex((q, i) => !S.done.includes(i));
    s += `<rect x="${x0}" y="${y}" width="${W}" height="${fh - 2}" rx="3" fill="${lit ? ink : 'rgba(255,255,255,.05)'}" stroke="${cur ? '#8ff0ec' : soft}" stroke-width="${cur ? 2 : 1}"/>`;
    const gap = (W - win * 12) / (win + 1);
    for (let w = 0; w < win; w++) s += `<rect class="lit" x="${x0 + gap + w * (12 + gap)}" y="${y + 5}" width="12" height="${fh - 12}" rx="1.5" fill="${lit ? '#e6f4ff' : 'rgba(255,255,255,.10)'}"/>`;
  }
  const litF = [...S.done].filter(f => f < total).sort((p, q) => p - q), curF = S.plan.steps.findIndex((q, i) => !S.done.includes(i));
  const spt = f => [x0 + 12 + ((f * 29) % Math.max(1, W - 24)), top + (total - 1 - f) * fh + (fh - 2) / 2];
  for (let i = 1; i < litF.length; i++) { const [p1, q1] = spt(litF[i - 1]), [p2, q2] = spt(litF[i]); s += `<line x1="${p1}" y1="${q1}" x2="${p2}" y2="${q2}" stroke="#e6f4ff" stroke-width="1.2" opacity=".9"/>`; }
  if (litF.length && curF >= 0 && curF < total) { const [p1, q1] = spt(litF[litF.length - 1]), [p2, q2] = spt(curF); s += `<line x1="${p1}" y1="${q1}" x2="${p2}" y2="${q2}" stroke="#8ff0ec" stroke-width="1" stroke-dasharray="2 3" opacity=".7"/>`; }
  litF.forEach((f, i) => { const [p, q] = spt(f); s += `<circle class="cg" cx="${p}" cy="${q}" r="6.5" fill="#e6f4ff" style="--l:-${i * .7}s"/><circle cx="${p}" cy="${q}" r="${i === litF.length - 1 ? 3.2 : 2.5}" fill="#ffffff"/>`; });
  if (curF >= 0 && curF < total) { const [p, q] = spt(curF); s += `<circle cx="${p}" cy="${q}" r="2" fill="#8ff0ec" opacity=".75"/>`; }
  const by = top + total * fh;
  s += `<rect x="${x0 - 14}" y="${by}" width="${W + 28}" height="12" rx="3" fill="${found ? '#cfe6ff' : 'rgba(255,255,255,.05)'}" stroke="#cfe6ff" stroke-dasharray="${found ? '' : '4 3'}"/>`;
  const px = [0, 1, 2, 3].map(q => x0 - 6 + q * (W + 12) / 3);
  s += px.map(x => `<rect x="${x - 3}" y="${by + 12}" width="6" height="14" fill="rgba(207,230,255,.55)"/>`).join('') + `<path d="M${x0 - 24} ${by + 27} Q90 ${by + 25} ${x0 + W + 24} ${by + 27}" fill="none" stroke="#dfe3e8" stroke-width="1.4" stroke-linecap="round"/></svg>`;
  return s;
}
function miniBuilding(when) {
  const k = BKIND[when].k, p = { house: '<path d="M8 22 L20 10 L32 22"/><rect x="11" y="22" width="18" height="14"/>', building: '<rect x="12" y="10" width="16" height="26"/><path d="M15 15h3M22 15h3M15 21h3M22 21h3M15 27h3M22 27h3"/>', tower: '<path d="M20 2v6"/><rect x="15" y="8" width="10" height="5"/><rect x="13" y="13" width="14" height="23"/><path d="M16 18h2M22 18h2M16 23h2M22 23h2M16 28h2M22 28h2"/>', sky: '<path d="M20 0v6"/><rect x="17" y="6" width="6" height="4"/><rect x="15" y="10" width="10" height="5"/><rect x="14" y="15" width="12" height="21"/><path d="M17 19h2M21 19h2M17 24h2M21 24h2M17 29h2M21 29h2"/>' }[k];
  return `<svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true" fill="none" stroke="#8ff0ec" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${p}<path d="M4 36.5h32"/></svg>`;
}
function nightWindows() {
  const days = 14, set = new Set(S.checkins.map(c => c.date)), cells = [];
  for (let i = days - 1; i >= 0; i--) { const t = new Date(); t.setDate(t.getDate() - i); const k = t.toISOString().slice(0, 10); cells.push({ on: set.has(k), today: i === 0, label: fmtDate(t) }); }
  const lit = cells.filter(c => c.on).length;
  return `<div class="night" aria-label="${lit} חלונות דולקים ב-14 הימים האחרונים"><div class="nw">${cells.map(c => `<i class="${c.on ? 'on' : ''}${c.today ? ' td' : ''}" title="${c.label}"></i>`).join('')}</div>
    <span>${lit ? `${lit} חלונות דולקים ב-14 הימים האחרונים` : G('כל צ׳ק-אין מדליק חלון. נתחיל היום?')}</span></div>`;
}
function roofView() {
  const P = S.plan, R = S.roof || {}, first = S.planAt || Date.now(), lastT = Math.max(...Object.values(S.doneAt || {}), first);
  const daysTook = Math.max(1, Math.round((lastT - first) / 864e5)), ci = S.checkins.filter(c => new Date(c.date).getTime() >= first - 864e5).length;
  return `<section class="roof"><span class="k">${G('הגג · התצפית שלך')}</span><h2>${G('הגעת לגג. ' + bkind().he + ' שלם עומד על היסוד שלך.')}</h2>
    <div class="rstats"><div><b>${P.steps.length}</b><span>קומות</span></div><div><b>${daysTook}</b><span>ימים</span></div><div><b>${ci}</b><span>צ׳ק-אין</span></div></div>
    <ol class="rlist">${P.steps.map((s, i) => `<li><span>${i + 1}</span>${esc(s.title)}${S.doneAt?.[i] ? `<em>${fmtDate(new Date(S.doneAt[i]))}</em>` : ''}</li>`).join('')}</ol>
    <label for="rView">${G('מה רואים מכאן? מה השתנה אצלך?')}</label><textarea id="rView" maxlength="400">${esc(R.view || '')}</textarea>
    <label for="rLearn">${G('מה למדת על עצמך בדרך?')}</label><textarea id="rLearn" maxlength="400">${esc(R.learn || '')}</textarea>
    <div class="actions"><button type="button" id="rSave">${R.at ? 'עדכון התצפית' : 'שמירת התצפית'}</button><button type="button" class="ghost" id="newDream">${G('לבנות את המגדל הבא')}</button><span class="note" id="rMsg" role="status"></span></div></section>`;
}
function icsFor(idx) {
  const z = n => String(n).padStart(2, '0'), stamp = t => `${t.getFullYear()}${z(t.getMonth() + 1)}${z(t.getDate())}T${z(t.getHours())}${z(t.getMinutes())}00`;
  const e = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const ev = idx.map(i => { const s = S.plan.steps[i], t = stepDate(i), t2 = new Date(t.getTime() + 30 * 60000);
    return ['BEGIN:VEVENT', `UID:skyscrapp-${S.planAt}-${i}@skyscrapp`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(t)}`, `DTEND:${stamp(t2)}`, `SUMMARY:${e(`Skyscrapp · קומה ${i + 1}: ${s.title}`)}`, `DESCRIPTION:${e(s.action + (s.time ? ` (${s.time})` : ''))}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT10M', `DESCRIPTION:${e(s.title)}`, 'END:VALARM', 'END:VEVENT'].join('\r\n'); });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Skyscrapp//floor by floor//HE', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
}
let dlP = null;
const getDl = () => dlP || (dlP = (typeof claude !== 'undefined' && claude.use) ? claude.use('downloads').catch(() => null) : Promise.resolve({ save: async o => webDownload(o.filename, o.data) }));
async function saveIcs(idx, msgEl) {
  const dl = await getDl();
  if (!dl) { msgEl.textContent = 'הוספה ליומן זמינה בדף שפורסם.'; return; }
  try { await dl.save({ filename: idx.length > 1 ? 'skyscrapp-all-floors.ics' : `skyscrapp-floor-${idx[0] + 1}.ics`, data: icsFor(idx) }); msgEl.textContent = G('נשמר. פתח/י את הקובץ כדי להוסיף ליומן.'); }
  catch (e) { msgEl.textContent = 'הקובץ לא נשמר.'; }
}
function weekly() {
  const now = Date.now(), wk = 7 * 864e5;
  const floors = Object.values(S.doneAt || {}).filter(t => now - t < wk).length;
  const checks = S.checkins.filter(c => now - new Date(c.date).getTime() < wk);
  const mc = {}; checks.forEach(c => mc[c.mood] = (mc[c.mood] || 0) + 1);
  const topMood = Object.entries(mc).sort((a, b) => b[1] - a[1])[0];
  const next = S.plan.steps.findIndex((s, i) => !S.done.includes(i));
  let msg = floors ? `${floors === 1 ? 'קומה אחת נבנתה' : floors + ' קומות נבנו'} השבוע. כל הכבוד.` : 'השבוע עוד לא נבנתה קומה, וזה בסדר. מגדל שנבנה לאט עדיין נבנה.';
  if (topMood && LOW_MOODS.includes(MOODS[topMood[0]])) msg += ' השבוע היה כבד יותר, אז הקומה הבאה יכולה להתחיל ב-10 דקות.';
  return { floors, checks: checks.length, msg: G(msg), next };
}
function partialProfile() { const p = S.p; return (useA() && !p.time) || !(p.traits || []).length; }
function renderDream() {
  const o = $('dreamOut');
  if (!S.p) { o.innerHTML = `<div class="empty"><p>${G('קודם נכיר: מלא/י את הפרופיל, ואז נבנה את התוכנית.')}</p><a href="#profile"><button type="button">לפרופיל</button></a></div>`; return; }
  if (!S.chart) compute();
  if (!S.plan || S._editing) { o.innerHTML = (S._editing ? '' : skylineBar()) + dreamWizard(); bindWizard(renderDream); bindSkyline(); return; }
  if (!S.planAt) S.planAt = Date.now();
  S.doneAt = S.doneAt || {}; S.micro = S.micro || {};
  const d = S.dream || {}, P = S.plan, total = P.steps.length, done = S.done.filter(i => i < total).length;
  const last = S.checkins[S.checkins.length - 1], hasToday = last && last.date === new Date().toISOString().slice(0, 10);
  const next = P.steps.findIndex((s, i) => !S.done.includes(i));
  const low = hasToday ? LOW_MOODS.includes(MOODS[last.mood]) : false;
  const tips = timingTips(), W = weekly();
  let focus;
  if (!S.foundation) {
    focus = `<section class="focus"><span class="k">${G('קומת היסוד · עכשיו · 3 דקות')}</span><h2>${G('כתוב/י את החלום כאילו הוא כבר קרה')}</h2>
      <p class="why">${G('משפט אחד, בזמן הווה. זה היסוד שעליו נבנה המגדל, והוא יחכה לך כאן בכל כניסה.')}</p>
      <textarea id="fText" maxlength="220" placeholder="${esc(G('למשל: יש לי סטודיו קטן לקרמיקה, ואני יוצר/ת בו כל שבוע'))}"></textarea>
      <div class="actions"><button type="button" id="fGo" disabled>הנחתי את היסוד</button></div></section>`;
  } else if (next < 0) {
    focus = roofView();
  } else {
    const s = P.steps[next], mic = S.micro[next];
    focus = `<section class="focus"><span class="k">${G('המשימה שלך עכשיו')} · קומה ${next + 1} · עד ${fmtDate(stepDate(next))}</span><h2>${esc(s.title)}</h2>
      <div class="meta">${s.time ? `<span class="pill">${esc(s.time)}</span>` : ''}${s.cost ? `<span class="pill">${esc(s.cost)}</span>` : ''}</div>
      <p>${esc(s.action)}</p>${low ? `<p class="soft">${G('היום מספיקה גרסה קטנה: 10 דקות, רק להתחיל.')}</p>` : ''}
      ${tips.length ? `<div class="tips">${tips.map(t => `<div><b>${esc(t.k)}</b> ${esc(t.t)}</div>`).join('')}</div>` : ''}
      ${mic ? `<div class="micro"><span class="k">${G('בקטן יותר')}</span>${mic.items.map((m, j) => `<label class="check"><input type="checkbox" data-m="${j}" ${m.done ? 'checked' : ''}> ${esc(m.t)}</label>`).join('')}${mic.tip ? `<p class="why">${esc(mic.tip)}</p>` : ''}</div>` : ''}
      <div class="actions"><button type="button" id="sDone">${mic && mic.items.every(m => m.done) ? 'הקומה נבנתה' : 'בוצע'}</button><button type="button" class="ghost" id="sStuck">${mic ? 'עדיין תקוע/ה' : 'נתקעתי'}</button><button type="button" class="ghost" id="sCal">הוספה ליומן</button><span class="note" id="sMsg" role="status"></span></div></section>`;
  }
  o.innerHTML = `
  ${skylineBar()}
  <div class="plan"><div>
    ${S.foundation ? `<blockquote class="found">${esc(S.foundation.text)}</blockquote>` : ''}
    ${focus}
    <details class="dmore"${S._more ? ' open' : ''}><summary>${G('עמודי התווך, השבוע וכל הקומות')}</summary>
    <div class="pstrip" aria-label="עמודי התווך שלך">${destinyCards().map(c => `<button type="button" class="pk" data-pk="${c.id}" aria-haspopup="dialog" aria-expanded="false"><span>${esc(c.k)} <i aria-hidden="true">?</i></span><b>${esc(c.title)}</b></button>`).join('')}</div>
    <section class="weekly"><span class="k">השבוע שלך</span><p>${esc(W.msg)}</p><div class="meta"><span class="pill">${W.floors} קומות</span><span class="pill">${W.checks} צ׳ק-אין</span>${W.next >= 0 ? `<span class="pill">הבאה: ${fmtDate(stepDate(W.next))}</span>` : ''}</div></section>
    <details class="allf"><summary>כל הקומות (${done}/${total}) · ${esc(d.text)}</summary>
      <div class="summary"><div class="meta"><span class="pill">${esc(d.when || '')}</span>${d.cat != null ? `<span class="pill">${esc(DREAM_CATS[d.cat][0])}</span>` : ''}</div>${(d.meaning && d.meaning.length) || d.why ? `<p class="why">${G('המשמעות עבורך')}: ${esc(meaningText(d))}</p>` : ''}<p>${esc(P.summary)}</p>${P.purpose ? `<p class="why">${esc(P.purpose)}</p>` : ''}${partialProfile() ? `<p class="note">${G('התוכנית תשתפר ככל שתוסיף/י פרטים.')} <a href="#profile" data-deep="1">העמקת היסודות</a></p>` : ''}</div>
      <ol class="steps">${P.steps.map((s, i) => `<li class="${S.done.includes(i) ? 'done' : ''}"><div class="dot">${i + 1}</div><div class="step">
        <h3>${esc(s.title)}</h3><div class="meta"><span class="pill">עד ${fmtDate(stepDate(i))}</span>${s.time ? `<span class="pill">${esc(s.time)}</span>` : ''}${s.cost ? `<span class="pill">${esc(s.cost)}</span>` : ''}</div>
        <p>${esc(s.action)}</p>${s.why ? `<p class="why">${esc(s.why)}</p>` : ''}${s.star ? `<div class="star">${sym('✦')} ${esc(s.star)}</div>` : ''}
        <label class="check"><input type="checkbox" data-i="${i}" ${S.done.includes(i) ? 'checked' : ''}> בוצע</label></div></li>`).join('')}</ol>
      ${P.local ? `<p class="note">זו תוכנית בסיסית. בדף שפורסם, Claude בונה תוכנית אישית לגמרי לחלום שלך.</p>` : ''}
      <div class="actions"><button type="button" class="ghost" id="allCal">כל הקומות ליומן</button><button type="button" class="ghost" id="dEdit">עריכת החלום הזה</button><button type="button" class="ghost" id="dDel">הסרת החלום</button><span class="note" id="aMsg"></span></div>
    </details>
    </details>
  </div>
  <aside class="today">
    <div class="tower">${towerSVG2(total, done, !!S.foundation)}<span class="note">על 4 עמודי התווך שלך</span><b>${done === total ? bkind().he + ' הושלם' : `${bkind().he} · קומה ${done} מתוך ${total}`}</b>${S.foundation ? '' : '<span class="note">היסוד עוד לא הונח</span>'}</div>
    ${nightWindows()}
    <h3>${G('איך את/ה היום?')}</h3><div class="chips">${MOODS.map((t, i) => `<label class="chip"><input type="radio" name="tmood" value="${i}" ${hasToday && last.mood === i ? 'checked' : ''}><span>${esc(G(t))}</span></label>`).join('')}</div>
    <div class="actions"><button type="button" id="tgo">הצעד שלי להיום</button></div>
    <div class="tstep" id="tOut" ${hasToday ? '' : 'hidden'}>${hasToday ? esc(last.text) : ''}</div>
  </aside></div>`;
  const markDone = (i, on) => { S.done = on ? [...new Set([...S.done, i])] : S.done.filter(x => x !== i); if (on) S.doneAt[i] = Date.now(); else delete S.doneAt[i]; save(); renderDream(); };
  o.querySelectorAll('input[data-i]').forEach(cb => cb.addEventListener('change', () => { const keep = o.querySelector('.allf').open; markDone(+cb.dataset.i, cb.checked); if (keep) o.querySelector('.allf').open = true; }));
  $('tgo').addEventListener('click', todayStep);
  bindSkyline();
  { const dm = o.querySelector('.dmore'); if (dm) dm.addEventListener('toggle', () => { S._more = dm.open; }); }
  $('dDel').addEventListener('click', () => {
    const b = $('dDel'); if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = G('בטוח/ה? לחיצה נוספת תסיר'); return; }
    const id = S.dreamId; S.towers = (S.towers || []).filter(t => t.id !== id); clearActive();
    const rest = (S.towers || []).sort((a, b) => (b.planAt || 0) - (a.planAt || 0)); if (rest[0]) loadTower(rest[0].id);
    save(); renderDream(); window.scrollTo(0, 0);
  });
  $('dEdit').addEventListener('click', () => { S.draft = null; S._dwStep = 0; S._editing = true; renderDream(); window.scrollTo(0, 0); });
  $('allCal').addEventListener('click', () => saveIcs(P.steps.map((s, i) => i).filter(i => !S.done.includes(i)), $('aMsg')));
  const ft = $('fText'); if (ft) {
    ft.addEventListener('input', () => $('fGo').disabled = ft.value.trim().length < 4);
    $('fGo').addEventListener('click', () => { S.foundation = { text: ft.value.trim(), at: Date.now() }; save(); renderDream(); });
  }
  $('rSave')?.addEventListener('click', () => { S.roof = { view: $('rView').value.trim(), learn: $('rLearn').value.trim(), at: Date.now() }; save(); $('rMsg').textContent = 'התצפית נשמרה.'; });
  $('newDream')?.addEventListener('click', startNewDream);
  if ($('sDone')) {
    $('sDone').addEventListener('click', () => markDone(next, true));
    $('sCal').addEventListener('click', () => saveIcs([next], $('sMsg')));
    $('sStuck').addEventListener('click', () => stuck(next));
    o.querySelectorAll('input[data-m]').forEach(cb => cb.addEventListener('change', () => { S.micro[next].items[+cb.dataset.m].done = cb.checked; save(); renderDream(); }));
  }
}
async function stuck(i) {
  const s = S.plan.steps[i], btn = $('sStuck'), msg = $('sMsg'); btn.disabled = true; msg.innerHTML = 'מפרק לצעדים קטנים<span class="spin"></span>';
  const prev = S.micro[i]?.items?.map(m => m.t) || [];
  const prompt = `${aiRules()}\n\nפרופיל: ${JSON.stringify(profileBrief())}\nהחלום: ${S.dream.text}\nהאדם נתקע בצעד: ${JSON.stringify(s)}\n${prev.length ? `כבר הצענו: ${prev.join(' | ')}. הצע/י משהו קטן וקל עוד יותר, או דרך עוקפת.` : ''}\nפרק/י את הצעד ל-3 פעולות זעירות, כל אחת עד 10 דקות ועד 12 מילים, שאפשר להתחיל מיד. הוסף/י משפט עידוד קצר אחד (tip). החזר/י JSON בלבד: {"micro":["","",""],"tip":""}`;
  let r;
  try { r = await askJSON(prompt); if (!r || !Array.isArray(r.micro) || r.micro.length < 2) throw 0; }
  catch (e) {
    const first = (s.action || '').split(/[,.:]/)[0];
    r = prev.length ? { micro: [`2 דקות: לפתוח את מה שצריך לצעד ולהסתכל עליו, בלי לעשות כלום`, `לכתוב משפט אחד: מה הדבר הכי קטן שאפשר לעשות כאן?`, `לשאול אדם אחד: איך היית עושה את זה?`], tip: 'גם להסתכל על המשימה זו התקדמות.' }
      : { micro: [`5 דקות: לכתוב מה בדיוק מפריע בצעד הזה`, `10 דקות: רק ההתחלה של "${first.slice(0, 40)}"`, `לשלוח הודעה לאדם אחד ולבקש עצה או עזרה`], tip: 'לא צריך לסיים היום. רק לזוז.' };
  }
  S.micro[i] = { items: r.micro.slice(0, 3).map(t => ({ t: G(String(t)), done: false })), tip: G(String(r.tip || '')) };
  save(); renderDream();
}
async function buildPlan() {
  const d = S.draft;
  S.dream = { when: d.when, cat: d.cat, text: d.text, meaning: d.meaning.slice(), why: d.why, hours: d.hours, money: d.money };
  S.p.hours = d.hours; if (d.money != null) S.p.money = d.money;
  $('mk').disabled = true; $('mkMsg').innerHTML = 'בונה את המגדל שלך<span class="spin"></span>';
  const tie = { astro: 'לנתון אחד ממפת הלידה (כוכב, מזל, בית או היבט)', num: 'לנתון נומרולוגי אחד (מספר בשמו)', both: 'לנתון אחד מהמפה או מהמספרים, לסירוגין' }[M()];
  const prompt = `${aiRules()}\n\nאת/ה מאמן/ת הגשמת חלומות מעשי/ת. הפרופיל:\n${JSON.stringify(profileBrief())}\n\nאופק זמן: ${S.dream.when}\nתחום: ${DREAM_CATS[S.dream.cat]?.[0] || ''}\nהחלום: ${S.dream.text}\nהמשמעות של החלום עבורו/ה: ${meaningText(S.dream) || 'לא צוין'}\n\nבנה/בני תוכנית של 6 עד 9 צעדים מסודרים, מהקטן והקל אל הגדול, כמו קומות של מגדל, שמתאימה לאופק הזמן. האפליקציה כבר מבקשת מהאדם לכתוב את החלום במשפט אחד (קומת היסוד), אז אל תכלול/י צעד כזה. הצעד הראשון חייב להיות אפשרי היום ב-15 דקות. כל צעד מעשי ומדיד, מתאים לתקציב ולזמן שצוינו, ומחזק את המשמעות שהאדם בחר. חבר/י כל צעד בעדינות ${tie} בשדה star, במשפט אחד שמזכיר את הנתון בשמו.\nהחזר/י JSON בלבד בצורה: {"summary":"2 משפטים על הגישה","purpose":"משפט אחד שמחבר את החלום והמשמעות שלו לייעוד","steps":[{"title":"עד 6 מילים","action":"מה בדיוק לעשות, 1-2 משפטים","why":"משפט קצר","time":"למשל 20 דקות","cost":"חינם / עד 50 ש״ח וכו׳","star":"משפט אחד"}]}`;
  let plan;
  try { plan = await askJSON(prompt); if (!plan || !Array.isArray(plan.steps) || !plan.steps.length) throw 0; }
  catch (err) { plan = localPlan(S.dream); }
  S.plan = plan; S.done = []; S.doneAt = {}; S.micro = {}; S.planAt = Date.now(); if (!S.dreamId) S.dreamId = 'd' + S.planAt; S._prevId = null; S.draft = null; S._dwStep = null; S._editing = false; save(); renderDream(); window.scrollTo(0, 0);
}
