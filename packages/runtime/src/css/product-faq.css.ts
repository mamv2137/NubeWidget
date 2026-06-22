/** product-faq widget styles */
export const PRODUCT_FAQ_CSS = `
.nw-faq{font-family:var(--nw-font,inherit);color:var(--nw-text);background:var(--nw-bg);padding:var(--nw-spacing,16px) 0}
.nw-faq-title{font-size:18px;font-weight:700;line-height:1.2;letter-spacing:-.02em;margin:0 0 14px}
.nw-faq-item{border-top:1px solid var(--nw-border,#e2e8f0);margin:0;padding:0}
.nw-faq-item:last-child{border-bottom:1px solid var(--nw-border,#e2e8f0)}
.nw-faq--bordered .nw-faq-item{border:1px solid var(--nw-border,#e2e8f0);border-radius:calc(var(--nw-radius,.5rem)*.8);margin-bottom:8px}
.nw-faq--bordered .nw-faq-item:last-child{border-bottom:1px solid var(--nw-border,#e2e8f0);margin-bottom:0}
.nw-faq-question{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 0;font-size:15px;font-weight:600;cursor:pointer;list-style:none;user-select:none;-webkit-tap-highlight-color:transparent;transition:color .15s ease}
.nw-faq--bordered .nw-faq-question{padding:14px 16px}
.nw-faq-question::-webkit-details-marker{display:none}
.nw-faq-question::marker{display:none}
.nw-faq-question:hover{color:var(--nw-accent)}
.nw-faq-chevron{flex:none;display:flex;align-items:center;color:var(--nw-muted);transition:transform .2s ease}
.nw-faq-item[open] .nw-faq-chevron{transform:rotate(180deg)}
.nw-faq-answer{font-size:14px;line-height:1.65;color:var(--nw-muted,#64748b);margin:0;padding:0 0 14px;animation:nw-faq-in .2s ease}
.nw-faq--bordered .nw-faq-answer{padding:0 16px 14px}
@keyframes nw-faq-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.nw-faq-chevron,.nw-faq-answer{transition:none!important;animation:none!important}}
`;
