import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 text-sm text-slate-600">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 md:grid-cols-3">
        <div>
          <p className="font-semibold text-slate-900">Pay Mex Safe</p>
          <p className="mt-2">
            Pay Mex es un proveedor tecnológico y coordinador de información. No es aseguradora, banco, casa de cambio, broker ni
            entidad financiera autorizada. Los seguros los emite una aseguradora autorizada y los derivados los ejecuta una
            contraparte habilitada.
          </p>
        </div>
        <div>
          <p className="font-semibold text-slate-900">Transparencia</p>
          <ul className="mt-2 space-y-1">
            <li>Las cifras de esta versión son de demostración y están etiquetadas.</li>
            <li>Ningún análisis es asesoría legal, fiscal ni promesa de resultado.</li>
            <li>
              <Link className="underline" href="/estado">Qué funciona hoy y qué está pendiente</Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-slate-900">Explorar</p>
          <ul className="mt-2 grid grid-cols-2 gap-1">
            <li><Link href="/safe">Pay Mex Safe</Link></li>
            <li><Link href="/actuarial">Actuarial Lab</Link></li>
            <li><Link href="/sala">Sala de agentes</Link></li>
            <li><Link href="/agentes">Catálogo 137</Link></li>
            <li><Link href="/solution">Pay Mex Solution</Link></li>
            <li><Link href="/equipo">Equipo humano</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
