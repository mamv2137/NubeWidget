/** content-tabs widget styles */
export const CONTENT_TABS_CSS = `
.nw-tabs{font-family:var(--nw-font,inherit);color:var(--nw-text);background:var(--nw-bg)}
.nw-tabs-list{display:flex;gap:2px;border-bottom:2px solid var(--nw-border,#e2e8f0);margin-bottom:16px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.nw-tabs-list::-webkit-scrollbar{display:none}
.nw-tab-btn{font:inherit;font-size:14px;font-weight:600;color:var(--nw-muted,#64748b);background:transparent;border:none;border-bottom:2px solid transparent;padding:10px 14px;margin-bottom:-2px;cursor:pointer;white-space:nowrap;transition:color .15s ease,border-color .15s ease;-webkit-tap-highlight-color:transparent}
.nw-tab-btn[aria-selected="true"]{color:var(--nw-accent,#2563eb);border-bottom-color:var(--nw-accent,#2563eb)}
.nw-tab-btn:hover:not([aria-selected="true"]){color:var(--nw-text);background:var(--nw-surface)}
.nw-tab-panel{font-size:14px;line-height:1.7;color:var(--nw-muted,#64748b);white-space:pre-wrap;animation:nw-tab-in .18s ease}
.nw-tabs--pills .nw-tabs-list{border-bottom:none;gap:8px;flex-wrap:wrap;margin-bottom:16px}
.nw-tabs--pills .nw-tab-btn{border-radius:999px;border:1.5px solid var(--nw-border,#e2e8f0);border-bottom:1.5px solid var(--nw-border,#e2e8f0);padding:7px 18px;margin-bottom:0;background:var(--nw-bg)}
.nw-tabs--pills .nw-tab-btn[aria-selected="true"]{background:var(--nw-accent,#2563eb);color:var(--nw-accent-text,#fff);border-color:var(--nw-accent,#2563eb)}
.nw-tabs--pills .nw-tab-btn:hover:not([aria-selected="true"]){background:var(--nw-surface);border-color:var(--nw-accent)}
@keyframes nw-tab-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.nw-tab-btn,.nw-tab-panel{transition:none!important;animation:none!important}}
`;
