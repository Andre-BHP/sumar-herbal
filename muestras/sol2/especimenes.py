# blender -b -P especimenes.py -- nombre...   Cada planta suelta, vista desde arriba: cuánta luz deja pasar (blanco = toda). Sirve de huella, de sombra y de planta prensada.
import sys,os
D0=os.path.dirname(os.path.abspath(__file__));A0=sys.argv[sys.argv.index('--')+1:]
src=open(D0+'/../sol_dic31/placas.py',encoding='utf-8').read().split('# ---- placas:')[0].replace("D=os.path.dirname(os.path.abspath(__file__))","D=r'"+D0+"/../sol_dic31'")
exec(src)
def raices(x,y,g,l,n=26,ab=1.1,z=.05):
    for i in range(n):
        a=g+v(-ab,ab);L=l*v(.45,1.05);P,G=curva(x+v(-.12,.12)*l*.3,y,z+v(0,.3),a,L,v(0,.1),-.1,v(-.9,.9),46,.16);tallo(P,l*v(.0035,.0085),l*.0009,'#.%02d'%R.randrange(8,30))
        for k in range(R.randrange(4,11)): j=R.randrange(8,44);Q,_=curva(*P[j],G[j]+R.choice((1,-1))*v(.5,1.3),L*v(.08,.26),v(0,.05),0,v(-1,1),16,.2);tallo(Q,l*.0018,l*.0006,'#.35')
def flor(x,y,g,l,z=.1):                                   # flor de agave: tubo, seis tépalos cortos y seis estambres largos
    c,s=math.cos(g),math.sin(g);hoja(V('caliz'),x,y,z,g,l*.52,l*.17,0,0,.1,0,0,0);b=(x+c*l*.44,y+s*l*.44)
    for k in range(6):
        e=(k-2.5)/2.5;hoja(V('lavhoja'),*b,z+.04*k,g+e*.34,l*.22,l*.055,.1,0,.1,0,-e*.3)
        P,_=curva(*b,z+.1,g+e*.23+v(-.05,.05),l*v(.46,.60),.1,-.1,e*.25,14,.02);tallo(P,l*.0065,l*.005,'#.22');q=P[-1];hoja(V('caliz'),q.x-math.sin(g)*l*.05,q.y+c*l*.05,q.z,g-1.45+v(-.3,.3),l*.105,l*.035,0,0)
def umbela(x,y,g,l,n=17,ab=1.15,z=.1):
    for i in range(n): a=g+ab*(2*(i+.5)/n-1)+v(-.06,.06);r=l*v(.10,.26);P,_=curva(x,y,z,a,r,.1,0,.1,8);tallo(P,l*.008,l*.007,'#.10');q=P[-1];flor(q.x,q.y,a,l*v(.60,.74),z+v(0,.5))
def e_magu():                                             # maguey de perfil: muchas pencas tiesas, casi del mismo largo y encimadas. Con pocas y la de en medio más larga parece cannabis
    for k in range(19):
        u=(k*7%19)/18;a=(2*u-1)*1.42+v(-.03,.03);e=v(.88,1.0) if k<13 else v(.6,.75);g=math.pi/2-a
        hoja('agave'+R.choice('02'),8.6+math.cos(g)*.5,1.35+math.sin(g)*.2,.05+.07*k,g,8.0*e,1.75,.02+.01*k,-.01,.10,v(-.12,.12),a*.05,.004)
    P,_=curva(8.6,.25,.1,1.57,2.0,0,0,0,12,0);tallo(P[:7],.3,.95,'#.06');tallo(P[6:],.95,.45,'#.06')
def e_pen1(): hoja('agave0',1.3,.3,.03,1.60,11.2,2.0,.02,-.02,.08,.12,-.12,.004)
def e_pen2(): hoja('agave2',4.6,.3,.03,2.02,11.6,1.9,.03,-.02,.1,.5,-.62,.006)
def e_pen3(): hoja('agave1',1.2,.3,.03,1.50,8.4,1.9,.02,-.02,.08,.1,.1,.004,.36)
def e_punt(): hoja('agave3',1.6,-9.5,.03,1.57,18,4.6,.0,.0,.05,.05,.03,.002)
def e_rose(): agave(5,5,4.7,34)
def e_quio():
    P,G=curva(4,.2,.1,1.57,11.4,.02,-.02,.08,60,.01);tallo(P,.13,.04,'#.05')
    for i in range(5,26,5): hoja(V('lavhoja'),*P[i],G[i]+R.choice((1,-1))*.35,1.0,.22,.1,0,.1)
    for k,i in enumerate(range(27,60,4)):
        for s in(1,-1):
            l=(2.5-.24*k)*v(.9,1.1);Q,H=curva(*P[min(60,i+(s>0)*2)],G[i]+s*1.25,l,.05,0,-s*.55,16,.03);tallo(Q,.045,.026,'#.08');umbela(Q[-1].x,Q[-1].y,H[-1],1.15-.06*k,9,1.2,.1+.1*k)
    umbela(P[-1].x,P[-1].y,1.6,1.1,9)
def e_flor(): P,G=curva(6.2,.1,.05,1.62,3.4,.03,0,-.12,20,.02);tallo(P,.17,.13,'#.06');umbela(P[-1].x,P[-1].y,1.55,6.3,15,1.28)
def e_raiz():
    for k,a in enumerate((.02,-.45,.5,-.92,.98,-1.35,1.38)): hoja('agave'+R.choice('02'),5+a*.5,8.1,.1+.1*k,math.pi/2-a,3.9*(1-.1*abs(a)),1.35,.05,0,.15,.1,0,.004,.0)
    raices(5,8.2,-math.pi/2,7.6,46,1.15)
def e_hiju():
    for k,a in enumerate((0,-.36,.4,-.74,.8,-1.15,1.2)): hoja('agave'+R.choice('02'),3.6+a*.12,3.6,.05+.12*k,math.pi/2-a,4.6*(1-.12*abs(a)),1.0,.05,0,.12,v(-.2,.2),v(-.1,.1),.004)
    P,G=curva(3.6,3.7,.1,-.35,5.4,.02,0,-.35,40,.08);tallo(P,.15,.11,'#.05')
    for i in range(6,40,5): raices(P[i].x,P[i].y,G[i]-1.4,1.1,3,.5)
    raices(3.6,3.6,-1.7,3.3,18,.9);hoja('agave0',P[-1].x,P[-1].y,.1,1.4,2.0,.5,.05);hoja('agave2',P[-1].x,P[-1].y,.2,1.9,1.6,.42,.05);hoja('agave0',P[-1].x,P[-1].y,.2,.9,1.5,.42,.05)
def e_semi():                                             # semilla de agave: media luna plana, oscura, con ala delgada
    Q=[]
    while len(Q)<46:
        x,y=5.6+R.gauss(0,2.6),6+R.gauss(0,2.6)
        if all((x-a)**2+(y-b)**2>.80 for a,b in Q): Q.append((x,y))
    for x,y in Q:
        l=v(.95,1.3);g=v(0,6.28);n=22;c,s=math.cos(g),math.sin(g);z=.02+v(0,.1);f=v(0,6)
        for e,t in((1,'#.40'),(.74,'#.10')): w=[Vector((x+(a*c-b*s)*l,y+(a*s+b*c)*l,z+.01*(e<1))) for a,b in [(math.cos(p)*.52*e*(1+.04*math.sin(p*5+f)),(math.sin(p)*.60-.24)*e) for p in[math.pi*k/n for k in range(n+1)]]];malla([Vector((x,y,z+.01*(e<1)))]+w+[w[0]],[(0,k+1,k+2) for k in range(len(w)-1)]+[(0,len(w),1)],None,t)
def e_fibr():
    for i in range(150): P,_=curva(5+R.gauss(0,.55),.2,v(0,.5),1.57+R.gauss(0,.05),v(9,11.8),0,0,R.gauss(0,.38),60,v(.02,.16));tallo(P,v(.008,.022),.005,'#.%d'%R.randrange(20,50))
def e_espa():                                             # agave de hoja angosta, visto de arriba: pura aguja
    for i in range(170):
        u=i/170;a=i*2.39996+v(-.05,.05);L=5.7*(1-.62*u)*v(.94,1.05);P,_=curva(6,6,.05+u,a,L,.03,0,v(-.05,.05),14,.0);tallo(P,.085,.008,'#.16')
def e_ixtl():                                             # tejido de ixtle, la fibra de la penca
    for e in(0,1):
        for i in range(25):
            q=.6+i*.45+v(-.05,.05)
            for k in range(3):
                P,_=curva(*((q+.05*(k-1),v(-.3,.5)) if e else (v(-.3,.5),q+.05*(k-1))),.05+.3*e,1.5708*e,v(11,12.4),0,0,v(-.03,.03),50,.05);tallo(P,.045,.03,'#.30')
def e_seca(): hoja('agave3',2.4,.3,.05,1.75,10.6,1.6,.03,0,.35,2.6,-.35,.05);hoja('agave1',4.4,.4,.4,1.30,8.6,1.3,.03,0,.3,-3.2,.5,.05)
def e_lav1(): lavanda(1.6,.1,1.60,11.4,.03,.02,-.10)
def e_lav2(): lavanda(2.8,.1,1.86,11.2,.03,.02,-.42)
def e_lav3(): lavanda(1.2,.1,1.42,9.6,.03,.02,.34)
def e_hel1(): helecho(1.6,.1,1.45,11.6,.05,.02,.35)
def e_hel2(): helecho(5.6,.1,1.95,11.0,.05,.02,-.9)
def e_pla1(): platano(2.6,1.9,1.52,9.8,.05,.02,.12,'platano1')
def e_pla2(): platano(2.6,1.9,1.62,9.8,.05,.02,-.16,'platano3')
def e_bug1(): buganvilia(.3,1.4,.55,13.0,.35,.05,.03,1.5)
def e_bug2(): P,_=curva(4.4,.1,.05,1.7,4.2,.03,0,-.3,16);tallo(P,.06,.04,'#.05');bractea(P[-1].x,P[-1].y,.15,1.5,4.0,.03)
def e_can1(): cannabis(5,3.6,1.57,6.2,.05,.03)
def e_can2(): cannabis(5.2,4.0,1.2,5.6,.05,.03)
def e_rom1(): romero(3.6,.1,1.55,11.6,.05,.02,.12)
EL=dict(magu=(17.2,9.6,e_magu,2),pen1=(3,12,e_pen1,3),pen2=(7,12.2,e_pen2,4),pen3=(3,9.2,e_pen3,5),punt=(4.4,9,e_punt,6),rose=(10,10,e_rose,7),quio=(8,13,e_quio,8),flor=(13,11,e_flor,9),raiz=(10,12.4,e_raiz,10),hiju=(10.4,9,e_hiju,11),semi=(12,12,e_semi,12),fibr=(9,12.4,e_fibr,13),seca=(6.4,11.6,e_seca,14),espa=(12,12,e_espa,16),ixtl=(12,12,e_ixtl,17),
 lav1=(3.4,12,e_lav1,21),lav2=(4.4,12,e_lav2,22),lav3=(4.4,10.4,e_lav3,23),hel1=(7,12.2,e_hel1,24),hel2=(7.4,12,e_hel2,25),pla1=(5.4,12.4,e_pla1,26),pla2=(5.4,12.4,e_pla2,27),bug1=(16.5,14.5,e_bug1,28),bug2=(9.4,9.4,e_bug2,30),can1=(11,11,e_can1,31),can2=(11,11,e_can2,32),rom1=(7.6,12.4,e_rom1,33))
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=False;sc.cycles.transparent_max_bounces=128;sc.cycles.max_bounces=0;sc.view_settings.view_transform='Raw';sc.render.image_settings.color_mode='BW';sc.render.image_settings.color_depth='8'
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=1
for n in (A0 or list(EL)):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    W,H,f,s=EL[n];R.seed(s);f()
    for o in bpy.data.objects: o.visible_camera=True
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=max(W,H);c.clip_end=200;o=bpy.data.objects.new('c',c);o.location=(W/2,H/2,60);sc.collection.objects.link(o);sc.camera=o
    px=1700/max(W,H);sc.render.resolution_x=int(W*px);sc.render.resolution_y=int(H*px);sc.render.filepath=f'{D0}/esp/{n}.png';bpy.ops.render.render(write_still=True);print('LISTO',n,flush=True)
