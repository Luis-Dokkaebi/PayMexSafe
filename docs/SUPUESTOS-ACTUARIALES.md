# Supuestos actuariales y de riesgo (caso demo)

Todos los valores son **supuestos de demostración**. Ninguno proviene de una aseguradora, banco o fuente de mercado en vivo. Están en `src/lib/sim/demo-case.ts`.

## Expediente `EXP-DEMO-0001` (ficticio)

| Concepto | Valor | Fuente |
|---|---|---|
| Factura | 558,000 CNY, pago a 75 días | ficticia |
| Flete | 9,800 USD | ficticio |
| USD/MXN, USD/CNY, USD/HKD, HKD/MXN | 18.20, 7.25, 7.79, 2.3363 | supuesto demo |
| CNY/MXN | 2.515 (desfasado a propósito ≈ 18.5 pb) | supuesto demo, para mostrar la detección por H¹ |
| Tasas anuales | MXN 7 %, USD 4 %, CNY 1.5 %, HKD 4 % | supuesto demo |
| IGI | 20 % | supuesto demo: la fracción real depende de clasificación arancelaria dictaminada |
| DTA / IVA / PRV | 0.8 % / 16 % / 290 MXN | supuestos demo; verificar con agente aduanal |
| Apetito de riesgo | ES99 máximo 180,000 MXN | declarado por "usuario demo" |

## Covarianzas locales (secciones del haz)

Tres corredores (MX–US, MX–CN, MX–HK), 250 observaciones cada uno, **sintéticas**. Se pegan y se proyectan a PSD antes de simular.

## Monte Carlo FX

- t-Student multivariada, ν = 5 (colas pesadas), horizonte = días de pago.
- Martingala bajo la medida forward (paridad cubierta de tasas).
- Semilla derivada del ID de corrida: los resultados son reproducibles.
- Resultado de la corrida demo: ES99 sin cobertura ≈ 312,856 MXN; recomendación Forward 50 % (cumple apetito con menor costo de oportunidad). Es una salida del modelo con datos demo, **no una recomendación financiera**.

## Seguro de carga

| Parámetro | Valor |
|---|---|
| Frecuencia | Poisson, λ = 0.015 por embarque, 24 embarques |
| Severidad | lognormal, media 180,000 MXN, CV 1.8 |
| Deducible | 15,000 MXN |
| Siniestros observados | 0 ⇒ credibilidad Z = 0; se usa la prima a priori |

Métricas: pérdida esperada, VaR 99.5 %, TVaR, capital económico = VaR 99.5 − media, probabilidad de ruina de Lundberg con coeficiente de ajuste resuelto numéricamente.

## Limitaciones conocidas

- Sin datos históricos reales: el backtesting usa rendimientos sintéticos.
- La normalidad de la VaR paramétrica se rechaza a propósito en el backtest para mostrar la prueba de Kupiec.
- No hay modelo de riesgo de contraparte con datos reales.
- La cohomología detecta incoherencia; no dice cuál cotización está mal sin una fuente de verdad adicional.
- Antes de uso real: revisión por un actuario certificado y validación independiente del modelo.
