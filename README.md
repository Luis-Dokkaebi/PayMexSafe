# Pay Mex Safe

Plataforma de **riesgo cambiario y seguro de mercancía** para importadores mexicanos, con una **sala de 137 agentes** que procesa un expediente de importación de punta a punta, un **laboratorio actuarial** y **Pay Mex Solution** (consultoría de software con agentes).

> **Estado honesto:** todo lo que corre hoy es **DEMO / SIMULACIÓN** con datos ficticios. No hay cotizaciones de mercado en vivo, no se emiten pólizas, no se envían órdenes de derivados ni se mueven fondos. Publicado en Vercel: **https://paymex-safe.vercel.app** (modo demo). Supabase aún no está conectado: el formulario de `/solution` responde 503 hasta configurarlo (ver [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md)).

## Qué incluye

| Módulo | Ruta | Qué hace |
|---|---|---|
| Sala de agentes | `/sala` | Grafo de 137 agentes ejecutando el expediente demo `EXP-DEMO-0001`: zoom, filtros, ficha por agente, aprobación humana bloqueante, teléfono simulado, reporte descargable |
| Pay Mex Safe · FX | `/safe/tipo-de-cambio` | Monte Carlo multivariado t-Student, VaR/ES 95/99, forwards y opciones Garman-Kohlhagen, estrés |
| Pay Mex Safe · Mercancía | `/safe/mercancia` | Solicitud de cotización de seguro de carga (Incoterms 2020, documentos). **Producto separado del FX** |
| Laboratorio actuarial | `/actuarial` | Coherencia por haces (H¹), pérdida agregada Poisson–lognormal, credibilidad, ruina de Lundberg, capital, backtesting de Kupiec |
| Catálogo | `/agentes`, `/agentes/AG-001…137` | Ficha de cada agente: objetivo, entradas, salidas, dependencias, pruebas de aceptación, versiones |
| App de usuario | `/app` | 3 perfiles (importador, influencer, tienda), feed, descubrimiento, margen unitario |
| Pay Mex Solution | `/solution` | Servicios gratuitos vs pagados y formulario (requiere Supabase para guardar) |
| Equipo | `/equipo` | 0 personas verificadas. No se inventan integrantes |
| Estado | `/estado`, `/api/health` | Qué es real, demo o pendiente; si Supabase está configurado |

## La capa "grothendieckiana" (qué es y qué no es)

No replicamos métodos de Medallion ni de SURA: son privados. Lo que sí implementamos es matemática publicada que da una garantía estructural concreta:

1. **Cohomología de grafos sobre cotizaciones.** Cada cotización es una arista con ω = ln(tipo). Si las cotizaciones son coherentes, ω es un cobordo (ω = δφ). La parte que no lo es vive en H¹; su holonomía por ciclo mide, en puntos base, el arbitraje triangular o la cotización vieja. En el demo, CNY/MXN está desfasado ≈ 18.5 pb y el sistema lo detecta.
2. **Condición de pegado (descenso) para covarianzas.** Cada corredor (MX–US, MX–CN, MX–HK) aporta una sección local de covarianza. Se pegan, se mide la discrepancia en los traslapes y se proyecta a la matriz semidefinida positiva más cercana antes de simular.

Detalle en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) y [docs/SUPUESTOS-ACTUARIALES.md](docs/SUPUESTOS-ACTUARIALES.md).

## Arquitectura (resumen)

```
Navegador (sin secretos)
   │
   ▼
Vercel · Next.js 15 ── páginas estáticas + motores matemáticos en cliente
   │                └─ API server-only (/api/solution, /api/health) ── service_role solo aquí
   ▼
Supabase · PostgreSQL con RLS multi-tenant, Auth, Storage privado, bitácoras append-only
   ▲
worker/ · LangGraph (137 nodos, checkpoints, reintentos, interrupción humana)
```

## Arranque local

```bash
npm install
cp .env.example .env.local   # opcional: sin Supabase la app corre en modo demo
npm run dev                  # http://localhost:3000
```

| Comando | Qué hace |
|---|---|
| `npm test` | Pruebas unitarias e integración (Vitest) |
| `npm run typecheck` | TypeScript estricto |
| `npm run build` | Build de producción de Next.js |
| `npm run graph:run` | Ejecuta el grafo real de LangGraph (137 nodos) y escribe `docs/evidence/langgraph-run.json` |
| `npm run db:seed` | Regenera `supabase/seed.sql` desde el catálogo |
| `npm run db:test` | Levanta un PostgreSQL 16 efímero y prueba migraciones + RLS (requiere `postgres` local) |
| `npm run docs:gen` | Regenera `docs/AGENTES.md` y `docs/evidence/agent-graph.json` |

## Estructura

```
src/app/            Páginas (App Router) y API (/api/solution, /api/health)
src/components/     UI: sala, gráficas, formularios, teléfono
src/lib/math/       Motores puros: rng, estadística, FX, haces, riesgo, actuarial, backtest
src/lib/agents/     Catálogo de 137 agentes, etapas, aristas, layout
src/lib/sim/        Motor de simulación discreta y caso demo
src/lib/supabase/   Clientes de servidor (service_role nunca llega al navegador)
worker/             Grafo LangGraph con checkpoints, reintentos e interrupción humana
supabase/           Migraciones, RLS, storage, seed y pruebas SQL
docs/               Arquitectura, seguridad, supuestos, riesgos, despliegue, evidencia
```

## Documentación

- [Arquitectura](docs/ARQUITECTURA.md)
- [Catálogo y matriz de dependencias de los 137 agentes](docs/AGENTES.md)
- [Seguridad y matriz de permisos RLS](docs/SEGURIDAD-RLS.md)
- [Supuestos actuariales](docs/SUPUESTOS-ACTUARIALES.md)
- [Riesgos regulatorios (para revisión legal)](docs/RIESGOS-REGULATORIOS.md)
- [Real vs demo vs pendiente, pruebas y bloqueos](docs/ESTADO.md)
- [Plan por etapas](docs/PLAN-POR-ETAPAS.md)
- [Despliegue en Vercel + Supabase](docs/DESPLIEGUE.md)
