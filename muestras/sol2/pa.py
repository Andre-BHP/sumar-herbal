# Portada A, «Una sola hoja»: los cinco pigmentos se encuentran en una lámina continua y todo aparece por lo que tapó la luz.
from pag import *
OBJ=[('Digestión',5),('Descanso y calma',5),('Defensas',3),('Energía',3),('Cuidado diario',3),('Circulación',2),('Articulaciones',2),('Vitalidad',2),('Equilibrio metabólico',1),('Bienestar femenino',1),('Bienestar general',1)]
def linea(p,x,y,z,n,d,c='papel',w=None): p.t(x,y,z,n,'n',c=c,et='h2',w=w);p.t(x+2,y+z*.98,19 if p.W>700 else 16,d,'f',c=c,w=w)
def escritorio():
    p=Pag('pa_e',1440,6460,1,11);t=p.t;p.cab()
    t(52,96,186,'Herbolaria','n',et='h1',calma=1);p.t_[-1]=p.t_[-1].replace('c-tinta','c-papel').replace('data-c="tinta"','data-c="papel"')
    t(704,284,106,'de Zapopan','n',c='papel')
    linea(p,356,340,44,'Aromaterapia','4 productos, $180',w=270);p.boton(356,452,'Ver los 28 productos','var(--papel)','tinta');t(358,522,18,'De $120 a $950.<br>Envío gratis desde $1,500.',c='papel',w=230)
    linea(p,1040,108,50,'Cuidado<br>personal','',c='papel');t(1042,208,19,'5 productos,<br>desde $120','f',c='papel')
    linea(p,1092,468,78,'CBD','2 productos,<br>desde $450',c='noche');linea(p,880,652,56,'Microdosis','13 productos, desde $190');linea(p,1010,800,56,'Tinturas','4 productos, desde $350')
    # Aromaterapia, alta y angosta
    t(556,1062,130,'Aroma&shy;terapia','n',c='aro',w=560,et='h2',st='hyphens:manual;');t(562,1334,19,'Roll-on de 5 ml para llevar en la bolsa. $180 cada uno.','',w=300)
    for i,n in enumerate(('Canela','Lavanda','Menta','Romero')): t(562,1404+i*48,30,f'<u>{n}</u>','n',c='aro')
    # Microdosis, acostada
    t(566,1700,160,'Microdosis','n',c='papel',et='h2');t(990,1900,20,'Trece fórmulas en gotero de 30 ml.<br>De $190 a $230.','',c='papel',w=340);p.boton(990,1976,'Ver las 13','var(--papel)','tinta')
    # CBD, frasco de cerca
    t(60,2430,330,'CBD','n',c='noche',et='h2');t(72,2770,22,'Cannabidiol Full Spectrum en gotero.','',c='noche',w=330);t(72,2850,54,'100 mg<br>1000 mg','n',c='noche',st='line-height:1.12;');t(330,2850,54,'$450<br>$950','n',c='noche',st='line-height:1.12;');p.boton(72,2996,'Ver CBD','var(--tinta)','papel')
    # Cuidado personal, retazos
    t(60,3156,90,'Cuidado personal','n',c='cui',et='h2')
    for x,y,n,d in ((86,3680,'Desodorante roll-on','$130'),(398,3790,'Desodorante stick','$120'),(664,3680,'Crema corporal','$220'),(928,3800,'Ungüento CBD','$280'),(1190,3700,'Lubrisex','$160')): t(x,y,18,n,'f');t(x,y+23,30,d,'n')
    # Tinturas, casi vacía
    t(750,4146,158,'Tinturas','n',c='tin',et='h2');t(760,4310,20,'Cuatro fórmulas de 13+1.<br>$350 y $380.','',w=280);p.boton(760,4394,'Ver tinturas','var(--tin)','papel')
    # objetivos: una tira; más sol = más productos
    t(60,4660,76,'¿Qué buscas?','n',et='h2')
    for i,(n,k) in enumerate(OBJ): x,y,w,a=OX[i];c='papel' if k>1 else 'tinta';t(x+18,y+16,26 if k>2 else 21,n,'f',c=c,w=w-24,st='line-height:1.12;');t(x+18,y+a-(92 if k>2 else 66),84 if k>2 else 56,str(k),'n',c=c)
    # cómo leer el frasco
    t(60,5290,64,'Cómo leer el frasco','n',et='h2',w=330)
    for x,y,a,d in ((1010,5320,'Qué es','Suplemento alimenticio herbal. No es un medicamento.'),(1010,5452,'Cuál es','El nombre de la fórmula, al centro.'),(1010,5560,'De qué línea','Microdosis: se toma en gotitas.'),(1010,5668,'Cuánto trae','Contenido neto: 30 ml.')): t(x,y,26,a,'n',c='mic');t(x,y+30,18,d,'',w=330)
    # cómo llega
    t(60,5850,54,'Cómo llega tu pedido','n',c='papel',et='h2')
    for i,(a,d) in enumerate((('Pagas','Tarjeta, Google Pay o PayPal.'),('Se prepara','Te avisamos por correo.'),('Sale','Recibes tu guía.'),('Lo rastreas','Con tu número de pedido.'))): t(60+i*345,6090,30,a,'n',c='papel');t(60+i*345,6126,18,d,'',c='papel',w=250)
    t(840,5866,19,'Envío a todo México: $150. Desde $1,500, gratis.','f',c='papel',w=560)
    t(60,6230,34,'Zapopan, Jalisco','n',c='papel');t(60,6276,18,'<u>Puntos de venta y bazares</u><br><u>Quiénes somos</u>',c='papel',st='line-height:1.7;');t(405,6230,24,'<u>WhatsApp 33 1616 0675</u>','f',c='papel');t(405,6276,18,'<u>sumar.natural@gmail.com</u><br><u>Instagram @sumar.herbal</u>',c='papel',st='line-height:1.7;');t(750,6234,18,'<u>Envíos y devoluciones</u><br><u>Aviso de privacidad</u><br><u>Términos y condiciones</u>',c='papel',st='line-height:1.7;')
    t(1050,6234,17,'Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa.',c='papel',w=330);return p
OX=[];_x=60
for _n,_k in OBJ[:5]: _w={5:340,3:213.4}[_k];OX.append((_x,4760,_w,214));_x+=_w
_x=150
for _n,_k in OBJ[5:]: _w=205;OX.append((_x,4974,_w,166));_x+=_w
def pinta_e(h):
    # ---- primera vista
    h.tapa('lav2',10,1010,1700,62,(0,7));h.tapa('bug1',980,-60,740,150,(3,14),anc=(.03,.96));h.tapa('magu',800,1010,520,0,(0,9));h.tapa('can1',1240,800,430,14,(1,8));h.tapa('hel1',1400,1100,560,-52,(2,8))
    h.tapa('lav1',300,2080,1050,-5,(0,3));h.tapa('lav3',150,2060,900,7,(2,9));h.tapa('lav1',420,1500,420,16,(8,18))
    h.pig('aro',h.uni(h.pol([(-120,-120),(655,-120),(640,500),(520,1060),(-120,1060)]),h.pol([(-120,700),(520,900),(440,2060),(-120,2110)])),1.12,'mojado',1,g=86,charco=.9)
    h.pig('cui',h.pol([(612,-140),(1600,-140),(1600,470),(560,470)]),1.12,'mojado',2,g=4,charco=.8)
    h.pig('cbd',h.uni(h.pol([(976,400),(1600,390),(1600,640),(976,634)]),h.pol([(1236,520),(1600,520),(1600,782),(1258,782)])),.95,'mojado',3,g=20,charco=.6,amp=.8)
    h.pig('mic',h.uni(h.pol([(590,390),(985,410),(1010,1020),(500,1000)]),h.pol([(900,622),(1244,628),(1262,782),(900,790)])),1.05,'mojado',4,g=95,charco=.8,amp=.9)
    h.pig('tin',h.pol([(996,770),(1600,766),(1600,1010),(990,1030)]),1.1,'mojado',5,g=-6,charco=.7,amp=.8)
    h.nuevo()
    h.frasco('microdosis-relax',740,730,400,-5);h.frasco('cannabidiol-full-spectrum-100mg',1345,600,330,11);h.frasco('desodorante-de-coco-roll-on-60g',1330,230,250,-9);h.frasco('revitalizador-13-1',1350,892,250,72)
    h.frasco('aromazen-lavanda-cbd',150,770,1010,7);h.delante();h.prensada('lav3',420,1080,900,-32,16,'#221a30',b=(0,1));h.delante();h.prensada('bug2',820,480,210,-60,10,'#4a1428',anc=(.5,.5))
    for q,(x,y,a,g) in dict(zip(('aromazen-canela-cbd','aromazen-lavanda-cbd','aromazen-menta-cbd','aromazen-romero-cbd'),((250,1190,250,6),(140,1420,290,-8),(300,1650,270,12),(170,1870,240,-4)))).items(): h.frasco(q,x,y,a,g)
    # ---- Microdosis acostada
    h.tapa('pen2',420,2130,1250,76,(0,5));h.tapa('pen1',1560,1660,760,-82,(6,14))
    h.pig('mic',h.pol([(500,1630),(1600,1600),(1600,2090),(980,2110),(470,2150)]),1.05,'mojado',6,g=3,charco=.9);h.nuevo()
    h.frasco('microdosis-colitis',690,2000,330,82);h.frasco('propoleo-natural',905,2070,300,-74)
    h.frasco('vias-respiratorias',545,1900,240,20);h.prensada('pen3',1530,2150,600,-10,14,'#2c120e');h.delante()
    # ---- CBD de cerca
    h.tapa('can2',900,3060,760,-24,(0,8));h.pig('cbd',h.pol([(-120,2250),(1010,2200),(1600,2170),(1600,3010),(700,3110),(-120,3110)]),.92,'mojado',7,g=-3,charco=.9);h.nuevo();h.frasco('cannabidiol-full-spectrum-1000mg',1090,2760,1060,9);h.prensada('can1',1480,3080,560,-34,20,'#2b2410',b=(0,2))
    # ---- retazos
    for i,(sl,x,y,w,a,g,f) in enumerate((('desodorante-de-coco-roll-on-60g',200,3470,250,360,-4,0),('desodorante-de-coco-stick-40g',480,3580,260,370,3,1),('crema-corporal-humectante-250g',760,3470,280,380,-2,2),('unguento-analgesico-cbd',1040,3600,270,350,5,3),('lubrisex-natural',1270,3480,200,400,-6,4))):
        q=Lam(w,a,h.S,60+i);A=tono('cui',(.0,.25,.12,.2,.5)[f],('aro','aro','cbd','neg','mic')[f])
        if f in(0,3): q.tapa('bug2',w*.5,a*1.05,a*1.1,(-18,20)[f>0],(0,4));q.pig(A,q.rec(-99,-99,w+99,a+99),1.05,'mojado',1,g=70)
        elif f==1: q.contra(A,'bug1',10,a*.98,a*1.58,-14,1.2,anc=(.03,.96))
        elif f==2: q.tapa('bug1',20,a*.95,a*1.7,-20,(0,3),anc=(.03,.96));[q.pig(A,q.rec(0,a*k/4,w,a*(k+1)/4+.5),.3+.3*k,'corte',1,g=0) for k in range(4)]
        else: q.pig(A,q.eli(w*.5,a*.56,w*.62,a*.34),1.,'mojado',2,cerda=.1)
        q.frasco(sl,w*.52,a*(.55 if f!=3 else .52),a*(.74 if f!=3 else .44),(5,-6,4,0,8)[f]);h.retazo(q,x,y,g,[(5,0),(w-1,7),(w-6,a-2),(0,a-9)],6)
    # ---- Tinturas, casi vacía
    h.contra('tin','hel2',330,4640,860,-10,1.1,(0,0));h.frasco('antioxidante-13-1',560,4310,520,5)
    # ---- objetivos
    h.tapa('rom1',30,4880,1420,91,(0,4));h.tapa('lav2',1420,5080,1200,-86,(2,8))
    for i,(n,k) in enumerate(OBJ): x,y,w,a=OX[i];h.pig(tono('aro',.10,'cui'),h.rec(x,y+(i%2)*4,x+w+.8,y+a+(i%3)*4),{5:1.35,3:.98,2:.80,1:.13}[k],'corte',12,g=90,charco=.12)
    h.nuevo()
    # ---- la etiqueta de cerca
    h.pig('mic',h.eli(700,5510,350,240,0),.34,'lavado',14,amp=.6,cerda=0);h.frasco('microdosis-relax',690,5500,640,0);h.prensada('pen2',470,5820,520,8,12,'#3a1c16');[h.gota('mic',985,5336+i*(0,132,240,348)[1]*0+(0,132,240,348)[i],7,1.1,i) for i in range(4)]
    # ---- cómo llega, sobre la última lámina
    for i in range(4): h.tapa('hel1',240+i*345,6085,240,20,(0,2),(.42,.6,.8,1.)[i])
    h.pig(tono('tin',.0),h.pol([(-120,5800),(800,5785),(1600,5810),(1600,6700),(-120,6700)]),1.35,'mojado',15,g=2,charco=.6,amp=.7);h.nuevo()
def celular():
    p=Pag('pa_m',390,6480,2,12);t=p.t;p.cab()
    t(12,62,71,'Herbolaria','n',c='papel',et='h1');t(136,128,44,'de Zapopan','n',c='papel')
    linea(p,152,196,33,'Aromaterapia','desde $180');linea(p,212,288,28,'Cuidado<br>personal','');t(214,346,16,'desde $120','f',c='papel');linea(p,22,480,33,'Microdosis','desde $190');linea(p,232,498,40,'CBD','desde $450',c='noche');linea(p,214,640,32,'Tinturas','desde $350')
    p.boton(20,772,'Ver los 28 productos','var(--papel)','tinta',z=18,w=350)
    t(24,866,76,'Aroma&shy;terapia','n',c='papel',et='h2',w=280,st='hyphens:manual;')
    for i,n in enumerate(('Canela','Lavanda','Menta','Romero')): t(24,1040+i*50,28,f'<u>{n}</u>','n',c='papel')
    t(24,1252,17,'Roll-on de 5 ml.<br>$180 cada uno.','',c='papel',w=150)
    t(16,1500,70,'Microdosis','n',c='papel',et='h2',st='letter-spacing:-.055em;');t(22,1890,17,'Trece fórmulas en gotero de 30 ml.<br>De $190 a $230.',c='papel');p.boton(22,1954,'Ver las 13','var(--papel)','tinta',z=18)
    t(14,2082,160,'CBD','n',c='noche',et='h2');t(24,2756,36,'100 mg<br>1000 mg','n',c='noche',st='line-height:1.15;');t(210,2756,36,'$450<br>$950','n',c='noche',st='line-height:1.15;');p.boton(24,2852,'Ver CBD','var(--tinta)','papel',z=18)
    t(20,2972,56,'Cuidado personal','n',c='cui',et='h2',w=300)
    for x,y,n,d in ((22,3336,'Roll-on','$130'),(212,3400,'Stick','$120'),(22,3672,'Crema corporal','$220'),(218,3740,'Ungüento CBD','$280'),(152,4020,'Lubrisex','$160')): t(x,y,17,n,'f');t(x,y+20,28,d,'n')
    t(154,4200,54,'Tinturas','n',c='tin',et='h2');t(154,4268,17,'Cuatro fórmulas<br>de 13+1.<br>$350 y $380.');p.boton(154,4350,'Ver tinturas','var(--tin)','papel',z=18)
    t(20,4500,50,'¿Qué buscas?','n',et='h2')
    for i,(n,k) in enumerate(OBJ): c='papel' if k>1 else 'tinta';t(36,OY[i][0]+OY[i][1]/2-(16 if k>2 else 13),23 if k>2 else 18,n,'f',c=c);t(318,OY[i][0]+OY[i][1]/2-(24 if k>2 else 15),46 if k>2 else 28,str(k),'n',c=c)
    t(20,5186,46,'Cómo leer el frasco','n',et='h2',w=300)
    for x,y,a,d,w in ((226,5300,'Qué es','Suplemento alimenticio herbal. No es un medicamento.',154),(226,5446,'Cuál es','El nombre, al centro.',150),(226,5532,'De qué línea','Se toma en gotitas.',150),(226,5618,'Cuánto trae','30 ml netos.',150)): t(x,y,24,a,'n',c='mic');t(x,y+26,16,d,'',w=w,st='line-height:1.25;')
    t(20,5790,38,'Cómo llega<br>tu pedido','n',c='papel',et='h2')
    for i,(a,d) in enumerate((('Pagas','Tarjeta, Google Pay o PayPal.'),('Se prepara','Te avisamos por correo.'),('Sale','Recibes tu guía.'),('Lo rastreas','Con tu número de pedido.'))): t(122,5890+i*66,25,a,'n',c='papel');t(122,5916+i*66,16,d,'',c='papel',w=250)
    t(20,6164,16,'Envío a todo México: $150.<br>Desde $1,500, gratis.','f',c='papel');t(20,6226,26,'Zapopan, Jalisco','n',c='papel');t(20,6262,17,'<u>WhatsApp 33 1616 0675</u>','f',c='papel');t(20,6296,16,'<u>Envíos</u> &nbsp; <u>Privacidad</u> &nbsp; <u>Términos</u>',c='papel')
    t(20,6344,16,'Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa.',c='papel',w=350);return p
OY=[];_y=4570
for _,k in OBJ: _h={5:76,3:60,2:50,1:48}[k];OY.append((_y,_h));_y+=_h
def pinta_m(h):
    h.tapa('lav2',-10,800,900,33,(0,5));h.tapa('bug1',400,250,390,-190,(1,6),anc=(.03,.96));h.tapa('magu',110,800,250,0,(0,5));h.tapa('can1',330,660,240,10,(1,5));h.tapa('hel1',410,860,300,-46,(1,4))
    h.tapa('lav1',300,1500,700,-4,(0,3));h.tapa('lav3',210,1490,560,-16,(3,9))
    h.pig('aro',h.uni(h.pol([(-60,-60),(450,-60),(450,268),(-60,300)]),h.pol([(-60,200),(212,200),(180,462),(-60,474)])),1.12,'mojado',1,g=80,charco=.8,amp=.5)
    h.pig('cui',h.pol([(190,260),(450,240),(450,452),(180,460)]),1.12,'mojado',2,g=4,charco=.8,amp=.4)
    h.pig('mic',h.pol([(-60,430),(196,440),(212,780),(-60,790)]),1.05,'mojado',4,g=95,charco=.8,amp=.4)
    h.pig('cbd',h.pol([(186,430),(450,425),(450,624),(202,628)]),.95,'mojado',3,g=20,charco=.6,amp=.4)
    h.pig('tin',h.pol([(200,616),(450,614),(450,850),(180,840)]),1.1,'mojado',5,g=-6,charco=.7,amp=.4)
    h.pig('aro',h.pol([(-60,740),(450,800),(450,1440),(-60,1480)]),1.15,'mojado',8,g=88,charco=.9,amp=.5);h.nuevo()
    h.frasco('microdosis-relax',120,655,190,-5);h.frasco('cannabidiol-full-spectrum-100mg',334,560,160,10);h.frasco('desodorante-de-coco-roll-on-60g',346,392,112,-8);h.frasco('revitalizador-13-1',318,724,118,70)
    h.frasco('aromazen-lavanda-cbd',58,298,336,7);h.delante();h.prensada('lav3',180,470,330,-34,8,'#221a30');h.delante()
    for q,(x,y,a,g) in dict(zip(('aromazen-canela-cbd','aromazen-lavanda-cbd','aromazen-menta-cbd','aromazen-romero-cbd'),((330,950,150,8),(230,1110,170,-8),(340,1210,150,10),(236,1350,150,-3)))).items(): h.frasco(q,x,y,a,g)
    h.tapa('pen2',-50,1960,620,60,(0,4));h.tapa('pen1',430,1500,400,-70,(4,9));h.pig('mic',h.pol([(-60,1440),(450,1470),(450,2060),(-60,2030)]),1.05,'mojado',6,g=3,charco=.9,amp=.5);h.nuevo();h.frasco('microdosis-colitis',130,1700,215,82);h.frasco('propoleo-natural',270,1800,190,-74);h.frasco('vias-respiratorias',336,1660,150,14)
    h.tapa('can2',60,2820,460,-14,(0,6));h.pig('cbd',h.pol([(-60,2070),(450,2050),(450,2938),(-60,2950)]),.92,'mojado',7,g=-3,charco=.9,amp=.4);h.nuevo();h.frasco('cannabidiol-full-spectrum-1000mg',268,2490,520,9);h.prensada('can1',410,2760,250,-34,10,'#2b2410')
    for i,(sl,x,y,w,a,g,f) in enumerate((('desodorante-de-coco-roll-on-60g',100,3208,170,230,-4,0),('desodorante-de-coco-stick-40g',290,3270,168,230,3,1),('crema-corporal-humectante-250g',104,3544,176,226,-2,2),('unguento-analgesico-cbd',292,3604,166,226,4,3),('lubrisex-natural',230,3890,290,200,-3,4))):
        q=Lam(w,a,h.S,60+i);A=tono('cui',(.0,.25,.12,.2,.5)[f],('aro','aro','cbd','neg','mic')[f])
        if f in(0,3): q.tapa('bug2',w*.5,a*1.05,a*1.1,(-18,20)[f>0],(0,3));q.pig(A,q.rec(-99,-99,w+99,a+99),1.05,'mojado',1,g=70)
        elif f==1: q.contra(A,'bug1',10,a*.98,a*1.58,-14,1.2,anc=(.03,.96))
        elif f==2: q.tapa('bug1',20,a*.95,a*1.7,-20,(0,3),anc=(.03,.96));[q.pig(A,q.rec(0,a*k/4,w,a*(k+1)/4+.5),.3+.3*k,'corte',1,g=0) for k in range(4)]
        else: q.pig(A,q.eli(w*.5,a*.52,w*.42,a*.36),1.,'mojado',2,cerda=.1,amp=.5)
        q.frasco(sl,w*.52,a*.53,a*(.8 if f not in(3,4) else (.46 if f==3 else 1.2)),(5,-6,4,0,84)[f]);h.retazo(q,x,y,g,[(3,0),(w-1,4),(w-4,a-1),(0,a-5)],4)
    h.contra('tin','hel2',70,4520,410,-8,1.1);h.frasco('antioxidante-13-1',112,4330,150,0)
    h.tapa('rom1',210,5180,680,2,(0,4))
    for i,(n,k) in enumerate(OBJ): y,a=OY[i];h.pig(tono('aro',.10,'cui'),h.rec(20+(i%2)*3,y,370-(i%3)*2,y+a+.6),{5:1.35,3:.98,2:.80,1:.13}[k],'corte',12,g=0,charco=.12)
    h.nuevo();h.pig('mic',h.eli(90,5500,170,190),.3,'lavado',14,amp=.4,cerda=0);h.frasco('microdosis-relax',60,5510,470,0)
    for i in range(4): h.tapa('hel1',58,5960+i*66,84,14,(0,.5),(.45,.65,.85,1.)[i])
    h.pig(tono('tin',.0),h.pol([(-60,5765),(450,5750),(450,6600),(-60,6600)]),1.35,'mojado',15,g=2,charco=.6,amp=.4);h.nuevo()
if __name__=='__main__':
    a=sys.argv[1:] or ['e','m']
    if 'e' in a: escritorio().hazlo(pinta_e)
    if 'm' in a: celular().hazlo(pinta_m,55)
