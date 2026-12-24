import type { Font, Gfx, TextOpts } from "./types";

const PT = 0.3528;
const AL = { l: "left", c: "center", r: "right" } as const;
const PDF_FONT: Record<Font, string> = { sans: "helvetica", serif: "times", mono: "courier" };
const CSS_FONT: Record<Font, string> = {
  sans: "Helvetica,Arial,sans-serif",
  serif: '"Times New Roman",Times,serif',
  mono: '"Courier New",Courier,monospace',
};
const style = (o: TextOpts) => (o.b ? (o.i ? "bolditalic" : "bold") : o.i ? "italic" : "normal");

/* Type minimal de jsPDF : seules les méthodes utilisées ici. */
export interface PdfDoc {
  setFont(name: string, style: string): unknown;
  setFontSize(s: number): unknown;
  splitTextToSize(t: string, w: number): string[];
  getTextWidth(t: string): number;
  addPage(): unknown;
  setFillColor(c: string): unknown;
  setTextColor(c: string): unknown;
  rect(x: number, y: number, w: number, h: number, s: string): unknown;
  triangle(a: number, b: number, c: number, d: number, e: number, f: number, s: string): unknown;
  circle(x: number, y: number, r: number, s: string): unknown;
  setGState(s: unknown): unknown;
  GState: new (o: { opacity: number }) => unknown;
  addImage(d: string, f: string, x: number, y: number, w: number, h: number): unknown;
  text(t: string, x: number, y: number, o: { align: "left" | "center" | "right" }): unknown;
  save(name: string): unknown;
}
export type PdfCtor = new (o: { unit: "mm"; format: "a4" }) => PdfDoc;

export interface Meter {
  split(t: string, w: number, s: number, o?: TextOpts): string[];
  width(t: string, s: number, o?: TextOpts): number;
}

/** Même découpage des lignes à l'écran et dans le PDF : on mesure avec les polices du PDF. */
export function createMeter(Pdf: PdfCtor): Meter {
  const m = new Pdf({ unit: "mm", format: "a4" });
  const set = (s: number, o: TextOpts) => {
    m.setFont(PDF_FONT[o.f ?? "sans"], style(o));
    m.setFontSize(s);
  };
  return {
    split(t, w, s, o = {}) {
      if (!t) return [];
      set(s, o);
      return m.splitTextToSize(String(t), Math.max(w, 6));
    },
    width(t, s, o = {}) {
      set(s, o);
      return m.getTextWidth(String(t));
    },
  };
}

/** Dessin sur des canvas. `nextCanvas` fournit la page suivante, ou null pour arrêter (vignette). */
export function canvasGfx(nextCanvas: () => HTMLCanvasElement | null, meter: Meter, logo: HTMLImageElement | null, scale: number): Gfx {
  let x: CanvasRenderingContext2D | null = null;
  return {
    page() {
      const cv = nextCanvas();
      x = null;
      if (!cv) return;
      cv.width = Math.round(210 * scale);
      cv.height = Math.round(297 * scale);
      x = cv.getContext("2d");
      if (!x) return;
      x.setTransform(scale, 0, 0, scale, 0, 0);
      x.globalAlpha = 1;
      x.fillStyle = "#fff";
      x.fillRect(0, 0, 210, 297);
    },
    rect(a, b, w, h, c) {
      if (!x) return;
      x.fillStyle = c;
      x.fillRect(a, b, w, h);
    },
    tri(a, b, c, d, e, f, col) {
      if (!x) return;
      x.fillStyle = col;
      x.beginPath();
      x.moveTo(a, b);
      x.lineTo(c, d);
      x.lineTo(e, f);
      x.fill();
    },
    circ(a, b, r, c) {
      if (!x) return;
      x.fillStyle = c;
      x.beginPath();
      x.arc(a, b, r, 0, Math.PI * 2);
      x.fill();
    },
    alpha(v) {
      if (x) x.globalAlpha = v;
    },
    img(a, b, w, h) {
      if (x && logo) x.drawImage(logo, a, b, w, h);
    },
    text(t, a, b, o = {}) {
      if (!x) return;
      x.font = (o.i ? "italic " : "") + (o.b ? "bold " : "") + (o.s ?? 10) * PT + "px " + CSS_FONT[o.f ?? "sans"];
      x.fillStyle = o.c ?? "#111";
      x.textAlign = AL[o.al ?? "l"];
      x.fillText(String(t), a, b);
    },
    split: meter.split,
    width: meter.width,
  };
}

/** Dessin dans un document PDF. */
export function pdfGfx(d: PdfDoc, meter: Meter, logoData: string): Gfx {
  let first = true;
  return {
    page() {
      if (!first) d.addPage();
      first = false;
    },
    rect(a, b, w, h, c) {
      d.setFillColor(c);
      d.rect(a, b, w, h, "F");
    },
    tri(a, b, c, e, f, h, col) {
      d.setFillColor(col);
      d.triangle(a, b, c, e, f, h, "F");
    },
    circ(a, b, r, c) {
      d.setFillColor(c);
      d.circle(a, b, r, "F");
    },
    alpha(v) {
      d.setGState(new d.GState({ opacity: v }));
    },
    img(a, b, w, h) {
      if (logoData) d.addImage(logoData, "PNG", a, b, w, h);
    },
    text(t, a, b, o = {}) {
      d.setFont(PDF_FONT[o.f ?? "sans"], style(o));
      d.setFontSize(o.s ?? 10);
      d.setTextColor(o.c ?? "#111111");
      d.text(String(t), a, b, { align: AL[o.al ?? "l"] });
    },
    split: meter.split,
    width: meter.width,
  };
}

declare global {
  interface Window {
    jspdf?: { jsPDF: PdfCtor };
  }
}

let pdfLib: Promise<PdfCtor> | null = null;

/** Charge jsPDF (fichier /vendor/jspdf.umd.min.js, le même que l'éditeur de texte) dans le navigateur. */
export function loadPdfLib(): Promise<PdfCtor> {
  pdfLib ??= new Promise<PdfCtor>((resolve, reject) => {
    if (window.jspdf) return resolve(window.jspdf.jsPDF);
    const s = document.createElement("script");
    s.src = "/vendor/jspdf.umd.min.js";
    s.onload = () => (window.jspdf ? resolve(window.jspdf.jsPDF) : reject(new Error("jsPDF indisponible")));
    s.onerror = () => {
      pdfLib = null;
      reject(new Error("jsPDF introuvable"));
    };
    document.head.appendChild(s);
  });
  return pdfLib;
}
