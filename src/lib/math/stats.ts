/** Estadística básica y álgebra lineal pequeña (matrices densas ≤ 10×10). */

export type Matrix = number[][];

export function mean(xs: readonly number[]): number {
  if (xs.length === 0) throw new Error("Serie vacía");
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

export function stdev(xs: readonly number[]): number {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / xs.length);
}

/** Percentil con interpolación lineal sobre un arreglo ordenado ascendente. */
export function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) throw new Error("Arreglo vacío");
  const idx = Math.min(Math.max(p, 0), 1) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export interface TailRisk {
  expected: number;
  var: number;
  es: number;
  level: number;
}

/** VaR y Expected Shortfall de una muestra de pérdidas (positivo = pérdida). */
export function tailRisk(losses: readonly number[], level: number): TailRisk {
  if (!(level > 0 && level < 1)) throw new Error("Nivel de confianza fuera de (0,1)");
  const sorted = [...losses].sort((a, b) => a - b);
  const v = percentile(sorted, level);
  const tail = sorted.filter((l) => l >= v);
  return { expected: mean(sorted), var: v, es: mean(tail), level };
}

export function identity(n: number): Matrix {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
}

export function transpose(a: Matrix): Matrix {
  return a[0].map((_, j) => a.map((row) => row[j]));
}

export function matmul(a: Matrix, b: Matrix): Matrix {
  return a.map((row) => b[0].map((_, j) => row.reduce((s, v, k) => s + v * b[k][j], 0)));
}

export function matvec(a: Matrix, v: readonly number[]): number[] {
  return a.map((row) => row.reduce((s, x, k) => s + x * v[k], 0));
}

/** Factor de Cholesky inferior L con A = L·Lᵀ. Falla si A no es definida positiva. */
export function cholesky(a: Matrix): Matrix {
  const n = a.length;
  const l: Matrix = Array.from({ length: n }, () => Array(n).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let s = a[i][j];
      for (let k = 0; k < j; k += 1) s -= l[i][k] * l[j][k];
      if (i === j) {
        if (s <= 0) throw new Error("La matriz no es definida positiva");
        l[i][i] = Math.sqrt(s);
      } else {
        l[i][j] = s / l[j][j];
      }
    }
  }
  return l;
}

/** Eigen-descomposición simétrica por Jacobi cíclico. Devuelve valores y vectores columna. */
export function symmetricEigen(a: Matrix, sweeps = 60): { values: number[]; vectors: Matrix } {
  const n = a.length;
  const m = a.map((r) => [...r]);
  const v = identity(n);
  for (let sweep = 0; sweep < sweeps; sweep += 1) {
    let off = 0;
    for (let p = 0; p < n; p += 1) for (let q = p + 1; q < n; q += 1) off += m[p][q] ** 2;
    if (off < 1e-22) break;
    for (let p = 0; p < n; p += 1) {
      for (let q = p + 1; q < n; q += 1) {
        if (Math.abs(m[p][q]) < 1e-300) continue;
        const theta = (m[q][q] - m[p][p]) / (2 * m[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k += 1) {
          const mkp = m[k][p];
          const mkq = m[k][q];
          m[k][p] = c * mkp - s * mkq;
          m[k][q] = s * mkp + c * mkq;
        }
        for (let k = 0; k < n; k += 1) {
          const mpk = m[p][k];
          const mqk = m[q][k];
          m[p][k] = c * mpk - s * mqk;
          m[q][k] = s * mpk + c * mqk;
        }
        for (let k = 0; k < n; k += 1) {
          const vkp = v[k][p];
          const vkq = v[k][q];
          v[k][p] = c * vkp - s * vkq;
          v[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  return { values: m.map((row, i) => row[i]), vectors: v };
}

/** Proyección a la matriz semidefinida positiva más cercana (recorte de eigenvalores). */
export function nearestPsd(a: Matrix, floor = 1e-10): Matrix {
  const sym = a.map((row, i) => row.map((x, j) => (x + a[j][i]) / 2));
  const { values, vectors } = symmetricEigen(sym);
  const clipped = values.map((x) => Math.max(x, floor));
  const n = a.length;
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => vectors[i].reduce((s, _x, k) => s + vectors[i][k] * clipped[k] * vectors[j][k], 0)),
  );
}

/** Resuelve A·x = b por eliminación gaussiana con pivoteo parcial. */
export function solve(a: Matrix, b: readonly number[]): number[] {
  const n = a.length;
  const m = a.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col += 1) {
    let piv = col;
    for (let r = col + 1; r < n; r += 1) if (Math.abs(m[r][col]) > Math.abs(m[piv][col])) piv = r;
    if (Math.abs(m[piv][col]) < 1e-14) throw new Error("Sistema singular");
    [m[col], m[piv]] = [m[piv], m[col]];
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const f = m[r][col] / m[col][col];
      for (let c = col; c <= n; c += 1) m[r][c] -= f * m[col][c];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

export function frobenius(a: Matrix): number {
  return Math.sqrt(a.reduce((s, row) => s + row.reduce((t, x) => t + x * x, 0), 0));
}
