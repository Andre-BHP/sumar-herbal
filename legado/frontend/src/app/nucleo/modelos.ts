export type Linea = 'Microdosis' | 'Tinturas' | 'CBD' | 'Aromaterapia' | 'Cuidado personal';

export const LINEAS: { nombre: Linea; slug: string; color: string; fondo: string }[] = [
  { nombre: 'Microdosis', slug: 'microdosis', color: 'var(--green)', fondo: 'var(--fondo-microdosis)' },
  { nombre: 'Tinturas', slug: 'tinturas', color: 'var(--lav)', fondo: 'var(--fondo-tinturas)' },
  { nombre: 'CBD', slug: 'cbd', color: 'var(--teal)', fondo: 'var(--fondo-cbd)' },
  { nombre: 'Aromaterapia', slug: 'aromaterapia', color: 'var(--teal)', fondo: 'var(--fondo-aromaterapia)' },
  { nombre: 'Cuidado personal', slug: 'cuidado-personal', color: 'var(--lav-light)', fondo: 'var(--fondo-cuidado)' },
];

export function datosLinea(linea: string) {
  return LINEAS.find((l) => l.nombre === linea) ?? LINEAS[1];
}

export interface Producto {
  id: number;
  slug: string;
  nombre: string;
  linea: Linea;
  precio_centavos: number;
  stock: number;
  disponible: boolean;
  descripcion: string;
  presentacion: string;
  ingredientes: string;
  modo_uso: string;
  objetivo: string;
  imagen: string | null;
  venta_en_linea: boolean;
  destacado: boolean;
}

export interface ProductoAdmin extends Producto {
  activo: boolean;
  posicion: number;
}

export interface LineaCarrito {
  producto_id: number;
  slug: string;
  nombre: string;
  imagen: string | null;
  precio_centavos: number;
  cantidad: number;
  stock: number;
}

export interface Cotizacion {
  lineas: { producto_id: number; nombre: string; cantidad: number; precio_unitario_centavos: number; subtotal_centavos: number }[];
  subtotal_centavos: number;
  envio_centavos: number;
  total_centavos: number;
}

export interface ItemPedido {
  producto_id: number;
  nombre_producto: string;
  precio_unitario_centavos: number;
  cantidad: number;
  subtotal_centavos: number;
}

export interface Pedido {
  folio: string;
  estado: 'pendiente' | 'pagada' | 'enviada' | 'entregada' | 'cancelada';
  cliente_nombre: string;
  items: ItemPedido[];
  subtotal_centavos: number;
  envio_centavos: number;
  total_centavos: number;
  envio_ciudad: string;
  envio_estado: string;
  paqueteria: string | null;
  guia: string | null;
  apartado_hasta: string | null;
  creado_en: string;
  pagado_en: string | null;
  enviado_en: string | null;
}

export interface PedidoAdmin extends Pedido {
  id: number;
  cliente_email: string;
  cliente_telefono: string;
  envio_calle: string;
  envio_colonia: string;
  envio_cp: string;
  envio_referencias: string;
  notas: string | null;
  pagos: { proveedor: string; referencia: string; estado: string; monto_centavos: number; captura_id: string | null; creado_en: string }[];
}

export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: 'admin' | 'cliente';
  telefono: string | null;
}

export interface Sesion {
  access_token: string;
  refresh_token: string;
  usuario: Usuario;
}

export interface ConfigPagos {
  paypal_client_id: string | null;
  paypal_modo: string;
  stripe_llave_publicable: string | null;
  moneda: string;
}

export const LEYENDA =
  'Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa.';

export const WHATSAPP = '523316160675';
export const CORREO = 'sumar.natural@gmail.com';
export const INSTAGRAM = 'https://www.instagram.com/sumar.herbal/';

export interface ReporteVentas {
  desde: string;
  hasta: string;
  pedidos: number;
  total_centavos: number;
  envio_centavos: number;
  por_producto: { producto_id: number; nombre: string; piezas: number; total_centavos: number }[];
  por_dia: { dia: string; total_centavos: number }[];
}
