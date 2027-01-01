# junta fotos en una sola imagen para mirarlas: python v5.py salida alto nombre[:y0:y1] ...
import sys;from PIL import Image
o,H=sys.argv[1],int(sys.argv[2]);L=[]
for a in sys.argv[3:]:
    n,*r=a.split(':');i=Image.open(f'f/{n}_foto.png').convert('RGB');k=i.width/(1440 if n.endswith('_e') else 390);i=i.crop((0,int(int(r[0])*k),i.width,min(i.height,int(int(r[1])*k)))) if r else i;L.append(i.resize((i.width*H//i.height,H),Image.LANCZOS))
c=Image.new('RGB',(sum(i.width+10 for i in L),H),'#777');x=0
for i in L: c.paste(i,(x,0));x+=i.width+10
c.save(o);print(c.size)
