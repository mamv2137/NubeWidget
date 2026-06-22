/** image-text widget styles */
export const IMAGE_TEXT_CSS = `
.nw-imgtext{display:grid;grid-template-columns:1fr 1fr;gap:32px;align-items:center;font-family:var(--nw-font,inherit);color:var(--nw-text);background:var(--nw-bg);padding:var(--nw-spacing,16px) 0}
.nw-imgtext--wide{grid-template-columns:3fr 2fr}
.nw-imgtext--reverse{direction:rtl}
.nw-imgtext--reverse>*{direction:ltr}
.nw-imgtext-img-col{border-radius:var(--nw-radius,.5rem);overflow:hidden;background:var(--nw-surface)}
.nw-imgtext-img{width:100%;height:auto;display:block;object-fit:cover;border-radius:var(--nw-radius,.5rem)}
.nw-imgtext-text-col{display:flex;flex-direction:column;gap:14px}
.nw-imgtext-heading{font-size:22px;font-weight:700;line-height:1.2;letter-spacing:-.02em;margin:0;color:var(--nw-text)}
.nw-imgtext-body{font-size:15px;line-height:1.7;color:var(--nw-muted,#64748b);margin:0;white-space:pre-wrap}
.nw-imgtext-cta{display:inline-flex;align-items:center;justify-content:center;padding:10px 22px;border-radius:calc(var(--nw-radius,.5rem)*.7);background:var(--nw-accent,#2563eb);color:var(--nw-accent-text,#fff);font:inherit;font-size:14px;font-weight:700;text-decoration:none;cursor:pointer;transition:filter .15s ease,transform .15s ease;align-self:flex-start}
.nw-imgtext-cta:hover{filter:brightness(.92);transform:translateY(-1px)}
.nw-imgtext-cta:active{transform:scale(.97)}
@media (max-width:640px){.nw-imgtext,.nw-imgtext--wide{grid-template-columns:1fr;direction:ltr}.nw-imgtext--reverse>*{direction:ltr}}
@media (prefers-reduced-motion:reduce){.nw-imgtext-cta{transition:none!important}}
`;
