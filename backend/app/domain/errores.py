"""Errores del dominio. Los adaptadores HTTP los traducen a códigos de estado."""


class ErrorDominio(Exception):
    """Error base del dominio."""


class NoEncontrado(ErrorDominio):
    pass


class DatosInvalidos(ErrorDominio):
    pass


class StockInsuficiente(DatosInvalidos):
    pass


class TransicionInvalida(DatosInvalidos):
    pass


class PagoRechazado(ErrorDominio):
    pass


class NoAutorizado(ErrorDominio):
    pass


class Prohibido(ErrorDominio):
    pass
