import { nb } from "./calc";
import type { Parsed } from "./parse";

/* Lecture d'un devis déjà rédigé (lettre avec postes numérotés), sans IA. */
const HEAD = /^(\d{1,2})[.)]\s+(.+)$/;
const SECTION = /^(r[ée]capitulatif|conditions|arr[êe]t[ée]|fait [àa]|le prestataire|le client|montant |remise|nous vous remercions)/i;
const COSTS = /^(d[ée]tails? (financier|des (co[uû]ts|prix|montants))|estimation (financi[èe]re|des co[uû]ts))/i;
const AMOUNT = /(\d{1,3}(?:[ .\u00a0\u202f]\d{3})+|\d+)\s*(?:f\s?cfa|cfa|francs?|f)\b/gi;
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const num = (v: string) => v.replace(/[ .\u00a0\u202f]/g, "");

/* Ligne chiffrée d'une liste : « Nom : 15 unités × 8 000 FCFA = 120 000 FCFA » ou « Nom : forfait = 35 000 FCFA » */
const N = "(\\d{1,3}(?:[ .\\u00a0\\u202f]\\d{3})+|\\d+(?:[,.]\\d+)?)";
const F = "\\s*(?:f\\s?cfa|cfa|francs(?: cfa)?|f)";
const L_QTY = new RegExp("^(?:[-•]\\s*)?(.+?)\\s*:\\s*" + N + "\\s*([a-zà-ÿ²³]+[23]?)?\\s*[x×]\\s*" + N + F + "(?:\\s*=\\s*" + N + F + ")?\\s*[.;]?$", "i");
const L_ONE = new RegExp("^(?:[-•]\\s*)?(.+?)\\s*:\\s*(?:forfait\\s*=?\\s*)?" + N + F + "\\s*[.;]?$", "i");
const SUM = /^(sous[- ]?total|total|montant|co[uû]t total|prix total)\b/i;

function listRows(body: string[]): Parsed["rows"] | null {
  const rows: Parsed["rows"] = [];
  let priced = 0;
  for (const l of body) {
    const q = l.match(L_QTY);
    const o = q ? null : l.match(L_ONE);
    if (SUM.test(l.replace(/^[-•]\s*/, ""))) continue;
    if (q) {
      const unit = q[3] && !/^unit[ée]s?$/i.test(q[3]) ? " (" + q[3] + ")" : "";
      rows.push([q[1] + unit, num(q[2] ?? ""), num(q[4] ?? ""), ""]);
      priced++;
    } else if (o) {
      rows.push([o[1] ?? "", "1", num(o[2] ?? ""), ""]);
      priced++;
    } else rows.push([l.replace(/^[-•]\s*/, ""), "1", "", ""]);
  }
  // Une seule ligne chiffrée : c'est un poste décrit en détail, pas une liste d'articles.
  return priced >= 2 ? rows : null;
}

const lines = (text: string) =>
  text.split("\n").map((l) => l.replace(/[*#_`]/g, "").replace(/\s+/g, " ").trim()).filter(Boolean);

export const isWrittenDevis = (text: string): boolean => {
  const l = lines(text);
  const heads = l.filter((x) => x.startsWith("§ ") || (HEAD.test(x) && !/\d{3}/.test(x.replace(/^\d+[.)]/, "")))).length;
  // Un en-tête de devis (numéro, entreprise, client) suffit avec une seule partie.
  const header = l.some((x) => /^(devis\s*n[°o]|entreprise\s*:|client\s*:)/i.test(x));
  if (header && heads >= 1) return true;
  return heads >= 2 && l.some((x) => /(f\s?cfa|cfa|francs)/i.test(x));
};

export function parseWrittenDevis(text: string): Parsed {
  const all = lines(text);
  const out: Parsed = { rows: [], info: { disc: "", tax: "", labor: "" }, flags: {} };
  const from: string[] = [];
  const notes: string[] = [];
  let client = false;
  let part: "head" | "items" | "costs" | "conditions" | "end" = "head";
  let item: { num: string; name: string; body: string[] } | null = null;

  const flush = () => {
    if (!item) return;
    const body = item.body.join(" ");
    const list = listRows(item.body);
    const title: Parsed["rows"][number] = [item.num ? item.num + ". " + item.name : item.name, "", "", ""];
    if (!item.num) {
      // Titre sans numéro : chaque ligne reste séparée, avec ou sans prix.
      out.rows.push(title, ...item.body.map((x): Parsed["rows"][number] => {
        const r = listRows([x, x])?.[0];
        const name = "• " + (r && r[2] ? r[0] : x.replace(/^[-•–]\s*/, "").replace(/[.;]$/, ""));
        return r && r[2] ? [name, r[1], r[2], ""] : [name, "", "", ""];
      }));
      item = null;
      return;
    }
    // Titre sur sa propre ligne, puis une ligne par tiret.
    if (!list && item.body.length >= 1 && ![...body.matchAll(AMOUNT)].length) {
      out.rows.push(title, ...item.body.map((x): Parsed["rows"][number] => ["• " + x.replace(/^[-•–]\s*/, "").replace(/[.;]$/, ""), "", "", ""]));
      item = null;
      return;
    }
    if (list) {
      out.rows.push(title);
      out.rows.push(...list);
      item = null;
      return;
    }
    // Travaux décrits sans prix (les montants sont donnés à part) : on garde tout le détail.
    if (![...body.matchAll(AMOUNT)].length) {
      const detail = item.body.map((x) => x.replace(/^[-•]\s*/, "").replace(/[.;]$/, "")).join(" ; ");
      out.rows.push([detail ? item.name + " : " + detail : item.name, "1", "", ""]);
      item = null;
      return;
    }
    const amounts = [...body.matchAll(AMOUNT)].map((m) => num(m[1] ?? ""));
    const total = amounts[amounts.length - 1] ?? "";
    let qty = "1";
    let price = total;
    const q = body.match(/(\d+)\s+(?!f\s?cfa|cfa|francs)[a-zà-ÿ]+/i)?.[1];
    if (q && amounts.length >= 2 && nb(q) * nb(amounts[0]) === nb(total)) {
      qty = q;
      price = amounts[0] ?? "";
    }
    const detail = body.includes(":") ? body.slice(0, body.lastIndexOf(":")).trim() : "";
    out.rows.push([detail ? item.name + " : " + detail : item.name, qty, price, ""]);
    item = null;
  };

  for (const l of all) {
    const h = l.match(HEAD);
    if (h && part !== "conditions" && part !== "end") {
      flush();
      part = "items";
      item = { num: h[1] ?? "", name: h[2] ?? "", body: [] };
      continue;
    }
    if (l === "§/") {
      flush();
      continue;
    }
    if (l.startsWith("§ ") && part !== "conditions" && part !== "end") {
      flush();
      part = "items";
      item = { num: "", name: l.slice(2), body: [] };
      continue;
    }
    if (COSTS.test(l)) {
      flush();
      part = "costs";
      continue;
    }
    const made = l.match(/^fait [àa] .*?(\d{1,2})(?:er)? ([a-zà-ÿ]+) (\d{4})/i);
    const month = made ? MONTHS.indexOf((made[2] ?? "").toLowerCase()) + 1 : 0;
    if (made && month && !out.info.date) out.info.date = `${made[3]}-${String(month).padStart(2, "0")}-${(made[1] ?? "").padStart(2, "0")}`;
    const sum = l.match(/^montant total[^:]*:\s*(\d[\d .\u00a0\u202f]*)/i);
    if (sum) out.announced = num((sum[1] ?? "").trim());
    if (SECTION.test(l)) {
      flush();
      const r = l.match(/^remise[^:]*:\s*(\d[\d .\u00a0\u202f,]*)\s*(%)?/i);
      if (r) out.info.disc = r[2] ? (r[1] ?? "").trim() : num(r[1] ?? "") + " F";
      if (/^conditions/i.test(l)) part = "conditions";
      else if (part !== "head") part = "end";
      if (/^arr[êe]t/i.test(l)) out.flags!.words = true;
      if (/^le (prestataire|client)/i.test(l)) out.flags!.sign = true;
      continue;
    }
    if (part === "costs" || (part === "items" && !item)) {
      const c = l.match(/^(.+?)\s*:\s*(\d[\d .\u00a0\u202f]*)\s*(?:f\s?cfa|cfa|francs|f)\b/i);
      if (c) out.rows.push([c[1] ?? "", "1", num((c[2] ?? "").trim()), ""]);
    } else if (item) item.body.push(l);
    else if (part === "conditions") notes.push(l);
    else if (part === "head") {
      const n = l.match(/devis\s*n[°o]\s*:?\s*(.+)$/i);
      const f = l.match(/^([a-zà-ÿ ]+?)\s*:\s*(.+)$/i);
      if (n) out.info.num = n[1] ?? "";
      else if (f) {
        const k = (f[1] ?? "").toLowerCase();
        const v = f[2] ?? "";
        if (k === "entreprise") from.unshift(v);
        else if (k === "client") {
          client = true;
          out.info.to = v;
        } else if (/^adresse/.test(k)) {
          if (client) out.info.lieu = v;
          else from.push(v);
        } else if (/^t[ée]l/.test(k)) {
          if (client) out.info.tel = v;
          else from.push("Tél : " + v);
        } else if (/^lieu/.test(k)) out.info.lieu = v;
        else if (/mail/.test(k)) from.push(v);
        else if (/^activit/.test(k)) from.push(v);
        else if (k === "objet") out.info.objet = v.replace(/^devis (pour|de|des) /i, "");
        else if (k === "date") {
          const d = v.match(/(\d{1,2})(?:er)? ([a-zà-ÿ]+) (\d{4})/i);
          const m = d ? MONTHS.indexOf((d[2] ?? "").toLowerCase()) + 1 : 0;
          if (d && m) out.info.date = `${d[3]}-${String(m).padStart(2, "0")}-${(d[1] ?? "").padStart(2, "0")}`;
        }
      }
    }
  }
  flush();
  if (from.length) out.info.from = from.join("\n");
  out.info.notes = notes.join("\n");
  return out;
}
