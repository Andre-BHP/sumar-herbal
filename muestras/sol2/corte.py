# Corte de la piña del agave: bases de penca apretadas en espiral y fibras en puntos. Y la cucharita no; solo lo que se ve al partirla.
from taller import *
n=1500;yy,xx=np.mgrid[0:n,0:n].astype(np.float32);cx=cy=n/2;w=(fbm(n,n,260,3,3)-.5)*70;R=np.hypot(xx-cx,(yy-cy)*1.06)+w;A=np.arctan2(yy-cy,xx-cx)
Rm=n*.44;m=paso(0,5,Rm-R);T=np.ones((n,n),np.float32);D=np.zeros((n,n),np.float32)
P=[]
for i in range(1,230): r=Rm*(i/215)**.62;a=i*2.39996;P.append((cx+r*math.cos(a),cy+r*math.sin(a),a,i))
d1=np.full((n,n),1e9,np.float32);d2=d1.copy();idx=np.zeros((n,n),np.int32)
for x,y,a,i in P:                                    # celdas aplastadas: cada una es una base de penca
    dx,dy=xx-x,yy-y;u=dx*math.cos(a)+dy*math.sin(a);v=-dx*math.sin(a)+dy*math.cos(a);d=np.hypot(u*1.75,v*.92);k=d<d1;d2=np.where(k,d1,np.minimum(d2,d));d1=np.where(k,d,d1);idx=np.where(k,i,idx)
borde=np.exp(-((d2-d1)/15)**2);cel=rg(5).random(400)[idx]
pun=paso(.70,.80,fbm(n,n,9,9,2))                    # fibras cortadas
D=.42+.35*cel+1.5*borde+.9*pun*(1-borde)+.8*paso(Rm*.93,Rm,R)+.5*paso(Rm*.16,0,R)
D=D*(.8+.4*fbm(n,n,200,11,3));g=[paso(3,0,np.abs(((A-a+math.pi)%math.tau-math.pi)*R+(fbm(n,n,90,20+j,2)-.5)*40))*paso(Rm*.3,Rm*.9,R) for j,a in enumerate((.7,2.9,-1.6))]
m=m*(1-np.maximum.reduce(g)*.95)
Image.fromarray(((1-m*(1-np.exp(-D)))*255).astype(np.uint8)).save('esp/cort.png')
