/* ===== Today: daily card + decision compass ===== */
const P_THEME = { sun: 'הביטחון והאנרגיה שלך', moon: 'הרגשות והצרכים שלך', mercury: 'המחשבה והשיחות שלך', venus: 'הקשרים, הטעם והכסף', mars: 'האומץ והפעולה שלך' };
const DO_HARM = { sun: 'לקחת יוזמה ולהיראות', moon: 'לטפל בעצמך ולהקשיב לבטן', mercury: 'לכתוב, ללמוד ולשלוח את ההודעה ההיא', venus: 'להיפגש, לשתף פעולה ולטפח', mars: 'לעשות את הצעד שדורש אומץ' };
const DO_TENSE = { sun: 'לבחור קרב אחד ולא להילחם על כל דבר', moon: 'לא להחליט מתוך רגש סוער, ולחכות לערב', mercury: 'לקרוא פעמיים לפני ששולחים', venus: 'לא לקנות או להבטיח מתוך דחף', mars: 'לתעל את האנרגיה לפעולה אחת ממוקדת' };
const PDAY_DO = { 1: 'להתחיל משהו קטן וחדש', 2: 'לבקש עזרה או לשתף מישהו', 3: 'לכתוב, לשתף או להשמיע את הקול שלך', 4: 'לסדר, לתכנן ולהתקדם בשקט', 5: 'לנסות דרך אחרת', 6: 'להקדיש זמן לאנשים הקרובים', 7: 'ללמוד משהו ולחשוב לעומק', 8: 'לקבל החלטה מעשית', 9: 'לסגור קצה פתוח אחד' };
const DCATS = [
  { k: 'start', he: 'להתחיל משהו חדש', pd: [1, 5], el: ['אש'], q: 'מה הדבר הכי קטן שאפשר להתחיל בו, בלי לחכות שהכול יהיה מושלם?' },
  { k: 'money', he: 'כסף והוצאה', pd: [8, 4], el: ['אדמה'], q: 'אם ההוצאה הזו לא תחזיר את עצמה, האם עדיין אהיה שלם/ה איתה?' },
  { k: 'talk', he: 'שיחה או הודעה חשובה', pd: [3, 5, 2], el: ['אוויר'], q: 'מה המשפט האחד שאני הכי רוצה שהצד השני ישמע?' },
  { k: 'love', he: 'זוגיות ומשפחה', pd: [2, 6], el: ['מים'], q: 'מה אני באמת צריך/ה כאן, ומה אני מפחד/ת לבקש?' },
  { k: 'work', he: 'עבודה וקריירה', pd: [4, 8, 1], el: ['אדמה', 'אש'], q: 'איך ההחלטה הזו תיראה בעוד שנה, כשאסתכל אחורה?' },
  { k: 'other', he: 'משהו אחר', pd: [1, 3, 8], el: [], q: 'אם הייתי ממליץ/ה לחבר טוב במצב שלי, מה הייתי אומר/ת לו?' }
];
const WD = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

function pDayFor(t) { const [y, m, d] = S.p.date.split('-').map(Number); const dn = dateNumbers(y, m, d, t); return reduce(dn.personalMonth + t.getDate(), false).v; }
function skyAt(t) { const tt = new Date(t); tt.setHours(12, 0, 0, 0); const dd = jdFromUTC(tt.getTime()) - 2451543.5; return { L: longitudes(dd), L1: longitudes(dd + 1) }; }
function moonAspect(L) {
  const B = S.chart.bodies; let best = null;
  for (const k of ['sun', 'moon', 'mercury', 'venus', 'mars']) {
    const sep = Math.abs(((L.moon - B[k].lon + 540) % 360) - 180);
    for (const [a, ang, orb] of [['conj', 0, 7], ['sext', 60, 4], ['sq', 90, 6], ['tri', 120, 6], ['opp', 180, 7]]) {
      const o = Math.abs(sep - ang); if (o <= orb && (!best || o < best.orb)) best = { k, a, orb: o };
    }
  }
  return best;
}
function dayReading(t = new Date()) {
  const { L, L1 } = skyAt(t), out = { pd: useN() ? pDayFor(t) : null, moonSign: Math.floor(L.moon / 30) };
  const el = (((L.moon - L.sun) % 360) + 360) % 360;
  out.phase = el < 14 || el > 346 ? 'new' : el > 166 && el < 194 ? 'full' : null;
  out.mercRx = (((L1.mercury - L.mercury + 540) % 360) - 180) < 0;
  out.asp = useA() ? moonAspect(L) : null;
  out.harm = out.asp ? ['conj', 'sext', 'tri'].includes(out.asp.a) && !(out.asp.a === 'conj' && out.asp.k === 'mars') : null;
  return out;
}
function dayText(r) {
  const ms = sgn(r.moonSign);
  let head, doIt, why = [];
  if (useN()) { head = `יום אישי ${r.pd}: ${PDAY[r.pd]}.`; doIt = PDAY_DO[r.pd]; why.push(`יום אישי ${r.pd} מחושב מיום וחודש הלידה שלך יחד עם התאריך של היום.`); }
  if (useA()) {
    if (r.asp) {
      const line = r.harm ? `הירח תומך היום ב${P_THEME[r.asp.k]}` : `הירח מאתגר היום את ${P_THEME[r.asp.k]}`;
      const d2 = r.harm ? DO_HARM[r.asp.k] : DO_TENSE[r.asp.k];
      if (!useN()) { head = line + '.'; doIt = d2; } else doIt = d2;
      why.push(`הירח במזל ${ms.he} יוצר היום ${ASP_HE[r.asp.a][0]} ל${BODIES[r.asp.k].he} שבמפת הלידה שלך (${ASP_HE[r.asp.a][1]}).`);
    } else {
      if (!useN()) { head = `הירח במזל ${ms.he}: ${MOON_EL[ms.el]}.`; doIt = 'להתקדם בקצב רגיל, בלי לחץ'; }
      why.push(`הירח נמצא היום במזל ${ms.he}, ${MOON_EL[ms.el]}.`);
    }
    if (r.phase === 'new') why.push('ירח חדש: זמן טוב להתחיל קומה חדשה.');
    if (r.phase === 'full') why.push('ירח מלא: זמן טוב לסיים, לסכם ולחגוג את מה שנבנה.');
    if (r.mercRx) why.push('מרקורי בנסיגה: תקופה טובה לשפץ, לחזור ולתקן. פחות מתאים לחתום ולהשיק.');
  }
  return { head: G(head), doIt: G(doIt), why: why.map(x => G(x)) };
}
function bestDays(cat) {
  const days = [];
  for (let i = 0; i < 7; i++) {
    const t = new Date(); t.setDate(t.getDate() + i); const r = dayReading(t);
    let s = 0;
    if (useN() && cat.pd.includes(r.pd)) s += 2;
    if (useA() && cat.el.includes(sgn(r.moonSign).el)) s += 1;
    if (useA() && r.asp) s += r.harm ? 1 : -1;
    if (useA() && r.mercRx && (cat.k === 'talk' || cat.k === 'start')) s -= 1;
    if (useA() && r.phase === 'new' && cat.k === 'start') s += 1;
    days.push({ i, t, r, s });
  }
  const best = days.slice().sort((a, b) => b.s - a.s || a.i - b.i)[0];
  return { today: days[0], best };
}
function compassLocal(cat, text) {
  const n = S.num, B = S.chart.bodies, { today, best } = bestDays(cat);
  const approach = [];
  if (useN()) approach.push(`עם שביל גורל ${n.life.v} את/ה מחליט/ה הכי טוב ${NUM[n.life.v].p.replace(/^חלומות מתגשמים אצלך /, '')}`);
  if (useA()) approach.push(`מרקורי ב${sgn(B.mercury.sign).he} נותן לך חשיבה בסגנון ${sgn(B.mercury.sign).style}, ושבתאי ב${sgn(B.saturn.sign).he} מזכיר ${sgn(B.saturn.sign).growth}`);
  const why = [];
  if (useN()) why.push(`יום אישי ${best.r.pd}`); if (useA()) why.push(`הירח ב${sgn(best.r.moonSign).he}`);
  const timing = best.i === 0 || best.s <= today.s ? `היום מתאים (${why.join(', ')}).` : `היום אפשר, אבל יום ${WD[best.t.getDay()]}, ${fmtDate(best.t)}, מתאים יותר (${why.join(', ')}).`;
  const m = S.dream?.meaning?.length ? `וגם: האם זה מקרב אותי ל${G(MEANINGS[S.dream.meaning[0]])}?` : '';
  return { approach: G(approach.join('. ') + '.'), timing: G(timing), question: G(cat.q + (m ? ' ' + m : '')), step: G(best.i === 0 ? 'לכתוב עכשיו, בשתי דקות, מה בדיוק ההחלטה ומה האפשרויות.' : `להכין היום את מה שצריך, ולסמן ביומן את יום ${WD[best.t.getDay()]} לביצוע.`), best };
}
async function runCompass() {
  const sel = document.querySelector('input[name=dcat]:checked'), msg = $('cMsg'), out = $('cOut');
  if (!sel) { msg.textContent = G('בחר/י קודם על מה ההחלטה.'); return; }
  const cat = DCATS[+sel.value], text = $('cText').value.trim();
  msg.innerHTML = 'מתייעץ עם המפה<span class="spin"></span>'; $('cGo').disabled = true;
  const base = compassLocal(cat, text);
  let res = base;
  try {
    const prompt = `${aiRules()}\n\nפרופיל: ${JSON.stringify(profileBrief())}\nסוג ההחלטה: ${cat.he}\nההתלבטות: ${text || 'לא פורטה'}\nנתוני תזמון שחושבו (אל תשנה/י תאריכים או מספרים): ${base.timing}\nזו החלטה של האדם. עזור/עזרי לו לחשוב, אל תחליט/י במקומו. בעניני כסף, בריאות או משפט הזכר/י בקצרה שכדאי להתייעץ גם עם איש מקצוע.\nהחזר/י JSON בלבד: {"approach":"משפט אחד: איך המפה שלו ניגשת להחלטה כזו, עם שם הנתון","timing":"משפט אחד על התזמון, מבוסס רק על הנתונים שחושבו","question":"שאלה אחת לעצמו","step":"צעד אחד קטן להיום"}`;
    const r = await askJSON(prompt);
    if (r && r.approach && r.timing) res = { ...base, approach: String(r.approach), timing: String(r.timing), question: String(r.question || base.question), step: String(r.step || base.step) };
  } catch (e) { }
  out.hidden = false;
  out.innerHTML = `${[['איך המפה שלך ניגשת לזה', res.approach], ['התזמון', res.timing], ['שאלה לעצמך', res.question], ['צעד אחד להיום', res.step]].map(([k, v]) => `<div class="crow"><span>${k}</span><p>${esc(v)}</p></div>`).join('')}
    ${['money', 'love', 'work'].includes(cat.k) ? `<p class="note">${G('ההחלטה שלך. המפה עוזרת לחשוב, ובהחלטות כספיות, משפטיות או רפואיות כדאי להתייעץ גם עם איש מקצוע.')}</p>` : ''}
    ${res.best.i > 0 ? `<div class="actions"><button type="button" class="ghost" id="cCal">הוספת יום ${WD[res.best.t.getDay()]} ליומן</button><span class="note" id="cCalMsg"></span></div>` : ''}`;
  $('cCal')?.addEventListener('click', () => saveDayIcs(res.best.t, `Skyscrapp · ${cat.he}${text ? ': ' + text.slice(0, 60) : ''}`, res.step, $('cCalMsg')));
  S.decisions = (S.decisions || []).concat([{ at: Date.now(), cat: cat.k, text, res: { approach: res.approach, timing: res.timing, question: res.question, step: res.step } }]).slice(-20); save();
  msg.textContent = ''; $('cGo').disabled = false;
}
async function saveDayIcs(t, title, desc, msgEl) {
  const z = n => String(n).padStart(2, '0'), d = new Date(t); d.setHours(9, 0, 0, 0); const d2 = new Date(d.getTime() + 30 * 60000);
  const st = x => `${x.getFullYear()}${z(x.getMonth() + 1)}${z(x.getDate())}T${z(x.getHours())}${z(x.getMinutes())}00`;
  const e = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Skyscrapp//floor by floor//HE', 'BEGIN:VEVENT', `UID:skyscrapp-c-${d.getTime()}@skyscrapp`, `DTSTAMP:${st(new Date())}`, `DTSTART:${st(d)}`, `DTEND:${st(d2)}`, `SUMMARY:${e(title)}`, `DESCRIPTION:${e(desc)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT10M', `DESCRIPTION:${e(title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const dl = await getDl(); if (!dl) { msgEl.textContent = 'הוספה ליומן זמינה בדף שפורסם.'; return; }
  try { await dl.save({ filename: 'skyscrapp-day.ics', data: ics }); msgEl.textContent = G('נשמר. פתח/י את הקובץ כדי להוסיף ליומן.'); } catch (x) { msgEl.textContent = 'הקובץ לא נשמר.'; }
}
function renderToday() {
  const o = $('todayOut');
  if (!S.p) { o.innerHTML = `<div class="empty"><p>${G('קודם נכיר: מלא/י את הפרופיל.')}</p><a href="#profile"><button type="button">לפרופיל</button></a></div>`; return; }
  if (!S.chart) compute();
  const r = dayReading(), T = dayText(r), now = new Date(), first = S.p.name.trim().split(/\s+/)[0];
  const P = S.plan, next = P ? P.steps.findIndex((s, i) => !S.done.includes(i)) : -1;
  o.innerHTML = `
  <div class="thd"><p class="tdate">${G((now.getHours() < 5 ? 'לילה טוב' : now.getHours() < 12 ? 'בוקר טוב' : now.getHours() < 17 ? 'צהריים טובים' : now.getHours() < 21 ? 'ערב טוב' : 'לילה טוב') + ', ' + esc(first))} · יום ${WD[now.getDay()]}, ${fmtDate(now)}</p>${useN() ? `<div class="elev" aria-label="המספר שלך היום: ${r.pd}"><span class="d">${r.pd}</span><span class="l">המספר שלך היום</span></div>` : ''}</div>
  <section class="daycard">
    <div class="dtags">${useN() ? `<span>יום אישי ${r.pd}</span>` : ''}${useA() ? `<span><i style="font-family:${GLYPH_FONT}">${sym(sgn(r.moonSign).g)}</i> הירח ב${sgn(r.moonSign).he}</span>` : ''}${r.phase === 'new' && useA() ? '<span>ירח חדש</span>' : ''}${r.phase === 'full' && useA() ? '<span>ירח מלא</span>' : ''}${r.mercRx && useA() ? '<span>מרקורי בנסיגה</span>' : ''}</div>
    <h2>${esc(T.head)}</h2>
    <p class="ddo"><b>${G('כדאי היום:')}</b> ${esc(T.doIt)}.</p>
    <button type="button" class="link" id="dWhy" aria-expanded="false" aria-controls="dWhyBox">למה?</button>
    <div id="dWhyBox" class="dwhy" hidden>${T.why.map(x => `<p>${esc(x)}</p>`).join('')}</div>
  </section>
  ${P && next >= 0 ? `<a class="tnext" href="#dream"><span>${G('הקומה הבאה שלך')}</span><b>${esc(P.steps[next].title)}</b><em>למשימה ←</em></a>` : !P ? `<a class="tnext" href="#dream"><span>${G('עוד אין חלום פעיל')}</span><b>${G('בוא/י נבנה את המגדל הראשון')}</b><em>לחלום ←</em></a>` : ''}
  <section class="compass">
    <h2>המצפן</h2><p class="why" style="margin-top:0">${G('מתלבט/ת? בחר/י על מה, והמצפן יעזור לך לחשוב, לפי המפה שלך והימים הקרובים.')}</p>
    <div class="chips">${DCATS.map((c, i) => `<label class="chip"><input type="radio" name="dcat" value="${i}"><span>${c.he}</span></label>`).join('')}</div>
    <label for="cText">${G('במשפט אחד, על מה ההתלבטות?')} <span class="hint">(אופציונלי)</span></label>
    <input id="cText" maxlength="160" placeholder="${G('למשל: לשלוח היום את ההצעה ללקוח?')}">
    <div class="actions"><button type="button" id="cGo">שאלו את המצפן</button><span class="note" id="cMsg" role="status"></span></div>
    <div id="cOut" class="cout" hidden></div>
  </section>`;
  $('dWhy').addEventListener('click', () => { const b = $('dWhyBox'), open = b.hidden; b.hidden = !open; $('dWhy').setAttribute('aria-expanded', String(open)); $('dWhy').textContent = open ? 'הסתרה' : 'למה?'; });
  $('cGo').addEventListener('click', runCompass);
  $('cText').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); runCompass(); } });
}
