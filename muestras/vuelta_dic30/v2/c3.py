# Camino 3: la mesa de trabajo vista desde arriba. Tablas con pintura gastada, papel, hilo y hierba seca. Luz de ventana.
from taller import *
P=dict(aro='#4b3a62',cbd='#c08c2e',cui='#a2415c',mic='#8f3027',tin='#2c6663',nat=None);OUT='fondo/c3_%s.png';pi=math.pi
SOL=(.98,.97,.93);AMB=(.25,.27,.30);LV=(-.55,-.62,.62)
def tablas(H,W,filas,sem,desg=.5,calma=()):        # filas: (alto, color)
    A=np.zeros((H,W,3),np.float32);h=np.zeros((H,W),np.float32);y=0;Q=np.zeros((H,W),np.float32)
    for a0,b0,a1,b1 in calma: Q[max(0,b0):b1,max(0,a0):a1]=1
    Q=np.clip(des(Q,18)*1.3,0,1)
    for i,(al,p) in enumerate(filas):
        a=min(al,H-y); 
        if a<=0: break
        s=sem+i*17;yy,xx=np.mgrid[0:a,0:W].astype(np.float32);r=rg(s)
        wq=fbm(a,W,150,s,4,ex=3.2,ey=.8);nud=np.zeros((a,W),np.float32)
        for _ in range(int(1+r.random()*2)):
            kx,ky,kr=r.random()*W,a*(.2+.6*r.random()),10+16*r.random();dd=np.sqrt(((xx-kx)/2.1)**2+(yy-ky)**2);wq=wq+.20*np.exp(-(dd/kr/2.2)**2);nud=np.maximum(nud,np.exp(-(dd/kr)**4))
        ani=.5+.5*np.sin((wq*9+yy/a*1.6)*2*pi*2.2);fib=fbm(a,W,7,s+2,4,.6,ex=26,ey=.26);poro=paso(.64,.74,fbm(a,W,5,s+3,2,ex=15,ey=.3))
        m=hexc('#9a7350')*(.62+.5*fib+.24*ani)[...,None];m=mez(m,m*.45+hexc('#4a2f1d')*.4,nud*.8);m=m*(1-.42*poro)[...,None];m=mez(m,hexc('#8d8579')*(.7+.4*fib)[...,None],np.full((a,W),.30))
        hh=(fib-.5)*2.6+(ani-.5)*.9-poro*1.5
        if p:
            c=hexc(P[p]);o=np.minimum(yy,a-yy);g=fbm(a,W,130,s+5,6,.6,ex=2.4,ey=.8)+.30*(fib-.5)+.14*np.exp(-o/9)+.10*(poro)-.05*(1-ani)-.34*Q[y:y+a];u=.80-.34*desg
            q=paso(u,u+.022,g);borde=np.exp(-((g-u)/.012)**2);pin=c*(.80+.30*fbm(a,W,240,s+6,4)+.16*(fib-.5)+.10*(fbm(a,W,3,s+7,2)-.5))[...,None]
            raya=paso(.735,.76,fbm(a,W,14,s+8,3,ex=9,ey=.12))*.5*(1-Q[y:y+a]);pin=mez(pin,m*.7+pin*.3,raya);m=mez(pin,m,q);hh=hh*(.32+.68*q)+(1-q)*1.5+borde*.4*(1-q)
        can=paso(0,3.2,yy)*paso(0,3.2,a-1-yy);m=m*(.18+.82*can)[...,None];hh=hh-(1-can)*4
        for kx in(26+r.random()*20,W-40-r.random()*30):                              # clavo
            d=np.hypot(xx-kx,yy-a*(.3+.4*r.random()));m=mez(m,hexc('#3b3530')*(1.25-.5*np.clip((yy-a*.5)/9,-1,1))[...,None],paso(5.6,4.6,d));m=m*(1-.4*np.exp(-((d-6.5)/2.2)**2))[...,None]
        A[y:y+a]=m;h[y:y+a]=hh;y+=a
    return A,h
def pliegue(h,w,sem,arr=1.,dob=((.5,None),(None,.5))):   # relieve de papel: arrugas en facetas y dobleces
    r=rg(sem);z=np.zeros((h,w),np.float32);yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    for e,k in((max(h,w)*.34,9),(max(h,w)*.16,4.5),(max(h,w)*.07,1.7)): z+=np.abs(fbm(h,w,e,sem+int(e),2)-.5)*2*k*arr
    z+=fbm(h,w,3,sem+4,2)*.55
    for fx,fy in dob:
        d=(xx-w*fx+(yy-h/2)*r.normal()*.006) if fx else (yy-h*fy+(xx-w/2)*r.normal()*.006);z+=np.exp(-np.abs(d)/5)*(1.8 if r.random()<.5 else -1.8)-np.abs(d)*.004
    return z
def papel(w,h,color,sem,arr=1.,dob=((.5,None),(None,.5)),rasga=(0,0,1,0)):
    W,H=int(w),int(h);z=pliegue(H,W,sem,arr,dob);a=hexc(color)*(.90+.14*fbm(H,W,170,sem+7,4)+.08*(fbm(H,W,2.4,sem+8,2,ex=2)-.5))[...,None]
    man=paso(.62,.80,fbm(H,W,140,sem+9,5));a=a*(1-.10*man)[...,None];yy,xx=np.mgrid[0:H,0:W].astype(np.float32);n=(fbm(H,W,34,sem+10,5,.6)-.5)
    d=np.minimum.reduce([xx-(12*rasga[3]*(1+n*2.4) if rasga[3] else .6),W-1-xx-(12*rasga[1]*(1+n*2.4) if rasga[1] else .6),yy-(12*rasga[0]*(1+n*2.4) if rasga[0] else .6),H-1-yy-(12*rasga[2]*(1+n*2.4) if rasga[2] else .6)])
    m=paso(-.6,.9,d);fibra=paso(7,0,yy*0+H-1-yy-12*(1+n*2.4))*rasga[2];a=mez(a,np.ones(3,np.float32)*hexc('#f1e8d8'),np.clip(fibra,0,1)*.8)
    n_=normal(z,.42);L=np.array(LV)/np.linalg.norm(LV);l=np.clip((n_*L).sum(-1),0,1)/L[2];c=a*(np.array(SOL)*(l*.80)[...,None]+np.array(AMB)*.9);return np.clip(c,0,1.2),m
def gira(c,m,g):
    q=np.dstack([c*m[...,None],m]);ch=[Image.fromarray(q[...,i].astype(np.float32),'F').rotate(-g,Image.BICUBIC,expand=True) for i in range(4)];q=np.stack([np.asarray(i) for i in ch],-1);m=np.clip(q[...,3],0,1);return q[...,:3]/np.maximum(m,1e-3)[...,None],m
def pon(o,c,m,x,y,alto,dens=.72,tam=1.):      # objeto con sombra de ventana: contacto fino y penumbra ancha
    H,W=o.shape[:2];M=capa(H,W,m,x,y)
    for k,b,d in((.10,.09,.55),(.42,.30,dens)): o=o*(1-d*des(capa(H,W,m,x+alto*k,y+alto*k*1.15),max(1,alto*b)))[...,None]
    return mez(o,capa(H,W,c,x,y),M)
SECO=dict(lavanda=('#6f7452','#6d558f'),romero=('#4c5a3e','#66754f'),menta=('#4d6238','#6d8049'),palma=('#8d8a4d','#a9a15d'),rama=('#6a6f3d','#8b8a4c'),cannabis=('#48602f','#668043'),canela=('#7a4426','#9d6238'),helecho=('#5b6b3c','#7f8a4e'))
def hierba(o,t,x,y,g,l,sem,alto=13,bri=1.):
    H,W=o.shape[:2];q=int(l*1.35);L=Lienzo(2*q,2*q,2);PL[t](L,q,q,g,l,rg(sem));a=L.a();m=paso(.12,.42,a);c1,c2=map(hexc,SECO[t]);n=fbm(2*q,2*q,26,sem,4)
    c=mez(np.ones((2*q,2*q,3),np.float32)*c1,np.ones(3,np.float32)*c2,np.clip(n*1.5-.25,0,1))
    if t=='lavanda':                                       # flor arriba, tallo abajo
        yy,xx=np.mgrid[0:2*q,0:2*q].astype(np.float32);u=((xx-q)*math.cos(g)+(yy-q)*math.sin(g))/l;f=paso(.57,.63,u);c=mez(np.ones((2*q,2*q,3),np.float32)*c1,(c2*(.7+.9*fbm(2*q,2*q,5,sem+3,2))[...,None]),f)
    z=des(a,2.2)*9+a*3;n_=normal(z,.55);L_=np.array(LV)/np.linalg.norm(LV);l_=np.clip((n_*L_).sum(-1),0,1)/L_[2];c=c*(l_*.92+.24)[...,None]*bri;c=c*(1+.5*np.clip(a-.66,0,1))[...,None]
    k=np.where(m>.02);y0,y1,x0,x1=k[0].min(),k[0].max()+1,k[1].min(),k[1].max()+1;return pon(o,c[y0:y1,x0:x1],m[y0:y1,x0:x1],x-q+x0,y-q+y0,alto,.62)
def hilo(o,p,w=4.4,sem=1):         # cáñamo de dos cabos por una curva
    H,W=o.shape[:2];P_=[];n=len(p)
    for i in range(n-1):
        a,b,c,d=p[max(0,i-1)],p[i],p[i+1],p[min(n-1,i+2)]
        for k in range(40): t=k/40;P_.append(tuple(.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in(0,1)))
    S=3;im=Image.new('L',(W*S,H*S),0);to=Image.new('L',(W*S,H*S),0);d=ImageDraw.Draw(im);e=ImageDraw.Draw(to);d.line([(x*S,y*S) for x,y in P_],fill=255,width=round(w*S),joint='curve');ac=0
    for (x,y),(x2,y2) in zip(P_,P_[1:]):
        ac+=math.hypot(x2-x,y2-y)
        if ac>w*.62: ac=0;a=math.atan2(y2-y,x2-x)+.85;u,v=math.cos(a)*w*.62,math.sin(a)*w*.62;e.line([((x-u)*S,(y-v)*S),((x+u)*S,(y+v)*S)],fill=255,width=round(1.3*S))
    r=rg(sem)
    for _ in range(len(P_)//5): x,y=P_[int(r.random()*len(P_))];a=r.random()*6.3;d.line([(x*S,y*S),((x+math.cos(a)*w)*S,(y+math.sin(a)*w)*S)],fill=150,width=2)
    m=np.asarray(im.resize((W,H),Image.LANCZOS),np.float32)/255;t=np.asarray(to.resize((W,H),Image.LANCZOS),np.float32)/255;c=np.ones((H,W,3),np.float32)*hexc('#b89a6b')*(1-.55*t)[...,None];gy,gx=np.gradient(des(m,1.2));c=c*(1+1.5*(gx+gy))[...,None].clip(.5,1.5);return pon(o,c,m,0,0,8,.6)
def escena(W,H,filas,papeles,hier,prods,out,sem=1,hilos=(),desg=.5,encima=(),calma=()):
    A,h=tablas(H,W,filas,sem,desg,calma);o=pinta_luz(A,h,LV,np.array(SOL)*.92,AMB,None,k=.36,esp=.035,br=14)
    v=np.linspace(0,1,W)[None]*.6+np.linspace(0,1,H)[:,None]*.4;o=o*(1.16-.40*v)[...,None]          # la ventana cae desde arriba a la izquierda
    def pega(o,chico):
        for i,(x,y,w,a,g,c,*k) in enumerate(papeles):
            if (a<130)!=chico: continue
            p,m=papel(w,a,c,sem+60+i*9,*(k[0] if k else ()));p,m=gira(p,m,g);o=pon(o,p*(1.06-.16*(x/W)),m,x+w/2-p.shape[1]/2,y+a/2-p.shape[0]/2,11,.5)
        return o
    o=pega(o,False)
    for q in hier: o=hierba(o,*q)
    for p in hilos: o=hilo(o,p)
    o=pega(o,True)
    for q in prods:
        c,m=prod(q[0],q[3],q[4] if len(q)>4 else 0);t=(c*m[...,None]);o=pon(o,c*(1.0-.10*q[1]/W),m,q[1]-c.shape[1]/2,q[2]-q[3]/2-c.shape[0]/2,q[3]*.085+10,.74)
    for q in encima: o=hierba(o,*q)
    sale(o,out)
def etiqueta(f,sem=3,w=420,h=66,c='#d9b27c'):     # etiqueta de estraza con ojillo; las esquinas del lado del hilo van cortadas
    p,m=papel(w,h,c,sem,.35,(),(0,0,0,0));yy,xx=np.mgrid[0:h,0:w].astype(np.float32);q=np.minimum(xx+yy,xx+h-1-yy)-19;m=np.minimum(m,paso(-.7,.7,q));d=np.hypot(xx-27,yy-h/2);p=mez(p,hexc('#8f3027')*(1.1-.3*np.clip((yy-h/2)/12,-1,1))[...,None],paso(12.6,11.6,d));m=m*(1-paso(6.2,5.2,d))
    e=np.dstack([np.clip(p*1.12,0,1)**(1/2.2),m]);b=Image.new('RGBA',(w+20,h+20),(0,0,0,0));s=Image.fromarray((m*120).astype(np.uint8));z=Image.new('RGBA',b.size,(28,16,10,0));al=Image.new('L',b.size,0);al.paste(s,(13,15));z.putalpha(al.filter(ImageFilter.GaussianBlur(3.4)));b=Image.alpha_composite(b,z);t=Image.new('RGBA',b.size,(0,0,0,0));t.paste(Image.fromarray((e*255).astype(np.uint8),'RGBA'),(10,8));Image.alpha_composite(b,t).save(f)
