# Catálogo de 137 agentes

Generado por `scripts/gen-docs.ts` desde `src/lib/agents/catalog-data.ts`. No editar a mano.

## Distribución por dominio

| Dominio | Nombre | Agentes |
|---|---|---|
| A | Orquestación, planeación y control | 8 |
| B | Identidad, KYC/KYB, onboarding y perfil | 8 |
| C | OCR, documentos y validación semántica | 12 |
| D | Comercio, proveedores, sourcing y marketplace | 10 |
| E | Logística, rutas, aduanas y landed cost | 12 |
| F | Geopolítica, geoestrategia y riesgo país | 10 |
| G | FX, tesorería, liquidez y cobertura | 14 |
| H | Actuaría, reservas, frecuencia/severidad y solvencia | 14 |
| I | Seguros, cotización, siniestros y documentación | 8 |
| J | Marketing digital, social commerce, influencers y Shopify | 10 |
| K | Consultoría Pay Mex Solution y software dinámico | 8 |
| L | Riesgo de contraparte, compliance, AML y sanciones | 8 |
| M | Conciliación, auditoría, ciberseguridad y gobernanza | 8 |
| N | Coherencia estructural (teoría de haces) | 7 |
| | **Total** | **137** |

La distribución sugerida en el requerimiento (A–M) suma 130. Se agregó el dominio **N · Coherencia estructural (teoría de haces)** con 7 agentes para implementar la capa inspirada en Grothendieck y llegar exactamente a 137.

## Etapas

1. Recepción del expediente del importador — 6 agentes
2. Validación de identidad y organización — 8 agentes
3. Ingesta y clasificación de documentos — 3 agentes
4. Extracción OCR — 3 agentes
5. Validación semántica de factura y mercancía — 6 agentes
6. Identificación de moneda, valor y vencimiento — 4 agentes
7. Validación de proveedor y contraparte — 7 agentes
8. Análisis de país de origen/destino — 3 agentes
9. Revisión geopolítica y regulatoria — 7 agentes
10. Evaluación logística y de ruta — 7 agentes
11. Cálculo de costo puesto en destino — 5 agentes
12. Construcción de exposición cambiaria — 4 agentes
13. Modelación de escenarios de FX y coherencia estructural — 8 agentes
14. Cálculo actuarial de frecuencia/severidad — 5 agentes
15. Monte Carlo, VaR, Expected Shortfall y stress testing — 3 agentes
16. Concentración, correlación, liquidez y contraparte — 5 agentes
17. Evaluación de alternativas de cobertura — 4 agentes
18. Seguro de carga y cobertura cambiaria (productos separados) — 9 agentes
19. Validación de reservas/capital (solo analítico) — 3 agentes
20. Compliance y aprobaciones humanas — 7 agentes
21. Reporte, auditoría y conciliación — 9 agentes
22. Oportunidad comercial y Pay Mex Solution *(diseño nuevo)* — 21 agentes

## Lista y matriz de dependencias

Tipos de arista: datos, control, dependencia, evidencia, validación, aprobación.

| ID | Agente | Dom. | Tipo | Etapa | Depende de | Alimenta a |
|---|---|---|---|---|---|---|
| AG-001 | Orquestador central | A | orquestador | 1 | — | AG-002, AG-004, AG-005, AG-007, AG-014, AG-052, AG-106, AG-119, AG-124, AG-130 |
| AG-002 | Planificador de expediente | A | reglas | 1 | AG-001 (control) | AG-003, AG-016 |
| AG-003 | Enrutador de tareas | A | determinista | 1 | AG-002 (datos) | AG-006 |
| AG-004 | Gestor de checkpoints | A | determinista | 1 | AG-001 (control) | — |
| AG-005 | Controlador de reintentos y timeouts | A | reglas | 1 | AG-001 (control) | — |
| AG-006 | Controlador de concurrencia | A | reglas | 1 | AG-003 (datos) | — |
| AG-007 | Coordinador human-in-the-loop | A | humano_en_ciclo | 20 | AG-001 (control), AG-121 (datos) | AG-008 |
| AG-008 | Gobernador de autoevolución | A | reglas | 21 | AG-130 (datos), AG-007 (aprobacion) | — |
| AG-009 | Verificador de identidad (persona física) | B | reglas | 2 | AG-016 (datos), AG-014 (datos) | AG-012, AG-013, AG-116 |
| AG-010 | Verificador de persona moral (KYB) | B | reglas | 2 | AG-016 (datos), AG-014 (datos) | AG-011, AG-013, AG-116 |
| AG-011 | Validador RFC / constancia fiscal | B | reglas | 2 | AG-010 (datos) | — |
| AG-012 | Validador CURP | B | reglas | 2 | AG-009 (datos) | — |
| AG-013 | Validador de representante y poderes | B | reglas | 2 | AG-010 (datos), AG-009 (datos) | — |
| AG-014 | Gestor de consentimientos | B | determinista | 2 | AG-001 (control) | AG-009, AG-010, AG-015, AG-098, AG-101, AG-129 |
| AG-015 | Perfilador de usuario | B | reglas | 2 | AG-014 (datos) | AG-016, AG-107 |
| AG-016 | Generador de checklist documental | B | reglas | 2 | AG-015 (datos), AG-002 (datos) | AG-009, AG-010, AG-017 |
| AG-017 | Receptor de documentos | C | determinista | 3 | AG-016 (datos) | AG-018 |
| AG-018 | Clasificador documental | C | reglas | 3 | AG-017 (datos) | AG-019, AG-020 |
| AG-019 | Redactor de datos sensibles | C | reglas | 3 | AG-018 (datos) | — |
| AG-020 | Extractor OCR | C | determinista | 4 | AG-018 (datos) | AG-021, AG-022, AG-025, AG-027 |
| AG-021 | Analizador de estructura | C | determinista | 4 | AG-020 (datos) | AG-023, AG-024 |
| AG-022 | Evaluador de calidad OCR | C | reglas | 4 | AG-020 (validacion) | AG-023 |
| AG-023 | Validador semántico de factura | C | reglas | 5 | AG-021 (datos), AG-022 (validacion) | AG-026, AG-028, AG-032, AG-033, AG-034, AG-061, AG-062 |
| AG-024 | Conciliador packing list vs factura | C | reglas | 5 | AG-021 (datos) | AG-028 |
| AG-025 | Validador BL/AWB | C | reglas | 5 | AG-020 (datos) | AG-028, AG-039 |
| AG-026 | Clasificador arancelario | C | reglas | 5 | AG-023 (datos) | AG-043, AG-044, AG-045, AG-054, AG-055, AG-056 |
| AG-027 | Validador de certificado de origen | C | reglas | 5 | AG-020 (datos) | AG-028 |
| AG-028 | Verificador de consistencia cruzada | C | reglas | 5 | AG-023 (validacion), AG-024 (validacion), AG-025 (validacion), AG-027 (validacion) | AG-029, AG-043 |
| AG-029 | Registro de proveedor | D | determinista | 7 | AG-028 (datos) | AG-030, AG-031, AG-037, AG-051, AG-115 |
| AG-030 | Verificador de proveedor | D | reglas | 7 | AG-029 (datos), AG-115 (validacion) | AG-035, AG-085 |
| AG-031 | Historial comercial de contraparte | D | determinista | 7 | AG-029 (datos) | AG-053, AG-117 |
| AG-032 | Comparador de precios de referencia | D | cuantitativo | 6 | AG-023 (datos) | — |
| AG-033 | Analizador de condiciones comerciales | D | reglas | 7 | AG-023 (datos) | AG-037, AG-085 |
| AG-034 | Intérprete de Incoterm | D | reglas | 6 | AG-023 (datos) | AG-039, AG-047 |
| AG-035 | Motor de coincidencias | D | cuantitativo | 22 | AG-030 (datos), AG-097 (datos) | AG-038 |
| AG-036 | Moderador de publicaciones | D | reglas | 22 | AG-106 (datos) | AG-122 |
| AG-037 | Detector de señales de fraude comercial | D | reglas | 7 | AG-029 (datos), AG-033 (datos) | — |
| AG-038 | Asistente de sourcing | D | reglas | 22 | AG-035 (datos) | — |
| AG-039 | Planificador de ruta | E | determinista | 10 | AG-025 (datos), AG-034 (datos) | AG-040, AG-041, AG-042, AG-050, AG-089 |
| AG-040 | Monitor de congestión portuaria | E | reglas | 10 | AG-039 (datos) | AG-041 |
| AG-041 | Estimador de tiempo de tránsito | E | cuantitativo | 10 | AG-039 (datos), AG-040 (datos) | AG-049 |
| AG-042 | Comparador de modo de transporte | E | cuantitativo | 10 | AG-039 (datos) | AG-047 |
| AG-043 | Coordinador con agente aduanal | E | reglas | 10 | AG-026 (datos), AG-028 (datos) | — |
| AG-044 | Verificador de permisos y NOM | E | reglas | 10 | AG-026 (datos) | — |
| AG-045 | Calculadora de arancel (IGI) | E | determinista | 11 | AG-026 (datos), AG-054 (dependencia) | AG-046 |
| AG-046 | Calculadora IVA/DTA/PRV | E | determinista | 11 | AG-045 (datos) | AG-048 |
| AG-047 | Estimador de flete y seguro | E | cuantitativo | 11 | AG-042 (datos), AG-034 (datos) | AG-048 |
| AG-048 | Calculadora de costo puesto en destino | E | determinista | 11 | AG-047 (datos), AG-046 (datos), AG-049 (dependencia) | AG-075, AG-089, AG-097, AG-104, AG-123 |
| AG-049 | Estimador de almacenaje y demoras | E | cuantitativo | 11 | AG-041 (datos) | AG-048 |
| AG-050 | Planificador de última milla | E | determinista | 10 | AG-039 (datos) | — |
| AG-051 | Analizador de país de origen | F | reglas | 8 | AG-029 (datos) | AG-054, AG-055, AG-057, AG-058, AG-059 |
| AG-052 | Analizador de país de destino | F | reglas | 8 | AG-001 (control) | AG-057, AG-058 |
| AG-053 | Analizador de concentración por país | F | cuantitativo | 8 | AG-031 (datos) | AG-083 |
| AG-054 | Monitor de acuerdos comerciales | F | reglas | 9 | AG-051 (datos), AG-026 (datos) | AG-045 |
| AG-055 | Monitor de cuotas compensatorias | F | reglas | 9 | AG-026 (datos), AG-051 (datos) | AG-060 |
| AG-056 | Monitor de controles de exportación | F | reglas | 9 | AG-026 (datos) | — |
| AG-057 | Analista de riesgo político e institucional | F | reglas | 9 | AG-051 (datos), AG-052 (datos) | AG-060 |
| AG-058 | Monitor macro (tasas e inflación) | F | determinista | 9 | AG-051 (datos), AG-052 (datos) | AG-070 |
| AG-059 | Monitor de controles de capital y pagos | F | reglas | 9 | AG-051 (datos) | — |
| AG-060 | Redactor de escenarios geopolíticos | F | llm | 9 | AG-057 (datos), AG-055 (datos), AG-106 (validacion) | — |
| AG-061 | Identificador de moneda de factura y liquidación | G | reglas | 6 | AG-023 (datos) | AG-063 |
| AG-062 | Extractor de importe y vencimiento | G | reglas | 6 | AG-023 (datos) | AG-064, AG-069, AG-117, AG-123 |
| AG-063 | Recolector de datos de mercado | G | determinista | 12 | AG-061 (datos) | AG-064, AG-066, AG-067, AG-070, AG-131 |
| AG-064 | Constructor de exposición cambiaria | G | determinista | 12 | AG-062 (datos), AG-063 (datos) | AG-065, AG-082, AG-083 |
| AG-065 | Neteador de exposiciones | G | determinista | 12 | AG-064 (datos) | — |
| AG-066 | Estimador de volatilidad | G | cuantitativo | 13 | AG-063 (datos) | AG-068, AG-071, AG-134 |
| AG-067 | Estimador de correlación | G | cuantitativo | 13 | AG-063 (datos) | AG-084, AG-134 |
| AG-068 | Generador de escenarios FX | G | cuantitativo | 13 | AG-066 (datos), AG-135 (datos) | AG-069, AG-080, AG-084 |
| AG-069 | Analista de liquidez de tesorería | G | cuantitativo | 16 | AG-068 (datos), AG-062 (datos) | — |
| AG-070 | Valuador forward indicativo | G | cuantitativo | 17 | AG-063 (datos), AG-058 (datos) | AG-071 |
| AG-071 | Valuador de opciones indicativo | G | cuantitativo | 17 | AG-070 (datos), AG-066 (datos) | AG-072 |
| AG-072 | Comparador de alternativas de cobertura | G | cuantitativo | 17 | AG-071 (datos), AG-081 (datos) | AG-073, AG-121 |
| AG-073 | Optimizador de razón de cobertura | G | cuantitativo | 17 | AG-072 (datos) | AG-074, AG-126 |
| AG-074 | Gestor de solicitud de cotización FX | G | reglas | 18 | AG-073 (datos), AG-121 (aprobacion), AG-119 (validacion) | AG-096 |
| AG-075 | Definidor de exposición actuarial | H | reglas | 14 | AG-048 (datos) | AG-076 |
| AG-076 | Curador de datos de siniestros | H | reglas | 14 | AG-075 (datos) | AG-077, AG-078, AG-079 |
| AG-077 | Modelador de frecuencia | H | cuantitativo | 14 | AG-076 (datos) | AG-080 |
| AG-078 | Modelador de severidad | H | cuantitativo | 14 | AG-076 (datos) | AG-080 |
| AG-079 | Evaluador de credibilidad | H | cuantitativo | 14 | AG-076 (validacion) | AG-086 |
| AG-080 | Motor Monte Carlo | H | cuantitativo | 15 | AG-068 (datos), AG-077 (datos), AG-078 (datos) | AG-081 |
| AG-081 | Calculador VaR / Expected Shortfall | H | cuantitativo | 15 | AG-080 (datos) | AG-072, AG-086, AG-088 |
| AG-082 | Motor de stress testing | H | cuantitativo | 15 | AG-064 (datos) | — |
| AG-083 | Analizador de concentración | H | cuantitativo | 16 | AG-064 (datos), AG-053 (datos) | — |
| AG-084 | Analizador de dependencia de cola | H | cuantitativo | 16 | AG-068 (datos), AG-067 (datos) | — |
| AG-085 | Cuantificador de riesgo de contraparte | H | cuantitativo | 16 | AG-033 (datos), AG-030 (datos) | — |
| AG-086 | Calculador de capital económico indicativo | H | cuantitativo | 19 | AG-081 (datos), AG-079 (datos) | AG-087 |
| AG-087 | Simulador de reservas | H | cuantitativo | 19 | AG-086 (datos), AG-119 (validacion) | AG-126 |
| AG-088 | Backtesting y riesgo de modelo | H | cuantitativo | 19 | AG-081 (datos), AG-130 (evidencia) | — |
| AG-089 | Captura de solicitud de seguro de carga | I | reglas | 18 | AG-048 (datos), AG-039 (datos) | AG-090, AG-091, AG-096 |
| AG-090 | Mapeador de coberturas y exclusiones | I | reglas | 18 | AG-089 (datos) | — |
| AG-091 | Enrutador a aseguradora autorizada | I | reglas | 18 | AG-089 (datos), AG-121 (aprobacion), AG-119 (validacion) | AG-092 |
| AG-092 | Seguimiento de cotización de seguro | I | determinista | 18 | AG-091 (datos) | AG-093 |
| AG-093 | Verificador de póliza emitida | I | reglas | 18 | AG-092 (datos) | AG-094 |
| AG-094 | Receptor de avisos de siniestro | I | reglas | 18 | AG-093 (datos) | AG-095 |
| AG-095 | Integrador de documentación de siniestro | I | reglas | 18 | AG-094 (datos) | — |
| AG-096 | Guardián de separación seguro/FX | I | reglas | 18 | AG-089 (validacion), AG-074 (validacion) | — |
| AG-097 | Analista de demanda y tendencias | J | cuantitativo | 22 | AG-048 (datos) | AG-035, AG-098 |
| AG-098 | Segmentador de audiencias | J | reglas | 22 | AG-097 (datos), AG-014 (validacion) | AG-099, AG-103 |
| AG-099 | Generador de borradores de contenido | J | llm | 22 | AG-098 (datos), AG-106 (validacion) | — |
| AG-100 | Verificador de términos de afiliación | J | reglas | 22 | AG-103 (datos) | — |
| AG-101 | Conector Shopify (OAuth) | J | determinista | 22 | AG-014 (datos) | AG-102, AG-105 |
| AG-102 | Importador CSV de catálogo | J | determinista | 22 | AG-101 (datos) | — |
| AG-103 | Planificador de campañas | J | reglas | 22 | AG-098 (datos), AG-104 (datos) | AG-100 |
| AG-104 | Calculadora de margen | J | determinista | 22 | AG-048 (datos) | AG-103 |
| AG-105 | Medidor de métricas de interacción | J | determinista | 22 | AG-101 (datos) | — |
| AG-106 | Verificador de afirmaciones publicitarias | J | reglas | 22 | AG-001 (control) | AG-036, AG-060, AG-099, AG-114 |
| AG-107 | Diagnóstico de madurez digital | K | reglas | 22 | AG-015 (datos) | AG-108 |
| AG-108 | Definidor de alcance y entregables | K | reglas | 22 | AG-107 (datos) | AG-109, AG-110, AG-111 |
| AG-109 | Estimador de tiempos y esfuerzo | K | cuantitativo | 22 | AG-108 (datos) | AG-114 |
| AG-110 | Clasificador gratuito / de pago | K | reglas | 22 | AG-108 (datos) | AG-114 |
| AG-111 | Arquitecto de software dinámico | K | reglas | 22 | AG-108 (datos) | AG-112, AG-113 |
| AG-112 | Diseñador de agentes especializados | K | reglas | 22 | AG-111 (datos), AG-130 (evidencia) | — |
| AG-113 | Planificador de integraciones | K | reglas | 22 | AG-111 (datos) | — |
| AG-114 | Redactor de propuesta | K | llm | 22 | AG-109 (datos), AG-110 (datos), AG-106 (validacion) | — |
| AG-115 | Filtro de listas de sanciones | L | reglas | 7 | AG-029 (datos) | AG-030, AG-118 |
| AG-116 | Filtro de personas políticamente expuestas | L | reglas | 7 | AG-009 (datos), AG-010 (datos) | AG-118 |
| AG-117 | Monitor de patrones AML | L | reglas | 20 | AG-062 (datos), AG-031 (datos) | AG-118 |
| AG-118 | Calificador de riesgo de cliente | L | reglas | 20 | AG-115 (datos), AG-116 (datos), AG-117 (datos) | AG-121 |
| AG-119 | Guardián de perímetro regulatorio | L | reglas | 20 | AG-001 (control) | AG-074, AG-087, AG-091, AG-120 |
| AG-120 | Verificador de avisos y descargos | L | reglas | 20 | AG-119 (datos) | AG-121, AG-126 |
| AG-121 | Gestor de aprobaciones humanas | L | humano_en_ciclo | 20 | AG-118 (datos), AG-072 (datos), AG-120 (datos) | AG-007, AG-074, AG-091, AG-124 |
| AG-122 | Gestor de reportes y disputas | L | reglas | 20 | AG-036 (datos) | — |
| AG-123 | Conciliador de operaciones | M | determinista | 21 | AG-048 (datos), AG-062 (datos) | AG-126 |
| AG-124 | Registrador de auditoría | M | determinista | 21 | AG-001 (control), AG-121 (evidencia) | AG-125, AG-127, AG-128 |
| AG-125 | Custodio de evidencias | M | determinista | 21 | AG-124 (datos) | — |
| AG-126 | Generador de reporte | M | determinista | 21 | AG-073 (datos), AG-087 (datos), AG-123 (datos), AG-137 (datos), AG-120 (validacion) | — |
| AG-127 | Monitor de ciberseguridad | M | reglas | 21 | AG-124 (datos) | — |
| AG-128 | Revisor de accesos y RLS | M | reglas | 21 | AG-124 (datos) | — |
| AG-129 | Gestor de retención de datos | M | reglas | 21 | AG-014 (datos) | — |
| AG-130 | Registro de versiones de modelos y prompts | M | determinista | 21 | AG-001 (control) | AG-008, AG-088, AG-112 |
| AG-131 | Constructor de gráfica de cotizaciones | N | determinista | 12 | AG-063 (datos) | AG-132, AG-133 |
| AG-132 | Calculador de obstrucción H¹ | N | cuantitativo | 13 | AG-131 (datos) | AG-133, AG-137 |
| AG-133 | Pegador de sección global de tipos | N | cuantitativo | 13 | AG-131 (datos), AG-132 (validacion) | AG-137 |
| AG-134 | Estimador de covarianzas por corredor | N | cuantitativo | 13 | AG-066 (datos), AG-067 (datos) | AG-135 |
| AG-135 | Verificador de condición de pegado | N | cuantitativo | 13 | AG-134 (datos) | AG-068, AG-136 |
| AG-136 | Proyector semidefinido positivo | N | cuantitativo | 13 | AG-135 (validacion) | AG-137 |
| AG-137 | Reportero de coherencia estructural | N | reglas | 16 | AG-132 (datos), AG-136 (datos), AG-133 (datos) | AG-126 |

Total de aristas: 204.
