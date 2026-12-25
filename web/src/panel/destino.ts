/** A dónde se regresa después de entrar: solo a pantallas del propio panel. */
export const destino = (ir?: string | null) => (ir && /^\/panel(\/|\?|$)/.test(ir) && !/[\\\r\n]/.test(ir) ? ir : '/panel')
