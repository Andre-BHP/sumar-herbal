/** Logo e ícono del panel con el logo real de la tienda (dis-053: el logo lleva al inicio del panel). */
/* eslint-disable @next/next/no-img-element */

export const Icono = () => <img src="/img/marca/logo-96.webp" alt="" width={28} height={28} />

export const Logo = () => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
    <img src="/img/marca/logo-96.webp" alt="" width={48} height={48} />
    <span style={{ fontFamily: 'var(--sh-display)', fontSize: 26, fontWeight: 500, color: 'var(--theme-text)' }}>Sumar Herbal</span>
  </span>
)
