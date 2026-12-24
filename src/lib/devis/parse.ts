import { nb } from "./calc";
import { quantity, splitItems } from "./split";
import { markTitles } from "./titles";
import { isWrittenDevis, parseWrittenDevis } from "./parse-doc";

/* Générateur sans IA : chaque ligne est lue avec des règles fixes */
const N = "(\\d{1,3}(?:[ .\\u00a0\\u202f]\\d{3})+|\\d+(?:[,.]\\d+)?)";
const END = "\\s*(?:fcfa|f)?$";
const R_QTY = new RegExp(
  "^(.+?)\\s*:?\\s+" + N + "\\s*(m2|m²|m3|ml|m|kg|h|heures?|jours?|sacs?|pots?|unités?)?\\s*(?:x|×|\\*|à)\\s*" + N + END,
  "i",
);
const R_FIRST = new RegExp("^" + N + "\\s+(.+?)\\s+(?:x|×|à)\\s*" + N + END, "i");
const R_ONE = new RegExp("^(.+?)\\s*[:=]?\\s+" + N + END, "i");
const R_TIMES = new RegExp("^(.+?)\\s*[:–-]?\\s+" + N + "\\s*([a-zà-ÿ]+[23²³]?)?\\s*(?:x|×|\\*|à)\\s*" + N + "(?:\\s*fcfa)?(?:\\s*(?:le |la |l'|/ ?)[a-zà-ÿ0-9²³]+)?$", "i");
const R_UNIT = new RegExp("^(.+?)\\s*[:–-]?\\s+" + N + "\\s*(sacs?|barres?|camions?|pots?|rouleaux?|paquets?|cartons?|jours?|heures?|m2|m²|m3|ml|kg|unités?|pièces?)\\s+" + N + "(?:\\s*fcfa)?$", "i");
/* Formules de politesse et lignes de totaux : ce ne sont pas des articles (les totaux sont recalculés). */
const NOISE = /^(bonjour|bonsoir|(madame|monsieur)([ ,]+monsieur)?[ ,]*$|suite [àa] |voici |nous |veuillez |merci|cordialement|sous[- ]?total|total\b|montant (total|net|[àa] payer)|net [àa] payer|arr[êe]t[ée]|fait [àa] |le prestataire|le client\b|r[ée]capitulatif|devis\s*$)/i;
/** Enlève la mise en forme (Markdown, puces, numéros) et transforme une ligne de tableau en ligne simple. */
const plain = (line: string): string => {
  let l = line.replace(/[*#_`]{2,}|^\s*#+/g, "").replace(/f\s?cfa|francs cfa|francs?\b(?=\s*[.;]?\s*$)/gi, "FCFA").trim();
  // « 15 × 8 000 = 120 000 » : le total écrit est recalculé. « forfait = » introduit un montant.
  if (/\d[^=]*(?:[x×*]|\bà\b)\s*\d/.test(l)) l = l.replace(/\s*=\s*\d[\d .\u00a0\u202f]*(?:FCFA|F)?\s*[.;]?$/i, "");
  l = l.replace(/\s*:?\s*forfait\s*=\s*/i, " : ");
  if (l.startsWith("|")) {
    const cells = l.split("|").map((c) => c.trim()).filter(Boolean);
    const name = cells.find((c) => /[a-zà-ÿ]/i.test(c)) ?? "";
    const n = cells.filter((c) => /^\d[\d .,]*(FCFA)?$/i.test(c)).map((c) => c.replace(/ ?FCFA/i, ""));
    if (!n.length || NOISE.test(name)) return "";
    return n.length === 1 ? name + " : " + n[0] + " FCFA" : name + " " + n[0] + " x " + n[1];
  }
  l = l.replace(/^(?:[-•*]|\d{1,2}[.)])\s+/, "").replace(/\s+/g, " ").replace(/[.;]$/, "");
  return NOISE.test(l) ? "" : l;
};
const clean = (v: string) => v.replace(/[ \u00a0\u202f]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "");
const s = (v: string | undefined) => v ?? "";

type Row = [string, string, string, string];

/* Une ligne de matériel : un nombre n'est un prix que s'il suit « x » ou « à » (100 et plus), finit par F, ou vaut 500 et plus */
function item(l: string): Row {
  let m: RegExpMatchArray | null;
  // « 15 tuyaux de 100 à 8000 » : la quantité est au début.
  if ((m = l.match(R_FIRST)) && nb(clean(s(m[3]))) >= 100) return [s(m[2]), clean(s(m[1])), clean(s(m[3])), ""];
  // « Tuyau 100mm 15 8000 » : quantité puis prix, sans « x ».
  if ((m = l.match(/^(.*[a-zà-ÿ].*?) (\d{1,3}) ([1-9]\d{2,})(?: ?(?:fcfa|f))?$/i)) && nb(s(m[3])) >= 500) return [s(m[1]), s(m[2]), s(m[3]), ""];
  if (((m = l.match(R_TIMES)) || (m = l.match(R_UNIT))) && nb(clean(s(m[4]))) >= 100)
    return [s(m[1]) + (m[3] ? " (" + m[3] + ")" : ""), clean(s(m[2])), clean(s(m[4])), ""];
  if ((m = l.match(R_QTY)) && nb(clean(s(m[4]))) >= 100)
    return [s(m[1]) + (m[3] ? " (" + m[3] + ")" : ""), clean(s(m[2])), clean(s(m[4])), ""];
  if ((m = l.match(R_ONE)) && (/(fcfa|f)$/i.test(l) || nb(clean(s(m[2]))) >= 500)) return [s(m[1]), "1", clean(s(m[2])), ""];
  if ((m = l.match(/^(.+?) (\d+(?:[,.]\d+)?) ?(?:mm|m|mètres?|metres?)$/i))) return [s(m[1]) + " (m)", s(m[2]), "", ""];
  if ((m = l.match(/^(.+?) (\d+) (?:bares?|barres?|barrettes?) (de .+)$/i)))
    return [s(m[1]) + " (barrette) " + s(m[3]), s(m[2]), "", ""];
  if ((m = l.match(/^(\d{1,3})(?: +|(?=DPN))(.+)$/i))) return [s(m[2]), s(m[1]), "", ""];
  return [l, "1", "", ""];
}

/* Mise au propre des termes courants du bâtiment */
const FIX: [RegExp, string][] = [
  [/piqu[ée](?![a-zà-ÿ])/gi, "piquet"],
  [/\bboite\b/gi, "boîte"],
  [/\bbare?s?\b(?= )/gi, "barres"],
  [/\bbarres de (?=\d)/gi, "barres "],
  [/\bprise apparent\b/gi, "prise apparente"],
  [/(\d) ?²/g, "$1 mm²"],
  [/(\d)w\b/gi, "$1 W"],
];

function tidy(row: Row, ctx: { th?: string }): Row[] {
  let [d, q] = row;
  const p = row[2];
  let m: RegExpMatchArray | null;
  if ((m = d.match(/^(.*) \(m\)$/))) {
    d = s(m[1]);
    q = q + " m";
  }
  if ((m = d.match(/^(paquets?|sacs?|rouleaux?|boîtes?|boites?) de (.+)$/i))) {
    // « sac de mangue 15 » : 15 est la quantité.
    const n = s(m[2]).match(/^(.*?)\s*:?\s+(\d{1,4})$/);
    d = n ? s(n[1]) : s(m[2]);
    q = (n && q === "1" ? s(n[2]) : q) + " " + s(m[1]);
  }
  if ((m = d.match(/^domino \(barrette\) de (.+)$/i))) {
    d = "Domino " + q + " barres " + s(m[1]);
    q = "1";
  }
  d = d.replace(/ \(unit[ée]s?\)$/i, "");
  FIX.forEach(([a, b]) => (d = d.replace(a, b)));
  if ((m = d.match(/^DPN ?(\d+)$/i))) d = "Disjoncteur DPN " + s(m[1]) + " A";
  if (/^(VGV|PRC)\b/i.test(d)) d = "Câble " + d;
  if ((m = d.match(/^(?:fil )?TH (\d+(?:,\d+)? mm²) (.+)$/i))) {
    const th = "Fil TH " + s(m[1]);
    ctx.th = th;
    return s(m[2])
      .split(/\s*,\s*|\s+et\s+/i)
      .map((c): Row => [th + " " + c.toLowerCase(), q, p, ""]);
  }
  if (ctx.th && /^jaune[ /-]?vert$/i.test(d)) d = ctx.th + " jaune/vert";
  return [[d.charAt(0).toUpperCase() + d.slice(1), q, p, ""]];
}

export type InfoKey = "to" | "objet" | "lieu" | "tel" | "from" | "notes" | "labor" | "disc" | "tax" | "num" | "date";

export interface Parsed {
  rows: Row[];
  info: Partial<Record<InfoKey, string>>;
  flags?: { words?: boolean; sign?: boolean };
  announced?: string;
}

/** Transforme un texte libre (une information par ligne) en lignes de devis et en informations. */
export function parseQuick(source: string): Parsed {
  const r = readText(splitItems(source));
  return { ...r, rows: r.rows.map(quantity) };
}

function readText(source: string): Parsed {
  const text = markTitles(source);
  let group = false;
  if (isWrittenDevis(text)) return parseWrittenDevis(text);
  const out: Parsed = { rows: [], info: {} };
  const ctx: { th?: string } = {};
  const sum = text.replace(/[*#_]/g, "").match(/^\s*(?:montant )?total(?: du devis| g[ée]n[ée]ral)?\s*:\s*(\d[\d .\u00a0\u202f]*)/im);
  if (sum) out.announced = clean(s(sum[1]).trim());
  text
    .split("\n")
    .map(plain)
    .filter(Boolean)
    .forEach((l) => {
      let m: RegExpMatchArray | null;
      if (l === "§/") group = false;
      else if ((m = l.match(/^devis\s*n[°o]\s*:?\s*(.+)$/i))) out.info.num = s(m[1]);
      else if ((m = l.match(/^(activit[ée]|adresse(?: du chantier)?|t[ée]l(?:[ée]phone)?) ?: ?(.+)$/i))) {
        // Avant le client, ces informations sont celles de l'entreprise.
        const k = s(m[1]).toLowerCase();
        const v = (k.startsWith("t") ? "Tél : " : "") + s(m[2]);
        if (/chantier/.test(k) || (out.info.to && k.startsWith("adresse"))) out.info.lieu = s(m[2]);
        else if (out.info.to && k.startsWith("t")) out.info.tel = s(m[2]);
        else out.info.from = out.info.from ? out.info.from + "\n" + v : v;
      } else if (/^(signature|bon pour accord|cachet|description des )/i.test(l)) return;
      else if (l.startsWith("§ ")) {
        group = true;
        out.rows.push([l.slice(2), "", "", ""]);
      } else if ((m = l.match(/^(client|pour|objet|lieu|t[ée]l(?:[ée]phone)?|entreprise|de|notes?|conditions?) ?: ?(.+)$/i))) {
        const k = s(m[1]).toLowerCase();
        const key: InfoKey = /client|pour/.test(k)
          ? "to"
          : k === "objet" || k === "lieu"
            ? k
            : /^t/.test(k)
              ? "tel"
              : /^(entreprise|de)$/.test(k)
                ? "from"
                : "notes";
        out.info[key] = s(m[2]);
      } else if ((m = l.match(/^main d.? ?(?:oe|œ)uvre ?:? ?([\d .]+) ?(?:fcfa|f)?$/i))) out.info.labor = clean(s(m[1]));
      else if ((m = l.match(/^(tva|taxe|remise) ?:? ?(\d+(?:[,.]\d+)?) ?%?$/i)))
        out.info[/remise/i.test(s(m[1])) ? "disc" : "tax"] = s(m[2]);
      else
        l.split(/ et (?=\d+ ?DPN)/i).forEach((x) =>
          out.rows.push(...tidy(item(x), ctx).map((r): Row => (group ? ["• " + r[0], r[2] || r[1] !== "1" ? r[1] : "", r[2], ""] : r))),
        );
    });
  return out;
}
