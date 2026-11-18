from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel, EmailStr
from jose import jwt, JWTError
from app.infrastructure.database.connection import get_db
from app.infrastructure.repositories.usuario_repository_impl import UsuarioRepositoryImpl
from app.application.use_cases.usuario_use_cases import (
    RegistrarUsuario, LoginUsuario, ObtenerPerfil,
    ObtenerUsuarios, ActualizarUsuario
)
from app.adapters.auth import (
    crear_access_token, crear_refresh_token,
    verificar_token, solo_admin, usuario_autenticado,
    SECRET_KEY, ALGORITHM
)

router = APIRouter(prefix="/usuarios", tags=["Usuarios"])

class RegistroRequest(BaseModel):
    nombre: str
    email: EmailStr
    password: str
    telefono: str = None
    direccion: str = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class RefreshRequest(BaseModel):
    refresh_token: str

class UsuarioResponse(BaseModel):
    id: int
    nombre: str
    email: str
    rol: str
    telefono: str = None
    direccion: str = None
    activo: bool

class ActualizarRequest(BaseModel):
    nombre: str = None
    telefono: str = None
    direccion: str = None
    activo: bool = None

@router.post("/registro", status_code=201)
def registro(datos: RegistroRequest, db: Session = Depends(get_db)):
    repo = UsuarioRepositoryImpl(db)
    use_case = RegistrarUsuario(repo)
    try:
        usuario = use_case.ejecutar(datos.model_dump())
        access_token = crear_access_token({"sub": str(usuario.id), "rol": usuario.rol.value})
        refresh_token = crear_refresh_token({"sub": str(usuario.id), "rol": usuario.rol.value})
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "usuario": {
                "id": usuario.id,
                "nombre": usuario.nombre,
                "email": usuario.email,
                "rol": usuario.rol.value
            }
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/login")
def login(datos: LoginRequest, db: Session = Depends(get_db)):
    repo = UsuarioRepositoryImpl(db)
    use_case = LoginUsuario(repo)
    try:
        usuario = use_case.ejecutar(datos.email, datos.password)
        access_token = crear_access_token({"sub": str(usuario.id), "rol": usuario.rol.value})
        refresh_token = crear_refresh_token({"sub": str(usuario.id), "rol": usuario.rol.value})
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "usuario": {
                "id": usuario.id,
                "nombre": usuario.nombre,
                "email": usuario.email,
                "rol": usuario.rol.value
            }
        }
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))

@router.post("/refresh")
def refresh_token(datos: RefreshRequest):
    try:
        payload = jwt.decode(datos.refresh_token, SECRET_KEY, algorithms=[ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Token inválido")
        nuevo_access = crear_access_token({"sub": payload["sub"], "rol": payload["rol"]})
        return {"access_token": nuevo_access, "token_type": "bearer"}
    except JWTError:
        raise HTTPException(status_code=401, detail="Refresh token inválido o expirado")

@router.get("/me")
def mi_perfil(payload: dict = Depends(verificar_token), db: Session = Depends(get_db)):
    repo = UsuarioRepositoryImpl(db)
    use_case = ObtenerPerfil(repo)
    try:
        return use_case.ejecutar(int(payload["sub"]))
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.get("/", response_model=List[UsuarioResponse])
def obtener_usuarios(payload: dict = Depends(solo_admin), db: Session = Depends(get_db)):
    repo = UsuarioRepositoryImpl(db)
    use_case = ObtenerUsuarios(repo)
    return use_case.ejecutar()

@router.get("/{id}", response_model=UsuarioResponse)
def obtener_usuario(id: int, payload: dict = Depends(solo_admin), db: Session = Depends(get_db)):
    repo = UsuarioRepositoryImpl(db)
    use_case = ObtenerPerfil(repo)
    try:
        return use_case.ejecutar(id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

@router.put("/{id}", response_model=UsuarioResponse)
def actualizar_usuario(id: int, datos: ActualizarRequest, payload: dict = Depends(usuario_autenticado), db: Session = Depends(get_db)):
    if payload.get("rol") != "admin" and payload.get("sub") != str(id):
        raise HTTPException(status_code=403, detail="No puedes modificar otro usuario")
    repo = UsuarioRepositoryImpl(db)
    use_case = ActualizarUsuario(repo)
    try:
        return use_case.ejecutar(id, datos.model_dump(exclude_none=True))
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))