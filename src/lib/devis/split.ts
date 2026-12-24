/* « sac de mangue, sac d'orange 28 » : deux articles, donc deux lignes. */
const PACK = "(?:sacs?|pots?|rouleaux?|cartons?|paquets?|bo[îi]tes?|barres?|bidons?|camions?|caisses?)";
const START = new RegExp("^(?:\\d{1,4}\\s+)?" + PACK + "(?![a-zà-ÿ])", "i");

/* On ne coupe que si chaque morceau commence comme un article : « simples et doubles » reste entier. */
export function splitItems(text: string): string {
  return text
    .split("\n")
    .flatMap((line) => {
      const bullet = line.match(/^\s*(?:[-•–]|\*(?!\*))\s+/)?.[0] ?? "";
      const parts = line.slice(bullet.length).split(/\s*[,;+]\s+|\s+et\s+/i).map((p) => p.trim().replace(/[.,;]$/, "")).filter(Boolean);
      return parts.length >= 2 && parts.every((p) => START.test(p)) ? parts.map((p) => bullet + p) : [line];
    })
    .join("\n");
}

/** Sans prix, sort la quantité du nom : « sac d'orange 28 » ou « 28 sacs d'orange ». */
export function quantity(row: [string, string, string, string]): [string, string, string, string] {
  const [name, , price] = row;
  if (price) return row;
  const end = name.match(new RegExp("^(• )?(" + PACK + " .*?)\\s*:?\\s+(\\d{1,4})$", "i"));
  if (end) return [(end[1] ?? "") + end[2], end[3] ?? "", "", ""];
  // « TH 2.5mm² — Bleu 8 rouleaux » : quantité et unité à la fin.
  const unit = name.match(new RegExp("^(.*?\\S)\\s+(\\d{1,4} " + PACK + ")$", "i"));
  if (unit) return [unit[1] ?? "", unit[2] ?? "", "", ""];
  const start = name.match(new RegExp("^(• )?(\\d{1,4}) (" + PACK + " .*)$", "i"));
  return start ? [(start[1] ?? "") + start[3], start[2] ?? "", "", ""] : row;
}
