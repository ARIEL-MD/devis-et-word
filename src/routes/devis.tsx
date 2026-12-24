import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, ImagePlus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { TableEditor } from "@/components/devis/TableEditor";
import { TemplatePicker } from "@/components/devis/TemplatePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { buildTable } from "@/lib/devis/table";
import { money, nb, totals } from "@/lib/devis/calc";
import { withDemo } from "@/lib/devis/demo";
import { draw } from "@/lib/devis/draw";
import { parseQuick } from "@/lib/devis/parse";
import { canvasGfx, createMeter, loadPdfLib, pdfGfx, type Meter, type PdfCtor } from "@/lib/devis/render";
import { TEMPLATES, templateById } from "@/lib/devis/templates";
import { DEFAULT_STATE, type Col, type ColType, type DevisState } from "@/lib/devis/types";
import { cn } from "@/lib/utils";

const TITLE = "Créer un devis en PDF — plus de 40 modèles professionnels";
const DESC =
  "Crée un devis en quelques minutes : colle ton texte, choisis parmi plus de 40 modèles professionnels, ajoute ton logo et télécharge le PDF. Gratuit et sans compte.";

export const Route = createFileRoute("/devis")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DevisPage,
});

const COLORS = [
  "#ea6a12", "#1d4ed8", "#0f766e", "#15803d", "#b91c1c", "#c2410c",
  "#7e22ce", "#be185d", "#111827", "#0369a1", "#a16207", "#4d7c0f", "#334155", "#9f1239",
];
const STORE = "devis";
const QUICK_EXAMPLE = "Client : Koné Awa\nPeinture des murs 120 m2 x 2500\n2 portes à 45000\nTransport 15000\nTVA 18";

/* Reprend un devis enregistré (y compris par l'ancienne version du site) sans faire confiance à sa forme. */
function restore(raw: string | null): DevisState {
  const S: DevisState = { ...DEFAULT_STATE };
  try {
    const d: unknown = raw ? JSON.parse(raw) : null;
    if (d && typeof d === "object") {
      const o = d as Record<string, unknown>;
      const rec = S as unknown as Record<string, unknown>;
      for (const k of Object.keys(DEFAULT_STATE)) {
        const v = o[k];
        if (k === "cols" || k === "rows") continue;
        if (typeof v === typeof rec[k]) rec[k] = v;
      }
      if (Array.isArray(o["cols"]) && Array.isArray(o["rows"])) {
        const cols = (o["cols"] as unknown[])
          .filter((c): c is [unknown, unknown] => Array.isArray(c) && c.length >= 2)
          .map((c): Col => [String(c[0]), (["t", "n", "a"].includes(String(c[1])) ? String(c[1]) : "t") as ColType]);
        if (cols.length) {
          S.cols = cols;
          S.rows = (o["rows"] as unknown[])
            .filter((r): r is unknown[] => Array.isArray(r))
            .map((r) => cols.map((_, i) => String(r[i] ?? "")));
        }
      }
    }
  } catch {
    /* devis enregistré illisible : on repart d'un devis vide */
  }
  if (!TEMPLATES.some((t) => t.id === S.model)) S.model = "pro";
  return S;
}

function Card({ title, hint, children, id, step }: { title: string; hint?: string; children: ReactNode; id?: string; step?: number }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_3px_14px_rgba(15,48,100,0.055)] sm:p-5">
      <div className="flex items-start gap-3">
        {step !== undefined && <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white shadow-sm">{step}</span>}
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold tracking-tight text-slate-900">{title}</h2>
          {hint && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
        </div>
      </div>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

function DevisPage() {
  const [S, setS] = useState<DevisState>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);
  const [pdf, setPdf] = useState<{ ctor: PdfCtor; meter: Meter } | null>(null);
  const [pdfError, setPdfError] = useState(false);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const [quick, setQuick] = useState("");
  const [report, setReport] = useState("");
  const [status, setStatus] = useState("");
  const [thumbState, setThumbState] = useState<DevisState>(() => withDemo(DEFAULT_STATE));
  const previewRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = useCallback(<K extends keyof DevisState>(k: K, v: DevisState[K]) => setS((s) => ({ ...s, [k]: v })), []);
  const tpl = useMemo(() => templateById(S.model), [S.model]);

  /* Devis enregistré sur l'appareil */
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(STORE);
    } catch {
      raw = null;
    }
    const s = restore(raw);
    if (!s.date) s.date = new Date().toLocaleDateString("fr-CA");
    setS(s);
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORE, JSON.stringify(S));
      } catch {
        setStatus("Devis non enregistré sur l’appareil : télécharge le PDF avant de fermer.");
      }
    }, 300);
    return () => clearTimeout(t);
  }, [S, ready]);

  /* Outil PDF, chargé dans le navigateur seulement */
  useEffect(() => {
    let alive = true;
    loadPdfLib()
      .then((ctor) => {
        if (alive) setPdf({ ctor, meter: createMeter(ctor) });
      })
      .catch(() => alive && setPdfError(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!S.logo) {
      setLogoImg(null);
      return;
    }
    const i = new Image();
    i.onload = () => setLogoImg(i);
    i.onerror = () => setLogoImg(null);
    i.src = S.logo;
  }, [S.logo]);

  /* Aperçu : même dessin que le PDF */
  useEffect(() => {
    const boxEl = previewRef.current;
    if (!boxEl || !pdf || !ready) return;
    const t = setTimeout(() => {
      const pages: HTMLCanvasElement[] = [];
      const g = canvasGfx(
        () => {
          const cv = document.createElement("canvas");
          cv.className = "block w-full rounded-md border border-border bg-white shadow-sm";
          cv.setAttribute("role", "img");
          cv.setAttribute("aria-label", "Aperçu du devis, page " + (pages.length + 1));
          pages.push(cv);
          return cv;
        },
        pdf.meter,
        logoImg,
        5,
      );
      draw(g, S, logoImg ? { w: logoImg.width, h: logoImg.height } : null, tpl);
      boxEl.replaceChildren(...pages);
    }, 150);
    return () => clearTimeout(t);
  }, [S, tpl, pdf, logoImg, ready]);

  useEffect(() => {
    const t = setTimeout(() => setThumbState(withDemo(S)), 500);
    return () => clearTimeout(t);
  }, [S]);

  const onLogo = (f: File | undefined) => {
    if (!f) return;
    const i = new Image();
    const url = URL.createObjectURL(f);
    i.onload = () => {
      const k = Math.min(1, 500 / Math.max(i.width, i.height));
      const cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(i.width * k));
      cv.height = Math.max(1, Math.round(i.height * k));
      cv.getContext("2d")?.drawImage(i, 0, 0, cv.width, cv.height);
      set("logo", cv.toDataURL("image/png"));
      URL.revokeObjectURL(url);
      setStatus("");
    };
    i.onerror = () => {
      URL.revokeObjectURL(url);
      setStatus("Image illisible. Choisis un fichier PNG ou JPG.");
    };
    i.src = url;
  };

  const generate = async () => {
    if (!quick.trim()) {
      setReport("Colle ou écris d’abord ton devis.");
      return;
    }
    if (S.rows.some((x) => x[0] || x[2]) && !window.confirm("Remplacer le tableau actuel ?")) return;
    const r = parseQuick(quick);
    const announced = r.announced ?? "";
    const keys = Object.keys(r.info) as (keyof typeof r.info)[];
    if (!r.rows.length && !keys.length) {
      setReport("Rien de reconnu. Exemple : Peinture 10 x 2500");
      return;
    }
    setS((s) => {
      const n: DevisState = { ...s, ...r.flags };
      if (r.rows.length) {
        const table = buildTable(r.rows);
        n.cols = table.cols;
        n.rows = table.rows;
      }
      for (const k of keys) {
        const v = r.info[k];
        if (v !== undefined) n[k] = v;
      }
      return n;
    });
    const sum = totals({ ...buildTable(r.rows), disc: r.info.disc ?? "", tax: r.info.tax ?? "", labor: r.info.labor ?? "" }).total;
    setReport(
      r.rows.length + " ligne(s) ajoutée(s). " +
        "Vérifie le tableau avant de télécharger." +
        (announced && nb(announced) !== sum ? " Attention : le texte annonce " + money(nb(announced)) + ", le calcul donne " + money(sum) + "." : ""),
    );
  };

  const download = () => {
    if (!pdf) return;
    try {
      const d = new pdf.ctor({ unit: "mm", format: "a4" });
      draw(pdfGfx(d, pdf.meter, S.logo), S, logoImg ? { w: logoImg.width, h: logoImg.height } : null, tpl);
      const name = "devis-" + (S.num || "001").replace(/[^\w-]/g, "_") + ".pdf";
      d.save(name);
      setStatus("Fichier prêt : " + name);
    } catch (e) {
      console.error(e);
      setStatus("Impossible de créer le PDF. Réessaie.");
    }
  };

  const text = (k: "title" | "num" | "date" | "objet" | "tel" | "lieu" | "labor" | "cur" | "disc" | "tax" | "valid", extra: object = {}) => (
    <Input id={k} value={S[k]} onChange={(e) => set(k, e.target.value)} {...extra} />
  );
  const area = (k: "from" | "to" | "contact" | "notes" | "footer", rows: number, placeholder = "") => (
    <Textarea id={k} rows={rows} value={S[k]} placeholder={placeholder} onChange={(e) => set(k, e.target.value)} />
  );

  return (
    <div className="min-h-screen bg-[#f3f6fc] pb-28 text-slate-900 lg:pb-8">
      <header className="sticky top-0 z-30 border-b border-blue-100 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-[1680px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/" reloadDocument aria-label="Retour à l’accueil" className="rounded-xl p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-700"><ArrowLeft className="h-5 w-5" /></Link>
            <div className="hidden h-9 w-px bg-slate-200 sm:block" />
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-xl font-black text-white shadow-sm">D</div>
            <div className="min-w-0">
              <p className="truncate text-lg font-extrabold leading-tight text-blue-950 sm:text-xl">Créer un devis</p>
              <p className="hidden text-xs text-slate-500 sm:block">Remplis les informations, choisis un modèle et télécharge ton devis.</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 sm:inline-flex">Enregistrement automatique</span>
            <Button type="button" size="lg" disabled={!pdf} onClick={download} className="h-10 rounded-xl bg-blue-600 px-3 shadow-sm hover:bg-blue-700 sm:px-5"><Download className="h-4 w-4" /><span className="hidden sm:inline">Télécharger en PDF</span><span className="sm:hidden">PDF</span></Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1680px] px-3 py-5 sm:px-6 lg:py-7">
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.88fr)]">
          <div className="min-w-0 space-y-4">
            <Card id="saisie-rapide" title="Saisie rapide" hint="Écris un article par ligne, avec la quantité et le prix.">
              <Textarea aria-label="Texte du devis" rows={3} value={quick} placeholder={QUICK_EXAMPLE} onChange={(e) => setQuick(e.target.value)} className="rounded-xl border-slate-200 bg-slate-50/60" />
              <div className="flex flex-wrap items-center gap-3"><Button type="button" onClick={generate} className="rounded-xl bg-blue-600 px-5 hover:bg-blue-700">Générer le devis</Button><p role="status" className="text-sm font-medium text-slate-600">{report}</p></div>
            </Card>

            <Card id="informations" step={1} title="Informations générales" hint="Renseigne les coordonnées de ton entreprise et de ton client.">
              <div className="grid gap-3 sm:grid-cols-3"><Field id="title" label="Titre du devis">{text("title")}</Field><Field id="num" label="Numéro">{text("num")}</Field><Field id="date" label="Date">{text("date", { type: "date" })}</Field></div>
              <div className="grid gap-3 md:grid-cols-2"><Field id="from" label="Ton entreprise (une ligne par information)">{area("from", 3, "Nom\nAdresse\nTéléphone")}</Field><Field id="to" label="Client">{area("to", 3, "Nom du client\nAdresse\nTéléphone")}</Field></div>
              <div className="grid gap-3 sm:grid-cols-2"><Field id="contact" label="Tes contacts">{area("contact", 2, "Adresse\nTéléphones\nE-mail")}</Field><div className="grid gap-3"><Field id="tel" label="Téléphone du client">{text("tel", { inputMode: "tel" })}</Field><Field id="lieu" label="Lieu">{text("lieu")}</Field></div></div>
              <div className="grid gap-3 sm:grid-cols-2"><Field id="objet" label="Objet du devis">{text("objet", { placeholder: "Ex. : Rénovation de la cuisine" })}</Field><Field id="valid" label="Validité de l’offre">{text("valid", { placeholder: "Ex. : 30 jours" })}</Field></div>
            </Card>

            <Card id="prestations" step={2} title="Prestations et produits" hint="Ajoute les lignes, les quantités et les prix de ton devis."><TableEditor cols={S.cols} rows={S.rows} onChange={(cols, rows) => setS((s) => ({ ...s, cols, rows }))} /></Card>

            <Card id="totaux" step={3} title="Totaux et calculs" hint="Configure la monnaie, les réductions, les taxes et la main-d’œuvre.">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4"><Field id="cur" label="Monnaie">{text("cur")}</Field><Field id="disc" label="Remise (% ou F)">{text("disc", { inputMode: "decimal" })}</Field><Field id="tax" label="Taxe %">{text("tax", { inputMode: "decimal" })}</Field><Field id="labor" label="Main d’œuvre">{text("labor", { inputMode: "decimal" })}</Field></div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50 px-4 py-3"><Label htmlFor="words" className="font-medium text-slate-700">Écrire le total en toutes lettres</Label><Switch id="words" checked={S.words} onCheckedChange={(v) => set("words", v)} /></div>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50 px-4 py-3"><Label htmlFor="sign" className="font-medium text-slate-700">Ajouter les cadres de signature (« Bon pour accord »)</Label><Switch id="sign" checked={S.sign} onCheckedChange={(v) => set("sign", v)} /></div>
              {S.sign ? <div className="grid gap-2"><Label htmlFor="sigStyle" className="font-medium text-slate-700">Style de signature</Label><select id="sigStyle" className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm" value={S.sigStyle} onChange={(e) => set("sigStyle", e.target.value)}><option value="auto">Automatique (selon le modèle)</option><option value="lignes">Lignes à signer</option><option value="titres">Titres soulignés</option><option value="cachet">Avec rond pour le cachet</option><option value="bandeau">Bandeaux de couleur</option><option value="cadres">Deux cadres</option></select></div> : null}
            </Card>

            <Card id="style" step={4} title="Modèle, couleurs et logo" hint="Personnalise l’apparence du document avant de l’envoyer.">
              <div><p className="mb-3 text-sm font-semibold text-slate-700">Choisir un modèle</p><TemplatePicker value={S.model} onChange={(id) => setS((s) => ({ ...s, model: id, color: templateById(id).color }))} state={thumbState} meter={pdf?.meter ?? null} logo={logoImg} /></div>
              <div className="border-t border-slate-100 pt-4"><p className="mb-3 text-sm font-semibold text-slate-700">Couleur du devis</p><div className="flex flex-wrap items-center gap-2" role="group" aria-label="Couleur du devis">{COLORS.map((c) => <button key={c} type="button" aria-label={"Couleur " + c} aria-pressed={S.color === c} onClick={() => set("color", c)} style={{ backgroundColor: c }} className={cn("h-8 w-8 rounded-full border border-black/10 transition-shadow", S.color === c && "ring-3 ring-blue-500 ring-offset-2")} />)}<label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-slate-200 bg-white pl-1 pr-3 text-sm font-medium text-slate-700"><input type="color" value={S.color} aria-label="Autre couleur" onChange={(e) => set("color", e.target.value)} className="h-7 w-7 cursor-pointer rounded-full border-0 bg-transparent p-0" />Autre</label></div></div>
              <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2"><div className="space-y-2"><p className="text-sm font-semibold text-slate-700">Logo de l’entreprise</p><input ref={fileRef} id="logo" type="file" accept="image/*" className="sr-only" onChange={(e) => onLogo(e.target.files?.[0])} /><Button type="button" variant="outline" onClick={() => fileRef.current?.click()} className="rounded-xl border-slate-200"><ImagePlus className="h-4 w-4" /> {S.logo ? "Changer le logo" : "Ajouter un logo"}</Button>{S.logo && <div className="flex items-center gap-2"><img src={S.logo} alt="Logo actuel" className="h-10 max-w-24 rounded border border-slate-200 bg-white object-contain p-1" /><Button type="button" variant="ghost" onClick={() => { set("logo", ""); if (fileRef.current) fileRef.current.value = ""; }}><Trash2 className="h-4 w-4" /> Retirer</Button></div>}</div>
                <div className="grid gap-3 sm:grid-cols-2"><Field id="pos" label="Place du logo"><Select value={S.pos || "auto"} onValueChange={(v) => set("pos", v === "auto" ? "" : v)}><SelectTrigger id="pos"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="auto">Selon le modèle</SelectItem><SelectItem value="l">Gauche</SelectItem><SelectItem value="c">Centre</SelectItem><SelectItem value="r">Droite</SelectItem><SelectItem value="f">En fond (filigrane)</SelectItem></SelectContent></Select></Field><Field id="size" label="Taille du logo"><Slider id="size" className="py-3" min={12} max={34} step={1} value={[+S.size || 22]} aria-label="Taille du logo" onValueChange={(v) => set("size", String(v[0] ?? 22))} /></Field></div>
              {S.logo && (S.pos === "f" || (!S.pos && (tpl.id === "filigrane" || !!tpl.solid))) && (
                <div className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-2">
                  <p className="text-sm font-semibold text-slate-700 sm:col-span-2">Réglage du logo en fond</p>
                  {([["wmSize", "Taille", 40, 200], ["wmOp", "Visibilité", 3, 60], ["wmX", "Gauche ↔ droite", -70, 70], ["wmY", "Haut ↔ bas", -110, 110]] as const).map(([k, label, min, max]) => (
                    <Field key={k} id={k} label={label}><Slider id={k} className="py-3" min={min} max={max} step={1} value={[+S[k]]} aria-label={label} onValueChange={(v) => set(k, String(v[0] ?? DEFAULT_STATE[k]))} /></Field>
                  ))}
                  <Button type="button" variant="outline" onClick={() => setS((s) => ({ ...s, wmSize: DEFAULT_STATE.wmSize, wmOp: DEFAULT_STATE.wmOp, wmX: "0", wmY: "0" }))}>Remettre au centre</Button>
                </div>
              )}
              </div>
            </Card>

            <Card id="notes" step={5} title="Notes et conditions" hint="Ajoute les conditions de paiement et les mentions utiles."><Field id="notes" label="Conditions et notes">{area("notes", 3, "Ex. : Acompte de 50 % à la commande.")}</Field><Field id="footer" label="Pied de page">{area("footer", 2, "Ex. : RCCM, compte bancaire, mentions légales")}</Field></Card>
          </div>

          <aside className="min-w-0 space-y-3 xl:sticky xl:top-24">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_5px_22px_rgba(15,48,100,0.08)]">
              <div className="flex items-center justify-between gap-3 bg-blue-950 px-4 py-3 text-white"><h2 className="flex items-center gap-2 font-bold"><span aria-hidden="true">◉</span> Aperçu du devis</h2><span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200">● Aperçu en direct</span></div>
              <div ref={previewRef} className="max-h-[calc(100vh-13rem)] space-y-3 overflow-y-auto bg-slate-100 p-3 sm:p-4">{!pdfError && <div className="aspect-[210/297] w-full animate-pulse rounded-md bg-white shadow-sm" />}</div>
              {pdfError && <p className="p-3 text-sm text-red-600">L’aperçu n’a pas pu se charger. Vérifie ta connexion puis recharge la page.</p>}
              <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500"><span>Document A4 · {tpl.name}</span><span>Mis à jour automatiquement</span></div>
            </section>
            <Button type="button" size="lg" className="hidden h-12 w-full rounded-xl bg-blue-600 text-base font-bold shadow-sm hover:bg-blue-700 xl:flex" disabled={!pdf} onClick={download}><Download className="h-5 w-5" /> Télécharger le devis en PDF</Button>
            <p role="status" className="min-h-5 text-center text-sm font-medium text-slate-600">{status}</p>
          </aside>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 shadow-[0_-4px_18px_rgba(15,48,100,0.08)] backdrop-blur xl:hidden"><Button type="button" size="lg" className="mx-auto flex h-12 w-full max-w-xl rounded-xl bg-blue-600 font-bold hover:bg-blue-700" disabled={!pdf} onClick={download}><Download className="h-4 w-4" /> Télécharger le devis en PDF</Button></div>
    </div>
  ); 
}
