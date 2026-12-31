from PIL import Image
o=Image.new('RGB',(2000,1290),'#999')
for k,(x,y) in zip(['portada','producto','panel'],((0,0),(0,645),(1010,0))): o.paste(Image.open(f'l_{k}.png').convert('RGB').resize((1000,625),Image.LANCZOS),(x,y))
x=1010
for k in ['portada_m','producto_m','panel_m']: i=Image.open(f'l_{k}.png').convert('RGB').crop((0,0,780,1688));i=i.resize((int(780*640/1688),640),Image.LANCZOS);o.paste(i,(x,645));x+=310
o.save('todo.png')
