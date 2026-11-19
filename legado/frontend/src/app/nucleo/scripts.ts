/** Carga un script externo una sola vez (SDK de PayPal o Stripe.js). */
const cargados = new Map<string, Promise<void>>();

export function cargarScript(src: string, atributos: Record<string, string> = {}): Promise<void> {
  if (typeof document === 'undefined') return Promise.reject(new Error('Sin navegador'));
  const previo = cargados.get(src);
  if (previo) return previo;
  const p = new Promise<void>((resolver, rechazar) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    for (const [k, v] of Object.entries(atributos)) s.setAttribute(k, v);
    s.onload = () => resolver();
    s.onerror = () => {
      cargados.delete(src);
      s.remove();
      rechazar(new Error(`No se pudo cargar ${src}`));
    };
    document.head.appendChild(s);
  });
  cargados.set(src, p);
  return p;
}

/** Último pedido creado en este navegador, para mostrar la confirmación sin pedir el correo otra vez. */
export function recordarPedido(folio: string, email: string): void {
  try {
    sessionStorage.setItem('sumar.pedido', JSON.stringify({ folio, email }));
  } catch {
    /* sin almacenamiento */
  }
}

export function pedidoRecordado(folio: string): string | null {
  try {
    const d = JSON.parse(sessionStorage.getItem('sumar.pedido') ?? 'null');
    return d?.folio === folio ? d.email : null;
  } catch {
    return null;
  }
}
