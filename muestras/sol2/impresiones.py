# Una impresión por producto (los 28): python impresiones.py [slug ...] [muro] -> web/public/img/sol2/i/<slug>.webp y -g.webp; muro: las trece de la portada en m/
from recetas import *
SAL='../../web/public/img/sol2/'
N=lambda *p,**k:dict(modo='neg',partes=list(p),**k);C=lambda *p,**k:dict(modo='con',partes=list(p),fondo=None,**k)
R2={
'revitalizador-13-1':C(['pla1',.10,1.30,1.55,24,[0,0]],tono=['tin',.0,None],den=1.05,frasco=[.60,.55,.86,-5]),
'antioxidante-13-1':N(['hel1',.20,1.06,1.05,12,[0,5]],['hel1',.92,1.10,.9,-16,[5,10]],tono=['tin',.12,'neg'],den=1.1,fondo=['sangre'],frasco=[.52,.57,.80,4]),
'desparasitante-herba-clean-13-1':C(['hel2',.96,1.16,1.35,-38,[0,2]],['hel2',.50,1.2,.95,-64,[1,5]],tono=['tin',.25,'neg'],den=1.15,frasco=[.34,.57,.82,-3]),
'inhibidor-herba-clean-13-1':N(['pla2',.66,1.12,1.25,-12,[0,6]],tono=['tin',.0,None],den=1.2,fondo=['tira',6],frasco=[.34,.56,.80,0]),
'cannabidiol-full-spectrum-100mg':N(['can1',.50,1.16,1.22,-6,[0,5]],tono=['cbd',.0,None],den=1.,fondo=['sangre'],frasco=[.62,.58,.80,6]),
'cannabidiol-full-spectrum-1000mg':C(['can2',.34,1.05,1.1,-10,[0,0]],tono=['cbd',.06,'mic'],den=1.2,frasco=[.62,.53,.90,-4]),
'aromazen-canela-cbd':N(['lav3',.24,1.10,1.15,10,[1,7]],tono=['aro',.45,'cui'],den=1.05,fondo=['bajada',1.35,.18],frasco=[.62,.58,.74,7]),
'aromazen-lavanda-cbd':C(['lav1',.30,1.14,1.18,12,[0,0]],['lav1',.10,1.2,1.0,-6,[2,6]],tono=['aro',.0,None],den=1.1,frasco=[.66,.58,.78,-6]),
'aromazen-menta-cbd':N(['lav2',.78,1.14,1.25,-14,[0,5]],tono=['aro',.10,'neg'],den=1.15,fondo=['cuarto',0.,0.,1.15],frasco=[.38,.56,.76,4]),
'aromazen-romero-cbd':C(['rom1',.34,1.12,1.25,-8,[0,0]],['rom1',.80,1.2,1.0,14,[1,5]],tono=['aro',.22,'neg'],den=1.15,frasco=[.60,.58,.78,0]),
'unguento-analgesico-cbd':C(['bug2',.44,1.18,1.25,-14,[0,0]],tono=['cui',.0,None],den=1.1,frasco=[.57,.60,.52,0]),
'desodorante-de-coco-stick-40g':N(['bug1',.10,-.10,1.35,166,[0,5]],tono=['cui',.10,'neg'],den=1.,fondo=['sangre'],frasco=[.60,.57,.74,5]),
'desodorante-de-coco-roll-on-60g':C(['bug1',.02,.02,1.30,128,[0,1],[.03,.96]],tono=['cui',.0,None],den=1.1,frasco=[.56,.60,.72,-7]),
'crema-corporal-humectante-250g':N(['bug2',.82,1.1,1.1,16,[0,4]],tono=['cui',.18,'aro'],den=1.1,fondo=['tira',5],frasco=[.42,.60,.66,0]),
'lubrisex-natural':N(['bug1',.95,1.15,1.1,-22,[0,6]],tono=['cui',.30,'aro'],den=.95,fondo=['bajada',1.3,.16],frasco=[.46,.54,.80,-4]),
}
TODAS={**R,**R2}
# ancho y alto de cada impresión en la página de su línea a 1440; los grandes abren
DIM={'microdosis-relax':(560,620),'microdosis-hipertension':(400,540),'microdosis-diabetes':(250,290),'microdosis-colitis':(270,350),'microdosis-gastritis':(340,350),'propoleo-natural':(620,330),'calculos-biliares':(330,520),'varices-circulacion':(380,420),'vias-respiratorias':(330,480),'depuracion-de-higado':(210,270),'revitasex':(720,520),'microdosis-artritis':(300,440),'ciclo-menstrual':(230,320),
'revitalizador-13-1':(520,660),'antioxidante-13-1':(340,470),'desparasitante-herba-clean-13-1':(460,420),'inhibidor-herba-clean-13-1':(380,520),
'cannabidiol-full-spectrum-100mg':(400,540),'cannabidiol-full-spectrum-1000mg':(620,700),
'aromazen-canela-cbd':(300,400),'aromazen-lavanda-cbd':(440,600),'aromazen-menta-cbd':(330,360),'aromazen-romero-cbd':(260,440),
'unguento-analgesico-cbd':(460,480),'desodorante-de-coco-stick-40g':(300,440),'desodorante-de-coco-roll-on-60g':(360,400),'crema-corporal-humectante-250g':(440,360),'lubrisex-natural':(280,420)}
if __name__=='__main__':
    from multiprocessing import Pool
    import json
def una(sl):
    w,a=DIM[sl];e={'microdosis-relax':.96,'propoleo-natural':1.5}.get(sl,1);S=min(1.6,900/w) if w<600 else 1.35;r=json.loads(json.dumps(TODAS[sl]))
    for p_ in r['partes']: p_[3]*=e
    if sl=='calculos-biliares': r['frasco']=[.66,.58,.74,0]
    if sl=='microdosis-relax': r['frasco']=[.5,.60,.72,4]
    h=Lam(w,a,S,300+zlib.crc32(sl.encode())%97);imprime(h,r,w,a,sem=zlib.crc32(sl.encode())%9+1,slug=sl);o=h.pinta();i=Image.fromarray((np.clip(o,0,1)**(1/2.2)*255+rg(1).random(o.shape)*.999).clip(0,255).astype(np.uint8))
    os.makedirs(SAL+'i',exist_ok=True);i.save(SAL+f'i/{sl}-g.webp',quality=66,method=6);c=i.resize((max(260,round(w*.72)),round(a*max(260,round(w*.72))/w)),Image.LANCZOS);c.save(SAL+f'i/{sl}.webp',quality=62,method=6)
    return sl,i.size,c.size,os.path.getsize(SAL+f'i/{sl}-g.webp')//1024,os.path.getsize(SAL+f'i/{sl}.webp')//1024
def sola(sl):
    """agotado: la misma impresión con la huella del frasco y sin el frasco -> i/<slug>-s.webp"""
    w,a=DIM[sl];W=max(260,round(w*.72));S=W/w;r=json.loads(json.dumps(TODAS[sl]))
    if sl=='calculos-biliares': r['frasco']=[.66,.58,.74,0]
    if sl=='microdosis-relax': r['frasco']=[.5,.60,.72,4]
    h=Lam(w,a,S,300+zlib.crc32(sl.encode())%97);imprime(h,r,w,a,sem=zlib.crc32(sl.encode())%9+1);o=np.clip(h.pinta(),0,1);x,y,al,g=r['frasco']
    _,m=prod(sl,round(al*a*S),g);m=des(np.pad(m,8),1.1*S);X,Y=int(x*w*S-m.shape[1]/2),int(y*a*S-m.shape[0]/2);M=np.zeros(o.shape[:2],np.float32);q=max(0,Y),min(M.shape[0],Y+m.shape[0]),max(0,X),min(M.shape[1],X+m.shape[1]);M[q[0]:q[1],q[2]:q[3]]=np.clip(m[q[0]-Y:q[1]-Y,q[2]-X:q[3]-X],0,1);M=M[...,None]
    papel=hexc('#eef0ed')
    o=o*(1-.93*M)+papel*.93*M if r['modo']!='con' else o*np.exp(-tono(*r['tono'])*(.34*M+.10*(1-M)))
    f=SAL+f'i/{sl}-s.webp';Image.fromarray((np.clip(o,0,1)**(1/2.2)*255).astype(np.uint8)).resize((W,round(a*W/w)),Image.LANCZOS).save(f,quality=60,method=6);return sl,os.path.getsize(f)//1024
def chica(a):
    i,(n,x,y,w,al,g)=a;q=Lam(w,al,1.5,140+i);imprime(q,R[n],w,al,sem=i+1,slug=n);o=q.pinta();os.makedirs(SAL+'m',exist_ok=True);f=SAL+f'm/{n}.webp';Image.fromarray((np.clip(o,0,1)**(1/2.2)*255).astype(np.uint8)).save(f,quality=60,method=6);return n,os.path.getsize(f)//1024
if __name__=='__main__':
    a=sys.argv[1:]
    with Pool(6) as P:
        if 'muro' in a:
            import pb
            for r in P.imap(chica,list(enumerate(pb.M_E))): print(*r,flush=True)
        if 'solas' in a:
            for r in P.imap(sola,list(TODAS)): print(*r,flush=True)
        L=[s for s in a if s in TODAS] or ([] if a else list(TODAS));J='../../web/src/sol/impresiones.json';D=json.load(open(J)) if os.path.exists(J) else {}
        for s,g,c,k,k2 in P.imap(una,L): D[s]=[*c,g[0]];print(s,g,c,k,k2,'KB',flush=True)
        json.dump(D,open(J,'w'),separators=(',',':'))
