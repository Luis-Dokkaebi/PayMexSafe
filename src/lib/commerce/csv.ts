/** Importador CSV mínimo para catálogo (title,price,cost,stock). Sin dependencias, con validación. */
export interface CatalogRow {
  title: string;
  price: number;
  cost: number;
  stock: number;
}

export function parseCatalogCsv(text: string): { rows: CatalogRow[]; errors: string[] } {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return { rows: [], errors: ["Archivo vacío"] };
  const header = lines[0].toLowerCase().split(",").map((h) => h.trim());
  const idx = (k: string) => header.indexOf(k);
  const missing = ["title", "price", "cost", "stock"].filter((k) => idx(k) < 0);
  if (missing.length) return { rows: [], errors: [`Faltan columnas: ${missing.join(", ")}`] };
  const rows: CatalogRow[] = [];
  const errors: string[] = [];
  lines.slice(1, 501).forEach((line, n) => {
    const cells = line.split(",").map((c) => c.trim());
    const row = { title: cells[idx("title")] ?? "", price: Number(cells[idx("price")]), cost: Number(cells[idx("cost")]), stock: Number(cells[idx("stock")]) };
    if (!row.title || ![row.price, row.cost, row.stock].every(Number.isFinite) || row.price < 0 || row.cost < 0 || row.stock < 0) {
      errors.push(`Fila ${n + 2} inválida`);
      return;
    }
    rows.push(row);
  });
  return { rows, errors };
}
