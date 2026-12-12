"""Arma muestras/d.html en un solo archivo. Antes: node retratos.mjs. Uso: python construir.py"""
import base64, csv, html, io, json, re, subprocess
from pathlib import Path
from PIL import Image

AQUI = Path(__file__).resolve().parent
M = AQUI.parents[1]
R = M.parent


def b64(d, t):
    return f'data:{t};base64,' + base64.b64encode(d).decode()


def webp(im, q=84):
    b = io.BytesIO()
    im.save(b, 'WEBP', quality=q, method=6)
    return b64(b.getvalue(), 'image/webp')


def fuente(n):
    return b64((AQUI.parent / 'fuentes' / n).read_bytes(), 'font/woff2')


d = json.loads(subprocess.run(['node', '--input-type=module', '-e', "const d=await import('./datos.js');console.log(JSON.stringify(d))"], cwd=AQUI, check=True, capture_output=True, text=True, encoding='utf-8').stdout)
PAL, LINEAS, PRODS = d['PALETAS'], d['LINEAS'], d['PRODUCTOS']
OSC = json.loads((AQUI / 'oscuro.json').read_text('utf-8'))  # lo genera oscuro.py
filas = {f['slug']: f for f in csv.DictReader(open(R / 'datos/productos.csv', encoding='utf-8-sig')) if f['slug']}
faltan = {s for s, f in filas.items() if f['se_vende'] == 'si'} - {p['slug'] for p in PRODS}
assert not faltan, faltan
prod, fotos = {}, {}
for p in PRODS:
    s, f = p['slug'], filas[p['slug']]
    im = Image.open(AQUI / 'retratos' / f'{s}.png').convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 24)).getbbox())
    im.thumbnail((460, 560), Image.LANCZOS)
    fotos[s] = webp(im, 82)
    prod[s] = dict(nombre=re.sub(r'(\d)(mg|g)\b', r'\1 \2', f['nombre']), precio=int(float(f['precio_mxn'])), descripcion=f['descripcion_propuesta'], uso=f['modo_de_uso'],
                   lineaNombre=f['linea'], contenido=p['neto'] + ', según la etiqueta' if p.get('neto') else 'Por confirmar', tam=im.size)


def viste(pal):
    return ';'.join(f'--{k}:{v}' for k, v in PAL[pal].items()) + ';' + ';'.join(f'--o-{k}:{v}' for k, v in OSC['paletas'][pal].items())


def ico(n):
    return f'<svg class="i" aria-hidden="true"><use href="#i-{n}"/></svg>'


def img(s, clase='', alt=''):
    w, h = prod[s]['tam']
    return f'<img{clase} src="{fotos[s]}" alt="{alt}" width="{w}" height="{h}" decoding="async">'


AGREGA = (f'<span class="agregador" data-slug="@"><button class="boton" data-mas>{ico("bolsa")}Agregar</button><span class="contador" role="group" aria-label="Cantidad" hidden>'
          f'<button data-menos>{ico("menos")}</button><span>0</span><button data-mas>{ico("mas")}</button></span></span>')
corto = lambda l: l.get('corto', l['nombre'])
de = lambda l: [p for p in PRODS if p['linea'] == l['id']]


def patio(l):
    n = ''.join(f'<button class="nicho" data-slug="{p["slug"]}" aria-pressed="false" aria-label="{html.escape(p["corto"])}" style="{viste(p["paleta"])}"><span class="arco">{img(p["slug"])}</span></button>' for p in de(l))
    return (f'<section class="paso" id="{l["id"]}" aria-label="Patio de {l["nombre"]}"><div class="fijo"><div class="rotulo"><div class="lamina"><div class="guia"><span data-lugar></span><div><button class="redondo fav" data-fav="" aria-pressed="false" aria-label="Guardar">{ico("corazon")}</button><button class="redondo" data-ir="-1" aria-label="Anterior">{ico("izq")}</button>'
            f'<button class="redondo" data-ir="1" aria-label="Siguiente">{ico("der")}</button></div></div><h2></h2><p class="texto"></p><div class="compra"><span class="precio"></span>{AGREGA}<button class="boton suave" aria-label="Ver de cerca" data-ficha>{ico("giro")}<span>Ver de cerca</span></button></div>'
            f'<div class="nichos" role="group" aria-label="Productos de {l["nombre"]}">{n}</div></div></div></div></section>')


def pieza(p):
    s, n = p['slug'], html.escape(prod[p['slug']]['nombre'])
    return (f'<article class="pieza" data-slug="{s}" data-linea="{p["linea"]}" style="{viste(p["paleta"])}"><button class="vitrina" aria-label="Ver de cerca {n}">{img(s, " class=sombra")}{img(s)}<span class="ver">{ico("giro")}</span></button>'
            f'<button class="fav" data-fav="{s}" aria-pressed="false" aria-label="Guardar {n}">{ico("corazon")}</button><div class="abajo"><h4>{n}</h4><div class="fila"><span class="precio">${prod[s]["precio"]}</span>{AGREGA.replace("@", s)}</div></div></article>')


def estante(i, l):
    return (f'<section class="estante" data-linea="{l["id"]}" aria-labelledby="e-{l["id"]}" style="{viste(l["paleta"])}"><div class="cab-linea">'
            f'<div class="etiqueta"><h3 id="e-{l["id"]}">{l["nombre"]}</h3><p>{l["lema"]}</p><a class="boton" href="#{l["id"]}">Entrar al patio</a></div><span class="frascos">{"".join(f'<img data-de="{p["slug"]}" alt="">' for p in de(l)[:3])}</span></div>{"".join(pieza(p) for p in de(l))}</section>')



sal = AQUI / 'app.min.js'
subprocess.run(['node', '-e', "require(process.argv[1]).buildSync({entryPoints:['app.js'],bundle:true,minify:true,format:'iife',target:'es2022',outfile:process.argv[2],alias:{three:process.argv[3]},legalComments:'none',logLevel:'warning'})",
                str(R / 'web/node_modules/esbuild'), str(sal), 'C:/dev/iroFactory/shared/vendor/three/three.module.min.js'], cwd=AQUI, check=True)
quietas = ''.join(f'<img src="{webp(Image.open(f).convert("RGB"), 74)}" alt=""{" class=ve" if i == 0 else ""}>' for i, f in enumerate(sorted((AQUI / 'quietas').glob('*.png'))))
logo = Image.open(R / 'fotos/originales/logo.png').convert('RGBA')
logo.thumbnail((360, 360))
piezas = {
    'YOUNG': fuente('young-serif-400.woff2'), 'SWASHED': fuente('sansita-swashed-var.woff2'), 'ARCHIVO': fuente('archivo-var.woff2'),
    'LOGO': webp(logo, 92), 'FOTOS': quietas, 'PATIOS': '\n  '.join(patio(l) for l in LINEAS), 'PIEZAS': ''.join(estante(i, l) for i, l in enumerate(LINEAS)), 'AGREGADOR': AGREGA.replace('data-slug="@"', 'data-slug=""'),
    'RUTA': ''.join(f'<a href="#{l["id"]}" style="{viste(l["paleta"])}"><span>{corto(l)}</span></a>' for l in LINEAS),
    'PUERTAS': ''.join(f'<a class="puerta" href="#{l["id"]}" style="{viste(l["paleta"])}"><span class="arco">{img(l["inicial"])}</span><span>{corto(l)}</span></a>' for l in LINEAS),
    'FILTROS': f'<button class="ficha-pieza" data-f="" aria-pressed="true" style="--fondo:var(--tinta);--texto:var(--papel)">Todos <b>{len(PRODS)}</b></button>' + ''.join(f'<button class="ficha-pieza" data-f="{l["id"]}" aria-pressed="false" style="{viste(l["paleta"])}">{l["nombre"]} <b>{len(de(l))}</b></button>' for l in LINEAS),
    'TEMA_O': ';'.join(f'--{k}:{v}' for k, v in OSC['raiz'].items()) + ';' + ';'.join(f'--{k}:{v}' for k, v in OSC['paletas']['rojo'].items()) + ';' + ';'.join(f'--pm{i + 1}:{OSC["paletas"][n]["muro"]}' for i, n in enumerate(['rojo', 'rosa', 'sol', 'lila', 'naranja'])),
    'DATOS': json.dumps(dict(productos=prod, fotos=fotos, agregador=AGREGA, oscuro=OSC), ensure_ascii=False).replace('</', '<\\/'), 'JS': sal.read_text('utf-8').replace('</script', '<\\/script'),
}
t = (AQUI / 'pagina.html').read_text('utf-8')
for k, v in piezas.items():
    t = t.replace(f'@@{k}@@', v)
t = t.replace('data-slug="@"', 'data-slug=""')
sal.unlink()
(M / 'd.html').write_text(t, 'utf-8', newline='\n')
print('d.html', len(t) // 1024, 'KB,', len(PRODS), 'productos')
