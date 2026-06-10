import type { RenderableBlock } from "@nube/contracts";
import { el, type BlockEmit, type RenderFn } from "./dom";

interface Config {
  headline?: string;
  description?: string;
  collectEmail?: boolean;
  collectWhatsapp?: boolean;
  buttonText?: string;
  successText?: string;
  couponCode?: string;
}

export const renderLeadCapture: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;

  const inputs: HTMLInputElement[] = [];
  const form = el("form", { class: "nw-form" });

  form.append(el("strong", { class: "nw-title", text: cfg.headline ?? "Desbloqueá tu cupón" }));
  if (cfg.description) form.append(el("p", { class: "nw-muted", text: cfg.description }));

  if (cfg.collectEmail !== false && !cfg.collectWhatsapp) {
    const email = el("input", { class: "nw-input", attrs: { type: "email", name: "email", placeholder: "tu@email.com", required: "true" } });
    inputs.push(email);
    form.append(email);
  }
  if (cfg.collectWhatsapp) {
    const wa = el("input", { class: "nw-input", attrs: { type: "tel", name: "whatsapp", placeholder: "+54 9 ...", required: "true" } });
    inputs.push(wa);
    form.append(wa);
  }

  const btn = el("button", { class: "nw-cta", text: cfg.buttonText ?? "Quiero mi cupón", attrs: { type: "submit" } });
  form.append(btn);

  const success = el("div", { class: "nw-success", text: cfg.successText ?? "¡Listo!" });
  success.style.display = "none";

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = inputs.find((i) => i.type === "email")?.value;
    const whatsapp = inputs.find((i) => i.type === "tel")?.value;
    emit("block_submitted", {
      email: email || undefined,
      whatsapp: whatsapp || undefined,
      intent: cfg.couponCode ? "coupon" : "lead",
    });
    form.style.display = "none";
    if (cfg.couponCode) success.textContent = `${cfg.successText ?? "¡Listo!"} Cupón: ${cfg.couponCode}`;
    success.style.display = "block";
  });

  root.append(form, success);
};
