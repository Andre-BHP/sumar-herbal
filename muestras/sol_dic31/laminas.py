# python laminas.py portada ...   Pinta el papel de cada lámina; lee dónde cae el texto de fondo/<lamina>.json
from sol import *
def abre(n,W,H,S,sem):
    h=Hoja(W,H,S,sem);h.quieta([t['r'] for t in json.load(open(f'fondo/{n}.json',encoding='utf-8')) if t['s']]+EX.get(n,[]));return h
EX=dict(portada=[(584,120,730,184),(580,386,682,466)],portada_m=[(224,346,290,382)])
def boton(h,x,y,w,a,sem,col='aro',tipo=0): h.mancha(col,(x,y,x+w,y+a),R(sem),1,(tipo,),sem,1.25)
R=lambda s:float(rg(s).normal()*.003)
def portada():
    h=abre('portada',1440,900,1,3)
    h.frasco('aromazen-lavanda-cbd',322,590,330,(-86,-30));h.frasco('cannabidiol-full-spectrum-100mg',752,462,286,(-62,-26));h.frasco('desodorante-de-coco-roll-on-60g',1336,466,262,(-88,-22));h.frasco('microdosis-relax',988,874,352,(-104,-24));h.frasco('revitalizador-13-1',1250,874,246,(-74,-20))
    h.mancha('aro',(24,92,516,612),.012,5,(0,6,3,8,2),11,1.12,('aroma',0,86,540),((452,600,26,4),(500,598,15,3)),True)
    h.mancha('cbd',(552,96,850,476),-.03,3,(4,10,0),12,.95,('cbd',524,118,372),(),True)
    h.mancha('cui',(884,94,1428,478),-.022,4,(2,10,7,0),13,1.08,('cuidado',876,96,560),((948,470,46,4),))
    h.mancha('mic',(566,514,1080,888),.018,4,(6,0,8,1),14,1.05,('micro',560,566,430))
    h.mancha('tin',(1108,506,1430,886),.02,3,(0,9,6),15,1.05,('tint',1040,520,420),(),True)
    boton(h,44,834,270,50,21);h.fin('fondo/portada.png')
def portada_m():
    h=abre('portada_m',390,844,2,4)
    h.frasco('microdosis-relax',128,336,172,(-52,-10));h.frasco('antioxidante-13-1',326,330,168,(-44,-10));h.frasco('desodorante-de-coco-roll-on-60g',166,558,168,(-72,-8));h.frasco('cannabidiol-full-spectrum-1000mg',334,554,176,(-46,-10));h.frasco('aromazen-lavanda-cbd',306,756,178,(-52,-10))
    h.mancha('mic',(4,106,200,338),.01,3,(0,6,8),31,1.05,('micro',-34,150,270));h.mancha('tin',(208,106,388,330),-.02,3,(8,1,6),32,1.05,('tint',190,150,230),(),True)
    h.mancha('cui',(4,344,204,562),-.015,3,(2,10,0),33,1.08,('cuidado',-6,410,250));h.mancha('cbd',(212,338,388,560),.02,2,(4,0),34,.95,('cbd',196,390,190),(),True)
    h.mancha('aro',(6,570,386,764),.006,3,(6,0,10),35,1.12,('aroma',324,560,232));boton(h,14,782,362,48,36);h.fin('fondo/portada_m.png')
def producto():
    h=abre('producto',1440,900,1,5);h.frasco('aromazen-romero-cbd',1096,826,660,(-196,-54))
    h.mancha('aro',(720,92,1410,872),.010,6,(0,6,8,2,1,4),41,1.12,('romero',716,50,760),((800,850,44,6),(1310,846,30,5)),True);boton(h,44,598,298,52,42);h.fin('fondo/producto.png')
def producto_m():
    h=abre('producto_m',390,1110,2,6);h.frasco('aromazen-romero-cbd',218,446,350,(-92,-22))
    h.mancha('aro',(8,62,382,458),.012,4,(0,3,6,1),51,1.12,('romero',0,34,376),(),True);boton(h,14,716,362,50,52);h.fin('fondo/producto_m.png')
def espera(h,x,y,hr,a,k,sem,tipo): h.mancha('tin',(x,y,x+hr*k,y+a),R(sem),1 if a<90 else 2,(tipo,6),sem,.30+.058*hr*.98)
def panel():
    h=abre('panel',1440,900,1,7);espera(h,150,240,20,112,16,61,8)
    for i,(hr,t) in enumerate(((17,0),(13,8),(9,6),(6,0))): espera(h,120,486+i*84,hr,50,16.5,62+i,t)
    for i,(s,a) in enumerate((('lubrisex-natural',200),('lubrisex-natural',200),('vias-respiratorias',196),('microdosis-colitis',196))): h.frasco(s,(1092,1138,1216,1326)[i],438,a)
    boton(h,514,378,262,50,71);h.fin('fondo/panel.png')
def panel_m():
    h=abre('panel_m',390,844,2,8);espera(h,136,204,20,36,11.4,81,8)
    for i,(hr,t) in enumerate(((17,0),(13,6),(9,0))): espera(h,96,541+i*96,hr,17,11.2,82+i,t)
    for i,(s,a) in enumerate((('lubrisex-natural',108),('lubrisex-natural',108),('vias-respiratorias',106),('microdosis-colitis',106))): h.frasco(s,(228,252,294,346)[i],438,a)
    boton(h,14,451,362,50,91);h.fin('fondo/panel_m.png')
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]();print(n,flush=True)
