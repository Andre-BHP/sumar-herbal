/** Búsqueda tolerante a acentos y a un error de dedo por palabra. */
export function normalizar(t: string): string {
  return t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .trim();
}

function distancia(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let minFila = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      minFila = Math.min(minFila, cur[j]);
    }
    if (minFila > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Cada palabra buscada debe aparecer (o casi) en el texto. */
export function coincide(consulta: string, texto: string): boolean {
  const q = normalizar(consulta).split(' ').filter(Boolean);
  if (!q.length) return true;
  const t = normalizar(texto);
  const palabras = t.split(' ');
  return q.every((w) => {
    if (t.includes(w)) return true;
    const tolerancia = w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0;
    return tolerancia > 0 && palabras.some((p) => distancia(w, p.slice(0, w.length + tolerancia), tolerancia) <= tolerancia);
  });
}
