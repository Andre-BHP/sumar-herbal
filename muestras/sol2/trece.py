# Las trece sin frasco ni nombre: python trece.py -> f/t13_*.png
from imp import *;from recetas import *
for i,(s,r) in enumerate(R.items()):
    if i<13: h=Lam(318,400,1,40+i);imprime(h,r,318,400,sem=i+1);sale(h.fin(f'f/t13_{i}.webp',80),f'f/t13_{i}.png')
