import Script from "next/script";
import { createElement } from "react";

interface DualidadN4Props {
  sitio: string;
  modulo: string;
}

/**
 * Consola Dualidad N4: dos hojas de 33 agentes (operación del sitio y riesgo/cumplimiento)
 * con orquestación semántica, recursiva y autoevolutiva supervisada, adaptada a este sitio.
 * Todo con datos sintéticos marcados como DEMO / SIMULACIÓN.
 * El web component vive en public/n4/dualidad-n4.js; su fuente canónica es
 * Luis-Dokkaebi/Pay-Mex-deep-supplier (n4/dualidad-n4.js). No editar la copia.
 */
export function DualidadN4({ sitio, modulo }: DualidadN4Props) {
  return (
    <>
      <Script src="/n4/dualidad-n4.js" strategy="afterInteractive" />
      {createElement("dualidad-n4", {
        sitio,
        modulo,
        style: { display: "block", background: "#07080d" },
      })}
    </>
  );
}
