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
.nw-cta:hover{background:var(--nw-hover-bg,var(--nw-accent));color:var(--nw-hover-color,var(--nw-accent-text));filter:var(--nw-hover-filter,brightness(.95))}
.nw-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.nw-stack{display:flex;flex-direction:column;gap:8px}
.nw-benefit{display:flex;gap:8px;align-items:flex-start}
.nw-benefit-title{font-weight:600}
.nw-ico{color:var(--nw-accent);display:inline-flex;margin-top:2px}
.nw-form{display:flex;flex-direction:column;gap:8px}
.nw-input{border:1px solid var(--nw-border);border-radius:var(--nw-radius);padding:8px 10px;font-size:14px;background:var(--nw-surface);color:var(--nw-text);font-family:inherit}
.nw-tabs{display:flex;gap:4px;padding:3px;background:var(--nw-surface);border:1px solid var(--nw-border);border-radius:var(--nw-radius)}
.nw-tab{flex:1;border:none;background:none;padding:7px 10px;font-size:13px;font-weight:600;color:var(--nw-muted);cursor:pointer;border-radius:calc(var(--nw-radius) - 2px);font-family:inherit}
.nw-tab-active{background:var(--nw-bg);color:var(--nw-text);box-shadow:0 1px 2px rgba(0,0,0,.08)}
.nw-success{font-weight:600}
/* ---- bundle / cross-sell (variants: full · compact) ---- */
.nw-bundle{--x-accent-line:color-mix(in srgb,var(--nw-accent) 26%,var(--nw-border));--x-card-hover:color-mix(in srgb,var(--nw-accent) 5%,var(--nw-bg));--x-thumb:color-mix(in srgb,var(--nw-text) 6%,var(--nw-surface));--x-thumb-edge:color-mix(in srgb,var(--nw-text) 10%,transparent);--x-accent-soft:color-mix(in srgb,var(--nw-accent) 12%,var(--nw-bg));--x-save-text:color-mix(in srgb,var(--nw-accent) 72%,var(--nw-text));--x-success:#1f9d55;--x-shadow-lift:0 14px 34px -16px color-mix(in srgb,var(--nw-accent) 40%,rgba(20,18,15,.5))}
.nw-bundle-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px}
.nw-bundle-headmain{display:flex;flex-direction:column;gap:6px;min-width:0}
.nw-bundle-eyebrow{display:inline-flex;align-items:center;gap:7px;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--nw-accent);margin:0}
.nw-bundle-title{font-size:20px;line-height:1.15;letter-spacing:-.02em;margin:0}
.nw-bundle-chip{align-self:flex-start}
.nw-bundle-list{display:flex;flex-direction:column;gap:11px}
.nw-bundle-thumb{flex:none;border-radius:calc(var(--nw-radius)*.5);overflow:hidden;background:var(--x-thumb,var(--nw-surface));box-shadow:inset 0 0 0 1px var(--x-thumb-edge,rgba(0,0,0,.06))}
.nw-bundle-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.nw-bundle-thumb-empty{background:linear-gradient(135deg,var(--nw-surface),var(--nw-border))}
.nw-bundle-info{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:5px}
.nw-bundle-name{font-weight:600;font-size:15px;line-height:1.25;letter-spacing:-.01em;color:var(--nw-text)}
.nw-bundle-mid{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.nw-bundle-price{display:flex;align-items:baseline;gap:8px;font-variant-numeric:tabular-nums}
.nw-bundle-price .now{font-weight:700;font-size:16px;color:var(--nw-text);letter-spacing:-.01em}
.nw-bundle-price .was{font-size:12px;color:var(--nw-muted);text-decoration:line-through}
.nw-bundle-flag{font-size:11px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:var(--nw-muted)}
.nw-bundle-variant{appearance:none;-webkit-appearance:none;font:inherit;font-size:12px;font-weight:600;color:var(--nw-text);background-color:var(--nw-bg);border:1px solid var(--nw-border);border-radius:calc(var(--nw-radius)*.45);padding:6px 28px 6px 11px;cursor:pointer;background-repeat:no-repeat;background-position:right 9px center;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")}
.nw-bundle-add{--sz:44px;position:relative;flex:none;width:var(--sz);height:var(--sz);border:1px solid var(--x-accent-line,var(--nw-border));border-radius:calc(var(--nw-radius)*.55);background:var(--nw-accent);color:var(--nw-accent-text);cursor:pointer;display:grid;place-items:center;overflow:hidden;-webkit-tap-highlight-color:transparent;transition:transform .18s cubic-bezier(.2,.8,.2,1),box-shadow .2s ease,background .2s ease}
.nw-bundle-add:hover{transform:translateY(-1px);background:var(--nw-hover-bg,var(--nw-accent));color:var(--nw-hover-color,var(--nw-accent-text));border-color:var(--nw-hover-border,var(--x-accent-line,var(--nw-border)))}
.nw-bundle-add:active{transform:scale(.96)}
.nw-bundle-add svg{width:20px;height:20px;transition:opacity .15s ease,transform .25s ease}
.nw-bundle-add .ic-plus{position:absolute}
.nw-bundle-add .ic-check{position:absolute;opacity:0;transform:scale(.4) rotate(-20deg)}
.nw-bundle-add .spinner{position:absolute;width:18px;height:18px;border:2px solid rgba(255,255,255,.4);border-top-color:var(--nw-accent-text);border-radius:50%;opacity:0;animation:nw-spin .6s linear infinite}
.nw-bundle-add[data-state=loading] .ic-plus{opacity:0}
.nw-bundle-add[data-state=loading] .spinner{opacity:1}
.nw-bundle-add[data-state=added]{background:var(--x-success,#1f9d55);border-color:transparent}
.nw-bundle-add[data-state=added] .ic-plus{opacity:0;transform:scale(.4)}
.nw-bundle-add[data-state=added] .ic-check{opacity:1;transform:none}
.nw-bundle-add.pop{animation:nw-pop .4s cubic-bezier(.2,.8,.2,1)}
.nw-bundle-notify{flex:none;border:1px dashed var(--x-accent-line,var(--nw-border));background:var(--x-accent-soft,var(--nw-surface));color:var(--x-save-text,var(--nw-accent));border-radius:calc(var(--nw-radius)*.55);height:44px;padding:0 14px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.nw-bundle-notify svg{width:14px;height:14px}
.nw-bundle-foot{display:flex;justify-content:flex-end;padding-top:14px;border-top:1px solid var(--nw-border)}
.nw-bundle-addall{font-weight:700}
.nw-bundle-addall:hover{background:var(--nw-hover-bg,var(--nw-accent));color:var(--nw-hover-color,var(--nw-accent-text));filter:var(--nw-hover-filter,brightness(.95))}
.nw-bundle-full .nw-bundle-item{display:flex;align-items:center;gap:15px;padding:14px;border:1px solid var(--nw-border);border-radius:calc(var(--nw-radius)*.8);background:var(--nw-bg);position:relative;transition:background .2s ease,border-color .2s ease,box-shadow .25s ease,transform .25s ease}
.nw-bundle-full .nw-bundle-item:hover{background:var(--nw-hover-bg,var(--x-card-hover,var(--nw-surface)));border-color:var(--nw-hover-border,var(--x-accent-line,var(--nw-border)));box-shadow:var(--x-shadow-lift,0 12px 28px -16px rgba(0,0,0,.35));transform:translateY(-2px)}
.nw-bundle-full .nw-bundle-thumb{width:66px;height:66px;border-radius:calc(var(--nw-radius)*.55)}
.nw-bundle-compact .nw-bundle-list{gap:0}
.nw-bundle-compact .nw-bundle-item{display:flex;align-items:center;gap:13px;padding:13px 4px;position:relative}
.nw-bundle-compact .nw-bundle-item+.nw-bundle-item{border-top:1px solid var(--nw-border)}
.nw-bundle-compact .nw-bundle-item::before{content:"";position:absolute;inset:-1px -10px;border-radius:12px;background:var(--x-card-hover,var(--nw-surface));opacity:0;transition:opacity .2s ease;z-index:0}
.nw-bundle-compact .nw-bundle-item:hover::before{opacity:1}
.nw-bundle-compact .nw-bundle-item>*{position:relative;z-index:1}
.nw-bundle-compact .nw-bundle-thumb{width:52px;height:52px}
.nw-bundle-compact .nw-bundle-name{font-size:14px}
.nw-bundle-compact .nw-bundle-price .now{font-size:14px}
.nw-bundle-compact .nw-bundle-add{--sz:40px}
.nw-bundle-compact .nw-bundle-notify{height:40px}
.nw-bundle-item.sold .nw-bundle-thumb,.nw-bundle-item.sold .nw-bundle-info{opacity:.55}
.nw-bundle-item.sold .nw-bundle-thumb{filter:grayscale(.4)}
@keyframes nw-spin{to{transform:rotate(360deg)}}
@keyframes nw-pop{0%{transform:scale(1)}40%{transform:scale(1.16)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.nw-bundle-add,.nw-bundle-add svg,.nw-bundle-item,.nw-bundle-item::before{transition:none!important;animation:none!important}}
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
