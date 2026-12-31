# Camino 1: capas de cal. El muro del patio con sus cinco colores uno debajo de otro, como cala de restaurador.
from taller import *
CAL,R,T,K,Y,V=map(hexc,('#e6dfd2','#9c2b22','#1d6462','#b23f67','#d39a2b','#5a3a6b'))
SOL=(1.16,1.02,.80);AMB=(.235,.265,.335);LG=(-.72,-.66,.46)
def aplanado(H,W,c,sem,viejo=1.):       # cal con brochazos cruzados, nubes de pigmento y salitre
    n=fbm(H,W,340,sem,6);b=fbm(H,W,60,sem+1,5,ex=3.4,ey=.55)*.5+fbm(H,W,60,sem+2,5,ex=.6,ey=3)*.5;f=fbm(H,W,5,sem+3,3)
    k=(.72+.62*n+.34*(b-.5)+.16*(f-.5))[...,None];g=paso(.58,.78,fbm(H,W,190,sem+4,6))[...,None]*.24*viejo
    a=c*k;return a*(1-g)+(a*.55+hexc('#cfc3b2')*.42)*g
def relieve(H,W,sem): return fbm(H,W,240,sem,3)*16+fbm(H,W,46,sem+1,4,ex=1.8)*4.6+fbm(H,W,9,sem+2,3)*1.5+rg(sem).random((H,W)).astype(np.float32)*.22
def grietas(H,W,sem,n=5):
    im=Image.new('L',(W,H));d=ImageDraw.Draw(im);r=rg(sem)
    def g(x,y,a,l,w):
        for i in range(l):
            a+=r.normal()*.15+(.5 if r.random()<.04 else 0)*r.choice([-1,1]);x2=x+math.cos(a)*5;y2=y+math.sin(a)*5;d.line([(x,y),(x2,y2)],fill=int(150+100*r.random()),width=max(1,round(w*(1-i/l))));x,y=x2,y2
            if r.random()<.02 and l>24: g(x,y,a+r.choice([-1,1])*.9,l//2,w*.7)
    for _ in range(n): g(r.random()*W,r.random()*H,r.random()*6.3,int(30+70*r.random()),1.5)
    return np.asarray(im,np.float32)/255
def muro(H,W,capas,sem=3,calma=(),amp=1.):   # capas: (color, campo) de afuera hacia adentro; campo>0 deja ver esa capa
    Q=np.zeros((H,W),np.float32)
    for x0,y0,x1,y1 in calma: Q[max(0,y0):y1,max(0,x0):x1]=1
    Q=np.clip(des(Q,16)*1.25,0,1);A=aplanado(H,W,capas[0][0],sem);h=relieve(H,W,sem);todo=np.zeros((H,W),np.float32);bor=[fbm(H,W,120,sem+50+i*3,7,.62)-.5 for i in range(6)];FI=[fbm(H,W,15,sem+51+i*3,4,.6)-.5 for i in range(6)];fin=FI[5]
    for i,(c,F) in enumerate(capas[1:]):
        q=F+(bor[i]*190*amp+FI[i]*34*amp)
        isla=paso(.665,.70,fbm(H,W,46,sem+80+i,5,.55))*paso(150,20,q)*paso(0,12,q)*(1-Q)   # costras que quedaron pegadas
        m=paso(-.9,.9,q)*(1-isla);cal=paso(-1,1,q)*paso(13+22*fin*2,2,q)*(1-isla)        # enlucido blanco entre mano y mano
        B=aplanado(H,W,c,sem+20+i*7);B=mez(B,hexc('#ded5c6')*(.8+.4*fin)[...,None],cal*.86);A=mez(A,B,m);h=h-m*2.6-cal*.5;todo=np.maximum(todo,np.exp(-(q/70)**2))
    g=grietas(H,W,sem+9,4)*(1-Q);A=A*(1-.72*g[...,None]);h=h-g*1.8
    zona=paso(.56,.68,fbm(H,W,210,sem+71,4)*.75+.25*todo);pic=paso(.70,.735,fbm(H,W,11,sem+70,4))*zona*(1-Q);A=mez(A,hexc('#a48d74')*(.7+.6*fin)[...,None],pic*.8);h=h-pic*2.2;A=mez(A,des(A,2.2),Q*.7);return A,h*(1-.62*Q)+des(h,12)*.62*Q
def cantera(H,W,sem,calma=()):
    Q=np.zeros((H,W),np.float32)
    for a0,b0,a1,b1 in calma: Q[max(0,b0):b1,max(0,a0):a1]=1
    Q=np.clip(des(Q,14)*1.2,0,1)
    a=hexc('#c2ab98')*(.62+.7*fbm(H,W,150,sem,6)+.22*(fbm(H,W,4,sem+1,3)-.5))[...,None];p=paso(.70,.75,fbm(H,W,6,sem+2,3,ex=1.7))*paso(.45,.6,fbm(H,W,120,sem+9,4))*(1-Q);q=paso(.6,.8,fbm(H,W,70,sem+3,4))
    a=mez(a*(1-.5*p[...,None]),hexc('#8a5f4a'),q*.35);return a,fbm(H,W,30,sem+4,5)*5+fbm(H,W,5,sem+5,2)*1.5-p*2.4
def escena(W,H,capas,P,rep,sombra,out,sem=3,frente=None,calma=(),amp=1.,bajo=0,x0=-99,x1=9999,alero=0,som_mu=(150,.22),desv=(.62,.16)):
    """rep: y donde la repisa toca el muro; frente: y de la orilla. Productos encima, con su sombra hacia la derecha."""
    A,h=muro(H,W,capas,sem,calma,amp);fr=frente or rep+60
    if rep<H:
        C,hc=cantera(H,W,sem+200,calma);yy=np.arange(H,dtype=np.float32)[:,None]+ (fbm(H,W,90,sem+201,4)-.5)*7*(np.ones((H,W),np.float32))
        top=paso(rep-1,rep+1,yy)*(1-paso(fr-1.5,fr+1.5,yy));lado=paso(x0-2,x0+2,np.arange(W,dtype=np.float32)[None]+(fbm(H,W,40,sem+202,4)-.5)*9)*(1-paso(x1-2,x1+2,np.arange(W,dtype=np.float32)[None]+(fbm(H,W,40,sem+203,4)-.5)*9));top=top*lado;car=paso(fr-1.5,fr+1.5,yy)*lado
        deb=np.zeros((H,W),np.float32)
        if bajo: car=car*(1-paso(fr+bajo-1.5,fr+bajo+1.5,yy));deb=paso(fr+bajo-1,fr+bajo+1,yy)*(1-paso(fr+bajo+20,fr+bajo+44,yy-(np.arange(W)[None]*0)))*paso(x0+20,x0+60,np.arange(W,dtype=np.float32)[None])*(1-paso(x1+6,x1+40,np.arange(W,dtype=np.float32)[None]))
        A=mez(mez(A,C*1.12,top),C*.80,car);h=h*(1-top-car)+hc*(top*.45+car)
        esq=np.exp(-((yy-fr)/3.2)**2)*lado;h=h+esq*3;A=A*(1+.35*esq)[...,None];A=A*(1-(.42*np.exp(-np.clip(rep-yy,0,99)/9)*(yy<=rep)+.22*np.exp(-np.clip(yy-rep,0,99)/6)*(yy>rep))*lado)[...,None]
    s=np.ones((H,W),np.float32)
    if sombra is not None: sombra=np.clip(sombra*2.6,0,1);s=1-.95*des(sombra,1.8)
    if alero: s=np.minimum(s,1-.93*des(1-paso(alero-1,alero+1,np.arange(H,dtype=np.float32)[:,None]-np.arange(W)[None]*.012+(fbm(H,W,30,sem+400,3)-.5)*5),2))
    if rep<H: s=np.minimum(s,1-.92*des(deb,2.5))
    items=[]
    for q in sorted(P,key=lambda q:q[2]):
        slug,x,y,a=q[:4];c,m=prod(slug,a);w=m.shape[1];items.append((c,m,x-w/2,y-a,a,w,y))
        # sombra proyectada: por la repisa y luego sube por el muro
        prof=max(6,(y-rep))*1.0;dx=prof*desv[0]+a*.10;M=capa(H,W,m,x-w/2+dx,min(y,rep+8)-a*(1-desv[1]*.5));lim=(np.arange(H)[:,None]<rep+2)*1.
        s=np.minimum(s,1-.90*des(M,3+a*.012)*lim)
        if rep<H:       # tramo en el piso de la repisa
            yy=np.arange(H,dtype=np.float32)[:,None];xx=np.arange(W,dtype=np.float32)[None];t=np.clip((y-yy)/max(1,y-rep),0,1);cx=x+dx*t;pi=(np.abs(xx-cx)<w*.47)*(yy>rep-1)*(yy<y+2)
            s=np.minimum(s,1-.90*des(pi.astype(np.float32),2.4))
    o=pinta_luz(A,h,LG,SOL,AMB,s,k=.62);sp=des(s,5)
    for c,m,x,y,a,w,by in items:
        ct=capa(H,W,des(np.pad(m,((0,30),(20,20)))[-46:],4),x-20,by-17);o=o*(1-.62*ct*(np.arange(H)[:,None]>by-5))[...,None]
        cc=capa(H,W,c,x,y);mm=capa(H,W,m,x,y);so=np.asarray(img(sombra).transform((W,H),Image.AFFINE,(1,0,-34,0,1,-20),Image.BILINEAR)) if sombra is not None else np.zeros((H,W),np.float32)
        l=1-.50*des(np.clip(so,0,1),7);u=(np.arange(W)[None]-x)/w;lz=(1.06-.30*paso(.5,1.05,u))        # la luz viene de la izquierda
        cc=cc*(np.array(SOL)*.80*l[...,None]+np.array(AMB)*.42)*lz[...,None];o=mez(o,cc,mm)
    vin=1-.10*fbm(H,W,700,sem+300,2)[...,None];sale(1.06*o*vin/(1+.10*o),out)
