import { ChevronLeft, ChevronRight, Heading, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Col, ColType } from "@/lib/devis/types";

interface Props {
  cols: Col[];
  rows: string[][];
  onChange: (cols: Col[], rows: string[][]) => void;
}

const TYPES: [ColType, string][] = [
  ["t", "Texte"],
  ["n", "Nombre"],
  ["a", "Total auto"],
];
export const MAX_COLS = 7;

export function TableEditor({ cols, rows, onChange }: Props) {
  const setCol = (i: number, c: Col) => onChange(cols.map((k, j) => (j === i ? c : k)), rows);
  const setCell = (j: number, i: number, v: string) =>
    onChange(cols, rows.map((r, a) => (a === j ? cols.map((_, b) => (b === i ? v : (r[b] ?? ""))) : r)));
  const insertCol = (i: number) => {
    const add = <T,>(a: T[], v: T) => [...a.slice(0, i), v, ...a.slice(i)];
    onChange(add<Col>(cols, ["Colonne", "t"]), rows.map((r) => add(cols.map((_, b) => r[b] ?? ""), "")));
  };
  const moveCol = (i: number, to: number) => {
    const swap = <T,>(a: T[]) => a.map((v, j) => (j === i ? a[to]! : j === to ? a[i]! : v));
    onChange(swap(cols), rows.map((r) => swap(cols.map((_, b) => r[b] ?? ""))));
  };
  /* Titre : « N. … » dans la première colonne, les autres vides (dessiné en gras, centré). */
  const addTitle = (at: number) => {
    const n = rows.slice(0, at).filter((r) => /^\d{1,2}\. /.test(r[0] ?? "")).length + 1;
    onChange(cols, [...rows.slice(0, at), cols.map((_, i) => (i === 0 ? n + ". Nouveau titre" : "")), ...rows.slice(at)]);
  };
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto pb-2">
        <table className="border-separate border-spacing-1">
          <thead>
            <tr>
              {cols.map((k, i) => (
                <th key={i} className="font-normal">
                  <Input className="w-32 font-semibold" value={k[0]} aria-label="Nom de la colonne" onChange={(e) => setCol(i, [e.target.value, k[1]])} />
                </th>
              ))}
              <th />
            </tr>
            <tr>
              {cols.map((k, i) => (
                <th key={i} className="font-normal">
                  <div className="flex w-32 items-center justify-between">
                    <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label={"Déplacer à gauche la colonne " + k[0]} disabled={i === 0} onClick={() => moveCol(i, i - 1)}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" className="h-8 w-8" aria-label={"Déplacer à droite la colonne " + k[0]} disabled={i === cols.length - 1} onClick={() => moveCol(i, i + 1)}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </th>
              ))}
              <th />
            </tr>
            <tr>
              {cols.map((k, i) => (
                <th key={i} className="font-normal">
                  <div className="flex w-32 items-center gap-1">
                    <Select value={k[1]} onValueChange={(v) => setCol(i, [k[0], v as ColType])}>
                      <SelectTrigger className="h-8 min-w-0 flex-1 px-2 text-xs" aria-label={"Type de la colonne " + k[0]}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TYPES.map(([v, l]) => (
                          <SelectItem key={v} value={v}>
                            {l}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 text-muted-foreground"
                      aria-label={"Supprimer la colonne " + k[0]}
                      disabled={cols.length < 2}
                      onClick={() => onChange(cols.filter((_, j) => j !== i), rows.map((r) => r.filter((_, j) => j !== i)))}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, j) => (
              <tr key={j}>
                {cols.map((k, i) => (
                  <td key={i}>
                    <Input
                      className="w-32"
                      value={k[1] === "a" ? "auto" : (r[i] ?? "")}
                      disabled={k[1] === "a"}
                      inputMode={k[1] === "n" ? "decimal" : "text"}
                      aria-label={k[0] + ", ligne " + (j + 1)}
                      onChange={(e) => setCell(j, i, e.target.value)}
                    />
                  </td>
                ))}
                <td className="whitespace-nowrap">
                  <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" title="Ajouter une ligne au-dessus" aria-label={"Ajouter une ligne au-dessus de la ligne " + (j + 1)} onClick={() => onChange(cols, [...rows.slice(0, j), cols.map(() => ""), ...rows.slice(j)])}>
                    <Plus className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground" title="Ajouter un titre au-dessus" aria-label={"Ajouter un titre au-dessus de la ligne " + (j + 1)} onClick={() => addTitle(j)}>
                    <Heading className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-muted-foreground"
                    aria-label={"Supprimer la ligne " + (j + 1)}
                    onClick={() => onChange(cols, rows.filter((_, a) => a !== j))}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => onChange(cols, [...rows, cols.map(() => "")])}>
          <Plus className="h-4 w-4" /> Ligne
        </Button>
        <Button type="button" variant="outline" onClick={() => addTitle(rows.length)}>
          <Heading className="h-4 w-4" /> Titre
        </Button>
        <Select value="" onValueChange={(v) => insertCol(Number(v))} disabled={cols.length >= MAX_COLS}>
          <SelectTrigger className="h-9 w-auto gap-2" aria-label="Ajouter une colonne">
            <SelectValue placeholder="+ Ajouter une colonne" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="0">Au début</SelectItem>
            {cols.map((k, i) => (
              <SelectItem key={i} value={String(i + 1)}>
                Après « {k[0]} »
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {cols.length >= MAX_COLS && <p className="self-center text-sm text-muted-foreground">{MAX_COLS} colonnes au maximum.</p>}
      </div>
    </div>
  );
}
