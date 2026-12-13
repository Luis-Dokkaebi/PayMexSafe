export const mxn = (x: number, digits = 0): string =>
  x.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: digits, minimumFractionDigits: digits });

export const num = (x: number, digits = 0): string =>
  x.toLocaleString("es-MX", { maximumFractionDigits: digits, minimumFractionDigits: digits });

export const pct = (x: number, digits = 1): string => `${num(x * 100, digits)} %`;

export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
