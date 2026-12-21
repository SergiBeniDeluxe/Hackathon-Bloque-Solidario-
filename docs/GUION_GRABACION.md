# Guion de grabación paso a paso · RENOVA

Este documento complementa `docs/DEMO_SCRIPT.md` (mensaje y tiempos). Aquí están los clics exactos, los textos listos para pegar y el plan B.

**Objetivo del video:** mostrar cómo una organización comunitaria pasa de la capacitación al financiamiento, con cada peso protegido en un escrow en Stellar Testnet y liberado por hitos solo con evidencia aprobada por la fundación.

## Antes de grabar

- [ ] El deployment de producción está en *Ready* y es el último commit de `main`.
- [ ] Entraste al menos una vez con la cuenta de **fundación** y con la de **usuario**.
- [ ] Supabase está configurado (ver `docs/CONFIGURACION.md`). Si no, las cuentas pueden desaparecer durante la grabación.
- [ ] Preparaste la wallet de la fundación (`VITE_FUNDACION_WALLET`) o sabes que puedes usar **Usar wallet de demostración**.
- [ ] Ventana de navegador a 100 % de zoom. Usa dos ventanas: una normal (usuario) y una de incógnito (fundación).
- [ ] Antes de grabar, cierra cualquier correo real que se vea en pantalla y revisa la consola del navegador.

## Cuentas de prueba

| Rol | Correo | Cómo se crea |
|---|---|---|
| Fundación | `admin@reciclandosonrisas.org` | Registro en la app |
| Usuario | `grupo.danza@example.com` (ficticio) | Registro en la app |

La contraseña la eliges tú. No la escribas en el repositorio ni en el guion.

## Caso y textos listos para pegar (sin datos personales)

- **Título de la solicitud:** Tambores y sonido para el grupo de danza y reciclaje
- **Descripción:** Compra de tambores y un equipo de sonido para un grupo de niños que baila mientras recoge residuos en el barrio, en tres hitos verificables.
- **Hito:** M1 · **Monto (COP):** 500000 · **Fecha límite:** 2027-03-31
- **Meta de la campaña:** 1.000.000 COP en tres hitos: $500.000 (M1), $250.000 (M2) y $250.000 (M3).
- **Comprobante del primer hito:** Concepto *Compra de tambores para el primer hito* · Proveedor *Instrumentos Verdes* (ficticio) · Total *500000* · Descripción *Factura de tambores para el grupo de danza del barrio.*

No escribas cédulas, teléfonos ni nombres de niños. La plataforma bloquea los casos obvios, pero no cuentes con eso.

## Escenas

### 0:00 – 0:20 · Presentación
- **Pantalla:** pestaña **Inicio** (sin sesión).
- **Mostrar:** el logo de Reciclando Sonrisas, la portada y el bloque **Cómo se donan los fondos** (cinco pasos).
- **Decir:** las organizaciones de base no pueden recibir donaciones sin demostrar que las usan bien.

### 0:20 – 0:50 · 1. Fortalecimiento
- **Sesión:** usuario → pestaña **Recorrido de la campaña** → paso **1. Fortalecimiento**.
- **Clics:** marca los tres módulos (portafolio, formulación y tablero financiero) → **Continuar a habilitación**.
- **Decir:** la organización se forma antes de pedir fondos.

### 0:50 – 1:20 · 2. Habilitación (Sello Renova)
- **Requisito:** los tres módulos de la escena 1 deben estar completos; si no, el botón queda deshabilitado.
- **Sesión:** fundación (ventana de incógnito) → **Panel Fundación** → sección de la organización.
- **Clics:** **Habilitar organización (Sello Renova)**. Luego aparece **✔ Sello Renova emitido**.
- **Mostrar:** el **Identificador anónimo** (por ejemplo `ORG-0001`) y, en el paso **2. Habilitación**, el enlace **Ver transacción en Testnet**.
- **Decir:** el sello es verificable en la cadena, sin datos personales.

### 1:20 – 2:00 · 3. Campaña
- **Sesión:** usuario → paso **3. Campaña**.
- **Clics:** escribe la **Idea del proyecto** → **✨ Redactar con IA** → revisa los hitos y la **Meta en COP** → **Publicar campaña**.
- **Decir:** la IA ayuda a redactar la campaña; la organización decide y publica.

### 2:00 – 3:20 · 4. Donación protegida
- **Sesión:** usuario → paso **4. Donación protegida**.
- **Clics:** **Conectar wallet Varial (Testnet)** (o **Usar wallet de demostración**) → elige la campaña en **Elige una campaña activa** → monto → **Donar al escrow**.
- **Mostrar:** el mensaje **🔒 Tu aporte queda protegido en escrow**.
- **Luego:** usuario → **Mi espacio** → **Enviar comprobante** con el comprobante del primer hito.
- **Fundación:** **Panel Fundación** → **Facturas y comprobantes (Revisión con IA)** → revisar el resultado de la IA → **Aprobar (fundación)** → **Liberar fondos del hito**.
- **Decir:** el dinero queda en escrow y solo se libera con evidencia aprobada.

### 3:20 – 4:10 · 5. Transparencia
- **Pantalla:** **Ver transparencia** o la pestaña **Transparencia**.
- **Mostrar:** **Certificados de donación**, la tabla de **Transacciones** y el **Registro público**. En las tablas aparecen columnas como **Entró**, **Estado**, **Evidencia**, **Hito** y **Liberado**.
- **Decir:** cualquier donante puede ver en qué se usó su aporte.
- **Nota:** si aparece "Aún no hay transacciones", es que no hiciste la donación antes. Haz el paso 4 primero.

### 4:10 – 4:40 · Cierre
- **Pantalla:** volver al logo de la portada.
- **Decir:** la frase central: *tecnología al servicio de la comunidad*.
- **Mostrar:** el enlace al repositorio público.

## Plan B (si algo falla durante la grabación)

- **Wallet no responde:** usa **Usar wallet de demostración** y di en voz alta que es modo demostración.
- **Escrow de Trustless Work no disponible:** el escrow del frontend ya es simulado. Explica que el adaptador tiene la misma forma que la API real.
- **IA no responde:** la revisión por reglas locales mantiene el mismo formato de resultado.
- **El registro falla:** usa las cuentas que ya creaste antes de grabar. No crees cuentas en vivo.

## Qué no mostrar

- Correos reales, cédulas, NIT reales y teléfonos personales.
- Fotos donde se vean niños, si el video se publica.
- La consola del navegador con errores.
- La pantalla de configuración de Vercel o Supabase, con claves visibles.
