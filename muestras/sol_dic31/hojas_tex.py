# Hojas como placa de rayos: cuánta luz deja pasar cada punto. Blanco = pasa toda. Base abajo, punta arriba.
from taller import *
def celdas(h,w,n,sem,ex=1.):                      # retícula de nervios finos: orilla entre celdas
    r=rg(sem);gy=n;gx=max(2,int(n*w/h/ex));P=np.stack([(np.arange(gy+2)[:,None]-1+r.random((gy+2,gx+2)))/gy*h,(np.arange(gx+2)[None]-1+r.random((gy+2,gx+2)))/gx*w],-1)
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32);cy=(yy/h*gy).astype(int)+1;cx=(xx/w*gx).astype(int)+1;d1=np.full((h,w),1e9,np.float32);d2=d1.copy()
    for a in(-1,0,1):
        for b in(-1,0,1):
            p=P[np.clip(cy+a,0,gy+1),np.clip(cx+b,0,gx+1)];d=np.hypot(yy-p[...,0],(xx-p[...,1])).astype(np.float32);m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));d1=np.where(m,d,d1)
    return np.exp(-((d2-d1)/(h/gy*.085))**2)
def hoja_t(f,h,w,perf,sem,base=.8,N=9,c1=.9,c2=.5,sec=.5,ter=.22,cel=34,sierra=0,ns=0,rotos=1,prim=.05,k=1.,rasgos=0,fib=0,asim=.05,extra=None,mord=1):
    r=rg(sem);yy,xx=np.mgrid[0:h,0:w].astype(np.float32);u=1-yy/(h-1);x=(xx/(w-1)-.5)*2;ondas=fbm(h,w,h*.3,sem,2)-.5
    x=x-.10*np.sin(u*3.1+r.random()*6)*u*(w/h<.6)-.06*ondas;pf=np.interp(np.linspace(0,1,400),np.linspace(0,1,len(perf)),perf);pf=np.convolve(np.pad(pf,28,'reflect',reflect_type='odd'),np.hanning(57)/np.hanning(57).sum(),'valid').clip(.004);W=np.interp(u,np.linspace(0,1,400),pf).astype(np.float32);W=W*(1+asim*np.sign(x)*r.normal())+.03*(fbm(h,w,h*.09,sem+1,3)-.5)*(W>.05)
    if sierra: s=(u*ns+.35*(x>0))%1;W=W*(1-sierra*s**1.4)
    q=np.abs(x)/np.maximum(W,1e-3);m=paso(0,5/w,W-np.abs(x))
    ph=u*N-c1*q-c2*q*q+.5*(x>0)+(fbm(h,w,h*.2,sem+2,2)-.5)*.7;fr=np.abs(ph%1-.5)*2;an=N*2.1/h*(1-.55*q);S=np.exp(-((1-fr)/np.maximum(an*2.4,.01))**2) if sec else 0
    Pm=np.exp(-(x/np.maximum(prim*(1.15-u),.006))**2);T=celdas(h,w,cel,sem+3)*.7+celdas(h,w,int(cel*2.3),sem+4)*.5 if ter else 0
    D=base*(.80+.45*fbm(h,w,h*.25,sem+5,4))+1.7*Pm+sec*S*(1.1-.5*q)+ter*T
    if fib: D=D+fib*(fbm(h,w,w*.02+2,sem+6,2,ex=1,ey=60)-.5)*2
    D=D+.22*paso(.93,1,q)                          # borde un poco más grueso
    D=D+.55*paso(.80,.90,fbm(h,w,h*.028,sem+7,3))   # manchas de seco
    for i in range(rotos): cx,cy,R=r.choice([-1,1])*(.25+.3*r.random()),.15+.7*r.random(),(.02+.035*r.random());d=np.hypot((x-cx)*w/h*.5*2,(u-cy)*1.)+(fbm(h,w,h*.03,sem+20+i,3)-.5)*.06;m=m*paso(R*.5,R*.5+.006,d)
    for i in range(mord): sg=r.choice([-1,1]);cy=.2+.65*r.random();R=.05+.06*r.random();d=np.hypot((q*sg*np.sign(x)*sg-sg*1.02)*w/h*.6,u-cy)+(fbm(h,w,h*.03,sem+40+i,2)-.5)*.035;m=m*paso(R*.55,R*.55+.005,d)
    if rasgos:
        for i in range(rasgos):                    # rasgadura siguiendo el nervio, de la orilla hacia adentro
            sg=r.choice([-1,1]);k0=.08+.86*(i+r.random()*.7)/rasgos;d=(u-k0-(c1*q+c2*q*q)/N)+(fbm(h,w,h*.03,sem+60+i,2)-.5)*.008;fondo=.12+.5*r.random();gap=(.002+.016*r.random())*np.clip((q-fondo)/(1-fondo),0,1)**.8
            m=m*np.where((np.sign(x)==sg)&(q>fondo),paso(gap,gap+.0025,np.abs(d)),1)
    if extra is not None: m,D=extra(m,D,u,x,q,W,sem)
    T_=1-m*(1-np.exp(-D*k));Image.fromarray((np.clip(T_,0,1)*255).astype(np.uint8)).save(f'tex/{f}.png')
def tubo(f,h,w,sem,pet=False):
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32);u=1-yy/(h-1);x=(xx/(w-1)-.5)*2
    if not pet: W=.34+.36*np.sin(np.pi*np.clip(u*.9+.08,0,1))**.7;W=W*(1-.55*paso(.86,1,u)*(np.abs(np.sin(x*9+sem))));q=np.abs(x)/W;D=.75+.75*np.exp(-((np.sin(np.arcsin(np.clip(x/W,-1,1))*5.2))/.32)**2)+.6*q**4
    else: a=np.arctan2(x,u-.38);R=np.hypot(x,(u-.38)*1.25);W=.46+.17*np.cos(a*5+.4)+.06*np.sin(a*13+sem);q=R/W;D=.32+.35*np.exp(-((np.sin(a*9))/.3)**2)*(q<1)+.25*q**3
    m=paso(1.0,.95,q);T_=1-m*(1-np.exp(-D));Image.fromarray((T_*255).astype(np.uint8)).save(f'tex/{f}.png')
def espinas(m,D,u,x,q,W,sem):
    r=rg(sem+9);n=11;e=np.zeros_like(m)
    for i in range(n):
        for s in(-1,1):
            c=.10+.80*(i+r.random()*.5)/n;w0=np.interp(c,np.linspace(0,1,9),AG);dx=(s*x-w0+.02)/.13;dy=(u-c-.012*np.clip(dx,0,1))/.010;e=np.maximum(e,paso(.0,.12,1-np.clip(dx,0,1)-np.abs(dy))*(dx>-.3)*(dx<1))
    return np.maximum(m,e),np.where(e>m,2.2,D)
AG=[.42,.50,.58,.66,.70,.66,.50,.27,.015]
if __name__=='__main__':
    for i in range(4):
        s=100+i*37
        hoja_t(f'agave{i}',1400,320,AG,s,1.5,N=1,sec=0,ter=0,fib=.55,prim=.004,rotos=0,mord=i%2,extra=espinas)
        hoja_t(f'platano{i}',1600,620,[.04,.55,.78,.86,.88,.86,.78,.62,.40,.02],s,.85,N=62,c1=5.,c2=6.,sec=.38,ter=.05,cel=60,prim=.030,rotos=1+i%2,mord=1,rasgos=9+i*3)
        hoja_t(f'pinna{i}',520,150,[.50,.80,.74,.70,.64,.55,.44,.30,.03],s,.85,N=17,c1=1.4,c2=.4,sec=.5,ter=.06,cel=30,sierra=.055,ns=26,prim=.05,rotos=0,mord=int(i==3))
        hoja_t(f'bractea{i}',900,700,[.06,.42,.70,.84,.86,.76,.58,.34,.12,.01],s,.40,N=6,c1=1.3,c2=.7,sec=.62,ter=.42,cel=20,prim=.030,rotos=int(i==2),mord=int(i==1))
        hoja_t(f'bhoja{i}',800,520,[.05,.52,.80,.86,.80,.66,.46,.25,.02],s,1.0,N=6,c1=1.2,c2=.6,sec=.6,ter=.28,cel=24,prim=.035,rotos=i%2,mord=1)
        hoja_t(f'cana{i}',1300,260,[.05,.22,.46,.70,.84,.84,.70,.48,.24,.01],s,.95,N=19,c1=1.0,c2=.25,sec=.62,ter=.22,cel=46,sierra=.32,ns=19,prim=.055,rotos=int(i==1),mord=int(i>1))
        hoja_t(f'lavhoja{i}',700,80,[.35,.55,.66,.72,.74,.72,.62,.42,.05],s,1.0,N=8,sec=.12,ter=0,prim=.14,rotos=0,mord=0)
        hoja_t(f'romhoja{i}',500,70,[.45,.74,.82,.84,.84,.82,.78,.60,.12],s,1.35,N=8,sec=0,ter=0,prim=.01,rotos=0,mord=0,extra=lambda m,D,u,x,q,W,sem:(m,D+.8*paso(.55,.9,q)-.75*np.exp(-(x/.16)**2)))
        tubo(f'caliz{i}',300,150,s);tubo(f'corola{i}',240,240,s,True)
    n=['agave0','platano1','pinna0','bractea0','bhoja0','cana0','lavhoja0','romhoja0','caliz0','corola0'];o=Image.new('L',(1800,820),255);x=0
    for a in n: j=Image.open(f'tex/{a}.png');h=800;w=int(j.width*h/j.height);w,h=(w,h) if w<400 else (400,int(400*j.height/j.width));o.paste(j.resize((w,h)),(x,5));x+=w+6
    o.save('tex_hoja.png')
