import json,re,html,sys,os,collections
sys.path.insert(0,'.')
from works import W
P=lambda k: json.load(open(f'html/{k}.json'))
existing_slugs=set(re.findall(r'"?slug"?: "([^"]+)"',open('/dev-server/src/data/artworks.ts').read()+open('/dev-server/src/data/artworks-shop-2026-12.ts').read()))
ED={246:("Framed Poster","framed-poster"),316:("Framed Poster","framed-poster"),6759:("Framed Poster","framed-poster"),565:("Framed Poster","framed-poster"),691:("Framed Poster","framed-poster"),
    332:("Framed Canvas","framed-canvas"),294:("Canvas","canvas"),376:("Mounted Print","mounted-print"),802:("Matte Poster","matte-poster"),3468:("Watercolour Paper Print","watercolour-paper-print"),
    1610:("Fleece Blanket","fleece-blanket"),563:("Mug","mug")}
ALT={246:("Black Pinewood Frame","black-frame"),316:("Wooden Frame","wooden-frame"),565:("Choice of Frame","choice-of-frame"),691:("Choice of Frame","choice-of-frame")}
def text(d):
    d=re.sub(r'<table[\s\S]*?</table>','',d); d=re.sub(r'<br\s*/?>|</p>|</li>|</div>','\n',d); d=re.sub(r'<[^>]+>','',d); return html.unescape(d)
def size(l):
    l=re.sub(r'\s*\((Horizontal|Vertical|Square)\)','',l); l=l.replace("''",'″').replace('"','″').replace('”','″')
    l=re.sub(r'\s*[x×]\s*',' × ',l); return l.strip()
def colours(v):
    for o in v['options']:
        if o['type']=='color': return [i['label'].replace(' Frame','').lower() for i in o['items']]
    return []
def join(c): return c[0] if len(c)==1 else ', '.join(c[:-1])+' or '+c[-1]
def fmt(v):
    b=v['blueprintId']; d=text(v['description']); c=colours(v)
    if b==246: return ("Framed paper poster (matte black pinewood frame)", "310gsm fine art or 260gsm semi-gloss paper" if re.search(r'310',d) and re.search(r'260',d) else "310gsm fine art or 250gsm semi-gloss paper" if re.search('310',d) and re.search('250',d) else "Fine art or semi-gloss paper")
    if b in (316,6759): return ("Framed paper poster (hand-crafted wooden frame)", "200gsm semi-gloss paper" if re.search(r'200 ?gsm',d) else "Semi-gloss paper")
    if b==565: return (f"Framed paper poster ({join(c)} frame)", "Archival paper")
    if b==691: return (f"Framed paper poster ({join(c)} frame)", "200gsm matte paper" if re.search(r'200 ?gsm',d) else "Matte paper")
    if b==332: return ("Framed canvas print (black pinewood frame)" if c==['black'] else "Framed canvas print (pinewood frame in a choice of colours)", "Cotton-polyester canvas")
    if b==294: return ("Stretched canvas print (unframed)","Canvas")
    if b==376: return ("Fine art print with passepartout mount (frame not included)","175gsm fine art paper" if '175' in d else "Fine art paper")
    if b==802: return ("Unframed matte poster","180gsm fine art photo paper" if '180' in d else "Matte paper")
    if b==3468: return ("Textured matte art print","Textured 285gsm watercolour paper")
    if b==1610: return ("Arctic fleece blanket","100% polyester fleece")
    if b==563: return ("Ceramic accent mug","Ceramic")
    raise Exception(b)
def features(v):
    out=[]
    for l in text(v['description']).split('\n'):
        l=l.strip(); m=re.match(r'^(?:\.:|-)\s*(.+)$',l)
        if not m: continue
        f=m.group(1).strip()
        if re.search(r'\bsizes?\b',f,re.I) and re.search(r'\d+ sizes|two sizes|three sizes|multiple sizes|sizes to choose|various sizes|available in \d',f,re.I): continue
        if re.search(r'^NB!|dust|dishwasher or wash by hand|^Clean |museum|\d+ (different )?sizes?\b|size options|^Available sizes|^(Ten|Two|Three|Several|Multiple) sizes|sizes and|in multiple sizes',f,re.I): continue
        out.append(f)
    return out[:6]
FORMATS=[];MATS=[];FEATS=[]
def idx(lst,v):
    if v not in lst: lst.append(v)
    return lst.index(v)
rows=[];works={}
for key,(t,s,p,r,m,c,g,ids) in W.items():
    works[key]=[t,s,p,r,m,c,g]
    used={}
    for i in ids:
        v=P(i); b=v['blueprintId']; ed,es=ED[b]
        if es in used:
            ed2,es2=ALT[b]; ed=f"{ed}, {ed2}"; es=f"{es}-{es2}"
        assert es not in used,(key,i,es)
        used[es]=1
        slug=f"{key}-{es}"; assert slug not in existing_slugs,slug
        vs=v['variants']; ins=[x for x in vs if not x['outOfStock']]
        price=min(x['retailPrice'] for x in ins)
        d=[x for x in vs if x['_default']]; lp=d[0]['retailPrice'] if d and not d[0]['outOfStock'] else price
        assert lp>=price
        so=[o for o in v['options'] if o['type']=='size'][0]
        instock={int(e) for x in ins for e in x['options']}
        sizes=[]
        for it in so['items']:
            if int(it['externalId']) in instock:
                z=size(it['label'])
                if z not in sizes: sizes.append(z)
        assert sizes,(i)
        pf,mat=fmt(v)
        rows.append([v['id'],v['path'].split('/')[-1],key,ed,es,idx(FORMATS,pf),idx(MATS,mat),f"{price/100:.2f}",f"{lp/100:.2f}",sizes,idx(FEATS,features(v))])
rows.sort(key=lambda r:-r[0])
json.dump({'rows':rows,'works':works,'formats':FORMATS,'mats':MATS,'feats':FEATS},open('catalog.json','w'),ensure_ascii=False)
print(len(rows),len(works),len(FORMATS),FORMATS,MATS,len(FEATS))
print(sum(len(json.dumps(f)) for f in FEATS)); print([f for f in FEATS if len(f)<2]); print([x for f in FEATS for x in f if re.search('size',x,re.I)])
print(collections.Counter(len(r[9]) for r in rows).most_common(5), max(len(r[9]) for r in rows))
print(sorted(set(r[8] for r in rows))[:3], min(float(r[7]) for r in rows), max(float(r[7]) for r in rows))
