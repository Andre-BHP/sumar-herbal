# python hoja.py salida.png alto fila fila ...   (fila = a.png,b.png,...)
import sys; from PIL import Image
s,h,*f=sys.argv[1:];h=int(h);G=14;rs=[]
for r in f:
    im=[Image.open(x).convert('RGB') for x in r.split(',')];im=[i.resize((round(i.width*h/i.height),h),Image.LANCZOS) for i in im];R=Image.new('RGB',(sum(i.width+G for i in im)-G,h),'#fff');x=0
    for i in im:R.paste(i,(x,0));x+=i.width+G
    rs.append(R)
H=Image.new('RGB',(max(r.width for r in rs),len(rs)*(h+G)-G),'#fff')
for k,r in enumerate(rs):H.paste(r,(0,k*(h+G)))
H.save(s)
