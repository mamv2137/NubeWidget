"use client";

import type { ComponentType } from "react";
import {
  Eye,
  Filter,
  Mail,
  MessageCircle,
  MousePointerClick,
  Send,
  ShoppingCart,
  Ticket,
  ToggleRight,
  Webhook,
  type LucideProps,
} from "lucide-react";
import type { ActionSpec, RecipeCondition, RecipeTrigger } from "@nube/contracts";
import {
  actionIcon,
  actionLabel,
  eventShort,
  triggerIcon,
  triggerKindLabel,
  type IconKey,
} from "@/lib/automations-copy";
import { cn } from "@/lib/utils";

const ICONS: Record<IconKey, ComponentType<LucideProps>> = {
  view: Eye,
  click: MousePointerClick,
  submit: Send,
  cart: ShoppingCart,
  email: Mail,
  webhook: Webhook,
  whatsapp: MessageCircle,
  coupon: Ticket,
  toggle: ToggleRight,
  filter: Filter,
};

type StageTone = "trigger" | "condition" | "action";

interface Stage {
  tone: StageTone;
  kicker: string;
  title: string;
  icon: IconKey;
}

const TONE_STYLES: Record<StageTone, { box: string; kicker: string }> = {
  trigger: { box: "bg-brand/10 text-brand", kicker: "text-brand" },
  condition: { box: "bg-amber-100 text-amber-700", kicker: "text-amber-600" },
  action: { box: "bg-emerald-100 text-emerald-700", kicker: "text-emerald-600" },
};

function buildStages(trigger: RecipeTrigger, conditions: RecipeCondition[], actions: ActionSpec[]): Stage[] {
  const stages: Stage[] = [
    {
      tone: "trigger",
      kicker: triggerKindLabel(trigger),
      title: eventShort(trigger.event),
      icon: triggerIcon(trigger),
    },
  ];
  if (conditions.length > 0) {
    stages.push({ tone: "condition", kicker: "Condición", title: `Si “${conditions[0]!.path}”`, icon: "filter" });
  }
  for (const action of actions) {
    stages.push({ tone: "action", kicker: "Acción", title: actionLabel(action.type), icon: actionIcon(action.type) });
  }
  return stages;
}

function Node({ stage, delayMs }: { stage: Stage; delayMs: number }) {
  const Icon = ICONS[stage.icon];
  const tone = TONE_STYLES[stage.tone];
  return (
    <div
      className="nube-flow-node flex flex-1 flex-col gap-2 rounded-lg border bg-card p-3"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <span className={cn("text-[10px] font-semibold uppercase tracking-wide", tone.kicker)}>{stage.kicker}</span>
      <div className="flex items-center gap-2.5">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", tone.box)}>
          <Icon className="size-[18px]" aria-hidden />
        </span>
        <span className="text-sm font-medium leading-tight text-foreground">{stage.title}</span>
      </div>
    </div>
  );
}

function Connector() {
  return (
    <div className="flex items-center justify-center sm:flex-[0_0_2rem]" aria-hidden>
      <div className="nube-flow-connector h-6 w-0.5 rounded-full sm:h-0.5 sm:w-full" />
    </div>
  );
}

export function RecipeFlow({
  trigger,
  conditions,
  actions,
  className,
}: {
  trigger: RecipeTrigger;
  conditions: RecipeCondition[];
  actions: ActionSpec[];
  className?: string;
}) {
  const stages = buildStages(trigger, conditions, actions);
  return (
    <div
      className={cn("flex flex-col items-stretch gap-1 sm:flex-row sm:items-center", className)}
      role="img"
      aria-label="Diagrama del flujo de la automatización: disparador, condición y acción"
    >
      {stages.map((stage, i) => (
        <div key={i} className="contents">
          <Node stage={stage} delayMs={i * 120} />
          {i < stages.length - 1 && <Connector />}
        </div>
      ))}
    </div>
  );
}
