// Datos reales de datos/productos.csv y bolsa de la muestra. Cada dirección define su propio aspecto.
const P = @@PRODUCTOS@@;
const L = @@LINEAS@@;
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const pesos = (n) => '$' + n.toLocaleString('es-MX');
const bolsa = new Map([['microdosis-relax', 1], ['aromazen-lavanda', 1]]);

function pintarBolsa() {
  let total = 0, piezas = 0;
  $('#lineas').innerHTML = [...bolsa].map(([id, n]) => {
    const p = P[id];
    total += p.p * n; piezas += n;
    return `<li><span class="mini"><img src="${p.img}" alt=""></span>
      <div class="que"><b>${p.n}</b><span>${p.l}</span></div>
      <div class="cant" role="group" aria-label="Cantidad de ${p.n}">
        <button type="button" data-mas="-1" data-id="${id}" aria-label="Quitar uno de ${p.n}">−</button><output>${n}</output>
        <button type="button" data-mas="1" data-id="${id}" aria-label="Agregar uno de ${p.n}">+</button></div>
      <strong class="num">${pesos(p.p * n)}</strong></li>`;
  }).join('') || '<li class="vacia">Tu bolsa está vacía. Elige un producto para empezar.</li>';
  $$('[data-total]').forEach((e) => (e.textContent = pesos(total)));
  $$('[data-piezas]').forEach((e) => (e.textContent = piezas));
}
document.addEventListener('click', (e) => {
  const mas = e.target.closest('[data-mas]');
  if (mas) {
    const n = (bolsa.get(mas.dataset.id) || 0) + +mas.dataset.mas;
    n > 0 ? bolsa.set(mas.dataset.id, n) : bolsa.delete(mas.dataset.id);
    pintarBolsa();
    const otro = $(`[data-id="${mas.dataset.id}"][data-mas="${mas.dataset.mas}"]`);
    if (otro) otro.focus();
  }
  const ag = e.target.closest('[data-agregar]');
  if (ag) {
    bolsa.set(ag.dataset.agregar, (bolsa.get(ag.dataset.agregar) || 0) + 1);
    pintarBolsa();
    const t = ag.dataset.t || (ag.dataset.t = ag.textContent);
    ag.textContent = 'Agregado';
    clearTimeout(ag._t);
    ag._t = setTimeout(() => (ag.textContent = t), 1200);
  }
});

// Selector de línea: cambia el texto y filtra la cuadrícula. «Ver todo» la regresa completa.
function elegir(linea, filtrar = true) {
  $$('[data-linea]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.linea === linea));
  document.documentElement.dataset.activa = linea;
  const d = L[linea];
  $('#l-nombre').textContent = linea;
  $('#l-texto').textContent = d.t;
  $('#l-datos').textContent = `${d.c} productos, ${d.r}`;
  if (!filtrar) return;
  $$('[data-de]').forEach((e) => (e.hidden = e.dataset.de !== linea));
  $('#todo').hidden = false;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-linea]');
  if (b) elegir(b.dataset.linea);
  if (e.target.closest('#todo')) {
    $$('[data-de]').forEach((x) => (x.hidden = false));
    $('#todo').hidden = true;
  }
});
