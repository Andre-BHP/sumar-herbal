# contraste de cada renglón contra lo que de verdad tiene detrás: el 3 % peor de los puntos, no el promedio
import json,re,sys,numpy as np
from PIL import Image
S=dict(portada=1,producto=1,panel=1,portada_m=2,producto_m=2,panel_m=2)
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);lum=lambda a:(lin(a)*[.2126,.7152,.0722]).sum(-1)
for n in sys.argv[1:] or S:
    a=lum(np.asarray(Image.open(f'fondo/{n}_mide.png').convert('RGB'))/255.);r=[]
    for t in json.load(open(f'fondo/{n}.json',encoding='utf-8')):
        x0,y0,x1,y1=[int(q*S[n]) for q in t['r']];f=a[max(0,y0):y1,max(0,x0):x1]
        if not f.size: print(n,'FUERA',t['t']);continue
        c=lum(np.array([int(q) for q in re.findall(r'\d+',t['c'])[:3]])/255.);b=np.percentile(f,97) if c>.4 else np.percentile(f,3);r.append(((max(b,c)+.05)/(min(b,c)+.05),t['t'],t['z']))
        # orilla: 6 px alrededor de la tinta (no de la caja de la letra) sobre pigmento, 0.5 % peor
        if t['s']:
            m=6*S[n];v=int(max(0,(y1-y0)-t['z']*S[n]*1.02)/2);g=a[max(0,y0+v-m):y1-v+m,max(0,x0-m):x1+m];p=np.percentile(g,99.5);o=(c+.05)/(p+.05)
            if o<4.5: print('  orilla o frasco cerca:',n,t['t'],round(float(o),1))
    r.sort();print(n,'peor %.1f'%r[0][0],'| bajo 4.5:',[(round(float(x),1),t) for x,t,z in r if x<4.5])
