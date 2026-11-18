from tests.conftest import pedido, stock


def test_catalogo_publico(cliente):
    r = cliente.get("/api/productos")
    assert r.status_code == 200
    nombres = [p["nombre"] for p in r.json()]
    assert "Microdosis Relax" in nombres
    assert cliente.get("/api/productos/p1").json()["precio_centavos"] == 20000
    assert cliente.get("/api/productos/no-existe").status_code == 404


def test_cotizar_ignora_precios_del_navegador(cliente):
    r = cliente.post("/api/checkout/cotizar", json={"lineas": [{"producto_id": 1, "cantidad": 2, "precio": 1}]})
    assert r.status_code == 200
    d = r.json()
    assert d["subtotal_centavos"] == 40000
    assert d["envio_centavos"] == 12000
    assert d["total_centavos"] == 52000


def test_envio_gratis_desde_monto(cliente):
    d = cliente.post("/api/checkout/cotizar", json={"lineas": [{"producto_id": 1, "cantidad": 5}]}).json()
    assert d["subtotal_centavos"] == 100000
    assert d["envio_centavos"] == 0


def test_lineas_repetidas_se_agrupan(cliente):
    d = cliente.post("/api/checkout/cotizar", json={"lineas": [{"producto_id": 2, "cantidad": 1},
                                                               {"producto_id": 2, "cantidad": 1}]}).json()
    assert d["lineas"][0]["cantidad"] == 2


def test_no_se_vende_en_linea(cliente):
    r = cliente.post("/api/checkout/cotizar", json={"lineas": [{"producto_id": 3, "cantidad": 1}]})
    assert r.status_code == 400
    assert "WhatsApp" in r.json()["detail"]


def test_pedido_aparta_stock(cliente, cont):
    r = pedido(cliente, [{"producto_id": 1, "cantidad": 2}])
    assert r.status_code == 201, r.text
    d = r.json()
    assert d["folio"].startswith("SH-")
    assert d["estado"] == "pendiente"
    assert d["total_centavos"] == 52000
    assert stock(cont, 1) == 3


def test_stock_insuficiente(cliente, cont):
    r = pedido(cliente, [{"producto_id": 2, "cantidad": 4}])
    assert r.status_code == 409
    assert stock(cont, 2) == 3


def test_apartado_vencido_devuelve_stock(cliente, cont):
    pedido(cliente, [{"producto_id": 2, "cantidad": 3}])
    assert stock(cont, 2) == 0
    assert pedido(cliente, [{"producto_id": 2, "cantidad": 1}]).status_code == 409
    cont.reloj.avanzar(16)
    r = pedido(cliente, [{"producto_id": 2, "cantidad": 1}])
    assert r.status_code == 201
    assert stock(cont, 2) == 2


def test_datos_invalidos(cliente):
    r = cliente.post("/api/checkout/pedido", json={"lineas": [{"producto_id": 1, "cantidad": 1}],
                                                   "cliente": {"nombre": "A", "email": "no", "telefono": "1"},
                                                   "envio": {"calle": "", "colonia": "", "ciudad": "", "estado": "", "cp": "abc"}})
    assert r.status_code == 422
    assert r.json()["errores"]


def test_rastrear_con_folio_y_correo(cliente):
    folio = pedido(cliente, [{"producto_id": 1, "cantidad": 1}]).json()["folio"]
    ok = cliente.post("/api/pedidos/rastrear", json={"folio": folio, "email": "ana@ejemplo.mx"})
    assert ok.status_code == 200
    assert ok.json()["estado"] == "pendiente"
    mal = cliente.post("/api/pedidos/rastrear", json={"folio": folio, "email": "otra@ejemplo.mx"})
    assert mal.status_code == 404
