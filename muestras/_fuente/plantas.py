"""Láminas botánicas dibujadas por código, en un solo estilo (tinta con aguada). Devuelven SVG."""
import math
import random


def _p(x, y):
    return f"{x:.1f} {y:.1f}"


def _giro(x, y, a, ox=0, oy=0):
    c, s = math.cos(a), math.sin(a)
    return ox + x * c - y * s, oy + x * s + y * c


def _bez(p0, p1, p2, p3, t):
    u = 1 - t
    f = lambda i: u**3 * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t**3 * p3[i]
    g = lambda i: 3 * u * u * (p1[i] - p0[i]) + 6 * u * t * (p2[i] - p1[i]) + 3 * t * t * (p3[i] - p2[i])
    return f(0), f(1), math.atan2(g(1), g(0))


def _hoja_lineal(x, y, a, largo, ancho, r):
    """Hoja angosta de lavanda o romero: contorno y nervio."""
    com = r.uniform(-0.12, 0.12) * largo
    pts = [(0, 0), (largo * .3, -ancho + com * .3), (largo * .75, -ancho * .8 + com), (largo, com), (largo * .75, ancho * .5 + com), (largo * .3, ancho * .7 + com * .3)]
    q = [_giro(px, py, a, x, y) for px, py in pts]
    d = f"M{_p(*q[0])}C{_p(*q[1])} {_p(*q[2])} {_p(*q[3])}C{_p(*q[4])} {_p(*q[5])} {_p(*q[0])}Z"
    n1, n2 = _giro(largo * .45, com * .35, a, x, y), _giro(largo * .93, com * .95, a, x, y)
    return d, f"M{_p(*q[0])}Q{_p(*n1)} {_p(*n2)}"


def lavanda(semilla=4, tallos=7):
    r = random.Random(semilla)
    trazo, hojas, nervios, flores = [], [], [], []
    base = (300, 770)
    for i in range(tallos):
        k = (i - (tallos - 1) / 2) / ((tallos - 1) / 2)
        altura = 640 - abs(k) ** 1.5 * 170 - r.uniform(0, 60) - (34 if i % 2 else 0)
        p0 = (base[0] + k * 16, base[1])
        p3 = (base[0] + k * 225 + r.uniform(-12, 12), base[1] - altura)
        p1 = (base[0] + k * 30, base[1] - altura * .4)
        p2 = (base[0] + k * 150, base[1] - altura * .72)
        trazo.append(f"M{_p(*p0)}C{_p(*p1)} {_p(*p2)} {_p(*p3)}")
        for t in (.17, .29, .41, .52):
            x, y, a = _bez(p0, p1, p2, p3, t + r.uniform(-.02, .02))
            largo = 92 * (1 - t * .75) * r.uniform(.85, 1.1)
            for lado in (-1, 1):
                if abs(k) < .4 and t < .2 and lado * (k or 1) < 0:
                    continue
                d, n = _hoja_lineal(x, y, a + lado * r.uniform(.42, .62), largo, 4.6, r)
                hojas.append(d)
                nervios.append(n)
        verticilos = [.66] + [.76 + j * .031 for j in range(8)]
        for j, t in enumerate(verticilos):
            x, y, a = _bez(p0, p1, p2, p3, min(t, .995))
            escala = (1.0 if j else .8) * (1 - max(0, j - 4) * .1)
            for m in range(6):
                ang = (m - 2.5) * .42
                largo = 23 * escala * r.uniform(.9, 1.1)
                w = 5.4 * escala
                aa = a + ang
                ox, oy = _giro(0, (m - 2.5) * 1.9, a, x, y)
                q = [_giro(px, py, aa, ox, oy) for px, py in [(0, 0), (largo * .35, -w), (largo * .8, -w), (largo, -w * .35), (largo * 1.05, 0), (largo, w * .35), (largo * .8, w), (largo * .35, w)]]
                d = f"M{_p(*q[0])}C{_p(*q[1])} {_p(*q[2])} {_p(*q[3])}L{_p(*q[4])} {_p(*q[5])}C{_p(*q[6])} {_p(*q[7])} {_p(*q[0])}Z"
                c1, c2 = _giro(largo * .25, 0, aa, ox, oy), _giro(largo * .8, 0, aa, ox, oy)
                flores.append((770 - y, d, f"M{_p(*c1)}L{_p(*c2)}", r.random()))
                if r.random() < .42:
                    fx, fy = _giro(largo * 1.12, 0, aa, ox, oy)
                    pet = ""
                    for b in (-.95, -.3, .35, .95):
                        ex, ey = _giro(7.5 * escala, 0, aa + b, fx, fy)
                        u1, u2 = _giro(5 * escala, -4 * escala, aa + b, fx, fy), _giro(5 * escala, 4 * escala, aa + b, fx, fy)
                        pet += f"M{_p(fx, fy)}Q{_p(*u1)} {_p(ex, ey)}Q{_p(*u2)} {_p(fx, fy)}Z"
                    flores.append((772 - y, pet, "", 2))
    flores.sort(key=lambda f: f[0])
    s = ['<svg viewBox="0 0 600 800" class="lamina" role="img" aria-label="Lámina de lavanda dibujada en tinta">']
    s.append('<g class="tallo">' + "".join(f'<path pathLength="1" d="{d}"/>' for d in trazo) + "</g>")
    s.append('<g class="hojas">' + "".join(f'<path style="--t:{i / len(hojas):.2f}" d="{d}"/>' for i, d in enumerate(hojas)) + f'<path class="nervio" d="{"".join(nervios)}"/></g>')
    s.append('<g class="flores">')
    for h, d, ner, tono in flores:
        cl = "corola" if tono == 2 else ("caliz-a" if tono < .55 else "caliz-b")
        s.append(f'<path class="{cl}" style="--t:{max(0, min(1, (h - 300) / 400)):.2f}" d="{d}"/>')
        if ner:
            s.append(f'<path class="costilla" style="--t:{max(0, min(1, (h - 300) / 400)):.2f}" d="{ner}"/>')
    s.append("</g></svg>")
    return "".join(s)


def _foliolo(a, largo, ancho, dientes, ox, oy):
    izq, der = [], []
    for i in range(dientes + 1):
        t = i / dientes
        w = ancho * math.sin(math.pi * min(1, t ** .8)) ** .9
        x = largo * t
        izq += [(x, -w), (x + largo * .035, -w * 1.18 - .5)] if 0 < i < dientes else [(x, 0)]
        der += [(x, w), (x + largo * .035, w * 1.18 + .5)] if 0 < i < dientes else [(x, 0)]
    q = [_giro(x, y, a, ox, oy) for x, y in izq] + [_giro(x, y, a, ox, oy) for x, y in reversed(der)]
    d = "M" + "L".join(_p(*p) for p in q) + "Z"
    n = f"M{_p(ox, oy)}L{_p(*_giro(largo * .96, 0, a, ox, oy))}"
    for i in range(1, dientes):
        t = i / dientes
        w = ancho * math.sin(math.pi * min(1, t ** .8)) ** .9
        for lado in (-1, 1):
            n += f"M{_p(*_giro(largo * (t - .05), 0, a, ox, oy))}L{_p(*_giro(largo * (t + .025), lado * w * .95, a, ox, oy))}"
    return d, n


def canamo():
    s = ['<svg viewBox="0 0 600 800" class="lamina" role="img" aria-label="Lámina de una hoja de cáñamo dibujada en tinta">']
    s.append('<g class="tallo"><path pathLength="1" d="M300 470C302 560 292 660 306 772"/></g><g class="hojas">')
    for ang, largo in [(-152, 130), (-28, 130), (-133, 235), (-47, 235), (-112, 320), (-68, 320), (-90, 380)]:
        d, n = _foliolo(math.radians(ang), largo, largo * .084, max(8, int(largo / 20)), 300, 470)
        s.append(f'<path style="--t:.4" d="{d}"/><path class="nervio" d="{n}"/>')
    s.append("</g></svg>")
    return "".join(s)


def pendiente(variante=0):
    """Silueta punteada: la planta todavía no está confirmada, así que no se dibuja ninguna especie."""
    r = random.Random(variante + 2)
    s = ['<svg viewBox="0 0 600 800" class="lamina pendiente" role="img" aria-label="Espacio para la lámina: planta por confirmar">']
    p0, p1, p2, p3 = (300, 760), (280, 560), (330, 340), (300, 130)
    s.append(f'<path d="M{_p(*p0)}C{_p(*p1)} {_p(*p2)} {_p(*p3)}"/>')
    for i, t in enumerate([.28, .42, .56, .7, .83] if variante == 0 else [.3, .5, .7]):
        x, y, a = _bez(p0, p1, p2, p3, t)
        for lado in (-1, 1):
            largo = (190 if variante else 150) * (1 - t * .45)
            ancho = largo * (.34 if variante else .2)
            aa = a + lado * r.uniform(.75, .95)
            q = [_giro(px, py, aa, x, y) for px, py in [(0, 0), (largo * .3, -ancho), (largo * .8, -ancho * .7), (largo, 0), (largo * .8, ancho * .7), (largo * .3, ancho)]]
            s.append(f'<path d="M{_p(*q[0])}C{_p(*q[1])} {_p(*q[2])} {_p(*q[3])}C{_p(*q[4])} {_p(*q[5])} {_p(*q[0])}Z"/>')
    s.append("</svg>")
    return "".join(s)
