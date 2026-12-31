# Página de muestra: el texto es HTML y la lámina se pinta debajo sabiendo dónde cayó cada renglón.
from recetas import *
import subprocess,html
class Pag:
    def __init__(s,n,W,H,S=1,sem=1,extra=''): s.n,s.W,s.H,s.S,s.sem,s.t_,s.extra=n,W,H,S,sem,[],extra
    def t(s,x,y,z,txt,k='',w=None,c='tinta',calma=1,et='p',st=''):
        """x,y esquina de arriba; z cuerpo. k: clases (n = título, f = fuerte). calma 0 deja pasar la huella"""
        s.t_.append(f'<{et} class="q {k} c-{c}" data-c="{c}" data-q="{calma}" style="left:{x}px;top:{y}px;font-size:{z}px;{f"width:{w}px;" if w else ""}{st}">{txt}</{et}>')
    def boton(s,x,y,txt,col='var(--aqui)',c='papel',z=19,w=None,k=0,h=56): s.t_.append(f'<a class="btn k{k}" style="left:{x}px;top:{y}px;font-size:{z}px;height:{h}px;background:{col};color:var(--{c});{f"width:{w}px;" if w else ""}"><span>{txt}</span></a>')
    def crudo(s,h): s.t_.append(h)
    def cab(s,c='papel',bolsa=0):
        if s.W>700: s.crudo(f'<img class="logo" src="../../web/public/img/marca/{LOGO}" style="left:44px;top:16px;width:52px">');s.t(108,26,25,'Sumar Herbal','n',c=c,calma=1);[s.t(x,30,18,a,'f',c=c) for x,a in((1010,'Productos'),(1120,'Rastrear'),(1218,'Mi cuenta'),(1326,f'Bolsa {bolsa}'))]
        else: s.crudo(f'<img class="logo" src="../../web/public/img/marca/{LOGO}" style="left:14px;top:10px;width:40px">');s.t(62,18,20,'Sumar Herbal','n',c=c);s.t(254,20,17,'Menú','f',c=c);s.t(318,20,17,f'Bolsa {bolsa}','f',c=c)
    def arma(s,fondo=True):
        f=f'f/{s.n}.webp';g=f'f/{s.n}_d.webp'
        open(f'{s.n}.html','w',encoding='utf-8').write(f'''<!doctype html><html lang=es><meta charset=utf-8><link rel=stylesheet href=base.css><style>body{{position:relative;width:{s.W}px;height:{s.H}px;overflow:hidden;background:{f"url({f}) 0 0/100% auto" if fondo else ""}}}.frente{{position:absolute;inset:0;background:url({g}) 0 0/100% auto;pointer-events:none}}{s.extra}</style><body class="{'m' if s.W<700 else 'e'}">{"".join(s.t_)}{'<div class=frente></div>' if fondo and os.path.exists(g) else ''}''')
    def hazlo(s,pinta,q=68,**kw):
        s.arma(False);R=json.loads(subprocess.run(['node','rect.mjs',s.n+'.html',str(s.W)],capture_output=True,text=True,encoding='utf-8').stdout);h=Lam(s.W,s.H,s.S,s.sem,**kw);h.R=R
        h.calla([r['r'] for r in R if r['q']=='1']);pinta(h);o=h.fin(f'f/{s.n}.webp',q);g=f'f/{s.n}_d.webp'
        if h.mf is not None:
            y=np.where(h.mf.any(1))[0][-1]+1;a=np.dstack([np.clip(o,0,1)**(1/2.2),h.mf]);Image.fromarray((a*255).astype(np.uint8),'RGBA').save(g,quality=q,method=4);print('frente',os.path.getsize(g)//1024,'KB')
        elif os.path.exists(g): os.remove(g)
        s.arma();mal=[]
        for r in R:
            x0,y0,x1,y1=[int(v*s.S) for v in r['r']];z=o[max(0,y0):y1,max(0,x0):x1]
            if not z.size or r['q']=='2': continue
            L=(z*np.array([.2126,.7152,.0722])).sum(-1);c=(hexc(r['c'])*np.array([.2126,.7152,.0722])).sum();k=(np.maximum(L,c)+.05)/(np.minimum(L,c)+.05);p=float(np.percentile(k,5));lim=3 if r['z']>=24 else 4.5
            if p<lim: mal.append((round(p,1),r['z'],r['t'][:26]))
            if x1>s.W*s.S+2 or x0<-2: mal.append(('fuera',r['t'][:26],r['r']))
        print(s.n,'contraste mínimo bajo en:',mal or 'nada',flush=True);subprocess.run(['node','foto.mjs',s.n+'.html',f'f/{s.n}_foto.png',str(s.W),str(s.S if s.S<2 else 2)])
LOGO='logo-96.webp'
