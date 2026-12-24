import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { draw } from "@/lib/devis/draw";
import { canvasGfx, type Meter } from "@/lib/devis/render";
import { CATEGORIES, TEMPLATES, type Category, type Tpl } from "@/lib/devis/templates";
import type { DevisState } from "@/lib/devis/types";
import { cn } from "@/lib/utils";

interface ThumbProps {
  tpl: Tpl;
  state: DevisState;
  meter: Meter | null;
  logo: HTMLImageElement | null;
}

function Thumb({ tpl, state, meter, logo }: ThumbProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !meter) return;
    let used = false;
    const g = canvasGfx(
      () => {
        if (used) return null;
        used = true;
        return cv;
      },
      meter,
      logo,
      1.7,
    );
    draw(g, { ...state, color: tpl.color }, logo ? { w: logo.width, h: logo.height } : null, tpl);
  }, [tpl, state, meter, logo]);
  return <canvas ref={ref} width={357} height={505} className="block aspect-[210/297] w-full bg-white" aria-hidden="true" />;
}

interface Props {
  value: string;
  onChange: (id: string) => void;
  state: DevisState;
  meter: Meter | null;
  logo: HTMLImageElement | null;
}

export function TemplatePicker({ value, onChange, state, meter, logo }: Props) {
  const [cat, setCat] = useState<Category | "Tous">("Tous");
  const [all, setAll] = useState(false);
  const [visibleCount, setVisibleCount] = useState(60);
  const list = useMemo(() => (cat === "Tous" ? TEMPLATES : TEMPLATES.filter((t) => t.cat === cat)), [cat]);
  const current = TEMPLATES.find((t) => t.id === value);
  const visibleList = all ? list.slice(0, visibleCount) : list.slice(0, 12);

  return (
    <div className="space-y-3">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Styles de modèles">
        {(["Tous", ...CATEGORIES] as const).map((k) => {
          const n = k === "Tous" ? TEMPLATES.length : TEMPLATES.filter((t) => t.cat === k).length;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={cat === k}
              onClick={() => { setCat(k); setVisibleCount(60); }}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                cat === k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-accent",
              )}
            >
              {k} <span className={cn("text-xs", cat === k ? "opacity-80" : "text-muted-foreground")}>{n}</span>
            </button>
          );
        })}
      </div>

      <div
        className={cn(
          all
            ? "grid grid-cols-3 gap-3 sm:grid-cols-4"
            : "-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2 pt-1 [scrollbar-width:thin]",
        )}
      >
        {visibleList.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={value === t.id}
            aria-label={"Modèle " + t.name}
            onClick={() => onChange(t.id)}
            className={cn("group min-w-0 snap-start text-left", !all && "w-28 shrink-0 sm:w-32")}
          >
            <span
              className={cn(
                "block overflow-hidden rounded-md border bg-white shadow-xs transition-all",
                value === t.id ? "border-primary ring-3 ring-primary/40" : "border-border group-hover:border-primary/60",
              )}
            >
              {meter ? <Thumb tpl={t} state={state} meter={meter} logo={logo} /> : <span className="block aspect-[210/297] animate-pulse bg-muted" />}
            </span>
            <span className={cn("mt-1.5 block truncate text-xs font-medium", value === t.id ? "text-primary" : "text-foreground")}>
              {t.name}
            </span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <p className="min-w-0 truncate text-sm text-muted-foreground">
          Modèle choisi : <span className="font-medium text-foreground">{current?.name ?? "Professionnel"}</span>
        </p>
        <div className="flex items-center gap-2">
          {all && visibleCount < list.length && (
            <Button type="button" variant="outline" size="sm" onClick={() => setVisibleCount((v) => Math.min(v + 60, list.length))}>
              Afficher 60 de plus
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" onClick={() => { setAll((v) => !v); setVisibleCount(60); }}>
            {all ? "Réduire" : "Tout afficher"}
          </Button>
        </div>
      </div>
    </div>
  );
}
