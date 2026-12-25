'use client'
import { Dialogo } from './Dialogo'
import { Entrar } from './Entrar'

export default function Acceso({ alEntrar }: { alEntrar: () => void }) {
  return (
    <Dialogo titulo="Tu sesión se cerró">
      <p>Entra otra vez y seguimos donde ibas. Lo que escribiste sigue ahí.</p>
      <Entrar alEntrar={alEntrar} />
    </Dialogo>
  )
}
