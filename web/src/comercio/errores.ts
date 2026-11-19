/** Errores del dominio. Las rutas HTTP los traducen a códigos de estado. */
export class ErrorDominio extends Error {
  readonly codigo: number = 400
  constructor(mensaje: string) {
    super(mensaje)
    this.name = new.target.name
  }
}

export class DatosInvalidos extends ErrorDominio {
  override readonly codigo: number = 400
}

export class StockInsuficiente extends DatosInvalidos {
  override readonly codigo = 409
}

export class TransicionInvalida extends DatosInvalidos {}

export class NoEncontrado extends ErrorDominio {
  override readonly codigo = 404
}

export class PagoRechazado extends ErrorDominio {
  override readonly codigo = 402
}
