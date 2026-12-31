# Impresión de sol. La brocha son cerdas que se van quedando sin pigmento; el papel seco solo lo agarra en lo alto del grano.
from taller import *
P=dict(aro='#4a3568',cbd='#d6a223',cui='#a83a5e',mic='#93291f',tin='#17595c');ABS={k:-np.log(np.clip(hexc(v),.006,1)) for k,v in P.items()}
f1=lambda n,e,s,o=4,g=.55: fbm(2,max(4,n),e,s,o,g)[0]
def nor(a): p,q=np.percentile(a,(2,98));return np.clip((a-p)/(q-p+1e-6),0,1)
#        curva carga gasto ini fin cerda mojado
TIPOS=[( .010,1.05,.18, 14, 40,2.2,.75),( .035, .92,.55, 26,150,3.0,.30),(-.020,1.15,.10,  8, 18,1.8,.95),( .000, .84,.70, 50,210,3.6,.10),
       (-.045,1.00,.35, 18, 80,2.6,.55),( .020, .78,.42, 70, 90,4.4,.05),( .060,1.10,.25, 10, 60,2.0,.80),(-.012, .95,.62, 34,240,2.4,.25),
       ( .000,1.22,.05,  6, 12,3.2,1.0),(-.060, .88,.48, 22,120,5.0,.20),( .028,1.02,.30, 90, 34,2.8,.50),(-.030, .72,.30, 40,130,3.4,.00)]
class Hoja:
    def __init__(s,W,H,S=1,sem=1):
        s.W,s.H,s.S=int(W*S),int(H*S),S;H,W=s.H,s.W
        g=fbm(H,W,2.3*S,sem+2,3,ex=1.5);s.g=nor(g*.75+fbm(H,W,6*S,sem+4,3)*.25)
        h=fbm(H,W,7*S,sem,3)*1.3*S+fbm(H,W,60*S,sem+1,4)*1.6*S+g*1.0*S;n=normal(h,.55);l=(n*np.array([-.5,-.6,.62])).sum(-1)/.62
        a=hexc('#eceee8')*(.95+.06*fbm(H,W,420*S,sem+3,3))[...,None];s.pa=a*(.70+.30*l)[...,None];s.T=np.zeros((H,W,3),np.float32);s.E=np.ones((H,W),np.float32);s.cosas=[];s.grupos=[];s.calma=np.zeros((H,W),np.float32)
    def trazo(s,D,x0,y0,x1,y1,an,tipo,sem,suma=.34,den=1.):
        S=s.S;cu,carga,gasto,ini,fin,ce,moj=TIPOS[tipo%12];x0,y0,x1,y1,an=[q*S for q in(x0,y0,x1,y1,an)];L=math.hypot(x1-x0,y1-y0);c,q=(x1-x0)/L,(y1-y0)/L;pad=an*.65+abs(cu)*L+12*S
        X0,X1=int(max(0,min(x0,x1)-pad)),int(min(s.W,max(x0,x1)+pad));Y0,Y1=int(max(0,min(y0,y1)-pad)),int(min(s.H,max(y0,y1)+pad))
        if X1<=X0 or Y1<=Y0: return
        yy,xx=np.mgrid[Y0:Y1,X0:X1].astype(np.float32);sl=(xx-x0)*c+(yy-y0)*q;t=-(xx-x0)*q+(yy-y0)*c
        nS,nT=int(L+4),int(an*1.3+4);si=np.clip(sl,0,nS-1).astype(int);t=t-cu*L*np.sin(np.pi*np.clip(sl/L,0,1))-(f1(nS,L*.5,sem,3)[si]-.5)*an*.12;ti=np.clip(t+nT/2,0,nT-1).astype(int)
        B=nor(fbm(nT,nS,ce*5*S,sem+1,4,.62,ex=16,ey=.36)*.55+fbm(nT,nS,ce*S,sem+2,2,.6,ex=70,ey=1)*.45)[ti,si]
        mata=nor(f1(nT,an*.30,sem+3,4))                                   # grupos de cerdas: unos cargan más que otros
        r1=nor(f1(nT,ce*4*S,sem+4,4,.75))**2.4;r2=nor(f1(nT,ce*4*S,sem+5,4,.75))**2.0;am=mata[ti]
        ld=carga*(.48+.42*B+.42*am)*(1-gasto*np.clip(sl/L,0,1)**1.4)
        hw=an/2*(1+.10*(f1(nS,90*S,sem+6,4)[si]-.5)*2);e=hw-np.abs(t)+(B-.5)*(2+7*(1-moj))*S
        a=sl-ini*S*r1[ti]*1.0;b=L-sl-fin*S*r2[ti]
        m=paso(0,2.2*S,e)*paso(0,(2+7*(1-moj))*S,a)*paso(0,(3+16*(1-moj))*S,b);g=s.g[Y0:Y1,X0:X1]
        cob=paso(-.05,.16,ld-(.28+.62*g)*(1-.62*moj));orilla=np.minimum(np.minimum(e,a),b)
        d=m*cob*(.34+.72*ld)*(.93+.14*g)+m*.26*moj*np.exp(-np.clip(orilla,0,None)/(3.4*S))*(orilla>0)
        z=D[Y0:Y1,X0:X1];D[Y0:Y1,X0:X1]=np.maximum(z,d*den)+suma*np.minimum(z,d)
    def escurre(s,D,x,y,l,w,sem):
        S=s.S;l,w=l*S,w*S;y0,y1=int(y*S),int(min(s.H,y*S+l+w*2));x0,x1=int(max(0,x*S-w*4)),int(min(s.W,x*S+w*4))
        if y1<=y0 or x1<=x0: return
        yy,xx=np.mgrid[y0:y1,x0:x1].astype(np.float32);v=(yy-y*S)/l;cx=x*S+(f1(y1-y0,60*S,sem,3)[:,None]-.5)*w*2.2;ww=w*(.42+.25*np.clip(1-v*3,0,1))
        d=np.where(v<1,np.abs(xx-cx)-ww,np.hypot(xx-cx,yy-(y*S+l))-w*.62);m=paso(.9*S,-.9*S,np.minimum(d,np.hypot(xx-cx,yy-(y*S+l*.985))-w*.66));k=m*(.62+.55*np.exp(-np.abs(d)/(1.5*S)))*(.7+.4*np.clip(v,0,1))
        D[y0:y1,x0:x1]=np.maximum(D[y0:y1,x0:x1],k)
    def mancha(s,col,r,ang=0,n=5,tipos=(0,1,2),sem=1,den=1.,placa=None,gota=(),vert=False):
        """r=(x0,y0,x1,y1); n manos de brocha, cada una con su carga, su largo y su dirección"""
        D=np.zeros((s.H,s.W),np.float32);R=rg(sem);x0,y0,x1,y1=r;cx,cy=(x0+x1)/2,(y0+y1)/2;L,A=((y1-y0),(x1-x0)) if vert else ((x1-x0),(y1-y0));paso_=A/n
        for i in range(n):
            o=(i+.5)*paso_-A/2+R.normal()*paso_*.05;l=L*(1+R.uniform(-.055,.035));k=R.normal()*L*.012;a=ang+R.normal()*.012;u=(math.cos(a),math.sin(a)) if not vert else (math.sin(a),math.cos(a));v=(-u[1],u[0]) if not vert else (u[1],-u[0]);v=(abs(v[0]),v[1]) if vert else (v[0],abs(v[1]))
            p=(cx+v[0]*o+u[0]*(k-l/2),cy+v[1]*o+u[1]*(k-l/2));q=(cx+v[0]*o+u[0]*(k+l/2),cy+v[1]*o+u[1]*(k+l/2))
            if R.random()<.45: p,q=q,p
            s.trazo(D,*p,*q,paso_*(R.uniform(1.12,1.34) if n>1 else 1.),tipos[i%len(tipos)],sem*97+i*13)
        for j,(x,y,l,w) in enumerate(gota): s.escurre(D,x,y,l,w,sem*7+j)
        S=s.S                                       # bajo cada texto, una mano propia bien cargada
        for k,(a0,b0,a1,b1) in enumerate(s.grupos):
            if not(x0<(a0+a1)/2<x1 and y0<(b0+b1)/2<y1): continue
            z=np.s_[int(max(0,(b0-22)*S)):int((b1+22)*S),int(max(0,(a0-26)*S)):int((a1+26)*S)];xs=np.arange(z[1].start,min(z[1].stop,s.W))/S;ys=np.arange(z[0].start,min(z[0].stop,s.H))/S;jx=(f1(len(ys),5,sem*5+k,3)[:,None]*26,f1(len(ys),5,sem*5+k+50,3)[:,None]*30);jy=(f1(len(xs),5,sem*5+k+80,3)[None]*22,f1(len(xs),5,sem*5+k+90,3)[None]*22)
            dentro=paso(0,2,xs[None]-x0-jx[0])*paso(0,2,x1-xs[None]-jx[1])*paso(0,2,ys[:,None]-y0-jy[0])*paso(0,2,y1-ys[:,None]-jy[1]);piso_=dentro*np.clip(s.calma[z]*2.4-1.4,0,1)*((.50 if col=='cbd' else .74)+.12*s.g[z])
            if n==1: D[z]=np.maximum(D[z],piso_);continue
            e0,e1=max(x0+4,a0-26-R.random()*16),min(x1-4,a1+30+R.random()*24);y=(b0+b1)/2;(b1-b0>40 and a1-a0>100) and s.trazo(D,e0,y+R.normal()*2,e1,y+R.normal()*2,b1-b0+20,(0,6,8)[k%3],sem*31+k,.10,.62 if col=='cbd' else .92);D[z]=np.maximum(D[z],piso_)
        X=np.ones_like(D)
        if placa:
            f,px,py,pw=placa;piso=dict(micro=.03).get(f,.20);b=Image.open(f'placas/{f}.png');a=np.asarray(b).astype(np.float32);a=a/np.percentile(a,99.5);w=int(pw*S);h=int(w*a.shape[0]/a.shape[1]);a=np.asarray(img(a).resize((w,h),Image.LANCZOS if w<a.shape[1] else Image.BICUBIC))
            q=capa(s.H,s.W,1-np.clip(a,0,1),px*S,py*S);X=np.clip((1-q-piso)/(.98-piso),0,1)**(1.25 if piso>.1 else 1.05)
        X=1-(1-X)*(1-.95*s.calma)
        s.T+=ABS[col]*(D*den*(.05+.95*X*(1-(1-s.E)*(1-.95*s.calma))))[...,None]
    def frasco(s,slug,x,y,alto,huella=None,k=.86):
        S=s.S;c,m=prod(slug,round(alto*S));h,w=m.shape;v=c.max(-1);sat=(v-c.min(-1))/np.maximum(v,1e-3);vid=paso(.45,.62,sat)*paso(.42,.30,v)*paso(.012,.03,v)*(c[...,0]>c[...,1]*1.6);vid=des(vid.astype(np.float32),1.5*S)*m
        X,Y=x*S-w/2,y*S-h
        if huella:
            borde=np.clip(m-des(m,w*.05)*1.0,0,1)*2;op=m*(1-vid*(.55-.45*np.clip(borde,0,1)));G=des(capa(s.H,s.W,op,X+huella[0]*S,Y+huella[1]*S),.9*S);s.E*=1-np.clip(G,0,1)*k
        s.cosas.append((c,m,vid,X,Y,h,w))
    def quieta(s,rs,mx=9,my=5,f=9):
        S=s.S;q=np.zeros((s.H,s.W),np.float32)
        for x0,y0,x1,y1 in rs: q[int(max(0,(y0-my)*S)):int((y1+my)*S),int(max(0,(x0-mx)*S)):int((x1+mx)*S)]=1
        s.calma=np.clip(des(q,f*S)*1.7,0,1);g=[]
        for a in sorted(map(list,rs),key=lambda a:a[1]):                         # renglones vecinos forman un solo bloque
            for b in g:
                if a[1]-b[3]<14 and a[0]<b[2]+10 and a[2]>b[0]-10: b[0]=min(a[0],b[0]);b[1]=min(a[1],b[1]);b[2]=max(a[2],b[2]);b[3]=max(a[3],b[3]);break
            else: g.append(a)
        s.grupos=g
    def fin(s,out):
        o=s.pa*np.exp(-s.T);H,W=s.H,s.W
        for c,m,vid,X,Y,h,w in s.cosas:
            for k,b,d in((.012,.010,.50),(.050,.034,.52)):                    # acostado en el papel: sombra corta, hacia abajo a la derecha
                M=des(capa(H,W,m,X+h*k*1.1,Y+h*k),h*b);V=des(capa(H,W,vid,X+h*k*1.6,Y+h*k*1.4),h*b*1.3)
                o=o*(1-M[...,None]*d*(1-np.array([.30,.27,.33])))+V[...,None]*np.array([.115,.040,.010])*d*(k>.02)
            o=mez(o,capa(H,W,c,X,Y),capa(H,W,m,X,Y))
        sale(o,out)
if __name__=='__main__':     # muestrario de las doce manos
    h=Hoja(1440,860,1,5)
    for i in range(12): D=np.zeros((h.H,h.W),np.float32);x,y=60+(i%2)*690,70+(i//2)*136;h.trazo(D,x,y,x+600,y+[-6,8,0,10,-10,4][i%6],[96,84,104,90,76,98][(i*5)%6],i,500+i);h.T+=ABS[['aro','cbd','cui','mic','tin'][i%5]]*D[...,None]
    h.fin('brochas.png')
