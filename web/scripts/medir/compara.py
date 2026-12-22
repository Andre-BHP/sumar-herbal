# Compara las fotos de dos corridas de banco.mjs: diferencia media, máxima y % de pixeles que cambian de más.
# Uso: python scripts/medir/compara.py antes nuevo [carpeta para las diferencias x8]
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
a, b = Path(sys.argv[1]), Path(sys.argv[2])
sal = Path(sys.argv[3]) if len(sys.argv) > 3 else None
for f in sorted(b.glob('*.png')):
    if not (a / f.name).exists(): continue
    A, B = [Image.open(d / f.name).convert('RGB') for d in (a, b)]
    if A.size != B.size: print(f.name, 'tamaño distinto', A.size, B.size); continue
    d = np.abs(np.asarray(A, int) - np.asarray(B, int)).max(2)
    # Sin el grano: lo que de verdad vería una persona.
    s = np.abs(np.asarray(A.filter(ImageFilter.GaussianBlur(2)), int) - np.asarray(B.filter(ImageFilter.GaussianBlur(2)), int)).max(2)
    print(f'{f.name}: media {d.mean():.2f}, max {d.max()}, >8: {(d > 8).mean() * 100:.2f} %; suavizada max {s.max()}, >4: {(s > 4).mean() * 100:.2f} %')
    if sal: sal.mkdir(parents=True, exist_ok=True); Image.fromarray(np.clip(d * 8, 0, 255).astype('uint8')).save(sal / f.name)
