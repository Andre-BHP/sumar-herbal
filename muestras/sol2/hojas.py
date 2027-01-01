# Hojas de entrega: python hojas.py -> ../../capturas/mano_sol2_1..6.png y mano_sol2_compara.png
from PIL import Image,ImageDraw,ImageFont
import glob
W=1800;RUTA={'Ship':'../../web/public/fuentes/shippori-800.woff2','Sofia':'../../web/public/fuentes/sofia-sans.woff2'}
def foto(n,y0=0,y1=None,w=None):
    i=Image.open(f'f/{n}.png').convert('RGB');b=1440 if ('_e' in n or '-e-' in n or 'h2-e' in n) else 390;k=i.width/b;i=i.crop((0,int(y0*k),i.width,int(min(i.height,(y1 or 9e9)*k))));return i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) if w else i
def letra(z,n): return ImageFont.truetype(RUTA[n],z)
def cols(n,alto,k,w):                                # una página larga de celular en columnas
    return [foto(n+'_foto',i*alto,(i+1)*alto,w) for i in range(k)]
class Hoja:
    def __init__(s,tit,sub=''):
        s.P=[];s.y=40;s.t(50,s.y,tit,58);s.y+=86
        if sub: s.y=s.par(50,s.y,sub,30)+14
    def t(s,x,y,x_,z=28,n='Ship',c='#1f1a28'): s.P.append(('t',x,y,x_,z,n,c))
    def par(s,x,y,q,z=28,w=W-100):
        f=letra(z,'Sofia');l=''
        for p in q.split():
            if f.getlength(l+' '+p)>w: s.t(x,y,l,z,'Sofia');y+=int(z*1.35);l=p
            else: l=(l+' '+p).strip()
        s.t(x,y,l,z,'Sofia');return y+int(z*1.35)
    def i(s,x,y,im): s.P.append(('i',x,y,im))
    def fila(s,L,rot=None,g=26):                       # L: imagenes ya a su ancho; centra y pone rótulo arriba
        x=50
        for j,im in enumerate(L):
            if rot and rot[j]: s.t(x,s.y,rot[j],32)
            s.i(x,s.y+(50 if rot else 0),im);x+=im.width+g
        s.y+=max(i.height for i in L)+(50 if rot else 0)+44
    def sal(s,f):
        c=Image.new('RGB',(W,s.y+10),'#dfe2df');d=ImageDraw.Draw(c)
        for p in s.P:
            if p[0]=='i': c.paste(p[3],(int(p[1]),int(p[2])))
            else: d.text((p[1],p[2]),p[3],font=letra(p[4],p[5]),fill=p[6])
        c.save(f'../../capturas/{f}.png',optimize=True);print(f,c.size)

def main():
    M=lambda n,w=404: foto(n+'_foto',0,844,w)
    h=Hoja('Impresión de sol 2: todo en una vista','Muestras, nada publicado. André escoge portada.')
    for n,r in(('pa','Portada A, Una sola hoja'),('pb','Portada B, Contraprueba')): h.fila([foto(n+'_e_foto',0,900,1270),foto(n+'_m_foto',0,844,404)],[r,'En celular'])
    h.fila([foto('li_e_foto',0,900,837),foto('pr_e_foto',0,900,837)],['Línea Microdosis','Producto'])
    h.fila([foto('bo_e_foto',0,900,837),foto('pg_e_foto',0,900,837)],['Bolsa','Pago'])
    h.fila([M(n) for n in('li_m','pr_m','bo_m','da_m')],['Línea','Producto','Bolsa','Datos']);h.sal('mano_sol2_1')
    for k,(n,r) in enumerate((('pa','Portada A, Una sola hoja'),('pb','Portada B, Contraprueba'))):
        h=Hoja(r+', completa');H=6460 if n=='pa' else 6330;a=3100 if n=='pa' else 2960
        h.fila([foto(n+'_e_foto',0,a,837),foto(n+'_e_foto',a,H,837)],['Computadora, arriba','Computadora, abajo']);L=Image.open(f'f/{n}_m_foto.png').height/2/4;h.fila(cols(n+'_m',L,4,404),['Celular, de arriba abajo','','','']);h.sal(f'mano_sol2_{k+2}')
    h=Hoja('Línea Microdosis','Trece fórmulas, trece impresiones. El filtro es una tira de prueba: más oscuro, más productos.');h.fila([foto('li_e_foto',0,1780,837),foto('li_e_foto',1780,3560,837)]);h.fila(cols('li_m',1110,4,404),['Celular','','','']);h.sal('mano_sol2_4')
    h=Hoja('Producto','El frasco se toca y se gira; el video es mano_sol2_giro.mp4.');h.fila([foto('pr_e_foto',0,1840,837),foto('pr_e_foto',1840,3680,837)]);h.fila(cols('pr_m',1100,4,404),['Celular','','','']);h.fila([foto('../f/video/'+x,0,844,404) for x in('0055','0095','0190','0220')],['Girado','Al otro lado','Doble toque','Y girado de cerca']);h.sal('mano_sol2_5')
    h=Hoja('Bolsa, datos y pago','La bolsa es una lámina con una franja por producto. Los botones de pago son marcadores: los dibuja cada proveedor.')
    h.fila([foto('bo_e_foto',0,960,837),foto('pg_e_foto',0,1060,837)],['Bolsa','Pago']);h.fila([foto(n+'_foto',0,None,404) for n in('bo_0','bo_1','bo_m','da_m')],['Bolsa vacía','Un producto','Cuatro','Datos']);h.fila([foto('bo_8_foto',0,None,404),foto('pg_m_foto',0,None,404)],['Ocho productos','Pago']);h.sal('mano_sol2_6')
    h=Hoja('Las pruebas','Diez vistas en celular, sin texto y en gris: seis pantallas, las dos portadas y los estados de la bolsa.')
    N=['pa_m','pb_m','li_m','pr_m','bo_m','bo_0','bo_1','bo_8','da_m','pg_m'];R=['Portada A','Portada B','Línea','Producto','Bolsa','Vacía','Uno','Ocho','Datos','Pago']
    for a in(0,5): h.fila([foto('min_'+n,0,844,318) for n in N[a:a+5]],R[a:a+5])
    h.y=h.par(50,h.y,'Sin nada de pigmento: portada A, línea, producto, bolsa y pago.',30)+14;h.fila([foto(f'sp_{n}_foto',0,844,318) for n in('pa_m','li_m','pr_m','bo_m','pg_m')])
    h.y=h.par(50,h.y,'Las trece Microdosis, sin frasco ni nombre.',30)+14;t=[Image.open(f'f/t13_{i}.png').convert('RGB') for i in range(13)]
    for a,b in((0,5),(5,10),(10,13)): h.fila(t[a:b])
    h.sal('mano_sol2_7')
    h=Hoja('La publicada, mano_sol_2 y la nueva','Misma pantalla en los tres diseños.')
    V='../../sol_dic31/fondo/h2-'
    for r,a in(('Portada en computadora',('pub_portada_e',V+'e-portada','pa_e_foto','pb_e_foto')),):
        h.fila([foto(a[0],0,900,837),foto(a[1]+'',0,900,837)],['Publicada: '+r.lower(),'mano_sol_2']);h.fila([foto(a[2],0,900,837),foto(a[3],0,900,837)],['Nueva A','Nueva B'])
    for r,a,b,c in(('Portada','pub_portada_m',V+'m-portada','pa_m'),('Línea','pub_linea_m',V+'m-linea','li_m'),('Producto','pub_producto_m',V+'m-producto','pr_m')): h.fila([foto(a,0,844,549),foto(b,0,844,549),foto(c+'_foto',0,844,549)],[r+': publicada','mano_sol_2','Nueva'])
    h.fila([foto(V+'m-bolsa',0,844,404),foto('bo_m_foto',0,844,404),foto(V+'m-pago',0,844,404),foto('pg_m_foto',0,844,404)],['Bolsa: mano_sol_2','Nueva','Pago: mano_sol_2','Nuevo']);h.sal('mano_sol2_compara')
main()
