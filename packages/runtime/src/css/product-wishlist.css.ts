/** product-wishlist widget styles */
export const PRODUCT_WISHLIST_CSS = `
.nw-wish-btn{position:absolute;z-index:10;display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.85);backdrop-filter:blur(4px);border:none;cursor:pointer;padding:0;line-height:1;color:var(--nw-muted,#64748b);transition:transform .18s ease,background .18s ease,color .18s ease;-webkit-tap-highlight-color:transparent}
.nw-wish-btn:hover{transform:scale(1.1);background:rgba(255,255,255,.95)}
.nw-wish-btn:active{transform:scale(.92)}
.nw-wish-tr{top:10px;right:10px}
.nw-wish-br{bottom:10px;right:10px}
.nw-wish-btn svg{display:block;transition:transform .2s cubic-bezier(.2,.8,.2,1)}
.nw-wish-btn:hover svg{transform:scale(1.15)}
@media (prefers-reduced-motion:reduce){.nw-wish-btn,.nw-wish-btn svg{transition:none!important}}
`;
