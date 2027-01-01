# Cuchara sopera para la huella de «30 ml»: python cuch.py -> esp/cuch.png
from PIL import Image,ImageDraw,ImageFilter
i=Image.new('L',(520*2,1600*2),255);d=ImageDraw.Draw(i)
d.ellipse((120,60,920,1160),fill=0);d.polygon([(400,1060),(640,1060),(575,1500),(465,1500)],fill=0);d.polygon([(465,1480),(575,1480),(600,2700),(620,3060),(420,3060),(440,2700)],fill=0);d.ellipse((420,2960,620,3160),fill=0)
i.filter(ImageFilter.GaussianBlur(14)).point(lambda v:0 if v<118 else 255 if v>138 else (v-118)*255//20).resize((520,1600),Image.LANCZOS).save('esp/cuch.png')
