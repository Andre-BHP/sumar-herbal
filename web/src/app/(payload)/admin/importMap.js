import { BotonesPedido as BotonesPedido_a5f262b55f4438707018ff3bd51e3443 } from '../../../payload/admin/BotonesPedido'
import { Icono as Icono_c818c44e9a9191f3c975281a69a04941 } from '../../../payload/admin/Marca'
import { Logo as Logo_c818c44e9a9191f3c975281a69a04941 } from '../../../payload/admin/Marca'
import { Tablero as Tablero_3c793dca99d6eca5fd29b848a2f96b91 } from '../../../payload/admin/Tablero'
import { CollectionCards as CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1 } from '@payloadcms/next/rsc'
import { S3ClientUploadHandler as S3ClientUploadHandler_f97aa6c64367fa259c5bc0567239ef24 } from '@payloadcms/storage-s3/client'

/** @type import('payload').ImportMap */
export const importMap = {
  "/payload/admin/BotonesPedido#BotonesPedido": BotonesPedido_a5f262b55f4438707018ff3bd51e3443,
  "/payload/admin/Marca#Icono": Icono_c818c44e9a9191f3c975281a69a04941,
  "/payload/admin/Marca#Logo": Logo_c818c44e9a9191f3c975281a69a04941,
  "/payload/admin/Tablero#Tablero": Tablero_3c793dca99d6eca5fd29b848a2f96b91,
  "@payloadcms/next/rsc#CollectionCards": CollectionCards_f9c02e79a4aed9a3924487c0cd4cafb1,
  "@payloadcms/storage-s3/client#S3ClientUploadHandler": S3ClientUploadHandler_f97aa6c64367fa259c5bc0567239ef24
}
