import type { Col, DevisState } from "./types";

/** Lit un nombre écrit à la française : « 2 500,50 » vaut 2500.5. */
export const nb = (v: unknown): number =>
  parseFloat(
    String(v ?? "")
      .replace(/\s/g, "")
      .replace(",", "."),
  ) || 0;

/** Montant avec séparateur de milliers (espace simple, compatible PDF). */
export const money = (v: number): string => {
  const r = Math.round(v * 100) / 100;
  if (r === 0) return "0";
  const cents = !Number.isInteger(r);
  return r
    .toLocaleString("fr-FR", cents ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {})
    .replace(/\s/g, " ");
};

/** Total d'une ligne : produit de toutes les colonnes « Nombre », 0 si l'une est vide. */
export const rowTotal = (cols: Col[], row: string[]): number => {
  const n = cols.map((c, i) => (c[1] === "n" ? (row[i] ?? "") : null)).filter((v) => v !== null);
  return n.length && n.every((v) => v !== "") ? n.reduce((a, v) => a * nb(v), 1) : 0;
};

export interface Totals {
  st: number;
  rem: number;
  tx: number;
  lab: number;
  total: number;
}

/** Sous-total, remise (% du sous-total), taxe (% après remise), main d'œuvre (hors taxe et remise). */
export const totals = (S: Pick<DevisState, "cols" | "rows" | "disc" | "tax" | "labor">): Totals => {
  const st = S.rows.reduce((a, r) => a + rowTotal(S.cols, r), 0);
  // « 95000 F » est un montant fixe ; un nombre seul est un pourcentage.
  const rem = /f/i.test(S.disc) ? nb(S.disc) : (st * nb(S.disc)) / 100;
  const tx = ((st - rem) * nb(S.tax)) / 100;
  const lab = nb(S.labor);
  return { st, rem, tx, lab, total: st - rem + tx + lab };
};

/** Valeur affichée dans une case du tableau. */
export const cellText = (cols: Col[], row: string[], i: number): string => {
  const k = cols[i];
  const v = row[i] ?? "";
  if (!k) return v;
  if (k[1] === "a") {
    const t = rowTotal(cols, row);
    return t ? money(t) : "";
  }
  return k[1] === "n" && v !== "" && !/[a-z]/i.test(v) ? money(nb(v)) : v;
};
