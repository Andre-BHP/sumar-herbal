"""Genera datos/productos.csv con el inventario inicial para revisión.

Fuente: base SQLite y main.js del sitio anterior (solo lectura). Las
descripciones propuestas están escritas como apoyo al bienestar, sin
promesas de curar ni prevenir enfermedades.
"""
import csv
from pathlib import Path

P = "POR CONFIRMAR"
SALIDA = Path(__file__).with_name("productos.csv")

# id, slug, nombre, linea, precio, stock, presentacion, uso,
# descripcion_original, descripcion_propuesta, objetivo, foto, nota
FILAS = [
    (1, "microdosis-hipertension", "Microdosis Hipertensión", "Microdosis", 220, 8, P, "10 gotitas después de cada alimento.", "Regula la presión arterial y alivia problemas circulatorios.", "Fórmula herbal en microdosis pensada para acompañar una rutina de bienestar circulatorio y de descanso.", "Circulación", "hipertension.png", "El nombre de la etiqueta alude a una enfermedad; confirmar si se conserva."),
    (2, "microdosis-diabetes", "Microdosis Diabetes", "Microdosis", 220, 12, P, "10 gotitas después de cada alimento.", "Regula y mantiene el equilibrio de la glucosa en sangre.", "Fórmula herbal en microdosis que complementa una alimentación equilibrada y hábitos saludables.", "Equilibrio metabólico", "diabetes.png", "El nombre de la etiqueta alude a una enfermedad; confirmar si se conserva."),
    (3, "microdosis-relax", "Microdosis Relax", "Microdosis", 200, 12, P, "10 gotitas antes de dormir.", "Efecto calmante y relajante del sistema nervioso para un sueño reparador.", "Fórmula herbal en microdosis para acompañar momentos de calma y una rutina de descanso.", "Descanso y calma", "relax.png", ""),
    (4, "microdosis-colitis", "Microdosis Colitis", "Microdosis", 210, 10, P, "10 gotitas después de cada alimento.", "Suplemento herbal para aliviar y controlar la colitis.", "Fórmula herbal en microdosis como apoyo al bienestar digestivo.", "Digestión", "colitis.png", "El nombre de la etiqueta alude a una enfermedad; confirmar si se conserva."),
    (5, "microdosis-gastritis", "Microdosis Gastritis", "Microdosis", 210, 9, P, "10 gotitas después de cada alimento.", "Alivia el ardor y la acidez estomacal.", "Fórmula herbal en microdosis como apoyo al bienestar digestivo después de las comidas.", "Digestión", "gastritis.png", "El nombre de la etiqueta alude a una enfermedad; confirmar si se conserva."),
    (6, "microdosis-artritis", "Microdosis Artritis", "Microdosis", 220, 12, P, "10 gotitas después de cada alimento.", "Suplemento herbal para el alivio del dolor articular.", "Fórmula herbal en microdosis como apoyo al bienestar de articulaciones y movilidad.", "Articulaciones", "artritis.png", "El nombre de la etiqueta alude a una enfermedad; confirmar si se conserva."),
    (7, "calculos-biliares", "Cálculos Biliares", "Microdosis", 220, 8, P, "10 gotitas antes de cada alimento.", "Microdosis herbal para apoyar la disolución de cálculos biliares.", "Fórmula herbal en microdosis como apoyo al bienestar digestivo y hepático.", "Digestión", "calculos_biliares.png", "El nombre de la etiqueta alude a una enfermedad; confirmar si se conserva."),
    (8, "varices-circulacion", "Varices / Circulación", "Microdosis", 220, 5, P, "10 gotitas después de cada alimento.", "Mejora la circulación sanguínea y reduce la apariencia de varices.", "Fórmula herbal en microdosis como apoyo al bienestar circulatorio y a la sensación de piernas ligeras.", "Circulación", "varices-circulacion.png", ""),
    (9, "vias-respiratorias", "Vías Respiratorias", "Microdosis", 210, 9, P, "10 gotitas después de cada alimento.", "Suplemento herbal para el apoyo de vías respiratorias.", "Fórmula herbal en microdosis como apoyo al bienestar respiratorio en temporada de frío.", "Defensas", "vias_respiratorias.png", ""),
    (10, "depuracion-de-higado", "Depuración de Hígado", "Microdosis", 210, 4, P, "10 gotitas en ayunas.", "Limpieza y depuración hepática para eliminar toxinas.", "Fórmula herbal en microdosis como apoyo a una rutina de bienestar digestivo y hepático.", "Digestión", "depuracion_de_higado.png", ""),
    (11, "ciclo-menstrual", "Ciclo Menstrual", "Microdosis", 210, 10, P, "10 gotitas 2 veces al día.", "Regula y equilibra el ciclo menstrual de forma natural.", "Fórmula herbal en microdosis como apoyo al bienestar femenino durante el ciclo.", "Bienestar femenino", "ciclo_menstrual.png", ""),
    (12, "revitasex", "Revitasex", "Microdosis", 230, 8, P, "10 gotitas antes de la actividad.", "Suplemento herbal para la vitalidad y energía sexual.", "Fórmula herbal en microdosis como apoyo a la vitalidad y la energía.", "Vitalidad", "revitasex.png", ""),
    (13, "propoleo-natural", "Propóleo Natural", "Microdosis", 190, 18, P, "10 gotitas 3 veces al día.", "Antibiótico 100% natural. Alivia y fortalece las vías respiratorias.", "Extracto de propóleo como apoyo al bienestar respiratorio y a las defensas.", "Defensas", "propoleo.png", "El texto anterior decía antibiótico; se retira."),
    (14, "revitalizador-13-1", "Revitalizador 13+1", "Tinturas", 350, 7, P, "15 gotitas 2 veces al día.", "Activante y energizante. Mezcla de 13 plantas adaptógenas.", "Tintura de 13 plantas adaptógenas para acompañar días de mucha actividad física y mental.", "Energía", "revitalizador.png", ""),
    (15, "antioxidante-13-1", "Antioxidante 13+1", "Tinturas", 350, 6, P, "15 gotitas 2 veces al día.", "Depurador, adaptógeno e inmunomodulador.", "Tintura de plantas con antioxidantes naturales como apoyo al bienestar general.", "Defensas", "antioxidante.png", ""),
    (16, "desparasitante-herba-clean-13-1", "Desparasitante Herba-Clean 13+1", "Tinturas", 350, 9, P, "15 gotitas 2 veces al día por 21 días.", "Elimina 33 tipos de parásitos de forma natural.", "Tintura herbal para acompañar una rutina de limpieza y bienestar digestivo.", "Digestión", "desparasitante.png", "El texto anterior decía elimina 33 tipos de parásitos; se retira."),
    (17, "inhibidor-herba-clean-13-1", "Inhibidor Herba-Clean 13+1", "Tinturas", 380, 5, P, "15 gotitas 2 veces al día.", "Anticancerígeno, antidiabético y antitumoral.", "Tintura herbal con plantas tradicionales como apoyo al bienestar general.", "Bienestar general", "inhibidor.png", "El texto anterior decía anticancerígeno y antitumoral; se retira. Revisar si conviene venderlo en línea."),
    (18, "cannabidiol-full-spectrum-100mg", "Cannabidiol Full Spectrum 100mg", "CBD", 450, 12, P, "5 a 10 gotitas sublinguales 2 a 3 veces al día.", "Extracto de CBD Full Spectrum 100mg. Relajante, desinflamatorio y analgésico.", "Extracto de CBD de espectro completo para acompañar momentos de calma y descanso.", "Descanso y calma", "cannabidiol_100mg.png", "Confirmar contenido de THC y permiso sanitario del CBD."),
    (19, "cannabidiol-full-spectrum-1000mg", "Cannabidiol Full Spectrum 1000mg", "CBD", 950, 6, P, "5 a 10 gotitas sublinguales 2 a 3 veces al día.", "Extracto premium de CBD Full Spectrum 1000mg.", "Extracto de CBD de espectro completo en concentración alta.", "Descanso y calma", "cannabidiol_1000mg.png", "Confirmar contenido de THC y permiso sanitario del CBD."),
    (20, "aromazen-canela-cbd", "Aromazen Canela & CBD", "Aromaterapia", 180, 10, P, "Aplicar en sienes, muñecas y detrás de los oídos.", "Promueve la calma y el equilibrio emocional.", "Roll-on de aromaterapia con canela y CBD, de aroma cálido, para pausas de calma.", "Descanso y calma", "aromazen_canela.png", ""),
    (21, "aromazen-lavanda-cbd", "Aromazen Lavanda & CBD", "Aromaterapia", 180, 8, P, "Aplicar en sienes, muñecas y detrás de los oídos.", "Relajación muscular y articular. Promueve el descanso.", "Roll-on de aromaterapia con lavanda y CBD para la rutina de antes de dormir.", "Descanso y calma", "aromazen_lavanda.png", ""),
    (22, "aromazen-menta-cbd", "Aromazen Menta & CBD", "Aromaterapia", 180, 9, P, "Aplicar en sienes, muñecas y detrás de los oídos.", "Alivio rápido de migraña con sensación refrescante.", "Roll-on de aromaterapia con menta y CBD, de sensación refrescante.", "Energía", "aromazen_menta.png", "El texto anterior decía alivio de migraña; se retira."),
    (23, "aromazen-romero-cbd", "Aromazen Romero & CBD", "Aromaterapia", 180, 5, P, "Aplicar en sienes, muñecas y detrás de los oídos.", "Atención y concentración. Claridad mental.", "Roll-on de aromaterapia con romero y CBD para momentos de enfoque.", "Energía", "aromazen_romero.png", ""),
    (24, "unguento-analgesico-cbd", "Ungüento Analgésico CBD", "Cuidado personal", 280, 12, P, "Aplicar en la zona deseada con masaje suave.", "Ungüento 100% natural con CBD para dolores musculares.", "Ungüento natural con CBD para masaje en músculos y articulaciones después del esfuerzo.", "Articulaciones", "unguento.png", "La palabra Analgésico viene de la etiqueta; confirmar."),
    (25, "desodorante-de-coco-stick-40g", "Desodorante de Coco (stick 40g)", "Cuidado personal", 120, 20, "Stick 40 g", "Aplicar en axila limpia y seca.", "100% natural, orgánico y vegano. Sin aluminio ni parabenos.", "Desodorante natural de coco, vegano, sin aluminio ni parabenos.", "Cuidado diario", "desodorante_de_coco_40g.png", ""),
    (26, "desodorante-de-coco-roll-on-60g", "Desodorante de Coco (roll-on 60g)", "Cuidado personal", 130, 18, "Roll-on 60 g", "Aplicar en axila limpia y seca.", "Versión roll-on 100% natural, orgánico y vegano.", "Desodorante natural de coco en roll-on, vegano.", "Cuidado diario", "desodorante_de_coco_60g.png", ""),
    (27, "crema-corporal-humectante-250g", "Crema Corporal Humectante", "Cuidado personal", 220, 7, "Tarro 250 g", "Aplicar en piel limpia con movimientos circulares.", "250g humectante 100% natural. Ayuda en psoriasis y resequedad.", "Crema corporal natural que hidrata y suaviza la piel seca.", "Cuidado diario", "crema_corporal_250g.png", "El texto anterior mencionaba psoriasis; se retira."),
    (28, "lubrisex-natural", "Lubrisex Natural", "Cuidado personal", 160, 15, P, "Aplicar 2 a 3 gotas en la zona íntima.", "Lubricante íntimo unisex a base de aceites esenciales y CBD.", "Lubricante íntimo unisex a base de aceites esenciales y CBD.", "Vitalidad", "lubricante.png", ""),
    (29, "crema-corporal-humectante-500g", "Crema Corporal Humectante 500g", "Cuidado personal", "", "", "Tarro 500 g", "Aplicar en piel limpia con movimientos circulares.", "", "Crema corporal natural que hidrata y suaviza la piel seca.", "Cuidado diario", "crema_corporal_500g.png", "Hay foto pero no estaba en el catálogo; confirmar precio y si se vende."),
]

ENCABEZADO = [
    "id", "slug", "nombre", "linea", "precio_mxn", "stock", "presentacion",
    "ingredientes", "modo_de_uso", "descripcion_original",
    "descripcion_propuesta", "objetivo_bienestar", "foto", "se_vende",
    "notas_para_revisar",
]


def main() -> None:
    with SALIDA.open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(ENCABEZADO)
        for (i, slug, nombre, linea, precio, stock, pres, uso, d_orig,
             d_prop, objetivo, foto, nota) in FILAS:
            w.writerow([i, slug, nombre, linea, precio, stock, pres, P, uso,
                        d_orig, d_prop, objetivo, foto,
                        "si" if precio != "" else P, nota])
        for k in range(30, 50):
            w.writerow([k, "", f"FALTANTE {k - 29}", P, "", "", P, P, P, "",
                        "", "", "", "",
                        "El catálogo anterior decía 49 productos pero solo 28 "
                        "tenían datos. Agregar aquí los que faltan (incluye la "
                        "línea Armonizadores, que estaba vacía)."])
    print(f"Escrito {SALIDA}")


if __name__ == "__main__":
    main()
