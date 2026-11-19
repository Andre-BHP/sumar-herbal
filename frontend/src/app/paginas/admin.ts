import { ChangeDetectionStrategy, Component, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Api, mensajeError } from '../nucleo/api';
import { SesionStore } from '../nucleo/sesion';
import { Seo } from '../nucleo/seo';
import { LINEAS, PedidoAdmin, ProductoAdmin, ReporteVentas } from '../nucleo/modelos';
import { EstadoPedidoPipe, FechaPipe, PesosPipe, pesos } from '../nucleo/formato';
import { FotoProducto } from '../componentes/foto-producto';

type Pestana = 'pedidos' | 'productos' | 'envio' | 'reporte';

@Component({
  selector: 'app-admin',
  imports: [FormsModule, PesosPipe, EstadoPedidoPipe, FechaPipe, FotoProducto],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="contenedor caja">
      <p class="antetitulo">Administración</p>
      <h1>Hola, <em>{{ sesion.usuario()?.nombre?.split(' ')?.[0] }}</em></h1>
      <div class="pestanas" role="tablist" aria-label="Secciones">
        @for (t of pestanas; track t.id) {
          <button type="button" role="tab" [attr.aria-selected]="pestana() === t.id" (click)="abrir(t.id)">{{ t.nombre }}</button>
        }
      </div>
      @if (aviso()) { <p class="aviso" role="status">{{ aviso() }}</p> }
      @if (error()) { <p class="aviso-error" role="alert">{{ error() }}</p> }

      @switch (pestana()) {
        @case ('pedidos') {
          <div class="filtro">
            <label for="f-estado">Mostrar</label>
            <select id="f-estado" [ngModel]="filtroEstado()" (ngModelChange)="filtroEstado.set($event); cargarPedidos()">
              <option value="">Todos</option>
              <option value="pagada">Por enviar (pagados)</option>
              <option value="enviada">Enviados</option>
              <option value="pendiente">Pendientes de pago</option>
              <option value="entregada">Entregados</option>
              <option value="cancelada">Cancelados</option>
            </select>
          </div>
          @if (pedidos(); as lista) {
            @if (!lista.length) { <p class="sub">No hay pedidos con ese filtro.</p> }
            <ul class="lista">
              @for (p of lista; track p.id) {
                <li class="pedido">
                  <div class="fila">
                    <span class="mono">{{ p.folio }}</span>
                    <span class="estado" [attr.data-estado]="p.estado">{{ p.estado | estadoPedido }}</span>
                    <span class="precio">{{ p.total_centavos | pesos }}</span>
                  </div>
                  <p><strong>{{ p.cliente_nombre }}</strong> · {{ p.cliente_telefono }} · <a [href]="'mailto:' + p.cliente_email">{{ p.cliente_email }}</a></p>
                  <p class="dir">{{ p.envio_calle }}, {{ p.envio_colonia }}, {{ p.envio_cp }} {{ p.envio_ciudad }}, {{ p.envio_estado }}@if (p.envio_referencias) {. {{ p.envio_referencias }}}</p>
                  <p class="items">@for (i of p.items; track i.producto_id; let ultimo = $last) {{{ i.cantidad }} × {{ i.nombre_producto }}@if (!ultimo) {, }}</p>
                  <p class="fecha">{{ p.creado_en | fecha }}@if (p.pagos.length) { · pago {{ p.pagos[p.pagos.length - 1].proveedor }} {{ p.pagos[p.pagos.length - 1].estado }}}@if (p.guia) { · {{ p.paqueteria }} {{ p.guia }}}</p>
                  @if (p.estado === 'pagada') {
                    <form class="envio" (ngSubmit)="enviar(p)">
                      <div class="campo"><label [for]="'paq-' + p.id">Paquetería</label><input [id]="'paq-' + p.id" [name]="'paq-' + p.id" [(ngModel)]="paqueteria[p.id]" required /></div>
                      <div class="campo"><label [for]="'guia-' + p.id">Número de guía</label><input [id]="'guia-' + p.id" [name]="'guia-' + p.id" [(ngModel)]="guia[p.id]" required /></div>
                      <button class="boton boton-primario" type="submit">Marcar enviado</button>
                    </form>
                  }
                  <div class="acciones">
                    @if (p.estado === 'enviada') { <button type="button" class="boton boton-secundario" (click)="cambiar(p, 'entregada')">Marcar entregado</button> }
                    @if (p.estado === 'pendiente' || p.estado === 'pagada') {
                      <button type="button" class="boton-texto peligro" (click)="cancelar(p)">Cancelar pedido</button>
                    }
                  </div>
                </li>
              }
            </ul>
          } @else { <div class="esqueleto" style="height: 200px"></div> }
        }

        @case ('productos') {
          <div class="filtro">
            <button type="button" class="boton boton-primario" (click)="nuevo()">Agregar producto</button>
          </div>
          @if (editando(); as e) {
            <form class="editor" (ngSubmit)="guardarProducto()">
              <h2>{{ e.id ? 'Editar' : 'Nuevo' }} producto</h2>
              <div class="dos">
                <div class="campo"><label for="p-nombre">Nombre</label><input id="p-nombre" name="nombre" [(ngModel)]="e.nombre" required /></div>
                <div class="campo"><label for="p-linea">Línea</label>
                  <select id="p-linea" name="linea" [(ngModel)]="e.linea">@for (l of lineas; track l.nombre) { <option [value]="l.nombre">{{ l.nombre }}</option> }</select>
                </div>
                <div class="campo"><label for="p-precio">Precio en pesos</label><input id="p-precio" name="precio" type="number" min="1" step="0.01" [(ngModel)]="precioPesos" required /></div>
                <div class="campo"><label for="p-stock">Existencias</label><input id="p-stock" name="stock" type="number" min="0" step="1" [(ngModel)]="e.stock" required /></div>
                <div class="campo"><label for="p-pres">Presentación</label><input id="p-pres" name="presentacion" [(ngModel)]="e.presentacion" placeholder="Gotero 30 ml" /></div>
                <div class="campo"><label for="p-obj">Objetivo de bienestar</label><input id="p-obj" name="objetivo" [(ngModel)]="e.objetivo" placeholder="Descanso y calma" /></div>
              </div>
              <div class="campo"><label for="p-desc">Descripción (apoyo al bienestar, sin prometer curar)</label><textarea id="p-desc" name="descripcion" [(ngModel)]="e.descripcion"></textarea></div>
              <div class="campo"><label for="p-uso">Modo de uso</label><textarea id="p-uso" name="modo_uso" [(ngModel)]="e.modo_uso"></textarea></div>
              <div class="campo"><label for="p-ing">Ingredientes</label><textarea id="p-ing" name="ingredientes" [(ngModel)]="e.ingredientes"></textarea></div>
              <div class="checks">
                <label><input type="checkbox" name="activo" [(ngModel)]="e.activo" /> Visible en la tienda</label>
                <label><input type="checkbox" name="venta" [(ngModel)]="e.venta_en_linea" /> Se paga en línea (si no, se pide por WhatsApp)</label>
                <label><input type="checkbox" name="destacado" [(ngModel)]="e.destacado" /> Destacado</label>
              </div>
              @if (e.id) {
                <div class="campo"><label for="p-foto">Foto (JPG, PNG o WebP; se recorta y optimiza sola)</label>
                  <input id="p-foto" type="file" accept="image/jpeg,image/png,image/webp" (change)="subirFoto(e.id!, $event)" />
                </div>
              }
              <div class="acciones">
                <button class="boton boton-primario" type="submit">Guardar</button>
                <button class="boton-texto" type="button" (click)="editando.set(null)">Cancelar</button>
              </div>
            </form>
          }
          @if (productos(); as lista) {
            <table class="tabla">
              <caption class="solo-lectores">Productos</caption>
              <thead><tr><th scope="col">Producto</th><th scope="col">Precio</th><th scope="col">Existencias</th><th scope="col">Estado</th><th scope="col"><span class="solo-lectores">Acciones</span></th></tr></thead>
              <tbody>
                @for (p of lista; track p.id) {
                  <tr [class.inactivo]="!p.activo">
                    <td><div class="prod"><app-foto-producto [imagen]="p.imagen" [alt]="p.nombre" sizes="48px" /><span>{{ p.nombre }}<small>{{ p.linea }}</small></span></div></td>
                    <td class="precio">{{ p.precio_centavos | pesos }}</td>
                    <td><input class="stock" type="number" min="0" [value]="p.stock" (change)="cambiarStock(p, $any($event.target).value)" [attr.aria-label]="'Existencias de ' + p.nombre" /></td>
                    <td>{{ p.activo ? (p.venta_en_linea ? 'En venta' : 'Solo WhatsApp') : 'Oculto' }}</td>
                    <td><button type="button" class="boton-texto" (click)="editar(p)">Editar</button></td>
                  </tr>
                }
              </tbody>
            </table>
          } @else { <div class="esqueleto" style="height: 200px"></div> }
        }

        @case ('envio') {
          <form class="editor" (ngSubmit)="guardarEnvio()">
            <h2>Envío</h2>
            <div class="dos">
              <div class="campo"><label for="e-costo">Costo fijo en pesos</label><input id="e-costo" name="costo" type="number" min="0" step="1" [(ngModel)]="envioCosto" /></div>
              <div class="campo"><label for="e-gratis">Envío gratis desde (vacío = nunca)</label><input id="e-gratis" name="gratis" type="number" min="0" step="1" [(ngModel)]="envioGratis" /></div>
              <div class="campo"><label for="e-paq">Paquetería habitual</label><input id="e-paq" name="paq" [(ngModel)]="envioPaqueteria" /></div>
            </div>
            <button class="boton boton-primario" type="submit">Guardar envío</button>
          </form>
        }

        @case ('reporte') {
          <form class="filtro" (ngSubmit)="cargarReporte()">
            <div class="campo"><label for="r-desde">Desde</label><input id="r-desde" name="desde" type="date" [(ngModel)]="desde" /></div>
            <div class="campo"><label for="r-hasta">Hasta</label><input id="r-hasta" name="hasta" type="date" [(ngModel)]="hasta" /></div>
            <button class="boton boton-secundario" type="submit">Ver</button>
          </form>
          @if (reporte(); as r) {
            <div class="kpis">
              <div><span class="antetitulo">Ventas</span><strong class="precio">{{ r.total_centavos | pesos }}</strong></div>
              <div><span class="antetitulo">Pedidos pagados</span><strong class="precio">{{ r.pedidos }}</strong></div>
              <div><span class="antetitulo">Ticket promedio</span><strong class="precio">{{ promedio() }}</strong></div>
            </div>
            <table class="tabla">
              <caption>Por producto</caption>
              <thead><tr><th scope="col">Producto</th><th scope="col">Piezas</th><th scope="col">Total</th></tr></thead>
              <tbody>@for (f of r.por_producto; track f.producto_id) { <tr><td>{{ f.nombre }}</td><td>{{ f.piezas }}</td><td class="precio">{{ f.total_centavos | pesos }}</td></tr> }</tbody>
            </table>
          }
        }
      }
    </div>
  `,
  styles: `
    .caja { display: grid; gap: var(--s-5); padding-block: var(--s-10); }
    h1 { font-size: var(--t-2xl); }
    h2 { font-size: var(--t-xl); }
    .sub { color: var(--muted); }
    .pestanas { display: flex; flex-wrap: wrap; gap: var(--s-2); border-bottom: 1px solid var(--linea); }
    .pestanas button { min-height: 44px; padding: 0 var(--s-4); border: 0; border-bottom: 2px solid transparent; background: none; cursor: pointer; font-weight: 500; }
    .pestanas [aria-selected='true'] { border-bottom-color: var(--lav); font-weight: 700; }
    .aviso { padding: var(--s-3) var(--s-4); border-radius: var(--r-sm); background: var(--fondo-microdosis); }
    .filtro { display: flex; flex-wrap: wrap; gap: var(--s-3); align-items: end; }
    .filtro select { min-height: 44px; padding: 0 var(--s-3); border-radius: var(--r-sm); border: 1.5px solid rgb(26 20 40 / 0.18); background: var(--white); }
    .lista { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--s-3); }
    .pedido { padding: var(--s-5); border-radius: var(--r-md); background: var(--white); border: 1px solid var(--linea); display: grid; gap: var(--s-2); font-size: var(--t-sm); }
    .fila { display: flex; flex-wrap: wrap; gap: var(--s-3); align-items: center; justify-content: space-between; font-size: var(--t-base); }
    .mono { font-family: var(--f-mono); font-weight: 600; }
    .estado { font-weight: 700; font-size: var(--t-xs); padding: 2px var(--s-2); border-radius: var(--r-pill); background: var(--lav-light); }
    .estado[data-estado='pagada'] { background: var(--fondo-microdosis); }
    .dir, .items, .fecha { color: var(--muted); }
    .envio { display: grid; grid-template-columns: 1fr; gap: var(--s-3); align-items: end; padding-top: var(--s-3); }
    @media (min-width: 720px) { .envio { grid-template-columns: 1fr 1fr auto; } }
    .acciones { display: flex; gap: var(--s-4); align-items: center; flex-wrap: wrap; }
    .peligro { color: var(--error); }
    .editor { display: grid; gap: var(--s-4); padding: var(--s-6); border-radius: var(--r-lg); background: var(--white); border: 1px solid var(--linea); max-width: 860px; }
    .dos { display: grid; gap: var(--s-4); grid-template-columns: 1fr; }
    @media (min-width: 720px) { .dos { grid-template-columns: 1fr 1fr; } }
    .checks { display: grid; gap: var(--s-2); font-size: var(--t-sm); }
    .checks input { accent-color: var(--lav); width: 18px; height: 18px; vertical-align: middle; margin-right: var(--s-2); }
    .tabla { width: 100%; border-collapse: collapse; font-size: var(--t-sm); display: block; overflow-x: auto; }
    .tabla caption { text-align: left; font-weight: 700; padding: var(--s-3) 0; }
    .tabla th, .tabla td { text-align: left; padding: var(--s-2) var(--s-3); border-bottom: 1px solid var(--linea); white-space: nowrap; }
    .tabla th { font-family: var(--f-mono); font-size: var(--t-xs); color: var(--muted); font-weight: 500; text-transform: uppercase; letter-spacing: 0.06em; }
    .prod { display: flex; gap: var(--s-3); align-items: center; }
    .prod app-foto-producto { width: 40px; flex: none; }
    .prod small { display: block; color: var(--muted); }
    .stock { width: 80px; min-height: 40px; padding: 0 var(--s-2); border-radius: var(--r-sm); border: 1.5px solid rgb(26 20 40 / 0.18); }
    .inactivo { opacity: 0.6; }
    .kpis { display: grid; gap: var(--s-3); grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); }
    .kpis div { padding: var(--s-5); border-radius: var(--r-md); background: var(--lav-light); display: grid; gap: var(--s-1); }
    .kpis strong { font-size: var(--t-xl); }
  `,
})
export class Admin {
  readonly sesion = inject(SesionStore);
  private api = inject(Api);
  private router = inject(Router);
  readonly lineas = LINEAS;
  readonly pestanas: { id: Pestana; nombre: string }[] = [
    { id: 'pedidos', nombre: 'Pedidos' },
    { id: 'productos', nombre: 'Productos e inventario' },
    { id: 'envio', nombre: 'Envío' },
    { id: 'reporte', nombre: 'Reporte de ventas' },
  ];
  readonly pestana = signal<Pestana>('pedidos');
  readonly aviso = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly filtroEstado = signal('pagada');
  readonly pedidos = signal<PedidoAdmin[] | null>(null);
  readonly productos = signal<ProductoAdmin[] | null>(null);
  readonly editando = signal<Partial<ProductoAdmin> | null>(null);
  readonly reporte = signal<ReporteVentas | null>(null);
  readonly promedio = computed(() => {
    const r = this.reporte();
    return r && r.pedidos ? pesos(Math.round(r.total_centavos / r.pedidos)) : pesos(0);
  });
  paqueteria: Record<number, string> = {};
  guia: Record<number, string> = {};
  precioPesos = 0;
  envioCosto = 0;
  envioGratis: number | null = null;
  envioPaqueteria = '';
  hasta = new Date().toISOString().slice(0, 10);
  desde = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);

  constructor() {
    inject(Seo).poner({ titulo: 'Administración', descripcion: 'Administración de Sumar Herbal.', ruta: '/admin', indexar: false });
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    if (!this.sesion.esAdmin()) {
      this.router.navigate(['/cuenta'], { queryParams: { volver: '/admin' } });
      return;
    }
    this.cargarPedidos();
  }

  private ok(msg: string): void {
    this.aviso.set(msg);
    this.error.set(null);
    setTimeout(() => this.aviso.set(null), 4000);
  }

  abrir(t: Pestana): void {
    this.pestana.set(t);
    this.error.set(null);
    if (t === 'pedidos') this.cargarPedidos();
    if (t === 'productos') this.cargarProductos();
    if (t === 'envio') this.cargarEnvio();
    if (t === 'reporte') this.cargarReporte();
  }

  cargarPedidos(): void {
    this.api.adminPedidos(this.filtroEstado() || undefined).subscribe({ next: (p) => this.pedidos.set(p), error: (e) => this.error.set(mensajeError(e)) });
  }

  private reemplazar(p: PedidoAdmin): void {
    this.pedidos.update((l) => (l ?? []).map((x) => (x.id === p.id ? p : x)));
  }

  async enviar(p: PedidoAdmin): Promise<void> {
    try {
      this.reemplazar(await firstValueFrom(this.api.adminCambiarEstado(p.id, 'enviada', this.paqueteria[p.id] ?? '', this.guia[p.id] ?? '')));
      this.ok(`Pedido ${p.folio} marcado como enviado. Se avisó al cliente por correo.`);
    } catch (e) {
      this.error.set(mensajeError(e));
    }
  }

  async cambiar(p: PedidoAdmin, estado: string): Promise<void> {
    try {
      this.reemplazar(await firstValueFrom(this.api.adminCambiarEstado(p.id, estado)));
      this.ok(`Pedido ${p.folio} actualizado.`);
    } catch (e) {
      this.error.set(mensajeError(e));
    }
  }

  cancelar(p: PedidoAdmin): void {
    const extra = p.estado === 'pagada' ? ' El reembolso se hace desde PayPal o Stripe.' : '';
    if (confirm(`¿Cancelar el pedido ${p.folio}? Las existencias regresan al inventario.${extra}`)) this.cambiar(p, 'cancelada');
  }

  cargarProductos(): void {
    this.api.adminProductos().subscribe({ next: (p) => this.productos.set(p), error: (e) => this.error.set(mensajeError(e)) });
  }

  nuevo(): void {
    this.precioPesos = 0;
    this.editando.set({ nombre: '', linea: 'Microdosis', stock: 0, descripcion: '', presentacion: '', ingredientes: '', modo_uso: '', objetivo: '', activo: true, venta_en_linea: true, destacado: false });
  }

  editar(p: ProductoAdmin): void {
    this.precioPesos = p.precio_centavos / 100;
    this.editando.set({ ...p });
    queueMicrotask(() => document.getElementById('p-nombre')?.focus());
  }

  async guardarProducto(): Promise<void> {
    const e = this.editando();
    if (!e) return;
    const datos = {
      nombre: e.nombre, linea: e.linea, precio_centavos: Math.round(Number(this.precioPesos) * 100), stock: Number(e.stock),
      descripcion: e.descripcion, presentacion: e.presentacion, ingredientes: e.ingredientes, modo_uso: e.modo_uso, objetivo: e.objetivo,
      activo: e.activo, venta_en_linea: e.venta_en_linea, destacado: e.destacado,
    };
    try {
      if (e.id) await firstValueFrom(this.api.adminActualizarProducto(e.id, datos));
      else await firstValueFrom(this.api.adminCrearProducto(datos));
      this.editando.set(null);
      this.ok('Producto guardado. La ficha pública se actualiza en la próxima publicación del sitio.');
      this.cargarProductos();
    } catch (err) {
      this.error.set(mensajeError(err));
    }
  }

  async cambiarStock(p: ProductoAdmin, valor: string): Promise<void> {
    const stock = Math.max(0, Math.floor(Number(valor)));
    try {
      await firstValueFrom(this.api.adminActualizarProducto(p.id, { stock }));
      this.ok(`${p.nombre}: ${stock} en existencia.`);
    } catch (e) {
      this.error.set(mensajeError(e));
    }
  }

  async subirFoto(id: number, ev: Event): Promise<void> {
    const archivo = (ev.target as HTMLInputElement).files?.[0];
    if (!archivo) return;
    try {
      const p = await firstValueFrom(this.api.adminSubirImagen(id, archivo));
      this.editando.update((e) => (e ? { ...e, imagen: p.imagen } : e));
      this.ok('Foto procesada y guardada.');
      this.cargarProductos();
    } catch (e) {
      this.error.set(mensajeError(e));
    }
  }

  cargarEnvio(): void {
    this.api.adminEnvio().subscribe({
      next: (e) => {
        this.envioCosto = e.costo_centavos / 100;
        this.envioGratis = e.gratis_desde_centavos == null ? null : e.gratis_desde_centavos / 100;
        this.envioPaqueteria = e.paqueteria;
      },
      error: (e) => this.error.set(mensajeError(e)),
    });
  }

  async guardarEnvio(): Promise<void> {
    try {
      const g = this.envioGratis === null || (this.envioGratis as unknown) === '' ? null : Math.round(Number(this.envioGratis) * 100);
      await firstValueFrom(this.api.adminGuardarEnvio({ costo_centavos: Math.round(Number(this.envioCosto) * 100), gratis_desde_centavos: g, paqueteria: this.envioPaqueteria }));
      this.ok('Envío guardado.');
    } catch (e) {
      this.error.set(mensajeError(e));
    }
  }

  cargarReporte(): void {
    this.api.adminReporte(this.desde, this.hasta).subscribe({ next: (r) => this.reporte.set(r), error: (e) => this.error.set(mensajeError(e)) });
  }
}
