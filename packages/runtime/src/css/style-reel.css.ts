/** style-reel widget styles. */
export const STYLE_REEL_CSS = `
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
