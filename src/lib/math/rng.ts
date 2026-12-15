/**
 * Generadores reproducibles. Toda simulación de Pay Mex Safe recibe una semilla
 * explícita para que un ID de ejecución + semilla reproduzca el mismo resultado.
 * mulberry32 y Box-Muller adaptados de Luis-Dokkaebi/PayMexTriple (shared/lib/fx.ts).
 */

export type Rng = () => number;

/** PRNG mulberry32: rápido, con semilla, suficiente para simulación (no criptográfico). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normal estándar por Box-Muller. */
export function gaussian(rng: Rng): number {
  const u1 = Math.max(rng(), Number.EPSILON);
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/** Chi-cuadrada con ν grados de libertad enteros (suma de normales al cuadrado). */
export function chiSquare(rng: Rng, nu: number): number {
  let s = 0;
  for (let i = 0; i < nu; i += 1) s += gaussian(rng) ** 2;
  return s;
}

/**
 * Factor de mezcla de una t de Student con varianza unitaria:
 * Z·sqrt((ν−2)/χ²_ν). Colas pesadas sin cambiar la varianza.
 */
export function studentScale(rng: Rng, nu: number): number {
  if (!(nu > 2)) throw new Error("ν debe ser mayor que 2 para varianza finita");
  return Math.sqrt((nu - 2) / chiSquare(rng, nu));
}

/** Poisson por inversión (λ moderada). */
export function poisson(rng: Rng, lambda: number): number {
  if (lambda < 0) throw new Error("λ debe ser ≥ 0");
  const limit = Math.exp(-lambda);
  let k = 0;
  let p = rng();
  while (p > limit) {
    k += 1;
    p *= rng();
  }
  return k;
}

/** Hash FNV-1a de 32 bits: convierte un ID de ejecución en semilla. */
export function seedFromString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
