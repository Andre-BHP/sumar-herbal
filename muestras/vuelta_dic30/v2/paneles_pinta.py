# Hoja de paneles: siluetas hechas como impresión de sol, un acomodo por cuenta
from c2 import *
W,H=1200,4270;A=np.zeros((H,W,3),np.float32);C=np.zeros((H,W),np.float32);reales=[];n=[0]
def mancha(p,x,y,w,h,d=1.1,v=False):
    k=46;y0,x0=max(0,y-k),max(0,x-k);y1,x1=min(H,y+h+k),min(W,x+w+k);n[0]+=1
    A[y0:y1,x0:x1]+=ABS[p]*mano(y1-y0,x1-x0,(x-x0,y-y0,x-x0+w,y-y0+h),200+n[0]*13,d,v)[...,None]
def fr(s,x,y,a,real=False,k=.93):
    c,m=prod(s,round(a));h,w=m.shape
    if real: reales.append((c,m,x-w/2,y-h,h,w));return
    v=np.clip(des(m,w*.075)*1.9-.9,0,1);np.maximum(C,des(capa(H,W,m*(1-.42*v),x-w/2,y-h),1.2)*k,out=C)
def planta(t,x,y,g,l,k=.5):
    a=plantas(W,700,[(t,x,350,g,l)],n[0]+5);y0=int(y-350);b0,b1=max(0,y0),min(H,y0+700);C[b0:b1]=np.maximum(C[b0:b1],a[b0-y0:b1-y0]*k)
R4=[('lubrisex-natural',.95),('lubrisex-natural',.95),('vias-respiratorias',1),('microdosis-colitis',1)]
# 1 Administración: siete días, altura = venta
for i,h in enumerate((150,212,186,300,250,356,420)): mancha('mic' if i==6 else 'tin',50+i*104,680-h,96,h,1.25 if i==6 else .55+.09*i,True)
mancha('aro',40,730,640,270,1.2);[fr(s,370+i*76,985,170*k) for i,(s,k) in enumerate(R4)]
for i in range(3): mancha('cui',730,800+i*64,190,44,1.1-.28*i)
for i in range(5): mancha('cbd',970,800+i*40,[180,130,166,96,150][i],22,1.1-.15*i)
# 2 Ventas: gente en renglones; la que se atiende se abre
y=1330
for i,s in enumerate((None,'depuracion-de-higado','cannabidiol-full-spectrum-1000mg','aromazen-lavanda','antioxidante-13-1')): mancha('cui',36,y+i*118,520 if i==0 else 440,104,1.25 if i==0 else (.95,.8,.62,.5)[i-1])
mancha('cui',520,y-14,650,480,1.25);[fr(s,640+i*(84 if i<2 else 128),y+330,190*k) for i,(s,k) in enumerate(R4)]
for i in range(3): mancha('cbd',520+i*216,y+552,196,96,1.05-.2*i)
# 3 Almacén: un pedido; lo puesto a color, lo que falta es su hueco
y=2290
for i in range(7): mancha('tin',50+i*104,y,86,52,1.3 if i==0 else .42)
mancha('tin',26,y+90,1148,560,1.25);[fr(s,x,y+590,a,i in(0,2)) for i,(s,x,a) in enumerate((('lubrisex-natural',180,390),('lubrisex-natural',370,390),('vias-respiratorias',640,410),('microdosis-colitis',950,410)))]
mancha('aro',50,y+690,1100,130,1.5)
# 4 Cliente: su paquete avanza y la impresión se oscurece
y=3380
for i,d in enumerate((.42,.8,1.3)): mancha('mic',30,y+(0,112,224)[i],500,(104,104,330)[i],d)
fr('antioxidante-13-1',270,y+534,205,True);fr('microdosis-relax',400,y+534,200,True)
mancha('aro',30,y+700,500,84,1.2);mancha('aro',30,y+794,500,84,.95)
pa=papel(H,W,77);o=pa*np.exp(-A*(1-.94*C)[...,None])
for c,m,x,y_,h,w in reales: o=sombra_frasco(o,H,W,m,x,y_,h);o=mez(o,capa(H,W,c,x,y_)*.97,capa(H,W,m,x,y_))
sale(o*1.02,'fondo/paneles.png')
