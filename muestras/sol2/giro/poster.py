# python giro/poster.py slug hoja : imagen del frasco con su sombra, en dos tamaños
import sys,subprocess,os;from PIL import Image
s,h=sys.argv[1:3];subprocess.run(['node','giro/poster.mjs',s,'1500',h]);i=Image.open(f'f/giro_{s}_1500.png')
for w in(1500,900): i.resize((w,w*4//3),Image.LANCZOS).save(f'f/giro_{s}_{w}.webp',quality=82,method=6)
print(i.getbbox(),[os.path.getsize(f'f/giro_{s}_{w}.webp')//1024 for w in(1500,900)],'KB')
