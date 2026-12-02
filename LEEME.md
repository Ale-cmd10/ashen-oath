# ASHEN OATH — Demo · Diseño unificado

Extrae todo el ZIP y abre **index.html** con Chrome o Edge. También puedes abrir **JUGAR_ASHEN_OATH_IDENTIDAD.html**, que incluye los recursos y funciona sin conexión.

## Cambios

El protagonista conserva el diseño nuevo de la intro: casco plateado angular, armadura y capa carmesí. Reposo, carrera, salto, caída, golpes, daño y muerte usan ahora hojas de ese diseño. La intro, la esquiva terrestre y el ataque en carrera conservan sus secuencias nuevas. Se han retirado del paquete las hojas antiguas del protagonista que ya no se utilizan.

**Dash aéreo: Shift o K durante el salto.** Tiene ocho poses propias, mantiene la altura durante 0,22 segundos y conserva la dirección inicial. Solo se puede usar una vez antes de volver a tocar suelo. Después continúa la caída. Comparte la recuperación de esquiva existente. La esquiva terrestre sigue disponible por separado.

La entrada del Warden usa una nueva hoja de cuatro columnas y dos filas: aproximadamente 444 píxeles por celda, en lugar de distribuir ocho poses en una misma fila. Se ha ajustado el recorte y activado el suavizado de alta calidad en el dibujo del jefe. Esto reduce los bloques de píxeles y evita ampliar tanto el recurso original.

## Controles

A/D o flechas: moverse. Espacio/W/arriba: saltar. J: combo ligero (24/28/34), corte en carrera o cortes aéreos. L: fuerte (68) en suelo o caída de espada (48) en aire. Shift/K: esquiva o dash aéreo. E: curación. F: recoger reliquias. Escape: pausa. M: silencio. G: reducir efectos. Enter: omitir el despertar o el relato.

Se conservan las tres zonas ampliadas, 16 enemigos normales, reliquias, checkpoints, cinemáticas, reacciones al daño, final y guardado local. El guardado depende del navegador y la ruta del archivo.

## Verificación

67 comprobaciones automatizadas superadas: 34 generales, 9 de ampliación y aire, 13 de cinemáticas y 11 de identidad/dash. También se ha superado el duelo automatizado con daño y curaciones normales. Los JSON y las capturas reales están incluidos.

La comprobación de identidad registra qué hojas dibuja el motor en varios estados; no es una valoración artística automática. Las poses generadas aún pueden tener pequeñas variaciones. Las pruebas instrumentadas preparan posiciones y algunas usan inmunidad. No se ha completado una partida humana de esta entrega ni probado el ordenador del instituto.
