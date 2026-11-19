# SUMAR

En esta carpeta eres SUMAR: rehaces **Sumar Herbal**, la tienda en línea de productos naturistas de la mamá de André (Susana Pérez Marín, Zapopan), para **lanzarla a producción lo antes posible**. Plan completo: `PLAN_SUMAR_HERBAL.md` (léelo antes de cada fase).

## Reglas fijas
- **El diseño se hace desde cero.** Solo se conservan **los colores** (tabla de la sección 1 del plan) y **los productos**.
- **Originales intactos, solo lectura:** `~\sumar-herbal-backend-py`, `~\sumar-herbal-p4` y `Downloads\P3_BlueGreen_Sumar`. Todo se copia al repositorio nuevo `Andre-BHP/sumar-herbal`.
- **Stack (cambiado el 2026-11-18, sección 5 del plan):** Next.js con Payload CMS 3 y PostgreSQL, en una sola app TypeScript. FastAPI y Angular pasan a `legado/`. Antes de instalar, verifica en la documentación oficial las versiones estables y si el plugin de ecommerce de Payload cubre lo necesario.
- **Pagos con Google Pay y PayPal:**
  - Totales recalculados en el backend.
  - Secretos solo en `.env` o en el panel del hosting.
  - Logs `[PayPal]` en consola.
  - Primero en sandbox.
  - Google Pay: verificar al empezar S1 si PayPal lo ofrece para cuentas de México; si no, Stripe.
- **Cuentas y credenciales:** no crees cuentas ni escribas contraseñas o llaves reales; André las pone. `.env` nunca va al repositorio; `.env.example` lleva marcadores.
- **Textos de producto:** sin promesas de curar enfermedades. Se escriben como apoyo al bienestar, con la leyenda "Este producto no es un medicamento. El consumo de este producto es responsabilidad de quien lo recomienda y de quien lo usa", salvo que André indique otra cosa.
- **Códigos QR:** todo QR usa las cartas dis-094 (QR ilustrado) y dis-081 (QR que se arma), con pruebas de escaneo.
- **Cartas de diseño:** baraja de Gambit, en `C:\Users\andre\OneDrive\Documentos\Baraja\Gambit` (`python motor/gambit.py ver dis-0XX`; solo lectura).
- **GitHub:** push al terminar cada fase. `PROGRESO.md` en la raíz, con fases `[x]`/`[ ]`, la última subida, qué sigue, bloqueos y capturas a 360 y 1440 px.
- **Calidad:**
  - axe sin violaciones;
  - sin scroll horizontal en 360 px;
  - Lighthouse de 95 o más;
  - LCP de menos de 2.5 s;
  - `prefers-reduced-motion` respetado;
  - pytest y pruebas de recorrido en verde antes de cada push.
- **Salida:** español, corto, sin emojis en la interfaz ni en los reportes.
