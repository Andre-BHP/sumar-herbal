from fastapi import WebSocket
from typing import Dict, List

class ConnectionManager:
    def __init__(self):
        self.conexiones_activas: Dict[str, WebSocket] = {}
        # Conexiones de admins viendo una conversación: conversacion_id -> WebSocket
        self.conexiones_admin: Dict[str, WebSocket] = {}

    async def conectar(self, websocket: WebSocket, conversacion_id: str):
        await websocket.accept()
        self.conexiones_activas[conversacion_id] = websocket

    def desconectar(self, conversacion_id: str):
        if conversacion_id in self.conexiones_activas:
            del self.conexiones_activas[conversacion_id]

    async def enviar_mensaje(self, conversacion_id: str, mensaje: dict):
        websocket = self.conexiones_activas.get(conversacion_id)
        if websocket:
            await websocket.send_json(mensaje)

    async def broadcast(self, mensaje: dict):
        for websocket in self.conexiones_activas.values():
            await websocket.send_json(mensaje)

    def obtener_conexiones_activas(self) -> List[str]:
        return list(self.conexiones_activas.keys())

    # ── Soporte para que el admin vea/responda una conversación ──

    async def conectar_admin(self, websocket: WebSocket, conversacion_id: str):
        await websocket.accept()
        self.conexiones_admin[conversacion_id] = websocket

    def desconectar_admin(self, conversacion_id: str):
        if conversacion_id in self.conexiones_admin:
            del self.conexiones_admin[conversacion_id]

    async def enviar_a_admin(self, conversacion_id: str, mensaje: dict):
        """Envía un mensaje al admin que está viendo esta conversación (si hay alguno)."""
        websocket = self.conexiones_admin.get(conversacion_id)
        if websocket:
            await websocket.send_json(mensaje)

    async def enviar_a_cliente(self, conversacion_id: str, mensaje: dict):
        """Envía un mensaje al cliente de esta conversación (si está conectado)."""
        websocket = self.conexiones_activas.get(conversacion_id)
        if websocket:
            await websocket.send_json(mensaje)

manager = ConnectionManager()