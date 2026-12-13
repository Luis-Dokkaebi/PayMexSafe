# Seguridad y matriz de permisos

## Principios

- La llave `service_role` solo vive en variables de entorno del servidor (`src/lib/supabase/server.ts` importa `server-only`). El navegador solo recibe `NEXT_PUBLIC_SUPABASE_URL` y la llave `anon`.
- RLS activado en todas las tablas. Funciones `is_member(org)` y `has_role(org, roles[])` con `security definer` y `search_path` fijo.
- `/api/solution`: verificación de mismo origen, límite de 5 solicitudes por hora por IP (en memoria por instancia; en producción conviene un almacén compartido), validación Zod, campo trampa (honeypot), respuesta 503 honesta si Supabase no está configurado.
- Cabeceras: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`; `poweredByHeader` desactivado. Pendiente: Content-Security-Policy.

## Matriz de permisos (usuarios autenticados)

| Tabla / grupo | owner | admin | analyst | reviewer | viewer | anon |
|---|---|---|---|---|---|---|
| organizations | leer, editar | leer, editar | leer | leer | leer | — |
| memberships | leer, alta/baja/cambio | leer, alta/baja/cambio | leer | leer | leer | — |
| 31 tablas por organización (documentos, embarques, exposiciones, modelos, cotizaciones, pólizas, corridas, capital, etc.) | CRUD | CRUD | leer, crear, editar | leer | leer | — |
| agent_events | leer, insertar | leer, insertar | leer, insertar | leer | leer | — |
| audit_events | leer | leer | leer | leer | leer | — |
| approvals | solicitar, decidir* | solicitar, decidir* | solicitar | decidir* | leer | — |
| agent_definitions, agent_dependencies, graph_edges, roles, document_requirements | leer | leer | leer | leer | leer | leer |
| geopolitical_events, country_risk_scores | leer | leer | leer | leer | leer | — |
| solution_requests | — | — | — | — | — | — (solo service_role) |

\* Nunca la propia solicitud (cuatro ojos).

Nadie, ni el superusuario, puede editar o borrar `agent_events` ni `audit_events`: un trigger lo impide.

## Restricciones CHECK en base de datos

- Un agente no puede quedar `completado` sin evidencia.
- `EJECUCION_REAL` solo con `environment = 'production'`.
- Ninguna póliza demo puede estar vigente.
- Escenarios de capital: `moves_funds = false` siempre.
- Una integración de Shopify no puede marcarse `conectado` sin OAuth.
- Claves de idempotencia únicas.

## Storage

Bucket privado `documents`. La primera carpeta de la ruta es el UUID de la organización; las políticas exigen ser miembro de esa organización.

## Pruebas de RLS (`npm run db:test`)

1. Aislamiento: el analista de A solo ve A.
2. No puede insertar en otra organización.
3. Usuarios no pueden editar el catálogo de agentes.
4. El analista solicita una aprobación y no puede aprobarla.
5. El revisor sí aprueba (cuatro ojos).
6. Bitácora append-only, incluso para superusuario.
7. Idempotencia: la misma clave no duplica.
8. Completar sin evidencia está prohibido.
9. Ejecución real solo en producción; capital nunca mueve fondos; Shopify no se marca conectado sin OAuth.
10. `anon` no lee datos de clientes.

Resultado de la última corrida local: `RLS OK: 10 grupos de pruebas pasaron` (PostgreSQL 16 efímero con stubs de `auth.uid()` y roles de Supabase en `supabase/tests/supabase-stubs.sql`). Falta repetirlas contra un proyecto Supabase real.
