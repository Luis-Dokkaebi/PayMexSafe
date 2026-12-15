import { describe, expect, it } from "vitest";
import { parseCatalogCsv } from "./csv";

describe("CSV de catálogo", () => {
  it("lee filas válidas y reporta inválidas", () => {
    const r = parseCatalogCsv("title,price,cost,stock\nCartera,300,60,10\nMala,x,1,1");
    expect(r.rows).toEqual([{ title: "Cartera", price: 300, cost: 60, stock: 10 }]);
    expect(r.errors).toEqual(["Fila 3 inválida"]);
  });
  it("exige columnas", () => {
    expect(parseCatalogCsv("a,b\n1,2").errors[0]).toMatch(/Faltan/);
  });
});
