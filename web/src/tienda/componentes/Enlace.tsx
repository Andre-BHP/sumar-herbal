'use client'
/** Enlace que pide la página siguiente al acercar el ratón, enfocar o tocar, no al salir en pantalla: en la portada y el muro serían decenas de descargas que nadie pidió. */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { ComponentProps } from 'react'

export default function Enlace({ href, ...p }: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const r = useRouter(), ya = () => r.prefetch(href)
  return <Link href={href} prefetch={false} onPointerEnter={ya} onTouchStart={ya} onFocus={ya} {...p} />
}
