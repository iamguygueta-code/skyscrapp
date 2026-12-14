import re,json,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from extract import RUN
def load_dict(p):
    return json.load(open(p)) if os.path.exists(p) else {}
def tr_text(s,D,missing,protect=()):
    # protect regions: list of (start,end) substrings not to touch
    out=[];last=0
    spans=[]
    for a,b in protect:
        i=s.find(a)
        if i>=0:
            j=s.find(b,i); spans.append((i,j+len(b)))
    def inprot(i): return any(x<=i<y for x,y in spans)
    for m in RUN.finditer(s):
        if inprot(m.start()): continue
        k=m.group(0)
        if k in D: rep=D[k].replace("'",'\u2019')
        else: missing.add(k); continue
        out.append(s[last:m.start()]); out.append(rep); last=m.end()
    out.append(s[last:]); return ''.join(out)
PRE={
 'app.js':[('`ב-${n.year}: ${PYEAR','`In ${n.year}: ${PYEAR'),('`ב-${n.year} את/ה בשנה אישית','`In ${n.year} את/ה בשנה אישית')],
 'app.js+':[('<span class="pill">בית ${b.house}','<span class="pill">House ${b.house}'),('` (בית ${B.node.house}','` (House ${B.node.house}'),('האפליקציה משתמשת בשיטת "מזל שלם" (Whole Sign). כל בית','האפליקציה משתמשת בשיטת Whole Sign כל בית'),('שמותאמת ל-${p.hours}','שמותאמת ל ${p.hours}')],
 'template.html':[('<span>בית</span></a>','<span>Home</span></a>')],
 'today.js':[('} · יום ${WD[now.getDay()]}','} · ${WD[now.getDay()]}')],
}
def swap_arrows(x):
    return x.replace('←','\u0000').replace('→','←').replace('\u0000','→')
def build_en(template, files, D):
    missing=set()
    code=[]
    for name,src in files:
        if name=='numer.js': code.append(src); continue
        for a,b in PRE.get(name,[])+PRE.get(name+'+',[]):
            assert a in src,(name,a); src=src.replace(a,b)
        prot=[("function G(","const styleOf"),("const o = { פנייה","return o;")] if name=="app.js" else []
        code.append(tr_text(src,D,missing,prot))
    code=swap_arrows('\n'.join(code).replace("'he-IL'","'en-US'"))
    t=template.replace('<html lang="he" dir="rtl">','<html lang="en" dir="ltr">',1)
    for a,b in PRE['template.html']:
        assert a in t,a; t=t.replace(a,b)
    # style block untouched; translate rest
    parts=re.split(r'(<style>.*?</style>)',t,flags=re.S)
    t=''.join(p if p.startswith('<style>') else swap_arrows(tr_text(p,D,missing)) for p in parts)
    t=t.replace('dir="rtl"','dir="ltr"')
    t=t.replace("""lang="en" onclick="setLang(window.SKY_EN ? 'he' : 'en')">English<""","""lang="he" onclick="setLang(window.SKY_EN ? 'he' : 'en')">עברית<""")
    t=t.replace('/*__CODE__*/',code)
    return t,missing
