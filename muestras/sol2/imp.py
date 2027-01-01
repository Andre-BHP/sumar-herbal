# Motor de impresión de sol, segunda vuelta. Una lámina = papel + pigmentos que se enciman + objetos que taparon la luz + lo que quedó apoyado.
# Todo va en px de diseño; S es la escala de salida. Densidades: lavado .18, medio .5, cargado 1, charco 1.6.
from taller import *
import functools,os,copy
P=dict(aro='#4a3568',cbd='#d9a520',cui='#a83a5e',mic='#93291f',tin='#17595c',neg='#1f1b29');ABS={k:-np.log(np.clip(hexc(v),.006,1)) for k,v in P.items()}
def tono(c,f=0.,a=None):                       # mueve un pigmento dentro de su familia: f hacia otro pigmento
    return ABS[c] if not a else ABS[c]*(1-f)+ABS[a]*f
f1=lambda n,e,s,o=4,g=.55: fbm(2,max(4,n),e,s,o,g)[0]
def nor(a):
    p,q=np.percentile(a[::max(1,a.shape[0]//400)] if a.ndim==1 else a[::max(1,a.shape[0]//400),::max(1,a.shape[1]//400)],(2,98));return np.clip((a-p)/(q-p+1e-6),0,1)
@functools.lru_cache(64)
def esp(n):
    a=np.asarray(Image.open(f'esp/{n}.png').convert('L'),np.float32)/255;a=np.minimum(a/.995,1)
    return a
def coloca(n,h,rot=0,esp_=False,recorta=None):
    """planta n con alto h px, girada rot grados (positivo = a la derecha). Devuelve lo que tapa (0 nada, 1 todo) y su altura sobre el papel de 0 a 1 a lo largo."""
    a=1-esp(n)
    if recorta: y0,y1=recorta;a=a[int(y0*a.shape[0]):int(y1*a.shape[0])]
    H=max(2,int(h));W=max(2,int(h*a.shape[1]/a.shape[0]));b=img(a).resize((W,H),Image.LANCZOS if H<a.shape[0] else Image.BICUBIC)
    if esp_: b=b.transpose(Image.FLIP_LEFT_RIGHT)
    z=img(np.repeat(np.linspace(1,0,H,dtype=np.float32)[:,None],W,1)+1)
    if rot: b=b.rotate(-rot,Image.BICUBIC,expand=True);z=z.rotate(-rot,Image.BILINEAR,expand=True)
    return np.clip(np.asarray(b),0,1),np.clip(np.asarray(z)-1,0,1)
def borroso(m,z,b0,b1):                        # nítido donde toca, borroso donde flota
    if max(b0,b1)<.5: return m
    n=[b0+(b1-b0)*k/3 for k in range(4)];L=[des(m,s) for s in n];t=np.clip(z,0,1)*3;o=np.zeros_like(m)
    for k in range(4): o+=L[k]*np.clip(1-np.abs(t-k),0,1)
    return o
class Lam:
    brillo=.155
    def __init__(s,W,H,S=1,sem=1,papel=None,oscuro=False):
        papel=papel or ('#191722' if oscuro else '#eef0ed')
        s.S=S;s.W,s.H=int(W*S),int(H*S);s.sem=sem;W,H=s.W,s.H;s.yy,s.xx=np.mgrid[0:H,0:W].astype(np.float32);s.yy/=S;s.xx/=S
        g=fbm(H,W,2.4*S,sem+2,3);s.g=nor(g*.7+fbm(H,W,6*S,sem+4,3)*.3);s.nube=fbm(H,W,340*S,sem+3,5);s.gr=fbm(H,W,46*S,sem+5,4)
        F=Image.new('L',(W,H),128);d=ImageDraw.Draw(F);r=rg(sem+9)          # fibras sueltas del papel
        for i in range(int(W*H/S/S/5200)):
            x,y,a,l=r.random()*W,r.random()*H,r.random()*6.28,(8+26*r.random())*S;c=r.normal()*.05;p=[(x+math.cos(a+c*k)*l*k/6,y+math.sin(a+c*k)*l*k/6) for k in range(7)];d.line(p,fill=int(r.choice([96,108,150,160])),width=max(1,round(.8*S)))
        s.fib=(np.asarray(F,np.float32)/128-1);s.oscuro=oscuro
        s.pa=hexc(papel)*(1+(.10*(s.nube-.5)+.05*(s.gr-.5)+.055*(s.g-.5)+.05*s.fib))[...,None]
        s.T=np.zeros((H,W,3),np.float32);s.L=np.ones((H,W),np.float32);s.cosas=[];s.libre=False;s.del_=set();s.mf=None;s.calma=np.zeros((H,W),np.float32);s.cub=np.zeros((H,W),np.float32)
    # ---- formas: distancia con signo, positiva por dentro
    def rec(s,x0,y0,x1,y1,g=0):
        cx,cy=(x0+x1)/2,(y0+y1)/2;c,q=math.cos(math.radians(g)),math.sin(math.radians(g));u=(s.xx-cx)*c+(s.yy-cy)*q;v=-(s.xx-cx)*q+(s.yy-cy)*c;return np.minimum((x1-x0)/2-np.abs(u),(y1-y0)/2-np.abs(v))
    def pol(s,P):
        P=np.array(P,np.float32);a=sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P)));P=P if a>0 else P[::-1];f=None
        for i in range(len(P)):
            (x0,y0),(x1,y1)=P[i],P[(i+1)%len(P)];l=math.hypot(x1-x0,y1-y0);d=((x1-x0)*(s.yy-y0)-(y1-y0)*(s.xx-x0))/l;f=d if f is None else np.minimum(f,d)
        return f
    def uni(s,*F): return functools.reduce(np.maximum,F)
    def eli(s,x,y,a,b,g=0): c,q=math.cos(math.radians(g)),math.sin(math.radians(g));u=(s.xx-x)*c+(s.yy-y)*q;v=-(s.xx-x)*q+(s.yy-y)*c;return (1-np.hypot(u/a,v/b))*min(a,b)
    def cur(s,P,r):                            # trazo grueso por puntos (x,y,radio)
        f=np.full((s.H,s.W),-1e9,np.float32)
        S=s.S
        for (x0,y0,*r0),(x1,y1,*r1) in zip(P,P[1:]):
            l2=(x1-x0)**2+(y1-y0)**2
            if l2<1e-6: continue
            R0=r0[0] if r0 else r;R1=r1[0] if r1 else r;M=max(R0,R1)+200;a,b=max(0,int((min(y0,y1)-M)*S)),min(s.H,int((max(y0,y1)+M)*S)+1);c,d=max(0,int((min(x0,x1)-M)*S)),min(s.W,int((max(x0,x1)+M)*S)+1)
            if a>=b or c>=d: continue
            X,Y=s.xx[a:b,c:d],s.yy[a:b,c:d];t=np.clip(((X-x0)*(x1-x0)+(Y-y0)*(y1-y0))/l2,0,1);f[a:b,c:d]=np.maximum(f[a:b,c:d],R0+(R1-R0)*t-np.hypot(X-x0-t*(x1-x0),Y-y0-t*(y1-y0)))
        return f
    def cond(s,f,orilla='mojado',sem=1,g=0,amp=1.):
        """dibuja la orilla: mojado (línea de marea), seco (cerdas), corte (tijera o cinta), lavado (se diluye)"""
        S=s.S;H,W=s.H,s.W;sem=s.sem*100+sem
        if orilla=='corte': return paso(-.6,.6,f+(fbm(H,W,90*S,sem,2)-.5)*1.6),f
        if orilla=='mojado': f=f+(fbm(H,W,230*S,sem,2)-.5)*80*amp+(fbm(H,W,38*S,sem+1,2)-.5)*9*amp;return paso(-.5,1.3,f),f
        if orilla=='lavado': f=f+(fbm(H,W,150*S,sem,5)-.5)*150*amp;return paso(-60*amp,80*amp,f),f+60*amp
        c,q=math.cos(math.radians(g)),math.sin(math.radians(g));t=(-s.xx*q+s.yy*c)*S;u=(s.xx*c+s.yy*q)*S;t0,u0=t.min(),u.min();nt,nu=int(t.max()-t0+4),int((u.max()-u0)/8+4);tf=t-t0;uf=(u-u0)/8
        a=fbm(nt,nu,5*S,sem,3,.6,ey=.5,ex=8)*.55+fbm(nt,nu,30*S,sem+1,3,.6,ey=1,ex=5)*.45;k=np.clip(tf.astype(int),0,nt-2);w=tf-k;l=np.clip(uf.astype(int),0,nu-2);v=uf-l
        B=nor(a);B=(B[k,l]*(1-w)+B[k+1,l]*w)*(1-v)+(B[k,l+1]*(1-w)+B[k+1,l+1]*w)*v
        f=f+(fbm(H,W,110*S,sem+3,3)-.5)*26*amp;e=np.clip(f/(105*amp),0,1);return paso(-1,2,f)*paso(-.05,.16,e**.75*1.25-B*.92-.10*(s.g-.5)),f
    def pig(s,col,f,den=1.,orilla='mojado',sem=1,g=0,amp=1.,charco=.5,cerda=.24,falta=.0,deg=None,sol=1.,lava=None):
        """pigmento col dentro de la forma f. deg=(x0,y0,x1,y1,d0,d1) cambia la carga; sol=0 deja entrar toda la huella, 1 la apaga donde hay texto"""
        S=s.S;q=f>(-170*amp-10);ys=np.where(q.any(1))[0];xs=np.where(q.any(0))[0]
        if not len(ys) or min(len(ys),len(xs))<4: return
        b=np.s_[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1];e=copy.copy(s);e.xx,e.yy,e.g=s.xx[b],s.yy[b],s.g[b];e.H,e.W=e.xx.shape;H,W=e.H,e.W;h=H
        m,f=e.cond(f[b],orilla,sem,g,amp);A=ABS[col] if isinstance(col,str) else col;q=s.sem*100+sem*7
        c,k=math.cos(math.radians(g)),math.sin(math.radians(g))
        if cerda:                              # estrías de la brocha, en su dirección
            u=(s.xx[b]*c+s.yy[b]*k);v=(-s.xx[b]*k+s.yy[b]*c);v0=v.min();nv=int((v.max()-v0)*S+4);u0=u.min();nu=int((u.max()-u0)/18+4);B=nor(fbm(nv,nu,9*S,q+1,4,.62,ey=.4)*.6+fbm(nv,nu,48*S,q+2,2)*.4)[((v-v0)*S).astype(int),((u-u0)/18).astype(int)]
        else: B=.5
        d=.80+cerda*(B-.5)*1.1+.34*(s.nube[b]-.5)+.16*(s.g[b]-.5)
        if orilla=='mojado': d=d+.62*np.exp(-np.clip(f,0,None)/3.2)+.22*np.exp(-((f-15-6*(s.gr[b]-.5))/5)**2)
        elif orilla=='corte': d=d+.10*np.exp(-np.clip(f,0,None)/2.)
        elif orilla=='seco': d=d+.20*np.exp(-((f-6)/9)**2)
        if charco: z=fbm(h,W,300*S,q+4,2);l=paso(.55,.80,z);d=d+charco*(.75*l+.10*np.exp(-((z-.60)/.007)**2)*paso(.4,.7,s.gr[b]))
        if falta: z=fbm(h,W,120*S,q+5,3)+.05*(s.g[b]-.5);d=d*(1-falta*paso(.62,.74,z))
        if deg: x0,y0,x1,y1,d0,d1=deg;t=np.clip(((s.xx[b]-x0)*(x1-x0)+(s.yy[b]-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2),0,1);d=d*(d0+(d1-d0)*t)
        if isinstance(lava,np.ndarray): d=d*lava[b]
        D=m*d*den;ca=s.calma[b];X=s.L[b];X=1-(1-X)*sol;X=1-(1-X)*(1-.94*ca)
        D=D*(1-ca)+ca*m*den*np.clip(.90+.7*(d-.90),.72,1.6)*(1 if deg is None else np.clip(d0+(d1-d0)*t,.3,2)) if ca.max()>0 else D
        s.T[b]+=(D*(.045+.955*X))[...,None]*A;s.cub[b]=np.maximum(s.cub[b],m)
    def tapa(s,n,x,y,h,rot=0,b=(0,0),k=1.,esp_=False,rec_=None,anc=(.5,1.)):
        """apoya una planta antes de asolear: deja su huella en los pigmentos que se pongan después. x,y es donde cae su ancla (centro de la base)."""
        S=s.S;m,z=coloca(n,h*S,rot,esp_,rec_);H,W=m.shape;m=borroso(m,z,b[0]*S,b[1]*S);X,Y=map(int,s.ancla(n,h,rot,x,y,W,H,anc,rec_));a,e,c,f=max(0,Y),min(s.H,Y+H),max(0,X),min(s.W,X+W)
        if a<e and c<f: s.L[a:e,c:f]*=1-np.clip(m[a-Y:e-Y,c-X:f-X]*k*1.06,0,1)
    def gotas_L(s,x,y,r):                      # una gota de agua sobre la hoja: no deja que se revele
        t=np.arctan2(s.yy-y,s.xx-x);d=r*(1+.022*np.cos(2*t+x)+.018*np.cos(3*t+y)+.012*np.cos(5*t+x))-np.hypot(s.xx-x,s.yy-y);s.L*=1-paso(-.6,1.2,d)*(.9-.35*paso(r*.25,r*.9,d))
    def huella(s,slug,x,y,h,rot=0,b=0,k=1.):
        """el frasco tapó la luz: deja su silueta en lo que se pinte después"""
        S=s.S;_,m=prod(slug,round(h*S),rot);m=des(np.pad(m,8),b*S);X,Y=int(x*S-m.shape[1]/2),int(y*S-m.shape[0]/2);a,e,c,f=max(0,Y),min(s.H,Y+m.shape[0]),max(0,X),min(s.W,X+m.shape[1])
        if a<e and c<f: s.L[a:e,c:f]*=1-np.clip(m[a-Y:e-Y,c-X:f-X]*k,0,1)
    def ancla(s,n,h,rot,x,y,W,H,anc,rec_=None):
        S=s.S;a=esp(n).shape;hh=h*S;w0=hh*a[1]/a[0]/((rec_[1]-rec_[0]) if rec_ else 1);u,v=(anc[0]-.5)*w0,(anc[1]-.5)*hh;c,q=math.cos(math.radians(rot)),math.sin(math.radians(rot));return x*S-(u*c-v*q)-W/2,y*S-(u*q+v*c)-H/2
    def nuevo(s): s.L[:]=1                     # hoja sin nada encima
    def calla(s,rs,mx=12,my=8,f=11,k=1.):      # zona de lectura: la huella y los charcos se apagan
        S=s.S;q=np.zeros((s.H,s.W),np.float32)
        for x0,y0,x1,y1 in rs: q[int(max(0,(y0-my)*S)):int(max(0,(y1+my)*S)),int(max(0,(x0-mx)*S)):int(max(0,(x1+mx)*S))]=1
        s.calma=np.clip(des(q,f*S)*1.75,0,1)*k
    def contra(s,col,n,x,y,h,rot=0,den=1.,b=(0,0),esp_=False,rec_=None,anc=(.5,1.),deg=None,sem=1,frente=0):
        """contraprueba: la impresión vuelta a imprimir; ahora la planta es el pigmento y el papel queda limpio"""
        S=s.S;m,z=coloca(n,h*S,rot,esp_,rec_);H,W=m.shape;m=borroso(m,z,b[0]*S,b[1]*S);X,Y=map(int,s.ancla(n,h,rot,x,y,W,H,anc,rec_));a,e,c,f=max(0,Y),min(s.H,Y+H),max(0,X),min(s.W,X+W)
        if a>=e or c>=f: return
        q=np.s_[a:e,c:f];m=m[a-Y:e-Y,c-X:f-X];A=ABS[col] if isinstance(col,str) else col
        d=(-np.log(np.clip(1-m,.05,1))*.62)*(.82+.45*(s.nube[q]-.5)+.26*(s.g[q]-.5)+.10*(s.gr[q]-.5))*den
        if deg: x0,y0,x1,y1,d0,d1=deg;t=np.clip(((s.xx[q]-x0)*(x1-x0)+(s.yy[q]-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2),0,1);d=d*(d0+(d1-d0)*t)
        d=np.clip(d,0,1.9)*(1-.92*s.calma[q]*(not(s.libre or frente)));s.T[q]+=d[...,None]*A
        if frente:
            if s.mf is None: s.mf=np.zeros((s.H,s.W),np.float32)
            s.mf[q]=np.maximum(s.mf[q],paso(.06,.42,m))
    def gota(s,col,x,y,r,den=1.,sem=1):
        """gota de prueba: se seca de afuera hacia adentro y deja anillo"""
        S=s.S;R=int(r*1.5*S)+3;x0,y0=int(x*S)-R,int(y*S)-R;a,b,c,d=max(0,y0),min(s.H,y0+2*R),max(0,x0),min(s.W,x0+2*R)
        if a>=b or c>=d: return
        z=np.s_[a:b,c:d];dx,dy=s.xx[z]-x,s.yy[z]-y;t=np.arctan2(dy,dx);q=rg(s.sem*31+sem);e=1+sum(q.normal()*.028*np.cos(t*k+q.random()*6) for k in(2,3,4,6));f=r*e-np.hypot(dx,dy);m=paso(-.4,1,f)
        D=m*(.50+.95*np.exp(-np.clip(f,0,None)/(1.3+r*.045))+.24*np.exp(-((f-r*.34)/(r*.07))**2)+.30*(s.g[z]-.5)+.2*paso(r*.6,r,f))*den;s.T[z]+=D[...,None]*(ABS[col] if isinstance(col,str) else col)
    # ---- lo que quedó apoyado sobre el papel ya impreso
    def prensada(s,n,x,y,h,rot=0,alza=6,col='#26241f',esp_=False,rec_=None,anc=(.5,1.),k=1.,b=(0,0)): s.cosas.append(('p',n,x,y,h,rot,alza,col,esp_,rec_,anc,k,b))
    def delante(s,n=1): s.del_|=set(range(len(s.cosas)-n,len(s.cosas)))
    def frasco(s,slug,x,y,h,rot=0,brillo=None): s.cosas.append(('f',slug,x,y,h,rot,brillo))
    def retazo(s,otra,x,y,rot=0,poli=None,alza=5): s.cosas.append(('r',otra,x,y,rot,poli,alza))
    def pinta(s):
        S=s.S;H,W=s.H,s.W
        if s.oscuro:                           # cuarto oscuro: el papel casi no devuelve luz y el pigmento es lo que brilla, en su mismo tono
            Y=np.array([.2126,.7152,.0722],np.float32);l=(np.exp(-s.T)*Y).sum(-1,keepdims=True);k=1-np.clip(l,0,1)**.62;n_=s.T/np.maximum(s.T.mean(-1,keepdims=True),.02);am=np.clip((n_[...,2:]-1.7)/.45,0,1);c=np.exp(-n_*(2.7-.85*am));c=c/np.maximum((c*Y).sum(-1,keepdims=True),.02)
            b_=s.brillo*(1+1.5*am)*(.80+.42*np.clip(l/.30,0,1));o=s.pa*(1-k)+np.clip(c*b_,0,1)*k
        else: o=s.pa*np.exp(-s.T)
        def sombra(m,X,Y,h,pares,tinte=(.30,.27,.33)):
            nonlocal o
            for k,b,d in pares:
                q=int(max(6,h*b*3.2));M=des(np.pad(m,q),h*b);x,y=int(X+h*k*1.05-q),int(Y+h*k-q);a,e,c,f=max(0,y),min(H,y+M.shape[0]),max(0,x),min(W,x+M.shape[1])
                if a<e and c<f: o[a:e,c:f]*=1-M[a-y:e-y,c-x:f-x][...,None]*d*(1-np.array(tinte))
        def pon(c,m,X,Y):
            X,Y=int(X),int(Y);a,e,l,f=max(0,Y),min(H,Y+m.shape[0]),max(0,X),min(W,X+m.shape[1])
            if a<e and l<f: M=m[a-Y:e-Y,l-X:f-X][...,None];o[a:e,l:f]=o[a:e,l:f]*(1-M)+c[a-Y:e-Y,l-X:f-X]*M
        s.mf=np.zeros((H,W),np.float32) if s.del_ and s.mf is None else s.mf
        def frente(m,X,Y):
            X,Y=int(X),int(Y);a,e,l,f=max(0,Y),min(H,Y+m.shape[0]),max(0,X),min(W,X+m.shape[1])
            if i_ in s.del_ and a<e and l<f: s.mf[a:e,l:f]=1-(1-s.mf[a:e,l:f])*(1-np.clip(m[a-Y:e-Y,l-X:f-X],0,1))
        for i_,q in enumerate(s.cosas):
            if q[0]=='f':
                _,slug,x,y,h,rot,br=q;c,m=prod(slug,round(h*S),rot);m=np.clip((m-des(1-m,1.1*S)*1.25),0,1);hh,ww=m.shape;X,Y=x*S-ww/2,y*S-hh/2;v=c.max(-1);sat=(v-c.min(-1))/np.maximum(v,1e-3);vid=des((paso(.45,.62,sat)*paso(.42,.30,v)*paso(.012,.03,v)*(c[...,0]>c[...,1]*1.6)).astype(np.float32),1.2*S)*m
                L=h*S;cerca=o[int(np.clip(Y+hh*.5,0,H-1)),int(np.clip(X-L*.04,0,W-1))]             # color que le rebota del papel de al lado
                sombra(m,X,Y,L,((.010,.008,.55),(.042,.030,.46),(.10,.075,.26)))
                V=np.pad(vid,30);
                for k,b,d in((.055,.05,1.),): M=des(V,L*b);x_,y_=int(X+L*k*1.5-30),int(Y+L*k*1.3-30);a,e,l,f=max(0,y_),min(H,y_+M.shape[0]),max(0,x_),min(W,x_+M.shape[1]);a<e and l<f and o[a:e,l:f].__iadd__(M[a-y_:e-y_,l-x_:f-x_][...,None]*np.array([.10,.034,.008])*(.16 if s.oscuro else 1))
                or_=np.clip(m-des(m,L*.022),0,1)*2*m;c=c*(1-or_[...,None]*.45)+or_[...,None]*.45*np.clip(cerca*1.1,0,1)*(.35+.65*c.max(-1,keepdims=True));pon(c,m,X,Y);frente(m,X,Y)
            elif q[0]=='p':
                _,n,x,y,h,rot,al,col,es,rc,anc,k,b=q;m,z=coloca(n,h*S,rot,es,rc);hh,ww=m.shape;X,Y=s.ancla(n,h,rot,x,y,ww,hh,anc,rc);sh=borroso(m,z,al*.10*S,al*.75*S)*k;p=int(al*2*S)+4
                M=np.pad(sh,p);
                for f_,d in((.45,.52),(1.,.30)): x_,y_=int(X+al*f_*1.05*S-p),int(Y+al*f_*S-p);a,e,l,f=max(0,y_),min(H,y_+M.shape[0]),max(0,x_),min(W,x_+M.shape[1]);a<e and l<f and o[a:e,l:f].__imul__(1-M[a-y_:e-y_,l-x_:f-x_][...,None]*d)
                if b[1] or b[0]: m=borroso(m,z,b[0]*S,b[1]*S)
                frente(m*k,X,Y);c=hexc(col)+(np.array([.035,.05,.05]) if s.oscuro else 0);T=np.clip(1-m*k,0,1)[...,None]**(1.25-1.0*c/ max(c.max(),1e-3)*.5);X,Y=int(X),int(Y);a,e,l,f=max(0,Y),min(H,Y+hh),max(0,X),min(W,X+ww)
                if a<e and l<f: t=T[a-Y:e-Y,l-X:f-X];g=m[a-Y:e-Y,l-X:f-X][...,None]*k;o[a:e,l:f]=o[a:e,l:f]*t+c*(g**.8)*(.55+.45*t)*(1-t*.5)
            else:
                _,otra,x,y,rot,poli,al=q;c=otra if isinstance(otra,np.ndarray) else otra.pinta();hh,ww=c.shape[:2];M=Image.new('L',(ww*2,hh*2),0);ImageDraw.Draw(M).polygon([(a*S*2,b*S*2) for a,b in (poli or [(1,1),(ww/S-1,1),(ww/S-1,hh/S-1),(1,hh/S-1)])],fill=255);m=np.asarray(M.resize((ww,hh),Image.LANCZOS),np.float32)/255
                canto=np.clip(m-des(m,1.1*S),0,1)*1.2
                c=np.clip(c+canto[...,None]*.35,0,1)
                if rot: J=[np.asarray(img(np.pad(c[...,i],2)).rotate(-rot,Image.BICUBIC,expand=True)) for i in range(3)];m=np.asarray(img(np.pad(m,2)).rotate(-rot,Image.BICUBIC,expand=True));c=np.stack(J,-1)
                X,Y=x*S-m.shape[1]/2,y*S-m.shape[0]/2;sombra(np.clip(m,0,1),X,Y,al*S*20,((.02,.012,.42),(.07,.06,.34)));pon(np.clip(c,0,1),np.clip(m,0,1),X,Y);frente(m,X,Y)
        return o
    def fin(s,f,q=None):
        o=s.pinta();a=(np.clip(o,0,1)**(1/2.2)*255+rg(1).random(o.shape)*.999).clip(0,255).astype(np.uint8);i=Image.fromarray(a);i.save(f,**({'quality':q,'method':6} if q else {}));print(f,i.size,os.path.getsize(f)//1024,'KB',flush=True);return o
