import glob,os,sys;from PIL import Image,ImageDraw
G=sorted(glob.glob('esp/*.png'));o=Image.new('L',(1900,1240),128);d=ImageDraw.Draw(o);x=y=0
for g in G:
    a=Image.open(g).convert('L');a=a.resize((int(a.width*405/a.height),405),Image.LANCZOS)
    if x+a.width>1900:x=0;y+=412
    o.paste(a,(x,y));d.text((x+4,y+4),os.path.basename(g)[:-4],fill=0);x+=a.width+5
o.save('esp_hoja.png')
