# Línea Microdosis, Producto (Relax), Bolsa, Datos y Pago. python pc.py li_e li_m pr_e pr_m bo_e bo_m bo_0 bo_1 bo_8 pg_e pg_m da_m
from pag import *
import json as J
D=J.load(open('../../web/src/demo/catalogo.json',encoding='utf-8'));D=D if isinstance(D,list) else D['productos'];CAT={q['slug']:q for q in D}
def corto(sl): return CAT[sl]['nombre'].replace('Microdosis ','')
def pes(v): return f'${v:,}'
def prec(sl): return CAT[sl]['precioCentavos']//100
LEY='Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa.'
MED='Consulta a tu médico si estás embarazada, en lactancia o tomas medicamentos.'
def rt(h,sl,x,y,w,a,g,i,al=5,esc=1.,fr=None):
    q=Lam(w,a,h.S,240+i);r=J.loads(J.dumps(R[sl]));
    for p_ in r['partes']: p_[3]*=esc
    imprime(q,r,w,a,sem=i+1,slug=sl,frasco=fr);h.retazo(q,x+w/2,y+a/2,g,[(3,0),(w-1,4),(w-4,a-1),(0,a-5)],al)
def pie(p,y,c='papel'):
    t=p.t
    if p.W>700:
        t(60,y,34,'Zapopan, Jalisco','n',c=c);t(60,y+46,18,'<u>Puntos de venta y bazares</u><br><u>Quiénes somos</u>',c=c,st='line-height:1.7;');t(405,y,24,'<u>WhatsApp 33 1616 0675</u>','f',c=c);t(405,y+46,18,'<u>sumar.natural@gmail.com</u><br><u>Instagram @sumar.herbal</u>',c=c,st='line-height:1.7;');t(750,y+4,18,'<u>Envíos y devoluciones</u><br><u>Aviso de privacidad</u><br><u>Términos y condiciones</u>',c=c,st='line-height:1.7;');t(1050,y+4,17,LEY,c=c,w=330)
    else: t(20,y,26,'Zapopan, Jalisco','n',c=c);t(20,y+36,17,'<u>WhatsApp 33 1616 0675</u>','f',c=c);t(20,y+68,16,'<u>Envíos</u> &nbsp; <u>Privacidad</u> &nbsp; <u>Términos</u>',c=c);t(20,y+110,16,LEY,c=c,w=350)
# ------------------------------------------------------------------ Línea
FIL=[('Todas',13),('Digestión',4),('Circulación',2),('Defensas',2),('Descanso y calma',1),('Equilibrio metabólico',1),('Articulaciones',1),('Bienestar femenino',1),('Vitalidad',1)]
ME=[('microdosis-relax',60,800,560,620,0,66,.96),('microdosis-hipertension',690,780,330,430,-1.4,38,1),('microdosis-diabetes',1076,846,300,300,1.8,38,1),('microdosis-colitis',1060,1270,330,390,-1.2,38,1),('microdosis-gastritis',700,1330,290,270,1.4,38,1),('propoleo-natural',60,1590,580,270,.8,50,1.5),('calculos-biliares',700,1730,270,420,-1,38,1),('varices-circulacion',1040,1790,350,340,1.2,38,1),('vias-respiratorias',60,2020,270,420,-1.6,38,1),('depuracion-de-higado',390,2010,260,330,1.5,38,1),('revitasex',720,2290,780,470,0,66,1),('microdosis-artritis',60,2580,300,390,1,38,1),('ciclo-menstrual',420,2490,260,330,-1.2,38,1)]
MM=[('microdosis-relax',0,640,390,420,0,46,.96),('microdosis-hipertension',20,1166,165,230,-1.4,25,1),('microdosis-diabetes',206,1186,164,170,1.8,25,1),('microdosis-colitis',20,1490,222,240,-1.2,28,1),('microdosis-gastritis',158,1766,212,200,1.2,28,1),('propoleo-natural',0,2000,390,180,0,40,1.6),('calculos-biliares',20,2280,165,256,-1,25,1),('varices-circulacion',206,2300,164,170,1.4,25,1),('revitasex',0,2640,390,270,0,46,1),('depuracion-de-higado',20,3020,206,250,1.4,28,1),('vias-respiratorias',190,3296,180,266,-1.4,28,1),('microdosis-artritis',20,3596,165,220,1,25,1),('ciclo-menstrual',206,3616,164,186,-1.4,25,1)]
LADO={'microdosis-colitis':(256,1570),'microdosis-gastritis':(20,1830),'depuracion-de-higado':(240,3100),'vias-respiratorias':(20,3390)}
def li_e():
    p=Pag('li_e',1440,3560,1,31);t=p.t;p.cab()
    t(44,104,262,'Microdosis','n',et='h1',c='papel',st='letter-spacing:-.05em;');t(60,372,22,'Trece fórmulas en gotero de 30 ml. De $190 a $230.','f',c='papel')
    x=60
    for n,k in FIL:
        w=ANC[n];c='papel' if k>1 else 'tinta';t(x+14,520,19,n,'f',c=c,w=w-20,st='line-height:1.12;');t(x+14,576,44,str(k),'n',c=c);x+=w
    p.crudo('<label class="campo" style="left:60px;top:676px;width:420px"><span>Buscar en Microdosis</span><i></i></label>');t(1000,690,19,'<u>Objetivo, precio y orden</u>','f')
    for sl,x,y,w,a,g,z,e in ME: t(x+4,y+a+16,z,corto(sl).replace('Hígado','Hígado'),'n',et='h3',w=min(w+30,1420-x),st='line-height:.95;');l=1 if len(corto(sl))*z*.44<w+30 else 2;t(x+6,y+a+18+z*.95*l,21,f'{pes(prec(sl))} &nbsp; <span style="font-weight:500">{CAT[sl]["objetivo"]}</span>','f')
    t(720,2960,54,'¿No sabes cuál?','n',et='h2');t(722,3022,21,'Cuéntanos por WhatsApp y te ayudamos a escoger.',w=400);p.boton(1140,2976,'Escribir por WhatsApp','var(--mic)')
    t(60,3190,30,'Otras líneas','n');[t(xx,3180,z,n,'n',c=c) for xx,z,n,c in((300,44,'Tinturas','tin'),(520,44,'CBD','tinta'),(660,44,'Aromaterapia','aro'),(960,44,'Cuidado personal','cui'))]
    pie(p,3330);return p
ANC={'Todas':190,'Digestión':172,'Circulación':150,'Defensas':138,'Descanso y calma':142,'Equilibrio metabólico':142,'Articulaciones':142,'Bienestar femenino':132,'Vitalidad':112}
def tira(h,x,y,a,col,rot=92,W=None,pl='hiju'):
    h.L[:]=1;h.tapa('rom1',x+30,y+a*.86,(W or 1360)*1.0,90.4,(0,3),.9)
    for i,(n,k) in enumerate(FIL):
        w=ANC[n] if h.W/h.S>700 else ANM[i];h.pig(tono(col,.0),h.rec(x,y+(i%2)*4,x+w+.8,y+a+(i%3)*3),{13:1.75,4:1.2,2:.84,1:.24}[k],'corte',60+i,g=90,charco=0,cerda=.1);x+=w
def pli_e(h):
    h.tapa('magu',1120,560,520,-14,(0,12));h.tapa('pen1',420,560,1000,62,(0,10));h.tapa('pen2',40,-60,620,168,(4,14))
    h.pig('mic',h.pol([(-120,-120),(1560,-120),(1560,452),(-120,470)]),1.18,'mojado',1,g=4,charco=.9);h.nuevo();h.prensada('pen3',770,470,500,24,12,'#3a1410');h.delante()
    tira(h,60,508,126,'mic')
    for i,(sl,x,y,w,a,g,z,e) in enumerate(ME):
        if i in(0,): h.L[:]=1;r=J.loads(J.dumps(R[sl]));r['frasco']=[.5,.60,.72,4];imprime(h,r,w,a,x,y,3,sl)
        else: rt(h,sl,x,y,w,a,g,i,5,e,[.36,.62,.72,-7] if sl=='revitasex' else None)
    h.prensada('hiju',1030,1640,200,18,7,'#3a1410');h.delante()
    h.nuevo();h.tapa('magu',1000,3620,360,0,(0,9));h.pig('mic',h.pol([(-120,3282),(700,3270),(1600,3290),(1600,3700),(-120,3700)]),1.25,'mojado',9,g=2,charco=.7,amp=.6);h.nuevo()
ANM=[96,92,92,86,112,112,118,110,92]
def li_m():
    p=Pag('li_m',390,4440,2,32);t=p.t;p.cab()
    t(13,76,73,'Microdosis','n',et='h1',c='papel',st='letter-spacing:-.05em;');t(18,318,18,'Trece fórmulas en gotero de 30 ml. De $190 a $230.','f',c='papel',w=250)
    x=20
    for (n,k),w in zip(FIL,ANM):
        if x<320: c='papel' if k>1 else 'tinta';t(x+10,418,16,n,'f',c=c,st='line-height:1.1;');t(x+10,446,38,str(k),'n',c=c);x+=w
    p.crudo('<label class="campo" style="left:20px;top:524px;width:350px"><span>Buscar en Microdosis</span><i></i></label>');t(20,614,17,'<u>Objetivo, precio y orden</u>','f')
    for sl,x,y,w,a,g,z,e in MM:
        X,Y=LADO.get(sl,(x+(20 if x==0 else 2),y+a+(8 if x==0 else 12)));n=corto(sl).replace(' / ',' /<br>').replace(' de ','<br>de ') if sl in LADO or w<200 else corto(sl)
        if sl in LADO: n=n.replace('Vías ','Vías<br>')
        elif w<200: n=n.replace('Ciclo ','Ciclo<br>').replace('Cálculos ','Cálculos<br>')
        l=n.count('<br>')+1;t(X,Y,(25 if sl in LADO and len(n)>12 else z),n,'n',et='h3',st='line-height:.96;');o=CAT[sl]['objetivo'];t(X+1,Y+z*.96*l+5,17,f'{pes(prec(sl))}<br><span style="font-weight:500;font-size:16px">{o.replace(" ","<br>",1) if sl in LADO or len(o)>17 else o}</span>','f',st='line-height:1.25;')
    t(20,3960,34,'¿No sabes cuál?','n',et='h2');t(20,3998,17,'Cuéntanos por WhatsApp y te ayudamos a escoger.',w=340);p.boton(20,4056,'Escribir por WhatsApp','var(--mic)',z=18,w=350);pie(p,4200);return p
def pli_m(h):
    h.tapa('magu',300,410,290,-10,(0,6));h.tapa('pen1',60,400,360,38,(0,6))
    h.pig('mic',h.pol([(-60,-60),(450,-60),(450,374),(-60,388)]),1.18,'mojado',1,g=4,charco=.9,amp=.4);h.nuevo();h.prensada('pen3',226,300,280,24,7,'#3a1410');h.delante()
    tira(h,20,408,84,'mic',W=520)
    for i,(sl,x,y,w,a,g,z,e) in enumerate(MM):
        if i==0: h.L[:]=1;r=J.loads(J.dumps(R[sl]));r['frasco']=[.5,.60,.72,4];imprime(h,r,w,a,x,y,3,sl)
        else: rt(h,sl,x,y,w,a,g,i,3,e,[.3,.62,.74,-7] if sl=='revitasex' else None)
    h.nuevo();h.tapa('magu',300,4480,230,0,(0,6));h.pig('mic',h.pol([(-60,4160),(450,4150),(450,4500),(-60,4500)]),1.25,'mojado',9,g=2,charco=.7,amp=.4);h.nuevo()
# ------------------------------------------------------------------ Producto
def giro(p,x,y,w,caja,lab,man):
    p.t(lab[0]+(0 if p.W<700 else 46),lab[1]+(26 if p.W<700 else 12),19,'Gíralo','f',c='papel',st='opacity:0',et='span')
    X,Y,A,B=caja;f=f'f/giro_microdosis-relax_{1500 if p.W>700 else 900}.webp'
    p.crudo(f'''<div class="giro" role="group" aria-label="Frasco de Microdosis Relax. Gira con las flechas" data-slug="microdosis-relax" data-hoja="#8f2a33" style="left:{X}px;top:{Y}px;width:{A}px;height:{B}px"><img class="giro-foto" draggable="false" alt="Microdosis Relax, frasco ámbar de 30 ml con tapa blanca" src="{f}" style="left:{x-X}px;top:{y-Y}px;width:{w}px;height:{w*4/3}px"><button class="giro-abre" style="left:{lab[0]-X}px;top:{lab[1]-Y}px">Gíralo</button><div class="giro-mando" hidden style="left:{man[0]-X}px;top:{man[1]-Y}px"><button data-q="menos" aria-label="Alejar">{IC['menos']}</button><button data-q="mas" aria-label="Acercar">{IC['mas']}</button><button data-q="cierra">Cerrar</button></div></div><script type="module" src="giro/listo/giro.js"></script>''')
IC=dict(mas='<svg viewBox="0 0 24 24"><path d="M3.5 12.4 20.6 11.6M12.3 3.4 11.7 20.6"/></svg>',menos='<svg viewBox="0 0 24 24"><path d="M3.5 12.4 20.6 11.6"/></svg>',quita='<svg viewBox="0 0 24 24"><path d="M5 5.4 19 18.6M19.2 5 4.8 19"/></svg>')
def cuenta(p,x,y,n,c='papel',ch=0): a=44 if ch else 56;p.crudo(f'<div class="cuenta c-{c}" style="left:{x}px;top:{y}px;--a:{a}px"><button aria-label="Uno menos">{IC["menos"]}</button><b>{n}</b><button aria-label="Uno más">{IC["mas"]}</button></div>')
OTR=('microdosis-hipertension','microdosis-colitis','vias-respiratorias','revitasex','propoleo-natural','ciclo-menstrual')
def pr_e():
    p=Pag('pr_e',1440,3680,1,41,'');t=p.t;p.cab()
    t(60,128,18,'<u>Productos</u> / <u>Microdosis</u>',c='papel');t(56,168,64,'Microdosis','n',et='span',c='papel');t(44,226,290,'Relax','n',et='h1',c='papel',st='letter-spacing:-.05em;')
    t(62,520,22,CAT['microdosis-relax']['descripcion'],c='papel',w=420);t(58,636,84,'$200','n',c='papel');t(292,664,18,'En existencia','f',c='papel');cuenta(p,60,744,1);p.boton(262,744,'Agregar a la bolsa','var(--papel)','tinta',z=20);t(60,824,18,'<u>Pregunta por WhatsApp</u>',c='papel')
    giro(p,650,-70,800,(640,80,800,860),(690,780),(690,780))
    t(60,1010,84,'La etiqueta, de cerca','n',et='h2',w=470);t(64,1196,21,'Sumar. Suplemento alimenticio herbal. Relax, microdosis. Contenido neto: 30 ml.',w=360)
    t(820,1640,120,'10 gotitas antes de dormir.','n',et='h2',c='papel',w=560);t(60,1640,30,'Cómo se usa','n',c='papel')
    t(60,2290,84,'30 ml','n',et='h2');t(64,2380,21,'Contenido neto: lo que cabe en dos cucharadas soperas. La toma son 10 gotitas.',w=280)
    t(1000,2270,54,'Qué cuidar','n',et='h2');t(1002,2336,21,LEY,w=380);t(1002,2470,21,MED,w=380)
    t(60,2860,54,'Envío','n',et='h2');t(62,2924,22,'$150 a todo México. Gratis desde $1,500: con este frasco llevas $200.',w=340);t(62,3026,19,'Te avisamos por correo cuando se prepara y cuando sale, con tu guía.',w=330)
    t(520,2860,54,'Otras Microdosis','n',et='h2')
    for i,sl in enumerate(OTR): x,y=OX[i];t(x,y+264,23,corto(sl).replace('Ciclo ','Ciclo<br>').replace('Vías ','Vías<br>').replace('Propóleo ','Propóleo<br>'),'n',st='line-height:.95;');t(x,y+(316 if ' ' in corto(sl) else 292),19,pes(prec(sl)),'f')
    pie(p,3450);return p
OX=[(520,2950),(700,3010),(900,2940),(1080,3000),(1240,2930),(1180,3000)];OX=[(520,2946),(672,2976),(826,2940),(980,2972),(1130,2944),(1284,2970)]
def nota_(h,C): return h
def gotas10(h,P,r,col='papel'):
    for i,(x,y) in enumerate(P): h.tapa_gota(x,y,r)
def ppr_e(h):
    h.tapa('flor',1080,1010,1180,-6,(0,5));h.tapa('flor',640,1080,640,-34,(6,16))
    h.pig(tono('mic',.35,'cui'),h.rec(-200,-200,1700,928),1.16,'mojado',1,g=66,charco=.9,deg=(0,0,1440,900,1.12,.92));h.nuevo()
    # etiqueta de cerca: retazo enorme
    q=Lam(860,560,h.S,77);q.pig(tono('mic',.35,'cui'),q.rec(-99,-99,999,700),.42,'mojado',1,g=8,charco=.7);q.frasco('microdosis-relax',430,58,1190,0);h.retazo(q,990,1270,-1.6,[(8,0),(858,10),(850,558),(0,546)],9);h.prensada('flor',560,1660,520,-20,10,'#4a1420')
    # de día a noche, diez gotas que se revelan
    for i,(x,y) in enumerate(G10(1)): h.gotas_L(x,y,30)
    h.pig(tono('aro',.35,'neg'),h.pol([(-120,1590),(1600,1570),(1600,2190),(-120,2200)]),1.,'mojado',5,g=3,charco=.5,deg=(0,0,1200,0,.55,1.45));h.nuevo()
    # dos cucharadas
    h.tapa('cuch',600,2790,540,-8,(0,2));h.tapa('cuch',736,2800,540,8,(0,2));h.pig(tono('mic',.2,'cbd'),h.eli(676,2510,280,290,8),.95,'mojado',7,g=20,charco=.9,amp=.8);h.nuevo();h.frasco('microdosis-relax',430,2580,300,-9)
    for i,sl in enumerate(OTR): x,y=OX[i];rt(h,sl,x-4,y,176,250,(-3,2,-1.5,3,-2,1.6)[i],i,6)
    h.tapa('flor',1000,3740,460,0,(0,7));h.pig(tono('mic',.35,'cui'),h.pol([(-120,3400),(700,3385),(1600,3410),(1600,3820),(-120,3820)]),1.3,'mojado',9,g=2,charco=.7,amp=.6);h.nuevo()
def G10(e): return [(104+i*66,1772+290*math.sin(i/9*1.5)) for i in range(10)] if e else [(40+i*34.5,1952+120*math.sin(i/9*1.5)) for i in range(10)]
def pr_m():
    p=Pag('pr_m',390,4400,2,42);t=p.t;p.cab()
    t(18,72,26,'Microdosis','n',et='span',c='papel');t(12,92,112,'Relax','n',et='h1',c='papel',st='letter-spacing:-.05em;')
    giro(p,-28,136,446,(0,190,390,500),(20,592),(186,192))
    t(18,700,52,'$200','n',c='papel');t(160,722,16,'En existencia','f',c='papel');cuenta(p,18,764,1);p.boton(190,764,'Agregar','var(--papel)','tinta',z=19,w=182)
    t(20,880,19,CAT['microdosis-relax']['descripcion'],w=340);t(20,972,17,'<u>Pregunta por WhatsApp</u>','f')
    t(20,1050,46,'La etiqueta,<br>de cerca','n',et='h2');t(20,1470,18,'Sumar. Suplemento alimenticio herbal. Relax, microdosis. Contenido neto: 30 ml.',w=340)
    t(20,1640,22,'Cómo se usa','n',c='papel');t(18,1672,68,'10 gotitas antes de dormir.','n',et='h2',c='papel',w=350)
    t(20,2220,70,'30 ml','n',et='h2');t(22,2294,17,'Contenido neto: lo que cabe en dos cucharadas soperas. La toma son 10 gotitas.',w=200)
    t(20,2760,40,'Qué cuidar','n',et='h2');t(20,2808,18,LEY,w=340);t(20,2926,18,MED,w=340)
    t(20,3060,40,'Envío','n',et='h2');t(20,3108,18,'$150 a todo México. Gratis desde $1,500: con este frasco llevas $200.',w=340);t(20,3190,17,'Te avisamos por correo cuando se prepara y cuando sale, con tu guía.',w=340)
    t(20,3310,40,'Otras Microdosis','n',et='h2')
    for i,sl in enumerate(OTR[:4]): x,y=OM4[i];t(x,y+232,24,corto(sl).replace('Vías ','Vías<br>'),'n');t(x,y+(284 if 'vias' in sl else 260),17,pes(prec(sl)),'f')
    pie(p,4150);return p
OM4=[(24,3370),(206,3396),(20,3690),(204,3720)]
def ppr_m(h):
    h.tapa('flor',210,800,720,-4,(0,3));h.tapa('flor',60,860,420,-30,(4,10))
    h.pig(tono('mic',.35,'cui'),h.rec(-90,-90,480,852),1.16,'mojado',1,g=66,charco=.9,amp=.4,deg=(0,0,390,840,1.1,.94));h.nuevo()
    q=Lam(372,290,h.S,77);q.pig(tono('mic',.35,'cui'),q.rec(-99,-99,500,500),.42,'mojado',1,g=8,charco=.7);q.frasco('microdosis-relax',186,30,620,0);h.retazo(q,195,1300,-1.8,[(5,0),(371,6),(367,289),(0,283)],6)
    for x,y in G10(0): h.gotas_L(x,y,15)
    h.pig(tono('aro',.35,'neg'),h.pol([(-60,1600),(450,1590),(450,2160),(-60,2170)]),1.,'mojado',5,g=3,charco=.5,amp=.4,deg=(0,1600,0,2150,.9,1.5));h.nuevo()
    h.tapa('cuch',232,2690,318,-8,(0,1));h.tapa('cuch',300,2696,318,8,(0,1));h.pig(tono('mic',.2,'cbd'),h.eli(266,2540,122,172,4),.95,'mojado',7,g=20,charco=.9,amp=.35);h.nuevo();h.frasco('microdosis-relax',84,2560,210,-8)
    for i,sl in enumerate(OTR[:4]): x,y=OM4[i];rt(h,sl,x-4,y,166,220,(-2.4,1.8,1.6,-2)[i],i,4)
    h.tapa('flor',300,4460,330,0,(0,5));h.pig(tono('mic',.35,'cui'),h.pol([(-60,4110),(450,4100),(450,4460),(-60,4460)]),1.3,'mojado',9,g=2,charco=.7,amp=.4);h.nuevo()
# ------------------------------------------------------------------ Bolsa: cada producto deja su sombra en la misma hoja
CL={'Microdosis':'mic','Tinturas':'tin','CBD':'cbd','Aromaterapia':'aro','Cuidado personal':'cui'}
LIN3=[('microdosis-relax',2),('aromazen-lavanda-cbd',1),('cannabidiol-full-spectrum-100mg',1)]
LIN8=[('microdosis-relax',1),('microdosis-colitis',1),('antioxidante-13-1',1),('aromazen-menta-cbd',1),('cannabidiol-full-spectrum-100mg',1),('unguento-analgesico-cbd',1),('desodorante-de-coco-stick-40g',1),('propoleo-natural',1)]
PL={'mic':'magu','aro':'lav2','cbd':'can1','tin':'hel1','cui':'bug1'}
def hoja_pedido(h,L,x,y,W,H,rev=1.,sem=0,o=(60,2,60,2)):
    """la lámina del pedido: una franja de pigmento por producto, con su planta y la silueta del frasco; rev = cuánto se ha revelado"""
    n=len(L);filas=1 if n<=4 else 2;k=math.ceil(n/filas);h.L[:]=1;A=H/filas
    an=[1.25 if q>1 else 1. for _,q in L]
    for f in range(filas):
        g=L[f*k:(f+1)*k];s_=sum(an[f*k:(f+1)*k]);X=x
        for i,(sl,c) in enumerate(g):
            w=W*an[f*k+i]/s_;Y=y+f*A;co=CL[CAT[sl]['linea']];j=f*k+i;hf=min(A*.72,w*1.9);h.L[:]=1
            if sl!='unguento-analgesico-cbd': pass
            h.tapa(PL[co],X+w*(.2 if i%2 else .8),Y+A*1.02,A*.9,(-14,12,-8,16)[j%4],(0,A/60))
            for u in range(min(c,3)): h.huella(sl,X+w*(.5 if c==1 else .32+.36*u)-hf*.05,Y+A*.54-hf*.02,hf,(-7,5,-4,8)[(j+u)%4],hf/160)
            d=.55+.6*rev;l_=o[0] if i==0 else 14;r_=o[2] if i==len(g)-1 else 14;t_=o[1] if f==0 else 12;b_=o[3] if f==filas-1 else 12
            h.pig(co,h.pol([(X-l_,Y-t_),(X+w+r_,Y-t_),(X+w+r_,Y+A+b_),(X-l_,Y+A+b_)]),d,'mojado',sem+j,g=84,charco=.7,amp=.22 if h.W/h.S<700 else .42)
            for u in range(min(c,3)): h.frasco(sl,X+w*(.5 if c==1 else .32+.36*u)+hf*.03,Y+A*.54+hf*.02,hf,(-7,5,-4,8)[(j+u)%4])
            X+=w
    h.L[:]=1
def suma(L): return sum(prec(s)*q for s,q in L)
def renglon(p,sl,q,x,y,w,ch=0):
    t=p.t;v=prec(sl)*q;z=24 if ch else 32;t(x,y,z,CAT[sl]['nombre'].replace('Microdosis ','').replace(' Full Spectrum 100mg',' 100 mg').replace(' & CBD','').replace('Analgésico ','').replace(' de Coco (stick 40g)',' stick'),'n',et='h3');t(x+w-(74 if ch else 96),y-1,z,pes(v),'n',st=f'width:{74 if ch else 96}px;text-align:right;')
    cuenta(p,x-4,y+(30 if ch else 44),q,'tinta',1);t(x+150,y+(40 if ch else 54),17,'<u>Quitar</u>','f');(t(x+230,y+(41 if ch else 55),16,f'{pes(prec(sl))} cada uno') if q>1 else 0)
def regla(p,x,y,w,v,ch=0):
    """cuánto falta para el envío gratis: la franja se revela hasta donde vas"""
    p.t(x,y,21 if ch else 30,f'Te faltan {pes(1500-v)} para el envío gratis' if v<1500 else 'Tu envío es gratis','n',et='h3');p.t(x,y+(62 if ch else 78),16,f'{pes(v)}',k='f',c='tinta');p.t(x+w-62,y+(62 if ch else 78),16,'$1,500','f')
def pregla(h,x,y,w,v,ch=0):
    a=26 if ch else 34;Y=y+(32 if ch else 40);h.L[:]=1;h.tapa('hel1',x-4,Y+a/2,w*1.03,91,(0,1));h.pig(tono('tin',.0),h.rec(x,Y,x+w,Y+a),.20,'corte',71,charco=0,cerda=0);h.pig(tono('tin',.0),h.rec(x,Y,x+w*min(1,v/1500),Y+a),1.1,'corte',72,charco=0,cerda=.1);h.nuevo()
def bo_e():
    p=Pag('bo_e',1440,960,1,51);t=p.t;p.cab('tinta',4);v=suma(LIN3)
    t(880,112,92,'Tu bolsa','n',et='h1')
    for i,(s,q) in enumerate(LIN3): renglon(p,s,q,884,226+i*122,500)
    regla(p,884,606,500,v);t(884,742,20,'Subtotal<br>Envío',st='line-height:1.6;');t(1284,742,20,f'{pes(v)}<br>$150','f',st='width:100px;text-align:right;line-height:1.6;');t(884,826,54,f'{pes(v+150)}','n');p.boton(1100,818,'Ir a pagar','var(--tinta)',z=21,w=284,h=64);t(886,886,16,'Total con envío');return p
def pbo_e(h): hoja_pedido(h,LIN3,-30,112,850,900,.72,80,(60,0,0,60));pregla(h,884,606,500,suma(LIN3))
def bolsa_m(nom,L,H,hl):
    p=Pag(nom,390,H,2,52+len(L));t=p.t;n=sum(q for _,q in L);p.cab('tinta',n);v=suma(L);t(18,70,54,'Tu bolsa','n',et='h1');y=134+hl+26
    for i,(s,q) in enumerate(L): renglon(p,s,q,20,y+i*92,350,1)
    y+=len(L)*92+8;regla(p,20,y,350,v,1);e=0 if v>=1500 else 150;t(20,y+100,17,'Subtotal<br>Envío',st='line-height:1.5;');t(270,y+100,17,f'{pes(v)}<br>{pes(e) if e else "Gratis"}','f',st='width:100px;text-align:right;line-height:1.5;');t(20,y+166,40,pes(v+e),'n');t(22,y+204,16,'Total con envío');p.boton(170,y+160,'Ir a pagar','var(--tinta)',z=19,w=200,h=60);p.yr=y;p.L=L;p.hl=hl;return p
def pbolsa_m(p):
    def f(h): hoja_pedido(h,p.L,-20,142,430,p.hl-8,.72,80);pregla(h,20,p.yr,350,suma(p.L),1)
    return f
def bo_0():
    p=Pag('bo_0',390,844,2,58);t=p.t;p.cab('tinta',0);t(18,70,54,'Tu bolsa','n',et='h1');t(20,420,38,'Papel sin revelar','n',et='h2');t(20,468,18,'Lo que agregues deja aquí su sombra.',w=300);p.boton(20,540,'Ver los 28 productos','var(--tinta)',z=18,w=350);t(20,630,18,'<u>Digestión</u> &nbsp; <u>Descanso y calma</u> &nbsp; <u>Defensas</u><br><u>Energía</u> &nbsp; <u>Cuidado diario</u>','f',st='line-height:2.6;');return p
def pbo_0(h):
    h.L[:]=1
    for i,(s,x,y,a,g) in enumerate((('microdosis-relax',96,270,200,-7),('aromazen-lavanda-cbd',210,262,180,6),('cannabidiol-full-spectrum-100mg',312,276,206,-4))): h.huella(s,x,y,a,g,1.4,.9)
    h.pig(tono('cbd',.12,'tin'),h.rec(-60,146,450,392),.24,'mojado',1,g=3,charco=.5,amp=.4);h.nuevo()
# ------------------------------------------------------------------ Datos y pago: la misma hoja, más revelada en cada paso
def pasos(p,x,y,w,act,ch=0):
    for i,n in enumerate(('Datos','Envío','Pago')): p.t(x+i*w/3+(12 if ch else 18),y+(11 if ch else 14),18 if ch else 24,n,'f',c='papel' if i<=act else 'tinta',et='li')
def ppasos(h,x,y,w,a,act):
    h.L[:]=1;h.tapa('hel1',x-6,y+a/2,w*1.04,91,(0,1.5))
    for i in range(3): h.pig(tono('tin',.1,'aro'),h.rec(x+i*w/3,y+(i%2)*3,x+(i+1)*w/3+.8,y+a+(i%3)*2),(1.35 if i==act else .95) if i<=act else .2,'corte',90+i,g=90,charco=0,cerda=.1)
    h.nuevo()
def campo(p,x,y,w,et,val='',ay='',est=''): p.crudo(f'<label class="campo {est}" style="left:{x}px;top:{y}px;width:{w}px"><span>{et}</span><i>{val}</i>{f"<small>{ay}</small>" if ay else ""}</label>')
def resumen(p,x,y,w,ch=0):
    t=p.t;v=suma(LIN3)
    for i,(s,q) in enumerate(LIN3): t(x,y+i*30,17,f'{q} × {CAT[s]["nombre"]}');t(x+w-90,y+i*30,17,pes(prec(s)*q),'f',st='width:90px;text-align:right;')
    t(x,y+102,17,'Envío');t(x+w-90,y+102,17,'$150','f',st='width:90px;text-align:right;')
def pg_e():
    p=Pag('pg_e',1440,1060,1,61);t=p.t;p.cab('tinta',4);t(60,104,92,'Pago','n',et='h1');pasos(p,300,128,520,2)
    t(62,226,19,'Apartamos tus productos por 15 minutos.')
    t(60,290,32,'Google Pay, Apple Pay o tarjeta','n',et='h2');p.crudo('<div class="pago oscuro" style="left:60px;top:338px;width:370px">Google Pay</div><div class="pago oscuro" style="left:450px;top:338px;width:370px">Apple Pay</div>')
    campo(p,60,416,760,'Número de tarjeta','4242 4242 4242 4242','','bien');campo(p,60,510,370,'Vencimiento','08 / 29','','bien');campo(p,450,510,370,'Código de seguridad','','Tres números, atrás de la tarjeta.','foco')
    p.boton(60,640,'Falta el código de seguridad','#c9ccc8','tinta',z=20,w=760,h=64);t(60,718,17,'Nunca vemos ni guardamos los datos de tu tarjeta.')
    t(60,776,32,'PayPal','n',et='h2');p.crudo('<div class="pago azul" style="left:60px;top:824px;width:760px">PayPal</div>')
    t(60,920,24,'Qué pasa después','n',et='h2');[t(60+i*258,956,17,d,w=240) for i,d in enumerate(('Te llega la confirmación a tu correo.','Preparamos tu pedido y te avisamos.','Sale con guía, para que lo sigas.'))]
    resumen(p,900,840,480);t(898,986,46,'$1,180','n');t(1080,1000,17,'Total con envío');return p
def ppg_e(h): ppasos(h,300,122,520,62,2);hoja_pedido(h,LIN3,896,104,600,690,1.,80,(0,0,60,0))
def pg_m():
    p=Pag('pg_m',390,1460,2,62);t=p.t;p.cab('tinta',4);t(18,256,54,'Pago','n',et='h1');pasos(p,20,326,350,2,1);t(20,390,17,'Apartamos tus productos por 15 minutos.')
    t(20,441,23,'Google Pay, Apple Pay o tarjeta','n',et='h2');p.crudo('<div class="pago oscuro" style="left:20px;top:480px;width:168px">Google Pay</div><div class="pago oscuro" style="left:202px;top:480px;width:168px">Apple Pay</div>')
    campo(p,20,556,350,'Número de tarjeta','4242 4242 4242 4242','','bien');campo(p,20,648,168,'Vencimiento','08 / 29','','bien');campo(p,202,648,168,'Código','','Tres números, atrás.','foco')
    p.boton(20,772,'Falta el código de seguridad','#c9ccc8','tinta',z=18,w=350,h=60);t(20,844,16,'Nunca vemos ni guardamos los datos de tu tarjeta.',w=340)
    t(20,906,25,'PayPal','n',et='h2');p.crudo('<div class="pago azul" style="left:20px;top:944px;width:350px">PayPal</div>')
    resumen(p,20,1030,350,1);t(20,1176,44,'$1,180','n');t(170,1192,16,'Total con envío');t(20,1250,25,'Qué pasa después','n',et='h2');t(20,1286,17,'Te llega la confirmación a tu correo.<br>Preparamos tu pedido y te avisamos.<br>Sale con guía, para que lo sigas.',st='line-height:1.7;');return p
def ppg_m(h): hoja_pedido(h,LIN3,-20,58,430,176,1.,80);ppasos(h,20,322,350,46,2)
def da_m():                                            # el pedido baja por la orilla: una sola tira, todavía sin revelar del todo
    p=Pag('da_m',390,1000,2,63);t=p.t;p.cab('tinta',4);t(96,92,58,'Datos','n',et='h1');pasos(p,98,176,276,0,1);t(98,244,17,'Puedes comprar sin cuenta. Te mandamos la confirmación a tu correo.',w=276);t(98,324,17,'<u>¿Ya tienes cuenta? Entra</u>','f')
    campo(p,98,380,276,'Nombre completo','Ana López','','bien');campo(p,98,482,276,'Correo','ana@correo','Le falta el final, como .com','mal');campo(p,98,614,276,'Teléfono (10 dígitos)','','Solo para avisarte de tu entrega.','foco');p.boton(98,752,'Continuar al envío','var(--tinta)',z=19,w=276,h=60);t(98,842,17,'4 productos, $1,180 con envío','f');return p
def pda_m(h):
    for j,(sl,c) in enumerate(LIN3):
        co=CL[CAT[sl]['linea']];y=(70,430,710)[j];A=(372,292,330)[j];h.L[:]=1;h.tapa(PL[co],70,y+A,A*.8,(-10,8,-6)[j],(0,2.5))
        P=[(36,y+A*(.5 if c==1 else .29+.43*u),(-6,5,-4)[(j+u)%3]) for u in range(c)]
        for X,Y,g in P: h.huella(sl,X-5,Y-3,150,g,1)
        h.pig(co,h.pol([(-60,y-14),(78,y-10),(74,y+A+6),(-60,y+A+12)]),.8,'mojado',80+j,g=2,charco=.7,amp=.2)
        for X,Y,g in P: h.frasco(sl,X+1,Y+3,150,g)
    h.L[:]=1;ppasos(h,98,172,276,46,0)
T={'li_e':(li_e,pli_e,68),'li_m':(li_m,pli_m,58),'pr_e':(pr_e,ppr_e,68),'pr_m':(pr_m,ppr_m,58),'bo_e':(bo_e,pbo_e,72),'pg_e':(pg_e,ppg_e,72),'pg_m':(pg_m,ppg_m,62),'da_m':(da_m,pda_m,62),'bo_0':(bo_0,pbo_0,62)}
if __name__=='__main__':
    for a in sys.argv[1:]:
        if a in T: f,g,q=T[a];f().hazlo(g,q)
        else: p=bolsa_m(a,*{'bo_m':(LIN3,1000,300),'bo_1':(LIN3[1:2],844,300),'bo_8':(LIN8,1560,420)}[a]);p.hazlo(pbolsa_m(p),62)
