export type ColType = "t" | "n" | "a";
export type Col = [string, ColType];
export type Font = "sans" | "serif" | "mono";

export interface DevisState {
  model: string;
  color: string;
  logo: string;
  cols: Col[];
  rows: string[][];
  contact: string;
  objet: string;
  tel: string;
  lieu: string;
  labor: string;
  title: string;
  num: string;
  date: string;
  from: string;
  to: string;
  cur: string;
  disc: string;
  tax: string;
  notes: string;
  pos: string;
  size: string;
  wmSize: string;
  wmOp: string;
  wmX: string;
  wmY: string;
  valid: string;
  footer: string;
  sign: boolean;
  sigStyle: string;
  words: boolean;
}

export const DEFAULT_STATE: DevisState = {
  model: "pro",
  color: "#ea6a12",
  logo: "",
  cols: [
    ["Désignation", "t"],
    ["Qté", "n"],
    ["Prix unitaire", "n"],
    ["Total", "a"],
  ],
  rows: [["", "1", "", ""]],
  contact: "",
  objet: "",
  tel: "",
  lieu: "",
  labor: "",
  title: "DEVIS",
  num: "001",
  date: "",
  from: "",
  to: "",
  cur: "FCFA",
  disc: "",
  tax: "",
  notes: "",
  pos: "",
  size: "22",
  wmSize: "130",
  wmOp: "10",
  wmX: "0",
  wmY: "0",
  valid: "",
  footer: "",
  sign: false,
  sigStyle: "auto",
  words: false,
};

export interface TextOpts {
  s?: number;
  b?: boolean;
  i?: boolean;
  c?: string;
  al?: "l" | "c" | "r";
  f?: Font;
}

/** Surface de dessin en millimètres, commune à l'aperçu et au PDF. */
export interface Gfx {
  page(): void;
  rect(x: number, y: number, w: number, h: number, c: string): void;
  tri(a: number, b: number, c: number, d: number, e: number, f: number, col: string): void;
  circ(x: number, y: number, r: number, c: string): void;
  alpha(v: number): void;
  img(x: number, y: number, w: number, h: number): void;
  text(t: string, x: number, y: number, o?: TextOpts): void;
  split(t: string, w: number, s: number, o?: TextOpts): string[];
  width(t: string, s: number, o?: TextOpts): number;
}

export interface LogoSize {
  w: number;
  h: number;
}
