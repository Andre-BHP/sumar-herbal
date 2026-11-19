from typing import List, Optional
from app.domain.entities.mensaje import Mensaje, Conversacion, RemitenteType
from app.domain.ports.chat_repository import ChatRepository
from app.domain.ports.respuesta_automatica_port import RespuestaAutomaticaPort
import uuid
from datetime import datetime

class IniciarConversacion:
    def __init__(self, repo: ChatRepository):
        self.repo = repo

    def ejecutar(self, cliente_id: str) -> Conversacion:
        # Si ya existe una conversación activa para este cliente, la reutilizamos
        # en lugar de crear una nueva cada vez que el cliente abre el chat.
        for c in self.repo.obtener_todas_conversaciones():
            if c.cliente_id == cliente_id and c.activa:
                return c

        conversacion = Conversacion(
            id=str(uuid.uuid4()),
            cliente_id=cliente_id
        )
        return self.repo.guardar_conversacion(conversacion)

class EnviarMensaje:
    def __init__(self, repo: ChatRepository, respuesta_port: RespuestaAutomaticaPort):
        self.repo = repo
        self.respuesta_port = respuesta_port

    def ejecutar(self, conversacion_id: str, contenido: str) -> dict:
        if not contenido.strip():
            raise ValueError("El mensaje no puede estar vacío")

        # ¿Es el primer mensaje del cliente en esta conversación?
        mensajes_previos = self.repo.obtener_mensajes_por_conversacion(conversacion_id)
        es_primer_mensaje_cliente = not any(
            m.remitente == RemitenteType.CLIENTE for m in mensajes_previos
        )

        mensaje_cliente = Mensaje(
            conversacion_id=conversacion_id,
            contenido=contenido,
            remitente=RemitenteType.CLIENTE
        )
        self.repo.guardar_mensaje(mensaje_cliente)

        respuesta_text = self.respuesta_port.obtener_respuesta(contenido)
        mensaje_asistente = None

        if respuesta_text:
            # Siempre responder cuando hay match de pregunta frecuente
            mensaje_asistente = Mensaje(
                conversacion_id=conversacion_id,
                contenido=respuesta_text,
                remitente=RemitenteType.ASISTENTE
            )
            self.repo.guardar_mensaje(mensaje_asistente)
        elif es_primer_mensaje_cliente:
            # Sin match de FAQ, pero es el primer mensaje: avisar una sola vez
            # que un asesor atenderá la conversación.
            mensaje_asistente = Mensaje(
                conversacion_id=conversacion_id,
                contenido="Gracias por tu mensaje. Un asesor te atenderá pronto.",
                remitente=RemitenteType.ASISTENTE
            )
            self.repo.guardar_mensaje(mensaje_asistente)
        # Si no hay match y NO es el primer mensaje, no se genera respuesta
        # automática (para no repetir "un asesor te atenderá" en cada mensaje).

        return {
            "mensaje_cliente": mensaje_cliente,
            "respuesta_asistente": mensaje_asistente
        }

class EnviarMensajeAdmin:
    """Guarda un mensaje del admin en la conversación, SIN disparar
    respuesta automática del asistente."""
    def __init__(self, repo: ChatRepository):
        self.repo = repo

    def ejecutar(self, conversacion_id: str, contenido: str) -> Mensaje:
        if not contenido.strip():
            raise ValueError("El mensaje no puede estar vacío")

        mensaje_admin = Mensaje(
            conversacion_id=conversacion_id,
            contenido=contenido,
            remitente=RemitenteType.ADMIN
        )
        self.repo.guardar_mensaje(mensaje_admin)
        return mensaje_admin

class ObtenerHistorial:
    def __init__(self, repo: ChatRepository):
        self.repo = repo

    def ejecutar(self, conversacion_id: str) -> List[Mensaje]:
        return self.repo.obtener_mensajes_por_conversacion(conversacion_id)

class ObtenerConversaciones:
    def __init__(self, repo: ChatRepository):
        self.repo = repo

    def ejecutar(self) -> List[Conversacion]:
        return self.repo.obtener_todas_conversaciones()

class CerrarConversacion:
    def __init__(self, repo: ChatRepository):
        self.repo = repo

    def ejecutar(self, conversacion_id: str) -> bool:
        return self.repo.cerrar_conversacion(conversacion_id)