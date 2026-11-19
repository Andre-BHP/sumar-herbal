"""Rutas de pago. El navegador solo manda el folio; el monto sale de la orden guardada."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request

from app.adapters.dependencias import contenedor, uow
from app.adapters.esquemas import FolioEntrada
from app.application.use_cases.pagos import (CapturarPayPal, PagarConPayPal, PagarConStripe,
                                             ProcesarEventoPago)
from app.domain.entities import pago as P

router = APIRouter(prefix="/api/pagos", tags=["Pagos"])


@router.get("/config")
def config_publica(c=Depends(contenedor)):
    """Solo identificadores públicos; los secretos nunca salen del servidor."""
    return {
        "paypal_client_id": "simulado" if c.config.pagos_simulados else (c.config.paypal_client_id or None),
        "paypal_modo": c.config.paypal_modo,
        "stripe_llave_publicable": c.config.stripe_publicable or None,
        "moneda": "MXN",
    }


@router.post("/paypal/orden")
def paypal_crear(datos: FolioEntrada, u=Depends(uow), c=Depends(contenedor)):
    return {"id": PagarConPayPal(u, c.paypal, c.reloj).ejecutar(datos.folio)}


@router.post("/paypal/orden/{paypal_id}/capturar")
def paypal_capturar(paypal_id: str, u=Depends(uow), c=Depends(contenedor)):
    r = CapturarPayPal(u, c.paypal, c.notificador, c.reloj, c.log_pagos).ejecutar(paypal_id)
    return {"folio": r.folio, "estado": r.estado}


@router.post("/paypal/webhook")
async def paypal_webhook(request: Request, u=Depends(uow), c=Depends(contenedor)):
    cuerpo = await request.body()
    evento = c.paypal.leer_webhook(dict(request.headers), cuerpo)
    if evento is None:
        # 200 para eventos que no interesan; la firma inválida ya quedó en el log.
        return {"ok": True}
    return {"ok": True, "resultado": ProcesarEventoPago(u, c.notificador, c.reloj, c.log_pagos).ejecutar(P.PAYPAL, evento)}


@router.post("/stripe/intento")
def stripe_intento(datos: FolioEntrada, u=Depends(uow), c=Depends(contenedor)):
    return {"client_secret": PagarConStripe(u, c.stripe, c.reloj).ejecutar(datos.folio)}


@router.post("/stripe/webhook")
async def stripe_webhook(request: Request, u=Depends(uow), c=Depends(contenedor)):
    cuerpo = await request.body()
    firma = request.headers.get("stripe-signature", "")
    if not firma:
        raise HTTPException(400, "Falta la firma")
    evento = c.stripe.leer_webhook(cuerpo, firma)
    if evento is None:
        return {"ok": True}
    return {"ok": True, "resultado": ProcesarEventoPago(u, c.notificador, c.reloj, c.log_pagos).ejecutar(P.STRIPE, evento)}
