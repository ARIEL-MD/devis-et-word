import type { Font } from "./types";

export type Category = "Classique" | "Moderne" | "Élégant" | "Minimal" | "Créatif" | "Chantier";
export const CATEGORIES: Category[] = ["Classique", "Moderne", "Élégant", "Minimal", "Créatif", "Chantier"];

export interface Tpl {
  id: string;
  name: string;
  cat: Category;
  /** Couleur propre au modèle : celle de sa vignette, appliquée quand on le choisit. */
  color: string;
  header: "pro" | "plain" | "band" | "split" | "center" | "block" | "side" | "tag" | "mono" | "hero" | "letter" | "duo" | "badge";
  parties?: "cols" | "bar" | "boxes" | "tint" | "strip" | "dark" | "round" | "right";
  thead?: "fill" | "dark" | "tint" | "underline" | "dash" | "pill" | "caps" | "box";
  tbody?: "rows" | "grid" | "zebra" | "plain" | "cards" | "dots" | "cols";
  totals?: "bar" | "darkbar" | "grid" | "line" | "box" | "wide" | "cards" | "big" | "stamp";
  deco?:
    | "colonne" | "droite" | "cadre" | "double" | "angle" | "coins" | "filets"
    | "basbande" | "side" | "bulles" | "mosaic" | "ruban" | "lisere"
    | "vague" | "socle" | "barres" | "arc" | "rayures" | "demi" | "points" | "grille";
  font?: Font;
  /** Couleur sombre secondaire (en-têtes foncés, grilles). */
  dark?: string;
  /** Teinte du papier. */
  paper?: string;
  watermark?: boolean;
  /** Titres sur bandeau plein et « TOTAL GÉNÉRAL » foncé. */
  solid?: boolean;
  logo?: "l" | "c" | "r";
  center?: boolean;
  meta?: "right" | "under" | "pills";
  rule?: "line" | "short";
  titleSize?: number;
  titleInk?: boolean;
  titleItalic?: boolean;
  band?: "color" | "dark" | "tint";
  slant?: boolean;
  stripe?: "accent" | "hazard";
  /** L'en-tête centré affiche aussi l'entreprise. */
  co?: boolean;
  dense?: boolean;
  sideDark?: boolean;
  sideRight?: boolean;
  /** Colonne de numéros de ligne. */
  num?: boolean;
  /** Colonne des montants mise en avant. */
  amtCol?: boolean;
  totalsLeft?: boolean;
  upper?: boolean;
}

const NAVY = "#0f2a47";
const NOIR = "#111827";

export const TEMPLATES: Tpl[] = [
  // Classique
  { id: "pro", name: "Professionnel", cat: "Classique", color: "#ea6a12", header: "pro", watermark: true },
  { id: "saymond", name: "Saymond", cat: "Classique", color: "#f46a10", header: "pro", watermark: true, solid: true },
  { id: "classique", name: "Classique", cat: "Classique", color: "#1e3a8a", header: "split", rule: "line", parties: "boxes", thead: "fill", tbody: "grid", totals: "grid" },
  { id: "cadre", name: "Cadre", cat: "Classique", color: "#0f766e", header: "plain", center: true, logo: "c", deco: "cadre" },
  { id: "administratif", name: "Administratif", cat: "Classique", color: "#374151", header: "tag", parties: "boxes", thead: "tint", tbody: "grid", totals: "grid", num: true, upper: true },
  { id: "entete", name: "En-tête centré", cat: "Classique", color: "#9f1239", header: "center", co: true, logo: "c", parties: "strip", thead: "caps", tbody: "rows", totals: "wide" },
  { id: "officiel", name: "Officiel", cat: "Classique", color: "#1f2937", header: "split", deco: "double", parties: "cols", thead: "dark", tbody: "cols", totals: "darkbar" },
  { id: "filigrane", name: "Filigrane", cat: "Classique", color: "#0369a1", header: "letter", watermark: true, thead: "underline", tbody: "dots", totals: "big" },
  { id: "courrier", name: "Courrier", cat: "Classique", color: "#7c2d12", header: "letter", font: "serif", thead: "box", tbody: "cols", totals: "grid" },
  { id: "notaire", name: "Étude", cat: "Classique", color: "#14532d", header: "center", co: true, logo: "c", font: "serif", deco: "cadre", paper: "#fbfaf5", parties: "round", thead: "caps", tbody: "dots", totals: "line" },
  // Moderne
  { id: "bande", name: "Bandeau", cat: "Moderne", color: "#2563eb", header: "band", band: "color" },
  { id: "colonne", name: "Colonne", cat: "Moderne", color: "#7c3aed", header: "plain", deco: "colonne" },
  { id: "affiche", name: "Affiche", cat: "Moderne", color: "#dc2626", header: "hero", parties: "cols", thead: "underline", tbody: "rows", totals: "big" },
  { id: "duo", name: "Duo", cat: "Moderne", color: "#0891b2", dark: "#164e63", header: "duo", parties: "tint", thead: "dark", tbody: "zebra", totals: "darkbar" },
  { id: "pastille", name: "Pastille", cat: "Moderne", color: "#c026d3", header: "badge", parties: "bar", thead: "pill", tbody: "rows", totals: "stamp" },
  { id: "bloc", name: "Bloc", cat: "Moderne", color: "#0d9488", header: "block", parties: "round", thead: "pill", tbody: "cards", totals: "cards" },
  { id: "nuit", name: "Nuit", cat: "Moderne", color: "#6366f1", dark: "#0f172a", header: "band", band: "dark", stripe: "accent", parties: "dark", thead: "dark", tbody: "zebra", totals: "wide", amtCol: true },
  { id: "lateral", name: "Latéral", cat: "Moderne", color: "#0f766e", header: "side", deco: "side", thead: "underline", tbody: "rows", totals: "line" },
  { id: "lateral-sombre", name: "Latéral sombre", cat: "Moderne", color: "#e11d48", dark: NOIR, header: "side", deco: "side", sideDark: true, sideRight: true, thead: "fill", tbody: "zebra", totals: "bar", totalsLeft: true },
  { id: "ruban", name: "Ruban", cat: "Moderne", color: "#4f46e5", header: "plain", meta: "pills", titleInk: true, titleSize: 26, deco: "ruban", parties: "strip", thead: "fill", tbody: "zebra", totals: "bar" },
  { id: "cartes", name: "Cartes", cat: "Moderne", color: "#db2777", header: "split", parties: "tint", thead: "tint", tbody: "cards", totals: "cards" },
  { id: "lisere", name: "Liseré", cat: "Moderne", color: "#16a34a", dark: "#052e16", header: "plain", deco: "lisere", rule: "short", titleInk: true, titleSize: 26, parties: "cols", thead: "dark", tbody: "rows", totals: "darkbar", num: true },
  { id: "pied", name: "Pied coloré", cat: "Moderne", color: "#ea580c", header: "tag", deco: "basbande", parties: "bar", thead: "fill", tbody: "rows", totals: "box" },
  { id: "socle", name: "Socle", cat: "Moderne", color: "#65a30d", dark: "#1a2e05", header: "split", deco: "socle", parties: "right", thead: "box", tbody: "cols", totals: "wide" },
  // Élégant
  { id: "centre", name: "Centré", cat: "Élégant", color: "#b45309", header: "plain", center: true, logo: "c" },
  { id: "prestige", name: "Prestige", cat: "Élégant", color: "#a16207", header: "center", co: true, logo: "c", font: "serif", deco: "filets", paper: "#fdfaf3", parties: "cols", thead: "underline", tbody: "dots", totals: "line" },
  { id: "signature", name: "Signature", cat: "Élégant", color: "#9d174d", header: "plain", font: "serif", titleItalic: true, titleSize: 30, rule: "line", parties: "bar", thead: "underline", tbody: "rows", totals: "big" },
  { id: "ivoire", name: "Ivoire", cat: "Élégant", color: "#78350f", header: "center", logo: "c", font: "serif", deco: "double", paper: "#fbf7ee", parties: "round", thead: "tint", tbody: "rows", totals: "box" },
  { id: "galerie", name: "Galerie", cat: "Élégant", color: NOIR, header: "plain", font: "serif", titleInk: true, titleSize: 36, meta: "under", logo: "r", parties: "cols", thead: "caps", tbody: "plain", totals: "big" },
  { id: "elegance", name: "Élégance", cat: "Élégant", color: "#5b21b6", header: "band", band: "tint", font: "serif", parties: "tint", thead: "tint", tbody: "rows", totals: "box" },
  { id: "cabinet", name: "Cabinet", cat: "Élégant", color: "#b8860b", dark: NAVY, header: "duo", font: "serif", parties: "dark", thead: "dark", tbody: "rows", totals: "darkbar" },
  { id: "maison", name: "Maison", cat: "Élégant", color: "#14532d", header: "hero", font: "serif", parties: "cols", thead: "caps", tbody: "dots", totals: "line" },
  { id: "fairepart", name: "Faire-part", cat: "Élégant", color: "#be123c", header: "plain", center: true, logo: "c", font: "serif", titleItalic: true, titleSize: 28, deco: "coins", paper: "#fdf6f2", parties: "cols", thead: "caps", tbody: "dots", totals: "stamp" },
  // Minimal
  { id: "epure", name: "Épuré", cat: "Minimal", color: "#334155", header: "plain", rule: "line", logo: "r" },
  { id: "minimal", name: "Minimal", cat: "Minimal", color: NOIR, header: "plain", rule: "short", titleInk: true, titleSize: 28, parties: "cols", thead: "underline", tbody: "plain", totals: "line" },
  { id: "lignes", name: "Lignes", cat: "Minimal", color: "#0e7490", header: "plain", deco: "filets", parties: "bar", thead: "underline", tbody: "dots", totals: "line", totalsLeft: true },
  { id: "suisse", name: "Suisse", cat: "Minimal", color: "#dc2626", header: "plain", titleInk: true, titleSize: 36, meta: "under", parties: "cols", thead: "underline", tbody: "plain", totals: "line", num: true },
  { id: "machine", name: "Machine à écrire", cat: "Minimal", color: "#1f2937", header: "mono", font: "mono", parties: "cols", thead: "dash", tbody: "plain", totals: "line" },
  { id: "compact", name: "Compact", cat: "Minimal", color: "#1d4ed8", header: "plain", rule: "line", dense: true, parties: "cols", thead: "fill", tbody: "rows", totals: "bar" },
  { id: "etiquettes", name: "Étiquettes", cat: "Minimal", color: "#059669", header: "plain", meta: "pills", titleInk: true, titleSize: 30, parties: "round", thead: "pill", tbody: "rows", totals: "line" },
  { id: "traitfin", name: "Trait fin", cat: "Minimal", color: "#475569", header: "letter", thead: "box", tbody: "cols", totals: "box" },
  // Créatif
  { id: "angle", name: "Angles", cat: "Créatif", color: "#ea580c", header: "plain", deco: "angle", meta: "under" },
  { id: "diagonale", name: "Diagonale", cat: "Créatif", color: "#7c3aed", header: "band", band: "color", slant: true, parties: "cols", thead: "fill", tbody: "zebra", totals: "bar", amtCol: true },
  { id: "bulles", name: "Bulles", cat: "Créatif", color: "#ec4899", header: "plain", deco: "bulles", meta: "under", titleSize: 26, parties: "tint", thead: "pill", tbody: "cards", totals: "stamp" },
  { id: "coins", name: "Coins", cat: "Créatif", color: "#0284c7", header: "plain", center: true, logo: "c", deco: "coins", parties: "cols", thead: "underline", tbody: "rows", totals: "line" },
  { id: "mosaique", name: "Mosaïque", cat: "Créatif", color: "#10b981", header: "plain", deco: "mosaic", meta: "under", parties: "bar", thead: "fill", tbody: "zebra", totals: "bar" },
  { id: "pastel", name: "Pastel", cat: "Créatif", color: "#d9468f", header: "band", band: "tint", parties: "round", thead: "tint", tbody: "cards", totals: "cards" },
  { id: "marge", name: "Marge droite", cat: "Créatif", color: "#d97706", header: "plain", deco: "droite", rule: "short", parties: "bar", thead: "fill", tbody: "rows", totals: "bar", totalsLeft: true },
  { id: "vague", name: "Vague", cat: "Créatif", color: "#0284c7", header: "plain", meta: "under", titleSize: 28, deco: "vague", parties: "round", thead: "pill", tbody: "rows", totals: "box" },
  { id: "soleil", name: "Soleil", cat: "Créatif", color: "#f97316", header: "plain", meta: "under", titleInk: true, titleSize: 30, deco: "arc", parties: "bar", thead: "underline", tbody: "dots", totals: "big" },
  { id: "rayures", name: "Rayures", cat: "Créatif", color: "#8b5cf6", header: "plain", meta: "under", titleSize: 26, deco: "rayures", parties: "tint", thead: "dark", tbody: "zebra", totals: "darkbar" },
  { id: "degrade", name: "Dégradé", cat: "Créatif", color: "#0d9488", header: "split", deco: "barres", parties: "strip", thead: "fill", tbody: "rows", totals: "wide" },
  { id: "pointilles", name: "Pointillés", cat: "Créatif", color: "#e11d48", header: "plain", meta: "pills", titleSize: 28, deco: "points", parties: "cols", thead: "caps", tbody: "cards", totals: "cards" },
  { id: "origami", name: "Origami", cat: "Créatif", color: "#0891b2", header: "split", deco: "demi", parties: "right", thead: "fill", tbody: "rows", totals: "stamp" },
  // Chantier
  { id: "chantier", name: "Chantier", cat: "Chantier", color: "#d97706", dark: NOIR, header: "band", band: "dark", stripe: "hazard", parties: "dark", thead: "dark", tbody: "grid", totals: "grid" },
  { id: "technique", name: "Technique", cat: "Chantier", color: "#0f766e", header: "tag", font: "mono", parties: "boxes", thead: "dark", tbody: "grid", totals: "grid", num: true },
  { id: "artisan", name: "Artisan", cat: "Chantier", color: "#b45309", header: "block", watermark: true, parties: "boxes", thead: "fill", tbody: "grid", totals: "bar" },
  { id: "metre", name: "Métré", cat: "Chantier", color: "#1d4ed8", header: "split", rule: "line", dense: true, parties: "boxes", thead: "tint", tbody: "grid", totals: "grid", num: true, amtCol: true },
  { id: "atelier", name: "Atelier", cat: "Chantier", color: "#dc2626", dark: NOIR, header: "band", band: "color", stripe: "hazard", parties: "bar", thead: "fill", tbody: "zebra", totals: "darkbar" },
  { id: "plan", name: "Plan", cat: "Chantier", color: "#2563eb", header: "tag", font: "mono", deco: "grille", parties: "cols", thead: "box", tbody: "cols", totals: "grid", upper: true },
  { id: "grosoeuvre", name: "Gros œuvre", cat: "Chantier", color: "#ea580c", dark: "#1c1917", header: "duo", parties: "boxes", thead: "dark", tbody: "grid", totals: "wide", num: true },
  { id: "fiche", name: "Fiche travaux", cat: "Chantier", color: "#15803d", header: "letter", dense: true, thead: "fill", tbody: "grid", totals: "grid", num: true },
  { id: "panneau", name: "Panneau", cat: "Chantier", color: "#a16207", dark: NOIR, header: "hero", parties: "boxes", thead: "dark", tbody: "zebra", totals: "wide", amtCol: true },

  // Collection complémentaire : mises en page originales pour atteindre 100 modèles.
  // Entreprise & facturation
  { id: "corporate-or", name: "Corporate Or", cat: "Classique", color: "#b68a35", dark: "#17263c", header: "duo", parties: "cols", thead: "dark", tbody: "zebra", totals: "darkbar", deco: "double", num: true },
  { id: "bureau", name: "Bureau", cat: "Classique", color: "#334155", header: "letter", parties: "strip", thead: "box", tbody: "cols", totals: "line", rule: "line" },
  { id: "facture-pro", name: "Facture Pro", cat: "Classique", color: "#075985", dark: "#0c2438", header: "tag", parties: "boxes", thead: "dark", tbody: "grid", totals: "wide", num: true },
  { id: "gestion", name: "Gestion", cat: "Classique", color: "#475569", header: "split", parties: "right", thead: "caps", tbody: "rows", totals: "box", meta: "under" },
  { id: "institution", name: "Institution", cat: "Classique", color: "#166534", dark: "#123524", header: "center", co: true, font: "serif", parties: "cols", thead: "dark", tbody: "grid", totals: "grid", deco: "filets" },
  { id: "ardoise", name: "Ardoise", cat: "Classique", color: "#64748b", dark: "#263445", header: "band", band: "dark", parties: "dark", thead: "dark", tbody: "zebra", totals: "darkbar" },
  { id: "facture-ligne", name: "Facture Ligne", cat: "Minimal", color: "#0f172a", header: "plain", parties: "cols", thead: "underline", tbody: "plain", totals: "line", num: true, titleSize: 34, titleInk: true },
  { id: "essentiel", name: "Essentiel", cat: "Minimal", color: "#64748b", header: "plain", parties: "bar", thead: "box", tbody: "rows", totals: "wide", dense: true },
  { id: "grille-fine", name: "Grille fine", cat: "Minimal", color: "#0e7490", header: "letter", parties: "cols", thead: "tint", tbody: "grid", totals: "grid", num: true },
  { id: "noir-blanc", name: "Noir & Blanc", cat: "Minimal", color: "#18181b", dark: "#27272a", header: "mono", font: "mono", parties: "cols", thead: "dark", tbody: "plain", totals: "box", upper: true },
  // Styles élégants et premium
  { id: "champagne", name: "Champagne", cat: "Élégant", color: "#c3a36b", dark: "#39352f", header: "center", co: true, font: "serif", paper: "#fffdf8", deco: "double", parties: "round", thead: "underline", tbody: "rows", totals: "line" },
  { id: "noir-or", name: "Noir & Or", cat: "Élégant", color: "#b99752", dark: "#202020", header: "duo", font: "serif", parties: "dark", thead: "dark", tbody: "zebra", totals: "darkbar", deco: "socle" },
  { id: "lin", name: "Lin", cat: "Élégant", color: "#9a8064", dark: "#51483e", header: "plain", font: "serif", paper: "#faf7f0", parties: "tint", thead: "caps", tbody: "dots", totals: "box", deco: "cadre" },
  { id: "emeraude", name: "Émeraude", cat: "Élégant", color: "#047857", dark: "#064e3b", header: "band", band: "tint", font: "serif", parties: "cols", thead: "dark", tbody: "rows", totals: "wide" },
  { id: "bordeaux", name: "Bordeaux", cat: "Élégant", color: "#7f1d35", dark: "#3f1726", header: "split", font: "serif", deco: "filets", parties: "round", thead: "tint", tbody: "zebra", totals: "stamp" },
  { id: "ivoire-or", name: "Ivoire & Or", cat: "Élégant", color: "#a88950", dark: "#292929", header: "letter", font: "serif", paper: "#fffdf7", parties: "cols", thead: "underline", tbody: "plain", totals: "big", logo: "r" },
  // Moderne, géométrique et coloré
  { id: "bleu-orange", name: "Bleu & Orange", cat: "Moderne", color: "#f07824", dark: "#102b49", header: "duo", parties: "tint", thead: "dark", tbody: "zebra", totals: "bar", deco: "barres" },
  { id: "turquoise", name: "Turquoise", cat: "Moderne", color: "#0891b2", dark: "#164e63", header: "block", parties: "round", thead: "fill", tbody: "cards", totals: "cards", deco: "coins" },
  { id: "corail", name: "Corail", cat: "Moderne", color: "#f05b55", dark: "#7f1d1d", header: "hero", parties: "bar", thead: "fill", tbody: "zebra", totals: "big", deco: "angle" },
  { id: "indigo", name: "Indigo", cat: "Moderne", color: "#4338ca", dark: "#1e1b4b", header: "side", sideDark: true, parties: "dark", thead: "dark", tbody: "rows", totals: "darkbar", sideRight: true },
  { id: "menthe", name: "Menthe", cat: "Moderne", color: "#10b981", dark: "#064e3b", header: "band", band: "tint", parties: "strip", thead: "tint", tbody: "cards", totals: "box" },
  { id: "graphite", name: "Graphite", cat: "Moderne", color: "#52525b", dark: "#18181b", header: "tag", parties: "cols", thead: "dark", tbody: "grid", totals: "wide", deco: "lisere" },
  { id: "lagon", name: "Lagon", cat: "Moderne", color: "#0e7490", dark: "#164e63", header: "split", parties: "tint", thead: "fill", tbody: "zebra", totals: "stamp", deco: "vague" },
  { id: "safran", name: "Safran", cat: "Moderne", color: "#d97706", dark: "#78350f", header: "badge", parties: "bar", thead: "pill", tbody: "rows", totals: "bar", deco: "arc" },
  { id: "prisme", name: "Prisme", cat: "Créatif", color: "#7c3aed", dark: "#312e81", header: "duo", slant: true, parties: "tint", thead: "dark", tbody: "cards", totals: "stamp", deco: "mosaic" },
  { id: "confetti", name: "Confetti", cat: "Créatif", color: "#db2777", dark: "#831843", header: "plain", deco: "bulles", parties: "round", thead: "pill", tbody: "zebra", totals: "cards" },
  { id: "dynamique", name: "Dynamique", cat: "Créatif", color: "#ea580c", dark: "#7c2d12", header: "hero", deco: "angle", parties: "strip", thead: "fill", tbody: "rows", totals: "wide", amtCol: true },
  { id: "pixel", name: "Pixel", cat: "Créatif", color: "#2563eb", dark: "#172554", header: "block", deco: "grille", parties: "boxes", thead: "dark", tbody: "grid", totals: "grid", font: "mono" },
  { id: "lavande", name: "Lavande", cat: "Créatif", color: "#8b5cf6", dark: "#4c1d95", header: "band", band: "tint", parties: "round", thead: "tint", tbody: "cards", totals: "stamp", deco: "points" },
  { id: "terracotta", name: "Terracotta", cat: "Créatif", color: "#c26445", dark: "#542b22", header: "plain", deco: "demi", parties: "tint", thead: "caps", tbody: "dots", totals: "box", font: "serif" },
  // Devis métiers, travaux et prestations
  { id: "btp-premium", name: "BTP Premium", cat: "Chantier", color: "#e2a52b", dark: "#17202b", header: "band", band: "dark", stripe: "hazard", parties: "dark", thead: "dark", tbody: "grid", totals: "wide", num: true },
  { id: "electricien", name: "Électricien", cat: "Chantier", color: "#eab308", dark: "#292524", header: "tag", parties: "boxes", thead: "dark", tbody: "grid", totals: "box", deco: "rayures", num: true },
  { id: "plomberie", name: "Plomberie", cat: "Chantier", color: "#0284c7", dark: "#0c4a6e", header: "split", parties: "boxes", thead: "fill", tbody: "grid", totals: "grid", num: true },
  { id: "menuiserie", name: "Menuiserie", cat: "Chantier", color: "#92400e", dark: "#422006", header: "letter", font: "serif", parties: "cols", thead: "dark", tbody: "grid", totals: "wide", deco: "socle" },
  { id: "renovation", name: "Rénovation", cat: "Chantier", color: "#64748b", dark: "#1e293b", header: "duo", parties: "boxes", thead: "dark", tbody: "zebra", totals: "darkbar", num: true, amtCol: true },
  { id: "artisanat", name: "Artisanat", cat: "Chantier", color: "#15803d", dark: "#14532d", header: "block", parties: "round", thead: "fill", tbody: "grid", totals: "bar", watermark: true },
  { id: "metrage", name: "Métrage détaillé", cat: "Chantier", color: "#1d4ed8", dark: "#172554", header: "mono", font: "mono", parties: "boxes", thead: "dark", tbody: "grid", totals: "grid", num: true, dense: true },
  { id: "intervention", name: "Intervention", cat: "Chantier", color: "#0f766e", dark: "#134e4a", header: "tag", parties: "strip", thead: "tint", tbody: "rows", totals: "wide", deco: "lisere" },
];



/**
 * Bibliothèque étendue de compositions graphiques.
 * Chaque entrée varie la structure de l'en-tête, des blocs client/fournisseur,
 * du tableau, des totaux, des ornements, de la typographie et des métadonnées.
 * Les couleurs ne servent qu'à compléter les compositions, jamais à compter
 * comme un nouveau modèle à elles seules.
 */
const EXTRA_HEADERS: Tpl["header"][] = [
  "plain", "band", "split", "center", "block", "side", "tag",
  "mono", "hero", "letter", "duo", "badge", "pro",
];
const EXTRA_PARTIES: NonNullable<Tpl["parties"]>[] = [
  "cols", "bar", "boxes", "tint", "strip", "dark", "round", "right",
];
const EXTRA_HEADS: NonNullable<Tpl["thead"]>[] = [
  "fill", "dark", "tint", "underline", "dash", "pill", "caps", "box",
];
const EXTRA_BODIES: NonNullable<Tpl["tbody"]>[] = [
  "rows", "grid", "zebra", "plain", "cards", "dots", "cols",
];
const EXTRA_TOTALS: NonNullable<Tpl["totals"]>[] = [
  "bar", "darkbar", "grid", "line", "box", "wide", "cards", "big", "stamp",
];
// Mêmes listes et même algorithme que la version HTML de référence.
const EXTRA_DECOS: NonNullable<Tpl["deco"]>[] = [
  "colonne", "droite", "cadre", "double", "angle", "coins", "filets",
  "basbande", "side", "bulles", "mosaic", "ruban", "lisere", "vague",
  "socle", "barres", "arc", "rayures", "demi", "points", "grille",
];
const EXTRA_FONTS: ("sans" | "serif" | "mono")[] = ["sans", "serif", "mono"];
const EXTRA_COLORS = [
  "#17365D", "#2457C5", "#F07824", "#176B45", "#059669", "#8B2332",
  "#B08D45", "#C5A46D", "#52525B", "#713B75", "#0891B2", "#334155",
];
const EXTRA_DARKS = [
  "#0B1F36", "#142B62", "#542B16", "#103D2B", "#064E3B", "#43151F",
  "#242424", "#514536", "#202027", "#35203D", "#164E63", "#17263C",
];
const EXTRA_PAPERS = ["#FFFFFF", "#FFFEFC", "#FFFDF8", "#FBFAF5"];
const EXTRA_CATEGORIES: Category[] = [
  "Classique", "Moderne", "Élégant", "Minimal", "Créatif", "Chantier",
];

const EXTRA_TEMPLATES: Tpl[] = [];
const EXTRA_LAYOUT_KEYS = new Set<string>();
const layoutKey = (t: Tpl) =>
  [
    t.header, t.parties ?? "-", t.thead ?? "-", t.tbody ?? "-", t.totals ?? "-",
    t.deco ?? "-", t.font ?? "sans", t.meta ?? "-", t.rule ?? "-",
    t.center ? 1 : 0, t.co ? 1 : 0, t.slant ? 1 : 0, t.stripe ?? "-",
    t.sideRight ? 1 : 0, t.sideDark ? 1 : 0, t.num ? 1 : 0,
    t.amtCol ? 1 : 0, t.totalsLeft ? 1 : 0, t.upper ? 1 : 0,
  ].join("|");
for (const base of TEMPLATES) EXTRA_LAYOUT_KEYS.add(layoutKey(base));

// Tirage déterministe par hachage : même entrée = même modèle, à chaque chargement.
const hashPick = <T,>(arr: readonly T[], e: number, salt: number): T => {
  let h = Math.imul(e + 1, 2654435761) ^ Math.imul(salt, 40503);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return arr[((h ^ (h >>> 13)) >>> 0) % arr.length] as T;
};

const EXTRA_TARGET = 1100;
let candidate = 0;
while (EXTRA_TEMPLATES.length < EXTRA_TARGET) {
  const e = candidate++;
  const header = EXTRA_HEADERS[e % EXTRA_HEADERS.length]!;
  let deco = EXTRA_DECOS[(e * 5 + Math.floor(e / EXTRA_HEADERS.length)) % EXTRA_DECOS.length];
  // Comme dans la version HTML : « side » n'est gardé que pour l'en-tête « side ».
  if (deco === "side" && header !== "side") deco = undefined;
  const parties = hashPick(EXTRA_PARTIES, e, 1);
  const thead = hashPick(EXTRA_HEADS, e, 2);
  const tbody = hashPick(EXTRA_BODIES, e, 3);
  const totals = hashPick(EXTRA_TOTALS, e, 4);
  const font = hashPick(EXTRA_FONTS, e, 5);
  const meta = hashPick(["right", "under", "pills", undefined] as const, e, 6);
  const rule = hashPick(["line", "short", undefined] as const, e, 7);
  const idx = EXTRA_TEMPLATES.length;
  const colorIndex = idx % EXTRA_COLORS.length;
  const tpl: Tpl = {
    id: `composition-originale-${String(idx + 1).padStart(4, "0")}`,
    name: `Composition ${String(idx + 1).padStart(4, "0")}`,
    cat: EXTRA_CATEGORIES[idx % EXTRA_CATEGORIES.length]!,
    color: EXTRA_COLORS[colorIndex]!,
    dark: EXTRA_DARKS[colorIndex]!,
    paper: idx % 7 === 0 ? EXTRA_PAPERS[Math.floor(idx / 7) % EXTRA_PAPERS.length] : undefined,
    header, parties, thead, tbody, totals, deco, font, meta, rule,
    band: (["color", "dark", "tint"] as const)[idx % 3],
    logo: (["l", "c", "r"] as const)[Math.floor(idx / 3) % 3],
    center: e % 2 === 0,
    co: header === "center" && idx % 2 === 0,
    slant: idx % 5 === 0,
    stripe: idx % 4 === 0 ? "accent" : idx % 4 === 1 ? "hazard" : undefined,
    sideRight: idx % 2 === 0,
    sideDark: idx % 3 === 0,
    dense: idx % 6 === 0,
    watermark: idx % 9 === 0,
    num: idx % 2 === 0,
    amtCol: idx % 3 === 0,
    totalsLeft: idx % 5 === 0,
    upper: idx % 7 === 0,
    titleSize: [22, 24, 26, 28, 30, 32, 34][idx % 7],
    titleInk: idx % 2 === 1,
    titleItalic: font === "serif" && idx % 3 === 0,
  };
  const key = layoutKey(tpl);
  if (EXTRA_LAYOUT_KEYS.has(key)) continue;
  EXTRA_LAYOUT_KEYS.add(key);
  EXTRA_TEMPLATES.push(tpl);
}
TEMPLATES.push(...EXTRA_TEMPLATES);

export const templateById = (id: string): Tpl => TEMPLATES.find((t) => t.id === id) ?? (TEMPLATES[0] as Tpl);
