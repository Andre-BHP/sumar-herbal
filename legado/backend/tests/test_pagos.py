from app.domain.ports.servicios import COMPLETADO, REEMBOLSADO, EventoPago
from tests.conftest import pedido, stock


def _pagar_paypal(cliente, folio):
    pid = cliente.post("/api/pagos/paypal/orden", json={"folio": folio}).json()["id"]
    return pid, cliente.post(f"/api/pagos/paypal/orden/{pid}/capturar")


def test_config_publica_sin_secretos(cliente):
    d = cliente.get("/api/pagos/config").json()
    assert set(d) == {"paypal_client_id", "paypal_modo", "stripe_llave_publicable", "moneda"}


def test_paypal_crea_con_total_del_servidor(cliente, cont):
    folio = pedido(cliente, [{"producto_id": 1, "cantidad": 2}]).json()["folio"]
    pid = cliente.post("/api/pagos/paypal/orden", json={"folio": folio}).json()["id"]
    assert cont.paypal.ordenes[pid] == 52000


def test_paypal_captura_marca_pagada_y_es_idempotente(cliente, cont):
    folio = pedido(cliente, [{"producto_id": 1, "cantidad": 1}]).json()["folio"]
    pid, r = _pagar_paypal(cliente, folio)
    assert r.status_code == 200
    assert r.json() == {"folio": folio, "estado": "pagada"}
    r2 = cliente.post(f"/api/pagos/paypal/orden/{pid}/capturar")
    assert r2.json()["estado"] == "pagada"
    assert cont.paypal.capturas == 1
    asuntos = [a for _, a in cont.notificador.enviados]
    assert any(folio in a for a in asuntos)


def test_paypal_monto_distinto_no_marca_pagada(cliente, cont):
    folio = pedido(cliente, [{"producto_id": 1, "cantidad": 1}]).json()["folio"]
    cont.paypal.monto_forzado = 100
    _, r = _pagar_paypal(cliente, folio)
    assert r.status_code == 402
    estado = cliente.post("/api/pedidos/rastrear", json={"folio": folio, "email": "ana@ejemplo.mx"}).json()["estado"]
    assert estado == "pendiente"


def test_paypal_rechazado(cliente, cont):
    folio = pedido(cliente, [{"producto_id": 1, "cantidad": 1}]).json()["folio"]
    cont.paypal.rechazar = True
    _, r = _pagar_paypal(cliente, folio)
    assert r.status_code == 402


def test_no_se_paga_apartado_vencido(cliente, cont):
    folio = pedido(cliente, [{"producto_id": 1, "cantidad": 1}]).json()["folio"]
    cont.reloj.avanzar(20)
    r = cliente.post("/api/pagos/paypal/orden", json={"folio": folio})
    assert r.status_code == 402


def test_webhook_paypal_respaldo_y_repetido(cliente, cont):
    folio = pedido(cliente, [{"producto_id": 1, "cantidad": 1}]).json()["folio"]
    pid = cliente.post("/api/pagos/paypal/orden", json={"folio": folio}).json()["id"]
    ev = EventoPago("WH-1", COMPLETADO, pid, 32000, "MXN", "CAP-1")
    cont.paypal.eventos = [ev, ev]
    assert cliente.post("/api/pagos/paypal/webhook", content=b"{}").json()["resultado"] == "pagada"
    assert cliente.post("/api/pagos/paypal/webhook", content=b"{}").json()["resultado"] == "repetido"


def test_webhook_firma_invalida_no_cambia_nada(cliente, cont):
    folio = pedido(cliente, [{"producto_id": 1, "cantidad": 1}]).json()["folio"]
    cliente.post("/api/pagos/paypal/orden", json={"folio": folio})
    r = cliente.post("/api/pagos/paypal/webhook", content=b"{}")
    assert "resultado" not in r.json()


def test_stripe_intento_y_webhook(cliente, cont):
    folio = pedido(cliente, [{"producto_id": 2, "cantidad": 1}]).json()["folio"]
    r = cliente.post("/api/pagos/stripe/intento", json={"folio": folio})
    assert r.json()["client_secret"] == "pi_1_secret"
    assert cont.stripe.intentos["pi_1"] == 30000
    cont.stripe.eventos = [EventoPago("evt_1", COMPLETADO, "pi_1", 30000, "mxn", "ch_1")]
    r = cliente.post("/api/pagos/stripe/webhook", content=b"{}", headers={"stripe-signature": "t=1,v1=x"})
    assert r.json()["resultado"] == "pagada"


def test_stripe_webhook_tardio_reactiva_si_hay_stock(cliente, cont):
    folio = pedido(cliente, [{"producto_id": 2, "cantidad": 1}]).json()["folio"]
    cliente.post("/api/pagos/stripe/intento", json={"folio": folio})
    cont.reloj.avanzar(20)
    pedido(cliente, [{"producto_id": 1, "cantidad": 1}])  # dispara el barrido
    assert stock(cont, 2) == 3
    cont.stripe.eventos = [EventoPago("evt_2", COMPLETADO, "pi_1", 30000, "mxn", "ch_2")]
    r = cliente.post("/api/pagos/stripe/webhook", content=b"{}", headers={"stripe-signature": "x"})
    assert r.json()["resultado"] == "pagada"
    assert stock(cont, 2) == 2


def test_stripe_webhook_tardio_sin_stock_avisa(cliente, cont):
    folio = pedido(cliente, [{"producto_id": 2, "cantidad": 3}]).json()["folio"]
    cliente.post("/api/pagos/stripe/intento", json={"folio": folio})
    cont.reloj.avanzar(20)
    pedido(cliente, [{"producto_id": 2, "cantidad": 3}])
    cont.stripe.eventos = [EventoPago("evt_3", COMPLETADO, "pi_1", 66000, "mxn", "ch_3")]
    r = cliente.post("/api/pagos/stripe/webhook", content=b"{}", headers={"stripe-signature": "x"})
    assert r.json()["resultado"] == "sin_stock"
    assert any("Pago sin stock" in a for _, a in cont.notificador.enviados)


def test_reembolso_cancela_y_devuelve_stock(cliente, cont):
    folio = pedido(cliente, [{"producto_id": 1, "cantidad": 2}]).json()["folio"]
    pid, _ = _pagar_paypal(cliente, folio)
    assert stock(cont, 1) == 3
    cont.paypal.eventos = [EventoPago("WH-R", REEMBOLSADO, pid)]
    assert cliente.post("/api/pagos/paypal/webhook", content=b"{}").json()["resultado"] == "reembolsado"
    assert stock(cont, 1) == 5


def test_simulado_prohibido_en_produccion():
    import pytest
    from app.config import Config
    with pytest.raises(RuntimeError):
        Config(entorno="produccion", jwt_secret="x" * 40, pagos_simulados=True, cors_origenes=["https://a.mx"]).validar()
