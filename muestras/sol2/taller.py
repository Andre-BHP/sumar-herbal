# Materiales y luz por cálculo (numpy + PIL). Nada descargado: ruido, relieve, sol rasante y sombras de planta.
import numpy as np, json, re, sys, subprocess, math
from PIL import Image, ImageDraw, ImageFilter
rg=np.random.default_rng
def hexc(h): h=h.lstrip('#'); return (np.array([int(h[i:i+2],16) for i in(0,2,4)],np.float32)/255)**2.2
def sale(a,f): Image.fromarray((np.clip(a,0,1)**(1/2.2)*255+rg(1).random(a.shape)*.999).clip(0,255).astype(np.uint8)).save(f)
def img(a): return Image.fromarray(a.astype(np.float32),'F')
def des(a,s):
    if s<=.3: return a
    if a.ndim==3: return np.stack([des(a[...,i],s) for i in range(a.shape[2])],-1)
    k=max(1,int(s/4)); h,w=a.shape          # cajas x3 sobre reducida
    if k>1:
        b=img(a).resize((max(2,w//k),max(2,h//k)),Image.BOX); b=des(np.asarray(b),s/k); return np.asarray(img(b).resize((w,h),Image.BICUBIC))
    r=max(1,round(s*.95)); 
    for _ in range(3):
        for ax in(0,1):
            p=[(0,0),(0,0)]; p[ax]=(r+1,r); c=np.cumsum(np.pad(a,p,'edge'),ax,dtype=np.float64); n=a.shape[ax]
            a=((np.take(c,range(2*r+1,2*r+1+n),ax)-np.take(c,range(0,n),ax))/(2*r+1)).astype(np.float32)
    return a
def ruido(h,w,e,sem,ex=1,ey=1):
    gh,gw=max(2,int(h/(e*ey))+3),max(2,int(w/(e*ex))+3); g=rg(sem).random((gh,gw)).astype(np.float32)
    return np.asarray(img(g).resize((int(gw*e*ex)+1,int(gh*e*ey)+1),Image.BICUBIC))[:h,:w] if e>1.01 else rg(sem).random((h,w)).astype(np.float32)
def fbm(h,w,e,sem,oct=6,g=.5,ex=1,ey=1):
    t=np.zeros((h,w),np.float32);a=1;s=0
    for i in range(oct):
        if e<1: break
        q=ruido(h,w,max(e,1.02),sem*31+i,ex,ey); q=q if q.shape==(h,w) else np.asarray(img(q).resize((w,h))); t+=a*q;s+=a;a*=g;e/=2.03
    return t/s
def paso(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def mez(a,b,m): return a*(1-m[...,None])+b*m[...,None]
def normal(H,k):
    gy,gx=np.gradient(H); n=np.stack([-gx*k,-gy*k,np.ones_like(H)],-1); return n/np.linalg.norm(n,axis=-1,keepdims=True)
# sombra del propio relieve con sol rasante: marcha hacia la luz
def rasante(H,L,pasos=26,k=1.):
    d=np.array(L[:2]);d=d/np.linalg.norm(d);tan=L[2]/np.linalg.norm(L[:2]);s=np.ones_like(H);
    for i in range(1,pasos):
        l=i*(1+i*.06);dx,dy=int(round(d[0]*l)),int(round(d[1]*l)); q=np.roll(H,(-dy,-dx),(0,1)); s=np.minimum(s,1-paso(0,.9,(q*k-H*k-l*tan)))
    return s
def pinta_luz(A,H,L,sol,amb,som=None,k=1.,esp=0,br=30):
    L=np.array(L,np.float32);L/=np.linalg.norm(L);n=normal(H,k);d=np.clip((n*L).sum(-1),0,1)/L[2]*.92
    s=rasante(H,L,k=k)
    if som is not None: s=s*som
    oc=np.clip(1-(des(H,7)-H)*.16*k,.55,1.12)
    c=A*(d*s)[...,None]*np.array(sol,np.float32)+A*(np.array(amb,np.float32)*(oc*(.8+.2*n[...,2]))[...,None])
    if esp: h=L+np.array([0,0,1]);h/=np.linalg.norm(h); c+= (esp*np.clip((n*h).sum(-1),0,1)**br*s)[...,None]
    return c
# ---------- plantas: siluetas con nervadura, para sombra, impresión y hoja prensada ----------
class Lienzo:
    def __init__(s,w,h,S=2): s.S=S;s.w=w;s.h=h;s.im=Image.new('L',(w*S,h*S),0);s.d=ImageDraw.Draw(s.im)
    def pol(s,p,v=255): s.d.polygon([(x*s.S,y*s.S) for x,y in p],fill=v)
    def lin(s,p,w,v=255): s.d.line([(x*s.S,y*s.S) for x,y in p],fill=v,width=max(1,round(w*s.S)),joint='curve')
    def a(s): return np.asarray(s.im.resize((s.w,s.h),Image.LANCZOS),np.float32)/255
def hoja(L,x,y,g,l,w,r,forma='lanza',v=150,nerv=1,curva=.0,ondas=0):
    n=26;c,s=math.cos(g),math.sin(g);T=np.linspace(0,1,n);cu=curva+r.normal()*.05
    if forma=='lanza': W=np.sin(np.pi*T**.8)**.9
    elif forma=='oval': W=np.sin(np.pi*T**.62)**.75
    elif forma=='aguja': W=np.minimum(1,np.minimum(T*9,(1-T)*5))*.9
    else: W=np.sin(np.pi*T**.55)**.7*(1-.25*T)
    W=W*w*(1+r.normal(size=n)*.03); 
    if ondas: W=W*(1+.12*np.sign(np.sin(T*ondas*np.pi*2))*np.sin(np.pi*T))
    ax=T*l;ay=cu*l*T*T
    P=lambda a,b:(x+a*c-b*s,y+a*s+b*c)
    L.pol([P(a,b+q) for a,b,q in zip(ax,ay,W)]+[P(a,b-q) for a,b,q in zip(ax[::-1],ay[::-1],W[::-1])],v)
    if nerv:
        L.lin([P(a,b) for a,b in zip(ax,ay)],max(.6,w*.075),min(255,v+75))
        m=int(5+l/13) if forma!='aguja' else 0
        for i in range(1,m):
            t=i/m;j=min(n-1,int(t*n));q=W[j]*.86
            for sg in(1,-1): L.lin([P(ax[j],ay[j]),P(ax[j]+q*.42,ay[j]+sg*q*.52),P(ax[j]+q*.95,ay[j]+sg*q*.95)],max(.35,w*.022),min(255,v+38))
def tallo(L,p,w,v=235): L.lin(p,w,v)
def camino(x,y,g,l,r,k=.25,n=14):
    p=[(x,y)];cu=r.normal()*k/n
    for i in range(n): g+=cu+r.normal()*.02;x+=math.cos(g)*l/n;y+=math.sin(g)*l/n;p.append((x,y))
    return p
def ang(p,i): a,b=p[max(0,i-1)],p[min(len(p)-1,i+1)];return math.atan2(b[1]-a[1],b[0]-a[0])
def lavanda(L,x,y,g,l,r):
    p=camino(x,y,g,l,r,.35);tallo(L,p,l*.006+.8)
    for i in range(2,6):
        for s in(1,-1): hoja(L,*p[i],ang(p,i)+s*(.35+r.random()*.3),l*(.16+.08*r.random()),l*.007+.8,r,'aguja',150,1)
    for i in range(9,15):
        a=ang(p,i)
        for k in range(9): q=a+r.normal()*.95; d=l*(.02+.022*r.random()); hoja(L,p[i][0]+r.normal()*l*.006,p[i][1]+r.normal()*l*.012,q,d*1.4,d*.42,r,'oval',120+int(r.random()*70),0)
def romero(L,x,y,g,l,r):
    p=camino(x,y,g,l,r,.5,34);tallo(L,p,l*.009+1)
    for i in range(3,35):
        for s in(1,-1):
            for _ in range(2): hoja(L,*p[i],ang(p,i)+s*(.55+r.random()*.55),l*(.085+.04*r.random())*(1.1-.5*i/34),l*.0052+.7,r,'aguja',165+int(r.random()*50),1)
def menta(L,x,y,g,l,r):
    p=camino(x,y,g,l,r,.4,9);tallo(L,p,l*.012+1)
    for i in range(1,10):
        t=i/9
        for s in(1,-1): hoja(L,*p[i],ang(p,i)+s*(1.15-.45*t+r.normal()*.12),l*(.27*(1-t*.62)),l*.062*(1-t*.55),r,'oval',128+int(r.random()*30),1,s*.12,ondas=9)
    hoja(L,*p[9],ang(p,9),l*.09,l*.025,r,'oval',170)
def helecho(L,x,y,g,l,r):
    p=camino(x,y,g,l,r,.7,30);tallo(L,p,l*.008+1)
    for i in range(3,31):
        t=i/30;q=l*.33*math.sin(math.pi*min(1,.14+t*.86))**.85
        for s in(1,-1):
            a=ang(p,i)+s*(1.2-.35*t);b=camino(*p[i],a,q,r,.25,12);tallo(L,b,max(.6,q*.012),200)
            for k in range(1,13):
                u=k/12
                for e in(1,-1): hoja(L,*b[k],ang(b,k)+e*1.05,q*.115*(1.15-u),q*.034*(1.2-u),r,'oval',150,0)
def cannabis(L,x,y,g,l,r):
    for a,e in((0,1),(.48,.9),(-.48,.9),(.95,.68),(-.95,.68),(1.5,.36),(-1.5,.36)):
        q=l*e;c=g+a;n=22;P=[];Q=[]
        for i in range(n+1):
            t=i/n;w=q*.088*math.sin(math.pi*t**.85)**.9
            for m,ds in((.0,1.),(.028,.68)):
                u=min(1,t+m);X=x+math.cos(c)*q*(u if ds==1 else t);Y=y+math.sin(c)*q*(u if ds==1 else t)
                P.append((X-math.sin(c)*w*ds,Y+math.cos(c)*w*ds));Q.append((X+math.sin(c)*w*ds,Y-math.cos(c)*w*ds))
        L.pol(P+Q[::-1],135);L.lin([(x,y),(x+math.cos(c)*q,y+math.sin(c)*q)],max(.7,q*.012),225)
        for i in range(2,n):
            t=i/n;w=q*.085*math.sin(math.pi*t**.85)**.9
            for s in(1,-1): X=x+math.cos(c)*q*t;Y=y+math.sin(c)*q*t;L.lin([(X,Y),(X+math.cos(c)*q*.03-s*math.sin(c)*w,Y+math.sin(c)*q*.03+s*math.cos(c)*w)],max(.4,q*.004),180)
    L.lin([(x,y),(x-math.cos(g)*l*.35,y-math.sin(g)*l*.35)],max(1,l*.014),235)
def palma(L,x,y,g,l,r):
    p=camino(x,y,g,l,r,.6,40);tallo(L,p,l*.012+1.2)
    for i in range(4,41):
        t=i/40;q=l*.42*math.sin(math.pi*min(1,.2+t*.78))**.8
        for s in(1,-1): hoja(L,*p[i],ang(p,i)+s*(.98-.45*t+r.normal()*.05),q*(.9+.2*r.random()),q*.036+.6,r,'lanza',165,1,s*(.1+.14*r.random()))
def rama(L,x,y,g,l,r):      # hojas anchas alternas, sin especie
    p=camino(x,y,g,l,r,.6,12);tallo(L,p,l*.009+1)
    for i in range(2,13):
        s=1 if i%2 else -1;hoja(L,*p[i],ang(p,i)+s*(.75+r.normal()*.12),l*(.3-.012*i),l*.052*(1.1-.04*i),r,'lanza',140+int(r.random()*30),1,s*.1)
def canela(L,x,y,g,l,r):     # rajas enrolladas: dos rollos por raja y la boca en espiral
    for i in range(6):
        a=g+r.normal()*.16;X=x+i*l*.075+r.normal()*8;Y=y+r.normal()*26;q=l*(.72+.35*r.random());w=l*.022*(1+.3*r.random());c,s=math.cos(a),math.sin(a)
        for o,v in((-w*.62,205),(w*.62,190)):
            L.pol([(X-s*(o-w*.6),Y+c*(o-w*.6)),(X+c*q-s*(o-w*.6),Y+s*q+c*(o-w*.6)),(X+c*q-s*(o+w*.6),Y+s*q+c*(o+w*.6)),(X-s*(o+w*.6),Y+c*(o+w*.6))],v)
        L.lin([(X,Y),(X+c*q,Y+s*q)],1.6,90)
        for k in range(7): o=(r.random()-.5)*w*2;t=r.random()*.6;L.lin([(X+c*q*t-s*o,Y+s*q*t+c*o),(X+c*q*(t+.3)-s*o,Y+s*q*(t+.3)+c*o)],.7,150)
PL=dict(canela=canela,lavanda=lavanda,romero=romero,menta=menta,helecho=helecho,cannabis=cannabis,palma=palma,rama=rama)
def plantas(w,h,l,sem=1,S=2):
    L=Lienzo(w,h,S);r=rg(sem)
    for t,x,y,g,n in l: PL[t](L,x,y,g,n,r)
    return L.a()
# ---------- productos ----------
def lugares():
    s=subprocess.run(['node','-e',"import('./lugares.js').then(m=>console.log(JSON.stringify(m.L)))"],capture_output=True,text=True).stdout;return json.loads(s)
def prod(slug,h,g=0):
    i=Image.open(f'../vuelta_dic30/img/{slug}-hd.webp').convert('RGBA');i=i.resize((round(i.width*h/i.height),h),Image.LANCZOS)
    a=np.asarray(i,np.float32)/255;q=np.concatenate([a[...,:3]*a[...,3:],a[...,3:]],-1);j=Image.fromarray((q*255).astype(np.uint8),'RGBA')
    if g: j=j.rotate(-g,Image.BICUBIC,expand=True)
    a=np.asarray(j,np.float32)/255;al=a[...,3:];return ((a[...,:3]/np.maximum(al,1e-3)).clip(0,1)**2.2),a[...,3]
def capa(H,W,m,x,y):      # coloca máscara m en lienzo H×W
    o=np.zeros((H,W)+m.shape[2:],np.float32);h,w=m.shape[:2];x0,y0=int(x),int(y);a,b,c,d=max(0,y0),min(H,y0+h),max(0,x0),min(W,x0+w)
    if a<b and c<d: o[a:b,c:d]=m[a-y0:b-y0,c-x0:d-x0]
    return o
