import { Pipe, PipeTransform } from '@angular/core';

const MXN = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0, maximumFractionDigits: 2 });

export function pesos(centavos: number | null | undefined): string {
  if (centavos == null) return '';
  return MXN.format(centavos / 100);
}

@Pipe({ name: 'pesos' })
export class PesosPipe implements PipeTransform {
  transform(centavos: number | null | undefined): string {
    return pesos(centavos);
  }
}

const ESTADOS: Record<string, string> = {
  pendiente: 'Pendiente de pago',
  pagada: 'Pagado',
  enviada: 'Enviado',
  entregada: 'Entregado',
  cancelada: 'Cancelado',
};

@Pipe({ name: 'estadoPedido' })
export class EstadoPedidoPipe implements PipeTransform {
  transform(estado: string): string {
    return ESTADOS[estado] ?? estado;
  }
}

const FECHA = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

@Pipe({ name: 'fecha' })
export class FechaPipe implements PipeTransform {
  transform(iso: string | null | undefined): string {
    if (!iso) return '';
    // El backend guarda UTC sin zona.
    return FECHA.format(new Date(iso.endsWith('Z') ? iso : iso + 'Z'));
  }
}

export function enlaceWhatsApp(numero: string, texto: string): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
