import { HttpErrorResponse, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import { API } from './api';
import { Sesion, Usuario } from './modelos';
import { HttpClient } from '@angular/common/http';

const CLAVE = 'sumar.sesion.v1';

@Injectable({ providedIn: 'root' })
export class SesionStore {
  private navegador = isPlatformBrowser(inject(PLATFORM_ID));
  private http = inject(HttpClient);
  readonly sesion = signal<Sesion | null>(this.leer());
  readonly usuario = computed<Usuario | null>(() => this.sesion()?.usuario ?? null);
  readonly esAdmin = computed(() => this.usuario()?.rol === 'admin');
  private refrescando: Observable<Sesion> | null = null;

  private leer(): Sesion | null {
    if (!this.navegador) return null;
    try {
      return JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    } catch {
      return null;
    }
  }

  guardar(s: Sesion | null): void {
    this.sesion.set(s);
    if (!this.navegador) return;
    try {
      if (s) localStorage.setItem(CLAVE, JSON.stringify(s));
      else localStorage.removeItem(CLAVE);
    } catch {
      /* sin almacenamiento */
    }
  }

  cerrar(): void {
    this.guardar(null);
  }

  /** Un solo refresco a la vez aunque fallen varias peticiones juntas. */
  refrescar(): Observable<Sesion> {
    const actual = this.sesion();
    if (!actual) return throwError(() => new Error('sin sesión'));
    if (!this.refrescando) {
      this.refrescando = this.http.post<Sesion>(`${API}/api/cuenta/refresh`, { refresh_token: actual.refresh_token }).pipe(
        shareReplay(1),
        finalize(() => (this.refrescando = null)),
      );
    }
    return this.refrescando;
  }
}

function conToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}

/** Agrega el token a las llamadas a la API y lo renueva una vez si venció. */
export const interceptorSesion: HttpInterceptorFn = (req: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const store = inject(SesionStore);
  const router = inject(Router);
  const s = store.sesion();
  const esApi = req.url.startsWith(API);
  const esRefresco = req.url.endsWith('/api/cuenta/refresh');
  if (!s || !esApi || esRefresco) return next(req);
  return next(conToken(req, s.access_token)).pipe(
    catchError((e) => {
      if (!(e instanceof HttpErrorResponse) || e.status !== 401) return throwError(() => e);
      return store.refrescar().pipe(
        catchError((err) => {
          store.cerrar();
          router.navigate(['/cuenta'], { queryParams: { vencida: 1 } });
          return throwError(() => err);
        }),
        switchMap((nueva) => {
          store.guardar(nueva);
          return next(conToken(req, nueva.access_token));
        }),
      );
    }),
  );
};
