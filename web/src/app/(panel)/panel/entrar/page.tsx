import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Entrar } from '@/panel/cliente/Entrar'
import { destino } from '@/panel/destino'
import { Marco } from '@/panel/Marco'
import { sesion } from '@/panel/sesion'
import { NO_ENTRA as NO } from '@/panel/formato'

export const metadata: Metadata = { title: 'Entrar' }

export default async function PaginaEntrar({ searchParams }: { searchParams: Promise<{ ir?: string | string[]; no?: string }> }) {
  const { ir, no } = await searchParams
  const a = destino(Array.isArray(ir) ? ir[0] : ir)
  if ((await sesion()).persona) redirect(a)
  return (
    <Marco>
      <main className="entrada">
        <div className="muro" aria-hidden="true">
          <div className="repisa">
            <img src="/img/patio/microdosis-relax.webp" alt="" />
            <img src="/img/patio/crema-corporal-humectante-250g.webp" alt="" />
            <img src="/img/patio/aromazen-lavanda-cbd.webp" alt="" />
          </div>
        </div>
        <div className="puerta">
          <img className="logo" src="/img/marca/logo-192.webp" alt="" width={72} height={72} />
          <h1>
            <span>Sumar Herbal</span> Entrar al panel
          </h1>
          <Entrar ir={a} aviso={no === '429' ? 'Demasiados intentos seguidos. Espera un minuto y vuelve a intentar.' : no ? NO : ''} />
          <p className="nota">
            ¿Olvidaste tu contraseña? Pídele a administración que te ponga una nueva. <a href="/">Ir a la tienda</a>
          </p>
        </div>
      </main>
    </Marco>
  )
}
