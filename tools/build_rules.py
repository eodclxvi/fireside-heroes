#!/usr/bin/env python3
"""Make a rules file for Fireside Heroes from the Daggerheart SRD 2.0 PDF.

    python3 tools/build_rules.py SRD.pdf fireside-rules.json

Needs Python 3.9+, the pdfplumber package, and pdftotext (from poppler).
It is written for the SRD 2.0 PDF dated 2026-08-25. Other versions lay their
pages out differently, so the counts are checked before anything is saved.
"""
import json, re, shutil, subprocess, sys

if len(sys.argv) != 3:
    sys.exit(__doc__)
if not shutil.which('pdftotext'):
    sys.exit('pdftotext was not found. Install poppler (Arch: poppler, Debian and Ubuntu: poppler-utils, macOS: brew install poppler).')
try:
    import pdfplumber
except ImportError:
    sys.exit('The pdfplumber package was not found. Install it with: pip install pdfplumber')
F, OUT = sys.argv[1:]
DOC = {}

# ---- 1. Read the pages. Two-column pages are cut down the middle, tables are kept whole.
def pt(p,*a):return subprocess.run(['pdftotext','-f',str(p),'-l',str(p),*a,F,'-'],capture_output=True,text=True).stdout
def clean(s):
    s=re.sub(r'^\s*(\d+\s+)?Daggerheart SRD(\s+\d+)?\s*$','',s,flags=re.M);return re.sub(r'\n\s*\n+','\n\n',s.replace('\f','')).strip()
groups={'creation-and-rules':[*range(4,7),*range(46,55)],'domains-and-classes':range(7,32),'heritage':range(32,46),'equipment':[*range(55,85)],'campaign-options':range(190,206),'domain-cards':range(206,225)}
with pdfplumber.open(F) as d:
  for g,ps in groups.items():
    out=[];mode=[]
    for p in ps:
        pg=d.pages[p-1];W,H=pg.width,pg.height
        ws=[w for w in pg.extract_words() if 40<w['top']<H-50]
        best=min(((sum(w['x0']<x<w['x1'] for w in ws),abs(x-W/2),x) for x in range(int(W*.44),int(W*.56))))
        table=len(re.findall(r'(?:One|Two)-Handed|Thresholds\s+Score|\bRoll\s+(?:Loot|Name|Consumable)',pt(p,'-layout')))>=1
        if best[0]<=3 and not table:
            x=int(best[2]);s=clean(pt(p,'-layout','-x','0','-y','0','-W',str(x),'-H',str(int(H))))+'\n\n'+clean(pt(p,'-layout','-x',str(x),'-y','0','-W',str(int(W)-x),'-H',str(int(H))));mode.append(f'{p}c')
        else:s=clean(pt(p,'-layout'));mode.append(f'{p}L')
        s='\n'.join(re.sub(r'^ {1,12}(?=\S)','',l) if mode[-1][-1]=='c' else l for l in s.split('\n'))
        out.append(f'\n=== SRD p. {p} ===\n{s}\n')
    DOC[g]=(f'# {g.replace("-"," ").title()} (Daggerheart SRD 2.0)\n\nSearch by name; page numbers match the SRD PDF.\n'+''.join(out))

# ---- 2. Split the text into entries.
rd=lambda f:DOC[f].replace('\u2011','-').replace('\u00ad','').replace('\u0007','→')
TR='Agility|Strength|Finesse|Instinct|Presence|Knowledge'
def tc(s):
    s=re.sub(r"\s+",' ',s.strip()).title();s=re.sub(r"[’'](S|T|Re|Ll|Ve|D|M)\b",lambda m:'’'+m[1].lower(),s)
    return re.sub(r"(?<=[ -])(Of|The|And|In|To|A|An|For|With|From|On|It|By|At|Or|Up)\b",lambda m:m[1].lower() if m[1]not in('It','Up') else m[1],s)
def join(ls):
    out=''
    for l in ls:
        l=l.strip()
        if not l or l.startswith('=== SRD'):continue
        if re.match(r'^[•◦]',l) or not out: out+=('\n' if out else '')+l
        elif re.match(r'^Note:|^Tip:',l): out+='\n'+l
        else: out+=('' if out.endswith('—') else ' ')+l
    return out
def feats(ls):
    """split 'Name: text' features"""
    res=[];cur=None
    for l in ls:
        l=l.strip()
        if not l or l.startswith('==='):continue
        m=re.match(r"^([A-Z][A-Za-z’'&\-,! ]{1,44}): (.*)",l) or re.match(r"^(Maestro|Virtuoso|Eloquent|Epic Poetry)\. (.*)",l)
        prev=cur and cur[1] and cur[1][-1] or ''
        ok=m and m[1] not in('Note','Tip','Example') and (not prev or prev[-1] in '.?!)' or prev.startswith('•'))
        if ok:cur=[m[1],[m[2]]];res.append(cur)
        elif cur:cur[1].append(l)
        else:cur=['',[l]];res.append(cur)
    return [{'n':n,'t':join(t)} for n,t in res]
# ---- cards
dc=rd('domain-cards');L=dc.split('\n');cards=[];dom=None
starts=[i for i,l in enumerate(L) if re.match(r'^Level \d+ \w+ \w+$',l.strip())]
def namestart(i):
    j=i-1
    while j>0 and L[j].strip() and L[j].strip().upper()==L[j].strip() and not L[j].startswith('===') and not L[j].strip().endswith(' DOMAIN'):j-=1
    return j+1
ns=[namestart(i) for i in starts]
for k,i in enumerate(starts):
    m=re.match(r'^Level (\d+) (\w+) (\w+)$',L[i].strip());rc=re.match(r'Recall Cost: (\d+)',L[i+1].strip())
    end=ns[k+1] if k+1<len(ns) else len(L)
    body=[l for l in L[i+2:end] if not re.search(r'^[A-Z]+ DOMAIN$',l.strip())]
    cards.append(dict(n=tc(' '.join(x.strip('- ') for x in L[ns[k]:i])),l=int(m[1]),d=m[2],k=m[3],r=int(rc[1]) if rc else None,t=join(body)))
# ---- classes
C=rd('domains-and-classes').split('\n');CL='ASSASSIN BARD BRAWLER DRUID GUARDIAN RANGER ROGUE SERAPH SORCERER WARLOCK WARRIOR WITCH WIZARD'.split()
di=[i for i,l in enumerate(C) if l.startswith('DOMAINS –')]
classes=[]
for k,i in enumerate(di):
    s=i
    while C[s].strip()!=CL[k]:s-=1
    e=len(C)
    if k+1<len(di):
        e=di[k+1]
        while C[e].strip()!=CL[k+1]:e-=1
    seg=C[s:e];c={'n':tc(CL[k])};f=lambda p:next(j for j,l in enumerate(seg) if re.match(p,l.strip()))
    d=f('DOMAINS');c['b']=re.split(r'(?<=\.)\s',join(seg[1:d]))[0]
    c['dom']=[x.strip() for x in seg[d].split('–')[1].split('&')];c['ev']=int(seg[d+1].split('–')[1]);c['hp']=int(seg[d+2].split('–')[1])
    h=f(r'.*HOPE FEATURE');c['items']=join(seg[d+3:h]).split('–',1)[1].strip();cf=f(r'CLASS FEATURES?$');c['hope']=feats(seg[h+1:cf])[0]
    sb=f(r'.* SUBCLASSES$');c['f']=feats(seg[cf+1:sb])
    bq=f('BACKGROUND QUESTIONS');cn=f('CONNECTIONS')
    subs=[];pl=[j for j in range(sb,bq) if re.match(r'^Play the ',seg[j].strip())]
    for q,j in enumerate(pl):
        en=pl[q+1]-1 if q+1<len(pl) else bq
        S=seg[j:en];g=lambda p:next((x for x,l in enumerate(S) if re.match(p,l.strip())),None)
        fo,sp,ma=g('FOUNDATION'),g('SPECIALIZATION'),g('MASTERY');st=g('SPELLCAST TRAIT')
        subs.append(dict(n=tc(seg[j-1]),b=join(S[:st if st else fo]),sc=S[st+1].strip().lower() if st else None,f=[feats(S[fo+1:sp]),feats(S[sp+1:ma]),feats(S[ma+1:])]))
    c['subs']=subs
    c['bq']=[x[1:].strip() for x in join(seg[bq+1:cn]).split('\n') if x.startswith('•')]
    cc=[]
    for l in seg[cn+1:]:
        if cc and not l.strip() and len(cc)>6:break
        cc.append(l)
    c['cq']=[x[1:].strip() for x in join(cc).split('\n') if x.startswith('•')][:3]
    classes.append(c)
# ---- heritage
H=rd('heritage').split('\n')
anc='AETHERIS CLANK DRAKONA DWARF EARTHKIN ELF EMBERKIN FAERIE FAUN FIRBOLG FUNGRIL GALAPA GIANT GNOME GOBLIN HALFLING HUMAN INFERNIS KATARI ORC RIBBET SIMIAH SKYKIN TIDEKIN'.split()
com='DUNEBORNE FREEBORNE FROSTBORNE HEARTHBORNE HIGHBORNE LOREBORNE ORDERBORNE REBORNE RIDGEBORNE SEABORNE SLYBORNE UNDERBORNE WARBORNE WANDERBORNE WILDBORNE'.split()
heads=[i for i,l in enumerate(H) if l.strip() in anc+com+['ELEMENTAL KIN','MIXED ANCESTRY','COMMUNITIES','TRANSFORMATIONS']]
def her(names,lab):
    o=[]
    for n in names:
        i=next(i for i in heads if H[i].strip()==n);e=min([x for x in heads if x>i]+[len(H)])
        j=next(x for x in range(i,e) if H[x].strip().startswith(lab+' FEATURE'))
        o.append(dict(n=tc(n),b=re.split(r'(?<=\.)\s',join(H[i+1:j]))[0],f=feats(H[j+1:e])))
    return o
ancs=her(anc,'ANCESTRY');coms=her(com,'COMMUNITY')
# ---- weapons
RNG='Melee|Very Close|Close|Very Far|Far'
rx=re.compile(rf'^(\s*\S.*?)\s+({TR})\s+({RNG})\s+(?:Tier (\d): )?(d\d+(?:\+\d+)?)\s+(phy/mag|phy|mag|)\s*(One|Two)-Handed\s+(.*)$')
def weap(text,sec=False,setname=None):
    out=[];cur=None;tier=None;cat='secondary' if sec else 'primary'
    for l in text.split('\n'):
        s=l.strip()
        m=re.match(r'TIER (\d)',s)
        if m:tier=int(m[1]);cur=None;continue
        if re.match(r'SECONDARY WEAPON|Secondary Weapons',s):cat='secondary';cur=None;continue
        if re.match(r'Primary Weapons',s):cat='primary';cur=None;continue
        if re.match(r'(Name\s+Trait|=== SRD|Physical Weapons|Magic Weapons|All magic|Players can|other weapons|ARMOR|Armor$|Items|Base )',s):cur=None;continue
        m=rx.match(l)
        if m:
            cur=dict(n=m[1].strip(),tr=m[2].lower(),r=m[3],d={int(m[4] or 0):m[5]},ty=m[6],h=1 if m[7]=='One' else 2,t=m[8].strip(),c=cat,ti=tier,_a=m.start(2),_f=m.start(8),_d=m.start(5));
            if setname:cur['set']=setname
            out.append(cur);continue
        if not s or not cur:continue
        md=re.search(r'Tier (\d): (d\d+(?:\+\d+)?) (?:phy|mag)(?:/mag)?',l)
        rest=l
        if not cur['ty'] and 'phy/mag' in l:cur['ty']='phy/mag';rest=l.replace('phy/mag',' '*7)
        if md:cur['d'][int(md[1])]=md[2];rest=l[:md.start()]+' '*(md.end()-md.start())+l[md.end():]
        a=rest[:cur['_a']-1].strip();b=rest[cur['_f']-3:].strip() if len(rest)>cur['_f']-3 else ''
        if a and a!=s or (a and not b):cur['n']+=' '+a
        if b:cur['t']+=' '+b
    for w in out:
        w['t']='' if w['t'] in('—','-') else re.sub(r'\s+',' ',w['t'])
        for x in('_a','_f','_d'):w.pop(x)
    return out
eq=rd('equipment');main=eq[eq.index('PRIMARY WEAPON TABLES'):eq.index('=== SRD p. 70')]
weapons=weap(main)
for w in weapons:w['d']=w['d'][0]
wheel=eq[eq.index('=== SRD p. 70'):eq.index('=== SRD p. 72')]
# ---- armor
ar=[];cur=None;tier=None
for l in eq[eq.index('ARMOR TABLES'):eq.index('=== SRD p. 75')].split('\n'):
    s=l.strip();m=re.match(r'TIER (\d)',s)
    if m:tier=int(m[1]);cur=None;continue
    m=re.match(r'^\s*(\S.*?)\s{2,}(\d+) / (\d+)\s+(\d+)\s+(.*)$',l)
    if m:cur=dict(n=m[1],b=[int(m[2]),int(m[3])],s=int(m[4]),t=m[5].strip(),ti=tier);ar.append(cur)
    elif s and cur and not re.match(r'(Base|Name|===|Thresh)',s):cur['t']+=' '+s
for a in ar:a['t']='' if a['t']=='—' else a['t']
# ---- wheelchairs + campaign gear
cur=None;wc=[]
for l in wheel.split('\n'):
    m=re.match(rf'^\s*(\S.*?)\s+(\d)\s+({TR}|Spellcast)\s+(Melee|Far)\s+(d\d+(?:\+\d+)?) (phy|mag)\s+(One|Two)-Handed\s+(.*)$',l)
    if m:cur=dict(n=m[1],tr=m[3].lower(),r=m[4],d=m[5],ty=m[6],h=1 if m[7]=='One' else 2,t=m[8].strip(),c='primary',ti=int(m[2]),set='Combat wheelchairs',_a=m.start(3),_f=m.start(8));wc.append(cur)
    elif cur and l.strip() and not re.match(r'\s*(Name|===|Heavy Frame Models|Arcane Frame|These|the chair|with it|them a)',l):
        cur['n']+=' '+l[:cur['_a']].strip();b=l[cur['_f']-3:].strip()
        if b:cur['t']+=' '+b
    else:cur=None
for w in wc:w['n']=re.sub(r'\s+',' ',w['n']).strip();w.pop('_a');w.pop('_f')
weapons+=wc
co=rd('campaign-options')
for a,b,nm in(('=== SRD p. 191','=== SRD p. 193','Everyday heroes'),('=== SRD p. 197','=== SRD p. 198','Western'),('=== SRD p. 201','=== SRD p. 202','Monster hunting')):
    seg=co[co.index(a):co.index(b)]
    if nm=='Everyday heroes':seg=re.sub(r'(?m)^.*(Secondary|SECONDARY).*$','Secondary Weapons',seg)
    for w in weap(seg,setname=nm):
        for t,d in w['d'].items():
            x=dict(w);x['d']=d;x['ti']=t or 1
            if t:x['n']=w['n']+(f' (tier {t})' if t>1 else '')
            weapons.append(x)
for m in re.finditer(r'(?m)^ (Coffinwood Armor|Leather Longcoat|Silverweave Armor)(.*(?:\n (?! ?[A-Z][a-z]+ [A-Z][a-z]+ {3,}Tier 1).*){0,3})',co):
    blk=m[0];th=dict((int(a),(int(b),int(c))) for a,b,c in re.findall(r'Tier (\d): (\d+)/(\d+)',blk));sc=dict((int(a),int(b)) for a,b in re.findall(r'Tier (\d): (\d+)(?![/\d])',blk))
    tx=' '.join(re.sub(r'Tier \d: \d+(/\d+)?','',l).replace(m[1],'').strip() for l in blk.split('\n'))
    for t in th:ar.append(dict(n=m[1]+(f' (tier {t})' if t>1 else ''),b=list(th[t]),s=sc[t],t=re.sub(r'\s+',' ',tx).strip(),ti=t,set='Monster hunting'))
st=C[next(i for i,l in enumerate(C) if l.strip()=='STANCE FEATURES'):next(i for i,l in enumerate(C) if l.strip()=='DRUID')]
stances=[];cut=[i for i,l in enumerate(st) if l.startswith('TIER')]+[len(st)]
for a,b in zip(cut,cut[1:]):stances+=[dict(f,ti=int(st[a].split()[1])) for f in feats(st[a+1:b])]
bs=C[next(i for i,l in enumerate(C) if l.strip()=='BEASTFORM OPTIONS'):next(i for i,l in enumerate(C) if l.strip()=='GUARDIAN')]
beasts=[];tier=0;i=0
while i<len(bs):
    s=bs[i].strip();m=re.match(r'TIER (\d)$',s)
    if m:tier=int(m[1])
    elif tier and re.match(r'^[A-Z][A-Z ]+$',s):beasts.append(dict(n=tc(s),ti=tier,_l=[]))
    elif beasts and s and not s.startswith('==='):beasts[-1]['_l'].append(s)
    i+=1
for b in beasts:
    ls=b.pop('_l');k=next((j for j,l in enumerate(ls) if re.match(r'^[A-Z][A-Za-z ’-]+: ',l) and not l.startswith('Gain adv')),len(ls));b['h']=' '.join(ls[:k]);b['f']=feats(ls[k:])

# ---- 3. Tidy a few entries that the page layout splits badly.
for w in weapons:
    w['n']=re.sub(r' You can also make Dynamite.*? m(?= \(|$)','',w['n']).replace(' Primary Magic Weap','').replace('Broomstick Exploding Potions','Broomstick')
    w['t']=re.sub(r'(primary weapon damage\.) ign:.*',r'\1',w['t'])
def fixf(n,t):
    for c in classes:
        for f in c['f']+[c['hope']]+[f for s in c['subs'] for x in s['f'] for f in x]:
            if f['n']==n:f['t']=t(f['t'])
fixf('Favor',lambda t:t.split(' SPHERE OF')[0])
def commune(t):
    # The roll column is printed between the lines of the effect column.
    head, table = t.split(' Roll   Effect ')
    m = re.match(r'(.*?) (\d–\d) (.*?\.) (.*?) (\d–\d) (.*?\.) (.*?) (\d) (.*)$', table)
    return head + ''.join(f'\n• {m[n+1]}: {m[n]} {m[n+2]}' for n in (1, 4, 7))
def lunar(t):
    head, table = re.split(r' Roll Phase\s+Effect ', t)
    rows = re.findall(r'(\d(?:–\d)?)\s+(New|Waxing|Full|Waning)\s+(.*?)(?=\s\d(?:–\d)?\s+(?:Waxing|Full|Waning)|\sOnce per)', table)
    return head + ''.join(f'\n• {a}, {b}: {c}' for a, b, c in rows) + '\n' + table[table.index('Once per'):]
fixf('Commune', commune)
fixf('Lunar Phases', lunar)
for c in cards:
    if c['n']=='Forager':c['t']=re.sub(r'\s+',' ',c['t']);c['t']=re.sub(r' (\d)\. (?=[A-Z])',r'\n• \1: ',c['t'])
weapons.append(dict(n='Exploding Potions',tr='finesse',r='Close',d='d8',ty='mag',h=1,t='',c='primary',ti=1,set='Everyday heroes'))
seen={}
for w in weapons:
    assert w['n'] not in seen,w['n'];seen[w['n']]=1
assert len({a['n'] for a in ar})==len(ar)
D=dict(classes=classes,ancestries=ancs,communities=coms,cards=sorted(cards,key=lambda c:(c['d'],c['l'],c['n'])),weapons=weapons,armor=ar,stances=stances,beasts=beasts)

ideas = join(re.search(r'EXAMPLE EXPERIENCES\n(.*?)\n\n', DOC['creation-and-rules'], re.S)[1].split('\n'))
D['ideas'] = [x.strip() for x in re.sub(r'\b(Backgrounds|Characteristics|Specialties|Skills|Phrases): ', ', ', ideas).split(',') if x.strip()]

# ---- 4. Check and save.
WANT = dict(classes=13, ancestries=24, communities=15, cards=210, stances=16, beasts=24)
got = {k: len(v) for k, v in D.items()}
wrong = [f'{k}: found {got[k]}, expected {n}' for k, n in WANT.items() if got[k] != n]
if wrong:
    sys.exit('This PDF did not read correctly, so nothing was saved.\n  ' + '\n  '.join(wrong))
with open(OUT, 'w', encoding='utf-8') as f:
    json.dump(D, f, ensure_ascii=False, separators=(',', ':'))
print('Saved', OUT, got)
