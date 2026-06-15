import type { RenderableBlock } from "@nube/contracts";
import { el, type BlockEmit, type RenderFn } from "./dom";
import { atom } from "../atoms";

interface Config {
  headline?: string;
  description?: string;
  collectEmail?: boolean;
  collectWhatsapp?: boolean;
  buttonText?: string;
  successText?: string;
  couponCode?: string;
}

/**
 * Lead capture, composed from atoms. The text/CTA atoms (`title`, `description`, `cta`) carry stable
 * ids + per-element overrides; the form inputs and success message keep their existing markup. Default
 * look is preserved via the existing CSS classes.
 */
export const renderLeadCapture: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const overrides = block.element_styles ?? {};

  const inputs: HTMLInputElement[] = [];
  const form = el("form", { class: "nw-form" });

  form.append(atom("strong", { atomId: "title", class: "nw-title", text: cfg.headline ?? "Desbloqueá tu cupón", overrides }));
  if (cfg.description) {
    form.append(atom("p", { atomId: "description", class: "nw-muted", text: cfg.description, overrides }));
  }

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

  const btn = atom("button", { atomId: "cta", class: "nw-cta", text: cfg.buttonText ?? "Quiero mi cupón", attrs: { type: "submit" }, overrides });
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
