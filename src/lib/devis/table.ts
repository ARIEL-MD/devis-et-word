import type { Parsed } from "./parse";
import type { Col } from "./types";

export interface Titles {
  designation?: string;
  quantite?: string;
  prix?: string;
}

/** Choisit les colonnes selon ce que le texte contient vraiment. */
export function buildTable(rows: Parsed["rows"], titles: Titles = {}): { cols: Col[]; rows: string[][] } {
  const hasQty = rows.some((r) => r[1] !== "" && r[1] !== "1");
  const hasPrice = rows.some((r) => r[2] !== "");
  const name: Col = [titles.designation || "Désignation", "t"];
  // Sans aucun prix, les colonnes restent : il suffit de taper le prix pour avoir le total.
  if (hasQty || !hasPrice)
    return {
      cols: [name, [titles.quantite || "Quantité", "n"], [titles.prix || "Prix unitaire", "n"], ["Total", "a"]],
      rows: rows.map((r) => [r[0], r[1] || (r[2] ? "1" : ""), r[2], ""]),
    };
  return { cols: [name, [titles.prix || "Montant", "n"]], rows: rows.map((r) => [r[0], r[2]]) };
}
