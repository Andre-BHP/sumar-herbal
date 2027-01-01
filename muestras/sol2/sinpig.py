# Prueba 4 de la sección 6: la misma composición sin nada de pigmento. python sinpig.py -> f/sp_*.webp
from pc import *
from pa import celular as cA,pinta_m
Lam.pig=lambda s,*a,**k:None
def corre(p,g):
    p.n='sp_'+p.n;p.hazlo(g,50)
if __name__=='__main__':
    for a in sys.argv[1:]:
        if a=='pa_m': corre(cA(),pinta_m)
        elif a=='bo_m': p=bolsa_m('bo_m',LIN3,1000,300);corre(p,pbolsa_m(p))
        else: f,g,q=T[a];corre(f(),g)
