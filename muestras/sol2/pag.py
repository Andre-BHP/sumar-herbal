# Página de muestra: el texto es HTML y la lámina se pinta debajo sabiendo dónde cayó cada renglón.
from recetas import *
import subprocess,html
class Baja:                                            # pinta lo que sigue d px más abajo
    def __init__(s,h,d): s.h,s.d=h,d
    def __getattr__(s,n):
        f=getattr(s.h,n);d=s.d
        if n in('tapa','prensada','frasco','retazo'): return lambda q,x,y,*a,**k: f(q,x,y+d,*a,**k)
        if n=='contra': return lambda c,q,x,y,*a,**k: f(c,q,x,y+d,*a,**k)
        if n=='gota': return lambda c,x,y,*a,**k: f(c,x,y+d,*a,**k)
        if n=='pol': return lambda P: f([(x,y+d) for x,y in P])
        return f
class Pag:
    dy=0
    def __init__(s,n,W,H,S=1,sem=1,extra=''): s.n,s.W,s.H,s.S,s.sem,s.t_,s.extra=n,W,H,S,sem,[],extra
    def t(s,x,y,z,txt,k='',w=None,c='tinta',calma=1,et='p',st=''):
        """x,y esquina de arriba; z cuerpo. k: clases (n = título, f = fuerte). calma 0 deja pasar la huella"""
        y+=s.dy;z=z+2 if s.W>700 and 'n' not in k.split() and z<=21 else z   # en computadora, lectura de 18 px o más
        s.t_.append(f'<{et} class="q {k} c-{c}" data-c="{c}" data-q="{calma}" style="left:{x}px;top:{y}px;font-size:{z}px;{f"width:{w}px;" if w else ""}{st}">{txt}</{et}>')
    def boton(s,x,y,txt,col='var(--aqui)',c='papel',z=19,w=None,k=0,h=56): y+=s.dy;s.t_.append(f'<a class="btn k{k}" style="left:{x}px;top:{y}px;font-size:{z}px;height:{h}px;background:{col};color:var(--{c});{f"width:{w}px;" if w else ""}"><span>{txt}</span></a>')
    def crudo(s,h): s.t_.append(h)
    def cab(s,c='papel',bolsa=0):
        if s.W>700: s.crudo(f'<img class="logo" src="../../web/public/img/marca/{LOGO}" style="left:44px;top:16px;width:52px">');s.t(108,26,25,'Sumar Herbal','n',c=c,calma=1);[s.t(x,30,18,a,'f',c=c) for x,a in((1010,'Productos'),(1120,'Rastrear'),(1218,'Mi cuenta'),(1326,f'Bolsa {bolsa}'))]
        else: s.crudo(f'<img class="logo" src="../../web/public/img/marca/{LOGO}" style="left:14px;top:10px;width:40px">');s.t(62,18,20,'Sumar Herbal','n',c=c);s.t(254,20,17,'Menú','f',c=c);s.t(318,20,17,f'Bolsa {bolsa}','f',c=c)
    def tiras(s,f):
        """la lámina en tramos: el primero llega con la página, los demás al acercarse"""
        import glob;o=[]
        for g in sorted(glob.glob(f[:-5]+'-*.webp')):
            i=int(g[-6]);a=s.corte[i];g=g.replace(chr(92),'/');x0,y0,x1,y1=s.caja[g];o.append(f'<img class=lam {"data-" if i else ""}src="{g}" alt="" style="left:{x0:g}px;top:{a+y0:g}px;width:{x1-x0:g}px;height:{y1-y0:g}px" decoding=async {"" if i else "fetchpriority=high"}>')
        return ''.join(o)
    caja={}
    def parte(s,f,a,q):                                # lo de enfrente se recorta a donde hay algo: menos que decodificar
        import glob
        for g in glob.glob(f[:-5]+'-*.webp'): os.remove(g)
        ch=s.W<700;s.corte=[0]
        while s.corte[-1]<s.H: n=(880 if ch else 960) if s.corte[-1]==0 else (1700 if ch else 1400);s.corte.append(s.H if s.H-s.corte[-1]-n<500 else s.corte[-1]+n)
        T=0
        for i in range(len(s.corte)-1):
            z=a[int(s.corte[i]*s.S):int(s.corte[i+1]*s.S)]
            if z.shape[2]==4 and z[:,:,3].max()<4: continue
            n=f'{f[:-5]}-{i}.webp';im=Image.fromarray(z);bb=(im.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox() if z.shape[2]==4 else None) or (0,0,im.width,im.height);im.crop(bb).save(n,quality=q,method=6);s.caja[n]=[v/s.S for v in bb];T+=os.path.getsize(n);print('  tramo',i,os.path.getsize(n)//1024,'KB',flush=True)
        os.remove(f)if 0 else None
    def arma(s,fondo=True):
        f=f'f/{s.n}.webp';g=f'f/{s.n}_d.webp'
        open(f'{s.n}.html','w',encoding='utf-8').write(f'''<!doctype html><html lang=es><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><link rel=preload as=font type=font/woff2 crossorigin href=../../web/public/fuentes/shippori-800.woff2><link rel=preload as=font type=font/woff2 crossorigin href=../../web/public/fuentes/sofia-sans.woff2><style>{open('base.css',encoding='utf-8').read()}</style><style>body{{position:relative;width:{s.W}px;height:{s.H}px;overflow:hidden;}}.lam{{position:absolute;left:0;width:100%;pointer-events:none}}{s.extra}</style><body class="{'m' if s.W<700 else 'e'}">{s.tiras(f) if fondo else ''}{"".join(s.t_)}{s.tiras(g) if fondo and os.path.exists(g) else ''}{TRAMOS}''')
    def hazlo(s,pinta,q=68,**kw):
        s.arma(False);R=json.loads(subprocess.run(['node','rect.mjs',s.n+'.html',str(s.W)],capture_output=True,text=True,encoding='utf-8').stdout);h=Lam(s.W,s.H,s.S,s.sem,**kw);h.R=R
        h.calla([r['r'] for r in R if r['q']=='1']);pinta(h);o=h.fin(f'f/{s.n}.webp',q);g=f'f/{s.n}_d.webp';s.parte(f'f/{s.n}.webp',(np.clip(o,0,1)**(1/2.2)*255).astype(np.uint8)[:,:,:3],q)
        if h.mf is not None:
            y=np.where(h.mf.any(1))[0][-1]+1;a=np.dstack([np.clip(o,0,1)**(1/2.2),h.mf]);Image.fromarray((a*255).astype(np.uint8),'RGBA').save(g,quality=q,method=4);s.parte(g,(a*255).astype(np.uint8),q);print('frente',os.path.getsize(g)//1024,'KB')
        elif os.path.exists(g): os.remove(g)
        s.arma();mal=[]
        for r in R:
            x0,y0,x1,y1=[int(v*s.S) for v in r['r']];z=o[max(0,y0):y1,max(0,x0):x1]
            if not z.size or r['q']=='2': continue
            L=(z*np.array([.2126,.7152,.0722])).sum(-1);c=(hexc(r['c'])*np.array([.2126,.7152,.0722])).sum();k=(np.maximum(L,c)+.05)/(np.minimum(L,c)+.05);p=float(np.percentile(k,5));lim=3 if r['z']>=24 else 4.5
            if p<lim: mal.append((round(p,1),r['z'],r['t'][:26]))
            if x1>s.W*s.S+2 or x0<-2: mal.append(('fuera',r['t'][:26],r['r']))
        print(s.n,'contraste mínimo bajo en:',mal or 'nada',flush=True);subprocess.run(['node','foto.mjs',s.n+'.html',f'f/{s.n}_foto.png',str(s.W),str(s.S if s.S<2 else 2)])
TRAMOS="""<script>addEventListener('load',()=>{const o=new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting){e.target.src=e.target.dataset.src;o.unobserve(e.target)}}),{rootMargin:'1400px 0px'});document.querySelectorAll('img[data-src]').forEach(i=>o.observe(i))})</script>"""   # los tramos de abajo esperan a que cargue la página
LOGO='logo-96.webp'
