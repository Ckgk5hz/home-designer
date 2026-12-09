import type { Unit } from "./types";

export const M_PER_FT = 0.3048;

export function toDisplay(m: number, unit: Unit): number {
  return unit === "m" ? round(m, 2) : round(m / M_PER_FT, 2);
}

export function fromDisplay(v: number, unit: Unit): number {
  return unit === "m" ? v : v * M_PER_FT;
}

export function formatLength(m: number, unit: Unit): string {
  if (unit === "m") return `${m.toFixed(2).replace(/\.?0+$/, "")} m`;
  const totalIn = Math.round(m / 0.0254);
  const ft = Math.floor(totalIn / 12);
  const inch = totalIn % 12;
  return inch ? `${ft}′${inch}″` : `${ft}′`;
}

export function formatArea(m2: number, unit: Unit): string {
  return unit === "m" ? `${m2.toFixed(1)} m²` : `${Math.round(m2 / (M_PER_FT * M_PER_FT))} sq ft`;
}

function round(v: number, dp: number) {
  const f = 10 ** dp;
  return Math.round(v * f) / f;
}
