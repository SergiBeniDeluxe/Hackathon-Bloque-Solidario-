# Guion del video demo · RENOVA (Reto Renova · Bloque Solidario)

**Duración objetivo:** 4 a 5 minutos. **Entrega:** domingo 20 de diciembre, 11:59 p.m. (repositorio y video).

## Mensaje central

Una organización comunitaria pasa de la capacitación al financiamiento. Cada peso queda protegido en un escrow en Stellar Testnet, se libera por hitos cuando hay evidencia aprobada por la fundación, y cualquiera puede verificarlo.

## Caso real que usamos

Un grupo de niños que bailan mientras recogen residuos necesita tambores y un equipo de sonido por **$1.000.000 COP**, en tres hitos: **$500.000 + $250.000 + $250.000**.

## Guion por escena

| Tiempo | Escena | Qué se muestra | Qué se dice |
|---|---|---|---|
| 0:00 – 0:20 | Presentación | Encabezado con el logo de Reciclando Sonrisas y el nombre de RENOVA | Problema: las organizaciones de base no pueden recibir donaciones sin demostrar que las usan bien. |
| 0:20 – 0:50 | 1. Fortalecimiento | Marcar los tres módulos (portafolio, formulación, tablero financiero) | La organización se forma antes de pedir fondos. |
| 0:50 – 1:20 | 2. Habilitación | Otorgar el Sello Renova. Mostrar el ID anónimo y el enlace a la transacción en Testnet | El sello es verificable en la cadena, sin datos personales. |
| 1:20 – 2:00 | 3. Campaña | Escribir la idea, pulsar **Redactar con IA**, revisar hitos y publicar | La IA ayuda a redactar la campaña; la organización decide y publica. |
| 2:00 – 3:20 | 4. Donación protegida | Conectar la wallet, donar, subir evidencia del primer hito, mostrar la revisión de IA, aprobar y liberar | El dinero queda en escrow y solo se libera con evidencia aprobada. |
| 3:20 – 4:10 | 5. Transparencia | Panel con lo que entró, lo liberado, las evidencias (hash) y los certificados | Cualquier donante puede ver en qué se usó su aporte. |
| 4:10 – 4:40 | Cierre | Volver al logo y la frase central | Tecnología al servicio de la comunidad. |

## Datos y privacidad

- Mostrar solo IDs anónimos (por ejemplo, `ORG-0001`) y montos.
- No mostrar nombres, cédulas, correos, fotos de niños ni datos de donantes.
- Si se muestra evidencia, usar texto que no tenga datos personales. La plataforma bloquea los casos obvios.

## Plan B (si algo falla durante la grabación)

- **Wallet:** si Varial no responde, usar **Usar wallet de demostración**, y decir en voz alta que es modo demostración.
- **Escrow:** si la integración con Trustless Work no está lista, mostrar el flujo simulado y explicar que el adaptador ya tiene la misma forma que la API real.
- **IA:** si el modelo no responde, la revisión local por reglas mantiene el mismo formato de resultado.

## Lista antes de grabar

- [ ] El build compila (`npm run build`).
- [ ] La app corre (`npm run dev`) y el flujo llega al paso 5 sin errores.
- [ ] Los datos de prueba no tienen información personal.
- [ ] El enlace al explorador de Stellar Testnet abre la transacción correcta.
- [ ] El video dura menos de 5 minutos.

## Cierre del video

Repetir la frase central y mostrar el enlace del repositorio público.
