import sys,json,os,urllib.request,concurrent.futures as cf
sys.path.insert(0,'.')
from lib import *
paths=[l.strip() for l in open('all_paths.txt') if l.strip()]
def get(p):
    pid=p.split('/')[2]; f=f'html/{pid}.json'
    if os.path.exists(f): return pid,'cached'
    for a in range(3):
        try:
            r=urllib.request.Request('https://artprints.gakcreations.com'+p,headers={'User-Agent':'Mozilla/5.0'})
            h=urllib.request.urlopen(r,timeout=30).read().decode('utf8')
            o=product(flight(h))
            if o: o=resolve(flight(h),o); json.dump(o,open(f,'w')); return pid,'ok'
        except Exception as e: err=str(e)
    return pid,'FAIL'
with cf.ThreadPoolExecutor(6) as ex:
    res=list(ex.map(get,paths))
print(len(res),[r for r in res if r[1]=='FAIL'])
