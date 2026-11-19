from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.infrastructure.database.connection import get_db
from app.infrastructure.repositories.chat_repository_impl import ChatRepositoryImpl
from app.infrastructure.repositories.respuesta_automatica_impl import RespuestaAutomaticaImpl
from app.application.use_cases.chat_use_cases import (
    IniciarConversacion, EnviarMensaje, EnviarMensajeAdmin, ObtenerHistorial,
    ObtenerConversaciones, CerrarConversacion
)
from app.realtime.connection_manager import manager
from app.adapters.auth import solo_admin, usuario_autenticado
import re

router = APIRouter(prefix="/chat", tags=["Chat"])

chat_repo = ChatRepositoryImpl()
respuesta_repo = RespuestaAutomaticaImpl()


def cliente_id_desde_email(email: str) -> str:
    """Genera el mismo cliente_id que el frontend a partir del email:
    'cliente_' + email en minúsculas con caracteres no alfanuméricos
    reemplazados por '_'. Debe coincidir EXACTAMENTE con
    obtenerClienteIdChat() en index.html."""
    email_seguro = re.sub(r"[^a-z0-9]", "_", email.lower())
    return f"cliente_{email_seguro}"


@router.get("/mi-historial")
def obtener_mi_historial(payload: dict = Depends(usuario_autenticado)):
    email = payload.get("sub") or payload.get("email")
    if not email:
        raise HTTPException(status_code=400, detail="No se pudo identificar al usuario")

    cliente_id = cliente_id_desde_email(email)

    # Buscar la conversación activa de este cliente (si existe)
    conversaciones = chat_repo.obtener_todas_conversaciones()

    # --- DEBUG temporal: quitar una vez resuelto ---
    print(f"[chat/mi-historial] payload={payload}")
    print(f"[chat/mi-historial] email usado={email!r} -> cliente_id={cliente_id!r}")
    print(f"[chat/mi-historial] conversaciones existentes: "
          f"{[(c.id, c.cliente_id, c.activa) for c in conversaciones]}")
    # --- fin DEBUG ---

    conversacion = next(
        (c for c in conversaciones if c.cliente_id == cliente_id and c.activa),
        None
    )
    if not conversacion:
        return []

    mensajes = chat_repo.obtener_mensajes_por_conversacion(conversacion.id)
    return [
        {
            "id": m.id,
            "contenido": m.contenido,
            "remitente": m.remitente.value,
            "timestamp": m.timestamp.isoformat()
        }
        for m in mensajes
    ]

@router.websocket("/ws/{cliente_id}")
async def websocket_endpoint(websocket: WebSocket, cliente_id: str):
    use_case_iniciar = IniciarConversacion(chat_repo)
    conversacion = use_case_iniciar.ejecutar(cliente_id)
    conversacion_id = conversacion.id

    await manager.conectar(websocket, conversacion_id)

    await websocket.send_json({
        "tipo": "conexion",
        "conversacion_id": conversacion_id,
        "mensaje": "¡Bienvenido a Sumar Herbal! 🌿 ¿En qué podemos ayudarte hoy?",
        "remitente": "asistente"
    })

    try:
        while True:
            data = await websocket.receive_text()

            use_case_mensaje = EnviarMensaje(chat_repo, respuesta_repo)
            try:
                resultado = use_case_mensaje.ejecutar(conversacion_id, data)

                mensaje_cliente_payload = {
                    "tipo": "mensaje",
                    "conversacion_id": conversacion_id,
                    "contenido": resultado["mensaje_cliente"].contenido,
                    "remitente": "cliente",
                    "timestamp": resultado["mensaje_cliente"].timestamp.isoformat()
                }

                # El mensaje del cliente NO se reenvía de vuelta a él mismo
                # (ya lo pinta localmente al enviarlo). Solo se notifica al
                # admin si está viendo esta conversación.
                await manager.enviar_a_admin(conversacion_id, mensaje_cliente_payload)

                respuesta_asistente = resultado["respuesta_asistente"]
                if respuesta_asistente is not None:
                    mensaje_asistente_payload = {
                        "tipo": "mensaje",
                        "conversacion_id": conversacion_id,
                        "contenido": respuesta_asistente.contenido,
                        "remitente": "asistente",
                        "timestamp": respuesta_asistente.timestamp.isoformat()
                    }
                    await manager.enviar_mensaje(conversacion_id, mensaje_asistente_payload)
                    await manager.enviar_a_admin(conversacion_id, mensaje_asistente_payload)

            except ValueError as e:
                await websocket.send_json({
                    "tipo": "error",
                    "mensaje": str(e)
                })

    except WebSocketDisconnect:
        manager.desconectar(conversacion_id)


@router.websocket("/ws/admin/{conversacion_id}")
async def websocket_admin_endpoint(websocket: WebSocket, conversacion_id: str):
    """WebSocket del panel admin para ver y responder una conversación
    específica en tiempo real, identificada por su conversacion_id
    (el mismo id que devuelve GET /chat/conversaciones)."""

    # Validar que la conversación exista antes de aceptar la conexión
    conversacion = chat_repo.obtener_conversacion(conversacion_id)
    if not conversacion:
        await websocket.close(code=4404)
        return

    await manager.conectar_admin(websocket, conversacion_id)

    try:
        while True:
            data = await websocket.receive_text()

            use_case_admin = EnviarMensajeAdmin(chat_repo)
            try:
                mensaje_admin = use_case_admin.ejecutar(conversacion_id, data)

                payload = {
                    "tipo": "mensaje",
                    "conversacion_id": conversacion_id,
                    "contenido": mensaje_admin.contenido,
                    "remitente": "admin",
                    "timestamp": mensaje_admin.timestamp.isoformat()
                }

                # Reenviar al cliente conectado a esta conversación
                await manager.enviar_a_cliente(conversacion_id, payload)

                # Confirmar de vuelta al propio admin (eco), útil si tiene
                # varias pestañas abiertas viendo la misma conversación
                await manager.enviar_a_admin(conversacion_id, payload)

            except ValueError as e:
                await websocket.send_json({
                    "tipo": "error",
                    "mensaje": str(e)
                })

    except WebSocketDisconnect:
        manager.desconectar_admin(conversacion_id)


@router.get("/conversaciones")
def obtener_conversaciones(payload: dict = Depends(solo_admin)):
    use_case = ObtenerConversaciones(chat_repo)
    conversaciones = use_case.ejecutar()
    return [
        {
            "id": c.id,
            "cliente_id": c.cliente_id,
            "activa": c.activa,
            "fecha_inicio": c.fecha_inicio.isoformat(),
            "total_mensajes": len(c.mensajes)
        }
        for c in conversaciones
    ]

@router.get("/historial/{conversacion_id}")
def obtener_historial(conversacion_id: str, payload: dict = Depends(solo_admin)):
    use_case = ObtenerHistorial(chat_repo)
    mensajes = use_case.ejecutar(conversacion_id)
    return [
        {
            "id": m.id,
            "contenido": m.contenido,
            "remitente": m.remitente.value,
            "timestamp": m.timestamp.isoformat()
        }
        for m in mensajes
    ]

@router.delete("/conversaciones/{conversacion_id}")
def cerrar_conversacion(conversacion_id: str, payload: dict = Depends(solo_admin)):
    use_case = CerrarConversacion(chat_repo)
    resultado = use_case.ejecutar(conversacion_id)
    if not resultado:
        raise HTTPException(status_code=404, detail="Conversación no encontrada")
    return {"mensaje": "Conversación cerrada correctamente"}

@router.get("/conexiones-activas")
def conexiones_activas(payload: dict = Depends(solo_admin)):
    return {"conexiones": manager.obtener_conexiones_activas()}