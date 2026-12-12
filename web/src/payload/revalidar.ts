/** Al editar un producto, la ficha y el catálogo se regeneran sin volver a publicar. */
export async function revalidarCatalogo(slug?: string | null): Promise<void> {
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/')
    revalidatePath('/catalogo')
    if (slug) revalidatePath(`/producto/${slug}`)
  } catch {
    // Fuera de Next (scripts de carga, pruebas) no hay caché que limpiar.
  }
}
