import Script from "next/script";
import { createElement } from "react";

interface OrquestacionN4Props {
  sitio: string;
  modulo: string;
}

/**
 * Portada "Orquestación Semántica Recursiva Autoevolutiva · Nivel 4" (Paymex BTC Core)
 * y, debajo, el grafo de 33 agentes después del match con proveedores.
 * El web component vive en public/n4/orquestacion-n4.js; su fuente canónica es
 * Luis-Dokkaebi/Pay-Mex-deep-supplier (n4/orquestacion-n4.js). No editar la copia.
 */
export function OrquestacionN4({ sitio, modulo }: OrquestacionN4Props) {
  return (
    <>
      <Script src="/n4/orquestacion-n4.js" strategy="afterInteractive" />
      {createElement("orquestacion-n4", {
        sitio,
        modulo,
        style: { display: "block", minHeight: "100svh", background: "#0c0b12" },
      })}
    </>
  );
}
