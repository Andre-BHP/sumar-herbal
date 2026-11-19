/**
 * El frasco vuela a la bolsa (dis-071) con FLIP y Web Animations. Menos de 600 ms.
 * Con movimiento reducido no hay vuelo; solo el contador cambia.
 */
export function volarABolsa(origen: HTMLElement | undefined | null): void {
  if (typeof window === 'undefined' || !origen) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const destino = document.querySelector<HTMLElement>('[data-bolsa]');
  const img = origen.querySelector('img');
  if (!destino || !img) return;
  const a = img.getBoundingClientRect();
  const b = destino.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const clon = img.cloneNode(true) as HTMLImageElement;
  Object.assign(clon.style, {
    position: 'fixed',
    left: `${a.left}px`,
    top: `${a.top}px`,
    width: `${a.width}px`,
    height: `${a.height}px`,
    zIndex: '90',
    pointerEvents: 'none',
    objectFit: 'contain',
  });
  clon.alt = '';
  document.body.appendChild(clon);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const escala = Math.max(0.08, (b.height * 0.9) / a.height);
  const anim = clon.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.35 - 60}px) scale(${(1 + escala) / 2})`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(${escala})`, opacity: 0.2 },
    ],
    { duration: 560, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  );
  anim.onfinish = anim.oncancel = () => {
    clon.remove();
    destino.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });
  };
}
