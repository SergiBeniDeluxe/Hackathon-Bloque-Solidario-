# Configuración del proyecto · RENOVA

Los valores secretos **nunca** van al repositorio. Se guardan en Vercel (Settings → Environment Variables) y, para pruebas locales, en `.env.local` (que está en `.gitignore`).

Las variables que empiezan por `VITE_` se incrustan al compilar. Si las cambias, hay que volver a desplegar.

## Variables de entorno

| Variable | Dónde se usa | Obligatoria | Si falta |
|---|---|---|---|
| `VITE_FUNDACION_WALLET` | Frontend (`src/blockchain/pagoUsdc.ts`) | Sí, para donar | Donar muestra el error "Falta VITE_FUNDACION_WALLET…" |
| `SUPABASE_URL` | Servidor (`src/api/db.ts`) | Sí, para guardar datos | Los datos quedan en memoria y se pierden al reiniciar la función |
| `SUPABASE_SERVICE_ROLE_KEY` | Servidor (secreta) | Sí, para guardar datos | Igual que `SUPABASE_URL` |
| `ANTHROPIC_API_KEY` | Servidor (`src/api/reviewHandler.ts`, secreta) | No | La revisión de IA usa reglas locales |
| `TRUSTLESS_WORK_API_KEY` | Servidor (`src/api/trustlessWork.ts`, secreta) | Para el escrow real | La ruta `/api/escrow` devuelve error. El escrow del frontend sigue simulado |
| `TRUSTLESS_USDC_ADDRESS` | Solo `scripts/prueba-escrow.mjs` | No | Solo afecta a la prueba manual del escrow |

## Pasos para completar la configuración

1. **Base de datos (Supabase).** Crea un proyecto y abre el *SQL Editor*. Pega el contenido de `docs/schema.sql` y ejecútalo. En *Project Settings → API* copia la URL del proyecto y la clave `service_role` a `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`.
   - En *Storage*, crea un bucket **público** llamado exactamente `archivos`. Ahí se guardan los comprobantes. Sin ese bucket, la subida de archivos falla.
2. **Cuenta de la fundación (Stellar Testnet).** En Varial crea una cuenta, fondéala con Friendbot y agrega una *trustline* para USDC. El emisor de USDC en testnet es `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`. Sin esa *trustline*, el pago falla. Pon la dirección pública (empieza por `G`) en `VITE_FUNDACION_WALLET`.
3. **Vercel.** Agrega las variables en el entorno *Production* y ejecuta **Redeploy**.
4. **Prueba de humo.** Abre `/api/portal/progreso` en el navegador. Sin sesión debe responder JSON `{"error":"Inicia sesión para consultar tu avance."}` con código 401.

## Roles de acceso

- Un correo que termina en `@reciclandosonrisas.org` crea una cuenta de **fundación** (administra solicitudes, comprobantes y aprobaciones).
- Cualquier otro correo crea una cuenta de **usuario** (propone campañas y sube evidencia).

## Rutas del API

- `POST /api/auth/register` y `POST /api/auth/login`: cuentas.
- `/api/portal/*`: solicitudes, progreso, comprobantes y archivos.
- `/api/review`: revisión de evidencia con IA (o reglas locales).
- `/api/escrow`: adaptador de Trustless Work (requiere `TRUSTLESS_WORK_API_KEY`).

## Plan B de la demo

Si algo falla durante la grabación, sigue la sección "Plan B" de `docs/DEMO_SCRIPT.md`. Los clics y textos de cada escena están en `docs/GUION_GRABACION.md`.

## Antes de desplegar a `main`

- `npm run build` debe terminar sin errores.
- Las ramas se integran en orden: `sergio` o `isabela` → `desarrollo` → `main`.
- Cada commit se firma con el correo de su autor, como indica el equipo.
