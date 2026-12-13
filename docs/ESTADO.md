# Real vs demo vs pendiente

| Componente | Estado | Nota |
|---|---|---|
| Motores matemáticos (FX, haces, actuarial, backtest) | **Real** (código y pruebas) | Corren con datos demo |
| Sala de 137 agentes | **Simulación** | Motor determinista; agentes no llaman a LLM ni a APIs externas |
| Grafo LangGraph | **Ejecución real del orquestador** con datos demo | Evidencia en `docs/evidence/langgraph-run.json` |
| Cotizaciones de mercado | **Demo** | Valores fijos en `demo-case.ts` |
| Seguro de carga | **Solicitud sin enviar** | Sin aseguradora integrada; no se emiten pólizas |
| Coberturas FX | **Comparativo analítico** | Sin contraparte integrada; no se envían órdenes |
| Supabase | **Esquema y RLS probados en PostgreSQL local** | Proyecto real pendiente de autorización |
| Vercel | **Publicado (demo)** | https://paymex-safe.vercel.app · proyecto `paymex-safe` · 2026-12-13 |
| Perfiles del marketplace | **Demo, sin verificar** | |
| Equipo humano | **0 personas verificadas** | |
| Video de referencia de la sala | **No recibido** | La sala se diseñó desde la descripción escrita |

## Resultados de pruebas (2026-12-13)

| Verificación | Resultado |
|---|---|
| Vitest (unidad e integración) | 11 archivos, 57 pruebas en verde |
| `tsc --noEmit` | sin errores |
| `next build` | correcto, 151 páginas estáticas |
| Corrida completa del motor | 137/137 completados con evidencia; 7 fallas transitorias reintentadas; 1058 s simulados |
| LangGraph | 137/137 agentes, 30 checkpoints, 1 interrupción humana, 13 advertencias |
| RLS en PostgreSQL 16 efímero | 10 grupos de pruebas aprobados |
| `/api/solution` sin Supabase | 503 con mensaje honesto; 422 con cuerpo inválido |
| Navegador (Playwright) | sin errores de consola; aprobación humana bloquea el flujo |

Capturas en `docs/screenshots/`.

## Bloqueos y decisiones

| Tema | Decisión |
|---|---|
| Vercel | Publicado con token de API del titular en el proyecto nuevo `paymex-safe`; ningún proyecto existente se modificó. Verificado: rutas principales 200, `/api/health` 200, sin errores de consola |
| Supabase | Pendiente: falta crear el proyecto y cargar `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` en Vercel |
| "Matemáticas como Medallion" | Sus métodos son privados; no se afirma replicarlos. Se implementó matemática publicada (cohomología de grafos y pegado de covarianzas) con garantías verificables |
| Distribución de agentes sugerida (suma 130) | Se agregó el dominio N (7 agentes de coherencia estructural) para llegar a 137 |
| Etapa 22 | Diseño nuevo, marcado como tal |
| IGI 20 % | Supuesto demo; requiere clasificación dictaminada |
| Otros repositorios Pay Mex | No se modificaron. Se reutilizaron (con atribución en el código) mulberry32, Box-Muller, Garman-Kohlhagen y Lundberg de PayMexTriple |
