import sys;from PIL import Image
n=sys.argv[1];i=Image.open(f'f/{n}_foto.png').convert('RGB');W,H=i.size
if n.endswith('_m') or W<1000:
    k=int(sys.argv[2]) if len(sys.argv)>2 else 5;h=-(-H//k);w=390;o=Image.new('RGB',(k*(w+8),h*w//W),'#888');[o.paste(i.crop((0,j*h,W,min(H,(j+1)*h))).resize((w,(min(H,(j+1)*h)-j*h)*w//W),Image.LANCZOS),(j*(w+8),0)) for j in range(k)];o.save('f/v1.png')
else:
    i.crop((0,0,W,900)).save('f/v1.png');a=i.crop((0,900,W,H));h=(H-900)//2;w=720;o=Image.new('RGB',(1450,h*w//W),'#888');[o.paste(a.crop((0,j*h,W,(j+1)*h)).resize((w,h*w//W),Image.LANCZOS),(j*730,0)) for j in(0,1)];o.save('f/v2.png')
