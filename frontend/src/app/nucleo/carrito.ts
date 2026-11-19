import { Injectable, PLATFORM_ID, computed, effect, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { LineaCarrito, Producto } from './modelos';

const CLAVE = 'sumar.carrito.v1';
const MAX = 20;

/** Carrito en el navegador. Los precios aquí solo son para mostrar: el servidor recalcula todo. */
@Injectable({ providedIn: 'root' })
export class Carrito {
  private navegador = isPlatformBrowser(inject(PLATFORM_ID));
  readonly lineas = signal<LineaCarrito[]>(this.leer());
  readonly abierto = signal(false);
  /** Aumenta cada vez que se agrega algo; el ícono de la bolsa lo usa para rebotar. */
  readonly pulso = signal(0);

  readonly piezas = computed(() => this.lineas().reduce((n, l) => n + l.cantidad, 0));
  readonly subtotal = computed(() => this.lineas().reduce((n, l) => n + l.cantidad * l.precio_centavos, 0));

  constructor() {
    effect(() => {
      const lineas = this.lineas();
      if (!this.navegador) return;
      try {
        localStorage.setItem(CLAVE, JSON.stringify(lineas));
      } catch {
        /* almacenamiento lleno o bloqueado */
      }
    });
  }

  private leer(): LineaCarrito[] {
    if (!this.navegador) return [];
    try {
      const datos = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
      return Array.isArray(datos) ? datos.filter((l) => l && typeof l.producto_id === 'number') : [];
    } catch {
      return [];
    }
  }

  cantidadDe(id: number): number {
    return this.lineas().find((l) => l.producto_id === id)?.cantidad ?? 0;
  }

  agregar(p: Producto, cantidad = 1): void {
    const limite = Math.min(MAX, p.stock);
    this.lineas.update((ls) => {
      const i = ls.findIndex((l) => l.producto_id === p.id);
      if (i === -1) {
        return [
          ...ls,
          {
            producto_id: p.id,
            slug: p.slug,
            nombre: p.nombre,
            imagen: p.imagen,
            precio_centavos: p.precio_centavos,
            cantidad: Math.min(cantidad, limite),
            stock: p.stock,
          },
        ];
      }
      const copia = [...ls];
      copia[i] = { ...copia[i], cantidad: Math.min(copia[i].cantidad + cantidad, limite), stock: p.stock, precio_centavos: p.precio_centavos };
      return copia;
    });
    this.pulso.update((n) => n + 1);
  }

  cambiar(id: number, cantidad: number): void {
    if (cantidad <= 0) return this.quitar(id);
    this.lineas.update((ls) =>
      ls.map((l) => (l.producto_id === id ? { ...l, cantidad: Math.min(cantidad, MAX, l.stock || MAX) } : l)),
    );
  }

  quitar(id: number): void {
    this.lineas.update((ls) => ls.filter((l) => l.producto_id !== id));
  }

  vaciar(): void {
    this.lineas.set([]);
  }

  /** Ajusta precios y existencias con lo que respondió el servidor. */
  sincronizar(productos: Producto[]): void {
    const por = new Map(productos.map((p) => [p.id, p]));
    this.lineas.update((ls) =>
      ls
        .filter((l) => por.get(l.producto_id)?.disponible)
        .map((l) => {
          const p = por.get(l.producto_id)!;
          return { ...l, precio_centavos: p.precio_centavos, stock: p.stock, nombre: p.nombre, imagen: p.imagen, cantidad: Math.min(l.cantidad, p.stock) };
        }),
    );
  }

  paraApi(): { producto_id: number; cantidad: number }[] {
    return this.lineas().map((l) => ({ producto_id: l.producto_id, cantidad: l.cantidad }));
  }
}
