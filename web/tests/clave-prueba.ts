/** Contraseña de la cuenta de prueba: viene de .env (ADMIN_PRUEBA_CLAVE), nunca del repositorio. */
import 'dotenv/config'

export function clavePrueba(): string {
  const c = process.env.ADMIN_PRUEBA_CLAVE ?? ''
  if (c.length < 12) throw new Error('Pon ADMIN_PRUEBA_CLAVE (12 caracteres o más) en web/.env para las pruebas de recorrido')
  return c
}
