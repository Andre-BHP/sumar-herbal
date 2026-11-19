from typing import Optional
from app.domain.ports.respuesta_automatica_port import RespuestaAutomaticaPort

PREGUNTAS_FRECUENTES = {
    "estado": [
        "estado de mi orden", "donde esta mi pedido", "mi pedido",
        "rastrear", "rastreo", "seguimiento", "cuando llega", "entrega"
    ],
    "pago": [
        "como pago", "metodos de pago", "formas de pago", "pago",
        "transferencia", "efectivo", "tarjeta", "mercadopago"
    ],
    "envio": [
        "tiempo de envio", "cuanto tarda", "dias de entrega",
        "envio", "envios", "llega cuando", "tiempo de entrega"
    ],
    "horario": [
        "horario", "horarios", "cuando abren", "atienden",
        "hora de atencion", "dias de atencion", "disponible"
    ],
    "productos": [
        "que productos", "catalogo", "que venden", "que tienen",
        "microdosis", "cbd", "tintura", "aromaterapia", "topicos"
    ],
    "precio": [
        "precio", "precios", "cuanto cuesta", "cuanto vale",
        "costo", "valor", "cuanto es"
    ],
    "contacto": [
        "telefono", "contacto", "whatsapp", "correo", "email",
        "como contactar", "hablar con alguien"
    ],
    "devolucion": [
        "devolucion", "devolver", "reembolso", "cambio",
        "no me gusto", "producto malo", "garantia"
    ]
}

RESPUESTAS = {
    "estado": (
        "🌿 Para consultar el estado de tu orden puedes:\n"
        "1. Iniciar sesión en nuestra tienda y ver tu historial de compras\n"
        "2. Escribirnos por WhatsApp al 33 1616 0675\n"
        "3. Enviarnos un correo a sumar.natural@gmail.com\n"
        "¡Con gusto te ayudamos! 💚"
    ),
    "pago": (
        "💳 Aceptamos los siguientes métodos de pago:\n"
        "• Tarjeta de crédito o débito (Visa, Mastercard)\n"
        "• Transferencia bancaria\n"
        "• Pago en OXXO\n"
        "• MercadoPago\n"
        "¿Tienes alguna duda sobre algún método en específico?"
    ),
    "envio": (
        "📦 Nuestros tiempos de entrega son:\n"
        "• Zapopan y ZMG: 1-2 días hábiles\n"
        "• Interior de Jalisco: 2-3 días hábiles\n"
        "• resto del país: 3-5 días hábiles\n"
        "Los envíos se realizan de lunes a viernes. 🚚"
    ),
    "horario": (
        "🕐 Nuestro horario de atención es:\n"
        "• Lunes a Viernes: 9:00 AM - 6:00 PM\n"
        "• Sábado: 10:00 AM - 2:00 PM\n"
        "• Domingo: Cerrado\n"
        "También puedes escribirnos por WhatsApp al 33 1616 0675 🌿"
    ),
    "productos": (
        "🌱 Contamos con las siguientes categorías de productos:\n"
        "• Microdosis herbales (hipertensión, diabetes, colitis, etc.)\n"
        "• Serie 13 — Tinturas herbolarias\n"
        "• CBD sublingual (5ml, 10ml, 30ml)\n"
        "• Aromaterapia con CBD\n"
        "• Tópicos (ungüentos, cremas, shampoos)\n"
        "• Armonizadores 7 Arcángeles y 7 Chakras\n"
        "¡Visita nuestro catálogo completo para ver todos los productos! 💚"
    ),
    "precio": (
        "💰 Nuestros precios varían según el producto:\n"
        "• Microdosis: desde $180 MXN\n"
        "• Tinturas Serie 13: desde $220 MXN\n"
        "• CBD: desde $350 MXN\n"
        "• Aromaterapia: desde $280 MXN\n"
        "• Tópicos: desde $150 MXN\n"
        "Visita nuestro catálogo para ver precios exactos 🌿"
    ),
    "contacto": (
        "📞 Puedes contactarnos por:\n"
        "• WhatsApp: 33 1616 0675\n"
        "• Correo: sumar.natural@gmail.com\n"
        "• Instagram: @SUMAR.HERBAL\n"
        "• Facebook: Sumar Herbal\n"
        "¡Estamos para servirte! 💚"
    ),
    "devolucion": (
        "↩️ Nuestra política de devoluciones:\n"
        "• Tienes 7 días para solicitar un cambio o devolución\n"
        "• El producto debe estar sin abrir y en perfectas condiciones\n"
        "• Contáctanos al 33 1616 0675 o sumar.natural@gmail.com\n"
        "Tu satisfacción es nuestra prioridad 🌿"
    )
}

class RespuestaAutomaticaImpl(RespuestaAutomaticaPort):

    def _normalizar(self, texto: str) -> str:
        return texto.lower().strip().replace("¿", "").replace("?", "").replace("¡", "").replace("!", "")

    def _detectar_categoria(self, mensaje: str) -> Optional[str]:
        mensaje_norm = self._normalizar(mensaje)
        for categoria, palabras_clave in PREGUNTAS_FRECUENTES.items():
            for palabra in palabras_clave:
                if palabra in mensaje_norm:
                    return categoria
        return None

    def es_pregunta_frecuente(self, mensaje: str) -> bool:
        return self._detectar_categoria(mensaje) is not None

    def obtener_respuesta(self, mensaje: str) -> Optional[str]:
        categoria = self._detectar_categoria(mensaje)
        if categoria:
            return RESPUESTAS[categoria]
        return None