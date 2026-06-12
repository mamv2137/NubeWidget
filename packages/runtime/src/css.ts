/** Base CSS injected into each block's Shadow DOM. References the --nw-* theme vars. */
export const BASE_CSS = `
.nw-root{font-family:var(--nw-font);color:var(--nw-text);background:var(--nw-bg);border:1px solid var(--nw-border);border-radius:var(--nw-radius);box-shadow:var(--nw-shadow);padding:var(--nw-space);display:flex;flex-direction:column;gap:10px;box-sizing:border-box;font-size:14px;line-height:1.5}
*{box-sizing:border-box}
.nw-title{font-weight:var(--nw-weight-h);font-size:15px;margin:0}
.nw-muted{color:var(--nw-muted);font-size:12px;margin:0}
.nw-row{display:flex;align-items:center;gap:8px}
.nw-between{justify-content:space-between}
.nw-badge{background:var(--nw-accent);color:var(--nw-accent-text);border-radius:var(--nw-radius);padding:2px 8px;font-size:12px;font-weight:600}
.nw-list{display:flex;flex-direction:column;gap:4px;color:var(--nw-muted)}
.nw-cta{background:var(--nw-accent);color:var(--nw-accent-text);border:none;border-radius:var(--nw-radius);padding:10px 14px;font-weight:600;cursor:pointer;font-family:inherit;font-size:14px}
.nw-cta:hover{filter:brightness(.95)}
.nw-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.nw-stack{display:flex;flex-direction:column;gap:8px}
.nw-benefit{display:flex;gap:8px;align-items:flex-start}
.nw-benefit-title{font-weight:600}
.nw-ico{color:var(--nw-accent);display:inline-flex;margin-top:2px}
.nw-form{display:flex;flex-direction:column;gap:8px}
.nw-input{border:1px solid var(--nw-border);border-radius:var(--nw-radius);padding:8px 10px;font-size:14px;background:var(--nw-surface);color:var(--nw-text);font-family:inherit}
.nw-success{font-weight:600}
.nw-nudge-x{background:none;border:none;color:var(--nw-muted);font-size:18px;line-height:1;cursor:pointer;padding:0 4px}
.nw-modal-overlay{display:none}
.nw-modal{background:var(--nw-bg);color:var(--nw-text);border:1px solid var(--nw-border);border-radius:var(--nw-radius);box-shadow:0 20px 60px rgba(0,0,0,.3);padding:var(--nw-space);max-width:560px;width:100%;max-height:85vh;overflow:auto;display:flex;flex-direction:column;gap:12px;font-family:var(--nw-font)}
.nw-modal-body{display:flex;flex-direction:column;gap:10px}
.nw-section-h{font-weight:600;font-size:14px;margin:0}
.nw-section-b{margin:0;font-size:14px;line-height:1.5}
.nw-table{border-collapse:collapse;width:100%;font-size:13px}
.nw-table th,.nw-table td{border:1px solid var(--nw-border);padding:6px 10px;text-align:left}
.nw-table th{background:var(--nw-surface);font-weight:600}
`;

/** Injected into document.head when a content modal opens (overlay is portaled to body). */
export const MODAL_PORTAL_CSS = `
.nw-modal-overlay,.nw-modal-overlay *{box-sizing:border-box}
.nw-modal-overlay{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;background:var(--nw-overlay-scrim,rgba(0,0,0,.5));padding:16px;font-size:14px;line-height:1.5}
.nw-modal-overlay.nw-open{display:flex}
.nw-modal{background:var(--nw-bg);color:var(--nw-text);border:1px solid var(--nw-border);border-radius:var(--nw-radius);box-shadow:0 20px 60px rgba(0,0,0,.3);padding:var(--nw-space);max-width:560px;width:100%;max-height:85vh;overflow:auto;display:flex;flex-direction:column;gap:12px;font-family:var(--nw-font)}
.nw-title{font-weight:var(--nw-weight-h);font-size:15px;margin:0}
.nw-muted{color:var(--nw-muted);font-size:12px;margin:0}
.nw-row{display:flex;align-items:center;gap:8px}
.nw-between{justify-content:space-between}
.nw-nudge-x{background:none;border:none;color:var(--nw-muted);font-size:18px;line-height:1;cursor:pointer;padding:0 4px}
.nw-modal-body{display:flex;flex-direction:column;gap:10px}
.nw-section-h{font-weight:600;font-size:14px;margin:0}
.nw-section-b{margin:0;font-size:14px;line-height:1.5}
.nw-table{border-collapse:collapse;width:100%;font-size:13px}
.nw-table th,.nw-table td{border:1px solid var(--nw-border);padding:6px 10px;text-align:left}
.nw-table th{background:var(--nw-surface);font-weight:600}
`;
