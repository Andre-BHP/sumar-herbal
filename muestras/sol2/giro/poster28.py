import glob,os;from PIL import Image
S='../../web/public/img/sol2/g/';os.makedirs(S,exist_ok=True);t=[0,0]
for f in glob.glob('f/g28/*.png'):
    i=Image.open(f);s=os.path.basename(f)[:-4]
    for k,(w,n) in enumerate(((820,''),(1300,'-g'))): g=f'{S}{s}{n}.webp';i.resize((w,w*4//3),Image.LANCZOS).save(g,quality=76,alpha_quality=70,method=6);t[k]+=os.path.getsize(g)
print(t[0]//28672,t[1]//28672,'KB en promedio')
c=Image.new('RGB',(2000,800),'#c9a');L=sorted(glob.glob('f/g28/*.png'))
for k,f in enumerate(L): i=Image.open(f).resize((198,264));c.paste(i,(k%10*200,k//10*266),i)
c.save('f/a10.png')
