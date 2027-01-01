# Portada B, «Contraprueba»: el papel queda limpio y las plantas son el color. Una rama baja por toda la página y cambia de pigmento en cada línea.
from pa import *
LIN=dict(zip(('Digestión','Descanso y calma','Defensas','Energía','Cuidado diario','Circulación','Articulaciones','Vitalidad','Equilibrio metabólico','Bienestar femenino','Bienestar general'),
 (['mic']*4+['tin'],['mic']+['cbd']*2+['aro']*2,['mic']*2+['tin'],['tin']+['aro']*2,['cui']*3,['mic']*2,['mic','cui'],['mic','cui'],['mic'],['mic'],['tin'])))   # cada gota es un producto, del color de su línea
def rama(h,P,r=4.5):
    C=['tin','mic','aro','cbd','cui','tin','aro','mic'];n=len(P)-1
    for i in range(n): a,b=P[i],P[i+1];h.pig(C[i%8],h.cur([(*a,r),(*b,r)],r),.95,'mojado',30+i,amp=.03,charco=.1,cerda=0)
def suave(P,k=26):                                     # curva que pasa por los puntos
    o=[];Q=[P[0],*P,P[-1]]
    for i in range(1,len(Q)-2):
        for j in range(k): t=j/k;a,b,c,d=[np.array(Q[i+m],float) for m in(-1,0,1,2)];o.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return o+[P[-1]]
def tallo_(h,P,cols,r=4.5):
    q=suave(P);n=len(q)
    for i in range(len(cols)): a,b=int(i*n/len(cols)),int((i+1)*n/len(cols))+1;h.pig(cols[i],h.cur([(x,y,r) for x,y in q[a:b+1]],r),1.,'mojado',30+i,amp=.03,charco=.1,cerda=0)
def rt(h,sl,x,y,w,a,g,i,al=5): q=Lam(w,a,h.S,140+i);imprime(q,R[sl],w,a,sem=i+1,slug=sl);h.retazo(q,x,y,g,[(4,0),(w-1,5),(w-5,a-1),(0,a-6)],al)
def senal(p,W,L): p.crudo(f'<svg style="position:absolute;left:0;top:0;width:{W}px;height:{p.H}px;pointer-events:none" fill="none" stroke="#93291f" stroke-width="2">'+''.join(f'<path d="M{a} {b}L{c} {d}"/><circle cx="{c}" cy="{d}" r="3.5" fill="#93291f" stroke="none"/>' for a,b,c,d in L)+'</svg>')
M_E=[('microdosis-hipertension',60,1166,190,222,-1.6),('microdosis-diabetes',266,1180,152,172,1.8),('microdosis-colitis',434,1164,196,218,-1),('microdosis-gastritis',650,1176,170,182,1.4),('calculos-biliares',838,1166,150,236,-1.4),('depuracion-de-higado',1002,1172,196,206,1.2),('propoleo-natural',1212,1184,172,190,-1.6),
 ('microdosis-artritis',60,1470,178,200,1.4),('microdosis-relax',256,1462,204,206,-1.2),('varices-circulacion',478,1474,190,196,1.4),('vias-respiratorias',686,1462,166,216,-1),('ciclo-menstrual',870,1478,180,190,1.6),('revitasex',1072,1462,290,196,0)]
M_M=[('microdosis-hipertension',20,1008,122,152,-1.4),('microdosis-diabetes',154,1020,98,118,1.6),('microdosis-colitis',262,1006,112,142,-1),('vias-respiratorias',20,1222,118,148,1),('calculos-biliares',152,1216,100,160,-1.4),('microdosis-gastritis',264,1228,108,128,1.4),('depuracion-de-higado',20,1436,118,132,-1.2),('varices-circulacion',150,1432,110,144,1),('microdosis-artritis',272,1440,100,134,-1.4),('microdosis-relax',20,1640,124,130,1.2),('ciclo-menstrual',156,1646,98,124,-1.4),('propoleo-natural',266,1638,106,136,1),('revitasex',172,1832,200,136,0)]
def nombres(p,M,z):
    for n,x,y,w,a,g in M: p.t(x+2,y+a+10,z,CATN[n].replace('Microdosis ','').replace('Varices / ','Varices /<br>').replace('Depuración de ','Depuración<br>de ').replace(' Bil','<br>Bil').replace('Vías ','Vías<br>').replace('Ciclo ','Ciclo<br>').replace(' Natural','<br>Natural'),'n',et='h3',st='line-height:.95;')
CATN={q['slug']:q['nombre'] for q in (lambda D:D if isinstance(D,list) else D['productos'])(json.load(open('../../web/src/demo/catalogo.json',encoding='utf-8')))}
def escritorio_b():
    p=Pag('pb_e',1440,6330,1,21);t=p.t;p.cab('tinta')
    t(44,330,240,'Herbolaria','n',et='h1',st='letter-spacing:-.05em;');t(560,556,92,'de Zapopan','n')
    linea(p,60,120,46,'Cuidado personal','5 productos,<br>desde $120','cui');linea(p,640,108,66,'CBD','2 productos,<br>desde $450','tinta');linea(p,960,150,52,'Tinturas','4 productos, desde $350','tin')
    linea(p,436,664,44,'Aromaterapia','4 productos, $180','aro');linea(p,800,672,62,'Microdosis','13 productos, desde $190','mic')
    p.boton(624,804,'Ver los 28 productos','var(--tinta)');t(372,812,18,'De $120 a $950.<br>Envío gratis desde $1,500.')
    t(60,966,176,'Microdosis','n',c='mic',et='h2');t(984,980,20,'Trece fórmulas en gotero de 30 ml.<br>De $190 a $230.',w=190);p.boton(984,1080,'Ver las 13','var(--mic)');nombres(p,M_E,25)
    t(330,1858,150,'Aromaterapia','n',c='aro',et='h2')
    for i,n in enumerate(('Canela','Lavanda','Menta','Romero')): t(300+i*270,2280,34,n,'n',c='aro');t(300+i*270,2318,20,'$180','f')
    t(56,2440,300,'CBD','n',et='h2');t(76,2726,21,'Cannabidiol Full Spectrum en gotero.',w=330);t(450,2722,48,'100 mg<br>1000 mg','n',st='line-height:1.15;');t(660,2722,48,'$450<br>$950','n',st='line-height:1.15;')
    t(560,3010,84,'Cuidado personal','n',c='cui',et='h2',w=400);t(564,3186,21,'Ungüento, desodorantes, crema y lubricante. De $120 a $280.',w=330);p.boton(564,3270,'Ver los 5','var(--cui)')
    t(520,3590,200,'Tinturas','n',c='tin',et='h2');t(960,3800,21,'Cuatro fórmulas de 13+1.<br>$350 y $380.');p.boton(960,3876,'Ver tinturas','var(--tin)')
    t(60,4290,84,'¿Qué buscas?','n',et='h2');t(660,4326,19,'Cada gota es un producto, del color de su línea.',w=420)
    for n,x,y,z in OB: t(x,y,z,n,'n')
    t(60,4960,64,'Cómo leer<br>el frasco','n',et='h2')
    for x,y,a,d in ((60,5150,'Qué es','Suplemento alimenticio herbal. No es un medicamento.'),(60,5300,'Cuál es','El nombre de la fórmula, al centro.'),(1080,5130,'De qué línea','Microdosis: se toma en gotitas.'),(1080,5300,'Cuánto trae','Contenido neto: 30 ml.')): t(x,y,28,a,'n',c='mic');t(x,y+32,19,d,w=270)
    senal(p,1440,((413,5170,622,5152),(413,5320,654,5212),(1042,5150,850,5283),(1042,5320,860,5368)))
    t(60,5530,64,'Cómo llega tu pedido','n',et='h2')
    for i,(a,d) in enumerate((('Pagas','Tarjeta, Google Pay o PayPal.'),('Se prepara','Te avisamos por correo.'),('Sale','Recibes tu guía.'),('Lo rastreas','Con tu número de pedido.'))): t(60+i*345,5776,32,a,'n');t(60+i*345,5814,19,d,w=250)
    t(840,5552,20,'Envío a todo México: $150. Desde $1,500, gratis.','f',w=560)
    t(60,6040,34,'Zapopan, Jalisco','n',c='papel');t(60,6086,18,'<u>Puntos de venta y bazares</u><br><u>Quiénes somos</u>',c='papel',st='line-height:1.7;');t(405,6040,24,'<u>WhatsApp 33 1616 0675</u>','f',c='papel');t(405,6086,18,'<u>sumar.natural@gmail.com</u><br><u>Instagram @sumar.herbal</u>',c='papel',st='line-height:1.7;');t(750,6044,18,'<u>Envíos y devoluciones</u><br><u>Aviso de privacidad</u><br><u>Términos y condiciones</u>',c='papel',st='line-height:1.7;')
    t(1050,6044,17,'Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa.',c='papel',w=330);return p
OB=[('Digestión',60,4420,96),('Descanso y calma',700,4438,66),('Defensas',60,4550,70),('Energía',470,4550,70),('Cuidado diario',836,4552,66),('Circulación',60,4664,50),('Articulaciones',470,4664,50),('Vitalidad',890,4664,50),('Equilibrio metabólico',60,4766,36),('Bienestar femenino',500,4766,36),('Bienestar general',930,4766,36)]
def gotas(h,k=1.):
    for i,(n,x,y,z) in enumerate(OB if h.W/h.S>700 else OM):
        r=next(q['r'] for q in h.R if q['t']==n);e=z*.17;[h.gota(c,r[2]+e*1.6+j*e*2.35,y+z*.50,e,1.05,i*7+j) for j,c in enumerate(LIN[n])]
def pinta_b(h):
    c=h.contra
    c('cui','bug1',-20,-30,860,118,1.1,(0,2),anc=(.03,.96));c('cbd','can1',850,420,470,8,1.15,(0,0));c('tin','hel2',1500,520,980,-62,1.05,(0,4));c(tono('aro',0),'lav1',196,1010,1018,18,1.15,(0,0),frente=1);c('aro','lav3',60,1000,640,-9,.75,(1,6));c('mic','magu',1180,1030,620,-4,1.1,(0,3));c('tin','hel1',905,640,420,-24,.95)
    h.frasco('desodorante-de-coco-roll-on-60g',566,238,170,-9);h.frasco('cannabidiol-full-spectrum-100mg',888,190,230,6);h.frasco('antioxidante-13-1',1330,215,290,-8);h.frasco('aromazen-lavanda-cbd',130,745,330,-6);h.delante();h.frasco('microdosis-relax',1330,770,640,5)
    tallo_(h,[(1290,1010),(1404,1180),(1414,1690),(900,1785),(60,1842),(40,2380),(760,2400),(985,2620),(960,3380),(1380,3470),(1412,4240),(1424,4700),(1418,5480),(1390,5690),(1200,5712),(20,5712)],['mic','mic','aro','aro','cbd','cbd','cui','tin','tin','tin','mic','mic'])
    for i,(n,x,y,w,a,g) in enumerate(M_E): rt(h,n,x+w/2,y+a/2,w,a,g,i)
    c('aro','lav2',160,2170,1240,86,1.15,(0,0),frente=1);c('aro','lav3',1420,2250,760,-80,.55,(3,9))
    for i,(sl,x,y,a,g) in enumerate((('aromazen-canela-cbd',370,2150,300,74),('aromazen-lavanda-cbd',645,2130,290,-82),('aromazen-menta-cbd',905,2160,300,80),('aromazen-romero-cbd',1180,2140,300,-72))): h.frasco(sl,x,y,a,g)
    h.tapa('can2',1230,3300,820,-6,(0,6));h.pig('cbd',h.pol([(1040,2420),(1420,2410),(1400,3380),(1060,3360)]),.95,'mojado',7,g=88,charco=.8,amp=.8);h.nuevo();h.frasco('cannabidiol-full-spectrum-1000mg',1160,2620,470,-5);h.frasco('cannabidiol-full-spectrum-100mg',1310,3080,430,7)
    c('cui','bug2',300,3440,640,-8,1.15);h.frasco('unguento-analgesico-cbd',330,3140,190,0)
    c('tin','pla1',260,4330,1200,58,1.05,(0,0));h.frasco('revitalizador-13-1',250,3810,940,-6);h.prensada('hel2',470,4230,620,10,16,'#0f2426');h.delante()
    gotas(h)
    q=Lam(560,520,h.S,77);q.pig('mic',q.rec(-99,-99,700,600),.5,'mojado',1,g=8,charco=.7);q.frasco('microdosis-relax',280,115,760,0);h.retazo(q,730,5230,-2,[(6,0),(558,8),(552,518),(0,510)],8)
    for x,y in((405,5166),(405,5316),(1050,5146),(1050,5316)): h.gota('mic',x,y,8,1.1,int(x+y))
    for i,d in enumerate((.3,.55,.85,1.25)): h.gota('mic',92+i*345,5712,30,d,50+i)
    h.tapa('lav2',1500,6420,900,-52,(0,4));h.tapa('lav3',200,6500,700,40,(3,9));h.pig('aro',h.pol([(-120,5960),(700,5940),(1600,5970),(1600,6500),(-120,6500)]),1.25,'mojado',15,g=2,charco=.7,amp=.7);h.nuevo()
OM=[('Digestión',20,4320,52),('Descanso y calma',20,4386,35),('Defensas',20,4444,40),('Energía',20,4500,40),('Cuidado diario',20,4556,40),('Circulación',20,4612,32),('Articulaciones',20,4660,32),('Vitalidad',20,4708,32),('Equilibrio metabólico',20,4756,26),('Bienestar femenino',20,4800,26),('Bienestar general',20,4844,26)]
def celular_b():
    p=Pag('pb_m',390,6440,2,22);t=p.t;p.cab('tinta')
    t(9,296,74,'Herbolaria','n',et='h1',st='letter-spacing:-.05em;');t(150,366,42,'de Zapopan','n')
    linea(p,20,78,27,'Cuidado<br>personal','','cui');t(21,134,16,'desde $120','f');linea(p,158,80,36,'CBD','desde $450','tinta');linea(p,264,236,30,'Tinturas','desde $350','tin');linea(p,164,436,32,'Aromaterapia','4 por $180 cada uno' if 0 else '$180','aro');linea(p,20,640,38,'Microdosis','desde $190','mic')
    p.boton(20,756,'Ver los 28 productos','var(--tinta)',z=18,w=350)
    t(18,870,70,'Microdosis','n',c='mic',et='h2');t(22,946,17,'Trece fórmulas en gotero de 30 ml.<br>De $190 a $230.');p.boton(20,1862,'Ver las 13','var(--mic)',z=18,w=136);nombres(p,M_M,19);p.dy=250
    t(16,1856,55,'Aromaterapia','n',c='aro',et='h2')
    for i,n in enumerate(('Canela','Lavanda','Menta','Romero')): t(236,1992+i*122,30,n,'n',c='aro');t(238,2024+i*122,17,'$180','f')
    t(14,2520,150,'CBD','n',et='h2');t(22,2660,17,'Cannabidiol<br>Full Spectrum');t(22,2730,32,'100 mg','n');t(22,2764,32,'$450','n');t(22,2826,32,'1000 mg','n');t(22,2860,32,'$950','n');p.boton(22,2920,'Ver CBD','var(--tinta)',z=18)
    t(130,3130,46,'Cuidado personal','n',c='cui',et='h2',w=250);t(132,3226,17,'Ungüento, desodorantes, crema y lubricante. De $120 a $280.',w=230);p.boton(132,3318,'Ver los 5','var(--cui)',z=18)
    t(150,3566,54,'Tinturas','n',c='tin',et='h2');t(196,3626,17,'Cuatro fórmulas de 13+1.<br>$350 y $380.',w=180);p.boton(196,3710,'Ver tinturas','var(--tin)',z=18)
    t(20,4210,50,'¿Qué buscas?','n',et='h2');t(22,4270,16,'Cada gota es un producto, del color de su línea.')
    for n,x,y,z in OM: t(x,y,z,n,'n')
    t(20,4950,46,'Cómo leer<br>el frasco','n',et='h2')
    for x,y,a,d in ((40,5390,'Qué es','Suplemento alimenticio. No es un medicamento.'),(220,5390,'De qué línea','Microdosis: se toma en gotitas.'),(40,5510,'Cuál es','El nombre, al centro.'),(220,5510,'Cuánto trae','30 ml netos.')): t(x,y,23,a,'n',c='mic');t(x,y+26,16,d,w=158,st='line-height:1.25;')
    t(76,5612,30,'Cómo llega tu pedido','n',et='h2')
    for i,(a,d) in enumerate((('Pagas','Tarjeta, Google Pay o PayPal.'),('Se prepara','Te avisamos por correo.'),('Sale','Recibes tu guía. Desde $1,500, envío gratis.'),('Lo rastreas','Con tu número de pedido.'))): t(76,5664+i*62,24,a,'n');t(76,5689+i*62,16,d,w=310)
    t(20,5968,26,'Zapopan, Jalisco','n',c='papel');t(20,6004,17,'<u>WhatsApp 33 1616 0675</u>','f',c='papel');t(20,6036,16,'<u>Envíos</u> &nbsp; <u>Privacidad</u> &nbsp; <u>Términos</u>',c='papel')
    t(20,6078,16,'Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa.',c='papel',w=350);return p
def pinta_bm(h):
    c=h.contra
    c('cui','bug1',-24,20,420,128,1.1,(0,1),anc=(.03,.96));c('cbd','can1',250,330,280,8,1.15);c('tin','hel2',430,420,440,-52,1.05,(0,3));c('aro','lav1',84,650,510,8,1.15,frente=1);c('mic','magu',290,850,330,-6,1.1,(0,2));c('tin','hel1',268,366,136,-32,.95)
    h.frasco('desodorante-de-coco-roll-on-60g',104,222,96,-9);h.frasco('cannabidiol-full-spectrum-100mg',266,170,140,6);h.frasco('antioxidante-13-1',350,170,130,-8);h.frasco('aromazen-lavanda-cbd',62,520,200,-6);h.delante();h.frasco('microdosis-relax',300,612,270,5)
    tallo_(h,[(376,820),(385,1000),(385,1940),(340,2010),(14,2040),(120,2076),(377,2084),(378,2730),(385,3310),(384,3650),(380,3770),(378,4430),(376,5150),(384,5750),(300,5838),(80,5840),(36,5930),(36,6130)],['mic','mic','aro','aro','cbd','cui','tin','tin','mic','mic'],2.6)
    for i,(n,x,y,w,a,g) in enumerate(M_M): rt(h,n,x+w/2,y+a/2,w,a,g,i,3)
    h=Baja(h,250);c=h.contra
    c('aro','lav2',120,2480,566,2,1.15,frente=1)
    for i,(sl,a,g) in enumerate((('aromazen-canela-cbd',190,78),('aromazen-lavanda-cbd',186,-84),('aromazen-menta-cbd',190,82),('aromazen-romero-cbd',186,-76))): h.frasco(sl,118,2022+i*122,a,g)
    h.tapa('can2',290,3010,430,-6,(0,4));h.pig('cbd',h.pol([(196,2650),(450,2640),(450,3080),(204,3090)]),.95,'mojado',7,g=88,charco=.8,amp=.4);h.nuevo();h.frasco('cannabidiol-full-spectrum-1000mg',256,2800,270,-5);h.frasco('cannabidiol-full-spectrum-100mg',336,2930,240,7)
    c('cui','bug2',56,3470,370,-8,1.15);h.frasco('unguento-analgesico-cbd',66,3290,108,0)
    c('tin','pla1',60,4180,700,30,1.05);h.frasco('revitalizador-13-1',84,3830,600,-6);h.prensada('hel2',200,4170,340,16,10,'#0f2426')
    gotas(h)
    q=Lam(350,310,h.S,77);q.pig('mic',q.rec(-99,-99,500,500),.5,'mojado',1,g=8,charco=.7);q.frasco('microdosis-relax',175,60,500,0);h.retazo(q,195,5212,-2,[(4,0),(348,5),(345,309),(0,304)],5)
    for x,y in((26,5404),(206,5404),(26,5524),(206,5524)): h.gota('mic',x,y,6,1.1,int(x+y))
    for i,d in enumerate((.3,.55,.85,1.25)): h.gota('mic',36,5686+i*62,17,d,50+i)
    h.tapa('lav2',420,6250,420,-40,(0,3));h.pig('aro',h.pol([(-60,5930),(450,5920),(450,6300),(-60,6300)]),1.25,'mojado',15,g=2,charco=.7,amp=.4);h.nuevo()
if __name__=='__main__':
    a=sys.argv[1:] or ['e','m']
    if 'e' in a: escritorio_b().hazlo(pinta_b)
    if 'm' in a: celular_b().hazlo(pinta_bm,55)
