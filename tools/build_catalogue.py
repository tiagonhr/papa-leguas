"""Builds app/public/data/*.json from the RNET registry, OpenStreetMap and restaurantes.txt.
usage: build_catalogue.py <folder with rnet.json osm.json osmrest.json beach.json ADM2.json wd.json>"""
import sys,json,re,math,unicodedata,datetime,collections as C,os,urllib.parse
sys.stdout.reconfigure(encoding='utf-8')
S=sys.argv[1]+'/'; HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+'/../app/public/data/'; os.makedirs(OUT,exist_ok=True)
L=lambda f: json.load(open(S+f,encoding='utf8'))
def norm(s): 
    s=unicodedata.normalize('NFD',s.lower().replace('ĉ','c').replace('ō','o')); s=''.join(c for c in s if not unicodedata.combining(c)); return re.sub(r'[^a-z0-9]+',' ',s).strip()
def dist(a,b,c,d):
    p=math.pi/180; x=math.sin((c-a)*p/2)**2+math.cos(a*p)*math.cos(c*p)*math.sin((d-b)*p/2)**2; return 12742*math.asin(math.sqrt(x))
# ---- concelhos
feats=[]
for f in L('ADM2.json')['features']:
    g=f['geometry']; polys=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
    xs=[p[0] for q in polys for p in q[0]]; ys=[p[1] for q in polys for p in q[0]]
    feats.append(dict(n=f['properties']['shapeName'],polys=polys,bb=(min(xs),min(ys),max(xs),max(ys))))
def inring(x,y,r):
    c=False;j=len(r)-1
    for i in range(len(r)):
        a,b=r[i],r[j]
        if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]: c=not c
        j=i
    return c
def concelho_idx(lat,lng):
    best=None
    for i,f in enumerate(feats):
        b=f['bb']
        if b[0]-.03<=lng<=b[2]+.03 and b[1]-.03<=lat<=b[3]+.03:
            for q in f['polys']:
                if inring(lng,lat,q[0]): return i
                d=min(dist(lat,lng,p[1],p[0]) for p in q[0])
                if best is None or d<best[0]: best=(d,i)
    return best[1] if best and best[0]<9 else None
# ---- hotels
rn=[x['attributes'] for x in L('rnet.json')['features']]
names=C.defaultdict(C.Counter); dist_of={}; reg_of={}
def ll(x):
    try: a,b=(x['LatLong'] or '').split(';'); return round(float(a.replace(',','.')),5),round(float(b.replace(',','.')),5)
    except Exception: return None
NUT={'Norte':'Norte','Centro':'Centro','Alentejo':'Alentejo','Algarve':'Algarve','Grande Lisboa':'Lisboa','Península de Setúbal':'Lisboa','Oeste e Vale do Tejo':'Oeste e Tejo'}
for x in rn:
    p=ll(x)
    if p and x['Concelho']:
        i=concelho_idx(*p)
        if i is not None: names[i][(x['Concelho'],x['Distrito'],NUT.get(x['NUTSII'],x['NUTSII']))]+=1
ACC={'Ribeira Grande':'Ribeira Grande','Povoacao':'Povoação','Angra do Heroismo':'Angra do Heroísmo','Camara de Lobos':'Câmara de Lobos','Sao Vicente':'São Vicente','Ribeira Brava':'Ribeira Brava','Praia da Vitoria':'Praia da Vitória','Vila da Praia da Vitoria':'Praia da Vitória','Sao Roque do Pico':'São Roque do Pico','Velas':'Velas','Vila Franca do Campo':'Vila Franca do Campo','Vila do Porto':'Vila do Porto','Porto Santo':'Porto Santo','Santa Cruz da Graciosa':'Santa Cruz da Graciosa'}
EX={'Vendas Novas':('Vendas Novas','Évora','Alentejo'),'Moita':('Moita','Setúbal','Lisboa'),'Odivelas':('Odivelas','Lisboa','Lisboa'),'Entroncamento':('Entroncamento','Santarém','Oeste e Tejo'),'Sao Joao da Madeira':('São João da Madeira','Aveiro','Norte'),'Oliveira de Frades':('Oliveira de Frades','Viseu','Centro')}
for i,f in enumerate(feats):
    cx=(f['bb'][0]+f['bb'][2])/2; cy=(f['bb'][1]+f['bb'][3])/2
    if cx<-20: f['info']=(ACC.get(f['n'],f['n']),'Açores','Açores')
    elif cx<-13: f['info']=(ACC.get(f['n'],f['n']),'Madeira','Madeira')
    elif names[i]: f['info']=names[i].most_common(1)[0][0]
    else: f['info']=EX.get(f['n'],(f['n'],'',''))
beach=[(e.get('lat') or e['center']['lat'],e.get('lon') or e['center']['lon']) for e in L('beach.json')['elements']]
coast=lambda a,b: min((dist(a,b,p,q) for p,q in beach if abs(p-a)<.03 and abs(q-b)<.03),default=99)
CITY=dict(Lisboa=(38.7139,-9.1394),Porto=(41.1496,-8.6110),Braga=(41.5503,-8.4270),Coimbra=(40.2089,-8.4290),Faro=(37.0161,-7.9350),Aveiro=(40.6405,-8.6538),Viseu=(40.6590,-7.9130),Leiria=(39.7440,-8.8070),Santarém=(39.2360,-8.6850),Setúbal=(38.5240,-8.8930),Beja=(38.0150,-7.8650),Bragança=(41.8060,-6.7590),Guarda=(40.5373,-7.2676),Portalegre=(39.2920,-7.4310))
CITY.update({'Évora':(38.5710,-7.9090),'Vila Real':(41.2960,-7.7460),'Viana do Castelo':(41.6930,-8.8290),'Castelo Branco':(39.8230,-7.4910),'Guimarães':(41.4420,-8.2930),'Funchal':(32.6490,-16.9080),'Ponta Delgada':(37.7400,-25.6680),'Tomar':(39.6030,-8.4140),'Covilhã':(40.2810,-7.5050),'Lagos':(37.1020,-8.6730),'Tavira':(37.1260,-7.6490),'Angra do Heroísmo':(38.6550,-27.2190),'Chaves':(41.7400,-7.4710),'Lamego':(41.0970,-7.8090),'Figueira da Foz':(40.1500,-8.8610),'Cascais':(38.6970,-9.4210)})
SERRA={'Covilhã','Seia','Manteigas','Gouveia','Guarda','Terras de Bouro','Montalegre','Monchique','Arouca','Castro Daire','Melgaço','Celorico da Beira','Góis','Lousã','Marvão'}
DOURO={'Peso da Régua','Lamego','Mesão Frio','Sabrosa','Alijó','São João da Pesqueira','Tabuaço','Armamar','Santa Marta de Penaguião','Baião','Resende','Cinfães','Vila Nova de Foz Côa','Carrazeda de Ansiães'}
SMALL={'de','do','da','dos','das','e','a','o','the','by','em','and','no','na','&','à'}
def pretty(n):
    n=re.sub(r'\s+',' ',n).strip(' -–')
    if sum(c.isupper() for c in n)>.6*max(1,sum(c.isalpha() for c in n)):
        w=n.lower().split(); n=' '.join(x if (x in SMALL and i) else (x.upper() if x in('sa','ap','spa','vip','h10','ibis','nh','ii','iii','tui','riu','w','jw','cr7','lx') else x[:1].upper()+x[1:]) for i,x in enumerate(w))
        n=n.replace(' SPA',' Spa')
    n=re.sub(r'\s*\*+','',n)
    return n[0].upper()+n[1:]
def web(u):
    if not u: return ''
    u=u.strip().split()[0].split(';')[0].rstrip(',')
    if '.' not in u or '@' in u: return ''
    return u if u.startswith('http') else 'https://'+u
def tagname(n):
    s=' '+norm(n)+' '; t=[]
    if re.search(r' (palacio|palace|paco|solar|palacete) ',s): t.append('palacio')
    if re.search(r' (castelo|forte|fortaleza|castle) ',s): t.append('castelo')
    if re.search(r' (convento|mosteiro|monastery|convent) ',s): t.append('convento')
    if re.search(r' (termas|thermal|termal|caldas|aquae) ',s): t.append('termas')
    if re.search(r' (wine|vinho|vinhos|vineyard|vineyards|vinha|winery|adega) ',s): t.append('vinho')
    if re.search(r' (quinta|herdade|monte|casal) ',s): t.append('quinta')
    if ' boutique ' in s: t.append('boutique')
    return t
TEMA=[('literary man','Livros'),('cr7','Futebol'),('lisboa design','Design'),('fado','Fado'),('teatro','Teatro'),('chocolate','Chocolate'),('music','Música'),('cork','Cortiça'),('golf','Golfe'),('art ','Arte'),('arte','Arte'),('book','Livros'),('livraria','Livros'),('poesia','Poesia'),('fernando pessoa','Poesia'),('medieval','Medieval'),('luz','')]
def finish(p,score):
    p['r']=4 if score>=8 else 3 if score>=5.5 else 2 if score>=3 else 1
places=[];seen=[]
def add(p):
    k=norm(p['n'])
    for q in seen:
        if q['k']==p['k'] and dist(q['a'],q['o'],p['a'],p['o'])<.25 and (norm(q['n'])==k or (p['k']=='h' and (k in norm(q['n']) or norm(q['n']) in k))): return
    seen.append(p); places.append(p)
def hotel(n,lat,lng,conc,distr,reg,stars,tip,year,rooms,spa,golf,listed,equip,site,pid,loc=''):
    e=norm(equip or ''); t=[]; sc=0
    if tip=='Pousada': t.append('pousada'); sc+=3
    if tip=='HotelRural': t.append('campo')
    if tip=='HotelApartamento': t.append('aparthotel')
    t+=tagname(n)
    if listed: t.append('historico'); sc+=2.5
    if year and year>=2021: t.append('novo')
    elif year and year<1980: t.append('vintage'); sc+=1
    if rooms and rooms<=35: t.append('boutique'); sc+=1
    if rooms and rooms>=250: t.append('gigante')
    c=coast(lat,lng)
    if c<.8: t.append('praia'); sc+=.5
    if conc in CITY and dist(lat,lng,*CITY[conc])<(1.8 if conc in('Lisboa','Porto') else 1): t.append('centro')
    if conc in SERRA: t.append('serra')
    if conc in DOURO: t.append('douro'); sc+=.5
    if golf: t.append('golfe'); sc+=1
    if spa or ' spa ' in ' '+norm(n)+' ' or ' spa ' in ' '+e+' ': t.append('spa'); sc+=.5
    if 'gin' in e and re.search('ginasio|gym|fitness',e): t.append('ginasio')
    if 'piscina' in e: t.append('piscina')
    if stars==5: sc+=3
    sc+=sum({'palacio':1.5,'castelo':2.5,'convento':2.5}.get(x,0) for x in t)
    p=dict(i=pid,k='h',n=n,a=lat,o=lng,c=conc,g=reg,t=list(dict.fromkeys(t)))
    if distr: p['d']=distr
    if stars: p['s']=stars
    if loc and norm(loc)!=norm(conc) and norm(loc) not in norm(n): p['l']=loc
    if year: p['y']=year
    if rooms: p['q']=rooms
    if site: p['w']=site
    kn=norm(n)+' '
    for key,lab in TEMA:
        if lab and re.search(r'\b'+key.strip()+r'\b',kn): p['m']=lab; p['t'].append('tematico'); break
    finish(p,sc); add(p)
bad=0
for x in rn:
    tip=x['TipologiaET']; cat=(x['Categoria'] or '0')[0]
    if not((tip in('Hotel','HotelApartamento','HotelRural') and cat in '45') or tip=='Pousada'): continue
    p=ll(x)
    if not p or not(36.5<p[0]<42.4 and -9.8<p[1]<-6): bad+=1; continue
    ts=x['DataTituloValAbert']; y=(datetime.datetime(1970,1,1)+datetime.timedelta(milliseconds=ts)).year if ts is not None else None
    if y and not 1850<y<2027: y=None
    hotel(pretty(x['Denominacao']),*p,x['Concelho'],x['Distrito'],NUT.get(x['NUTSII'],x['NUTSII']),int(cat) if cat in '45' else None,tip,y,(x['NrQuartos'] or 0)+(x['NrSuites'] or 0)+(x['NrApart'] or 0) or x['NrUnidAloj'],x['SPA']=='Sim',x['CampoGolfe']=='Sim',x['ImovelClassificado']=='Sim',x['OutrosEquip'],web(x['Website']),'h'+str(x['NrRNET']),pretty(' '.join(dict.fromkeys(((x['LocalidadeCP'] or '')+' '+re.sub(r'^União das freguesias de ','',x['Freguesia'] or '',flags=re.I)).split()))) if (x['LocalidadeCP'] or x['Freguesia']) else '')
xy=lambda e:(round(e.get('lat') or e['center']['lat'],5),round(e.get('lon') or e['center']['lon'],5))
for e in L('osm.json')['elements']:
    t=e['tags']; p=xy(e)
    if t.get('tourism')=='hotel' and t.get('name') and p[1]<-10.5 and t['stars'][0] in '45':
        i=concelho_idx(*p); inf=feats[i]['info'] if i is not None else ('','Madeira' if p[1]>-20 else 'Açores')*1
        if i is None: continue
        n=t['name']; n='Hotel '+n if n in('Meliá','do Campo','Porto Santo','Rocamar') else n
        r=t.get('rooms',''); hotel(pretty(n),*p,inf[0],'',inf[2],int(t['stars'][0]),'Hotel',None,int(r) if r.isdigit() else None,False,False,'heritage' in t,'',web(t.get('website')),'o'+str(e['id']))
nh=len(places)
# ---- restaurants
pool=C.defaultdict(list)
for e in L('osmrest.json')['elements']:
    p=xy(e); pool[norm(e['tags']['name'])].append((p,e))
STOP={'restaurante','restaurant','cervejaria','marisqueira','tasca','taberna','casa','adega','o','a','os','as','cafe','do','da','de','dos','das','e','by','lisboa','porto','bar','the'}
core=lambda s:' '.join(w for w in norm(s).split() if w not in STOP) or norm(s)
cpool=C.defaultdict(list)
for k,v in pool.items(): cpool[core(k)]+=v
CUI={'pizza':'italiano','italian':'italiano','sushi':'japones','japanese':'japones','seafood':'mar','fish':'mar','steak_house':'carne'}
miss=[]; loose=[]; aprox=[]
# named in the published lists we read, so they exist even if the map does not know them
SOURCED={'Nunes Real Marisqueira','Marisqueira Azul','Vida de Tasca','Adega do Solar Minhoto','Libertà','Pigmeu','Sea Me','O Relento','Tasca do Domingos','A Azenha do Mar','Tasquinha do Manel','Cesteiro','Casa da Igreja','Esplanada Marisqueira A Antiga','Terreiro','Proua','Zizi','Café Marisqueira Valadares',"Aki d'El Mar"}
SKIPLOOSE={'Sea Me','Santo António','Associação Agrícola'}
HOST={'Vila Joya':'vila joya','The Yeatman':'yeatman','Largo do Paço':'casa da calcada','G Pousada':'pousada','Fortaleza do Guincho':'fortaleza do guincho','Feitoria':'altis belem','Lab by Sergi Arola':'penha longa','Midori':'penha longa','Fifty Seconds':'myriad','Bon Bon':'','Marisqueira Azul':'','Schistó':'','Vinha':'vinha boutique','Desarma':'views baia','Le Monument':'monumental palace','Barão Fladgate':'yeatman'}
GEO=json.load(open(HERE+'/geocoded.json',encoding='utf8')) if os.path.exists(HERE+'/geocoded.json') else {}
for line in open(HERE+'/restaurantes.txt',encoding='utf8'):
    line=line.rstrip('\n')
    if not line or line[0]=='#': continue
    n,town,tags,lv=line.split('|'); cand=[]
    for src,sc in((pool.get(norm(n),[]),0),(pool.get('restaurante '+norm(n),[]),0),(cpool.get(core(n),[]),1)):
        for p,e in src:
            i=concelho_idx(*p)
            near=lv and sc==0 and GEO.get('@'+town) and dist(p[0],p[1],GEO['@'+town][0],GEO['@'+town][1])<14
            if i is not None and (near or norm(feats[i]['info'][0])==norm(town)): cand.append((sc,e['tags']['amenity']!='restaurant',-len(e['tags']),p,e,feats[i]['info']))
    if not cand and HOST.get(n):
        for h in places:
            if h['k']=='h' and HOST[n] in norm(h['n']) and norm(h['c'])==norm(town): cand=[(3,0,0,(h['a'],h['o']),{'id':'h'+norm(n).replace(' ',''),'tags':{}},concelho_idx(h['a'],h['o']))]; cand=[(*cand[0][:5],feats[cand[0][5]]['info'])]; loose.append((n,'->',h['n'])); break
    if not cand and n not in SKIPLOOSE and len(core(n).split())>=2:
        cw=set(core(n).split())
        for k,v in cpool.items():
            if cw<=set(k.split()):
                for p,e in v:
                    i=concelho_idx(*p)
                    if i is not None and norm(feats[i]['info'][0])==norm(town): cand.append((len(k),0,0,p,e,feats[i]['info']))
        if cand: cand.sort(key=lambda c:c[:3]); loose.append((n,'~',cand[0][4]['tags']['name']))
    key=n+'|'+town
    if not cand and GEO.get(key):
        g=GEO[key]; i=concelho_idx(g[0],g[1])
        if i is not None and norm(feats[i]['info'][0])==norm(town): cand=[(5,0,0,(g[0],g[1]),{'id':'g'+norm(n+town).replace(' ',''),'tags':{}},feats[i]['info'])]; loose.append((n,'geo',g[2]))
    if not cand and (lv or n in SOURCED):
        g=GEO.get('@'+town)
        if g: cand=[(9,0,0,(g[0],g[1]),{'id':'z'+norm(n+town).replace(' ',''),'tags':{}},(town,*feats[concelho_idx(g[0],g[1])]['info'][1:]))]; aprox.append(n)
    if not cand: miss.append((n,town,lv)); continue
    cand.sort(key=lambda c:c[:3]); _,_,_,p,e,inf=cand[0]
    t=[x for x in tags.split(',') if x]
    if coast(*p)<.35 and 'praia' not in t: t.append('praia')
    sc={'M2':9,'M1':6,'BIB':4}.get(lv,0)+(3 if 'classico' in t else 0)+(1 if 'vista' in t else 0)+(1 if 'tasca' in t else 0)+(.5 if 'aconchegante' in t else 0)
    q=dict(i='r'+str(e['id']),k='r',n=n,a=p[0],o=p[1],c=town if lv else inf[0],g=inf[2],t=t)
    if inf[1] and inf[1] not in('Madeira','Açores'): q['d']=inf[1]
    if lv: q['x']=lv
    w=web(e['tags'].get('website') or e['tags'].get('contact:website'))
    if w: q['w']=w
    if str(q['i']).startswith('rz'): q['z']=1
    if any(o['k']=='r' and o['a']==q['a'] and o['o']==q['o'] and 'z' not in q and core(o['n'])[:5]==core(n)[:5] for o in places): continue
    finish(q,sc); add(q)
# ---- free photos (Wikimedia Commons, by name and distance)
ph=0
try:
    W=L('wd.json')['results']['bindings']
    GEN=STOP|{'hotel','palace','palacio','spa','resort','pousada','quinta','hoteis','grande','grand'}
    for p in places:
        a={w for w in norm(p['n']).split() if w not in GEN and len(w)>2}
        for b in W:
            m=re.findall(r'-?[\d.]+',b['c']['value']); d=dist(p['a'],p['o'],float(m[1]),float(m[0]))
            B={w for w in norm(b['iLabel']['value']).split() if w not in GEN and len(w)>2}
            if d<.3 and a and B and (a<=B or B<=a): p['f']=urllib.parse.unquote(b['img']['value'].split('/')[-1]); ph+=1; break
except Exception as ex: print('photos skipped',ex)
json.dump(places,open(OUT+'lugares.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
# ---- map
def rdp(r,eps):
    if len(r)<4: return r
    keep={0,len(r)-1}; st=[(0,len(r)-1)]
    while st:
        a,b=st.pop(); A,B=r[a],r[b]; m=0;ix=None; dx,dy=B[0]-A[0],B[1]-A[1]; l=math.hypot(dx,dy)
        for i in range(a+1,b):
            q=r[i]; d=abs(dy*q[0]-dx*q[1]+B[0]*A[1]-B[1]*A[0])/l if l else math.hypot(q[0]-A[0],q[1]-A[1])
            if d>m: m=d;ix=i
        if m>eps: keep.add(ix); st+=[(a,ix),(ix,b)]
    return [r[i] for i in sorted(keep)]
gj=[]
for f in feats:
    ps=[]
    for q in f['polys']:
        r=[[round(p[0],4),round(p[1],4)] for p in rdp(q[0],.0004)]
        if len(r)>3: ps.append([r])
    gj.append(dict(type='Feature',properties=dict(n=f['info'][0],g=f['info'][2],d=f['info'][1]),geometry=dict(type='MultiPolygon',coordinates=ps)))
json.dump(dict(type='FeatureCollection',features=gj),open(OUT+'concelhos.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print('hoteis',nh,'restaurantes',len(places)-nh,'sem coordenadas',bad,'fotos',ph)
print('raridade',C.Counter((p['k'],p['r']) for p in places)); print('tipos',C.Counter(x for p in places for x in p['t']).most_common())
print('concelhos',len({f['info'][0] for f in feats}),'sem nome certo',[f['info'][0] for f in feats if not f['info'][2]])
print('FALTAM',len(miss),miss)
for f in('lugares.json','concelhos.json'): print(f,os.path.getsize(OUT+f)//1024,'KB')
json.dump(miss,open(S+'miss.json','w',encoding='utf8'),ensure_ascii=False)
print('APROX',aprox)
print('SOLTOS',*loose,sep='\n')
print('LENDARIOS',[p['n'] for p in places if p['r']==4][:60])
