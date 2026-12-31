# blender -b -P placas.py -- nombre...   Plantas acomodadas sobre papel; sale solo la sombra: el papel blanco con luz de sol y cielo.
import bpy,sys,math,random,os
from mathutils import Vector,Matrix
D=os.path.dirname(os.path.abspath(__file__));A=sys.argv[sys.argv.index('--')+1:];PRUEBA='prueba' in A
sc=bpy.context.scene;R=random.Random();TM={}
def mat(t):
    if t in TM: return TM[t]
    m=bpy.data.materials.new(t);m.use_nodes=True;n=m.node_tree.nodes;n.clear();o=n.new('ShaderNodeOutputMaterial');b=n.new('ShaderNodeBsdfTransparent');m.node_tree.links.new(b.outputs[0],o.inputs[0])
    if t[0]=='#': b.inputs[0].default_value=(float(t[1:]),)*3+(1,)
    else: i=n.new('ShaderNodeTexImage');i.image=bpy.data.images.load(f'{D}/tex/{t}.png');i.image.colorspace_settings.name='Non-Color';i.extension='EXTEND';m.node_tree.links.new(i.outputs[0],b.inputs[0])
    TM[t]=m;return m
def malla(v,f,uv,t):
    me=bpy.data.meshes.new('h');me.from_pydata(v,[],f)
    if uv:
        l=me.uv_layers.new()
        for p in me.polygons:
            for k in p.loop_indices: l.data[k].uv=uv[me.loops[k].vertex_index]
    me.materials.append(mat(t));o=bpy.data.objects.new('h',me);sc.collection.objects.link(o);o.visible_camera=False;o.visible_diffuse=True;return o
def hoja(t,x,y,z,g,l,w,alza=.1,dobla=-.1,acan=.0,tuerce=0.,lado=0.,ond=.02,u0=0.):
    """g rumbo en el papel, alza ángulo con que se despega, dobla cambio de alza a lo largo, acan acanalado, lado curva lateral"""
    n,m=18,6;v=[];uv=[];p=Vector((x,y,z));f1,f2=R.random()*6,R.random()*6
    for i in range(n+1):
        u=i/n;a=alza+dobla*u;c=g+lado*u;d=Vector((math.cos(c)*math.cos(a),math.sin(c)*math.cos(a),math.sin(a)))
        if i: p=p+d*l/n
        s=Vector((-math.sin(c),math.cos(c),0));N=s.cross(d)*-1;q=tuerce*u+.1*math.sin(u*4+f1)*ond*10;S=s*math.cos(q)+N*math.sin(q);N2=N*math.cos(q)-s*math.sin(q)
        for j in range(m+1):
            k=(j/m-.5)*2;b=p+S*k*w/2+N2*(acan*k*k*w+ond*l*math.sin(u*9+f2+k*2)*abs(k)*.5);b.z=max(.004,b.z);v.append(b);uv.append((j/m,u0+(1-u0)*u))
    e=m+1;malla(v,[(i*e+j,i*e+j+1,i*e+e+j+1,i*e+e+j) for i in range(n) for j in range(m)],uv,t)
def tallo(P,r0,r1,t='#.05'):
    v=[];f=[];n=len(P);k=8
    for i,p in enumerate(P):
        d=(P[min(n-1,i+1)]-P[max(0,i-1)]).normalized();s=d.cross(Vector((0,0,1))).normalized();q=s.cross(d);r=r0+(r1-r0)*i/(n-1)
        for j in range(k): a=j*math.tau/k;w=p+(s*math.cos(a)+q*math.sin(a))*r;w.z=max(.002,w.z+r);v.append(w)
    for i in range(n-1):
        for j in range(k): f.append((i*k+j,i*k+(j+1)%k,i*k+k+(j+1)%k,i*k+k+j))
    malla(v,f,None,t)
def curva(x,y,z,g,l,alza=.05,dobla=-.05,lado=.2,n=40,sin=.03):
    p=Vector((x,y,z));P=[p.copy()];G=[];f=R.random()*6
    for i in range(n): u=i/n;c=g+lado*u+sin*math.sin(u*11+f);a=alza+dobla*u;p=p+Vector((math.cos(c)*math.cos(a),math.sin(c)*math.cos(a),math.sin(a)))*l/n;p.z=max(.01,p.z);P.append(p.copy());G.append(c)
    return P,G+[G[-1]]
v=lambda a,b:a+(b-a)*R.random()
V=lambda t,n=4:f'{t}{R.randrange(n)}'
def lavanda(x,y,g,l,z=.03,alza=.03,lado=.2):
    P,G=curva(x,y,z,g,l,alza,-alza*1.2,lado,60);tallo(P,l*.0055,l*.0032,'#.12')
    for i in (4,8,12,17):
        for s in(1,-1): hoja(V('lavhoja'),*P[i],G[i]+s*v(.3,.75),l*v(.16,.25),l*v(.016,.022),v(0,.5),v(-.5,.1),.2,v(-.6,.6),s*v(-.5,.2))
    for k,i in enumerate((35,41,44,47,50,52,54,56,58,60)):          # verticilos: uno separado abajo y la espiga
        e=(.75 if k==0 else 1)*(1-.05*k)
        for j in range(12 if k else 7):
            s=v(-1,1);a=G[i]+s*1.25;L=l*v(.046,.058)*e;q=P[i]+Vector((v(-1,1)*l*.004,v(-1,1)*l*.004,v(-.0,.02)*l));hoja(V('caliz'),q.x,q.y,max(.01,q.z),a,L,L*.55,v(-.3,.7),0,.2,0,0,0)
            if R.random()<.30: hoja(V('corola'),q.x+math.cos(a)*L*.8,q.y+math.sin(a)*L*.8,max(.01,q.z+.02*l*R.random()),a+v(-.4,.4),L*.62,L*.62,v(0,.9),0,.1,0,0,.03)
def romero(x,y,g,l,z=.05,alza=.05,lado=.3,ramas=True):
    n=62;P,G=curva(x,y,z,g,l,alza,-alza,lado,n);tallo(P,l*.009,l*.003,'#.02')
    for i in range(3,n+1):
        if R.random()<.05: continue
        e=(.62+.38*math.sin(math.pi*min(1,.25+i/n*.7)))*(1 if i<n-5 else .75)
        for j in range(3): s=R.choice((1,-1));hoja(V('romhoja'),*P[i],G[i]+s*v(.35,1.15)*(1-.35*i/n),l*v(.075,.115)*e,l*v(.0085,.0115),v(-.05,.9),v(-.7,.2),.15,v(-.8,.8),s*v(-.7,.15),.0)
    if ramas:
        for i in (12,22,31): romero(P[i].x,P[i].y,G[i]+R.choice((1,-1))*v(.45,.8),l*v(.28,.42),P[i].z,v(.05,.25),v(-.5,.5),False)
def cannabis(x,y,g,l,z=.05,alza=.15,giro=0):
    for a,e in((0,1),(.50,.92),(-.52,.90),(1.02,.68),(-1.0,.70),(1.75,.34),(-1.8,.36)): hoja(V('cana'),x,y,z,g+a+v(-.06,.06),l*e*v(.95,1.05),l*e*.205,alza+v(-.1,.2),v(-.5,-.1),.10,v(-.4,.4)+giro,v(-.25,.25),.02)
    P,G=curva(x,y,z,g+math.pi+v(-.2,.2),l*.55,-.05,0,v(-.5,.5),14);tallo(P,l*.009,l*.011,'#.10')
def bractea(x,y,z,g,l,abre=.5):
    for k in range(3): a=g+k*2.09+v(-.2,.2);hoja(V('bractea'),x,y,z,a,l*v(.9,1.08),l*.80,abre*v(.4,1.3),v(-.9,-.1),.10,v(-.3,.3),v(-.2,.2),.05)
    for k in range(2):
        a=g+v(0,6.28);P,G=curva(x,y,z+.03,a,l*.42,.5,-.3,.2,8);tallo(P,l*.018,l*.026,'#.30');hoja('corola'+str(k),P[-1].x-math.cos(a)*l*.09,P[-1].y-math.sin(a)*l*.09,P[-1].z,a,l*.2,l*.2,.2,0,.1)
def buganvilia(x,y,g,l,lado=.4,z=.05,alza=.06,T=1.):
    n=26;P,G=curva(x,y,z,g,l,alza,-alza*.6,lado,n,.08);tallo(P,l*.007,l*.003,'#.04')
    for i in range(3,n-8,3): s=1 if i%2 else -1;hoja(V('bhoja'),*P[i],G[i]+s*v(.6,1.2),T*v(1.0,1.5),T*v(.62,.85),v(0,.6),v(-.8,0),.12,v(-.5,.5),v(-.3,.3),.03);tallo([P[i],P[i]+Vector((math.cos(G[i]-s*1.1),math.sin(G[i]-s*1.1),.1))*T*.28],l*.0025,.001,'#.05')
    for k,i in enumerate((n,n-4,n-9,n-14)): Q=P[i];a=G[i]+(0 if not k else (1.25 if k%2 else -1.25))+v(-.2,.2);b=Vector((math.cos(a),math.sin(a),.12))*T*(v(.9,1.3) if k else .3);tallo([Q,Q+b],l*.0025,l*.002);bractea(Q.x+b.x,Q.y+b.y,Q.z+b.z,a+v(-.3,.3),T*v(1.25,1.6),v(.05,.3))
def helecho(x,y,g,l,z=.05,alza=.1,lado=.5):
    n=46;P,G=curva(x,y,z,g,l,alza,-alza*1.6,lado,n);tallo(P,l*.0062,l*.002,'#.04')
    for i in range(5,n+1):
        u=i/n;q=l*.165*math.sin(math.pi*min(1,.16+u*.83))**.75
        for s in(1,-1):
            if R.random()<.045: continue
            hoja(V('pinna'),*P[i],G[i]+s*(1.42-.55*u+v(-.06,.06)),q*v(.9,1.08),l*.0245*(1-.35*u),v(-.02,.35),v(-.5,.05),.12,v(-.5,.5),s*v(-.35,-.05),.02)
def platano(x,y,g,l,z=.1,alza=.05,lado=.15,t=None): hoja(t or V('platano'),x,y,z,g,l,l*.36,alza,-alza*2,-.05,v(-.15,.15),lado,.018);P,G=curva(x,y,z,g+math.pi,l*.2,0,0,.1,8);tallo(P,l*.014,l*.02,'#.03')
def agave(x,y,l,n=30,z=.0):
    for i in range(n): u=i/n;a=i*2.39996+v(-.08,.08);hoja(V('agave'),x-math.cos(a)*l*.05,y-math.sin(a)*l*.05,z+.02+.16*u*l,a,l*(1.05-.62*u)*v(.94,1.05),l*.36*(1-.42*u),.02+1.0*u**1.3,-.10-.5*u,.20,v(-.12,.12),v(-.12,.12),.004)
def magueyes(x,y,l):                                  # de perfil: abanico de pencas largas desde la piña
    for k,(a,e,z) in enumerate(((0,1.0,.05),(-.30,.97,.10),(.33,.95,.16),(-.62,.92,.05),(.68,.93,.08),(-.98,.84,.30),(1.05,.86,.35),(-1.36,.70,.12),(1.42,.72,.5),(.14,.72,.9),(-.17,.66,1.1))):
        g=math.pi/2+a;hoja('agave'+R.choice('02'),x+math.cos(g)*l*.05,y+math.sin(g)*l*.03,z,g,l*e*v(.97,1.03),l*.165*(1-.25*(k>8)),.02+.02*k,-.03*k*.3,.10,v(-.25,.25),-a*.16+v(-.05,.05),.004)
# ---- placas: ancho, alto en unidades (10 = ancho de referencia), px por unidad
def p_aroma():
    for x,g,l,z,a,k in((1.0,1.52,8.2,.02,.02,-.10),(2.0,1.70,8.6,.05,.05,.12),(3.3,1.42,7.4,.35,.10,-.25),(8.0,1.66,8.4,.03,.03,.16),(9.0,1.50,7.2,.5,.12,-.08),(6.9,1.80,6.2,.9,.10,.2)): lavanda(x,-.6,g,l,z,a,k)
def p_cbd(): cannabis(2.6,2.3,1.95,4.6,.05,.05);cannabis(7.9,6.4,.75,3.4,.7,.25);cannabis(8.3,1.9,-.5,2.6,.25,.1);cannabis(1.7,9.0,2.6,2.6,1.2,.2)
def p_cuidado(): buganvilia(14.6,9.8,3.75,9.4,-.55,.05,.05,1.45);buganvilia(-.4,.6,.55,7.0,.45,.2,.08,1.3);buganvilia(14.5,1.0,2.7,4.0,.3,.9,.05,1.2)
def p_micro(): magueyes(4.7,-.5,8.6);hoja('agave1',9.3,.9,.04,1.25,4.6,1.35,.02,-.02,.08,.1,.12,.004,.42);hoja('agave3',11.6,4.6,.5,1.9,5.4,1.05,.08,-.05,.1,.2,-.15,.004)
def p_tint(): platano(9.9,-.4,2.05,9.4,.05,.05,.25,'platano1');helecho(-.3,1.2,.95,8.6,.2,.12,-.35);helecho(10.2,8.8,3.5,5.2,.9,.05,.4)
def p_romero(): romero(1.1,-.5,1.38,10.4,.04,.03,.14);romero(8.3,-.6,1.72,12.6,.05,.04,-.10);romero(9.6,-.4,1.60,9.2,.55,.10,.32);romero(4.6,-.6,1.20,7.0,.9,.10,-.2)
PL=dict(aroma=(10,10,150,p_aroma,5),cbd=(10,10,120,p_cbd,8),cuidado=(14,10,130,p_cuidado,4),micro=(12,10,130,p_micro,2),tint=(10,10,140,p_tint,6),romero=(10,12,150,p_romero,9))
sc.render.engine='CYCLES';sc.cycles.samples=32 if PRUEBA else 160;sc.cycles.use_denoising=True;sc.cycles.transparent_max_bounces=96;sc.cycles.max_bounces=1;sc.cycles.diffuse_bounces=0
sc.view_settings.view_transform='Raw';sc.render.image_settings.color_mode='BW';sc.render.image_settings.color_depth='16'
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.20
for n in [a for a in A if a in PL]:
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    W,H,px,f,s=PL[n];R.seed(s);f()
    me=bpy.data.meshes.new('papel');me.from_pydata([(-30,-30,0),(50,-30,0),(50,50,0),(-30,50,0)],[],[(0,1,2,3)]);o=bpy.data.objects.new('papel',me);sc.collection.objects.link(o);m=bpy.data.materials.new('p');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.8,.8,.8,1);m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0;me.materials.append(m)
    l=bpy.data.lights.new('sol','SUN');l.energy=2.35;l.angle=math.radians(6);o=bpy.data.objects.new('sol',l);o.rotation_euler=(math.radians(-16),math.radians(-19),0);sc.collection.objects.link(o)
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=max(W,H);o=bpy.data.objects.new('c',c);o.location=(W/2,H/2,40);sc.collection.objects.link(o);sc.camera=o
    e=.5 if PRUEBA else 1;sc.render.resolution_x=int(W*px*e);sc.render.resolution_y=int(H*px*e);sc.render.filepath=f'{D}/placas/{n}.png';bpy.ops.render.render(write_still=True)
