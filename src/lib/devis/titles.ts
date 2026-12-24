/* Titres sans numéro : une ligne sans montant, suivie de tirets (ou terminée par « : »). */
const BULLET = /^\s*(?:[-•–]|\*(?!\*))\s+/;
const NOT = /^(conditions|notes?\b|modalit|bonjour|bonsoir|monsieur|madame|arr[êe]t|fait [àa]|montant|total|le client|le prestataire|description des|\d)/i;

/** Marque chaque titre « § Titre » et la fin de sa liste « §/ ». */
export function markTitles(text: string): string {
  const src = text.split("\n");
  const next = (i: number) => src.slice(i + 1).filter((l) => l.trim());
  const out: string[] = [];
  let open = false;
  src.forEach((raw, i) => {
    const l = raw.replace(/\*\*|__|^\s*#+/g, "").trim();
    const name = l.replace(/\s*:$/, "");
    const after = next(i);
    const title =
      !!name && !BULLET.test(raw) && l.length <= 80 && !NOT.test(l) && !/[.,;:]/.test(name.replace(/\d[.,]\d/g, "")) && !/\d{3}|fcfa/i.test(l) &&
      (BULLET.test(after[0] ?? "") || (l.endsWith(":") && !!after[0] && !/:\s*$/.test(after[0])));
    if (title) {
      if (open) out.push("§/");
      out.push("§ " + name);
      open = true;
      return;
    }
    // Une liste à tirets se termine à la première ligne sans tiret.
    if (open && l && !BULLET.test(raw) && (/:/.test(l) || NOT.test(l) || BULLET.test(next(i - 1).length ? src[i - 1] ?? "" : ""))) {
      out.push("§/");
      open = false;
    }
    out.push(raw);
  });
  return out.join("\n");
}
