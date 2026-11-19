import { Routes } from '@angular/router';
import { Inicio } from './paginas/inicio';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'catalogo', loadComponent: () => import('./paginas/catalogo').then((m) => m.Catalogo) },
  { path: 'producto/:slug', loadComponent: () => import('./paginas/producto').then((m) => m.ProductoPagina) },
  { path: 'checkout', loadComponent: () => import('./paginas/checkout').then((m) => m.Checkout) },
  { path: 'pedido/:folio', loadComponent: () => import('./paginas/pedido').then((m) => m.PedidoPagina) },
  { path: 'rastrear', loadComponent: () => import('./paginas/pedido').then((m) => m.PedidoPagina) },
  { path: 'cuenta', loadComponent: () => import('./paginas/cuenta').then((m) => m.Cuenta) },
  { path: 'admin', loadComponent: () => import('./paginas/admin').then((m) => m.Admin) },
  { path: 'nosotros', loadComponent: () => import('./paginas/nosotros').then((m) => m.Nosotros) },
  { path: 'legal/:doc', loadComponent: () => import('./paginas/legal').then((m) => m.Legal) },
  { path: '**', loadComponent: () => import('./paginas/no-encontrado').then((m) => m.NoEncontrado) },
];
