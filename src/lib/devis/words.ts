const U = [
  "zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix",
  "onze", "douze", "treize", "quatorze", "quinze", "seize",
];
const T = ["", "dix", "vingt", "trente", "quarante", "cinquante", "soixante"];

function below100(n: number, final: boolean): string {
  if (n < 17) return U[n] ?? "";
  if (n < 20) return "dix-" + (U[n - 10] ?? "");
  const t = Math.floor(n / 10);
  const u = n % 10;
  if (t === 7 || t === 9) {
    const base = t === 7 ? "soixante" : "quatre-vingt";
    if (t === 7 && u === 1) return "soixante et onze";
    return base + "-" + below100(10 + u, false);
  }
  if (t === 8) return u === 0 ? "quatre-vingt" + (final ? "s" : "") : "quatre-vingt-" + (U[u] ?? "");
  const base = T[t] ?? "";
  return u === 0 ? base : u === 1 ? base + " et un" : base + "-" + (U[u] ?? "");
}

function below1000(n: number, final: boolean): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h === 0) return below100(r, final);
  const head = (h === 1 ? "cent" : (U[h] ?? "") + " cent") + (r === 0 && final && h > 1 ? "s" : "");
  return r ? head + " " + below100(r, final) : head;
}

/** Nombre entier écrit en toutes lettres, en français. */
export function intWords(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n === 0) return "zéro";
  const parts: string[] = [];
  const mds = Math.floor(n / 1e9);
  const mil = Math.floor((n % 1e9) / 1e6);
  const k = Math.floor((n % 1e6) / 1e3);
  const r = n % 1e3;
  if (mds) parts.push(mds === 1 ? "un milliard" : intWords(mds) + " milliards");
  if (mil) parts.push(mil === 1 ? "un million" : below1000(mil, true) + " millions");
  if (k) parts.push(k === 1 ? "mille" : below1000(k, false) + " mille");
  if (r) parts.push(below1000(r, true));
  return parts.join(" ");
}

/** Montant en toutes lettres suivi de la monnaie ; les centimes sont ajoutés s'il y en a. */
export function amountWords(v: number, cur: string): string {
  const cents = Math.round(Math.abs(v) * 100);
  const whole = Math.floor(cents / 100);
  const c = cents % 100;
  const money = (intWords(whole) + " " + cur).trim();
  return c ? money + " et " + intWords(c) + " centimes" : money;
}
