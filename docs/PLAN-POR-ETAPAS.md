# Plan por etapas

Cada etapa se libera solo cuando se cumple su compuerta. No se incluyen montos ni métricas de negocio: no hay datos reales para estimarlos todavía.

| Etapa | Alcance | Compuerta para avanzar |
|---|---|---|
| 0 · Demo (hoy) | Simuladores, sala de 137 agentes, esquema y RLS probados localmente | Repositorio con pruebas en verde (hecho) |
| 1 · Despliegue | Vercel + Supabase en la cuenta del titular, Auth por correo, `/solution` guardando solicitudes | `/api/health` con Supabase configurado; pruebas RLS repetidas en el proyecto real |
| 2 · Datos reales de mercado | Proveedor de cotizaciones con licencia, histórico para backtesting | Contrato de datos; backtest de Kupiec no rechazado con datos reales |
| 3 · Validación | Actuario certificado y validador de modelo independiente revisan supuestos | Informe de validación firmado |
| 4 · Socios regulados | Aseguradora autorizada (carga) y banco o casa de bolsa (coberturas) vía API oficial | Contratos y opinión legal sobre el rol de la plataforma |
| 5 · Piloto | Pocas empresas importadoras, aprobación humana en cada operación | Aviso de privacidad, términos, bitácora auditada |
| 6 · Pay Mex Solution comercial | Servicios pagados con contratos por entregable | Equipo humano verificado y publicado en `/equipo` |

## Módulos del requerimiento aún no construidos

- Global Intelligence (eventos geopolíticos y riesgo país): tablas creadas, sin UI ni fuente de datos.
- Capital Strategy Lab completo: existe el cálculo de capital en `/actuarial#capital`; falta la UI de escenarios de estrategia.
- Onboarding documental con carga a Storage.
- Centro de aprobaciones y página de auditoría con datos persistidos (hoy solo en la sala, en memoria).
- Integración Shopify vía OAuth.
