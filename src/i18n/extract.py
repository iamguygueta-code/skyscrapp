import re,json,collections
S='/home/claude/src/'
FILES=['astro.js','numer.js','data.js','dream.js','today.js','app.js','feedback.js','template.html']
H='א-ת׳״'
RUN=re.compile(f"[{H}](?:[{H}0-9 ,.:;!?\\-–—·()/%+…׳״ְ-ׇ]*[{H}ְ-ׇ])?")
if __name__=='__main__':
    cnt=collections.Counter(); where={}
    for f in FILES:
        s=open(S+f).read()
        if f=='template.html':
            # only body/text, skip <style>
            s=re.sub(r'<style>.*?</style>','',s,flags=re.S)
        for m in RUN.finditer(s):
            cnt[m.group(0)]+=1; where.setdefault(m.group(0),f)
    keys=sorted(cnt,key=lambda k:(FILES.index(where[k]),))
    print(len(keys), sum(len(k) for k in keys))
    json.dump([[k,where[k]] for k in keys],open('/home/claude/i18n/frags.json','w'),ensure_ascii=False,indent=0)
