# Lámina de cada producto: python hojas.py [slug ...] -> web/public/img/sol2/h/<slug>-{e,m}.webp (arriba cuánto cubre, abajo qué tan cargado; el color lo pone la página)
# y e/<slug>.webp, la etiqueta de cerca. El color y la letra de cada hoja van en web/src/sol/hojas.json. Después: node giro/poster28.mjs
from impresiones import *
from multiprocessing import Pool
import json
def hexa(a): return '#'+''.join('%02x'%round(float(v)**(1/2.2)*255) for v in np.clip(np.exp(-a),0,1))
def lumi(x): return float((hexc(x)*np.array([.2126,.7152,.0722])).sum())
def color(r):
    a=tono(*r['tono']);c=hexa(a);l=lumi(c)
    if l>.24: return c,'#120e18'
    while (lumi('#fbf7ee')+.05)/(l+.05)<6: a=a*1.04;c=hexa(a);l=lumi(c)
    return c,'#fbf7ee'
def calma(q,W,H,S,m):                         # detrás del nombre y de la compra la planta queda insinuada, no blanca: se lee y se sigue viendo
    y,x=np.mgrid[0:q.shape[0],0:q.shape[1]].astype(np.float32)/S;g=lambda v,a,b:np.clip((v-a)/(b-a),0,1)
    if m: k=np.maximum(1-g(y,190,250),g(y,650,700)*(1-g(y,845,860)))
    else: k=np.maximum((1-g(x,760,900))*(1-g(y,870,885)),1-g(y,64,110))
    return np.where(k>0,np.maximum(q,q*(1-k)+k*(.84+.16*q)),q)
def hero(sl,m):
    W,H,S=(390,880,1.4) if m else (1440,940,1);r=TODAS[sl];s=zlib.crc32(sl.encode());h=Lam(W,H,S,s%89+5);P=[p[0] for p in r['partes']];k=(s%7)/7
    for i,n in enumerate(P[:2] if len(P)>1 else P*2):
        big=i==0;al=H*((1.02+.16*k) if big else .62)*(.62 if m else 1)
        x=W*((.60+.14*k) if big else (.97 if m else .93));y=(H*.83 if m else H*1.0) if big else (H*.60 if m else H*1.04)
        h.tapa(n,x,y,al,(-14+26*k) if big else (-26 if k<.5 else 18),(0,(4 if big else 14)*(1 if not m else .5)))
    f=h.pol([(-120,-120),(W+160,-120),(W+160,H-26),(-120,H-16)]);h.pig(np.ones(3,np.float32),f,1.,'mojado',s%40,g=[3,66,88,8,74][s%5],charco=.6,amp=.5 if W>700 else .32);T=h.T[...,0];q=np.clip(T/.62,0,1);q=calma(q,W,H,S,m);b=np.clip(1-(T-.75)*.34,.55,1)
    f=SAL+f'h/{sl}-{"m" if m else "e"}.webp';os.makedirs(SAL+'h',exist_ok=True);Image.fromarray((np.concatenate([q,b])*255).astype(np.uint8)).save(f,quality=52,method=6);return os.path.getsize(f)//1024
def cerca(sl):
    W,H,S=760,540,1.15;r=TODAS[sl];c,_=color(r);h=Lam(W,H,S,7+zlib.crc32(sl.encode())%50);h.pig(tono(*r['tono']),h.rec(-99,-99,999,800),.42,'mojado',1,g=8,charco=.7)
    y,a=(60,1120) if 'unguento' not in sl else (270,460)
    if 'aromazen' in sl: y=-120
    if 'stick' in sl or 'roll-on' in sl: y,a=(215,700)
    if 'crema' in sl: y,a=(120,900)
    if 'lubrisex' in sl: y,a=(200,1300)
    if 'cannabidiol' in sl or '13-1' in sl: y,a=(10,1150)
    h.frasco(sl,W*.5,y,a,0);o=h.pinta();os.makedirs(SAL+'e',exist_ok=True);f=SAL+f'e/{sl}.webp';Image.fromarray((np.clip(o,0,1)**(1/2.2)*255).astype(np.uint8)).save(f,quality=68,method=6);return os.path.getsize(f)//1024
def todo(sl): return sl,hero(sl,0),hero(sl,1),cerca(sl),*color(TODAS[sl])
if __name__=='__main__':
    L=sys.argv[1:] or list(TODAS);J='../../web/src/sol/hojas.json';D=json.load(open(J)) if os.path.exists(J) else {}
    with Pool(6) as p:
        for s,a,b,c,x,l in p.imap(todo,L): D[s]=[x,l];print(s,a,b,c,'KB',x,l,flush=True)
    json.dump(D,open(J,'w'),separators=(',',':'))
