from datetime import datetime, timezone


def ahora_utc() -> datetime:
    """Hora UTC sin zona; así se guarda en la base."""
    return datetime.now(timezone.utc).replace(tzinfo=None)
