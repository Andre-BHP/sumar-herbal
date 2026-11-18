from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
from datetime import datetime
from app.infrastructure.database.connection import get_db
from app.infrastructure.repositories.orden_repository_impl import OrdenRepositoryImpl
from app.infrastructure.repositories.producto_repository_impl import ProductoRepositoryImpl
from app.application.use_cases.orden_use_cases import (
    CrearOrden, ObtenerMisOrdenes, ObtenerTodasLasOrdenes,
    ObtenerOrdenPorId, ActualizarEstadoOrden, CancelarOrden
)
from app.adapters.auth import solo_admin, usuario_autenticado

router = APIRouter(prefix="/ordenes", tags=["Ordenes"])

class ItemOrdenRequest(BaseModel):
    producto_id: int
    cantidad: int

class OrdenRequest(BaseModel):
    items: List[ItemOrdenRequest]
    direccion_envio: str = None
    notas: str = None

class ActualizarEstadoRequest(BaseModel):
    estado: str

class ItemOrdenResponse(BaseModel):
    id: int
    producto_id: int
    nombre_producto: str
    precio_unitario: float
    cantidad: int
    subtotal: float = 0.0

class OrdenResponse(BaseModel):
    id: int
    usuario_id: int
    estado: str
    fecha_creacion: datetime
    direccion_envio: str = None
    notas: str = None
    items: List[ItemOrdenResponse]
    total: float = 0.0

def orden_a_response(orden) -> dict:
    items = []
    for item in orden.items:
        items.append({
            "id": item.id,
            "producto_id": item.producto_id,
            "nombre_producto": item.nombre_producto,
            "precio_unitario": item.precio_unitario,
            "cantidad": item.cantidad,
            "subtotal": item.subtotal()
        })
    return {
        "id": orden.id,
        "usuario_id": orden.usuario_id,
        "estado": orden.estado.value,
        "fecha_creacion": orden.fecha_creacion,
        "direccion_envio": orden.direccion_envio,
        "notas": orden.notas,
        "items": items,
        "total": orden.calcular_total()
    }

@router.post("/", status_code=201)
def crear_orden(datos: OrdenRequest, payload: dict = Depends(usuario_autenticado), db: Session = Depends(get_db)):
    orden_repo = OrdenRepositoryImpl(db)
    producto_repo = ProductoRepositoryImpl(db)
    use_case = CrearOrden(orden_repo, producto_repo)
    try:
        datos_dict = datos.model_dump()
        datos_dict["usuario_id"] = int(payload["sub"])
        orden = use_case.ejecutar(datos_dict)
        return orden_a_response(orden)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/")
def obtener_todas(payload: dict = Depends(solo_admin), db: Session = Depends(get_db)):
    repo = OrdenRepositoryImpl(db)
    use_case = ObtenerTodasLasOrdenes(repo)
    ordenes = use_case.ejecutar()
    return [orden_a_response(o) for o in ordenes]

@router.get("/mis-ordenes")
def obtener_mis_ordenes(payload: dict = Depends(usuario_autenticado), db: Session = Depends(get_db)):
    repo = OrdenRepositoryImpl(db)
    use_case = ObtenerMisOrdenes(repo)
    ordenes = use_case.ejecutar(int(payload["sub"]))
    return [orden_a_response(o) for o in ordenes]

@router.get("/{id}")
def obtener_orden(id: int, payload: dict = Depends(usuario_autenticado), db: Session = Depends(get_db)):
    repo = OrdenRepositoryImpl(db)
    use_case = ObtenerOrdenPorId(repo)
    try:
        orden = use_case.ejecutar(id)
        if payload.get("rol") != "admin" and orden.usuario_id != int(payload["sub"]):
            raise HTTPException(status_code=403, detail="No tienes permiso para ver esta orden")
        return orden_a_response(orden)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.put("/{id}/estado")
def actualizar_estado(id: int, datos: ActualizarEstadoRequest, payload: dict = Depends(solo_admin), db: Session = Depends(get_db)):
    repo = OrdenRepositoryImpl(db)
    use_case = ActualizarEstadoOrden(repo)
    try:
        return orden_a_response(use_case.ejecutar(id, datos.estado))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.delete("/{id}/cancelar")
def cancelar_orden(id: int, payload: dict = Depends(usuario_autenticado), db: Session = Depends(get_db)):
    repo = OrdenRepositoryImpl(db)
    use_case = CancelarOrden(repo)
    try:
        return orden_a_response(use_case.ejecutar(id, int(payload["sub"])))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) 