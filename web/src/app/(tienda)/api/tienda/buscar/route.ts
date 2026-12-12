import { limite } from '@/servicios/limite'
import { buscarProductos } from '@/servicios/catalogo'
import { manejar } from '@/servicios/http'

/** Búsqueda tolerante a errores con pg_trgm ("gastrits" encuentra "gastritis"). */
export const GET = (req: Request) =>
  manejar(async () => {
    limite(req, 'buscar')
    const q = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 60)
    return { ids: q ? await buscarProductos(q) : [] }
  })
