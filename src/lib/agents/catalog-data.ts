/**
 * Definición fuente de los 137 agentes. Cada fila:
 * [slug, nombre, objetivo, tipo, etapa, entradas, salidas, dependencias]
 * Dependencias con prefijo de tipo de arista: d: datos (por defecto), c: control,
 * v: validación, e: evidencia, a: aprobación, p: dependencia.
 */
export type AgentKind = "orquestador" | "reglas" | "determinista" | "cuantitativo" | "llm" | "humano_en_ciclo";

export type Row = [string, string, string, AgentKind, number, string[], string[], string[]];

export interface DomainDef {
  code: string;
  name: string;
  color: string;
  owner: string;
  rows: Row[];
}

export const DOMAINS: DomainDef[] = [
  {
    code: "A", name: "Orquestación, planeación y control", color: "#22d3ee", owner: "Líder de plataforma",
    rows: [
      ["orchestrator", "Orquestador central", "Coordinar el grafo de ejecución y el estado compartido del expediente", "orquestador", 1, ["expediente"], ["plan_de_ejecucion"], []],
      ["planner", "Planificador de expediente", "Derivar qué etapas y agentes requiere el expediente según tipo de operación", "reglas", 1, ["expediente", "perfil"], ["etapas_requeridas"], ["c:orchestrator"]],
      ["router", "Enrutador de tareas", "Asignar tareas a workers respetando dependencias", "determinista", 1, ["etapas_requeridas"], ["cola_de_tareas"], ["planner"]],
      ["checkpoints", "Gestor de checkpoints", "Persistir el estado tras cada transición para reanudar", "determinista", 1, ["estado"], ["checkpoint_id"], ["c:orchestrator"]],
      ["retries", "Controlador de reintentos y timeouts", "Aplicar límites de reintento y tiempo por agente", "reglas", 1, ["eventos_de_error"], ["politica_de_reintento"], ["c:orchestrator"]],
      ["concurrency", "Controlador de concurrencia", "Limitar ejecuciones simultáneas por recurso", "reglas", 1, ["cola_de_tareas"], ["slots_asignados"], ["router"]],
      ["hitl", "Coordinador human-in-the-loop", "Pausar el grafo hasta recibir aprobación humana registrada", "humano_en_ciclo", 20, ["solicitudes_de_aprobacion"], ["decision_humana"], ["c:orchestrator", "approvals"]],
      ["evolution", "Gobernador de autoevolución", "Proponer mejoras de agentes con pruebas offline y revisión humana; nunca auto-desplegar", "reglas", 21, ["metricas_de_calidad", "errores_recurrentes"], ["propuesta_de_version"], ["model_registry", "a:hitl"]],
    ],
  },
  {
    code: "B", name: "Identidad, KYC/KYB, onboarding y perfil", color: "#a78bfa", owner: "Oficial de cumplimiento",
    rows: [
      ["kyc_person", "Verificador de identidad (persona física)", "Validar identificación oficial vigente cuando el servicio lo requiera", "reglas", 2, ["identificacion"], ["estado_kyc"], ["onboarding_checklist", "consent"]],
      ["kyb", "Verificador de persona moral (KYB)", "Validar acta constitutiva y existencia de la empresa", "reglas", 2, ["acta_constitutiva"], ["estado_kyb"], ["onboarding_checklist", "consent"]],
      ["rfc", "Validador RFC / constancia fiscal", "Verificar formato y consistencia del RFC con la constancia", "reglas", 2, ["rfc", "csf"], ["rfc_valido"], ["kyb"]],
      ["curp", "Validador CURP", "Verificar estructura de CURP cuando aplique", "reglas", 2, ["curp"], ["curp_valida"], ["kyc_person"]],
      ["representative", "Validador de representante y poderes", "Confirmar que el representante tiene poderes suficientes", "reglas", 2, ["poderes", "identificacion"], ["representacion_valida"], ["kyb", "kyc_person"]],
      ["consent", "Gestor de consentimientos", "Registrar finalidad, vigencia y revocación de cada consentimiento", "determinista", 2, ["consentimientos"], ["consentimientos_vigentes"], ["c:orchestrator"]],
      ["profile", "Perfilador de usuario", "Clasificar el perfil (emprendedor, tienda, usuario) sin inferir datos sensibles", "reglas", 2, ["perfil_declarado"], ["perfil"], ["consent"]],
      ["onboarding_checklist", "Generador de checklist documental", "Pedir solo los documentos necesarios según perfil y operación", "reglas", 2, ["perfil", "tipo_operacion"], ["checklist"], ["profile", "planner"]],
    ],
  },
  {
    code: "C", name: "OCR, documentos y validación semántica", color: "#60a5fa", owner: "Líder de operaciones documentales",
    rows: [
      ["intake", "Receptor de documentos", "Recibir archivos en bucket privado con hash e inventario", "determinista", 3, ["archivos"], ["inventario_documental"], ["onboarding_checklist"]],
      ["doc_classifier", "Clasificador documental", "Identificar tipo de documento (factura, packing list, BL…)", "reglas", 3, ["inventario_documental"], ["documentos_clasificados"], ["intake"]],
      ["pii_redactor", "Redactor de datos sensibles", "Ocultar datos personales en logs y vistas no autorizadas", "reglas", 3, ["documentos_clasificados"], ["vista_redactada"], ["doc_classifier"]],
      ["ocr_engine", "Extractor OCR", "Extraer texto y campos de los documentos", "determinista", 4, ["documentos_clasificados"], ["campos_extraidos"], ["doc_classifier"]],
      ["layout", "Analizador de estructura", "Reconstruir tablas y renglones de mercancía", "determinista", 4, ["campos_extraidos"], ["partidas"], ["ocr_engine"]],
      ["ocr_quality", "Evaluador de calidad OCR", "Medir confianza de extracción y marcar campos dudosos", "reglas", 4, ["campos_extraidos"], ["calidad_ocr"], ["v:ocr_engine"]],
      ["invoice_semantic", "Validador semántico de factura", "Comprobar coherencia de importes, cantidades y descripciones", "reglas", 5, ["partidas", "campos_extraidos"], ["factura_validada"], ["layout", "v:ocr_quality"]],
      ["packing", "Conciliador packing list vs factura", "Cuadrar bultos, pesos y cantidades contra factura", "reglas", 5, ["partidas"], ["conciliacion_packing"], ["layout"]],
      ["bl", "Validador BL/AWB", "Verificar consignatario, puertos y fechas del conocimiento de embarque", "reglas", 5, ["campos_extraidos"], ["bl_validado"], ["ocr_engine"]],
      ["hs_code", "Clasificador arancelario", "Proponer fracción arancelaria para revisión del agente aduanal", "reglas", 5, ["partidas"], ["fraccion_propuesta"], ["invoice_semantic"]],
      ["origin_cert", "Validador de certificado de origen", "Verificar si aplica y si es consistente con la ruta", "reglas", 5, ["campos_extraidos"], ["origen_validado"], ["ocr_engine"]],
      ["doc_consistency", "Verificador de consistencia cruzada", "Cruzar factura, packing, BL y origen; bloquear si hay contradicciones", "reglas", 5, ["factura_validada", "conciliacion_packing", "bl_validado"], ["expediente_documental_ok"], ["v:invoice_semantic", "v:packing", "v:bl", "v:origin_cert"]],
    ],
  },
  {
    code: "D", name: "Comercio, proveedores, sourcing y marketplace", color: "#34d399", owner: "Líder comercial",
    rows: [
      ["supplier_registry", "Registro de proveedor", "Normalizar datos del proveedor y su jurisdicción", "determinista", 7, ["datos_proveedor"], ["proveedor_normalizado"], ["doc_consistency"]],
      ["supplier_verification", "Verificador de proveedor", "Asignar estado de verificación solo tras proceso documental real", "reglas", 7, ["proveedor_normalizado"], ["estado_verificacion"], ["supplier_registry", "v:sanctions_screen"]],
      ["counterparty_history", "Historial comercial de contraparte", "Resumir operaciones previas registradas en la plataforma", "determinista", 7, ["proveedor_normalizado"], ["historial"], ["supplier_registry"]],
      ["price_benchmark", "Comparador de precios de referencia", "Comparar precio unitario contra referencias con fuente y fecha", "cuantitativo", 6, ["partidas"], ["desviacion_precio"], ["invoice_semantic"]],
      ["moq", "Analizador de condiciones comerciales", "Leer cantidad mínima, plazos de pago y anticipo", "reglas", 7, ["factura_validada"], ["condiciones"], ["invoice_semantic"]],
      ["incoterm", "Intérprete de Incoterm", "Determinar quién asume flete, seguro y riesgo en cada tramo", "reglas", 6, ["factura_validada"], ["reparto_de_riesgos"], ["invoice_semantic"]],
      ["match_engine", "Motor de coincidencias", "Recomendar proveedores/compradores con explicación (categoría, precio, MOQ, logística)", "cuantitativo", 22, ["perfil", "partidas"], ["coincidencias_explicadas"], ["supplier_verification", "demand"]],
      ["listing_moderation", "Moderador de publicaciones", "Bloquear publicaciones engañosas, reseñas falsas y spam", "reglas", 22, ["publicaciones"], ["publicaciones_moderadas"], ["claims_checker"]],
      ["fraud_signals", "Detector de señales de fraude comercial", "Marcar cambios de cuenta de cobro, urgencias y datos inconsistentes", "reglas", 7, ["proveedor_normalizado", "condiciones"], ["alertas_fraude"], ["supplier_registry", "moq"]],
      ["sourcing", "Asistente de sourcing", "Preparar solicitud de cotización a proveedores verificados", "reglas", 22, ["necesidad_de_compra"], ["rfq"], ["match_engine"]],
    ],
  },
  {
    code: "E", name: "Logística, rutas, aduanas y landed cost", color: "#2dd4bf", owner: "Líder de logística",
    rows: [
      ["route_planner", "Planificador de ruta", "Definir tramos origen–puerto–destino", "determinista", 10, ["bl_validado", "reparto_de_riesgos"], ["ruta"], ["bl", "incoterm"]],
      ["port_congestion", "Monitor de congestión portuaria", "Registrar demoras con fuente y fecha; sin fuente, marcar supuesto", "reglas", 10, ["ruta"], ["demora_estimada"], ["route_planner"]],
      ["transit_time", "Estimador de tiempo de tránsito", "Estimar días de tránsito y su incertidumbre", "cuantitativo", 10, ["ruta", "demora_estimada"], ["dias_transito"], ["route_planner", "port_congestion"]],
      ["transport_mode", "Comparador de modo de transporte", "Comparar marítimo, aéreo y terrestre en costo y tiempo", "cuantitativo", 10, ["ruta"], ["modo_recomendado"], ["route_planner"]],
      ["customs_broker", "Coordinador con agente aduanal", "Preparar paquete para el agente aduanal autorizado", "reglas", 10, ["fraccion_propuesta", "expediente_documental_ok"], ["paquete_aduanal"], ["hs_code", "doc_consistency"]],
      ["nom_permits", "Verificador de permisos y NOM", "Listar permisos/NOM aplicables a la fracción para revisión", "reglas", 10, ["fraccion_propuesta"], ["permisos_requeridos"], ["hs_code"]],
      ["tariff", "Calculadora de arancel (IGI)", "Calcular IGI con tasa capturada y fuente", "determinista", 11, ["fraccion_propuesta", "valor_aduana"], ["igi"], ["hs_code", "p:trade_agreements"]],
      ["vat_dta", "Calculadora IVA/DTA/PRV", "Calcular contribuciones de importación con tasas capturadas", "determinista", 11, ["valor_aduana", "igi"], ["contribuciones"], ["tariff"]],
      ["freight_cost", "Estimador de flete y seguro", "Estimar flete internacional y seguro según Incoterm", "cuantitativo", 11, ["ruta", "reparto_de_riesgos"], ["flete"], ["transport_mode", "incoterm"]],
      ["landed_cost", "Calculadora de costo puesto en destino", "Sumar mercancía, flete, contribuciones y gastos en MXN", "determinista", 11, ["factura_validada", "flete", "contribuciones"], ["costo_puesto"], ["freight_cost", "vat_dta", "p:storage"]],
      ["storage", "Estimador de almacenaje y demoras", "Estimar almacenaje y demoras con supuestos explícitos", "cuantitativo", 11, ["dias_transito"], ["gastos_puerto"], ["transit_time"]],
      ["last_mile", "Planificador de última milla", "Planear entrega del puerto al almacén del importador", "determinista", 10, ["ruta"], ["entrega"], ["route_planner"]],
    ],
  },
  {
    code: "F", name: "Geopolítica, geoestrategia y riesgo país", color: "#fbbf24", owner: "Analista de riesgo país",
    rows: [
      ["country_origin", "Analizador de país de origen", "Resumir indicadores del país de origen con fuente, fecha y confianza", "reglas", 8, ["pais_origen"], ["ficha_origen"], ["supplier_registry"]],
      ["country_dest", "Analizador de país de destino", "Resumir indicadores de México como destino", "reglas", 8, ["pais_destino"], ["ficha_destino"], ["c:orchestrator"]],
      ["supply_concentration", "Analizador de concentración por país", "Medir dependencia de un país/proveedor (índice HHI)", "cuantitativo", 8, ["historial"], ["hhi"], ["counterparty_history"]],
      ["trade_agreements", "Monitor de acuerdos comerciales", "Identificar tratado aplicable o ausencia de él", "reglas", 9, ["ficha_origen", "fraccion_propuesta"], ["tratado_aplicable"], ["country_origin", "hs_code"]],
      ["antidumping", "Monitor de cuotas compensatorias", "Verificar medidas antidumping vigentes para la fracción", "reglas", 9, ["fraccion_propuesta", "pais_origen"], ["medidas"], ["hs_code", "country_origin"]],
      ["export_controls", "Monitor de controles de exportación", "Detectar mercancías de uso dual o restringidas", "reglas", 9, ["partidas"], ["controles"], ["hs_code"]],
      ["political_risk", "Analista de riesgo político e institucional", "Clasificar eventos confirmados vs hipótesis, con metodología", "reglas", 9, ["ficha_origen", "ficha_destino"], ["riesgo_politico"], ["country_origin", "country_dest"]],
      ["macro", "Monitor macro (tasas e inflación)", "Registrar tasas de interés e inflación con fuente y fecha", "determinista", 9, ["ficha_origen", "ficha_destino"], ["supuestos_macro"], ["country_origin", "country_dest"]],
      ["capital_controls", "Monitor de controles de capital y pagos", "Revisar restricciones a pagos internacionales", "reglas", 9, ["ficha_origen"], ["restricciones_pago"], ["country_origin"]],
      ["scenario_writer", "Redactor de escenarios geopolíticos", "Redactar escenarios etiquetados como hipótesis, nunca como predicción", "llm", 9, ["riesgo_politico", "medidas"], ["escenarios_narrativos"], ["political_risk", "antidumping", "v:claims_checker"]],
    ],
  },
  {
    code: "G", name: "FX, tesorería, liquidez y cobertura", color: "#38bdf8", owner: "Especialista FX",
    rows: [
      ["currency_id", "Identificador de moneda de factura y liquidación", "Detectar moneda de factura y de pago (USD, CNY, HKD)", "reglas", 6, ["factura_validada"], ["monedas"], ["invoice_semantic"]],
      ["due_date", "Extractor de importe y vencimiento", "Obtener importes y fechas de pago comprometidas", "reglas", 6, ["factura_validada", "condiciones"], ["calendario_pagos"], ["invoice_semantic"]],
      ["market_data", "Recolector de datos de mercado", "Cargar spots y tasas con fuente y timestamp (demo: sintético)", "determinista", 12, ["monedas"], ["cotizaciones"], ["currency_id"]],
      ["exposure_builder", "Constructor de exposición cambiaria", "Construir exposiciones por moneda y plazo", "determinista", 12, ["calendario_pagos", "cotizaciones"], ["exposiciones"], ["due_date", "market_data"]],
      ["netting", "Neteador de exposiciones", "Compensar cobros y pagos en la misma moneda y plazo", "determinista", 12, ["exposiciones"], ["exposicion_neta"], ["exposure_builder"]],
      ["vol_estimator", "Estimador de volatilidad", "Estimar volatilidad por moneda con incertidumbre", "cuantitativo", 13, ["cotizaciones"], ["volatilidades"], ["market_data"]],
      ["corr_estimator", "Estimador de correlación", "Estimar dependencia entre monedas (no asume independencia)", "cuantitativo", 13, ["cotizaciones"], ["correlaciones"], ["market_data"]],
      ["fx_scenarios", "Generador de escenarios FX", "Generar trayectorias t de Student con covarianza pegada", "cuantitativo", 13, ["volatilidades", "covarianza_global"], ["escenarios_fx"], ["vol_estimator", "descent"]],
      ["liquidity", "Analista de liquidez de tesorería", "Medir si la caja soporta escenarios adversos de pago", "cuantitativo", 16, ["escenarios_fx", "calendario_pagos"], ["brecha_liquidez"], ["fx_scenarios", "due_date"]],
      ["forward_pricer", "Valuador forward indicativo", "Calcular forward por paridad de tasas (no es cotización)", "cuantitativo", 17, ["cotizaciones", "supuestos_macro"], ["forwards"], ["market_data", "macro"]],
      ["option_pricer", "Valuador de opciones indicativo", "Valuar calls con Garman-Kohlhagen (no es cotización)", "cuantitativo", 17, ["forwards", "volatilidades"], ["primas_indicativas"], ["forward_pricer", "vol_estimator"]],
      ["hedge_comparator", "Comparador de alternativas de cobertura", "Comparar sin cobertura, forward parcial/total y opción", "cuantitativo", 17, ["escenarios_fx", "forwards", "primas_indicativas"], ["comparativo_cobertura"], ["option_pricer", "var_es"]],
      ["hedge_ratio", "Optimizador de razón de cobertura", "Proponer razón que limite ES dentro del apetito declarado", "cuantitativo", 17, ["comparativo_cobertura"], ["razon_propuesta"], ["hedge_comparator"]],
      ["fx_quote_request", "Gestor de solicitud de cotización FX", "Preparar solicitud a contraparte autorizada; nunca ejecutar órdenes", "reglas", 18, ["razon_propuesta"], ["solicitud_fx"], ["hedge_ratio", "a:approvals", "v:regulatory_boundary"]],
    ],
  },
  {
    code: "H", name: "Actuaría, reservas, frecuencia/severidad y solvencia", color: "#f472b6", owner: "Actuario responsable (por registrar)",
    rows: [
      ["exposure_def", "Definidor de exposición actuarial", "Definir unidad de exposición, periodo y qué cuenta como siniestro", "reglas", 14, ["ruta", "costo_puesto"], ["definicion_exposicion"], ["landed_cost"]],
      ["claims_data", "Curador de datos de siniestros", "Validar calidad y periodo de los datos de siniestros", "reglas", 14, ["historial_siniestros"], ["muestra_siniestros"], ["exposure_def"]],
      ["frequency", "Modelador de frecuencia", "Estimar λ por embarque o marcarla como supuesto", "cuantitativo", 14, ["muestra_siniestros"], ["lambda"], ["claims_data"]],
      ["severity", "Modelador de severidad", "Ajustar severidad lognormal/colas pesadas", "cuantitativo", 14, ["muestra_siniestros"], ["severidad"], ["claims_data"]],
      ["credibility", "Evaluador de credibilidad", "Medir credibilidad de la muestra y advertir si es insuficiente", "cuantitativo", 14, ["muestra_siniestros"], ["credibilidad"], ["v:claims_data"]],
      ["monte_carlo", "Motor Monte Carlo", "Simular pérdidas FX y de carga en motores separados", "cuantitativo", 15, ["escenarios_fx", "lambda", "severidad"], ["muestras_perdida"], ["fx_scenarios", "frequency", "severity"]],
      ["var_es", "Calculador VaR / Expected Shortfall", "Calcular VaR y ES al 95 % y 99 %", "cuantitativo", 15, ["muestras_perdida"], ["var_es"], ["monte_carlo"]],
      ["stress", "Motor de stress testing", "Aplicar choques deterministas hipotéticos", "cuantitativo", 15, ["exposiciones"], ["impacto_estres"], ["exposure_builder"]],
      ["concentration", "Analizador de concentración", "Concentración por país, proveedor, ruta, moneda y fecha", "cuantitativo", 16, ["exposiciones", "hhi"], ["concentracion"], ["exposure_builder", "supply_concentration"]],
      ["tail_dependence", "Analizador de dependencia de cola", "Medir co-movimientos extremos entre monedas", "cuantitativo", 16, ["escenarios_fx"], ["dependencia_cola"], ["fx_scenarios", "corr_estimator"]],
      ["counterparty_quant", "Cuantificador de riesgo de contraparte", "Estimar exposición a incumplimiento del proveedor (anticipos)", "cuantitativo", 16, ["condiciones", "estado_verificacion"], ["exposicion_contraparte"], ["moq", "supplier_verification"]],
      ["capital", "Calculador de capital económico indicativo", "Capital = VaR 99.5 % − pérdida esperada (solo analítico)", "cuantitativo", 19, ["muestras_perdida"], ["capital_indicativo"], ["var_es", "credibility"]],
      ["reserve_lab", "Simulador de reservas", "Simular reservas y liquidez; no acepta ni mueve dinero", "cuantitativo", 19, ["capital_indicativo"], ["simulacion_reservas"], ["capital", "v:regulatory_boundary"]],
      ["backtest", "Backtesting y riesgo de modelo", "Comparar VaR contra excedencias y documentar riesgo de modelo", "cuantitativo", 19, ["var_es"], ["reporte_backtest"], ["var_es", "e:model_registry"]],
    ],
  },
  {
    code: "I", name: "Seguros, cotización, siniestros y documentación", color: "#fb923c", owner: "Especialista en seguros",
    rows: [
      ["cargo_intake", "Captura de solicitud de seguro de carga", "Capturar mercancía, valor, ruta, transporte e Incoterm", "reglas", 18, ["costo_puesto", "ruta"], ["solicitud_carga"], ["landed_cost", "route_planner"]],
      ["coverage_mapper", "Mapeador de coberturas y exclusiones", "Explicar qué cubre y qué no una póliza tipo, sin inventar primas", "reglas", 18, ["solicitud_carga"], ["mapa_coberturas"], ["cargo_intake"]],
      ["insurer_router", "Enrutador a aseguradora autorizada", "Enviar solicitud solo si existe integración autorizada", "reglas", 18, ["solicitud_carga"], ["estado_envio"], ["cargo_intake", "a:approvals", "v:regulatory_boundary"]],
      ["insurance_quote_tracker", "Seguimiento de cotización de seguro", "Registrar estado: sin enviar, enviada, recibida, vencida", "determinista", 18, ["estado_envio"], ["estado_cotizacion"], ["insurer_router"]],
      ["policy_verifier", "Verificador de póliza emitida", "Afirmar cobertura solo con póliza real emitida", "reglas", 18, ["poliza"], ["cobertura_confirmada"], ["insurance_quote_tracker"]],
      ["claims_intake", "Receptor de avisos de siniestro", "Recibir aviso de siniestro y plazos de la póliza", "reglas", 18, ["aviso"], ["siniestro_abierto"], ["policy_verifier"]],
      ["claims_docs", "Integrador de documentación de siniestro", "Armar expediente de reclamación para la aseguradora", "reglas", 18, ["siniestro_abierto"], ["expediente_reclamacion"], ["claims_intake"]],
      ["product_separation", "Guardián de separación seguro/FX", "Impedir mezclar seguro de carga con cobertura cambiaria", "reglas", 18, ["solicitud_carga", "solicitud_fx"], ["separacion_ok"], ["v:cargo_intake", "v:fx_quote_request"]],
    ],
  },
  {
    code: "J", name: "Marketing digital, social commerce, influencers y Shopify", color: "#e879f9", owner: "Líder de growth",
    rows: [
      ["demand", "Analista de demanda y tendencias", "Estimar demanda con fuentes y fechas; sin fuente, marcar supuesto", "cuantitativo", 22, ["partidas", "datos_de_venta"], ["demanda"], ["landed_cost"]],
      ["audience", "Segmentador de audiencias", "Segmentar sin usar datos de identidad para publicidad", "reglas", 22, ["demanda"], ["segmentos"], ["demand", "v:consent"]],
      ["content", "Generador de borradores de contenido", "Redactar borradores que un humano revisa antes de publicar", "llm", 22, ["segmentos"], ["borradores"], ["audience", "v:claims_checker"]],
      ["affiliate_terms", "Verificador de términos de afiliación", "Exigir términos transparentes en campañas de afiliación", "reglas", 22, ["campana"], ["terminos_ok"], ["campaign"]],
      ["shopify_connector", "Conector Shopify (OAuth)", "Conectar solo vía OAuth oficial; nunca pedir contraseña", "determinista", 22, ["autorizacion_oauth"], ["estado_conexion"], ["consent"]],
      ["csv_import", "Importador CSV de catálogo", "Importar catálogo cuando no hay conexión OAuth", "determinista", 22, ["csv"], ["catalogo"], ["shopify_connector"]],
      ["campaign", "Planificador de campañas", "Planear campañas con presupuesto y métricas reales", "reglas", 22, ["segmentos", "margen"], ["campana"], ["audience", "margin_calc"]],
      ["margin_calc", "Calculadora de margen", "Margen con costo puesto, impuestos, comisiones y marketing", "determinista", 22, ["costo_puesto", "precio_venta"], ["margen"], ["landed_cost"]],
      ["social_metrics", "Medidor de métricas de interacción", "Mostrar solo métricas reales conectadas; demo etiquetada", "determinista", 22, ["estado_conexion"], ["metricas"], ["shopify_connector"]],
      ["claims_checker", "Verificador de afirmaciones publicitarias", "Bloquear promesas de rendimiento, testimonios falsos y cifras sin fuente", "reglas", 22, ["textos"], ["textos_aprobados"], ["c:orchestrator"]],
    ],
  },
  {
    code: "K", name: "Consultoría Pay Mex Solution y software dinámico", color: "#c084fc", owner: "Director de Pay Mex Solution",
    rows: [
      ["diagnosis", "Diagnóstico de madurez digital", "Evaluar procesos, datos y herramientas del cliente", "reglas", 22, ["formulario_diagnostico"], ["diagnostico"], ["profile"]],
      ["scoping", "Definidor de alcance y entregables", "Traducir el diagnóstico en alcance, entregables y exclusiones", "reglas", 22, ["diagnostico"], ["alcance"], ["diagnosis"]],
      ["estimator", "Estimador de tiempos y esfuerzo", "Estimar semanas y esfuerzo con rangos, no promesas", "cuantitativo", 22, ["alcance"], ["estimacion"], ["scoping"]],
      ["pricing_tiers", "Clasificador gratuito / de pago", "Separar qué es gratuito (con límites) y qué tiene costo", "reglas", 22, ["alcance"], ["niveles"], ["scoping"]],
      ["solution_architect", "Arquitecto de software dinámico", "Diseñar arquitectura de agentes, datos e integraciones", "reglas", 22, ["alcance"], ["arquitectura"], ["scoping"]],
      ["agent_designer", "Diseñador de agentes especializados", "Definir agentes con entradas, salidas, políticas y pruebas", "reglas", 22, ["arquitectura"], ["fichas_agentes"], ["solution_architect", "e:model_registry"]],
      ["integration_planner", "Planificador de integraciones", "Planear integraciones con APIs oficiales y permisos mínimos", "reglas", 22, ["arquitectura"], ["plan_integraciones"], ["solution_architect"]],
      ["proposal", "Redactor de propuesta", "Redactar propuesta revisada por un humano antes de enviarse", "llm", 22, ["alcance", "estimacion", "niveles"], ["propuesta"], ["estimator", "pricing_tiers", "v:claims_checker"]],
    ],
  },
  {
    code: "L", name: "Riesgo de contraparte, compliance, AML y sanciones", color: "#f87171", owner: "Oficial de cumplimiento",
    rows: [
      ["sanctions_screen", "Filtro de listas de sanciones", "Cotejar contrapartes contra listas configuradas", "reglas", 7, ["proveedor_normalizado"], ["resultado_listas"], ["supplier_registry"]],
      ["pep", "Filtro de personas políticamente expuestas", "Detectar PEP para debida diligencia reforzada", "reglas", 7, ["estado_kyc"], ["resultado_pep"], ["kyc_person", "kyb"]],
      ["aml_patterns", "Monitor de patrones AML", "Detectar patrones inusuales en montos y frecuencia", "reglas", 20, ["calendario_pagos", "historial"], ["alertas_aml"], ["due_date", "counterparty_history"]],
      ["client_risk", "Calificador de riesgo de cliente", "Combinar KYC, PEP, listas y AML en un nivel de riesgo", "reglas", 20, ["resultado_listas", "resultado_pep", "alertas_aml"], ["nivel_riesgo_cliente"], ["sanctions_screen", "pep", "aml_patterns"]],
      ["regulatory_boundary", "Guardián de perímetro regulatorio", "Impedir que Pay Mex actúe como aseguradora, banco o casa de cambio", "reglas", 20, ["acciones_propuestas"], ["acciones_permitidas"], ["c:orchestrator"]],
      ["disclosures", "Verificador de avisos y descargos", "Asegurar avisos de demo, riesgos y límites en cada salida", "reglas", 20, ["salidas"], ["avisos_ok"], ["regulatory_boundary"]],
      ["approvals", "Gestor de aprobaciones humanas", "Emitir solicitudes de aprobación con evidencia y registrar decisión", "humano_en_ciclo", 20, ["nivel_riesgo_cliente", "comparativo_cobertura"], ["aprobaciones"], ["client_risk", "hedge_comparator", "disclosures"]],
      ["disputes", "Gestor de reportes y disputas", "Atender reportes de fraude, bloqueos y disputas", "reglas", 20, ["reportes"], ["casos"], ["listing_moderation"]],
    ],
  },
  {
    code: "M", name: "Conciliación, auditoría, ciberseguridad y gobernanza", color: "#94a3b8", owner: "Auditor interno",
    rows: [
      ["reconciliation", "Conciliador de operaciones", "Conciliar factura, pagos programados y costos", "determinista", 21, ["costo_puesto", "calendario_pagos"], ["conciliacion"], ["landed_cost", "due_date"]],
      ["audit_log", "Registrador de auditoría", "Escribir eventos append-only con actor, acción y hash", "determinista", 21, ["eventos"], ["bitacora"], ["c:orchestrator", "e:approvals"]],
      ["evidence_vault", "Custodio de evidencias", "Guardar hashes de entradas/salidas de cada agente", "determinista", 21, ["evidencias"], ["indice_evidencias"], ["audit_log"]],
      ["report", "Generador de reporte", "Generar reporte final con supuestos y avisos", "determinista", 21, ["comparativo_cobertura", "costo_puesto", "simulacion_reservas"], ["reporte"], ["hedge_ratio", "reserve_lab", "reconciliation", "coherence_report", "v:disclosures"]],
      ["security_monitor", "Monitor de ciberseguridad", "Revisar accesos anómalos y secretos expuestos", "reglas", 21, ["eventos"], ["alertas_seguridad"], ["audit_log"]],
      ["access_review", "Revisor de accesos y RLS", "Verificar aislamiento multi-tenant y permisos mínimos", "reglas", 21, ["politicas_rls"], ["revision_accesos"], ["audit_log"]],
      ["data_retention", "Gestor de retención de datos", "Aplicar plazos de conservación y revocación de consentimiento", "reglas", 21, ["consentimientos_vigentes"], ["plan_retencion"], ["consent"]],
      ["model_registry", "Registro de versiones de modelos y prompts", "Versionar modelos, políticas y prompts con rollback", "determinista", 21, ["versiones"], ["registro_modelos"], ["c:orchestrator"]],
    ],
  },
  {
    code: "N", name: "Coherencia estructural (teoría de haces)", color: "#facc15", owner: "Revisor matemático (por registrar)",
    rows: [
      ["quote_graph", "Constructor de gráfica de cotizaciones", "Representar cotizaciones como 1-cocadena sobre la gráfica de monedas", "determinista", 12, ["cotizaciones"], ["grafica_monedas"], ["market_data"]],
      ["cohomology", "Calculador de obstrucción H¹", "Medir holonomía en ciclos: inconsistencia triangular en pb", "cuantitativo", 13, ["grafica_monedas"], ["obstruccion_h1"], ["quote_graph"]],
      ["global_section", "Pegador de sección global de tipos", "Resolver potencial φ por mínimos cuadrados y derivar pares no cotizados", "cuantitativo", 13, ["grafica_monedas"], ["tipos_coherentes"], ["quote_graph", "v:cohomology"]],
      ["local_cov", "Estimador de covarianzas por corredor", "Estimar covarianza local en cada corredor (secciones locales)", "cuantitativo", 13, ["cotizaciones"], ["secciones_locales"], ["vol_estimator", "corr_estimator"]],
      ["descent", "Verificador de condición de pegado", "Comparar restricciones en traslapes y pegar la covarianza global", "cuantitativo", 13, ["secciones_locales"], ["covarianza_global"], ["local_cov"]],
      ["psd_projector", "Proyector semidefinido positivo", "Proyectar la covarianza pegada a la matriz PSD más cercana", "cuantitativo", 13, ["covarianza_global"], ["covarianza_psd"], ["v:descent"]],
      ["coherence_report", "Reportero de coherencia estructural", "Explicar obstrucciones y su efecto en el riesgo, sin prometer resultados", "reglas", 16, ["obstruccion_h1", "covarianza_psd"], ["reporte_coherencia"], ["cohomology", "psd_projector", "global_section"]],
    ],
  },
];
