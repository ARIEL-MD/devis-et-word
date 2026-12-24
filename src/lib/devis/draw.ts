import { cellText, money, totals } from "./calc";
import type { Tpl } from "./templates";
import type { DevisState, Gfx, LogoSize, TextOpts } from "./types";
import { amountWords } from "./words";

const WHITE = "#ffffff";
const INK = "#111827";
const MUT = "#6b7280";
const GRID = "#9ca3af";
const HAIR = "#d1d5db";

/** Mélange une couleur avec du blanc : t = 0.9 donne une teinte très claire. */
export function tint(hex: string, t: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#f3f4f6";
  const n = parseInt(m[1] ?? "0", 16);
  const ch = (v: number) =>
    Math.round(v + (255 - v) * t)
      .toString(16)
      .padStart(2, "0");
  return "#" + ch((n >> 16) & 255) + ch((n >> 8) & 255) + ch(n & 255);
}

const lines = (v: string) =>
  v
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

/* Un seul dessin (en mm) pour l'aperçu, les vignettes et le PDF : ils sont donc identiques */
export function draw(g: Gfx, S: DevisState, logo: LogoSize | null, tpl: Tpl): void {
  const c = S.color;
  const D = tpl.dark ?? (tpl.header === "pro" ? "#4b5873" : "#1f2937");
  const F = tpl.font ?? "sans";
  const fs = tpl.dense ? 8 : 9;
  let L = 14;
  let R = 196;
  let TOP = 12;
  let TOPC = 16;
  let BOT = 280;
  let footY = 290;
  let footCol = MUT;
  switch (tpl.deco) {
    case "colonne": L = 22; break;
    case "droite": R = 188; break;
    case "lisere": L = 20; break;
    case "side": if (tpl.sideRight) R = 140; else L = 70; break;
    case "vague": BOT = 268; footY = 281; break;
    case "socle": BOT = 270; footY = 291; footCol = WHITE; break;
    case "barres": TOP = 15; TOPC = 18; BOT = 276; footY = 286; break;
    case "arc": TOPC = 34; break;
    case "rayures": TOPC = 32; BOT = 268; break;
    case "demi": BOT = 276; footY = 288; break;
    case "cadre": L = 16; R = 194; TOP = 16; TOPC = 18; BOT = 274; footY = 284; break;
    case "double": L = 17; R = 193; TOP = 17; TOPC = 18; BOT = 274; footY = 283; break;
    case "coins": L = 17; R = 193; TOP = 17; TOPC = 18; BOT = 276; footY = 286; break;
    case "filets": TOP = 17; TOPC = 18; BOT = 274; footY = 284; break;
    case "ruban": TOP = 14; BOT = 278; footY = 288; break;
    case "basbande": BOT = 276; footY = 293; footCol = WHITE; break;
    case "angle": TOPC = 26; BOT = 266; break;
    case "mosaic": TOPC = 28; break;
    default: break;
  }
  const W = R - L;
  const CX = (L + R) / 2;
  let y = 0;
  let pageNo = 0;
  let coShown = false;
  let clShown = false;

  const T = (t: string, x: number, yy: number, o: TextOpts = {}) => g.text(t, x, yy, { f: F, ...o });
  const split = (t: string, w: number, s: number, o: TextOpts = {}) => g.split(t, w, s, { f: F, ...o });
  const width = (t: string, s: number, o: TextOpts = {}) => g.width(t, s, { f: F, ...o });
  const fit = (t: string, s: number, max: number, o: TextOpts = {}, min = 9) => {
    let k = s;
    while (k > min && width(t, k, o) > max) k -= 1;
    return k;
  };
  /** Rectangle plein à coins arrondis. */
  const rr = (x: number, yy: number, w: number, h: number, r0: number, col: string) => {
    const r = Math.min(r0, w / 2, h / 2);
    g.rect(x + r, yy, w - 2 * r, h, col);
    g.rect(x, yy + r, w, h - 2 * r, col);
    [[x + r, yy + r], [x + w - r, yy + r], [x + r, yy + h - r], [x + w - r, yy + h - r]].forEach(([a = 0, b = 0]) => g.circ(a, b, r, col));
  };
  const box = (x: number, yy: number, w: number, h: number, col: string, t = 0.25) => {
    g.rect(x, yy, w, t, col);
    g.rect(x, yy + h, w + t, t, col);
    g.rect(x, yy, t, h, col);
    g.rect(x + w, yy, t, h, col);
  };
  const dash = (x: number, yy: number, w: number, col: string) => {
    for (let a = x; a < x + w; a += 3) g.rect(a, yy, Math.min(1.8, x + w - a), 0.3, col);
  };

  // Le logo n'est jamais à côté du titre « DEVIS » : sur le bandeau, il passe en fond.
  const back = S.pos === "f" || (!S.pos && (tpl.id === "filigrane" || !!tpl.solid));
  let pos = ((S.pos !== "f" && S.pos) || tpl.logo || "l") as "l" | "c" | "r";
  if (tpl.header === "split" && pos === "r") pos = "l";
  const lg = (maxH = +S.size || 22, maxW = 70) => {
    if (back || !logo || !logo.w || !logo.h) return { w: 0, h: 0 };
    let h = maxH;
    let w = (h * logo.w) / logo.h;
    if (w > maxW) {
      w = maxW;
      h = (w * logo.h) / logo.w;
    }
    return { w, h };
  };
  const date = S.date ? S.date.split("-").reverse().join("/") : "";
  const metas = ["N° " + S.num, date ? "Date : " + date : "", S.valid ? "Validité : " + S.valid : ""].filter(Boolean);
  const fromL = lines(S.from);
  const coName = fromL[0] ?? "Votre entreprise";
  const coRest = [...fromL.slice(1), ...lines(S.contact)];
  const clientL = [...lines(S.to), S.tel ? "Tél : " + S.tel : "", S.lieu ? "Lieu : " + S.lieu : ""].filter(Boolean);
  const title = S.title || "DEVIS";

  const deco = () => {
    pageNo++;
    const first = pageNo === 1;
    if (tpl.paper) g.rect(0, 0, 210, 297, tpl.paper);
    switch (tpl.deco) {
      case "colonne": g.rect(0, 0, 12, 297, c); break;
      case "droite": g.rect(198, 0, 12, 297, c); g.rect(195.5, 0, 1, 297, tint(c, 0.6)); break;
      case "lisere": g.rect(0, 0, 7, 297, D); g.rect(7, 0, 1.6, 297, c); break;
      case "side":
        g.rect(tpl.sideRight ? 148 : 0, 0, 62, 297, tpl.sideDark ? D : c);
        if (tpl.sideDark) g.rect(tpl.sideRight ? 146.4 : 62, 0, 1.6, 297, c);
        break;
      case "vague":
        for (let x = 0; x <= 240; x += 30) g.circ(x, 311, 25, tint(c, 0.6));
        for (let x = -15; x <= 240; x += 30) g.circ(x, 318, 25, c);
        break;
      case "socle": g.rect(0, 283, 210, 14, D); g.rect(0, 281.6, 210, 1.4, c); break;
      case "barres":
        for (let i = 0; i < 7; i++) { g.rect(i * 30, 0, 30.2, 7, tint(c, i * 0.13)); g.rect(i * 30, 292, 30.2, 5, tint(c, (6 - i) * 0.13)); }
        break;
      case "arc":
        if (first) { g.circ(210, 0, 60, tint(c, 0.82)); g.circ(210, 0, 38, c); }
        else { g.circ(210, 0, 30, tint(c, 0.82)); g.circ(210, 0, 19, c); }
        break;
      case "rayures":
        [0, 1, 2].forEach((i) => {
          const b = 6 + i * 13;
          const a = b + 7;
          g.alpha(1 - i * 0.3);
          g.tri(210 - a, 0, 210 - b, 0, 210, b, c); g.tri(210 - a, 0, 210, b, 210, a, c);
          g.tri(0, 297 - a, 0, 297 - b, b, 297, c); g.tri(0, 297 - a, b, 297, a, 297, c);
        });
        g.alpha(1);
        break;
      case "demi": if (first) g.tri(0, 0, 150, 0, 0, 64, tint(c, 0.84)); g.rect(0, 293, 210, 4, c); break;
      case "points":
        g.rect(0, 0, 3, 297, c);
        for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) g.circ(R - i * 4.5, 7 + j * 4.5, 0.75, tint(c, 0.45));
        break;
      case "grille":
        for (let x = 5; x < 210; x += 5) g.rect(x, 0, 0.15, 297, tint(c, 0.84));
        for (let yy = 5; yy < 297; yy += 5) g.rect(0, yy, 210, 0.15, tint(c, 0.84));
        break;
      case "cadre": g.rect(5, 5, 200, 2, c); g.rect(5, 290, 200, 2, c); g.rect(5, 5, 2, 287, c); g.rect(203, 5, 2, 287, c); break;
      case "double": box(6, 6, 198, 285, c, 0.9); box(8.4, 8.4, 193.2, 280.2, c, 0.25); break;
      case "angle":
        if (first) g.tri(210, 0, 150, 0, 210, 42, c);
        else g.tri(210, 0, 180, 0, 210, 21, c);
        g.tri(0, 297, 0, 272, 40, 297, c);
        break;
      case "coins":
        [[7, 7, 1, 1], [203, 7, -1, 1], [7, 290, 1, -1], [203, 290, -1, -1]].forEach(([x = 0, yy = 0, dx = 1, dy = 1]) => {
          g.rect(dx > 0 ? x : x - 18, dy > 0 ? yy : yy - 1.4, 18, 1.4, c);
          g.rect(dx > 0 ? x : x - 1.4, dy > 0 ? yy : yy - 18, 1.4, 18, c);
        });
        break;
      case "filets":
        g.rect(L, 8, W, 0.9, c); g.rect(L, 9.8, W, 0.25, c);
        g.rect(L, 287.2, W, 0.25, c); g.rect(L, 288.2, W, 0.9, c);
        break;
      case "ruban": g.rect(0, 0, 210, 5, c); g.rect(0, 5, 210, 1, tint(c, 0.6)); g.rect(0, 292, 210, 5, c); break;
      case "basbande": g.rect(0, 286, 210, 11, c); break;
      case "bulles":
        g.alpha(0.16); g.circ(198, 8, 36, c);
        g.alpha(0.12); g.circ(160, -6, 22, c);
        g.alpha(0.12); g.circ(10, 294, 28, c);
        g.alpha(1);
        break;
      case "mosaic": {
        const a = [[0.95, 0.55, 0.25], [0.55, 0.95, 0.4], [0.25, 0.4, 0.8], [0.6, 0.2, 0.3], [0.2, 0.35, 0.12]];
        a.forEach((col, i) => col.forEach((v, j) => { g.alpha(v); g.rect(210 - 8 * (i + 1), 8 * j, 7.4, 7.4, c); }));
        g.alpha(1);
        break;
      }
      default: break;
    }
    if (back && logo && logo.w && logo.h) {
      let w = +S.wmSize || 130;
      let h = (w * logo.h) / logo.w;
      if (h > 250) { h = 250; w = (h * logo.w) / logo.h; }
      g.alpha((+S.wmOp || 10) / 100); g.img((L + R) / 2 - w / 2 + (+S.wmX || 0), 165 - h / 2 + (+S.wmY || 0), w, h); g.alpha(1);
    }
    const foot = lines(S.footer).join(" · ");
    if (foot) T(split(foot, W - 30, 8)[0] ?? "", CX, footY, { s: 8, c: footCol, al: "c" });
    if (foot || pageNo > 1) T("Page " + pageNo, R, footY, { s: 8, c: footCol, al: "r" });
  };
  const room = (need: number) => {
    if (y + need <= BOT) return false;
    g.page(); deco(); y = TOPC;
    return true;
  };

  /* ---------- En-têtes ---------- */
  const companyLeft = (y0: number, maxW: number, align: "l" | "c" | "r" = "l") => {
    const { w, h } = lg(Math.min(+S.size || 22, 24), 40);
    const gap = h ? w + 4 : 0;
    const tw = maxW - gap;
    const ns = fit(coName, 15, tw, { b: true });
    const rest = coRest.flatMap((t0) => split(t0, tw, 9));
    const full = gap + Math.max(width(coName, ns, { b: true }), ...rest.map((t0) => width(t0, 9)));
    const x0 = align === "c" ? CX - full / 2 : align === "r" ? R - full : L;
    if (h) g.img(x0, y0, w, h);
    let yy = y0 + 6;
    T(coName, x0 + gap, yy, { s: ns, b: true, c: D });
    rest.forEach((l) => { yy += 4.4; T(l, x0 + gap, yy, { s: 9, c: MUT }); });
    coShown = true;
    return Math.max(yy, y0 + h);
  };

  const headers: Record<Tpl["header"], () => number> = {
    pro: () => 0,
    plain: () => {
      const { h } = lg();
      let y0 = TOP;
      if (h) y0 = companyLeft(y0, W * 0.75, pos) + 8;
      const big = tpl.titleSize ?? 22;
      const ty = y0 + big * 0.36 + 1;
      const center = !!tpl.center;
      const under = tpl.meta === "under";
      const maxW = center || under || tpl.meta === "pills" ? W : W - 48;
      const ts = fit(title, big, maxW, { b: true, ...(tpl.titleItalic ? { i: true } : {}) });
      T(title, center ? CX : L, ty, { s: ts, b: true, c: tpl.titleInk ? INK : c, al: center ? "c" : "l", ...(tpl.titleItalic ? { i: true } : {}) });
      let yy = ty;
      if (tpl.rule === "short") { g.rect(L, ty + 3, 18, 1.6, c); yy = ty + 4; }
      if (center) { yy += 6.5; T(metas.join("   ·   "), CX, yy, { s: 10, c: MUT, al: "c" }); }
      else if (tpl.meta === "pills") {
        yy += tpl.rule === "short" ? 5 : 4;
        let px = L;
        metas.forEach((m) => {
          const pw = width(m, 9) + 8;
          rr(px, yy, pw, 7, 3.5, tint(c, 0.85));
          T(m, px + 4, yy + 4.9, { s: 9, c: D });
          px += pw + 3;
        });
        yy += 5;
      } else if (under) metas.forEach((m) => { yy += 5; T(m, L, yy + (tpl.rule === "short" ? 2 : 1), { s: 10, c: MUT }); });
      else metas.forEach((m, i) => T(m, R, ty - (metas.length - 1) * 4.6 + i * 4.6, { s: 10, c: "#374151", al: "r" }));
      if (under) yy += 2;
      if (tpl.rule === "line") { g.rect(L, yy + 4, W, 0.6, c); yy += 4; }
      return yy + 10;
    },
    band: () => {
      const { h } = lg();
      const H = 30;
      const bg = tpl.band === "dark" ? D : tpl.band === "tint" ? tint(c, 0.86) : c;
      const fg = tpl.band === "tint" ? c : WHITE;
      const fg2 = tpl.band === "tint" ? "#374151" : WHITE;
      g.rect(0, 0, 210, H, bg);
      let extra = 0;
      if (tpl.slant) { g.tri(0, H - 0.2, 210, H - 0.2, 0, H + 16, bg); extra = 16; }
      if (tpl.stripe === "accent") { g.rect(0, H, 210, 1.8, c); extra = 2; }
      if (tpl.stripe === "hazard") {
        const a = tpl.band === "dark" ? c : D;
        const b = tpl.band === "dark" ? D : WHITE;
        g.rect(0, H, 210, 5, a);
        for (let x = -5; x < 210; x += 10) { g.tri(x, H + 5, x + 5, H, x + 5, H + 5, b); g.tri(x + 5, H, x + 10, H, x + 5, H + 5, b); }
        extra = 5;
      }
      const tx = L;
      const maxW = R - 46 - tx;
      const ts = fit(title, 24, Math.max(30, maxW), { b: true });
      T(title, tx, H / 2 + ts * 0.13, { s: ts, b: true, c: fg });
      metas.forEach((m, i) => T(m, R, H / 2 - (metas.length - 1) * 2.3 + 1.3 + i * 4.6, { s: 10, c: fg2, al: "r" }));
      if (h) return companyLeft(H + extra + 7, W * 0.75, pos) + 9;
      return H + extra + 10;
    },
    split: () => {
      let yl = TOP;
      let yr = TOP;
      yl = companyLeft(yl, W * 0.54);
      const ts = fit(title, 26, W * 0.42, { b: true });
      yr += ts * 0.36 + 1;
      T(title, R, yr, { s: ts, b: true, c, al: "r" });
      metas.forEach((m) => { yr += 5; T(m, R, yr + 1, { s: 10, c: "#374151", al: "r" }); });
      let yy = Math.max(yl, yr + 1) + 5;
      if (tpl.rule === "line") { g.rect(L, yy, W, 0.6, c); yy += 1; }
      return yy + 7;
    },
    center: () => {
      const { h } = lg();
      let yy = TOP;
      if (h) yy = companyLeft(yy, W * 0.75, S.pos ? pos : "c") + 6;
      if (tpl.co && !h) {
        yy += 6;
        T(coName, CX, yy, { s: fit(coName, 15, W, { b: true }), b: true, c: D, al: "c" });
        if (coRest.length) split(coRest.join("  ·  "), W * 0.86, 9).forEach((l) => { yy += 4.4; T(l, CX, yy, { s: 9, c: MUT, al: "c" }); });
        coShown = true;
        yy += 4;
      }
      const ts = fit(title, 22, W - 40, { b: true });
      yy += 9;
      T(title, CX, yy, { s: ts, b: true, c, al: "c" });
      const tw = width(title, ts, { b: true });
      const side = W / 2 - tw / 2 - 6;
      if (side > 6) { g.rect(L, yy - 2.6, side, 0.4, c); g.rect(R - side, yy - 2.6, side, 0.4, c); }
      yy += 6.5;
      T(metas.join("   ·   "), CX, yy, { s: 10, c: MUT, al: "c" });
      return yy + 10;
    },
    block: () => {
      const bw = 74;
      const bx = R - bw;
      const bh = Math.max(40, 24 + metas.length * 5 + 6);
      g.rect(bx, 0, bw, bh, c);
      T(title, bx + 6, 19, { s: fit(title, 22, bw - 12, { b: true }), b: true, c: WHITE });
      g.rect(bx + 6, 22, 14, 0.8, WHITE);
      metas.forEach((m, i) => T(m, bx + 6, 29 + i * 5, { s: 10, c: WHITE }));
      let yl = TOP;
      yl = companyLeft(yl, bx - L - 8);
      return Math.max(yl, bh) + 11;
    },
    side: () => {
      const x = tpl.sideRight ? 156 : 8;
      const w0 = 46;
      let ys = 14;
      const { w, h } = lg(14, 14);
      const nx = h ? x + w + 3 : x;
      const nw = x + w0 - nx;
      if (h) g.rect(x - 1, ys - 1, w + 2, h + 2, WHITE), g.img(x, ys, w, h);
      let yn = ys + 5;
      split(coName, nw, 11, { b: true }).forEach((l) => { T(l, nx, yn, { s: 11, b: true, c: WHITE }); yn += 4.8; });
      ys = Math.max(yn, ys + h + 2) + 2;
      coRest.forEach((t) => split(t, w0, 8.5).forEach((l) => { T(l, x, ys, { s: 8.5, c: WHITE }); ys += 4.1; }));
      ys += 9;
      T("CLIENT", x, ys, { s: 8, b: true, c: WHITE });
      g.rect(x, ys + 1.8, w0, 0.3, WHITE);
      ys += 7.5;
      clientL.forEach((t, i) => split(t, w0, 9.5, { b: i === 0 }).forEach((l) => { T(l, x, ys, { s: 9.5, b: i === 0, c: WHITE }); ys += 4.6; }));
      coShown = clShown = true;
      const ts = fit(title, 28, W, { b: true });
      let yy = TOP + 12;
      T(title, L, yy, { s: ts, b: true, c: tpl.sideDark ? D : c });
      g.rect(L, yy + 3, 18, 1.4, c);
      yy += 5;
      metas.forEach((m) => { yy += 5; T(m, L, yy, { s: 10, c: MUT }); });
      return yy + 10;
    },
    hero: () => {
      const H = 62;
      g.rect(0, 0, 210, H, c);
      g.alpha(0.13); g.circ(188, 8, 42, WHITE); g.circ(206, H, 26, WHITE); g.alpha(1);
      const { w, h } = lg(Math.min(+S.size || 22, 24), 50);
      let x = L;
      if (h) { rr(L - 2, 8, w + 4, h + 4, 2, WHITE); g.img(L, 10, w, h); x = L + w + 7; }
      const maxW = R - 52 - x;
      T(coName, x, 16, { s: fit(coName, 13, maxW, { b: true }), b: true, c: WHITE });
      split(coRest.join("  ·  "), maxW, 8.5).slice(0, 4).forEach((l, i) => T(l, x, 21 + i * 4, { s: 8.5, c: WHITE }));
      metas.forEach((m, i) => T(m, R, 16 + i * 4.8, { s: 10, c: WHITE, al: "r" }));
      T(title, L, H - 8, { s: fit(title, 44, W, { b: true }), b: true, c: WHITE });
      coShown = true;
      return H + 12;
    },
    letter: () => {
      let yl = TOP;
      const top = TOP;
      yl = companyLeft(yl, W * 0.5);
      const ax = L + W * 0.58;
      let yc = Math.max(top + 22, 44);
      const y0 = yc - 4;
      T("À L’ATTENTION DE", ax, yc, { s: 7.5, b: true, c });
      yc += 6;
      clientL.forEach((t0, i) => split(t0, R - ax, 10.5, { b: i === 0 }).forEach((l) => { T(l, ax, yc, { s: 10.5, b: i === 0, c: INK }); yc += 4.8; }));
      g.rect(ax - 4, y0, 1, yc - y0 - 1, c);
      clShown = true;
      let yy = Math.max(yl, yc) + 12;
      const head = title + " N° " + S.num;
      T(head, L, yy, { s: fit(head, 17, W * 0.6, { b: true }), b: true, c });
      T([date ? "Le " + date : "", S.valid ? "Validité : " + S.valid : ""].filter(Boolean).join("   ·   "), R, yy, { s: 10, c: "#374151", al: "r" });
      yy += 3;
      g.rect(L, yy, W, 0.5, INK);
      return yy + 9;
    },
    duo: () => {
      const mid = 122;
      const { w, h } = lg(Math.min(+S.size || 22, 20), 36);
      const x = h ? L + w + 7 : L;
      const rest = coRest.flatMap((t0) => split(t0, mid - x - 6, 8.5));
      const H = Math.max(46, 21 + rest.length * 4 + 5, 30 + metas.length * 5);
      g.rect(0, 0, mid, H, D);
      g.rect(mid, 0, 210 - mid, H, c);
      if (h) { rr(L - 2, 8, w + 4, h + 4, 2, WHITE); g.img(L, 10, w, h); }
      T(coName, x, 16, { s: fit(coName, 13, mid - x - 6, { b: true }), b: true, c: WHITE });
      rest.forEach((l, i) => T(l, x, 21 + i * 4, { s: 8.5, c: WHITE }));
      T(title, mid + 8, 19, { s: fit(title, 24, R - mid - 8, { b: true }), b: true, c: WHITE });
      g.rect(mid + 8, 22, 14, 0.8, WHITE);
      metas.forEach((m, i) => T(m, mid + 8, 29 + i * 5, { s: 10, c: WHITE }));
      coShown = true;
      return H + 12;
    },
    badge: () => {
      g.alpha(0.22); g.circ(124, 2, 15, c); g.alpha(1);
      g.circ(174, 20, 44, c);
      T(title, 172, 22, { s: fit(title, 24, 62, { b: true }), b: true, c: WHITE, al: "c" });
      g.rect(165, 25, 14, 0.8, WHITE);
      metas.forEach((m, i) => T(split(m, 66, 9.5)[0] ?? "", 172, 32 + i * 4.8, { s: 9.5, c: WHITE, al: "c" }));
      let yl = TOP;
      yl = companyLeft(yl, 104);
      return Math.max(yl, 64) + 11;
    },
    tag: () => {
      const bw = 74;
      const bx = R - bw;
      let yl = TOP;
      yl = companyLeft(yl, bx - L - 8);
      let yy = TOP;
      g.rect(bx, yy, bw + 0.25, 11, c);
      T(title, bx + bw / 2, yy + 7.6, { s: fit(title, 15, bw - 6, { b: true }), b: true, c: WHITE, al: "c" });
      yy += 11;
      const rows: [string, string][] = [["N°", S.num], ["Date", date]];
      if (S.valid) rows.push(["Validité", S.valid]);
      rows.forEach(([k, v]) => {
        box(bx, yy, bw, 7, GRID);
        g.rect(bx + 24, yy, 0.25, 7, GRID);
        T(k, bx + 3, yy + 4.8, { s: 9, b: true, c: MUT });
        T(split(v, bw - 28, 9.5)[0] ?? "", bx + 27, yy + 4.8, { s: 9.5, c: INK });
        yy += 7;
      });
      return Math.max(yl, yy) + 11;
    },
    mono: () => {
      const { h } = lg();
      let yy = TOP + 4;
      if (h) yy = companyLeft(yy, W * 0.75, pos) + 8;
      dash(L, yy, W, INK);
      yy += 8;
      T(title + "  N° " + S.num, L, yy, { s: fit(title + "  N° " + S.num, 15, W - 40, { b: true }), b: true, c: INK });
      T(date, R, yy, { s: 10, c: INK, al: "r" });
      yy += 4;
      dash(L, yy, W, INK);
      if (S.valid) { yy += 6; T("Validité : " + S.valid, L, yy, { s: 9, c: MUT }); }
      return yy + 10;
    },
  };

  /* ---------- Émetteur et client ---------- */
  const parties = () => {
    if (clShown) return;
    type B = { t: string; l: string[]; plain?: boolean } | null;
    const blocks: [B, B] = coShown
      ? [S.objet ? { t: "OBJET", l: [S.objet], plain: true } : null, { t: "CLIENT", l: clientL }]
      : [{ t: "ÉMETTEUR", l: [...fromL, ...lines(S.contact)] }, { t: "CLIENT", l: clientL }];
    const st = tpl.parties ?? "cols";
    const sty = (i: number) => (st === "right" ? (i ? "tint" : "cols") : st);
    const gap = st === "strip" ? 0 : 6;
    const cw = (W - gap) / 2;
    const padOf = (k: string) => (k === "cols" ? 0 : k === "boxes" ? 3 : 4);
    const headOf = (k: string) => (k === "boxes" || k === "dark" ? 11.5 : k === "cols" || k === "bar" ? 5 : 11);
    const wrapped = blocks.map((b, i) =>
      b ? b.l.flatMap((t0, j) => split(t0, cw - padOf(sty(i)) * 2, 10, { b: j === 0 && !b.plain }).map((l) => ({ l, b: j === 0 && !b.plain }))) : [],
    );
    const hh = Math.max(...wrapped.map((a, i) => headOf(sty(i)) + Math.max(1, a.length) * 4.6 + (sty(i) === "cols" || sty(i) === "bar" ? 0 : 2)));
    if (st === "strip") {
      g.rect(L, y, W, hh, tint(c, 0.9)); g.rect(L, y, W, 0.8, c);
      if (blocks[0]) g.rect(L + cw, y + 4, 0.25, hh - 8, c);
    }
    blocks.forEach((b, i) => {
      if (!b) return;
      const k = sty(i);
      const pad = padOf(k);
      const x = L + i * (cw + gap);
      let ink = INK;
      if (k === "boxes") { box(x, y, cw, hh, HAIR); g.rect(x, y, cw + 0.25, 6.5, c); T(b.t, x + pad, y + 4.6, { s: 8.5, b: true, c: WHITE }); }
      else if (k === "dark") { g.rect(x, y, cw, hh, D); g.rect(x, y, cw, 1.2, c); T(b.t, x + pad, y + 6.6, { s: 8.5, b: true, c: tint(c, 0.5) }); ink = WHITE; }
      else if (k === "round") { rr(x, y, cw, hh, 3, c); rr(x + 0.5, y + 0.5, cw - 1, hh - 1, 2.5, tpl.paper ?? WHITE); T(b.t, x + pad, y + 6, { s: 8.5, b: true, c }); }
      else if (k === "tint") { g.rect(x, y, cw, hh, tint(c, 0.9)); T(b.t, x + pad, y + 6, { s: 8.5, b: true, c }); }
      else if (k === "strip") T(b.t, x + pad, y + 6.4, { s: 8.5, b: true, c });
      else if (k === "bar") { g.rect(x, y - 3, 1, hh + 1, c); T(b.t, x + pad, y, { s: 8.5, b: true, c }); }
      else T(b.t, x, y, { s: 8.5, b: true, c });
      (wrapped[i] ?? []).forEach((ln, j) => T(ln.l, x + pad, y + headOf(k) + j * 4.6, { s: 10, b: ln.b, c: ink }));
    });
    y += hh + (st === "cols" || st === "bar" ? 4 : 7);
  };
  const objet = () => {
    if (!S.objet || (coShown && !clShown)) return;
    const lw = width("Objet : ", 10, { b: true });
    T("Objet : ", L, y, { s: 10, b: true, c });
    split(S.objet, W - lw, 10).forEach((l) => { T(l, L + lw, y, { s: 10, c: INK }); y += 4.6; });
    y += 3;
  };

  /* ---------- Tableau ---------- */
  const pro = tpl.header === "pro";
  const thead = tpl.thead ?? (pro ? "dark" : "fill");
  const tbody = tpl.tbody ?? (pro ? "grid" : "rows");
  const tfs = pro ? 11 : fs;
  const lh = pro ? 4.6 : fs * 0.47;
  const flex = S.cols.map((k) => (k[1] === "t" ? (pro ? 2.3 : 2.6) : 1));
  const sum = flex.reduce((a, b) => a + b, 0) || 1;
  const gut = tpl.num && !pro ? 9 : 0;
  const cw = flex.map((w) => (w / sum) * (W - gut));
  const cpad = tbody === "grid" || tbody === "cols" || tbody === "cards" ? 2 : 1.5;
  const upper = pro || !!tpl.upper || thead === "caps";
  const isAmt = (i: number) => !!tpl.amtCol && S.cols[i]?.[1] === "a";
  const headVals = () => S.cols.map((k) => (tpl.solid && k[1] === "a" && k[0] === "Total" ? "Prix total" : k[0])).map((v) => (upper ? v.toUpperCase() : v));
  let rowIdx = 0;
  const line = (vals: string[], head: boolean, next = "") => {
    const hs = pro && head ? 10 : tfs;
    // Titre de partie (« 1. … » sans montant) : écrit en gras sur fond clair.
    const section = !head && (/^\d{1,2}\. /.test(vals[0] ?? "") || (next.startsWith("• ") && !(vals[0] ?? "").startsWith("• "))) && vals.slice(1).every((v) => !v);
    // Un titre occupe toute la largeur : une seule case, sans traits entre les colonnes.
    const cells = section
      ? [split(vals[0] ?? "", W - cpad * 2, hs, { b: true })]
      : vals.map((v, i) => split(tpl.solid && !i ? v.replace(/^• /, "") : v, (cw[i] ?? 20) - cpad * 2, hs, { b: head || isAmt(i) }));
    const rh = Math.max(1, ...cells.map((a) => a.length)) * lh + (pro ? 2.6 : 3.6) + (head && !pro ? 0.8 : 0);
    room(rh + (head ? 12 : 0)); // les titres du tableau ne sont pas répétés sur les pages suivantes
    let fg = pro ? D : INK;
    if (head) {
      if (thead === "fill") { g.rect(L, y, W, rh, c); fg = WHITE; }
      else if (thead === "dark") { g.rect(L, y, W, rh, D); fg = WHITE; }
      else if (thead === "tint") { g.rect(L, y, W, rh, tint(c, 0.84)); fg = c; if (tbody === "grid") box(L, y, W, rh, GRID); }
      else if (thead === "underline") { g.rect(L, y + rh - 0.7, W, 0.7, c); fg = INK; }
      else if (thead === "pill") { rr(L, y, W, rh, rh / 2, c); fg = WHITE; }
      else if (thead === "caps") { g.rect(L, y, W, 0.3, INK); g.rect(L, y + rh - 0.3, W, 0.3, INK); fg = MUT; }
      else if (thead === "box") { box(L, y, W, rh, INK, 0.5); fg = INK; }
      else { dash(L, y, W, INK); dash(L, y + rh, W, INK); }
    } else {
      if (tbody === "rows") g.rect(L, y + rh, W, 0.2, HAIR);
      else if (tbody === "zebra" && rowIdx % 2 === 1) g.rect(L, y, W, rh, tint(c, 0.93));
      else if (tbody === "cards") rr(L, y + 0.6, W, rh - 1.2, 1.6, tint(c, 0.92));
      else if (tbody === "dots") for (let a = L; a < R; a += 1.6) g.rect(a, y + rh, 0.6, 0.25, GRID);
      if (section) g.rect(L, y, W, rh, tpl.solid ? c : tint(c, 0.84));
      else rowIdx++;
    }
    if (gut && !section) {
      if (!head && tbody === "grid") box(L, y, gut, rh, GRID);
      T(head ? "N°" : String(rowIdx).padStart(2, "0"), L + gut / 2, y + lh + 0.9 + (head ? 0.3 : 0), { s: hs, b: true, c: head ? fg : c, al: "c" });
    }
    if (section) {
      if (tbody === "grid") box(L, y, W, rh, pro ? D : GRID);
      (cells[0] ?? []).forEach((t, j) => T(t, L + W / 2, y + lh + (pro ? 0.4 : 0.9) + j * lh, { s: hs, b: true, c: tpl.solid ? WHITE : fg, al: "c" }));
      y += rh;
      return;
    }
    let x = L + gut;
    cells.forEach((a, i) => {
      const w = cw[i] ?? 20;
      const amt = !head && isAmt(i);
      if (amt) g.rect(x, y, w, rh, tint(c, 0.86));
      if (!head && tbody === "grid") box(x, y, w, rh, pro ? D : GRID);
      if (tbody === "cols" && (i > 0 || gut)) g.rect(x, y, 0.2, rh, GRID);
      const text = S.cols[i]?.[1] === "t";
      const mid = pro && (head || !text);
      a.forEach((t, j) =>
        T(t, mid ? x + w / 2 : text ? x + cpad : x + w - cpad, y + lh + (pro ? 0.4 : 0.9) + (head && !pro ? 0.3 : 0) + j * lh, {
          s: hs, b: head || amt || section, c: amt ? c : fg, al: mid ? "c" : text ? "l" : "r",
        }),
      );
      x += w;
    });
    y += rh;
  };
  const table = () => {
    line(headVals(), true);
    S.rows.forEach((r, k) => line(S.cols.map((_, i) => cellText(S.cols, r, i)), false, S.rows[k + 1]?.[0]));
    if (tbody === "plain" || tbody === "zebra" || tbody === "cols") g.rect(L, y, W, 0.4, c);
  };

  /* ---------- Totaux ---------- */
  const t = totals(S);
  const cur = S.cur;
  const sums = () => {
    if (!t.st && !S.cols.some((k) => k[1] === "a")) return;
    const items: [string, number][] = [];
    if (t.rem) items.push([/f/i.test(S.disc) ? "Remise" : "Remise " + S.disc + " %", -t.rem]);
    if (t.tx) items.push(["Taxe " + S.tax + " %", t.tx]);
    if (t.lab) items.push(["Main d’œuvre", t.lab]);
    if (items.length) items.unshift(["Sous-total", t.st]);
    const bw = Math.min(88, W * 0.62);
    const bx = tpl.totalsLeft ? L : R - bw;
    const re = bx + bw;
    const amt = (v: number) => money(v) + " " + cur;
    const st = tpl.totals ?? "bar";
    const list = (x0: number, x1: number) =>
      items.forEach(([k, v]) => { y += 6; T(k, x0, y, { s: 10, c: "#374151" }); T(amt(v), x1, y, { s: 10, c: "#374151", al: "r" }); });
    if (st === "grid") {
      room(items.length * 7.5 + 12);
      y += 3;
      items.forEach(([k, v]) => {
        box(bx, y, bw, 7.5, GRID); g.rect(bx + bw * 0.48, y, 0.25, 7.5, GRID);
        T(k, bx + 3, y + 5.1, { s: 9.5, b: true, c: INK }); T(amt(v), re - 3, y + 5.1, { s: 9.5, c: INK, al: "r" });
        y += 7.5;
      });
      g.rect(bx, y, bw + 0.25, 10, c);
      T("TOTAL", bx + 3, y + 6.7, { s: 11, b: true, c: WHITE }); T(amt(t.total), re - 3, y + 6.7, { s: 12, b: true, c: WHITE, al: "r" });
      y += 10;
    } else if (st === "box") {
      const H = items.length * 6 + 15;
      room(H + 4);
      y += 4;
      g.rect(bx, y, bw, H, tint(c, 0.9)); g.rect(bx, y, 1.2, H, c);
      let yy = y + 2;
      items.forEach(([k, v]) => { yy += 6; T(k, bx + 5, yy, { s: 10, c: "#374151" }); T(amt(v), re - 4, yy, { s: 10, c: "#374151", al: "r" }); });
      if (items.length) g.rect(bx + 5, yy + 2.6, bw - 9, 0.3, c);
      yy += items.length ? 9.5 : 7.5;
      T("TOTAL", bx + 5, yy, { s: 11, b: true, c }); T(amt(t.total), re - 4, yy, { s: 13, b: true, c, al: "r" });
      y += H;
    } else if (st === "line") {
      room(items.length * 6 + 18);
      y += 3;
      list(bx, re);
      y += 3.5;
      g.rect(bx, y, bw, 0.5, INK);
      y += 8;
      T("TOTAL", bx, y, { s: 11, b: true, c: INK }); T(amt(t.total), re, y, { s: 14, b: true, c, al: "r" });
      y += 2;
    } else if (st === "wide") {
      room(items.length * 6 + 22);
      y += 3;
      list(R - bw + 4, R - 4);
      y += 4;
      g.rect(L, y, W, 13, c); g.rect(L, y, 3, 13, D);
      T("TOTAL À PAYER", L + 8, y + 8.4, { s: 11, b: true, c: WHITE });
      T(amt(t.total), R - 4, y + 8.9, { s: 15, b: true, c: WHITE, al: "r" });
      y += 13;
    } else if (st === "cards") {
      const n = items.length;
      const unit = n ? (W - 2 * n) / (n + 1.6) : 0;
      const tw = n ? unit * 1.6 : 70;
      room(24);
      y += 5;
      let x = L;
      items.forEach(([k, v]) => {
        rr(x, y, unit, 17, 2, tint(c, 0.9));
        T(split(k, unit - 6, 8)[0] ?? "", x + 3, y + 6, { s: 8, c: MUT });
        T(amt(v), x + 3, y + 12.6, { s: fit(amt(v), 10, unit - 6, { b: true }, 6), b: true, c: INK });
        x += unit + 2;
      });
      x = R - tw;
      rr(x, y, tw, 17, 2, c);
      T("TOTAL", x + 4, y + 6, { s: 8, b: true, c: WHITE });
      T(amt(t.total), x + 4, y + 13, { s: fit(amt(t.total), 14, tw - 8, { b: true }, 7), b: true, c: WHITE });
      y += 17;
    } else if (st === "big") {
      room(items.length * 6 + 28);
      y += 3;
      list(bx, re);
      y += 4;
      g.rect(bx, y, bw, 0.8, c);
      y += 6.5;
      T("TOTAL À PAYER", re, y, { s: 8, b: true, c: MUT, al: "r" });
      y += 10;
      T(amt(t.total), re, y, { s: fit(amt(t.total), 24, bw, { b: true }), b: true, c, al: "r" });
      y += 2;
    } else if (st === "stamp") {
      const r = 19;
      const H = Math.max(2 * r + 5, items.length * 6 + 8);
      room(H + 4);
      y += 4;
      const cx = R - r - 2;
      const cy = y + H / 2;
      g.alpha(0.25); g.circ(cx, cy, r + 2.2, c); g.alpha(1);
      g.circ(cx, cy, r, c);
      T("TOTAL", cx, cy - 5, { s: 9, b: true, c: WHITE, al: "c" });
      T(money(t.total), cx, cy + 2, { s: fit(money(t.total), 14, 2 * r - 5, { b: true }, 7), b: true, c: WHITE, al: "c" });
      T(cur, cx, cy + 7.5, { s: 9, c: WHITE, al: "c" });
      const ix = cx - r - 8;
      const y0 = y;
      y = cy - items.length * 3 - 2;
      list(ix - 62, ix);
      y = y0 + H;
    } else {
      room(items.length * 6 + 18);
      y += 3;
      list(bx + 4, re - 3);
      y += 4;
      g.rect(bx, y, bw, 10, st === "darkbar" ? D : c);
      T("TOTAL", bx + 4, y + 6.6, { s: 11, b: true, c: WHITE }); T(amt(t.total), re - 3, y + 6.6, { s: 12, b: true, c: WHITE, al: "r" });
      y += 10;
    }
    y += 4;
  };

  /* Modèle professionnel d'origine : en-tête, trois cadres, grille complète */
  const proHead = () => {
    // Logo à côté du nom de l'entreprise (« Centre » : entre le nom et les contacts).
    const { w, h } = lg(Math.min(+S.size || 22, 24), 40);
    const side = S.pos && S.pos !== "f" ? pos : "l";
    const x = h && side === "l" ? L + w + 4 : L;
    const xr = h && side === "r" ? R - w - 4 : R;
    if (h) g.img(side === "l" ? L : side === "r" ? R - w : CX - w / 2, 37 - h - (24 - h) / 2, w, h);
    const nameW = h ? (side === "c" ? CX - w / 2 - 4 - L : W * 0.62 - w - 4) : W * 0.62;
    T(coName, x, 20, { s: fit(coName, 24, nameW, { b: true }), b: true, c });
    fromL.slice(1, 4).forEach((t0, k) => T(t0, x, 26 + k * 4, { s: 9, c: D }));
    lines(S.contact).slice(0, 4).forEach((t0, k) => T(t0, xr, 22 + k * 4, { s: 9, c: tpl.solid && t0.includes("@") ? c : D, al: "r" }));
    g.rect(L, 39, W, 0.6, c);
    g.rect(L, 41, 66, 26, D); box(80, 41, 54, 26, c); box(134, 41, 62, 26, c);
    T(title, 17, 50, { s: fit(title, 18, 60, { b: true }), b: true, c: WHITE });
    T("Objet :", 17, 57, { s: 11, b: true, c });
    split(S.objet, 46, 8, { b: true }).slice(0, 3).forEach((x, i) => T(x, 32, 57 + i * 3.6, { s: 8, b: true, c: WHITE }));
    const mid = ["N° : " + S.num, "Date : " + S.date.split("-").reverse().join(" / ")];
    if (S.valid) mid.push("Validité : " + S.valid);
    mid.forEach((x, i) => T(split(x, 50, 10)[0] ?? "", 107, 54.5 - (mid.length - 1) * 2.5 + i * 5, { al: "c", c: D }));
    ([["Client : ", lines(S.to)[0] ?? ""], ["Tél : ", S.tel], ["Lieu : ", S.lieu]] as const).forEach(([k, v], i) =>
      T(k + v, 137, 48 + i * 7, { s: fit(k + v, 10, 58, { b: true }, 6), b: true, c: D }),
    );
    coShown = clShown = true;
    return 69;
  };
  const proSums = () => {
    const short = cur === "FCFA" ? "F" : cur;
    const f = (v: number) => (v ? money(v) + " " + short : "");
    const rows: [string, string][] = [[tpl.solid && !(t.lab || t.rem || t.tx) ? "TOTAL GÉNÉRAL" : "PRIX TOTAL", f(t.st)]];
    if (t.rem) rows.push(["REMISE", f(-t.rem)]);
    if (t.tx) rows.push(["TAXE", f(t.tx)]);
    if (t.lab) rows.push(["MAIN D’ŒUVRE", f(t.lab)]);
    if (t.st && (t.lab || t.rem || t.tx)) rows.push(["TOTAL GÉNÉRAL", f(t.total)]);
    room(rows.length * 11);
    const vw = Math.max(cw[cw.length - 1] ?? 30, 44);
    const lx = R - vw;
    rows.forEach(([k, v], i) => {
      const last = i === rows.length - 1 && rows.length > 1;
      if (last) g.rect(lx - 70, y, 70 + vw, 11, tint(c, 0.86));
      box(lx - 70, y, 70, 11, D); box(lx, y, vw, 11, D);
      const dark = tpl.solid && i === rows.length - 1;
      if (dark) g.rect(lx - 70, y, 70, 11, D);
      T(k, lx - 2, y + 7.5, { s: 13, b: true, al: "r", c: dark ? WHITE : D });
      T(v, lx + vw / 2, y + 7.5, { s: fit(v, 13, vw - 3, { b: true }), b: true, al: "c", c: D });
      y += 11;
    });
    y += 5;
  };

  /* ---------- Bas du devis ---------- */
  const tail = () => {
    const ink = pro ? D : INK;
    if (S.words && t.total > 0) {
      const sentence = "Arrêté le présent " + title.toLowerCase() + " à la somme de : " + amountWords(t.total, cur) + ".";
      const ls = split(sentence, W, 9.5, { i: true });
      room(ls.length * 4.6 + 4);
      y += 3;
      ls.forEach((l) => { T(l, L, y, { s: 9.5, i: true, c: ink }); y += 4.6; });
      y += 2;
    }
    if (S.notes.trim()) {
      room(14);
      y += 3;
      T("CONDITIONS ET NOTES", L, y, { s: 8, b: true, c });
      y += 5;
      split(S.notes, W, 9).forEach((l) => { room(5); T(l, L, y, { s: 9, c: ink }); y += 4.4; });
    }
    if (S.sign) {
      /* S'il reste peu de place, un bloc moins haut évite une page presque vide. */
      const sh = y + 36 <= BOT || y + 27 > BOT ? 27 : 18;
      room(sh + 9);
      y += 5;
      const bw = (W - 8) / 2;
      // « Automatique » : le style change d'un modèle à l'autre.
      const kinds = ["lignes", "titres", "cachet", "bandeau", "cadres"];
      const seed = [...tpl.id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
      const kind = kinds.includes(S.sigStyle) ? S.sigStyle : kinds[seed % kinds.length];
      const who = ["Signature de l’entreprise", "Bon pour accord — date et signature du client"];
      who.forEach((label, i) => {
        const x = L + i * (bw + 8);
        const mid = x + bw / 2;
        const head = i ? "LE CLIENT" : "LE PRESTATAIRE";
        const hint = i ? "Bon pour accord, date et signature" : "Signature et cachet";
        if (kind === "lignes") {
          g.rect(x + 6, y + sh - 6, bw - 12, 0.35, INK);
          T(hint, mid, y + sh - 2, { s: 8.5, c: MUT, al: "c" });
          T(head, mid, y + 4, { s: 9, b: true, c, al: "c" });
        } else if (kind === "titres") {
          T(head, x, y + 4, { s: 11, b: true, c: INK });
          g.rect(x, y + 5.8, 32, 0.8, c);
          T(hint, x, y + 11, { s: 8.5, i: true, c: MUT });
        } else if (kind === "cachet" && !i) {
          T(head, x, y + 4, { s: 9, b: true, c });
          T("Signature", x, y + 9, { s: 8.5, c: MUT });
          const r = sh / 2 - 1;
          g.circ(x + bw - r - 4, y + r + 1, r, tint(c, 0.6));
          g.circ(x + bw - r - 4, y + r + 1, r - 0.5, WHITE);
          T("Cachet", x + bw - r - 4, y + r + 2, { s: 8, c: MUT, al: "c" });
        } else if (kind === "cachet") {
          T(head, x, y + 4, { s: 9, b: true, c });
          T(hint, x, y + 9, { s: 8.5, c: MUT });
          dash(x, y + sh - 3, bw, MUT);
        } else if (kind === "bandeau") {
          g.rect(x, y, bw, 7, c);
          T(head, mid, y + 4.9, { s: 9, b: true, c: WHITE, al: "c" });
          g.rect(x, y + 7, bw, sh - 7, tint(c, 0.93));
          T(hint, mid, y + sh - 2.5, { s: 8, c: MUT, al: "c" });
        } else {
          box(x, y, bw, sh, GRID);
          split(label, bw - 6, 8.5, { b: true }).forEach((l, j) => T(l, x + 3, y + 5 + j * 4, { s: 8.5, b: true, c: MUT }));
        }
      });
      y += sh + 3;
    }
  };

  g.page();
  deco();
  y = pro ? proHead() : headers[tpl.header]();
  if (!pro) { parties(); objet(); }
  table();
  if (pro) proSums(); else sums();
  tail();
}
