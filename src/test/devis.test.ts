import { describe, expect, it } from "vitest";
import { money, nb, rowTotal, totals } from "@/lib/devis/calc";
import { parseQuick } from "@/lib/devis/parse";
import { TEMPLATES } from "@/lib/devis/templates";
import type { Col } from "@/lib/devis/types";
import { amountWords, intWords } from "@/lib/devis/words";

const cols: Col[] = [["Désignation", "t"], ["Qté", "n"], ["Prix unitaire", "n"], ["Total", "a"]];

describe("calcul du devis", () => {
  it("lit les nombres écrits à la française", () => {
    expect(nb("2 500,5")).toBe(2500.5);
    expect(money(1250000)).toBe("1 250 000");
    expect(money(150907.5)).toBe("150 907,50");
  });
  it("« Total auto » multiplie les nombres de la ligne", () => {
    expect(rowTotal(cols, ["Peinture", "120", "2500", ""])).toBe(300000);
    expect(rowTotal(cols, ["Peinture", "120", "", ""])).toBe(0);
  });
  it("applique la remise, puis la taxe, puis ajoute la main d'œuvre", () => {
    const t = totals({ cols, rows: [["a", "2", "45000", ""], ["b", "1", "10000", ""]], disc: "10", tax: "18", labor: "5000" });
    expect(t.st).toBe(100000);
    expect(t.rem).toBe(10000);
    expect(t.tx).toBe(16200);
    expect(t.total).toBe(111200);
  });
});

describe("montant en lettres", () => {
  it("respecte les accords du français", () => {
    expect(intWords(71)).toBe("soixante et onze");
    expect(intWords(80)).toBe("quatre-vingts");
    expect(intWords(81)).toBe("quatre-vingt-un");
    expect(intWords(99)).toBe("quatre-vingt-dix-neuf");
    expect(intWords(200)).toBe("deux cents");
    expect(intWords(201)).toBe("deux cent un");
    expect(intWords(80000)).toBe("quatre-vingt mille");
    expect(intWords(1250000)).toBe("un million deux cent cinquante mille");
    expect(amountWords(111200, "FCFA")).toBe("cent onze mille deux cents FCFA");
  });
});

describe("générer à partir d'un texte", () => {
  it("reconnaît client, lignes, prix et TVA", () => {
    const r = parseQuick("Client : Koné Awa\nPeinture des murs 120 m2 x 2500\n2 portes à 45000\nTransport 15000\nTVA 18");
    expect(r.info.to).toBe("Koné Awa");
    expect(r.info.tax).toBe("18");
    expect(r.rows).toEqual([
      ["Peinture des murs (m2)", "120", "2500", ""],
      ["Portes", "2", "45000", ""],
      ["Transport", "1", "15000", ""],
    ]);
  });
});

describe("modèles", () => {
  it("garde les 7 modèles d'origine et des identifiants uniques", () => {
    const ids = TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ["pro", "bande", "colonne", "centre", "epure", "angle", "cadre"]) expect(ids).toContain(id);
  });
  it("ne propose jamais deux modèles avec la même mise en page", () => {
    const layout = TEMPLATES.map(({ id: _id, name: _name, cat: _cat, color: _color, ...rest }) => JSON.stringify(Object.entries(rest).sort()));
    expect(new Set(layout).size).toBe(TEMPLATES.length);
    for (const t of TEMPLATES) expect(t.color).toMatch(/^#[0-9a-f]{6}$/);
  });
});
