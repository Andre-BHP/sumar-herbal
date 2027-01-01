# Láminas de la tienda: python web.py pb_m [pb_e ...] [claro|oscuro]  ->  web/public/img/sol2 y web/src/sol/arte.json (posiciones)
# La misma pintura de las muestras, sin lo que cambia solo (productos del muro, barra): eso lo pone la página.
from pag import *
import pb,glob,re
SAL='../../web/public/img/sol2/';ARTE='../../web/src/sol/arte.json';os.makedirs(SAL,exist_ok=True)
# letra en claro y en oscuro: los mismos tonos de src/sol/sol.css
LETRA={False:dict(papel='#f5f6f3',tinta='#1f1b29',aro='#4a3568',mic='#93291f',tin='#17595c',cui='#a83a5e',noche='#120e18'),True:dict(papel='#fbf7ee',tinta='#ece9e0',aro='#b9a5dd',mic='#f0897a',tin='#6cc0c2',cui='#f091ae',noche='#120e18')}
def guarda(z,n,q):
    f=SAL+n+'.webp';Image.fromarray(z).save(f,quality=q,method=6);return os.path.getsize(f)
def lamina(n,p,pinta,q,osc=False,S=None,cortes=None):
    """pinta la página p y la corta en tramos; lo de enfrente (plantas y frascos que cruzan letras) va aparte"""
    p.S=S or p.S;p.n='w_'+n;p.arma(False);R=json.loads(subprocess.run(['node','rect.mjs',p.n+'.html',str(p.W)],capture_output=True,text=True,encoding='utf-8').stdout);os.remove(p.n+'.html')
    h=Lam(p.W,p.H,p.S,p.sem,oscuro=osc);h.R=R;h.calla([r['r'] for r in R if r['q']=='1']);pinta(h);o=np.clip(h.pinta(),0,1);S=p.S
    L=LETRA[osc];mal=[]
    for r in R:
        x0,y0,x1,y1=[int(v*S) for v in r['r']];z=o[max(0,y0):y1,max(0,x0):x1]
        if not z.size or r['q']=='2': continue
        k=next((a for a,b in LETRA[False].items() if b.lower()==r['c'].lower()),None);c=(hexc(L[k] if k else r['c'])*np.array([.2126,.7152,.0722])).sum();l=(z*np.array([.2126,.7152,.0722])).sum(-1);v=float(np.percentile((np.maximum(l,c)+.05)/(np.minimum(l,c)+.05),5))
        if v<(3 if r['z']>=24 else 4.5): mal.append((round(v,1),r['z'],r['t'][:26]))
    a=(o**(1/2.2)*255+rg(1).random(o.shape)*.999).clip(0,255).astype(np.uint8);ch=p.W<700;C=cortes or [0]
    while C[-1]<p.H: d=(880 if ch else 960) if C[-1]==0 else (1700 if ch else 1400);C.append(p.H if p.H-C[-1]-d<500 else C[-1]+d)
    T=[];suf='-o' if osc else '';kb=0
    for i,(y0,y1) in enumerate(zip(C,C[1:])):
        kb+=guarda(a[int(y0*S):int(y1*S)],f'{n}-{i}{suf}',q);T.append(dict(f=f'{n}-{i}',x=0,y=y0,w=p.W,h=y1-y0))
    if h.mf is not None:
        for i,(y0,y1) in enumerate(zip(C,C[1:])):
            m=(h.mf[int(y0*S):int(y1*S)]*255).astype(np.uint8);yy,xx=np.where(m>6)
            if len(yy)<40: continue
            b=(xx.min(),yy.min(),xx.max()+1,yy.max()+1);kb+=guarda(np.dstack([a[int(y0*S):int(y1*S)],m])[b[1]:b[3],b[0]:b[2]],f'{n}-{i}d{suf}',q);T.append(dict(f=f'{n}-{i}d',x=round(b[0]/S,1),y=round(y0+b[1]/S,1),w=round((b[2]-b[0])/S,1),h=round((b[3]-b[1])/S,1),d=1))
    J=json.load(open(ARTE,encoding='utf-8')) if os.path.exists(ARTE) else {};J[n]=dict(w=p.W,h=p.H,t=T);json.dump(J,open(ARTE,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    Image.fromarray(a).save(f'f/w_{n}{suf}.png');print(n,'oscuro' if osc else 'claro',kb//1024,'KB; contraste bajo en:',mal or 'nada',flush=True)
def sin_vivos(f):                                      # lo que depende de la base lo pone la página: muro de Microdosis, gotas por objetivo y pie
    def g(h):
        rt,go=pb.rt,pb.gotas;pig=Lam.pig;pb.rt=lambda *a,**k:None;pb.gotas=lambda *a,**k:None
        Lam.pig=lambda s_,col,f_,den=1.,orilla='mojado',sem=1,**k:None if sem==15 else pig(s_,col,f_,den,orilla,sem,**k)
        try: f(h)
        finally: pb.rt,pb.gotas,Lam.pig=rt,go,pig
    return g
def corta(p,H): p.H=H;p.t_=[x for x in p.t_ if not (m:=re.search(r'top:([\d.]+)px',x)) or float(m.group(1))<H-20];return p
def pie(n,W,H,S):
    """el pie: una hoja de pigmento sin color propio (arriba cuánto cubre, abajo qué tan cargado); el color lo pone la página según la línea"""
    h=Lam(W,H,S,91);k=1;ch=W<700;h.tapa('lav2',W*(.97 if ch else .965),H*1.03,(250 if ch else 440),-10,(0,3));h.tapa('lav3',W*(.80 if ch else .90),H*1.08,(200 if ch else 340),-34,(3,8))
    f=h.pol([(-120,34*k),(W*.48,20*k),(W+160,42*k),(W+160,H+200),(-120,H+200)]);h.pig(np.ones(3,np.float32),f,1.,'mojado',15,g=2,charco=.6,amp=.6 if W>700 else .35);T=h.T[...,0];m=np.clip(T/.62,0,1);b=np.clip(1-(T-.75)*.34,.55,1)
    Image.fromarray((np.concatenate([m,b])*255).astype(np.uint8)).save(SAL+n+'.webp',quality=62,method=6);print(n,os.path.getsize(SAL+n+'.webp')//1024,'KB')
P={'pb_m':lambda o:lamina('pb_m',corta(pb.celular_b(),6180),sin_vivos(pb.pinta_bm),56,o),'pb_e':lambda o:lamina('pb_e',corta(pb.escritorio_b(),5930),sin_vivos(pb.pinta_b),64,o,1.34)}
if __name__=='__main__':
    a=sys.argv[1:];T=[x=='oscuro' for x in a if x in('claro','oscuro')] or [False,True]
    if 'pie' in a: pie('pie-e',1440,480,1.34);pie('pie-m',390,1040,1.5)
    for n in a:
        if n in P: [P[n](o) for o in T]
