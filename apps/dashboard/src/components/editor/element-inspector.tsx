"use client";

import { RotateCcw } from "lucide-react";
import type { ElementStyles, StyleProps } from "@nube/contracts";
import type { EditableElement } from "@nube/blocks";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ElementStyleControls } from "./element-style-controls";

/**
 * Element inspector: pick an editable atom and style it per-element. Edits write to the instance's
 * `element_styles` map (sparse). Selection is shared with the live preview (click-to-select).
 */
export function ElementInspector({
  elements,
  elementStyles,
  selected,
  onSelect,
  onChange,
}: {
  elements: EditableElement[];
  elementStyles: ElementStyles;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onChange: (next: ElementStyles) => void;
}) {
  const current = selected ? (elementStyles[selected] ?? {}) : null;

  function setElement(id: string, props: StyleProps) {
    const next = { ...elementStyles };
    if (Object.keys(props).length === 0) delete next[id];
    else next[id] = props;
    onChange(next);
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Elegí un elemento (o clic en la vista previa) y ajustá su estilo. Sobrescribe los colores y la
        tipografía solo para ese elemento.
      </p>

      <div className="flex flex-wrap gap-1.5">
        {elements.map((el) => {
          const overridden = Boolean(elementStyles[el.id] && Object.keys(elementStyles[el.id]!).length);
          return (
            <button
              key={el.id}
              type="button"
              onClick={() => onSelect(selected === el.id ? null : el.id)}
              className={cn(
                "rounded-md border px-2.5 py-1.5 text-xs transition-colors",
                selected === el.id ? "border-primary bg-accent" : "hover:bg-accent/50",
              )}
            >
              {el.label}
              {overridden && <span className="ml-1.5 inline-block size-1.5 rounded-full bg-primary align-middle" />}
            </button>
          );
        })}
      </div>

      {selected && current ? (
        <div className="space-y-4 rounded-md border p-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{elements.find((e) => e.id === selected)?.label ?? selected}</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 text-xs"
              disabled={!elementStyles[selected]}
              onClick={() => setElement(selected, {})}
            >
              <RotateCcw className="size-3" /> Restablecer
            </Button>
          </div>
          <ElementStyleControls value={current} onChange={(props) => setElement(selected, props)} />
        </div>
      ) : (
        <p className="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">
          Seleccioná un elemento para editarlo.
        </p>
      )}
    </div>
  );
}
