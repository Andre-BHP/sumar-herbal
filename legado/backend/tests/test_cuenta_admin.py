import io

from PIL import Image

from tests.conftest import pedido, token_admin


def _registro(cliente, email="cliente@ejemplo.mx"):
    return cliente.post("/api/cuenta/registro", json={"nombre": "Cliente", "email": email, "password": "segura-123"})


def test_registro_login_y_mis_pedidos(cliente):
    r = _registro(cliente)
    assert r.status_code == 201
    token = r.json()["access_token"]
    h = {"Authorization": f"Bearer {token}"}
    pedido(cliente, [{"producto_id": 1, "cantidad": 1}], ).json()
    cliente.post("/api/checkout/pedido", headers=h, json={
        "lineas": [{"producto_id": 1, "cantidad": 1}],
        "cliente": {"nombre": "Cliente", "email": "cliente@ejemplo.mx", "telefono": "3312345678"},
        "envio": {"calle": "Calle 1", "colonia": "Centro", "ciudad": "Zapopan", "estado": "Jalisco", "cp": "45100"}})
    mios = cliente.get("/api/cuenta/pedidos", headers=h).json()
    assert len(mios) == 1


def test_registro_duplicado_y_password_corta(cliente):
    _registro(cliente)
    assert _registro(cliente).status_code == 400
    r = cliente.post("/api/cuenta/registro", json={"nombre": "X", "email": "x@ejemplo.mx", "password": "123"})
    assert r.status_code == 422


def test_limite_de_intentos_de_login(cliente):
    for _ in range(5):
        assert cliente.post("/api/cuenta/login", json={"email": "admin@ejemplo.mx", "password": "mala"}).status_code == 401
    r = cliente.post("/api/cuenta/login", json={"email": "admin@ejemplo.mx", "password": "clave-admin-123"})
    assert r.status_code == 429


def test_refresh(cliente):
    rt = _registro(cliente).json()["refresh_token"]
    assert cliente.post("/api/cuenta/refresh", json={"refresh_token": rt}).status_code == 200
    at = _registro(cliente, "otro@ejemplo.mx").json()["access_token"]
    assert cliente.post("/api/cuenta/refresh", json={"refresh_token": at}).status_code == 401


def test_admin_requiere_rol(cliente):
    assert cliente.get("/api/admin/pedidos").status_code == 401
    token = _registro(cliente).json()["access_token"]
    assert cliente.get("/api/admin/pedidos", headers={"Authorization": f"Bearer {token}"}).status_code == 403


def test_admin_flujo_de_pedido(cliente, cont):
    h = {"Authorization": f"Bearer {token_admin(cliente)}"}
    folio = pedido(cliente, [{"producto_id": 1, "cantidad": 1}]).json()["folio"]
    pid = cliente.post("/api/pagos/paypal/orden", json={"folio": folio}).json()["id"]
    cliente.post(f"/api/pagos/paypal/orden/{pid}/capturar")
    lista = cliente.get("/api/admin/pedidos?estado=pagada", headers=h).json()
    assert len(lista) == 1 and lista[0]["pagos"][0]["estado"] == "capturado"
    oid = lista[0]["id"]
    sin_guia = cliente.put(f"/api/admin/pedidos/{oid}/estado", headers=h, json={"estado": "enviada"})
    assert sin_guia.status_code == 400
    r = cliente.put(f"/api/admin/pedidos/{oid}/estado", headers=h,
                    json={"estado": "enviada", "paqueteria": "Estafeta", "guia": "123456"})
    assert r.status_code == 200 and r.json()["guia"] == "123456"
    assert any("va en camino" in a for _, a in cont.notificador.enviados)
    assert cliente.put(f"/api/admin/pedidos/{oid}/estado", headers=h, json={"estado": "pagada"}).status_code == 400
    rep = cliente.get("/api/admin/reporte?desde=2026-11-01&hasta=2026-11-30", headers=h).json()
    assert rep["pedidos"] == 1 and rep["por_producto"][0]["piezas"] == 1


def test_admin_productos_y_envio(cliente):
    h = {"Authorization": f"Bearer {token_admin(cliente)}"}
    r = cliente.post("/api/admin/productos", headers=h, json={"nombre": "Tintura Nueva", "linea": "Tinturas",
                                                              "precio_centavos": 30000, "stock": 3})
    assert r.status_code == 201 and r.json()["slug"] == "tintura-nueva"
    pid = r.json()["id"]
    assert cliente.put(f"/api/admin/productos/{pid}", headers=h, json={"precio_centavos": 0}).status_code == 422
    assert cliente.put(f"/api/admin/productos/{pid}", headers=h, json={"linea": "Otra"}).status_code == 400
    assert cliente.delete(f"/api/admin/productos/{pid}", headers=h).status_code == 204
    assert all(p["id"] != pid for p in cliente.get("/api/productos").json())
    r = cliente.put("/api/admin/envio", headers=h, json={"costo_centavos": 9900, "gratis_desde_centavos": None})
    assert r.status_code == 200
    assert cliente.get("/api/envio").json()["costo_centavos"] == 9900


def test_admin_imagen_se_procesa(cliente, cont):
    h = {"Authorization": f"Bearer {token_admin(cliente)}"}
    img = Image.new("RGB", (800, 600), "white")
    img.paste(Image.new("RGB", (200, 400), "purple"), (300, 100))
    buf = io.BytesIO()
    img.save(buf, "PNG")
    r = cliente.post("/api/admin/productos/1/imagen", headers=h, files={"archivo": ("f.png", buf.getvalue(), "image/png")})
    assert r.status_code == 200, r.text
    assert "/media/productos/p1-" in r.json()["imagen"]
    malo = cliente.post("/api/admin/productos/1/imagen", headers=h, files={"archivo": ("f.png", b"no", "image/png")})
    assert malo.status_code == 400
