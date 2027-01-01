# Cabeceras de las cinco líneas y de «Todos»: python lineas.py [mic tin cbd aro cui todos] [e|m] [claro|oscuro]
from web import *
LETRA[True]['noche']='#fbf7ee'
# nombre, lugar y tamaño: los mismos de web/src/sol/lineas.ts
def pagina(k,m):
    W=390 if m else 1440;H=ALTO[k][m];p=Pag('li_'+k,W,H,2 if m else 1,31+len(k));
    for x,y,z,t,c,w in TXT[k][m]: p.t(x,y,z,t,'n' if z>40 else 'f',c=c,w=w,calma=0 if z>40 else 1,st='letter-spacing:-.05em;' if z>40 else '')
    return p
ALTO=dict(mic=(470,392),tin=(760,452),cbd=(800,500),aro=(780,560),cui=(660,470),todos=(470,330))
TXT=dict(
 mic=([(44,104,262,'Microdosis','papel',None),(60,372,22,'Trece fórmulas en gotero de 30 ml. De $190 a $230.','papel',520)],[(13,76,73,'Microdosis','papel',None),(18,308,18,'Trece fórmulas en gotero de 30 ml. De $190 a $230.','papel',250)]),
 tin=([(40,410,300,'Tinturas','tin',None),(64,700,22,'Cuatro fórmulas de 13+1. $350 y $380.','tinta',600)],[(12,264,92,'Tinturas','tin',None),(18,366,18,'Cuatro fórmulas de 13+1. $350 y $380.','tinta',300)]),
 cbd=([(30,190,560,'CBD','noche',None),(1010,716,22,'Cannabidiol Full Spectrum en gotero. De $450 a $950.','noche',360)],[(12,130,168,'CBD','noche',None),(124,424,18,'Cannabidiol Full Spectrum en gotero. De $450 a $950.','noche',236)]),
 aro=([(44,130,204,'Aromaterapia','papel',None),(60,350,22,'Cuatro aromas en roll-on. $180 cada uno.','papel',420)],[(13,82,55,'Aromaterapia','papel',None),(18,150,18,'Cuatro aromas en roll-on. $180 cada uno.','papel',250)]),
 cui=([(560,130,212,'Cuidado<br>personal','cui',None),(576,560,22,'Ungüento, desodorantes, crema y lubricante. De $120 a $280.','tinta',420)],[(112,92,64,'Cuidado<br>personal','cui',None),(116,236,18,'Ungüento, desodorantes, crema y lubricante. De $120 a $280.','tinta',230)]),
 todos=([(44,150,230,'Productos','tinta',None),(60,392,22,'Elige una línea o busca lo que necesitas.','tinta',520)],[(12,84,80,'Productos','tinta',None),(18,184,18,'Elige una línea o busca lo que necesitas.','tinta',260)]))
def mic(h,m):
    if m: h.tapa('magu',318,430,200,-10,(0,6));h.tapa('pen1',40,420,150,30,(0,6));h.pig('mic',h.pol([(-60,-60),(450,-60),(450,366),(-60,380)]),1.18,'mojado',1,g=4,charco=.9,amp=.4);h.nuevo();h.prensada('pen3',226,300,280,24,7,'#3a1410');h.delante()
    else: h.tapa('magu',1180,640,330,-14,(0,8));h.tapa('pen1',640,520,170,58,(0,10));h.tapa('pen2',20,-90,300,160,(4,14));h.pig('mic',h.pol([(-120,-120),(1560,-120),(1560,446),(-120,462)]),1.18,'mojado',1,g=4,charco=.9);h.nuevo();h.prensada('pen3',770,470,500,24,12,'#3a1410');h.delante()
def tin(h,m):
    if m: h.contra('tin','hel1',352,-60,372,196,1.25,(0,2));h.contra('tin','hel2',70,-40,300,158,.55,(3,9),sem=3);h.prensada('hel2',330,470,190,24,8,'#123c3e');h.delante()
    else: h.contra('tin','hel1',1330,-160,1060,190,1.25,(0,4));h.contra('tin','hel1',900,-130,620,216,1.,(0,3),sem=4);h.contra('tin','hel2',330,-120,560,158,.55,(6,20),sem=3);h.prensada('hel2',1010,830,520,26,14,'#123c3e');h.delante()
def cbd(h,m):
    if m: h.tapa('can1',262,540,520,-8,(0,8));h.pig('cbd',h.pol([(96,-60),(450,-60),(450,488),(82,496)]),.7 if h.oscuro else 1.05,'corte',1,g=78,charco=.6,amp=.5);h.nuevo();h.prensada('can2',62,508,170,-14,7,'#4a3a08');h.delante()
    else: h.tapa('can1',1010,900,980,-10,(0,16));h.pig('cbd',h.pol([(470,-90),(1560,-90),(1560,770),(440,792)]),.7 if h.oscuro else 1.05,'corte',1,g=78,charco=.6);h.nuevo();h.prensada('can2',250,810,330,-16,12,'#4a3a08');h.delante()
def aro(h,m):
    if m: h.tapa('lav1',60,600,390,4,(0,3));h.tapa('lav2',190,620,360,-8,(1,6));h.tapa('lav3',290,600,400,7,(0,4));h.tapa('lav1',366,640,330,12,(4,10));h.pig('aro',h.rec(-60,-60,450,620),1.3,'mojado',1,g=3,charco=.5,deg=(0,0,0,520,1.25,.12));h.nuevo()
    else: h.tapa('lav1',300,850,440,5,(0,4));h.tapa('lav2',560,860,430,-9,(2,8));h.tapa('lav3',840,870,520,6,(0,5));h.tapa('lav1',1110,870,480,-5,(0,4));h.tapa('lav2',1350,850,460,9,(5,16));h.tapa('lav3',70,870,380,-12,(5,16));h.pig('aro',h.rec(-120,-120,1560,900),1.3,'mojado',1,g=3,charco=.5,deg=(0,0,0,730,1.25,.12));h.nuevo()
def cui(h,m):
    if m: h.contra('cui','bug2',30,490,440,-8,1.1,(0,2));h.prensada('bug1',392,478,150,-30,6,'#5a1430');h.delante()
    else: h.contra('cui','bug2',230,720,780,-8,1.1,(0,3));h.prensada('bug1',1440,690,300,-34,10,'#5a1430');h.delante()
def todos(h,m):
    L=[('mic','pen2',-9,1.1),('tin','hel2',5,1.05),('cbd','can2',-3,1.1),('aro','lav1',5,1.2),('cui','bug1',-6,1.)]
    for i,(c,n,g,d) in enumerate(L):
        if m: h.contra(c,n,(286,300,322,352,384)[i],342,(150,150,110,262,150)[i],g,d,(0,2),sem=i+1)
        else: h.contra(c,n,(1070,1130,1215,1318,1420)[i],486,(330,420,300,390,350)[i],g,d,(0,3),sem=i+1)
if __name__=='__main__':
    a=sys.argv[1:];K=[k for k in ALTO if k in a] or list(ALTO)
    for k in K:
        for m,l in((0,'e'),(1,'m')):
            if l not in a and ({'e','m'}&set(a)): continue
            for o,t in((False,'claro'),(True,'oscuro')):
                if t not in a and ({'claro','oscuro'}&set(a)): continue
                lamina(f'li-{k}_{l}',pagina(k,m),lambda h:globals()[k](h,m),58 if m else 64,o,None if m else 1.34)
