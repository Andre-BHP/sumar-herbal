'use client'
/**
 * La portada «El patio» (muestra D) en la tienda real. Es el app.js de la muestra con tres cambios:
 * la bolsa es la del carrito de la tienda, el tema lo controla TemaProvider, y la escena se destruye
 * al salir de la portada. El HTML lo arma el servidor (plantilla.ts) con los productos de la base.
 */
import { useEffect, useRef } from 'react'
import { useCarrito, type LineaCarrito } from '@/tienda/carrito'
import type { Aviso, Patio3D } from './puente'
import { apunta, modo } from './modo.js'
import { semitono, topografia } from './fondos.js'
import { trazos } from './trazos'
import { calienta } from './calienta.js'
import { LINEAS, PALETAS, PRODUCTOS } from './datos.js'
import type { DatosPatio } from './plantilla'

type P = (typeof PRODUCTOS)[number] & DatosPatio['productos'][string]

const V3D = process.env.NEXT_PUBLIC_V3D ?? ''

export function Patio({ datos, children }: { datos: DatosPatio; children: React.ReactNode }) {
  const raizRef = useRef<HTMLDivElement>(null)
  const carrito = useCarrito()
  const cr = useRef(carrito)
  cr.current = carrito
  const pintar = useRef<() => void>(() => {})

  useEffect(() => {
    const raiz = document.documentElement
    const caja = raizRef.current!
    const $ = <E extends Element = HTMLElement>(q: string, e: ParentNode = document) =>
      e.querySelector(q) as E
    const $$ = <E extends Element = HTMLElement>(q: string, e: ParentNode = caja) =>
      [...e.querySelectorAll(q)] as E[]
    const D = datos
    const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches
    // Equipos con pocos núcleos: la calidad de celular aunque la pantalla sea grande.
    // Imagen fija de un patio: se pide la primera vez que se muestra.
    const trae = (f: HTMLImageElement) => {
      const delTema = f.classList.contains(document.documentElement.classList.contains('oscuro') ? 'noche' : 'dia')
      if (delTema && f.dataset.src) {
        const vertical = matchMedia('(max-aspect-ratio:19/20),(max-width:820px) and (max-aspect-ratio:13/10)').matches
        if (!vertical) f.srcset = f.dataset.srcset ?? ''
        f.src = vertical ? f.dataset.src.replace('.webp', '-v.webp') : f.dataset.src
        delete f.dataset.src
      }
    }
    const muestra = (f: HTMLImageElement, si: boolean) => {
      if (si) trae(f)
      if (f.classList.contains('ve') !== si) f.classList.toggle('ve', si)
    }
    const { celular } = modo(V3D)
    const movil = celular || innerWidth <= 820 || (navigator.hardwareConcurrency || 8) <= 4
    const lineas = (
      LINEAS as unknown as { id: string; nombre: string; paleta: string; inicial: string }[]
    ).filter((l) => $(`#${l.id}`, caja))
    const prods = (PRODUCTOS as P[])
      .filter((p) => D.productos[p.slug])
      .map((p) => ({ ...p, ...D.productos[p.slug] })) as P[]
    const por = (s: string) => prods.find((p) => p.slug === s)!
    // Sin toLocaleString: la primera llamada carga los datos de idioma (0.1 s con CPU 4x).
    const pesos = (n: number) => '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/, ',')
    const deLinea = (id: string) => prods.filter((p) => p.linea === id)
    const indice = (id: string) => lineas.findIndex((l) => l.id === id)
    const actual: Record<string, string> = Object.fromEntries(
      lineas.map((l) => [
        l.id,
        prods.some((p) => p.slug === l.inicial) ? l.inicial : deLinea(l.id)[0].slug,
      ]),
    )
    const PAL = PALETAS as Record<string, Record<string, string>>
    const viste = (e: HTMLElement, p: { paleta: string }) => {
      const a = PAL[p.paleta],
        o = (D.oscuro.paletas as Record<string, Record<string, string>>)[p.paleta]
      for (const k in a)
        for (const [n, v] of [['--' + k, a[k]], ['--o-' + k, o[k]]])
          if (e.style.getPropertyValue(n) !== v) e.style.setProperty(n, v)
    }
    // Solo se toca lo que cambia: el HTML ya llega escrito (plantilla.ts) y volver a poner lo mismo obliga a acomodar de nuevo.
    const escribe = (e: Node, t: string) => {
      if (e.textContent !== t) e.textContent = t
    }
    const pon = (e: Element, k: string, v: string) => {
      if (e.getAttribute(k) !== v) e.setAttribute(k, v)
    }
    const N = lineas.length
    let patio: Patio3D | null = null
    let vivo = true
    // El 3D ya está a la vista. Mientras se arma o se prueba oculto, lo que se mueve son las imágenes.
    const hay3d = () => !!patio && raiz.classList.contains('con3d')
    const limpiar: (() => void)[] = []
    // Todo lo que se escucha se suelta junto al salir (y en el doble montaje de desarrollo).
    const ac = new AbortController()
    limpiar.push(() => ac.abort())
    const escucha = (el: EventTarget, t: string, f: (e: any) => void, captura?: boolean) =>
      el.addEventListener(t, f, { capture: !!captura, signal: ac.signal })
    const en = <K extends keyof WindowEventMap>(
      t: K,
      f: (e: WindowEventMap[K]) => void,
      o?: AddEventListenerOptions,
    ) => {
      addEventListener(t, f, o)
      limpiar.push(() => removeEventListener(t, f, o))
    }
    const enDoc = (t: string, f: (e: Event) => void, o?: AddEventListenerOptions | boolean) => {
      document.addEventListener(t, f, o)
      limpiar.push(() => document.removeEventListener(t, f, o))
    }

    // Recorrido: el scroll mueve la cámara de patio en patio.
    const pasos = $$('.paso'),
      fotos = $$<HTMLImageElement>('.escena img'),
      ruta = [...document.querySelectorAll<HTMLAnchorElement>('.ruta a')]
    $$<HTMLImageElement>('.frascos img').forEach((i) => {
      i.loading = 'lazy'
      i.decoding = 'async'
      i.srcset = `${D.fotos[i.dataset.de!]} 1x, ${D.fotos[i.dataset.de!].replace(/\.webp$/, '-hd.webp')} 2x`
        i.src = D.fotos[i.dataset.de!]
    })
    const ficha = $<HTMLDialogElement>('#ficha', caja)
    const todos = $('#todos', caja)
    let alto = pasos[0].offsetHeight // se mide al cambiar la ventana, no en cada desplazamiento
    en('resize', () => { alto = pasos[0].offsetHeight })
    const lugar = () => Math.max(0, Math.min(N, scrollY / alto - 0.17))
    const titular = $('.titular', caja)
    let escondido = false
    let puesto = '' // último estado pintado: al desplazar solo se toca la página cuando cambia
    const posicion = () => {
      if (ficha.open) return
      const s = lugar(),
        tienda = todos.getBoundingClientRect().top
      patio?.ir(s)
      patio?.activar(tienda > 0 && !document.hidden)
      const c = Math.round(s),
        fuera = Math.abs(s - c) > 0.3,
        enTienda = tienda <= innerHeight * 0.5
      const estado = [c, fuera, enTienda, s > 0.16, hay3d()].join()
      if (estado === puesto) return
      puesto = estado
      patio?.cede()
      pasos.forEach((p, i) => p.classList.toggle('activo', i === c && !fuera))
      ruta.forEach((a) => {
        const i = indice(a.dataset.patio ?? '') + 1
        if (i === c && !enTienda) a.setAttribute('aria-current', 'location')
        else a.removeAttribute('aria-current')
      })
      if (escondido !== s > 0.16) {
        escondido = s > 0.16
        titular.style.cssText = escondido ? 'opacity:0;transform:translateY(30px);pointer-events:none;visibility:hidden' : ''
      }
      if (!hay3d()) fotos.forEach((f) => muestra(f, Number(f.dataset.i) === c))
    }
    en('scroll', posicion, { passive: true })
    en('resize', posicion)
    enDoc('visibilitychange', posicion)
    posicion()

    const vePatio = (i: number) =>
      scrollTo({ top: (i + 1.18) * pasos[0].offsetHeight, behavior: quieto ? 'instant' : 'smooth' })
    // Las puertas y los patios de la barra llevan justo al punto donde la cámara ya llegó. Se atiende antes que
    // React (captura): si no, el <Link> de Next hace una navegación completa y vuelve a pintar toda la página.
    enDoc(
      'click',
      (ev) => {
        const e = ev as MouseEvent
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href*="#"]')
        if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return
        const i = indice(a.hash.slice(1))
        if (i < 0) return
        e.preventDefault()
        cr.current.abrir(false)
        // Sin pasar por el pushState de Next, que también repinta (60 ms con CPU 4x) por un simple #. «Atrás» regresa
        // al patio anterior.
        if (location.hash !== '#' + lineas[i].id)
          History.prototype.pushState.call(history, history.state, '', location.pathname + '#' + lineas[i].id)
        vePatio(i)
      },
      true,
    )

    // El ratón: mira, entra a un patio desde arriba y abre el producto al tocarlo.
    const punto = (e: MouseEvent) => [
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    ]
    type Blanco = { entra?: number; elige?: string; abre?: number } | null
    const blanco = (e: MouseEvent, marca?: boolean): Blanco => {
      if (marca) patio?.elegir(-1, 0, 0, true)
      if (
        !patio ||
        !hay3d() ||
        (e.target as Element).closest?.(
          'a,button,input,dialog,.rotulo,.titular,.azulejos,.pie-pagina,.barra',
        )
      )
        return null
      const s = lugar(),
        [x, y] = punto(e)
      if (s < 0.2) {
        const i = patio.cuarto(x, y)
        return i < 0 || i >= N ? null : { entra: i }
      }
      const i = Math.round(s) - 1
      if (i < 0 || Math.abs(s - 1 - i) >= 0.3) return null
      const sl = patio.elegir(i, x, y, marca)
      if (sl) return { elige: sl as string }
      return patio.toca(i, x, y) ? { abre: i } : null
    }
    const globo = document.createElement('div')
    globo.className = 'globo'
    globo.setAttribute('aria-hidden', 'true')
    globo.hidden = true
    document.body.append(globo)
    limpiar.push(() => globo.remove())
    const muestraGlobo = (b: Blanco, e: MouseEvent) => {
      if (!b?.elige) return void (globo.hidden = true)
      const p = por(b.elige)
      viste(globo, p)
      globo.innerHTML = '<b></b><span></span>'
      $('b', globo).textContent = p.nombre
      $('span', globo).textContent = pesos(p.precio)
      globo.style.translate = `${e.clientX + 18}px ${e.clientY + 14}px`
      globo.hidden = false
    }
    en(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'mouse') return
        const [x, y] = punto(e)
        patio?.puntero(x, -y)
        const b = blanco(e, true)
        raiz.style.cursor = b ? 'pointer' : ''
        muestraGlobo(b, e)
      },
      { passive: true },
    )
    limpiar.push(() => (raiz.style.cursor = ''))
    en('click', (e) => {
      patio?.cede()
      const b = blanco(e)
      if (!b) return
      globo.hidden = true
      if (b.entra !== undefined) vePatio(b.entra)
      else if (b.elige) elige(por(b.elige))
      else if (b.abre !== undefined) abreFicha(por(actual[lineas[b.abre].id]))
    })

    // Bolsa: los agregadores reflejan el carrito de la tienda.
    const cuantos = (s: string) =>
      cr.current.lineas.find((l: LineaCarrito) => l.slug === s)?.cantidad ?? 0
    const ajusta = (e: HTMLElement) => {
      const s = e.dataset.slug
      if (!s) return
      const p = por(s),
        n = cuantos(s),
        b = $<HTMLButtonElement>('.boton', e),
        c = $('.contador', e)
      const v = $('span', c),
        antes = Number(v.textContent)
      const agotado = !p.disponible
      if (b.hidden !== n > 0) b.hidden = n > 0
      if (c.hidden === n > 0) c.hidden = !n
      escribe(v, String(n))
      if (b.disabled !== agotado) b.disabled = agotado
      escribe(b.lastChild!, agotado ? (p.ventaEnLinea ? 'Agotado' : 'Pide por WhatsApp') : 'Agregar')
      if (!quieto && n && antes && n !== antes && e.isConnected && !c.closest('[hidden]'))
        v.animate(
          [
            { transform: `translateY(${n > antes ? 70 : -70}%)`, opacity: 0 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 260, easing: 'cubic-bezier(.3,1.5,.6,1)' },
        )
      pon(b, 'aria-label', agotado ? `${p.nombre}, agotado` : 'Agregar ' + p.nombre)
      pon($('[data-mas]', c), 'aria-label', 'Agregar uno más de ' + p.nombre)
      pon($('[data-menos]', c), 'aria-label', 'Quitar uno de ' + p.nombre)
      const mas = $<HTMLButtonElement>('[data-mas]', c)
      mas.disabled = n >= Math.min(20, p.stock)
    }
    pintar.current = () =>
      [...document.querySelectorAll<HTMLElement>('#patio-raiz .agregador')].forEach(ajusta)

    // El producto vuela a la bolsa.
    const vuela = (desde: Element, s: string) => {
      const b = document.querySelector<HTMLElement>('[data-bolsa]')
      if (!b) return
      b.classList.remove('salta')
      const llega = () => {
        void b.offsetWidth
        b.classList.add('salta')
      }
      if (quieto || ficha.open) return llega()
      const a = desde.getBoundingClientRect(),
        z = b.getBoundingClientRect(),
        im = new Image()
      im.src = D.fotos[s]
      im.alt = ''
      im.style.cssText = `position:fixed;z-index:30;left:${a.x + a.width / 2}px;top:${a.y}px;height:7rem;max-width:none;pointer-events:none`
      document.body.append(im)
      const dx = z.x + z.width / 2 - a.x - a.width / 2,
        dy = z.y + z.height / 2 - a.y
      im.animate(
        [
          { transform: 'translate(-50%,-50%) scale(.7)' },
          {
            transform: `translate(calc(-50% + ${dx * 0.35}px),calc(-50% + ${Math.min(dy, -60) * 0.75 - 40}px)) scale(1) rotate(-14deg)`,
            offset: 0.45,
          },
          {
            transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.12) rotate(24deg)`,
          },
        ],
        { duration: 720, easing: 'cubic-bezier(.45,.05,.4,1)' },
      ).finished.finally(() => {
        im.remove()
        llega()
      })
    }
    escucha(caja, 'click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-mas],[data-menos]')
      if (!b) return
      const ag = b.closest<HTMLElement>('.agregador')!,
        s = ag.dataset.slug!
      const p = por(s)
      const n = cuantos(s) + ('mas' in b.dataset ? 1 : -1)
      if (n > 0 && 'mas' in b.dataset) {
        if (!p.disponible) return
        cr.current.agregar({
          id: p.id,
          slug: s,
          nombre: p.nombre,
          precioCentavos: p.precioCentavos,
          stock: p.stock,
          foto: { chica: D.fotos[s] },
        })
        vuela(b, s)
      } else cr.current.cambiar(p.id, n)
      $('[data-voz]', caja).textContent =
        n > 0 ? `${p.nombre}: ${n} en la bolsa` : `${p.nombre} salió de la bolsa`
      requestAnimationFrame(() => {
        if (b.closest('[hidden]') || b.hidden)
          $<HTMLElement>(n > 0 ? '.contador [data-mas]' : '.boton', ag)?.focus()
      })
    })

    // Letrero de cada patio
    const pintaRotulo = (id: string, primera = false) => {
      const s = $(`#${id}`, caja),
        p = por(actual[id]),
        l = deLinea(id)
      viste(s, p)
      escribe($('h2', s), p.nombre)
      escribe($('.texto', s), p.descripcion)
      escribe($('.precio', s), pesos(p.precio))
      escribe($('[data-lugar]', s), `${l.indexOf(p) + 1} de ${l.length}`)
      pon($('.agregador', s), 'data-slug', p.slug)
      ajusta($('.agregador', s))
      const f = $('.fav', s)
      if (f) pintaFav(f)
      $$<HTMLElement>('.nicho', s).forEach((b) => {
        const si = b.dataset.slug === p.slug
        pon(b, 'aria-pressed', String(si))
        // La primera vez ya está en su lugar: medir los cinco rótulos obligaba a acomodar la página cinco veces.
        if (si && !(primera && !b.previousElementSibling)) {
          const t = b.parentElement!
          t.scrollTo({
            left: b.offsetLeft - t.clientWidth / 2 + b.offsetWidth / 2,
            behavior: quieto ? 'instant' : 'smooth',
          })
        }
      })
    }
    const elige = (p: P) => {
      if (actual[p.linea] === p.slug) return
      actual[p.linea] = p.slug
      pintaRotulo(p.linea)
      patio?.producto(indice(p.linea), p)
    }
    const vecino = (p: P, d: number) => {
      const l = deLinea(p.linea)
      return l[(l.indexOf(p) + d + l.length) % l.length]
    }
    lineas.forEach((l) => {
      escucha($(`#${l.id}`, caja), 'click', (e) => {
        const b = (e.target as Element).closest<HTMLElement>('button')
        if (!b) return
        const p = por(actual[l.id])
        if (b.classList.contains('nicho')) elige(por(b.dataset.slug!))
        if (b.dataset.ir) elige(vecino(p, Number(b.dataset.ir)))
        if ('ficha' in b.dataset) abreFicha(p)
      })
    })

    // Ficha: la cámara se acerca y el producto se puede girar.
    const giro = $<HTMLButtonElement>('.giro', ficha)
    let fp: P | null = null,
      regreso: boolean | null = null,
      px = 0,
      jala = false
    const ICONO: Record<string, string> = {
      'Cómo se usa': 'gota',
      Contenido: 'frasco',
      'Qué lleva': 'hoja',
      Envío: 'envio',
    }
    // Sin 3D (todavía no llega, no se puede o se cayó) se ve la foto del producto: el patio fijo enseña otro frasco.
    const foto = document.createElement('img')
    foto.decoding = 'async'
    giro.prepend(foto)
    limpiar.push(() => foto.remove())
    function pintaFicha() {
      const p = fp!,
        l = deLinea(p.linea)
      giro.disabled = !raiz.classList.contains('con3d')
      if (giro.disabled) {
        foto.alt = p.nombre
        foto.src = D.fotos[p.slug].replace(/\.webp$/, '-hd.webp')
      }
      viste(ficha, p)
      ficha.style.setProperty('--nombre', p.paleta === 'sol' ? '#5b2f00' : 'var(--fondo)')
      $('h2', ficha).textContent = p.nombre
      $('[data-desc]', ficha).textContent = p.descripcion
      $('[data-precio]', ficha).textContent = pesos(p.precio)
      $('[data-lugar]', ficha).textContent = `${l.indexOf(p) + 1} de ${l.length}`
      $('.agregador', ficha).dataset.slug = p.slug
      ajusta($('.agregador', ficha))
      $<HTMLAnchorElement>('[data-enlace]', ficha).href = `/producto/${p.slug}`
      const filas: [string, string][] = [
        ['Cómo se usa', p.uso],
        ['Contenido', p.contenido],
        ['Qué lleva', p.ingredientes],
        ['Envío', 'Se calcula al pagar, según tu estado'],
      ]
      $('dl', ficha).replaceChildren(
        ...filas.filter(([, dato]) => dato).map(([a, b]) => {
          const d = document.createElement('div')
          d.innerHTML = `<dt><svg class="i" aria-hidden="true"><use href="#i-${ICONO[a]}"/></svg>${a}</dt><dd></dd>`
          $('dd', d).textContent = b
          return d
        }),
      )
    }
    function abreFicha(p: P) {
      fp = p
      const i = indice(p.linea),
        lejos = Math.abs(lugar() - 1 - i) > 0.4 || todos.getBoundingClientRect().top <= 0
      if (lejos) {
        regreso = true
        patio?.activar(true)
        patio?.saltar(i + 1)
      }
      // También a medio desplazamiento: con la ficha abierta ya no se cambia la imagen fija.
      if (!hay3d()) fotos.forEach((f) => muestra(f, Number(f.dataset.i) === i + 1))
      elige(p)
      pintaFicha()
      ficha.showModal()
      $('.panel', ficha).scrollTop = 0
      patio?.ficha(true)
      raiz.classList.add('cerca')
    }
    escucha(ficha, 'click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-ir]')
      if (b) {
        fp = vecino(fp!, Number(b.dataset.ir))
        elige(fp)
        pintaFicha()
      }
      if ((e.target as Element).closest('[data-cierra]')) ficha.close()
    })
    const fi = () => indice(fp!.linea)
    escucha(ficha, 'close', () => {
      raiz.classList.remove('cerca')
      patio?.ficha(false)
      patio?.soltar(fi())
      if (regreso) {
        regreso = null
        patio?.saltar(lugar())
        puesto = ''
      }
      posicion()
    })
    escucha(giro, 'pointerdown', (e) => {
      jala = true
      px = e.clientX
      giro.setPointerCapture(e.pointerId)
      patio?.agarrar(fi())
    })
    escucha(giro, 'pointermove', (e) => {
      if (jala) {
        patio?.girar(fi(), (e.clientX - px) * 0.011)
        px = e.clientX
      }
    })
    const suelta = () => {
      if (jala) {
        jala = false
        patio?.soltar(fi())
      }
    }
    escucha(giro, 'pointerup', suelta)
    escucha(giro, 'pointercancel', suelta)
    escucha(giro, 'keydown', (e) => {
      const d = ({ ArrowLeft: -0.5, ArrowRight: 0.5 } as Record<string, number>)[e.key]
      if (d) {
        e.preventDefault()
        patio?.agarrar(fi())
        patio?.girar(fi(), d)
      }
    })
    escucha(giro, 'blur', () => {
      if (fp) patio?.soltar(fi())
    })

    // Catálogo: busca sin acentos y filtra por línea.
    const liso = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    const campo = $<HTMLInputElement>('.busca input', caja)
    let linea = ''
    const textos = new Map(
      prods.map((p) => [p.slug, liso(`${p.nombre} ${p.corto} ${p.lineaNombre} ${p.descripcion}`)]),
    )
    const filtra = () => {
      const q = liso(campo.value.trim()).split(/\s+/).filter(Boolean)
      let n = 0
      $$<HTMLElement>('.pieza').forEach((m) => {
        const si =
          (!linea || m.dataset.linea === linea) &&
          q.every((w) => textos.get(m.dataset.slug!)?.includes(w))
        m.hidden = !si
        n += +si
      })
      $$<HTMLElement>('.estante').forEach((e) => (e.hidden = !$('.pieza:not([hidden])', e)))
      $$('.filtros button').forEach((x) =>
        x.setAttribute('aria-pressed', String((x as HTMLElement).dataset.f === linea)),
      )
      $('.cuantos', caja).textContent = n === 1 ? '1 producto' : n + ' productos'
      const nada = $('.nada', caja)
      if (!n && nada.hidden && !quieto) {
        const l = $('.busca', caja)
        l.classList.remove('tiembla')
        void l.offsetWidth
        l.classList.add('tiembla')
      }
      nada.hidden = n > 0
    }
    escucha($('.filtros', caja), 'click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('button')
      if (b) {
        armarPiezas()
        linea = b.dataset.f ?? ''
        filtra()
      }
    })
    escucha(campo, 'input', () => {
      armarPiezas()
      filtra()
    })
    escucha(campo, 'focus', armarPiezas)
    escucha($('[data-limpia]', caja), 'click', () => {
      linea = ''
      campo.value = ''
      filtra()
      campo.focus()
    })
    // El catálogo llega en un <template> (plantilla.ts). Acomodarlo entero de golpe detenía la página hasta un
    // segundo en un celular lento, justo al llegar a Aromaterapia. Se arma pieza por pieza: en los ratos libres desde
    // que la página responde, o una por cuadro si la persona llega antes. Al buscar o filtrar, todo de una vez.
    const molde = $<HTMLTemplateElement>('template[data-piezas]', caja)
    let piezasListas = !molde
    let porArmar: (() => void)[] | null = null
    let armando = 0 // 1: en ratos libres, 2: una por cuadro
    const alista = (e: HTMLElement) => {
      $$<HTMLImageElement>('.frascos img', e).forEach((i) => {
        i.loading = 'lazy'
        i.decoding = 'async'
        i.srcset = `${D.fotos[i.dataset.de!]} 1x, ${D.fotos[i.dataset.de!].replace(/\.webp$/, '-hd.webp')} 2x`
        i.src = D.fotos[i.dataset.de!]
      })
      $$('.agregador', e).forEach(ajusta)
      $$('.fav', e).forEach(pintaFav)
    }
    const reparte = () => {
      const pasos: (() => void)[] = []
      const puestas: HTMLElement[] = []
      for (const estante of [...molde!.content.children] as HTMLElement[]) {
        const piezas = $$('.pieza', estante)
        piezas.forEach((x) => x.remove())
        pasos.push(() => {
          molde!.before(estante)
          alista(estante)
          if (caja.dataset.semitono) $$('.frascos', estante).forEach(semitono)
        })
        for (const x of piezas)
          pasos.push(() => {
            alista(x)
            x.style.contentVisibility = 'visible'
            estante.append(x)
            // Ya acomodada se suelta en otro turno: soltar las 28 al final recalculaba 500 elementos de golpe.
            if (puestas.push(x) > 2) puestas.shift()!.style.contentVisibility = ''
          })
      }
      return pasos
    }
    const terminaPiezas = () => {
      piezasListas = true
      molde!.remove()
      // Ya acomodada, cada pieza se pinta solo al acercarse (content-visibility en patio-extra.css); la sección
      // entera se queda visible para no volver a revisarse de golpe.
      todos.style.contentVisibility = 'visible'
      todos.style.minHeight = ''
      $$('.pieza').forEach((x) => (x.style.contentVisibility = ''))
      filtra()
    }
    function armarPiezas() {
      if (piezasListas) return
      porArmar ??= reparte()
      porArmar.splice(0).forEach((f) => f())
      terminaPiezas()
    }
    const armaPocoAPoco = (modo: 1 | 2) => {
      if (piezasListas || armando >= modo) return
      if (!porArmar) {
        porArmar = reparte()
        // Visible para el navegador, así cada pieza queda acomodada en su turno; el alto no cambia mientras.
        todos.style.minHeight = todos.offsetHeight + 'px'
        todos.style.contentVisibility = 'visible'
      }
      armando = modo
      const turno = () => {
        if (modo === 2 || !window.requestIdleCallback) requestAnimationFrame(() => setTimeout(sigue))
        else requestIdleCallback(sigue, { timeout: 400 })
      }
      const sigue = () => {
        if (piezasListas || !vivo || armando !== modo) return
        porArmar!.shift()?.()
        if (porArmar!.length) turno()
        else terminaPiezas()
      }
      turno()
    }
    // Si la página se vuelve a montar a medio armar, no se pierden piezas.
    limpiar.push(() => porArmar && armarPiezas())
    if (piezasListas) filtra()
    else {
      $('.cuantos', caja).textContent = prods.length + ' productos'
      const cerca = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return
          cerca.disconnect()
          armaPocoAPoco(2)
        },
        { rootMargin: '1500px 0px' },
      )
      cerca.observe($('#todos', caja))
      // Sin esperar al 3D, que ahora aguarda a que la persona deje de desplazar: si empezaba al llegar, coincidía con
      // el último patio destapándose y juntos pasaban de 0.2 s con CPU 4x.
      const pronto = setTimeout(() => armaPocoAPoco(1), 1000)
      limpiar.push(() => (cerca.disconnect(), clearTimeout(pronto)))
    }
    escucha($('.piezas', caja), 'click', (e) => {
      const v = (e.target as Element).closest('.vitrina')
      if (v) abreFicha(por((v.closest('.pieza') as HTMLElement).dataset.slug!))
    })

    // Guardar: el corazón revienta (dis-140). Se recuerda en el equipo.
    const LLAVEF = 'sumar-guardados'
    let guardados = new Set<string>()
    try {
      guardados = new Set(
        (JSON.parse(localStorage.getItem(LLAVEF) || '[]') as string[]).filter(
          (s) => D.productos[s],
        ),
      )
    } catch {}
    function pintaFav(b: HTMLElement) {
      const s = b.dataset.fav || actual[b.closest('.paso')?.id ?? ''],
        si = guardados.has(s)
      pon(b, 'aria-pressed', String(si))
      pon(
        b,
        'aria-label',
        (si ? 'Quitar de guardados ' : 'Guardar ') + (D.productos[s]?.nombre ?? ''),
      )
    }
    const pintaFavs = () => $$('.fav').forEach(pintaFav)
    escucha(
      caja,
      'click',
      (e) => {
        const b = (e.target as Element).closest<HTMLElement>('.fav')
        if (!b) return
        e.stopPropagation()
        const s = b.dataset.fav || actual[b.closest('.paso')!.id],
          si = !guardados.has(s)
        if (si) guardados.add(s)
        else guardados.delete(s)
        try {
          localStorage.setItem(LLAVEF, JSON.stringify([...guardados]))
        } catch {}
        pintaFavs()
        $('[data-voz]', caja).textContent =
          `${por(s).nombre} ${si ? 'guardado' : 'quitado de guardados'}`
        if (!si || quieto) return
        b.classList.remove('revienta')
        void b.offsetWidth
        b.classList.add('revienta')
        for (let k = 0; k < 8; k++) {
          const c = document.createElement('i'),
            a = (k / 8) * 6.283
          c.className = 'chispa'
          b.append(c)
          c.animate(
            [
              { transform: 'translate(0,0) scale(1)', opacity: 1 },
              {
                transform: `translate(${Math.cos(a) * 26}px,${Math.sin(a) * 26}px) scale(.2)`,
                opacity: 0,
              },
            ],
            { duration: 480, easing: 'cubic-bezier(.2,.8,.3,1)' },
          ).finished.then(() => c.remove())
        }
      },
      true,
    )
    lineas.forEach((l) => pintaRotulo(l.id, true))
    pintaFavs()
    // Cada patio está oculto para el navegador hasta que se acerca (content-visibility) y acomodar su letrero al destaparlo
    // sumaba 30 a 50 ms a ese cuadro con CPU 4x. Se acomodan antes, uno por rato libre: los cinco juntos detenían el arranque.
    const porMedir = $$('.paso .rotulo', caja)
    const mideUno = () => {
      const x = porMedir.shift()
      if (!x || !vivo) return
      void x.offsetHeight
      if (typeof requestIdleCallback === 'function') requestIdleCallback(mideUno, { timeout: 300 })
      else setTimeout(mideUno, 60)
    }
    setTimeout(mideUno, 100)

    // Tema: la escena 3D cambia los muros y la luz; los productos no.
    enDoc('tema', () => {
      patio?.tema(raiz.classList.contains('oscuro'))
      fotos.forEach((f) => (f.classList.contains('ve') ? muestra(f, true) : celular && trae(f)))
    })

    // Fondos animados: se pausan fuera de la vista o con la pestaña oculta.
    // Una sola vez por página (en desarrollo React monta dos veces el mismo HTML).
    // Están fuera de la primera pantalla: se preparan cuando el navegador queda libre.
    if (!caja.dataset.fondos) {
      caja.dataset.fondos = '1'
      const libre = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300))
      libre(() => {
        if (!vivo) return
        topografia($('.azulejos .relieve', caja), $('.azulejos', caja))
        caja.dataset.semitono = '1'
        $$('.frascos').forEach(semitono)
        trazos(caja.querySelector<HTMLElement>('#t-todos'))
      })
    }
    const vistos = new Set<Element>()
    const zonas = [...document.querySelectorAll('.azulejos,.pie-pagina')]
    const pausa = () =>
      zonas.forEach((x) => x.classList.toggle('quieto', document.hidden || !vistos.has(x)))
    const mira = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target)))
      pausa()
    })
    zonas.forEach((x) => mira.observe(x))
    limpiar.push(() => mira.disconnect())
    enDoc('visibilitychange', pausa)

    // Si se llega con #patio en la dirección, se entra directo.
    const inicial = indice(location.hash.slice(1))
    if (inicial >= 0)
      requestAnimationFrame(() =>
        scrollTo({ top: (inicial + 1.18) * pasos[0].offsetHeight, behavior: 'instant' }),
      )
    else if (location.hash === '#todos') requestAnimationFrame(() => todos.scrollIntoView())

    // En la demostración estática ya se hizo antes de que llegara React (scripts/demo-pages.mjs).
    ;(window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300)))(calienta)

    // 3D: si el equipo no puede, se quedan las imágenes del mismo patio.
    // Se empieza a armar en cuanto la página terminó de cargar, sin esperar a que la persona toque nada; mientras, se ve la
    // imagen fija del mismo patio. En la demostración estática empieza antes que React (adelanta.js) y aquí solo se toma.
    // Con ahorro de datos se espera la primera señal.
    const ahorra = (navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData
    const reposo = () =>
      new Promise<void>((listo) => {
        const libre = () => setTimeout(listo, 50)
        if (document.readyState === 'complete') libre()
        else addEventListener('load', libre, { once: true, signal: ac.signal })
      })
    const primeraSenal = () =>
      new Promise<void>((listo) => {
        // En la demostración estática React arranca con esa misma señal (scripts/demo-pages.mjs): no se espera otra.
        if ((window as unknown as { __senal?: number }).__senal) return listo()
        const tipos = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'keydown', 'scroll'] as const
        const ya = () => {
          tipos.forEach((t) => removeEventListener(t, ya))
          listo()
        }
        tipos.forEach((t) => addEventListener(t, ya, { passive: true, signal: ac.signal }))
      })
    // Si el 3D ya abierto se cae (la tarjeta de video se reinicia, el worker muere), vuelve la imagen fija y se intenta
    // abrir una vez más; a la segunda seguida se queda la imagen. Comprar no depende del 3D.
    let intentos = 0,
      abiertoEn = 0,
      turno = 0 // cambia al cerrar o volver a pedir el 3D: lo que venía de un turno anterior se descarta
    const regresa = () => {
      turno++
      patio = null
      delete (window as unknown as { patio?: Patio3D | null }).patio
      raiz.classList.remove('con3d')
      pidiendo = false
      pintaModo()
      if (ficha.open) pintaFicha()
      posicion()
    }
    const cae = (motivo: string) => {
      if (!vivo) return
      // Este teléfono no puede con el 3D: se queda con las imágenes, sin avisos y sin volver a intentar (modo.js lo recuerda).
      if (motivo === 'lento') {
        apunta(V3D, 'no')
        return regresa()
      }
      console.info('El 3D se cerró:', motivo)
      regresa()
      if (performance.now() - abiertoEn > 60000) intentos = 0
      if (++intentos > 1) return
      // Con la pestaña oculta (el celular quita el contexto al cambiar de app) se espera a que regrese.
      const mio = turno
      const otra = () => {
        if (mio !== turno) return // mientras, la persona eligió otra cosa
        if (!document.hidden) return void abre()
        document.addEventListener('visibilitychange', otra, { once: true, signal: ac.signal })
      }
      const reloj = setTimeout(otra, 3000)
      limpiar.push(() => clearTimeout(reloj))
    }
    const aviso = (d: Aviso) => {
      if (d.nivel && !modo(V3D).forzado && !solo3d) apunta(V3D, '1')
      if (d.prueba) apunta(V3D, d.prueba.p95 <= 20 ? 'si' : 'no', d.prueba.p95)
      if (d.nivel || d.cps != null) dispatchEvent(new CustomEvent('sumar:aviso', { detail: d }))
    }
    // En celular: 1.2 s sin tocar ni desplazar, con la página a la vista y sin estar en el catálogo.
    const calma = (ms = 1200) =>
      new Promise<void>((listo) => {
        let ultimo = performance.now()
        const toca = () => (ultimo = performance.now())
        for (const t of ['scroll', 'touchstart', 'touchmove', 'pointerdown']) addEventListener(t, toca, { passive: true, signal: ac.signal })
        const reloj = setInterval(() => {
          if (performance.now() - ultimo < ms || document.hidden || ficha.open || todos.getBoundingClientRect().top <= 0) return
          clearInterval(reloj)
          listo()
        }, 200)
        limpiar.push(() => clearInterval(reloj))
      })
    const abre = async (pedido = false) => {
      const mio = ++turno
      if (!vivo) return
      const { abrirPatio } = await import('./puente')
      const m = modo(V3D)
      if (pedido) Object.assign(m, { abre: true, prueba: false, forzado: true })
      if (!vivo || mio !== turno || !m.abre) return
      try {
        // Si hay WebGL2 de verdad lo prueba el worker (puente.ts): crear el contexto aquí detenía la página 0.4 s.
        if (typeof WebGL2RenderingContext === 'undefined') return
        const nuevo = await abrirPatio({
          lienzo: $('.escena canvas', caja),
          slugs: prods.map((p) => p.slug),
          movil,
          quieto,
          noche: raiz.classList.contains('oscuro'),
          lugar: lugar(),
          celular,
          prueba: m.prueba,
          forzado: m.forzado,
          nivel: m.nivel,
          cae: (motivo) => mio === turno && cae(motivo),
          aviso,
        })
        if (!vivo || mio !== turno) return nuevo.destruir()
        patio = nuevo
        // Mientras se armaba, la persona pudo cambiar el tema, elegir otro producto o desplazarse.
        patio.tema(raiz.classList.contains('oscuro'))
        for (const l of lineas) {
          const p = prods.find((x) => x.slug === actual[l.id])
          if (p) patio.producto(indice(l.id), p)
        }
        posicion()
        await nuevo.listo
        if (!vivo || patio !== nuevo) return
        if (celular) await calma(250) // el fundido no coincide con un desplazamiento
        if (!vivo || patio !== nuevo) return
        posicion()
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (patio !== nuevo) return // se cayó en estos dos cuadros
            if (!raiz.classList.contains('con3d')) performance.mark('sumar:3d')
            raiz.classList.add('con3d')
            pidiendo = false
            pintaModo()
            giro.disabled = false
            abiertoEn = performance.now()
            // Para las pruebas y para sacar las imágenes de respaldo (scripts/quietas.mjs).
            ;(window as unknown as { patio?: Patio3D | null }).patio = patio
          }),
        )
      } catch (e) {
        if (mio !== turno) return
        const motivo = (e as Error).message
        patio = null
        if (motivo === 'lento') return cae(motivo)
        console.warn('Sin 3D:', motivo)
        if (pidiendo) {
          // Lo pidió y no se pudo: se le dice, y no se vuelve a intentar solo.
          elige3d(null)
          $('[data-voz]', caja).textContent = 'Este teléfono no puede mostrar los patios en 3D'
        }
        regresa()
      }
    }

    // Botón «Ver en 3D» / «Ver ligero» (solo celular): manda sobre la prueba y se recuerda.
    const botonModo = $<HTMLButtonElement>('[data-modo]', caja)
    let pidiendo = false,
      solo3d = false
    const elige3d = (v: '3d' | 'ligero' | null) => {
      try {
        if (v) localStorage.setItem('sumar-vista', v)
        else localStorage.removeItem('sumar-vista')
      } catch {}
    }
    function pintaModo() {
      if (!botonModo) return
      escribe($('span', botonModo), pidiendo ? 'Preparando 3D' : raiz.classList.contains('con3d') ? 'Ver ligero' : 'Ver en 3D')
      pon(botonModo, 'aria-busy', String(pidiendo))
    }
    // solo: lo pide el panel de medición; no se recuerda.
    const cambia3d = (v: '3d' | 'ligero', solo = false) => {
      const viejo = patio
      regresa()
      viejo?.destruir()
      if (v === '3d') {
        pidiendo = true
        pintaModo()
        intentos = 0
        solo3d = solo
        void abre(solo)
      }
    }
    if (botonModo) {
      if (typeof WebGL2RenderingContext === 'undefined') botonModo.hidden = true
      escucha(botonModo, 'click', () => {
        const v = pidiendo || raiz.classList.contains('con3d') ? 'ligero' : '3d'
        elige3d(v)
        cambia3d(v)
      })
      pintaModo()
    }

    if (celular) {
      // Las demás imágenes del tema se piden en ratos libres: al llegar a cada patio ya están.
      const libre = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300))
      reposo().then(() => libre(() => vivo && fotos.forEach(trae)))
      const previo = (window as unknown as { __adelanto?: { mal: boolean } }).__adelanto
      if (previo && !previo.mal) void abre()
      else reposo().then(() => calma(modo(V3D).prueba ? 2500 : 1200)).then(() => void (patio || pidiendo || abre()))
    } else (ahorra ? primeraSenal() : reposo()).then(() => abre())

    // Panel de medición para el teléfono (?medir=1): sin eso en la dirección no se baja nada de él.
    if (/[?&]medir=1/.test(location.search))
      void import('./medir').then(
        ({ panel }) =>
          vivo &&
          limpiar.push(
            panel({
              pasos: () => N,
              alto: () => alto,
              cambia: cambia3d,
              activo: () => (raiz.classList.contains('con3d') ? 'tres' : 'imagenes'),
              cuenta: (si) => patio?.cuenta(si) ?? null,
            }),
          ),
      )

    // Aviso para la demostración estática: React ya está listo y se pueden repetir los clics guardados.
    dispatchEvent(new Event('sumar:listo'))

    return () => {
      vivo = false
      patio?.destruir()
      delete (window as unknown as { patio?: Patio3D | null }).patio
      patio = null
      limpiar.forEach((f) => f())
      raiz.classList.remove('con3d', 'cerca')
      if (ficha.open) ficha.close()
    }
  }, [datos])

  // Cada cambio del carrito (aquí, en la bolsa o en otra pestaña) se refleja en los agregadores.
  useEffect(() => {
    pintar.current()
  }, [carrito.lineas])

  return (
    <div id="patio-raiz" ref={raizRef}>
      {children}
    </div>
  )
}
