from imp import *
import time;t=time.time()
h=Lam(1440,900,1,3)
# negativo grande, con dos pigmentos que se encuentran
h.tapa('lav1',300,980,900,8,(0,3));h.tapa('magu',900,900,620,-6,(0,10))
h.pig('aro',h.pol([(-80,-80),(620,-80),(420,980),(-80,980)]),1.05,'mojado',1,g=80)
h.pig('mic',h.eli(900,520,420,330,10),1.,'mojado',2,g=10,charco=.8)
h.pig('cbd',h.pol([(1130,-60),(1500,-60),(1500,500),(1060,420)]),.9,'seco',3,g=100)
h.nuevo();h.contra('tin','hel1',1250,930,560,22,1.);h.contra('cui','bug2',1090,840,330,-10,1.)
for i in range(5): h.gota('mic',620+i*46,70,13+i*2,.4+.3*i,i)
h.frasco('aromazen-lavanda-cbd',420,520,520,-14);h.prensada('lav2',330,860,640,24,9,'#2a2230')
h.frasco('microdosis-relax',980,560,420,0)
h.fin('prueba.png');print(time.time()-t)
