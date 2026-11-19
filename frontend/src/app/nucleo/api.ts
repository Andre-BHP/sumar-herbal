import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ConfigPagos,
  Cotizacion,
  Pedido,
  PedidoAdmin,
  Producto,
  ProductoAdmin,
  Sesion,
  Usuario,
} from './modelos';

declare const API_URL: string;
export const API = typeof API_URL === 'string' ? API_URL : 'http://localhost:8000';

export interface DatosPedido {
  lineas: { producto_id: number; cantidad: number }[];
  cliente: { nombre: string; email: string; telefono: string };
  envio: { calle: string; colonia: string; ciudad: string; estado: string; cp: string; referencias: string };
  notas?: string;
}

/** Mensaje legible a partir de un error de la API. */
export function mensajeError(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return 'No hay conexión con la tienda. Revisa tu internet e intenta de nuevo.';
    const d = e.error?.detail;
    if (typeof d === 'string') return d;
  }
  return 'Algo salió mal. Intenta de nuevo.';
}

@Injectable({ providedIn: 'root' })
export class Api {
  private http = inject(HttpClient);

  productos(): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${API}/api/productos`);
  }
  masVendidos(limite = 4): Observable<Producto[]> {
    return this.http.get<Producto[]>(`${API}/api/productos/mas-vendidos`, { params: { limite } });
  }
  producto(slug: string): Observable<Producto> {
    return this.http.get<Producto>(`${API}/api/productos/${encodeURIComponent(slug)}`);
  }
  envio(): Observable<{ costo_centavos: number; gratis_desde_centavos: number | null }> {
    return this.http.get<{ costo_centavos: number; gratis_desde_centavos: number | null }>(`${API}/api/envio`);
  }
  cotizar(lineas: { producto_id: number; cantidad: number }[]): Observable<Cotizacion> {
    return this.http.post<Cotizacion>(`${API}/api/checkout/cotizar`, { lineas });
  }
  crearPedido(datos: DatosPedido): Observable<Pedido> {
    return this.http.post<Pedido>(`${API}/api/checkout/pedido`, datos);
  }
  rastrear(folio: string, email: string): Observable<Pedido> {
    return this.http.post<Pedido>(`${API}/api/pedidos/rastrear`, { folio, email });
  }
  configPagos(): Observable<ConfigPagos> {
    return this.http.get<ConfigPagos>(`${API}/api/pagos/config`);
  }
  paypalOrden(folio: string): Observable<{ id: string }> {
    return this.http.post<{ id: string }>(`${API}/api/pagos/paypal/orden`, { folio });
  }
  paypalCapturar(id: string): Observable<{ folio: string; estado: string }> {
    return this.http.post<{ folio: string; estado: string }>(`${API}/api/pagos/paypal/orden/${encodeURIComponent(id)}/capturar`, {});
  }
  stripeIntento(folio: string): Observable<{ client_secret: string }> {
    return this.http.post<{ client_secret: string }>(`${API}/api/pagos/stripe/intento`, { folio });
  }

  registro(datos: { nombre: string; email: string; password: string; telefono?: string }): Observable<Sesion> {
    return this.http.post<Sesion>(`${API}/api/cuenta/registro`, datos);
  }
  login(email: string, password: string): Observable<Sesion> {
    return this.http.post<Sesion>(`${API}/api/cuenta/login`, { email, password });
  }
  refrescar(refresh_token: string): Observable<Sesion> {
    return this.http.post<Sesion>(`${API}/api/cuenta/refresh`, { refresh_token });
  }
  yo(): Observable<Usuario> {
    return this.http.get<Usuario>(`${API}/api/cuenta/yo`);
  }
  misPedidos(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${API}/api/cuenta/pedidos`);
  }

  adminProductos(): Observable<ProductoAdmin[]> {
    return this.http.get<ProductoAdmin[]>(`${API}/api/admin/productos`);
  }
  adminCrearProducto(datos: Partial<ProductoAdmin>): Observable<ProductoAdmin> {
    return this.http.post<ProductoAdmin>(`${API}/api/admin/productos`, datos);
  }
  adminActualizarProducto(id: number, datos: Partial<ProductoAdmin>): Observable<ProductoAdmin> {
    return this.http.put<ProductoAdmin>(`${API}/api/admin/productos/${id}`, datos);
  }
  adminArchivarProducto(id: number): Observable<void> {
    return this.http.delete<void>(`${API}/api/admin/productos/${id}`);
  }
  adminSubirImagen(id: number, archivo: File): Observable<ProductoAdmin> {
    const f = new FormData();
    f.append('archivo', archivo);
    return this.http.post<ProductoAdmin>(`${API}/api/admin/productos/${id}/imagen`, f);
  }
  adminPedidos(estado?: string): Observable<PedidoAdmin[]> {
    return this.http.get<PedidoAdmin[]>(`${API}/api/admin/pedidos`, { params: estado ? { estado } : {} });
  }
  adminCambiarEstado(id: number, estado: string, paqueteria = '', guia = ''): Observable<PedidoAdmin> {
    return this.http.put<PedidoAdmin>(`${API}/api/admin/pedidos/${id}/estado`, { estado, paqueteria, guia });
  }
  adminEnvio(): Observable<{ costo_centavos: number; gratis_desde_centavos: number | null; paqueteria: string }> {
    return this.http.get<{ costo_centavos: number; gratis_desde_centavos: number | null; paqueteria: string }>(`${API}/api/admin/envio`);
  }
  adminGuardarEnvio(d: { costo_centavos: number; gratis_desde_centavos: number | null; paqueteria: string }) {
    return this.http.put(`${API}/api/admin/envio`, d);
  }
  adminReporte(desde: string, hasta: string) {
    return this.http.get<{
      desde: string;
      hasta: string;
      pedidos: number;
      total_centavos: number;
      envio_centavos: number;
      por_producto: { producto_id: number; nombre: string; piezas: number; total_centavos: number }[];
      por_dia: { dia: string; total_centavos: number }[];
    }>(`${API}/api/admin/reporte`, { params: { desde, hasta } });
  }
}
