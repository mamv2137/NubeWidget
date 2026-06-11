/**
 * @nube/workflow — recipe-based automation engine.
 *
 * The engine interprets declarative recipe specs (no per-recipe code) and dispatches to a
 * pluggable action registry. `evaluateEventForAutomations` is the entry point, called from
 * the ingest path via Next `after()` for immediate/aggregate recipes (Design D5 MVP note).
 */
export { evaluateEventForAutomations } from "./engine";
export { dispatchAction, HANDLERS } from "./actions/registry";
export type { ActionContext, ActionHandler, ActionResult } from "./actions/types";
