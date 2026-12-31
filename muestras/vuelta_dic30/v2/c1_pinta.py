from c1 import *
D=lugares()['c1'];pi=math.pi;OUT='fondo/c1_%s.png'
def XY(H,W): return np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
def portada():
    W,H=1440,900;x,y=XY(H,W);b=[482,772,920,1096,1236];inc=[-.10,.07,-.05,.09,-.04]
    capas=[(CAL,0)]+[(c,x-(bx+(y-380)*i)) for c,bx,i in zip((R,T,K,Y,V),b,inc)]
    s=plantas(W,H,[('palma',1530,330,3.0,560),('palma',900,-170,2.25,520),('rama',-40,640,-.5,330)],4);escena(W,H,capas,D['portada'],722,s,OUT%'portada',3,806,alero=74,calma=[(40,20,430,640),(500,140,745,250),(770,230,900,300),(920,120,1070,245),(1105,255,1215,350),(1255,160,1385,275),(1010,30,1400,66),(530,815,1430,890)])
def portada_m():
    W,H=390,844;x,y=XY(H,W);capas=[(CAL,0)]+[(c,(y-(by+(x-190)*i))*1.0) for c,by,i in zip((R,T,K,Y,V),(262,360,446,524,602),(-.10,.06,-.05,.07,-.04))]
    s=plantas(W,H,[('palma',450,470,3.35,330)],6);escena(W,H,capas,D['portada_m'],700,s,OUT%'portada_m',5,752,amp=.38,calma=[(0,0,390,185),(10,270,205,680)])
def patio():
    W,H=1440,900;x,y=XY(H,W);capas=[(R,0),(T,x-1392+(y-300)*.10),(K,x-1440+(y-200)*.16)]
    s=plantas(W,H,[('palma',1330,-130,2.35,760),('palma',760,-190,1.75,470)],9);escena(W,H,capas,D['patio'],650,s,OUT%'patio',11,832,x0=628,bajo=70,calma=[(40,20,560,900),(1000,30,1400,170)])
def producto():
    W,H=1440,900;x,y=XY(H,W);capas=[(T,0),(CAL,x-(716+(y-420)*-.09)),]
    s=plantas(W,H,[('palma',-80,40,.35,720),('rama',735,-60,2.2,360)],13);escena(W,H,capas,D['producto'],760,s,OUT%'producto',17,872,calma=[(770,30,1400,840),(40,20,260,130)],desv=(.8,.1))
def bolsa():
    W,H=1440,900;x,y=XY(H,W);capas=[(Y,0),(CAL,x-(738+(y-420)*.08)),(K,-150+np.maximum(0,y-800)*2.4-np.maximum(0,x-330)*.5)]
    s=plantas(W,H,[('rama',-60,60,.5,520),('palma',760,-120,2.4,420)],15);escena(W,H,capas,D['bolsa'],452,s,OUT%'bolsa',23,496,bajo=26,x1=742,calma=[(40,510,680,840),(40,20,260,70),(790,30,1400,800)])
def panel():
    W,H=1440,900;x,y=XY(H,W);capas=[(CAL,0),(K,-34+(408-x)*.5-np.maximum(0,206-y)*2.2-np.maximum(0,y-470)*3)]
    s=plantas(W,H,[('palma',1560,330,3.35,420)],19);escena(W,H,capas,D['panel'],460,s,OUT%'panel',29,494,bajo=18,calma=[(40,20,1400,250),(40,508,1400,860)])
def boton(f,c,sem,w=330,h=66):   # una mano de pintura a brocha: orillas de cerda, no rectángulo
    x,y=XY(h,w);a=fbm(h,w,26,sem,4,ex=9,ey=.16)-.5;e=np.minimum(x-9-a*34,w-9-x+a*46);v=np.minimum(y-4-(fbm(h,w,60,sem+1,3)-.5)*7,h-4-y+(fbm(h,w,60,sem+2,3)-.5)*7);m=paso(-.6,1.2,np.minimum(e,v*1.4))
    q=c*(.86+.34*(a+.5)+.12*(fbm(h,w,4,sem+4,2)-.5))[...,None];rgb=np.clip(q,0,1)**(1/2.2);Image.fromarray((np.dstack([rgb,m])*255).astype(np.uint8),'RGBA').save(f)
boton('fondo/boton1.png',hexc('#26201d')*1.1,5);boton('fondo/boton1b.png',T*.8,9)
if __name__=='__main__':
    import time
    for n in (sys.argv[1:] or ['portada','portada_m','patio','producto','bolsa','panel']): t=time.time();globals()[n]();print(n,round(time.time()-t,1),flush=True)
