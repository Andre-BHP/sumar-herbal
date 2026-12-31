# bash placas.sh [prueba] nombre...
"C:/dev/Recursos/blender/blender-5.2.6-windows-x64/blender.exe" -b --factory-startup -P placas.py -- "$@" 2>&1 | grep -iE "error|traceback|line " | head
python - <<'P'
from PIL import Image;import numpy as np,os
o=Image.new('L',(1830,1830),128);x=y=0
for n in ['tint','romero','aroma','micro','cuidado','cbd']:
    if not os.path.exists(f'placas/{n}.png'): continue
    a=np.asarray(Image.open(f'placas/{n}.png')).astype(float);a=a/np.percentile(a,99.5);j=Image.fromarray((a.clip(0,1)**(1/2.2)*255).astype('uint8'));j=j.resize((int(j.width*600/j.height),600),Image.LANCZOS)
    if x+j.width>1830:x=0;y+=610
    o.paste(j,(x,y));x+=j.width+8
o.save('placas_hoja.png')
P
