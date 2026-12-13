# Despliegue en Vercel + Supabase

Desde el entorno donde se construyó este repositorio, `api.vercel.com` y `api.supabase.com` están bloqueados por la red. Por eso **no existe proyecto en Vercel ni en Supabase**, ni URL de producción. Estos son los pasos para que el titular lo haga desde su propia cuenta.

> No compartas contraseñas por chat. Si quieres que un agente lo haga, usa un token de API con permisos mínimos entregado por un mecanismo seguro, y revócalo al terminar.

## 1. Supabase

1. Crea un proyecto en el panel de Supabase (región cercana a México, p. ej. `us-east-1`).
2. Instala la CLI y vincula el proyecto:
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref-del-proyecto>
   ```
3. Aplica migraciones y semilla:
   ```bash
   npx supabase db push
   psql "<cadena-de-conexión>" -f supabase/seed.sql
   ```
4. En **Authentication**, activa correo con confirmación. No habilites registro anónimo.
5. Copia `Project URL`, la llave `anon` y la llave `service_role` (esta última solo para el paso 2.3).

## 2. Vercel

1. En el panel de Vercel: **Add New → Project → Import** el repositorio `PayMexSafe` de GitHub.
2. Framework: Next.js (detectado). Comando de build: `npm run build`.
3. Variables de entorno:

   | Variable | Ámbito | Valor |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Production, Preview | Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production, Preview | llave anon |
   | `SUPABASE_SERVICE_ROLE_KEY` | **solo Production**, marcada *Sensitive* | llave service_role |
   | `NEXT_PUBLIC_PAYMEX_ENV` | Production | `demo` hasta tener contratos y revisión legal |

4. Deploy. Comprueba `https://<tu-dominio>/api/health`: debe responder `supabase.configured: true`.

## 3. Verificación posterior

- `/estado` muestra qué está conectado.
- Envía una solicitud de prueba en `/solution` y verifica la fila en `solution_requests` desde el panel de Supabase.
- Repite las pruebas de RLS contra el proyecto real (adaptar `supabase/tests/rls.test.sql` usando usuarios de prueba).

## 4. Worker de LangGraph

El grafo (`npm run graph:run`) corre en Node fuera de Vercel. Para producción: un contenedor o función programada con checkpointer persistente (p. ej. Postgres) en lugar de `MemorySaver`.
