# Arquitectura

```
                    ┌──────────────────────────── Vercel (pendiente de autorizar) ───────────────────────────┐
 Navegador ───────► │ Next.js 15 App Router                                                                  │
 (sin secretos)     │  ├─ Páginas estáticas (151): /, /sala, /safe/*, /actuarial, /agentes/AG-001…137, ...   │
                    │  ├─ Componentes cliente: motor de simulación y motores matemáticos puros (sin red)     │
                    │  └─ Rutas API (server-only): /api/solution, /api/health                                │
                    │         │ service_role solo aquí (variable de entorno del servidor)                    │
                    └─────────┼──────────────────────────────────────────────────────────────────────────────┘
                              ▼
                    ┌──────── Supabase (pendiente de autorizar) ────────┐
                    │ PostgreSQL + RLS multi-tenant                     │
                    │ Auth · Storage privado por organización           │
                    │ Bitácoras append-only · aprobaciones 4 ojos       │
                    └───────────────────────────────────────────────────┘
                              ▲
 worker/ (Node, fuera de Vercel) ── LangGraph: 137 nodos, MemorySaver, retryPolicy, interrupt() humano
```

## Capas

| Capa | Archivos | Notas |
|---|---|---|
| Matemática pura | `src/lib/math/*` | Sin dependencias de red ni de React. Semilla determinista (mulberry32). Probada con Vitest |
| Catálogo de agentes | `src/lib/agents/*` | 14 dominios (A–N), 22 etapas, 204 aristas tipadas, orden topológico verificado sin ciclos |
| Motor de simulación | `src/lib/sim/engine.ts` | Eventos discretos: 4 workers, hasta 3 intentos, fase de validación, checkpoint cada 10 completados, bloqueo por aprobación humana. Ningún agente se completa sin salida y evidencia (hash FNV) |
| Tareas por agente | `src/lib/sim/tasks.ts` | Cálculos reales donde aplica (RFC, suma de factura, H¹, descenso, Monte Carlo, costo puesto en destino, capital). Donde no hay integración la salida dice "sin integración" |
| Orquestación LangGraph | `worker/graph.ts` | Mismo catálogo; nodos con join por dependencias; `interrupt()` en AG-121; reanudación con `Command({resume})` |
| Persistencia | `supabase/migrations/*` | Ver [SEGURIDAD-RLS.md](SEGURIDAD-RLS.md) |

Los agentes de tipo `llm` tienen el modelo marcado como "no configurado": hoy ningún agente llama a un modelo de lenguaje. La autoevolución se modela como versionado con pruebas de aceptación y rollback, no como código que se reescribe solo.

## Matemática

### Coherencia de cotizaciones (cohomología de grafos)

- Grafo: monedas como vértices, cotizaciones como aristas, ω(e) = ln(tipo).
- Potencial φ por mínimos cuadrados ponderados sobre el laplaciano reducido (numerario MXN).
- Residuo r = ω − δφ en pb. Holonomía de cada ciclo = suma orientada de ω.
- dim H¹ = E − V + 1 (grafo conexo): número de ciclos independientes donde puede esconderse incoherencia.

### Pegado de covarianzas (condición de descenso)

- Cada sección local Σᵢ cubre un subconjunto de factores.
- Discrepancia en traslapes: norma de Frobenius de la diferencia de las restricciones.
- Pegado: promedio ponderado por tamaño de muestra; proyección a la PSD más cercana con descomposición de Jacobi.

### Riesgo cambiario

- t-Student multivariada (ν = 5) vía Cholesky, martingala bajo la medida forward.
- Planes: sin cobertura, forward 50 %, forward 100 %, call Garman-Kohlhagen.
- Métricas: VaR y ES al 95 % y 99 %, más escenarios de estrés deterministas.

### Seguro de carga (separado del FX)

- Pérdida agregada Poisson compuesta × lognormal con deducible.
- VaR 99.5 %, TVaR, capital económico, credibilidad limitada (umbral 30 siniestros), coeficiente de ajuste y ruina de Lundberg.

### Validación

- Backtesting de VaR con prueba POF de Kupiec (χ² con 1 g.l., 3.841 al 95 %).
