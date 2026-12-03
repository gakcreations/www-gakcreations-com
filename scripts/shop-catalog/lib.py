import re,json
def flight(h):
    chunks=re.findall(r'self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)',h)
    return ''.join(json.loads('"'+c+'"') for c in chunks)
def product(s):
    i=s.find('"variants":[')
    # walk back to find enclosing object start
    depth=0; j=i
    instr=False
    # find by trying candidate '{' positions backwards
    dec=json.JSONDecoder()
    pos=i
    while True:
        pos=s.rfind('{',0,pos)
        if pos<0: return None
        try:
            obj,end=dec.raw_decode(s[pos:])
            if isinstance(obj,dict) and 'variants' in obj: return obj
        except Exception: pass

def resolve(s,obj):
    d=obj.get('description','')
    m=re.fullmatch(r'\$([0-9a-f]+)',d or '')
    if m:
        k=m.group(1)
        mm=re.search(r'(?:^|\n)'+k+r':T([0-9a-f]+),',s)
        if mm:
            n=int(mm.group(1),16)
            obj['description']=s[mm.end():].encode('utf8')[:n].decode('utf8','ignore')
    return obj
