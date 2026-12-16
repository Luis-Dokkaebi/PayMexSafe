import Script from "next/script";
import { createElement } from "react";

interface VentureN4Props {
  venture: string;
}

/**
 * Experiencia de venture: teléfono protagonista, red de agentes, demo EMPEZAR DEMO,
 * economía simulada, mapa del fundador (20 hitos), mapa VC (A–H) y evidencia.
 * Todo con datos sintéticos marcados como DEMO / SIMULACIÓN.
 * El web component vive en public/n4/venture-n4.js; su fuente canónica es
 * Luis-Dokkaebi/Pay-Mex-deep-supplier (n4/venture-n4.js). No editar la copia.
 */
export function VentureN4({ venture }: VentureN4Props) {
  return (
    <>
      <Script src="/n4/venture-n4.js" strategy="afterInteractive" />
      {createElement("venture-n4", {
        venture,
        style: { display: "block", minHeight: "100svh", background: "#07080d" },
      })}
    </>
  );
}
