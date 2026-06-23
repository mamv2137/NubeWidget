/** product-wishlist widget styles.
 *
 * The button is rendered inside a Nube SDK image slot which is already
 * position:absolute inside the Swiper gallery (z-index:999). No extra
 * absolute positioning is needed on the button itself — the slot handles it.
 * A small margin keeps the button away from the image edge.
 */
export const PRODUCT_WISHLIST_CSS = `
.nw-wish-btn{display:inline-flex;align-items:center;justify-content:center;margin:8px;width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.85);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);border:none;cursor:pointer;padding:0;line-height:1;color:#64748b;transition:transform .18s ease,background .18s ease;-webkit-tap-highlight-color:transparent;flex-shrink:0}
.nw-wish-btn:hover{transform:scale(1.1);background:rgba(255,255,255,.97)}
.nw-wish-btn:active{transform:scale(.92)}
.nw-wish-btn svg{display:block;transition:transform .2s cubic-bezier(.2,.8,.2,1)}
.nw-wish-btn:hover svg{transform:scale(1.12)}
@media (prefers-reduced-motion:reduce){.nw-wish-btn,.nw-wish-btn svg{transition:none!important}}
`;
