from typing import List, Optional
from sqlalchemy.orm import Session
from app.domain.entities.usuario import Usuario, RolUsuario
from app.domain.ports.usuario_repository import UsuarioRepository
from app.infrastructure.database.models import UsuarioModel

class UsuarioRepositoryImpl(UsuarioRepository):

    def __init__(self, db: Session):
        self.db = db

    def _model_a_entidad(self, model: UsuarioModel) -> Usuario:
        return Usuario(
            id=model.id,
            nombre=model.nombre,
            email=model.email,
            password_hash=model.password_hash,
            rol=RolUsuario(model.rol.value),
            telefono=model.telefono,
            direccion=model.direccion,
            activo=model.activo
        )

    def guardar(self, usuario: Usuario) -> Usuario:
        model = UsuarioModel(
            nombre=usuario.nombre,
            email=usuario.email,
            password_hash=usuario.password_hash,
            rol=usuario.rol.value,
            telefono=usuario.telefono,
            direccion=usuario.direccion,
            activo=usuario.activo
        )
        self.db.add(model)
        self.db.commit()
        self.db.refresh(model)
        return self._model_a_entidad(model)

    def obtener_por_id(self, id: int) -> Optional[Usuario]:
        model = self.db.query(UsuarioModel).filter(UsuarioModel.id == id).first()
        return self._model_a_entidad(model) if model else None

    def obtener_por_email(self, email: str) -> Optional[Usuario]:
        model = self.db.query(UsuarioModel).filter(UsuarioModel.email == email).first()
        return self._model_a_entidad(model) if model else None

    def obtener_todos(self) -> List[Usuario]:
        models = self.db.query(UsuarioModel).all()
        return [self._model_a_entidad(m) for m in models]

    def actualizar(self, usuario: Usuario) -> Usuario:
        model = self.db.query(UsuarioModel).filter(
            UsuarioModel.id == usuario.id
        ).first()
        if not model:
            raise ValueError(f"Usuario con id {usuario.id} no encontrado")
        model.nombre = usuario.nombre
        model.telefono = usuario.telefono
        model.direccion = usuario.direccion
        model.activo = usuario.activo
        self.db.commit()
        self.db.refresh(model)
        return self._model_a_entidad(model)

    def eliminar(self, id: int) -> bool:
        model = self.db.query(UsuarioModel).filter(UsuarioModel.id == id).first()
        if not model:
            return False
        self.db.delete(model)
        self.db.commit()
        return True
    