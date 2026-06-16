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

type ChannelKey = "email" | "whatsapp";
interface Channel {
  key: ChannelKey;
  label: string;
  input: HTMLInputElement;
}

/**
 * Lead capture, composed from atoms. The text/CTA atoms (`title`, `description`, `cta`) carry stable
 * ids + per-element overrides. The contact fields are driven by `collectEmail`/`collectWhatsapp`:
 * one channel renders a single input; both channels render an Email/Teléfono tab switch where the
 * visitor picks one — only the active channel is required and submitted.
 */
export const renderLeadCapture: RenderFn = (root: HTMLElement, block: RenderableBlock, emit: BlockEmit) => {
  const cfg = block.config as Config;
  const overrides = block.element_styles ?? {};

  const form = el("form", { class: "nw-form" });

  form.append(atom("strong", { atomId: "title", class: "nw-title", text: cfg.headline ?? "Desbloqueá tu cupón", overrides }));
  if (cfg.description) {
    form.append(atom("p", { atomId: "description", class: "nw-muted", text: cfg.description, overrides }));
  }

  // Which channels are enabled. The config schema guarantees at least one; default to email if both
  // somehow arrive falsy so the form is never empty.
  let wantEmail = cfg.collectEmail !== false;
  const wantWhatsapp = cfg.collectWhatsapp === true;
  if (!wantEmail && !wantWhatsapp) wantEmail = true;

  const channels: Channel[] = [];
  if (wantEmail) {
    channels.push({
      key: "email",
      label: "Email",
      input: el("input", { class: "nw-input", attrs: { type: "email", name: "email", placeholder: "tu@email.com", autocomplete: "email" } }),
    });
  }
  if (wantWhatsapp) {
    channels.push({
      key: "whatsapp",
      label: "Teléfono",
      input: el("input", { class: "nw-input", attrs: { type: "tel", name: "whatsapp", placeholder: "+54 9 11 1234 5678", autocomplete: "tel" } }),
    });
  }

  let active: ChannelKey = channels[0]?.key ?? "email";
  const tabButtons = new Map<ChannelKey, HTMLButtonElement>();

  const applyActive = () => {
    for (const c of channels) {
      const on = c.key === active;
      c.input.style.display = on ? "" : "none";
      if (on) c.input.setAttribute("required", "true");
      else c.input.removeAttribute("required");
      const tab = tabButtons.get(c.key);
      if (tab) {
        tab.classList.toggle("nw-tab-active", on);
        tab.setAttribute("aria-selected", on ? "true" : "false");
      }
    }
  };

  // Two channels → tab switch; single channel → just its input.
  if (channels.length > 1) {
    const tabs = el("div", { class: "nw-tabs", attrs: { role: "tablist" } });
    for (const c of channels) {
      const tab = el("button", { class: "nw-tab", text: c.label, attrs: { type: "button", role: "tab" } });
      tab.addEventListener("click", () => {
        if (active === c.key) return;
        active = c.key;
        applyActive();
      });
      tabButtons.set(c.key, tab);
      tabs.append(tab);
    }
    form.append(tabs);
  }
  for (const c of channels) form.append(c.input);
  applyActive();

  const btn = atom("button", { atomId: "cta", class: "nw-cta", text: cfg.buttonText ?? "Quiero mi cupón", attrs: { type: "submit" }, overrides });
  form.append(btn);

  const success = el("div", { class: "nw-success", text: cfg.successText ?? "¡Listo!" });
  success.style.display = "none";

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const value = channels.find((c) => c.key === active)?.input.value.trim() || undefined;
    emit("block_submitted", {
      email: active === "email" ? value : undefined,
      whatsapp: active === "whatsapp" ? value : undefined,
      channel: active,
      intent: cfg.couponCode ? "coupon" : "lead",
    });
    form.style.display = "none";
    if (cfg.couponCode) success.textContent = `${cfg.successText ?? "¡Listo!"} Cupón: ${cfg.couponCode}`;
    success.style.display = "block";
  });

  root.append(form, success);
};
