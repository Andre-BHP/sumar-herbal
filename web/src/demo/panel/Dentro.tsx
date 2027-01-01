'use client'
/** El marco del panel en la demostración: la misma navegación, el aviso de datos inventados y sin sesión. */
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { Abre } from '@/panel/cliente/Abre'
import { Navega } from '@/panel/cliente/Navega'
import { Vivo } from '@/panel/cliente/Vivo'
import { lugares } from '@/panel/lugares'
import { Marco } from '@/panel/Marco'
import { ETIQUETA_ROL, PERSONAL } from '@/payload/permisos'
import { alDia, cual, porAtender, suscribe, verComo, YO } from './base'
import './demo.css'

export function Dentro({ children }: { children: ReactNode }) {
  const router = useRouter()
  useSyncExternalStore(suscribe, cual, () => 0)
  useEffect(alDia, [])
  const hoja = /\/panel\/(entrar|etiquetas|pedido)(\/|$)/.test(usePathname())
  if (hoja) return <>{children}</>
  const { principales, otros, acciones } = lugares(YO.rol, porAtender())
  return (
    <Marco>
      <a className="salto" href="#contenido">
        Saltar al contenido
      </a>
      <Vivo>
        <div className={`panel rol-${YO.rol}`}>
          <Navega principales={principales} otros={otros} nombre={YO.nombre} rol={ETIQUETA_ROL[YO.rol]} avanzado={false} />
          <main
            id="contenido"
            tabIndex={-1}
            onSubmit={(e) => {
              // Los filtros de la bitácora van por la dirección: sin servidor, se cambian aquí para no volver a empezar.
              const f = e.target as HTMLFormElement
              if (e.defaultPrevented || f.method !== 'get') return
              e.preventDefault()
              router.push(`/panel/bitacora?${new URLSearchParams([...new FormData(f)].filter(([, x]) => x) as [string, string][])}`)
            }}
          >
            <div className="de-muestra">
              <p>Demostración con datos inventados. Puedes tocar todo: nada se guarda.</p>
              <div role="group" aria-label="Ver el panel como">
                {PERSONAL.map((r) => (
                  <button key={r} type="button" aria-pressed={r === YO.rol} onClick={() => (verComo(r), router.push('/panel'))}>
                    {ETIQUETA_ROL[r]}
                  </button>
                ))}
              </div>
            </div>
            {children}
          </main>
        </div>
        {/* El Excel lo hace el servidor. */}
        <Abre acciones={acciones.filter((a) => a.a.startsWith('/panel'))} clientes />
      </Vivo>
    </Marco>
  )
}
