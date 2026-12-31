# Trece Microdosis, trece impresiones. Todo en datos: x va de 0 a 1 del ancho, lo demás en fracciones del alto. Un producto nuevo recibe la suya con auto().
from imp import *
import json,zlib
# parte: lista de [planta, x, y, alto, giro, [desenfoque base, punta], ancla, espejo]   forma: [tipo, ...]   modo: neg = tapó la luz; con = contraprueba
R={
'microdosis-relax':dict(modo='con',partes=[['flor',.50,1.10,1.12,-4,[0,0]]],tono=['mic',.35,'cui'],den=1.15,fondo=['lavado',.0,.62,1.,1.1,.20],frasco=[.57,.80,.56,76]),
'microdosis-hipertension':dict(modo='neg',partes=[['pen1',.08,1.18,1.72,33,[0,9]],['pen2',1.02,1.10,1.0,-20,[10,16]]],tono=['mic',0,None],den=1.,fondo=['sangre'],frasco=[.76,.66,.60,0]),
'microdosis-diabetes':dict(modo='neg',partes=[['semi',.50,.50,1.02,20,[0,2],[.5,.5]]],tono=['mic',.30,'cbd'],den=1.05,fondo=['charco',.47,.46,.40,.41],frasco=[.76,.70,.50,9]),
'microdosis-colitis':dict(modo='con',partes=[['cort',.40,.42,1.02,0,[0,0],[.5,.5]]],tono=['mic',.12,'neg'],den=1.1,fondo=None,frasco=[.72,.66,.62,-7]),
'microdosis-gastritis':dict(modo='neg',partes=[['punt',.62,1.02,1.0,0,[0,3]]],tono=['mic',0,None],den=1.25,fondo=['tira',5],frasco=[.24,.68,.56,0]),
'microdosis-artritis':dict(modo='neg',partes=[['raiz',.46,-.10,1.22,0,[0,3],[.5,0]]],tono=['mic',.38,'neg'],den=1.,fondo=['seco',90,.04,-.2,.96,.86],frasco=[.72,.70,.52,-12]),
'calculos-biliares':dict(modo='con',partes=[['pen3',.86,1.55,2.5,-24,[0,0]]],tono=['mic',.25,'neg'],den=1.35,fondo=None,frasco=[.27,.55,.66,0]),
'varices-circulacion':dict(modo='doble',partes=[['pen2',.30,1.08,1.08,10,[0,2]],['pen2',.46,1.08,1.08,22,[3,8]],['pen2',.62,1.08,1.08,34,[8,16]]],tono=['mic',.45,'aro'],den=.95,fondo=['charco',.52,.52,.50,.45],frasco=[.24,.70,.50,-5]),
'vias-respiratorias':dict(modo='neg',partes=[['quio',.44,1.06,1.10,2,[0,4]]],tono=['mic',.20,'cui'],den=.85,fondo=['bajada',1.35,.12],frasco=[.76,.76,.42,0]),
'depuracion-de-higado':dict(modo='con',partes=[['hiju',.42,.98,1.12,-9,[0,0]]],tono=['mic',.10,'cbd'],den=1.15,fondo=None,frasco=[.80,.30,.50,14]),
'ciclo-menstrual':dict(modo='neg',partes=[['rose',.02,.02,2.05,12,[0,6],[.5,.5]]],tono=['mic',.55,'cui'],den=1.05,fondo=['cuarto',.0,.0,1.0],frasco=[.70,.68,.56,0]),
'revitasex':dict(modo='neg',partes=[['magu',.50,1.16,1.06,0,[0,12]]],tono=['mic',.22,'neg'],den=1.45,fondo=['seco',0,-.2,.14,1.2,.93],frasco=[.50,.56,.62,0]),
'propoleo-natural':dict(modo='con',partes=[['fibr',-.06,.50,1.75,82,[0,0],[.5,1.]]],tono=['mic',.62,'cbd'],den=1.0,fondo=None,frasco=[.66,.52,.66,-4]),
}
PARTES={'Microdosis':['magu','pen1','pen2','pen3','punt','rose','quio','flor','raiz','hiju','semi','fibr','cort'],'Tinturas':['hel1','hel2','pla1','pla2'],'Aromaterapia':['lav1','lav2','lav3'],'CBD':['can1','can2'],'Cuidado personal':['bug1','bug2']}
COLOR={'Microdosis':'mic','Tinturas':'tin','Aromaterapia':'aro','CBD':'cbd','Cuidado personal':'cui'}
def auto(slug,linea,usadas=()):
    """receta para un producto que nadie dibujó: sale de su nombre, así que siempre es la misma, y evita las partes ya usadas en su línea"""
    r=rg(zlib.crc32(slug.encode()));p=[x for x in PARTES[linea] if x not in usadas] or PARTES[linea];n=p[r.integers(len(p))];modo=['neg','con','doble'][r.choice(3,p=[.5,.35,.15])];x=.25+.5*r.random();g=r.uniform(-24,24);fx=x+(.34 if x<.5 else -.34)
    pt=[[n,x,1.06,r.uniform(1.0,1.5),g,[0,r.uniform(1,8)]]]
    if modo=='doble': pt+=[[n,x+.12*k,1.06,pt[0][3],g+11*k,[3*k,7*k]] for k in(1,2)]
    F=[['sangre'],['charco',.5,.5,.5,.46],['tira',int(r.integers(4,7))],['seco',90,.04,-.2,.96,.9],['bajada',1.3,.15],['cuarto',float(r.integers(2)),0.,1.05]]
    return dict(modo=modo,partes=pt,tono=[COLOR[linea],r.uniform(0,.35),['neg','aro','cui','cbd'][r.integers(4)]],den=r.uniform(.85,1.3),fondo=None if modo=='con' else F[r.integers(len(F))],frasco=[fx,r.uniform(.6,.75),r.uniform(.48,.64),float(r.choice([0,0,-8,9]))])
def fondo(h,F,A,den,W,H,X0=0,Y0=0,sem=1):
    k,*a=F;X=lambda u:X0+u*W;Y=lambda u:Y0+u*H
    if k=='sangre': h.pig(A,h.rec(X(-.3),Y(-.3),X(1.3),Y(1.3)),den,'mojado',sem,g=62,charco=.8,deg=(X(0),Y(1),X(1),Y(0),1.15,.72))
    elif k=='charco': h.pig(A,h.eli(X(a[0]),Y(a[1]),a[2]*W,a[3]*H,-12),den,'mojado',sem,g=30,charco=.9,amp=min(1,H/420),cerda=.1)
    elif k=='tira':
        n=a[0];y0,y1=Y(.06),Y(.94)
        for i in range(n): x0,x1=X(.03+.94*i/n),X(.03+.94*(i+1)/n);h.pig(A,h.rec(x0,y0+(i%2)*4,x1+.6,y1+(i%3)*3),den*(.16+1.05*(i/(n-1))**1.25),'corte',sem,g=90,charco=.15,cerda=.16)
    elif k=='seco': h.pig(A,h.rec(X(a[1]),Y(a[2]),X(a[3]),Y(a[4])),den,'seco',sem,g=a[0],amp=H/480,charco=.4,cerda=.42,falta=.25)
    elif k=='bajada': h.pig(A,h.rec(X(-.3),Y(-.3),X(1.3),Y(.93)),den,'lavado',sem,g=90,amp=.35*H/480,deg=(X(.5),Y(.95),X(.5),Y(0),a[0],a[1]),charco=.2,cerda=.12)
    elif k=='cuarto': h.pig(A,h.eli(X(a[0]),Y(a[1]),a[2]*W*1.08,a[2]*H*.98,0),den,'mojado',sem,g=45,charco=.6,amp=H/520)
    elif k=='lavado': h.pig(A,h.rec(X(a[0]),Y(a[1]),X(a[2]),Y(a[3])),den*a[4],'lavado',sem,amp=.5*H/480,charco=.3,cerda=0)
def imprime(h,rec,W,H,X0=0,Y0=0,sem=1,slug=None,frasco=None):
    A=tono(rec['tono'][0],rec['tono'][1],rec['tono'][2]);h.L[:]=1;k=[(p+[[.5,1.],False])[:8] if len(p)==6 else (p+[False])[:8] for p in rec['partes']]
    if rec['modo']!='con':
        for i,(n,x,y,al,g,b,an,es) in enumerate(k): h.tapa(n,X0+x*W,Y0+y*H,al*H,g,[q*H/480 for q in b],1. if rec['modo']=='neg' else [.95,.6,.34][i%3],es,None,an)
        if rec['fondo']: fondo(h,rec['fondo'],A,rec['den'],W,H,X0,Y0,sem)
        h.L[:]=1
    else:
        if rec['fondo']: fondo(h,rec['fondo'],A,rec['den'],W,H,X0,Y0,sem)
        for n,x,y,al,g,b,an,es in k: h.contra(A,n,X0+x*W,Y0+y*H,al*H,g,rec['den'],[q*H/480 for q in b],es,None,an)
    if slug: x,y,al,g=frasco or rec['frasco'];h.frasco(slug,X0+x*W,Y0+y*H,al*H,g)
if __name__=='__main__':
    json.dump(R,open('recetas.json','w',encoding='utf-8'),ensure_ascii=False,indent=1);os.makedirs('f',exist_ok=True);G=[]
    for i,(s,r) in enumerate(R.items()):
        h=Lam(300,380,1,40+i);imprime(h,r,300,380,sem=i+1,slug=s);G.append(h.fin(f'f/{s}.png'))
    o=np.ones((3*390,5*310,3),np.float32)*.55
    for i,g in enumerate(G): o[i//5*390+5:i//5*390+385,i%5*310+5:i%5*310+305]=g
    sale(o,'f/trece.png')
