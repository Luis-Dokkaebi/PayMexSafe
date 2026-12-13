# Riesgos regulatorios (documento de trabajo para abogados)

Este documento **no es opinión legal**. Enumera preguntas que deben resolver abogados con licencia en México antes de cualquier operación real.

## Seguro de mercancía

- Solo una aseguradora autorizada por la SHCP y supervisada por la CNSF puede emitir pólizas. La plataforma únicamente recaba datos y solicita cotizaciones.
- Si se cobra comisión o se intermedia, puede requerirse autorización como agente de seguros persona moral (Ley de Instituciones de Seguros y de Fianzas).
- La plataforma no emite pólizas ficticias: la base impide marcar como vigente una póliza fuera de producción.

## Coberturas cambiarias

- Forwards y opciones son derivados. Su celebración con clientes corresponde a entidades autorizadas (bancos, casas de bolsa) bajo reglas de Banxico y CNBV.
- La plataforma solo calcula y compara alternativas; no envía órdenes ni toma posiciones.
- Revisar si el análisis comparativo constituye asesoría de inversiones (LMV, Disposiciones de servicios de inversión).

## Pagos y fondos

- No se mueven fondos. Si en el futuro se procesan pagos, revisar Ley Fintech (IFPE), PLD/FT y obligaciones de la UIF.
- Los escenarios de capital tienen `moves_funds = false` forzado por la base.

## Datos personales

- LFPDPPP: aviso de privacidad, finalidades, consentimiento y derechos ARCO. Tabla `user_consents` preparada; falta el aviso redactado por abogado.
- Transferencias internacionales de datos (Supabase y Vercel pueden alojar fuera de México): revisar cláusulas y región.

## Comercio exterior

- La clasificación arancelaria que propone el agente es una **propuesta**, no un dictamen. El responsable es el agente aduanal con patente.
- IGI, DTA, IVA y PRV del demo son supuestos.

## Marketplace social e influencers

- Publicidad: Ley Federal de Protección al Consumidor y lineamientos de PROFECO sobre publicidad de influencers (identificar contenido patrocinado).
- Perfiles demo marcados "sin verificar". Antes de producción, definir proceso de verificación de identidad.

## Pay Mex Solution

- Contratos de servicios con alcance, entregables y propiedad intelectual definidos. Sin promesas de rendimiento.
