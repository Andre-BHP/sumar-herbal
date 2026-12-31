# Lámina de formas: ocho familias sacadas del proceso y las trece Microdosis.
from recetas import *
W,H=1080,3260;h=Lam(W,H,1,8)
def alto(): h.nuevo()
# 1 lámina: hoja preparada, sangrada a la izquierda
h.tapa('pla1',330,560,560,-32,(0,8));h.tapa('hel2',120,600,430,18,(6,14));h.pig('tin',h.pol([(-90,130),(560,150),(600,470),(-90,500)]),1.05,'mojado',1,g=4,charco=.9);alto()
# 2 contraprueba
h.contra(tono('cui',.12,'aro'),'bug1',590,640,560,14,1.15,(0,0),anc=(.05,.95));alto()
# 3 tira
h.tapa('rom1',-20,900,1200,90,(0,3),anc=(.5,1))
for i in range(6): h.pig('aro',h.rec(60+i*160,780+(i%2)*5,60+(i+1)*160,980+(i%3)*4),.16+1.15*(i/5)**1.2,'corte',2,g=90,charco=.1)
alto()
# 4 charco
h.pig('cbd',h.eli(230,1295,190,118,-14),.75,'mojado',4,charco=.7,cerda=0);h.pig('mic',h.eli(400,1325,130,96,12),.72,'mojado',5,charco=.7,cerda=0)
# 5 gotas
for i,(x,y,r) in enumerate(((640,1225,16),(690,1255,22),(752,1235,30),(836,1261,42),(946,1243,56))): h.gota('mic',x,y,r,.25+.28*i,i+3)
for i in range(10): h.gota('tin',644+i*38,1368,13,.95,20+i)
# 6 lavado
h.tapa('lav2',250,1950,440,4,(0,2));h.tapa('lav3',390,1960,390,10,(3,10));h.pig('aro',h.rec(-120,1620,560,1950),1.1,'lavado',6,amp=.55,g=90,charco=.3,deg=(0,1620,0,1920,1.35,.12),cerda=.12);alto()
# 7 retazos
def trozo(w,a,col,f,poli,sem):
    q=Lam(w,a,1,sem);f(q);return q,poli
q=Lam(210,280,1,31);q.tapa('can1',105,300,300,6,(0,4));q.pig('cbd',q.rec(-90,-90,400,400),.95,'mojado',1,g=80);h.retazo(q,700,1740,-7,[(6,10),(200,2),(208,262),(0,276)])
q=Lam(180,230,1,32);q.contra('tin','hel1',90,250,270,4,1.1);h.retazo(q,860,1710,5,[(0,8),(176,0),(170,228),(10,220)])
q=Lam(270,120,1,33);q.tapa('pen1',-10,60,330,90,(0,3));q.pig('mic',q.rec(-90,-90,400,400),1.1,'mojado',1,g=0);h.retazo(q,860,1870,-3,[(0,0),(262,14),(268,112),(8,118)])
# 8 doble sol
h.L[:]=1
for k,(d,g,b) in enumerate(((.95,-16,(0,2)),(.55,0,(3,8)),(.3,16,(8,16)))): h.tapa('pen2',560+k*90,2440,300,g,b,d)
h.pig(tono('mic',.4,'aro'),h.pol([(400,2160),(1200,2140),(1200,2420),(390,2430)]),1.,'seco',7,g=0,amp=.8,cerda=.35);alto()
for i,(s,r) in enumerate(R.items()):
    x=46+(i%5)*200;y=2620+(i//5)*204 if 0 else 2590+(i//5)*214
    q=Lam(188,204,1,40+i);imprime(q,r,188,204,sem=i+1,slug=s);h.retazo(q,x+94,y+102,0,None,2)
q=Lam(388,204,1,77);imprime(q,auto('producto-nuevo','Microdosis',('magu','rose')),388,204,sem=5);h.retazo(q,46+600+194,2590+428+102,0,None,2)
h.fin('f/formas_bg.png')
T=[(60,515,'Lámina','Hoja preparada con brocha. El líquido se carga en las orillas.','Portada y encabezados'),(690,600,'Contraprueba','La impresión se copia otra vez: ahora la planta es el color.','Líneas y fichas'),(60,1005,'Tira de prueba','La misma imagen con más y con menos sol.','Filtros, pasos y avance del pedido'),(60,1435,'Charco','Donde se juntó el líquido queda una marea.','Avisos y zonas de color'),(640,1435,'Gota','Se seca de afuera hacia adentro y deja anillo.','Cantidad, dosis y estados'),(60,1985,'Lavado','Al enjuagar, el color baja hasta perderse.','Cambios de sección y carga'),(640,1985,'Retazo','Recortes de prueba, cortados con tijera.','Bolsa, relacionados y vacíos'),(60,2190,'Doble sol','La planta se movió a media exposición.','Tocar, agregar, revelar')]
t=''.join(f'<div style="left:{x}px;top:{y}px;width:{270 if n=="Doble sol" else 380}px"><b>{n}</b><p>{a}</p><p class=u>{b}</p></div>' for x,y,n,a,b in T)
open('f_formas.html','w',encoding='utf-8').write(f'''<!doctype html><meta charset=utf-8><link rel=stylesheet href=base.css><style>body{{width:{W}px;height:{H}px;background:url(f/formas_bg.png);position:relative}}div{{position:absolute}}b{{font:400 46px/1 Ship;letter-spacing:-.03em;display:block;margin-bottom:8px}}p{{font:500 25px/1.25 Sofia}}.u{{font-weight:750;margin-top:4px}}h1{{position:absolute;left:46px;top:34px;font-size:78px}}h2{{position:absolute;left:46px;top:2500px;font-size:56px;white-space:nowrap}}</style><h1>Ocho formas del proceso</h1>{t}<h2>Trece Microdosis, trece impresiones</h2><div style="left:646px;top:3226px;width:400px"><p>Producto nuevo: receta automática</p></div>''')
