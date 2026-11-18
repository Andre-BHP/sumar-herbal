from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from app.infrastructure.database.connection import get_db
from app.infrastructure.repositories.producto_repository_impl import ProductoRepositoryImpl
from app.application.use_cases.producto_use_cases import (
    CrearProducto, ObtenerProductos, ObtenerProductoPorId,
    ActualizarProducto, EliminarProducto
)
from app.adapters.auth import solo_admin
import shutil
import os

router = APIRouter(prefix="/productos", tags=["Productos"])

class ProductoRequest(BaseModel):
    nombre: str
    descripcion: str
    precio: float
    stock: int
    categoria: str
    imagen: Optional[str] = None
    disponible: bool = True

class ProductoResponse(BaseModel):
    id: int
    nombre: str
    descripcion: str
    precio: float
    stock: int
    categoria: str
    imagen: Optional[str]
    disponible: bool

    class Config:
        from_attributes = True

@router.get("/", response_model=List[ProductoResponse])
def obtener_productos(categoria: Optional[str] = None, db: Session = Depends(get_db)):
    repo = ProductoRepositoryImpl(db)
    use_case = ObtenerProductos(repo)
    return use_case.ejecutar(categoria)

@router.get("/{id}", response_model=ProductoResponse)
def obtener_producto(id: int, db: Session = Depends(get_db)):
    repo = ProductoRepositoryImpl(db)
    use_case = ObtenerProductoPorId(repo)
    try:
        return use_case.ejecutar(id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.post("/", response_model=ProductoResponse, status_code=201)
def crear_producto(datos: ProductoRequest, payload: dict = Depends(solo_admin), db: Session = Depends(get_db)):
    repo = ProductoRepositoryImpl(db)
    use_case = CrearProducto(repo)
    try:
        return use_case.ejecutar(datos.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.put("/{id}", response_model=ProductoResponse)
def actualizar_producto(id: int, datos: ProductoRequest, payload: dict = Depends(solo_admin), db: Session = Depends(get_db)):
    repo = ProductoRepositoryImpl(db)
    use_case = ActualizarProducto(repo)
    try:
        return use_case.ejecutar(id, datos.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.delete("/{id}")
def eliminar_producto(id: int, payload: dict = Depends(solo_admin), db: Session = Depends(get_db)):
    repo = ProductoRepositoryImpl(db)
    use_case = EliminarProducto(repo)
    try:
        use_case.ejecutar(id)
        return {"mensaje": "Producto eliminado correctamente"}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.post("/{id}/imagen")
async def subir_imagen(id: int, imagen: UploadFile = File(...), payload: dict = Depends(solo_admin), db: Session = Depends(get_db)):
    repo = ProductoRepositoryImpl(db)
    producto = repo.obtener_por_id(id)
    if not producto:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    os.makedirs("imagenes", exist_ok=True)
    extension = imagen.filename.split(".")[-1]
    nombre_archivo = f"producto_{id}.{extension}"
    ruta = f"imagenes/{nombre_archivo}"
    with open(ruta, "wb") as buffer:
        shutil.copyfileobj(imagen.file, buffer)
    producto.imagen = nombre_archivo
    repo.actualizar(producto)
    return {"mensaje": "Imagen subida correctamente", "imagen": nombre_archivo}