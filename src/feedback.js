/* ===== Feedback ===== */
const FB_RATE = ['מעולה', 'טוב', 'ככה ככה', 'מבלבל'];
const VIEW_HE = { today: 'היום שלי', profile: 'הפרופיל', map: 'המפה', dream: 'החלום' };
const fbView = () => { const v = (location.hash || '').slice(1); return VIEW_HE[v] ? v : (S.p ? 'today' : 'profile'); };
let fbOwner = false, fbUid = null;
(async () => {
  if (typeof claude === 'undefined' || !claude.use) return;
  try { const u = await claude.use('user'); if (!u) return; fbOwner = !!(await u.isOwner()); fbUid = await u.id(); if (fbOwner) $('fbInboxBtn').hidden = false; } catch (e) { }
})();
function fbOpen() {
  $('fbPanel').hidden = false; $('fbForm').hidden = false; $('fbInbox').hidden = true; $('fbMsg').textContent = '';
  $('fbWhere').textContent = 'מסך: ' + VIEW_HE[fbView()]; $('fbText').focus();
}
function fbClose() { $('fbPanel').hidden = true; $('fbBtn').focus(); }
async function fbSend() {
  const rate = document.querySelector('input[name=fbr]:checked'), text = $('fbText').value.trim(), msg = $('fbMsg');
  if (!rate && !text) { msg.textContent = G('בחר/י תחושה או כתוב/י משהו קצר.'); return; }
  const item = { view: fbView(), rate: rate ? +rate.value : null, text, at: Date.now(), method: S.p?.method || null };
  $('fbSend').disabled = true; msg.innerHTML = 'שולח<span class="spin"></span>';
  try {
    const db = typeof claude !== 'undefined' && claude.use ? await claude.use('db') : null;
    if (!db || !fbUid) throw { code: 'none' };
    const ref = db.doc('feedback/' + fbUid), snap = await ref.get();
    const items = (snap.exists && Array.isArray(snap.data().items) ? snap.data().items : []).concat([item]).slice(-50);
    await ref.set({ items, at: item.at });
    $('fbText').value = ''; document.querySelectorAll('input[name=fbr]').forEach(r => r.checked = false);
    msg.textContent = 'תודה! המשוב נשלח.';
  } catch (e) {
    msg.textContent = e && e.code === 'none' ? 'שליחת משוב זמינה בדף שפורסם, למי שהוזמן/ה עם גישת עריכה (Can edit).' : 'המשוב לא נשלח. נסה/י שוב בעוד רגע.';
    msg.textContent = G(msg.textContent);
  }
  $('fbSend').disabled = false;
}
async function fbInbox() {
  $('fbForm').hidden = true; const box = $('fbInbox'); box.hidden = false; box.innerHTML = '<p class="note">טוען משובים<span class="spin"></span></p>';
  try {
    const [db, u] = await Promise.all([claude.use('db'), claude.use('user')]);
    const q = await db.collection('feedback').get();
    const ids = q.docs.map(d => d.id), ps = ids.length ? await u.profiles(ids) : {};
    const all = q.docs.flatMap(d => (d.data().items || []).map(it => ({ ...it, who: (ps[d.id] && ps[d.id].name) || 'בודק/ת' }))).sort((a, b) => b.at - a.at);
    const counts = FB_RATE.map((t, i) => [t, all.filter(x => x.rate === i).length]);
    box.innerHTML = `<div class="fbhead"><b>תיבת המשוב · ${all.length}</b><button type="button" class="ghost" id="fbBack">חזרה</button></div>
      ${all.length ? `<div class="meta">${counts.map(([t, n]) => `<span class="pill">${t}: ${n}</span>`).join('')}</div>
      <ul class="fblist"></ul><div class="actions"><button type="button" class="ghost" id="fbCopy">העתקת הכול</button><span class="note" id="fbCopyMsg"></span></div>` : '<p class="note">עוד אין משובים. שתף/י את האפליקציה עם בודקים, והמשובים שלהם יופיעו כאן.</p>'}`;
    const ul = box.querySelector('.fblist');
    if (ul) all.forEach(x => {
      const li = document.createElement('li'), h = document.createElement('div'), p = document.createElement('p');
      h.className = 'note'; h.textContent = `${x.who} · ${VIEW_HE[x.view] || ''} · ${new Date(x.at).toLocaleDateString('he-IL')}${x.rate != null ? ' · ' + FB_RATE[x.rate] : ''}`;
      p.textContent = x.text || '—'; li.append(h, p); ul.append(li);
    });
    $('fbBack').addEventListener('click', () => { box.hidden = true; $('fbForm').hidden = false; });
    $('fbCopy')?.addEventListener('click', async () => {
      const txt = all.map(x => `[${new Date(x.at).toLocaleDateString('he-IL')}] ${x.who} · ${VIEW_HE[x.view] || ''}${x.rate != null ? ' · ' + FB_RATE[x.rate] : ''}\n${x.text || ''}`).join('\n\n');
      try { await navigator.clipboard.writeText(txt); $('fbCopyMsg').textContent = 'הועתק.'; } catch (e) { $('fbCopyMsg').textContent = 'ההעתקה נחסמה בדפדפן.'; }
    });
  } catch (e) { box.innerHTML = '<p class="note">לא הצלחתי לטעון את המשובים כרגע.</p><button type="button" class="ghost" id="fbBack">חזרה</button>'; $('fbBack').addEventListener('click', () => { box.hidden = true; $('fbForm').hidden = false; }); }
}
$('fbBtn').addEventListener('click', () => $('fbPanel').hidden ? fbOpen() : fbClose());
$('fbClose').addEventListener('click', fbClose);
$('fbSend').addEventListener('click', fbSend);
$('fbInboxBtn').addEventListener('click', fbInbox);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('fbPanel').hidden) fbClose(); });
