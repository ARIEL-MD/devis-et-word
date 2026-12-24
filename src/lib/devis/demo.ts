import type { DevisState } from "./types";

/** Complète un devis encore vide avec un exemple, pour que les vignettes montrent le vrai rendu. */
export function withDemo(S: DevisState): DevisState {
  const emptyRows = !S.rows.some((r) => r.some((v, i) => i !== 1 && v.trim() !== ""));
  return {
    ...S,
    from: S.from.trim() ? S.from : "Bâti Services\nRiviera 2, Abidjan\nRC : CI-ABJ-2024-B-1234",
    contact: S.contact.trim() || S.from.trim() ? S.contact : "07 00 00 00 00\ncontact@batiservices.ci",
    to: S.to.trim() ? S.to : "Koné Awa\nCocody Angré, Abidjan",
    objet: S.objet.trim() || !emptyRows ? S.objet : "Rénovation d’un appartement",
    date: S.date || "2026-01-15",
    ...(emptyRows
      ? {
          cols: [["Désignation", "t"], ["Qté", "n"], ["Prix unitaire", "n"], ["Total", "a"]],
          rows: [
            ["Peinture des murs (m²)", "120", "2500", ""],
            ["Pose de portes", "2", "45000", ""],
            ["Carrelage du séjour (m²)", "35", "8500", ""],
            ["Électricité : tableau et prises", "1", "180000", ""],
            ["Transport et livraison", "1", "15000", ""],
          ],
          tax: S.tax || "18",
        }
      : {}),
  };
}
