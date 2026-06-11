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
`;
