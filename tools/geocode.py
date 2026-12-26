import json,sys,time,urllib.request,urllib.parse,os
miss=json.load(open(sys.argv[1]+'/miss.json',encoding='utf8')); out=os.path.dirname(os.path.abspath(__file__))+'/geocoded.json'
g=json.load(open(out,encoding='utf8')) if os.path.exists(out) else {}
for n,t,_ in miss:
    k=n+'|'+t
    if k in g: continue
    u='https://nominatim.openstreetmap.org/search?'+urllib.parse.urlencode(dict(q=n+', '+t,countrycodes='pt',format='json',limit=5))
    try: r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'catalogue-builder/1.0'}),timeout=20))
    except Exception as e: print('ERR',e); time.sleep(3); continue
    r=[x for x in r if x.get('class') in('amenity','tourism','shop')]
    g[k]=[round(float(r[0]['lat']),5),round(float(r[0]['lon']),5),r[0]['display_name'][:70]] if r else None
    time.sleep(1.1)
json.dump(g,open(out,'w',encoding='utf8'),ensure_ascii=False,indent=0); print(sum(bool(v) for v in g.values()),'de',len(g))
