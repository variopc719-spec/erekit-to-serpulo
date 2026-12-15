# Erekir en Serpulo

Mod de contenido para Mindustry que incorpora la rama tecnológica de Erekir al árbol de investigación de Serpulo. Los requisitos de sectores y de estar en Erekir se omiten en la copia; se conservan las dependencias de investigación y de producción de recursos compartidos. Las metas de producción de recursos exclusivos de Erekir se omiten para no bloquear el árbol en Serpulo. Los costes de investigación que usan beryllium, tungsten, oxide o carbide se traducen por defecto a materiales disponibles en Serpulo.

También añade dos extractores de recursos de Erekir al árbol de Serpulo: **Extractor de berilio** y **Extractor de tungsteno**. A diferencia de una minadora normal, extraen su recurso asignado sobre cualquier suelo con superficie, sin necesitar vetas. El extractor de tungsteno requiere más progresión, energía y materiales.

Si **Creative Crimes** está activo, el mod muestra su fuente infinita de objetos de Erekir en Serpulo y adapta su coste de construcción a cobre y plomo. Creative Crimes es opcional; sin ese mod, la integración simplemente no se activa.

## Instalación

1. Copia esta carpeta en `Mindustry/mods/` o descarga el ZIP del repositorio.
2. Activa **Erekir en Serpulo** desde el menú Mods y reinicia el juego.
3. Entra al árbol tecnológico de Serpulo para encontrar la rama copiada.
4. Investiga el taladro de plasma para desbloquear el extractor de berilio y el taladro de plasma grande para el extractor de tungsteno.

Compatible con Mindustry v146. La carga se verificó en el servidor v146, con y sin Creative Crimes.

## Editar recetas y costes

Edita `recipes.hjson` y reinicia el juego. `buildCosts` cambia los materiales necesarios para construir bloques; `production` cambia entradas, salidas y, opcionalmente, el tiempo de fabricación de máquinas `GenericCrafter`.

Los nombres de bloques, ítems y líquidos son los identificadores internos de Mindustry (por ejemplo, `surge-crucible`, `surge-alloy`, `slag`). Las cantidades de entradas líquidas se expresan en unidades por tick, como en las recetas nativas. Al definir `inputs`, se reemplazan todas las entradas de ítems y líquidos, pero se mantienen los consumos de energía y calor del bloque. Al definir `outputs`, se reemplazan ambas clases de salida; incluye `items`, `liquids` o ambos. Si no defines `inputs` u `outputs`, se conserva esa parte de la receta original. Si defines una de esas secciones, los campos omitidos en ella quedan vacíos.

`researchItemMap` traduce los materiales de los costes de investigación copiados. No cambia los costes de construcción; para eso usa `buildCosts`.
