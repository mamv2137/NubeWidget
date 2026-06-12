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
.nw-root.nw-style-reel-section{background:transparent;border:none;box-shadow:none;padding:0;gap:0}
.nw-style-reel{width:100%}
.nw-style-reel-header{margin-bottom:14px}
.nw-style-reel-title{font-size:1.25rem;font-weight:var(--nw-weight-h);margin:0 0 4px;line-height:1.3}
.nw-style-reel-hint{font-size:13px;color:var(--nw-muted);margin:0}
.nw-style-reel-track{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding:2px 2px 8px;margin:0 -2px}
.nw-style-reel-track::-webkit-scrollbar{display:none}
.nw-style-slide{scroll-snap-align:start;flex:0 0 82%;max-width:300px;border-radius:var(--nw-radius);overflow:hidden;position:relative}
.nw-style-slide-card{background:var(--nw-surface);border:1px solid var(--nw-border);padding:18px 16px;min-height:140px;display:flex;flex-direction:column;justify-content:flex-end}
.nw-style-slide-gallery{flex:0 0 68%;max-width:240px;aspect-ratio:3/4;background:var(--nw-surface);padding:0}
.nw-style-slide-media{width:100%;height:100%;object-fit:cover;display:block;min-height:100%}
.nw-style-slide-gallery .nw-style-slide-media{position:absolute;inset:0}
.nw-style-slide-ph{width:100%;height:100%;min-height:180px;background:linear-gradient(145deg,var(--nw-surface),var(--nw-border))}
.nw-style-slide-body{position:relative;z-index:1}
.nw-style-slide-gallery .nw-style-slide-body{position:absolute;bottom:0;left:0;right:0;padding:12px;background:linear-gradient(transparent,rgba(0,0,0,.65));color:#fff}
.nw-style-slide-title{font-size:15px;font-weight:700;margin:0 0 6px;line-height:1.25}
.nw-style-slide-text{font-size:13px;margin:0;line-height:1.45;color:var(--nw-muted)}
.nw-style-slide-gallery .nw-style-slide-text{color:rgba(255,255,255,.85)}
.nw-style-slide-tappable{cursor:pointer;-webkit-tap-highlight-color:transparent}
.nw-style-tap-hint{display:none;font-size:11px;color:var(--nw-muted);margin-top:10px;opacity:.85}
@media (max-width:768px){.nw-style-tap-hint{display:block}.nw-style-slide-tappable:active{transform:scale(.98);transition:transform .15s}}
@media (min-width:769px){
  .nw-style-slide{flex:0 0 calc(33.333% - 8px);max-width:none}
  .nw-style-slide-gallery{flex:0 0 calc(25% - 9px);max-width:220px}
}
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

/** Injected into document.head when the Reels viewer opens (portaled to body). */
export const REELS_PORTAL_CSS = `
.nw-reels-overlay,.nw-reels-overlay *{box-sizing:border-box}
.nw-reels-overlay{position:fixed;inset:0;z-index:2147483001;background:#000;color:#fff;font-family:system-ui,-apple-system,sans-serif;touch-action:none;overscroll-behavior:none}
.nw-reels-close{position:absolute;top:max(12px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));z-index:3;width:40px;height:40px;border:0;border-radius:999px;background:rgba(255,255,255,.18);color:#fff;font-size:26px;line-height:1;cursor:pointer;backdrop-filter:blur(8px)}
.nw-reels-viewport{height:100%;height:100dvh;overflow:hidden;position:relative}
.nw-reels-track{will-change:transform}
.nw-reels-slide{height:100dvh;width:100%;position:relative;overflow:hidden;flex-shrink:0}
.nw-reels-slide-inner{height:100%;width:100%;position:relative;display:flex;align-items:center;justify-content:center;background:#111}
.nw-reels-media{width:100%;height:100%;object-fit:cover;display:block}
.nw-reels-placeholder{width:100%;height:100%;background:linear-gradient(160deg,#222,#444)}
.nw-reels-caption{position:absolute;bottom:0;left:0;right:0;padding:24px 16px max(32px,env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(0,0,0,.75));pointer-events:none}
.nw-reels-caption strong{display:block;font-size:18px;margin-bottom:6px;line-height:1.25}
.nw-reels-caption p{margin:0;font-size:14px;line-height:1.45;opacity:.9}
.nw-reels-progress{position:absolute;top:max(14px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:3;font-size:12px;font-weight:600;background:rgba(0,0,0,.45);padding:4px 10px;border-radius:999px;pointer-events:none}
`;
