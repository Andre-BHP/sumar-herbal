# Camino 2: impresión de sol. Pigmento a brocha sobre papel de algodón; la planta tapa la luz y deja su forma.
from taller import *
P=dict(aro='#43305f',cbd='#cf9226',cui='#a43a5b',mic='#8b2a23',tin='#18585a');ABS={k:-np.log(np.clip(hexc(v),.006,1)) for k,v in P.items()}
OUT='fondo/c2_%s.png';pi=math.pi
def papel(H,W,sem):
    h=fbm(H,W,7,sem,3)*1.3+fbm(H,W,60,sem+1,4)*1.6+fbm(H,W,2.2,sem+2,2,ex=3)*.8
    n=normal(h,.55);l=(n*np.array([-.5,-.6,.62])).sum(-1)/.62;a=hexc('#eceee8')*(.93+.10*fbm(H,W,420,sem+3,3))[...,None]
    r=rg(sem+5);im=Image.new('L',(W,H));d=ImageDraw.Draw(im)
    for _ in range(int(W*H/5200)): x,y,g=r.random()*W,r.random()*H,r.random()*6.3;q=camino(x,y,g,5+r.random()*16,r,2,6);d.line(q,fill=int(40+90*r.random()))
    return a*(.62+.38*l)[...,None]*(1-.16*np.asarray(im,np.float32)/255)[...,None]
def mano(H,W,rect,sem,den=1.,vert=False,goteo=True):   # densidad de una capa a brocha
    x0,y0,x1,y1=rect;h,w=(H,W);yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    if vert: xx,yy=yy,xx;x0,y0,x1,y1=y0,x0,y1,x1
    H2,W2=xx.shape
    f=lambda e,s,o=4,ex=1,ey=1: (fbm(H2,W2,e,s,o,.55,ey,ex) if vert else fbm(H2,W2,e,s,o,.55,ex,ey))-.5
    cer=f(22,sem,4,14,.14);cer2=f(9,sem+1,3,26,.2);on=f(120,sem+2,3)
    am=26+190*np.clip(f(150,sem+9,3)+.18,0,1);ex=np.minimum(xx-x0+cer*am*.7+cer2*18+on*30,x1-xx+cer2*am*.8+cer*am*.6+on*34);ey=np.minimum(yy-y0+on*30+cer2*7,y1-yy+f(90,sem+3,3)*34+cer*6);e=np.minimum(ex,ey*1.2)
    m=paso(-1.5,3,e);seco=paso(26,0,ex)*paso(-.02,.12,cer2+cer*.5)          # brocha seca en las puntas
    D=(.86+.62*cer+.34*cer2+.42*f(260,sem+4,4)+.10*f(3,sem+6,2))*den;D=D+.26*den*np.exp(-np.clip(e,0,99)/5)*m
    return np.clip(D,.08,2)*m*(1-.8*seco)
def exposicion(H,W,lista,sem,alza=.55):        # cuánta luz tapa la planta, 0..1; las partes levantadas salen suaves
    T=np.zeros((H,W),np.float32)
    for i,l in enumerate(lista):
        a=plantas(W,H,[l],sem+i*3);n=paso(.50-alza*.12,.78,fbm(H,W,150,sem+40+i,3));T+=a*(1-n)+des(a,5+l[4]*.006)*n
    return 1-np.exp(-2.75*T)
def sombra_frasco(o,H,W,m,x,y,a,color=(.62,.27,.08)):
    h,w=m.shape;k=.52;W2=int(w+h*k)+40;im=Image.fromarray((m*255).astype(np.uint8));s=im.transform((W2,int(h*.62)),Image.AFFINE,(1,k/.62*1.0,-h*k*1.0,0,1/.62,0),Image.BILINEAR)
    s=np.asarray(s,np.float32)/255;s=capa(H,W,s,x,y+h-int(h*.62)+2);g=np.clip((np.arange(W)[None]-x)/(h*k+w),0,1);S=des(s,2.4)*(1-g)+des(s,9)*g
    cen=des(np.clip(des(s,w*.05)*2-1,0,1),w*.07);t=np.array(color,np.float32)
    return o*(1-S[...,None]*(1-(np.array([.40,.38,.44])+t*cen[...,None]*.95)))
def hoja_sol(W,H,manos,exp,P_,out,sem=1,fant=(-46,-26),fk=.75,vela=()):
    pa=papel(H,W,sem);cub=exposicion(H,W,exp,sem+7) if exp else np.zeros((H,W),np.float32)
    F=np.zeros((H,W),np.float32);items=[]
    for q in sorted(P_,key=lambda q:q[2]):
        c,m=prod(q[0],q[3],q[4] if len(q)>4 else 0);h,w=m.shape;x=q[1]-w/2;y=q[2]-h;items.append((c,m,x,y,h,w))
        v=np.clip(des(m,w*.075)*1.9-.9,0,1);lum=(c@np.array([.3,.5,.2],np.float32));ne=(lum<.05)*1.
        gh=m*np.clip(1-.62*v*(1-des(ne,2)),0,1);F=np.maximum(F,des(capa(H,W,gh,x+fant[0],y+fant[1]),1.4)*fk)          # el frasco también dejó su huella
    cub=1-(1-cub)*(1-F)
    for x0,y0,x1,y1 in vela:                  # donde va texto la planta queda más tenue
        q=np.zeros((H,W),np.float32);q[max(0,y0):y1,max(0,x0):x1]=1;cub=cub*(1-.80*np.clip(des(q,24)*1.15,0,1))
    A=np.zeros((H,W,3),np.float32)
    for i,(p,rc,d,vt) in enumerate(manos): D=mano(H,W,rc,sem+100+i*11,d,vt);A+=ABS[p]*(D*(1-.90*cub))[...,None]
    o=pa*np.exp(-A)
    for c,m,x,y,h,w in items: o=sombra_frasco(o,H,W,m,x,y,h)
    for c,m,x,y,h,w in items: o=mez(o,capa(H,W,c,x,y)*.97,capa(H,W,m,x,y))
    sale(o*1.02,out)
