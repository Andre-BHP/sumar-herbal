# python web.py [manchas frascos plantas botones]   Piezas de la tienda en web/public/img/sol.
# Cada mancha es un solo WebP en gris: la mitad de arriba dice cuánto cubre el pigmento (máscara de luminancia) y la de abajo, dónde se encimó y
# se oscurece. El color lo pone el navegador: la misma pieza sirve para las cinco líneas y para claro y oscuro.
from sol import *
import base64,os
W='../../web/public/img/sol';os.makedirs(W+'/f',exist_ok=True);ABS['uno']=np.ones(3);K=.10
def cubre(d): return np.clip((1-K**d)/(1-K),0,1),np.clip(.42**(np.clip(d-1,0,None)),0,1)**(1/2.2)
def guarda(h,f,q=62):
    a,t=cubre(h.T[...,0]);t=np.where(a>.02,t,1);a[:3]=a[-3:]=0;b=np.concatenate([a,t]);Image.fromarray((b*255).round().astype(np.uint8)).convert('RGB').save(f'{W}/{f}.webp',quality=q,method=6);print(f,(a.shape[1],a.shape[0]),os.path.getsize(f'{W}/{f}.webp')//1024,'KB',flush=True)
def pieza(f,caja,S,sem,quietas=(),frasco=None,manos=(),q=62):
    """caja y todo lo demás en px de la lámina; manos: (rect,ang,n,tipos,sem,den,placa,gotas,vert)"""
    X,Y,X1,Y1=caja;h=Hoja(X1-X,Y1-Y,S,sem);m=lambda r:(r[0]-X,r[1]-Y,r[2]-X,r[3]-Y);h.quieta([m(r) for r in quietas])
    if frasco: s,x,y,a,hu=frasco;h.frasco(s,x-X,y-Y,a,hu)
    for r,an,n,ti,se,den,pl,go,ve in [(*q,False)[:9] for q in manos]: h.mancha('uno',m(r),an,n,ti,se,den,pl and (pl[0],pl[1]-X,pl[2]-Y,pl[3]),[(x-X,y-Y,l,w) for x,y,l,w in go],ve)
    guarda(h,f,q)
def manchas(cual=''):
    L=dict(
    # portada, escritorio: lienzo de 1440 x 900
    aromaterapia=((4,84,560,660),1.35,3,[(62,116,430,206),(392,502,486,588)],('aromazen-lavanda-cbd',322,590,330,(-86,-30)),[((28,98,512,612),.012,5,(0,6,8,2,0),17,1.12,('aroma',0,86,540),((452,600,26,4),(500,598,15,3)),True)]),
    cbd=((524,88,868,496),1.35,3,[(584,118,724,206),(582,384,684,470)],('cannabidiol-full-spectrum-100mg',752,462,286,(-62,-26)),[((552,96,850,476),-.03,3,(4,10,0),12,.95,('cbd',524,118,372),(),True)]),
    cuidado=((868,78,1440,506),1.35,3,[(914,118,1310,200),(1130,378,1236,462)],('desodorante-de-coco-roll-on-60g',1336,466,262,(-88,-22)),[((884,94,1428,478),-.022,4,(2,10,7,0),13,1.08,('cuidado',876,96,560),())]),
    microdosis=((546,500,1092,900),1.35,3,[(602,536,900,626),(828,792,912,856)],('microdosis-relax',988,874,352,(-104,-24)),[((566,514,1080,888),.018,4,(6,0,8,1),14,1.05,('micro',545,540,452),())]),
    tinturas=((1086,492,1440,900),1.35,3,[(1142,536,1350,620),(1314,780,1424,860)],('revitalizador-13-1',1250,874,246,(-74,-20)),[((1108,506,1430,886),.02,3,(0,9,6),15,1.05,('tint',1040,520,420),(),True)]),
    # portada, celular: lienzo de 390 x 844
    microdosis_m=((0,100,202,342),2.2,4,[(18,118,166,176)],('microdosis-relax',134,336,150,(-54,-8)),[((4,106,200,338),.01,3,(0,6,8),31,1.05,('micro',-12,166,218),())]),
    tinturas_m=((200,100,390,342),2.2,4,[(218,118,340,176)],('revitalizador-13-1',330,332,150,(-48,-10)),[((208,106,388,332),-.02,3,(8,1,6),32,1.05,('tint',188,160,220),(),True)]),
    cuidado_m=((0,338,208,570),2.2,4,[(18,356,130,436)],('desodorante-de-coco-roll-on-60g',166,558,152,(-74,-8)),[((4,344,204,562),-.015,3,(2,10,0),33,1.08,('cuidado',-6,424,236),())]),
    cbd_m=((206,334,390,570),2.2,4,[(222,350,330,410)],('cannabidiol-full-spectrum-100mg',334,554,158,(-46,-10)),[((212,338,388,560),.02,2,(4,0),34,.95,('cbd',200,394,190),(),True)]),
    aromaterapia_m=((0,564,390,772),2.2,4,[(18,580,232,644)],('aromazen-lavanda-cbd',304,758,178,(-58,-10)),[((6,570,386,764),.006,3,(6,0,10),35,1.12,('aroma',12,566,226),())]),
    # ficha y cabeza de línea: sin planta ni huella, esas van encima
    ficha=((670,64,1460,914),1.2,5,(),None,[((716,104,1400,868),.010,6,(0,6,8,2,10,4),41,1.12,None,((800,850,44,6),(1310,846,30,5)),True)]),
    ficha_m=((0,50,390,474),2,6,(),None,[((14,70,376,452),.012,4,(0,10,6,8),51,1.12,None,(),True)]),
    linea=((0,0,1330,280),1.2,7,[(60,60,560,200)],None,[((16,16,1314,262),.004,3,(6,2,0),61,1.12,None,((1180,250,20,4),))]),
    linea_m=((0,0,374,210),2,8,[(20,30,250,150)],None,[((6,8,368,200),.006,3,(0,6,8),62,1.12,None,())]))
    json.dump({f.replace('_','-'):dict(caja=a[0],frasco=a[4] and a[4][:4]) for f,a in L.items() if a[4]},open('../../web/src/sol/portada.json','w'))
    for f,a in L.items():
        if cual in f: pieza(f.replace('_','-'),*a)
    for i,(n,ti,ve,an) in enumerate(((3,(0,6,2),False,.02),(2,(8,4),True,-.02),(3,(2,0,10),False,-.03),(3,(6,1,0),True,.015),(2,(4,6),False,.03),(3,(0,2,8),True,.0))):
        if cual in 'tarjeta': pieza(f'tarjeta-{i}',(0,0,300,320),1.5,20+i,(),None,[((28,40,272,280),an,n,ti,70+i,1.05,None,(),ve)],55)
def plantas():
    for n,w in dict(aroma=760,cbd=700,cuidado=860,micro=800,tint=700,romero=760).items():
        a=np.asarray(Image.open(f'placas/{n}.png')).astype(np.float32);a=a/np.percentile(a,99.5);h=int(w*a.shape[0]/a.shape[1]);a=np.asarray(img(a).resize((w,h),Image.LANCZOS));p=.20;X=np.clip((np.clip(a,0,1)-p)/(.98-p),0,1)**1.25
        Image.fromarray(((1-X)*.94*255).clip(0,255).astype(np.uint8)).convert('RGB').save(f'{W}/planta-{n}.webp',quality=60,method=6);print(n,(w,h),os.path.getsize(f'{W}/planta-{n}.webp')//1024,'KB')
def botones():
    o=[]
    for i,(w,t,an) in enumerate(((290,0,50),(290,8,50),(440,0,50),(440,2,50))):
        h=Hoja(w+16,64,1.25,30+i);D=np.zeros((h.H,h.W),np.float32);[h.trazo(D,8+q*5,32+y,w+8-q*9,32+y*.6,z,t,190+i*7+q,.3) for q,(y,z) in enumerate(((-9,30),(9,32),(0,an-8)))];h.T+=D[...,None]*1.7;a=cubre(h.T[...,0])[0]
        p=f'fondo/boton{i}.webp';Image.fromarray((a*255).astype(np.uint8)).convert('RGB').save(p,quality=38,method=6);b=open(p,'rb').read();o.append(f'--brocha{i}:url(data:image/webp;base64,{base64.b64encode(b).decode()})');print('boton',i,len(b),'B')
    open('../../web/src/sol/brochas.css','w',encoding='utf-8',newline='\n').write('/* Generado por muestras/sol_dic31/web.py: cuatro manos de brocha para botones y avisos. */\n:root {\n  '+';\n  '.join(o)+';\n}\n')
R0=lambda i:(-1)**i*.003
def frascos():
    T={}
    for g in sorted(__import__('glob').glob('../../web/public/img/patio/*-hd.webp')):
        s=os.path.basename(g)[:-8]
        for suf,alto in(('',400),('-g',10000)):
            b=Image.open(g).convert('RGBA');e=min(1,alto/b.height);b=b.resize((round(b.width*e),round(b.height*e)),Image.LANCZOS);w,h=b.size;r=max(w,h*.5);pl,pt,pr,pb=[int(q*h) for q in(.05,.02,.13,.11)];A=np.zeros((h+pt+pb,w+pl+pr),np.float32);A[pt:pt+h,pl:pl+w]=np.asarray(b)[...,3]/255.
            H,Wd=A.shape;L=np.ones_like(A)
            for k,bl in((.012,.010),(.045,.028)): L*=1-des(capa(H,Wd,A,h*k*1.1,h*k),h*bl)*.5
            som=(1-L)*.92;B=np.zeros((H,Wd,3),np.float32);B[pt:pt+h,pl:pl+w]=np.asarray(b)[...,:3]/255.;C=np.array([.13,.10,.15]);al=A+som*(1-A);rgb=(B*A[...,None]+C*(som*(1-A))[...,None])/np.maximum(al,1e-4)[...,None]
            Image.fromarray((np.dstack([rgb,al]).clip(0,1)*255).round().astype(np.uint8),'RGBA').save(f'{W}/f/{s}{suf}.webp',quality=80 if suf else 76,alpha_quality=80,method=6)
            T[s]=[Wd,H] if not suf else T[s]+[Wd]
    json.dump(T,open('../../web/src/sol/frascos.json','w'));z=[os.path.getsize(f'{W}/f/{s}{q}.webp')//1024 for q in('','-g') for s in T];print(len(T),'frascos, chicos',z[:len(T)],'grandes',z[len(T):])
if __name__=='__main__':
    os.makedirs('../../web/src/sol',exist_ok=True)
    for a in sys.argv[1:]: n,_,c=a.partition(':');globals()[n](*([c] if c else []))
