import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Entrar } from '@/panel/cliente/Entrar'
import { destino } from '@/panel/destino'
import { Marco } from '@/panel/Marco'
import { Puerta } from '@/panel/Puerta'
import { sesion } from '@/panel/sesion'
import { NO_ENTRA as NO } from '@/panel/formato'

export const metadata: Metadata = { title: 'Entrar' }

export default async function PaginaEntrar({ searchParams }: { searchParams: Promise<{ ir?: string | string[]; no?: string }> }) {
  const { ir, no } = await searchParams
  const a = destino(Array.isArray(ir) ? ir[0] : ir)
  if ((await sesion()).persona) redirect(a)
  return (
    <Marco>
      <Puerta>
        <Entrar ir={a} aviso={no === '429' ? 'Demasiados intentos seguidos. Espera un minuto y vuelve a intentar.' : no ? NO : ''} />
        <p className="nota">
          ¿Olvidaste tu contraseña? Pídele a administración que te ponga una nueva. <a href="/">Ir a la tienda</a>
        </p>
      </Puerta>
    </Marco>
  )
}
