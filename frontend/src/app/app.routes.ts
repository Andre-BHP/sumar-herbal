import { Routes } from '@angular/router';
import { Inicio } from './paginas/inicio';

export const routes: Routes = [
  { path: '', component: Inicio },
  { path: 'catalogo', loadComponent: () => import('./paginas/catalogo').then((m) => m.Catalogo) },
  { path: 'producto/:slug', loadComponent: () => import('./paginas/producto').then((m) => m.ProductoPagina) },
  { path: '**', loadComponent: () => import('./paginas/no-encontrado').then((m) => m.NoEncontrado) },
];
