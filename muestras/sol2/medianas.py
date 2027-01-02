# La impresión a 352 px para celulares de pantalla sencilla: entre la chica y la grande había un salto de hasta 30 KB. Después de impresiones.py: python medianas.py -> web/public/img/sol2/i/<slug>-m.webp
import json, os
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'web')
t = 0
for sl, (w, h, g) in json.load(open(R + '/src/sol/impresiones.json', encoding='utf-8')).items():
    if w < 340 and g > 420:  # la misma regla que Impresion.tsx
        i = Image.open(f'{R}/public/img/sol2/i/{sl}-g.webp').convert('RGB'); f = f'{R}/public/img/sol2/i/{sl}-m.webp'
        i.resize((352, round(i.height * 352 / i.width)), Image.LANCZOS).save(f, quality=70, method=6); t += 1; print(sl, os.path.getsize(f) // 1024, os.path.getsize(f.replace('-m.', '-g.')) // 1024)
print(t)
