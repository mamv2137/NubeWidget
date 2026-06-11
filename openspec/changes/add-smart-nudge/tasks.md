# Tasks — Smart Nudge

## 1. Contracts

- [ ] 1.1 Add `DisplayTrigger` (immediate/exit_intent/scroll_depth/idle/session_views) and `DisplayRules` (triggers, match, frequency) Zod schemas to `@nube/contracts`
- [ ] 1.2 Add the Smart Nudge offer/capture shared types

## 2. Catalog definition

- [ ] 2.1 `@nube/blocks`: add `smart-nudge` definition — config schema (headline, message, ctaText, offer{kind,couponCode?}, captureContact, displayRules), presets (e.g. "exit-intent coupon", "scroll free-shipping"), contentFields, supportedPlacements, structuralVariants (toast|inline), emittedEvents
- [ ] 2.2 Verify it flows through `/api/catalog` and the seed sync into `block_definitions`

## 3. Storefront runtime

- [ ] 3.1 `@nube/runtime`: trigger evaluators — exit_intent (mouseleave + mobile fallback), scroll_depth, idle, session_views; combine via any/all
- [ ] 3.2 Reveal logic: mount hidden, reveal on match, emit `block_viewed` once on reveal; frequency cap via sessionStorage
- [ ] 3.3 Nudge render template (dismissible toast default + inline variant) with theme tokens; CTA → block_clicked; contact submit → block_submitted
- [ ] 3.4 Rebuild bundle; confirm size stays light

## 4. Dashboard editor

- [ ] 4.1 Editor controls for display rules (trigger picker + params) and offer/capture; reuse the schema-driven renderer where possible
- [ ] 4.2 Static preview shows the nudge presentation

## 5. Verify

- [ ] 5.1 End-to-end: create nudge with scroll/exit trigger + coupon offer, activate + PDP placement, load demo PDP, trigger reveal, confirm `block_viewed`/`block_clicked` recorded and one-per-session cap
- [ ] 5.2 Extend `pnpm smoke` (or add a nudge smoke) covering display-rule validation + event emission
