// Family Lists – the one component behind the sidebar panel and the dashboard card.
// <family-lists-view> renders lists, categories, dialogs and (panel only) the settings page.
// Security: the DOM is built with createElement/textContent only – list texts can never become HTML.
// Only the integration's own websocket commands (family_lists/*) and Home Assistant's to-do services are used.
// The version query of this file (…/family-lists-view.js?v=0.3.0) is passed on, so an update never mixes old and new files.
const V = (/^\?v=\d{1,3}\.\d{1,3}\.\d{1,3}$/.exec(new URL(import.meta.url).search) || [''])[0]; // only ?v=x.y.z, nothing else
// eslint-disable-next-line no-unsanitized/method -- fixed relative path + validated version query (V)
const { ICON, MAXC, TXT, ago, cardConfig, columnCount, fmt, groupItems, masonry, moveList, pickList, visibleLists } = await import(`./family-lists-logic.js${V}`);
// eslint-disable-next-line no-unsanitized/method -- fixed relative path + validated version query (V)
const ST = await import(`./family-lists-style.js${V}`);

const SAFE_ATTR = /^(class|id|role|title|icon|type|placeholder|value|maxlength|enterkeyhint|tabindex|disabled|for|name|autocomplete|inputmode|aria-[a-z]+|data-[a-z-]+)$/;

/** h('div', {class: 'x', onclick: fn}, 'text', child) – strings become text nodes, never HTML. */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.entries(v).forEach(([p, val]) => el.style.setProperty(p, String(val)));
    else if (k === 'value') el.value = String(v);
    else if (SAFE_ATTR.test(k)) el.setAttribute(k, v === true ? '' : String(v));
  }
  const add = (c) => {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(add); return; }
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  kids.forEach(add);
  return el;
}
const icon = (name) => h('ha-icon', { icon: ICON(name) });
const DOMAIN = /^[a-z0-9_]{1,64}$/;
/**
 * Official integration logo, the same Home Assistant shows under Devices & services. The URL is built only from the
 * validated integration domain (never from list data); on any load error the list icon is shown instead.
 */
function srcIcon(src, fallback, dark) {
  if (!src || !DOMAIN.test(src.domain || '')) return icon(fallback);
  const img = document.createElement('img');
  img.className = 'src'; img.alt = ''; img.loading = 'lazy'; img.referrerPolicy = 'no-referrer'; img.decoding = 'async';
  img.src = `https://brands.home-assistant.io/_/${src.domain}/${dark ? 'dark_' : ''}icon.png`;
  img.addEventListener('error', () => img.replaceWith(icon(fallback)), { once: true });
  return img;
}

const CSS = `
:host{display:block;
  --pri:var(--fl-accent,#03a9f4);--onpri:var(--fl-on-accent,#fff);--bg:var(--fl-bg0,#fafafa);--card:var(--fl-bg1,#fff);
  --text:var(--fl-text,#212121);--sec:var(--fl-text2,#727272);--div:var(--fl-line,rgba(0,0,0,.12));
  --chip:var(--fl-bg2,#f2f2f2);--chip2:var(--fl-bg3,#eee);--ok:var(--success-color,#43a047);--err:var(--error-color,#db4437);--warn:var(--warning-color,#ffa000);
  --rad:var(--fl-radius,12px);--row:54px;--chiph:40px;--gap:12px;--pad:16px;--fs:15px;
  color:var(--text);font-family:var(--fl-font,var(--ha-font-family-body,Roboto,sans-serif));font-size:14px;line-height:1.45}
:host([mode=card]){--row:60px;--chiph:48px;--fs:17px;height:100%}
:host([mode=card][compact]){--row:48px;--chiph:44px;--gap:8px;--pad:12px;--fs:15px}
*{box-sizing:border-box}
button{font:inherit;color:inherit}
ha-icon{--mdc-icon-size:20px;display:inline-flex}
.root{min-height:100%}
:host([mode=panel]) .root,:host([pagebg]) .root{background:var(--fl-page,var(--bg));background-attachment:fixed}
.wrap{display:flex;flex-direction:column;height:100%;min-height:0;min-width:0;container-type:inline-size}
.bar{position:sticky;top:0;z-index:4;display:flex;align-items:center;gap:4px;height:var(--header-height,56px);padding:0 8px 0 4px;
  background:var(--app-header-background-color,var(--pri));color:var(--app-header-text-color,#fff);border-bottom:var(--app-header-border-bottom,none);flex:none}
:host([themed]) .bar{background:color-mix(in srgb,var(--card) 82%,transparent);color:var(--text);border-bottom:1px solid var(--div);backdrop-filter:blur(14px)}
:host([mode=panel]) .bar{background:var(--card);color:var(--text);border-bottom:1px solid var(--div)}
/* shared design (2026-12-14): one app header for all apps, 3 px accent line (violet, magenta, orange, teal) */
:host([mode=panel]) .bar::after{content:"";position:absolute;left:0;right:0;bottom:-3px;height:3px;background:linear-gradient(90deg,#8a2be2,#e0008f,#f57200,#00a38c);pointer-events:none}
:host([mode=panel]) .bar .pill{border-color:var(--div);color:var(--sec)}
.mback{position:fixed;inset:0;z-index:5;background:transparent}
.mmenu{position:fixed;right:8px;top:calc(var(--header-height,56px) + 6px);z-index:6;min-width:220px;padding:6px;border-radius:12px;background:var(--card);color:var(--text);border:1px solid var(--div);box-shadow:0 6px 22px rgba(0,0,0,.22)}
.mmenu button{display:flex;align-items:center;gap:12px;width:100%;min-height:44px;padding:0 12px;border:0;border-radius:8px;background:none;cursor:pointer;text-align:left}
.mmenu button:hover,.mmenu button:focus-visible{background:color-mix(in srgb,var(--text) 8%,transparent)}
.mmenu button[disabled]{opacity:.5;cursor:default}
.cbb{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;margin:-10px -10px -10px -10px;border:0;background:none;padding:0;cursor:pointer;flex:none;border-radius:50%}
.txb{border:0;background:none;padding:6px 0;text-align:left;cursor:pointer;color:inherit;min-height:40px}
.bar h1{margin:0 0 0 12px;font-size:20px;font-weight:400;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.menu{display:flex}
.hb{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border:0;border-radius:50%;background:transparent;color:inherit;cursor:pointer}
.pill{display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 12px;border-radius:999px;border:1px solid color-mix(in srgb,currentColor 40%,transparent);background:transparent;color:inherit;font-size:12px;cursor:pointer;white-space:nowrap}
.pill.error{background:var(--err);border-color:var(--err);color:#fff}
.pill ha-icon{--mdc-icon-size:16px}
.top .pill,.top .hb{min-height:var(--chiph);color:var(--sec);border-color:var(--div)}
.top .hb{width:var(--chiph);height:var(--chiph);border:1px solid var(--div);background:var(--card)}
.top .pill{padding:0 14px;font-size:13px;background:var(--card)}
.top .pill.ok{color:var(--ok)}.top .pill.error{color:#fff;background:var(--err)}
.page{max-width:1150px;width:100%;margin:0 auto;padding:var(--pad)}
:host([mode=card]) .page{max-width:none;padding:var(--pad) var(--pad) calc(var(--pad) + 8px)}
.scroll{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.top{display:flex;align-items:flex-start;gap:8px;flex:none;padding:var(--pad) var(--pad) 0}
.top .chips{flex:1;margin:0}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 var(--gap)}
.ch{display:inline-flex;align-items:center;gap:6px;min-height:var(--chiph);max-width:100%;padding:4px 8px 4px 12px;border-radius:999px;border:1px solid var(--div);background:var(--card);color:var(--text);font-size:14px;cursor:pointer;-webkit-tap-highlight-color:transparent;backdrop-filter:var(--fl-blur,none)}
:host([mode=card]) .ch{font-size:15px;padding:4px 10px 4px 16px}
.ch .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:240px}
.ch em{font-style:normal;font-size:12px;min-width:22px;padding:1px 7px;border-radius:999px;background:var(--chip);color:var(--sec);text-align:center}
.ch.on{border-color:var(--pri);background:color-mix(in srgb,var(--pri) 16%,var(--card));color:var(--pri);font-weight:600}
.ch.on em{background:var(--pri);color:var(--onpri)}
.ch ha-icon{--mdc-icon-size:18px}
.card{position:relative;background:var(--card);border-radius:var(--rad);border:1px solid var(--div);box-shadow:var(--fl-glow,none);padding:var(--pad);margin:0 0 var(--gap);min-width:0;backdrop-filter:var(--fl-blur,none);-webkit-backdrop-filter:var(--fl-blur,none);overflow:hidden}
.card::before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:var(--fl-band,none);pointer-events:none}
.card.tint{--tc:var(--cc,var(--pri));background:linear-gradient(135deg,color-mix(in srgb,var(--tc) 20%,var(--card)),color-mix(in srgb,var(--tc) 7%,var(--card)) 70%);border-color:color-mix(in srgb,var(--tc) 35%,var(--div))}
.card.tint::before{background:var(--tc);height:4px}
.wm{position:absolute;right:-14px;bottom:-18px;color:var(--tc);opacity:.10;pointer-events:none;--mdc-icon-size:120px}
.chead{position:relative;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.ci{width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex:none;background:color-mix(in srgb,var(--c,var(--pri)) 18%,transparent);color:var(--c,var(--pri))}
.ci.solid{background:var(--c);color:#fff;box-shadow:0 2px 10px color-mix(in srgb,var(--c) 45%,transparent)}
.ci ha-icon{--mdc-icon-size:19px}
.ct{flex:1 1 160px;min-width:0}
.chead h3{margin:0;font-size:16px;font-weight:600;line-height:1.3;overflow-wrap:anywhere}
.chead small{display:block;font-size:12px;color:var(--sec)}
.acts{display:flex;gap:8px;flex-wrap:wrap}
.desc{margin:4px 0 0 46px;font-size:12px;color:var(--sec)}
.b{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;padding:6px 14px;border-radius:999px;border:1px solid var(--div);background:var(--card);color:var(--text);font-size:14px;font-weight:500;cursor:pointer;white-space:nowrap;max-width:100%}
:host([mode=card]) .b{min-height:44px;padding:6px 18px}
.b:hover{border-color:var(--pri)}.b:focus-visible,.ch:focus-visible,.ib:focus-visible,.it:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
.b.p{background:var(--fl-grad,var(--pri));border-color:transparent;color:var(--onpri)}
.b.ghost{border-color:transparent;background:transparent;color:var(--pri);padding-left:8px}
.b[disabled]{opacity:.5;cursor:default}
.b ha-icon{--mdc-icon-size:18px}
.addr{display:flex;gap:8px;margin-top:12px}
.inp{flex:1;min-width:0;height:44px;border-radius:calc(var(--rad) * .7);border:1px solid var(--div);background:var(--chip);color:var(--text);font:inherit;font-size:16px;padding:0 14px;outline:none}
:host([mode=card]) .inp{height:52px;font-size:17px}
.inp:focus{border-color:var(--pri)}
.addb{flex:none;width:48px;height:44px;border-radius:calc(var(--rad) * .7);border:0;background:var(--fl-grad,var(--pri));color:var(--onpri);cursor:pointer}
:host([mode=card]) .addb{width:60px;height:52px}
.grid{display:grid;gap:var(--gap);grid-template-columns:repeat(auto-fill,minmax(min(300px,100%),1fr));align-items:start}
.grid.c1{grid-template-columns:1fr}.grid.c2{grid-template-columns:repeat(2,minmax(0,1fr))}.grid.c3{grid-template-columns:repeat(3,minmax(0,1fr))}
.grid .card{margin:0}
.lgroup{position:relative;display:flex;flex-direction:column;border-radius:calc(var(--rad) * .85);background:color-mix(in srgb,var(--chip) 85%,transparent);border:1px solid var(--div);margin:12px 0 0;overflow:hidden}
.lrow{position:relative;display:flex;align-items:center;gap:12px;min-height:var(--row);padding:8px 14px;border-top:1px solid var(--div);min-width:0;flex-wrap:wrap}
.lrow:first-child{border-top:0}
.lic{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;flex:none;background:color-mix(in srgb,var(--c,var(--sec)) 16%,transparent);color:var(--c,var(--sec));border:0;padding:0}
button.lic{cursor:pointer;outline:1px dashed color-mix(in srgb,var(--c,var(--sec)) 50%,transparent)}
.lic ha-icon{--mdc-icon-size:18px}
.ltx{flex:1 1 140px;min-width:0;display:flex;flex-direction:column;gap:2px}
.ltx b{font-weight:600;font-size:14px;line-height:1.25;overflow-wrap:anywhere}
.ltx small{font-size:12px;line-height:1.35;color:var(--sec);overflow-wrap:anywhere}
.lend{margin-left:auto;flex:0 1 auto;max-width:100%;display:flex;align-items:center;gap:6px}
.it{cursor:pointer;-webkit-tap-highlight-color:transparent;flex-wrap:nowrap;user-select:none;transition:background .2s}
.it:hover{background:color-mix(in srgb,var(--cc,var(--pri)) 7%,transparent)}
.it:active{background:color-mix(in srgb,var(--cc,var(--pri)) 14%,transparent)}
.cb{width:24px;height:24px;border-radius:50%;border:2px solid var(--sec);flex:none;display:flex;align-items:center;justify-content:center}
:host([mode=card]) .cb{width:28px;height:28px}
.it.done .cb{background:var(--ok);border-color:var(--ok)}
.it.done .cb::after{content:"";width:6px;height:11px;border:solid #fff;border-width:0 2.5px 2.5px 0;transform:translateY(-1px) rotate(45deg)}
.dot{width:8px;height:8px;border-radius:50%;flex:none;background:var(--cc,var(--pri));opacity:.75}
.tx{flex:1;min-width:0;font-size:var(--fs);line-height:1.3;overflow-wrap:anywhere;transition:color .25s,opacity .25s}
.it.done .tx{color:var(--sec);text-decoration:line-through;text-decoration-thickness:2px;opacity:.7}
.it.done .dot{opacity:.25}
.it.fading{animation:flash .5s ease-out var(--el,0ms) both}
@keyframes flash{0%{background:color-mix(in srgb,var(--cc,var(--pri)) 35%,transparent)}100%{background:transparent}}
.prog{position:absolute;left:0;bottom:0;height:3px;width:100%;background:var(--cc,var(--pri));transform-origin:left;animation:shrink var(--hide,5s) linear var(--el,0ms) forwards;opacity:.8}
@keyframes shrink{from{transform:scaleX(1)}to{transform:scaleX(0)}}
@media (prefers-reduced-motion:reduce){.it.fading{animation:none}.prog{animation-duration:0s;opacity:.4}}
.ib{width:44px;height:44px;flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:10px;border:1px solid transparent;background:transparent;color:var(--sec);cursor:pointer}
.ib:hover{border-color:var(--div);color:var(--text)}
.ib[disabled]{opacity:.3;cursor:default}
.sect{margin:16px 2px 4px;font:700 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--sec)}
.mseg{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;padding:4px;border-radius:14px;background:var(--chip);min-width:228px}
.mseg button{min-height:34px;border:0;border-radius:10px;background:transparent;color:var(--sec);font-size:13px;padding:0 8px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mseg button[aria-pressed="true"]{background:var(--card);color:var(--text);box-shadow:0 2px 8px rgba(0,0,0,.15);font-weight:600}
.mseg button[aria-pressed="true"].web{color:var(--pri)}
.mseg.n4{min-width:200px}.mseg.n2{min-width:140px}
.ord{display:flex;gap:2px;flex:none}
.hint{margin:8px 2px 0;font-size:12px;color:var(--sec)}
.note{margin:12px 0 0;padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--pri) 12%,var(--card));color:var(--text);font-size:12px}
.empty{text-align:center;color:var(--sec);padding:32px 12px}
.empty>ha-icon{--mdc-icon-size:48px;color:var(--pri);margin-bottom:8px}
.empty b{display:block;color:var(--text);font-size:16px;font-weight:600;margin-bottom:4px}
.empty .b{margin-top:16px}
.ld{width:24px;height:24px;margin:24px auto;border-radius:50%;border:3px solid var(--div);border-top-color:var(--pri);animation:sp .8s linear infinite}
.b .ld{width:16px;height:16px;margin:0;border-width:2px}
@keyframes sp{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.ld{animation-duration:2.4s}}
.dhead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dhead .b.ghost{color:var(--sec)}
.sp{flex:1}
.msg{position:fixed;left:50%;transform:translateX(-50%);bottom:24px;z-index:9;max-width:calc(100vw - 32px);padding:10px 16px;border-radius:12px;background:var(--text);color:var(--bg);font-size:14px;box-shadow:0 4px 16px rgba(0,0,0,.25)}
.msg.e{background:var(--err);color:#fff}
.ov{position:fixed;inset:0;z-index:8;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center}
.ov.pick{background:rgba(0,0,0,.25);align-items:flex-start;justify-content:flex-end;padding:60px 12px 12px}
.dlg{width:min(640px,100%);max-height:85vh;overflow:auto;background:var(--fl-pop,var(--card));color:var(--text);border:1px solid var(--div);border-radius:16px 16px 0 0;padding:16px;box-shadow:0 12px 40px rgba(0,0,0,.35)}
.ov.pick .dlg{width:min(420px,100%);border-radius:16px;max-height:calc(100vh - 80px)}
@media (min-width:700px){.ov:not(.pick){align-items:flex-start;padding-top:80px}.dlg{border-radius:16px}}
.dlg h3{margin:0 0 4px;font-size:16px;font-weight:600;overflow-wrap:anywhere}
.dlg .sub{font-size:12px;color:var(--sec);margin-bottom:12px;overflow-wrap:anywhere}
.opts{display:flex;flex-wrap:wrap;gap:8px}
.er{display:flex;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap}
.er .inp{height:44px;font-size:15px;min-width:120px}
.ea{display:flex;gap:8px;margin-top:16px;align-items:center;flex-wrap:wrap}
.ipick{width:100%;display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:12px;background:var(--chip);margin:-2px 0 8px}
.igrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(40px,1fr));gap:6px}
.igrid button,.cgrid button{height:40px;border-radius:10px;border:1px solid var(--div);background:var(--card);color:var(--text);cursor:pointer;display:flex;align-items:center;justify-content:center}
.igrid button[aria-pressed="true"],.cgrid button[aria-pressed="true"]{outline:2px solid var(--pri);outline-offset:1px}
.cgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(40px,1fr));gap:6px}
.cgrid button{background:var(--sw);border-color:transparent;color:#fff;font-size:11px}
.cgrid button.auto{background:var(--card);color:var(--sec);border-color:var(--div)}
.cmp{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px}
.cmp ol{margin:6px 0 0;padding-left:20px;font-size:13px;color:var(--text)}.cmp b{font-size:12px;color:var(--sec)}
.chk{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:14px;cursor:pointer}
.chk input{width:20px;height:20px;accent-color:var(--pri)}
.tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px;margin:10px 0}
.tg{display:flex;flex-direction:column;gap:6px;padding:6px;border-radius:12px;border:1px solid var(--div);background:var(--card);cursor:pointer;color:var(--text);font-size:12px;font-weight:500;align-items:stretch;text-align:center}
.tg[aria-pressed="true"]{outline:2px solid var(--pri);outline-offset:1px}
.mini{display:block;height:64px;border-radius:8px;padding:6px;overflow:hidden;background:var(--m-page)}
.mini i{display:block;border-radius:5px;background:var(--m-bg1);border:1px solid var(--m-line);backdrop-filter:var(--m-blur);height:12px;margin-bottom:4px}
.mini i:first-child{display:flex;justify-content:flex-end;padding:2px}
.mini i:first-child::after{content:"";width:16px;height:6px;border-radius:3px;background:var(--m-grad)}
.mini i.t{height:20px;display:grid;grid-template-columns:10px 1fr 1fr;gap:3px;padding:3px}
.mini i.t::before{content:"";border-radius:50%;background:var(--m-accent)}
.mini i.t::after{content:"";border-radius:2px;background:var(--m-accent);opacity:.8}
@container (max-width:600px){
  .top .pill span{display:none}.top .pill{padding:0 12px}
  .grid.c2,.grid.c3{grid-template-columns:1fr}.chead .acts{width:100%}.chead .acts .b{flex:1}.ch .nm{max-width:160px}
}
@media (max-width:600px){
  .page{padding:12px}.grid,.grid.c2,.grid.c3{grid-template-columns:1fr}.chead .acts{width:100%}.chead .acts .b{flex:1}
  .lend.wide{order:3;width:100%;margin-left:0}.lend.wide .mseg{flex:1;min-width:0}.ord{order:2;margin-left:auto}.ltx{flex-basis:0}
  .ch .nm{max-width:200px}.desc{margin-left:0}.cmp{grid-template-columns:1fr}
}.qrbox{display:flex;justify-content:center;margin:8px 0 12px}
.qr{width:min(260px,70vw);height:auto;border-radius:12px;display:block}
.pcode{text-align:center;font:700 30px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.2em;margin:4px 0}
.pleft{text-align:center;color:var(--sec);font-size:13px;margin-bottom:8px}
img.src{width:20px;height:20px;object-fit:contain;display:block;flex:none}
.ch img.src{width:18px;height:18px}
.ci.srcb,.lic.srcb{background:var(--fl-bg2,#f2f2f2)}
.ci.srcb img.src{width:26px;height:26px}
.mas{display:grid;grid-template-columns:repeat(var(--n,1),minmax(0,1fr));gap:var(--gap);align-items:start}
.mcol{display:flex;flex-direction:column;gap:var(--gap);min-width:0}
.mcol .card{margin:0}
`;

class FamilyListsView extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._cfg = cardConfig({});
    this._panel = false;
    this._view = 'lists';
    this._key = 'family_lists_sel';
    this._fading = new Map(); // uid -> timer: ticked off, still visible until the delay is over
  }

  /** {panel: true} for the sidebar panel, else card options (see cardConfig). */
  setConfig(cfg, panel = false) {
    this._panel = !!panel;
    this._cfg = cardConfig(cfg);
    this._key = this._panel ? 'family_lists_sel' : `family_lists_card_sel${this._cfg.list ? '_' + this._cfg.list : ''}`;
    try { this._sel = localStorage.getItem(this._key) || null; } catch (e) { this._sel = null; }
    this.setAttribute('mode', this._panel ? 'panel' : 'card');
    this.toggleAttribute('compact', !this._panel && this._cfg.compact);
    this.toggleAttribute('pagebg', !this._panel && this._cfg.page_background);
    if (this._snap) { this._resubItems(); this._render(); }
  }

  set hass(h) {
    const first = !this._hass; const dark = !!(h && h.themes && h.themes.darkMode);
    const darkChanged = this._hass && dark !== this._haDark;
    this._hass = h; this._haDark = dark;
    if (this._menu) this._menu.hass = h;
    if (first) { this._connect(); this._askPlaner(h); } else if (darkChanged) this._render();
  }
  /** Design of the Family Planer over its public websocket command (no access to its internals). */
  _askPlaner(h) {
    if (!h || !h.callWS) return;
    h.callWS({ type: 'family_planer/design' }).then((r) => {
      const t = r && ST.THEME_KEYS.includes(r.theme) ? r.theme : 'ha';
      this._planer = [t, 'standard']; this._render();
    }).catch(() => { this._planer = null; });
  }
  set narrow(n) { this._narrow = n; if (this._menu) this._menu.narrow = n; }
  connectedCallback() {
    if (this._hass && !this._snapSub) this._connect();
    if (!this._ro && typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver((entries) => {
        const w = entries[0] ? entries[0].contentRect.width : 0;
        const before = columnCount(this._width); this._width = w;
        if (columnCount(w) !== before && this._snap) this._render(); // re-layout only when the column count changes
      });
      this._ro.observe(this);
    }
  }
  disconnectedCallback() { if (this._ro) { this._ro.disconnect(); this._ro = null; } this._unsubSnap(); this._unsubItems(); this._fading.forEach((f) => clearTimeout(f.t)); this._fading.clear(); }

  get T() { return TXT[(this._snap && this._snap.lang) === 'en' ? 'en' : 'de']; }
  get lang() { return (this._snap && this._snap.lang) === 'en' ? 'en' : 'de'; }
  _lists() { return visibleLists((this._snap && this._snap.lists) || [], this._panel ? null : this._cfg); }
  _cur() { return pickList(this._lists(), this._sel, this._panel ? '' : this._cfg.start_list); }
  _set() { return this._pendingSet || (this._snap && this._snap.settings) || { lists: [], max_categories: 10 }; }
  _admin() { return !!(this._snap && this._snap.admin); }
  /** Pairing: admins and the users an admin chose in the options ("Pairing allowed for"); the server decides. */
  _canPair() { return !!(this._snap && this._snap.can_pair); }
  _display() {
    const s = (this._snap && this._snap.settings) || {};
    const card = this._panel ? {} : this._cfg;
    return {
      cc: card.category_colors || s.category_colors || 'icon',
      hide: ST.hideAfter(card.hide_done_after !== '' && card.hide_done_after != null ? card.hide_done_after : s.hide_done_after),
      checkbox: !this._panel && !!card.show_checkbox,
      picker: this._panel || card.theme_picker !== false,
    };
  }
  _theme() {
    const s = (this._snap && this._snap.settings) || {};
    const card = this._panel ? {} : { theme: this._cfg.theme || '', style: this._cfg.style || '' };
    return ST.resolveTheme({ card, user: (this._snap && this._snap.user_prefs) || {}, setting: s, planer: this._planer || null });
  }
  _dark(theme) { return theme === 'ha' ? !!this._haDark : ST.DARK_THEMES.includes(theme); }
  _applyTheme() {
    const { theme, style } = this._theme();
    const vars = ST.themeVars(theme, style);
    Object.entries(vars).forEach(([k, v]) => this.style.setProperty(k, v));
    this.toggleAttribute('themed', theme !== 'ha');
    this._isDark = this._dark(theme);
    return { theme, style };
  }

  // ------------------------------------------------------------------ data
  _connect() {
    if (!this._hass || this._snapSub || !this.isConnected) return;
    this._snapSub = this._hass.connection.subscribeMessage((m) => {
      this._snap = m; this._pendingSet = null; this._checkOpt(); this._resubItems(); this._render();
    }, { type: 'family_lists/subscribe' }).catch((e) => { this._fatal = (e && e.message) || String(e); this._render(); });
    this._render();
  }
  _unsubSnap() { if (this._snapSub) { this._snapSub.then((u) => u && u()).catch(() => {}); this._snapSub = null; } }
  _unsubItems() { if (this._itemSub) { this._itemSub.then((u) => u && u()).catch(() => {}); this._itemSub = null; this._itemEnt = null; } }
  _resubItems() {
    const l = this._cur(); if (!this._hass || !l) { this._unsubItems(); return; }
    if (this._itemEnt === l.id) return;
    this._unsubItems(); this._items = null; this._err = null; this._itemEnt = l.id;
    this._itemSub = this._hass.connection.subscribeMessage((m) => { this._items = m.items || []; this._rememberPos(); this._render(); },
      { type: 'todo/item/subscribe', entity_id: l.id }).catch((e) => { this._err = (e && e.message) || String(e); this._render(); });
  }
  _checkOpt() {
    const p = this._pend; if (!p) return;
    ((this._snap && this._snap.lists) || []).forEach((x) => {
      const w = p[x.id]; if (!w) return;
      const r = x.opt_result;
      const fin = !x.busy && r && r.at && r.at !== w.prev;
      if (!fin && Date.now() - w.t < 120000) return;
      delete p[x.id];
      if (!fin) return;
      if (!r.ok) { this._flash(this.T.err + this.T.slow, true); return; }
      const parts = [];
      if (r.created && r.created.length) parts.push(fmt(this.T.created, { x: r.created.join(', ') }));
      if (r.removed && r.removed.length) parts.push(fmt(this.T.removed, { x: r.removed.join(', ') }));
      this._flash(parts.join(' · ') || this.T.nothing);
    });
  }
  _flash(msg, err) { this._msg = msg; this._msgErr = !!err; this._render(); clearTimeout(this._mt); this._mt = setTimeout(() => { this._msg = ''; this._render(); }, 3500); }
  _fail(e) { this._flash(e && e.code === 'cooldown' ? this.T.wait : this.T.err + ((e && e.message) || e), true); }
  _svc(service, data) { const l = this._cur(); return this._hass.callService('todo', service, data, { entity_id: l.id }).catch((e) => this._fail(e)); }
  _ws(type, data) { return this._hass.connection.sendMessagePromise({ type, ...data }); }
  _nav(path) { history.pushState(null, '', path); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }

  // ------------------------------------------------------------------ actions
  _select(id) { this._sel = id; try { localStorage.setItem(this._key, id); } catch (e) { /* private mode */ } this._move = null; this._showDone = false; this._resubItems(); this._render(); }
  _add() {
    const v = (this._draft || '').trim(); if (!v || !this._cur()) return;
    this._draft = ''; this._svc('add_item', { item: v.slice(0, 255) }); this._render();
  }
  /** Position of every open item, so a ticked item keeps its place while it fades out. */
  _rememberPos() {
    this._pos = this._pos || new Map();
    (this._items || []).forEach((i, n) => { if (i.status === 'needs_action') this._pos.set(i.uid, n); });
  }

  /** Tap: ticks off at once in Home Assistant; the row stays visible for the chosen delay (tap again = undo). */
  _toggle(item) {
    const hide = this._display().hide;
    if (this._fading.has(item.uid)) {
      clearTimeout(this._fading.get(item.uid).t); this._fading.delete(item.uid);
      this._svc('update_item', { item: item.uid, status: 'needs_action' });
      this._render();
      return;
    }
    if (item.status === 'completed') { this._svc('update_item', { item: item.uid, status: 'needs_action' }); return; }
    if (hide > 0) this._fading.set(item.uid, { start: Date.now(), t: setTimeout(() => { this._fading.delete(item.uid); this._render(); }, hide * 1000) });
    this._svc('update_item', { item: item.uid, status: 'completed' });
    this._render();
  }
  /**
   * "Clear done": removes the done items in small batches. Some lists (CalDAV/iCloud) fail the whole
   * remove_completed_items call when one of many lookups times out – then nothing was removed and the items came back.
   */
  async _clearDone(l, done) {
    const uids = done.map((i) => i.uid).filter((u) => typeof u === 'string');
    if (!uids.length || this._clearing) return;
    this._clearing = true; this._flash(fmt(this.T.clearing, { n: uids.length })); this._render();
    let ok = 0; let bad = 0;
    for (let n = 0; n < uids.length; n += 10) {
      const part = uids.slice(n, n + 10);
      try { await this._hass.callService('todo', 'remove_item', { item: part }, { entity_id: l.id }); ok += part.length; } catch (e) {
        for (const u of part) { // one by one, so one stubborn item does not keep the others
          try { await this._hass.callService('todo', 'remove_item', { item: u }, { entity_id: l.id }); ok += 1; } catch (e2) { bad += 1; }
        }
      }
    }
    // some lists (e.g. Alexa) report success but keep completed items: whatever is still there after the
    // refresh is hidden here, in the card and on the web page
    await new Promise((r) => setTimeout(r, 4000));
    const left = new Set((this._items || []).filter((i) => i.status === 'completed').map((i) => i.uid));
    const stuck = uids.filter((u) => left.has(u));
    this._clearing = false;
    if (stuck.length) {
      try { await this._ws('family_lists/hide_done', { list_id: l.id, uids: stuck }); } catch (e) { /* shown below */ }
      this._flash(fmt(this.T.clearHidden, { n: stuck.length }));
    } else this._flash(bad ? fmt(this.T.clearPart, { n: ok, m: bad }) : fmt(this.T.cleared, { n: ok }), !!bad);
    this._render();
  }

  _assign(l, cat) {
    const item = this._move; this._move = null; this._render();
    this._ws('family_lists/assign', { list_id: l.id, item, category_id: cat.id }).then(() => this._flash(fmt(this.T.learned, { i: item, c: cat.name }))).catch((e) => this._fail(e));
  }
  _optimize(l) {
    this._pend = this._pend || {};
    if (l.busy || this._pend[l.id]) return;
    this._pend[l.id] = { prev: (l.opt_result && l.opt_result.at) || '', t: Date.now() }; this._render();
    this._ws('family_lists/optimize', { list_id: l.id }).catch((e) => { delete this._pend[l.id]; this._fail(e); });
  }
  _saveCats(l) {
    const list = this._edit.filter((c) => (c.name || '').trim()).map((c) => ({ id: c.id, name: c.name.trim().slice(0, 40), icon: ICON(c.icon), color: ST.COLOR_KEYS.includes(c.color) ? c.color : '' }));
    this._edit = null; this._store = null; this._render();
    this._ws('family_lists/categories', { list_id: l.id, categories: list }).catch((e) => this._fail(e));
  }
  _storeOrder(l, apply) {
    const reset = !!(this._store && this._store.reset);
    this._ws('family_lists/store_order', { list_id: l.id, apply, reset_names: reset }).then((r) => {
      if (apply) { this._store = null; this._edit = null; this._flash(this.T.applied); return; }
      this._store = { reset, before: r.before, after: r.after }; this._render();
    }).catch((e) => this._fail(e));
  }
  _saveSettings(next) {
    this._pendingSet = next; this._render();
    const modes = {}; next.lists.forEach((r) => { modes[r.id] = r.mode; });
    const extra = {};
    ['store_order', 'theme', 'style', 'category_colors', 'hide_done_after', 'device_idle', 'web_decoy'].forEach((k) => { if (next[k] !== undefined) extra[k] = next[k]; });
    this._ws('family_lists/settings', { modes, order: next.lists.map((r) => r.id), max_categories: next.max_categories, ...extra })
      .catch((e) => { this._pendingSet = null; this._fail(e); });
  }
  _pickTheme(theme, style) {
    const prefs = { ...((this._snap && this._snap.user_prefs) || {}) };
    if (theme !== undefined) prefs.theme = theme; if (style !== undefined) prefs.style = style;
    if (this._snap) this._snap.user_prefs = prefs;
    this._render();
    this._ws('family_lists/user_prefs', { theme: prefs.theme || null, style: prefs.style || null }).catch((e) => this._fail(e));
  }
  _go(view) { this._more = false; this._view = view; this._devices = null; this._move = null; this._edit = null; this._picker = false; this._render(); const s = this.shadowRoot.querySelector('.scroll'); if (s) s.scrollTop = 0; window.scrollTo(0, 0); }

  // ------------------------------------------------------------------ building blocks
  _syncPill() {
    const T = this.T; const sync = (this._snap && this._snap.sync) || { state: 'off' };
    if (sync.state === 'off' || (!this._panel && !this._cfg.show_sync_status)) return null;
    return h('button', { class: `pill ${sync.state}`, title: T.syncnow, 'aria-label': T.syncnow, onclick: () => this._ws('family_lists/sync_now', {}).catch((e) => this._fail(e)) },
      icon(sync.state === 'error' ? 'mdi:cloud-alert' : 'mdi:cloud-check-outline'), h('span', null, T.sync[sync.state] || ''));
  }
  /** Panel header: the ⋮ menu holds the list tools (categories, optimise), phone pairing and the design picker. */
  _moreItems(l) {
    const T = this.T; const it = [];
    const close = (fn) => () => { this._more = false; fn(); };
    if (this._view === 'lists' && l && l.available !== false) {
      const busy = !!(l.busy || (this._pend && this._pend[l.id]));
      it.push(['mdi:shape-outline', T.cats, close(() => { this._edit = l.categories.map((c) => ({ ...c, ...(c.color ? {} : { color: '' }) })); this._store = null; this._render(); }), false]);
      it.push(['mdi:auto-fix', T.optimize, close(() => { this._render(); this._optimize(l); }), busy]);
    }
    if (this._pairBtn()) it.push(['mdi:cellphone-link', T.pairBtn, close(() => this._openPair()), false]);
    if (this._pickerBtn()) it.push(['mdi:palette', T.design, close(() => { this._picker = true; this._render(); }), false]);
    return it;
  }
  _moreBtn(l) {
    if (!this._moreItems(l).length) return null;
    return h('button', { class: 'hb', title: this.T.more, 'aria-label': this.T.more, 'aria-haspopup': 'menu', 'aria-expanded': String(!!this._more), onclick: () => { this._more = !this._more; this._render(); } }, icon('mdi:dots-vertical'));
  }
  _moreMenu(l) {
    return h('div', { class: 'mmenu', role: 'menu', onkeydown: (e) => { if (e.key === 'Escape') { this._more = false; this._render(); } } },
      this._moreItems(l).map(([ic, label, fn, dis]) => h('button', { role: 'menuitem', disabled: dis, onclick: fn }, icon(ic), label)));
  }
  _pickerBtn() {
    if (!this._display().picker || !this._snap) return null;
    return h('button', { class: 'hb', title: this.T.design, 'aria-label': this.T.design, onclick: () => { this._picker = true; this._render(); } }, icon('mdi:palette'));
  }
  _pairBtn() {
    const s = this._snap && this._snap.settings;
    if (!s || s.web_mode !== 'device' || !this._canPair() || (!this._panel && !this._cfg.show_pair)) return null; // admins + users chosen in the options
    return h('button', { class: 'hb', title: this.T.pairBtn, 'aria-label': this.T.pairBtn, onclick: () => this._openPair() }, icon('mdi:cellphone-link'));
  }

  /** Opens the dialog: first a name (required), then the code. */
  _openPair() { this._stopPairTimer(); this._pair = { name: '', ask: true }; this._render(); }

  _newPair(name) {
    this._stopPairTimer();
    const n = String(name || '').trim();
    if (!n) { this._pair = { name: '', ask: true }; this._render(); return; }
    this._pair = { name: n, busy: true };
    this._render();
    this._ws('family_lists/pair', { name: n.slice(0, 40) }).then((r) => {
      if (!this._pair) return;
      this._pair = { name: n, ...r };
      this._render();
      this._pairTimer = setInterval(() => {
        const el = this.shadowRoot.querySelector('.pleft');
        if (!this._pair || !el) { this._stopPairTimer(); return; }
        const left = Math.max(0, this._pair.exp - Math.floor(Date.now() / 1000));
        el.textContent = left ? fmt(this.T.pairLeft, { m: Math.floor(left / 60), s: String(left % 60).padStart(2, '0') }) : this.T.pairGone;
        if (!left) { this._stopPairTimer(); this._render(); }
      }, 1000);
    }).catch(() => { if (this._pair) { this._pair = { name: n, error: true }; this._render(); } });
  }

  _stopPairTimer() { if (this._pairTimer) { clearInterval(this._pairTimer); this._pairTimer = null; } }

  /** QR code from Home Assistant (rows of 0/1) drawn as one SVG path – built with DOM calls, no markup strings. */
  _qrSvg(rows) {
    const NS = 'http://www.w3.org/2000/svg'; const n = rows.length; const q = 4;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${n + 2 * q} ${n + 2 * q}`); svg.setAttribute('class', 'qr'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'QR');
    const bg = document.createElementNS(NS, 'rect'); bg.setAttribute('width', String(n + 2 * q)); bg.setAttribute('height', String(n + 2 * q)); bg.setAttribute('fill', '#fff');
    let d = '';
    rows.forEach((row, y) => { for (let x = 0; x < row.length; x += 1) if (row[x] === '1') d += `M${x + q} ${y + q}h1v1h-1z`; });
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('fill', '#000');
    svg.append(bg, p);
    return svg;
  }

  _pairDialog() {
    const P = this._pair; if (!P) return null;
    const T = this.T;
    const close = () => { this._stopPairTimer(); this._pair = null; this._render(); };
    const left = P.exp ? Math.max(0, P.exp - Math.floor(Date.now() / 1000)) : 0;
    if (P.ask) { // step 1: the name – required, no suggestion
      const go = () => { const v = (inp.value || '').trim(); if (v) this._newPair(v); else inp.focus(); };
      const inp = h('input', { class: 'inp', style: { width: '100%', 'margin-top': '8px' }, value: P.name, maxlength: '40', 'aria-label': T.pairName, placeholder: T.pairName,
        'data-key': 'pairname', enterkeyhint: 'done', oninput: (e) => { P.name = e.target.value; btn.disabled = !e.target.value.trim(); },
        onkeydown: (e) => { if (e.key === 'Enter') go(); } });
      const btn = h('button', { class: 'b p', disabled: !P.name.trim(), onclick: go }, icon('mdi:qrcode'), T.pairMake);
      setTimeout(() => inp.focus(), 0);
      return h('div', { class: 'ov', onclick: (e) => { if (e.target === e.currentTarget) close(); } }, h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': T.pairT },
        h('h3', null, T.pairT), h('div', { class: 'sub' }, T.pairNameD), inp,
        h('div', { class: 'ea' }, h('button', { class: 'b', onclick: close }, T.cancel), h('span', { class: 'sp' }), btn)));
    }
    let body;
    if (P.busy) body = h('div', { class: 'ld' });
    else if (P.error) body = h('p', { class: 'note' }, T.pairErr);
    else if (!left) body = h('p', { class: 'note' }, T.pairGone);
    else {
      body = [h('div', { class: 'qrbox' }, this._qrSvg(P.qr)),
        h('div', { class: 'sub', style: { 'text-align': 'center' } }, T.pairOr),
        h('div', { class: 'pcode' }, `${P.code.slice(0, 3)} ${P.code.slice(3)}`),
        h('div', { class: 'pleft' }, fmt(T.pairLeft, { m: Math.floor(left / 60), s: String(left % 60).padStart(2, '0') })),
        h('p', { class: 'hint' }, T.pairIos)];
    }
    const name = h('div', { class: 'sub', style: { flex: '1 1 100%', margin: '0' } }, `${T.pairName}: ${P.name}`);
    return h('div', { class: 'ov', onclick: (e) => { if (e.target === e.currentTarget) close(); } }, h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': T.pairT },
      h('h3', null, T.pairT), h('div', { class: 'sub' }, T.pairD), body,
      h('div', { class: 'ea' }, name, h('button', { class: 'b', onclick: () => this._newPair(P.name) }, icon('mdi:refresh'), T.pairNew),
        h('span', { class: 'sp' }), h('button', { class: 'b p', onclick: close }, icon('mdi:check'), 'OK'))));
  }

  _loadDevices(remove) {
    this._devices = { ...(this._devices || {}), busy: true }; this._render();
    this._ws('family_lists/devices', remove ? { remove } : {}).then((r) => { this._devices = { list: r.devices }; this._render(); })
      .catch(() => { this._devices = { error: true }; this._render(); });
  }

  _devicesCard(s, head, lrow) {
    const T = this.T;
    if (s.web_mode === 'access') return h('div', { class: 'card' }, head('mdi:cellphone-link', T.devT, T.accessMode));
    if (s.web_mode !== 'device') return null;
    if (!this._devices) Promise.resolve().then(() => { if (!this._devices) this._loadDevices(); });
    const D = this._devices || { busy: true };
    const day = (t) => new Date(t * 1000).toLocaleDateString(this.lang, { day: '2-digit', month: '2-digit', year: 'numeric' });
    const rows = (D.list || []).map((d) => h('div', { class: 'lrow' }, h('span', { class: 'lic', style: { '--c': 'var(--pri)' } }, icon('mdi:cellphone')),
      h('div', { class: 'ltx' }, h('b', null, d.name), h('small', null, `${fmt(T.devPaired, { d: day(d.created) })} · ${fmt(T.devSeen, { d: day(d.seen) })}`)),
      h('div', { class: 'lend' }, h('button', { class: 'b', 'aria-label': `${T.devRemove}: ${d.name}`, onclick: () => this._loadDevices([d.id]) }, icon('mdi:link-off'), T.devRemove))));
    return h('div', { class: 'card' }, head('mdi:cellphone-link', T.devT, T.devD),
      h('div', { class: 'lgroup' },
        lrow('mdi:fridge-outline', T.decoyT, T.decoyD, this._seg(T.decoyT, [[true, T.decoyOn], [false, T.decoyOff]], s.web_decoy !== false, (v) => this._saveSettings({ ...s, web_decoy: v }), 'n2')),
        lrow('mdi:timer-lock-outline', T.idleT, T.idleD, this._seg(T.idleT, [0, 7, 30, 90, 180, 365].map((x) => [x, T.idle[x]]), s.device_idle ?? 90, (v) => this._saveSettings({ ...s, device_idle: v }), 'n4')),
        D.busy && !D.list ? h('div', { class: 'ld' }) : null,
        D.error ? h('p', { class: 'note' }, T.pairErr) : null,
        D.list && !D.list.length ? h('p', { class: 'hint', style: { padding: '0 16px' } }, T.devNone) : null,
        rows),
      h('div', { class: 'ea' }, h('button', { class: 'b', onclick: () => this._openPair() }, icon('mdi:qrcode'), T.pairBtn),
        h('span', { class: 'sp' }),
        D.list && D.list.length ? h('button', { class: 'b', onclick: () => this._loadDevices('all') }, icon('mdi:link-variant-off'), T.devAll) : null));
  }

  _mini(name, style) {
    const t = ST.THEMES[name]; const f = ST.surfaces(t, style);
    return h('span', { class: 'mini', style: { '--m-page': t.page, '--m-bg1': f.bg1, '--m-line': f.line, '--m-blur': f.blur, '--m-grad': t.grad, '--m-accent': t.accent } },
      h('i'), h('i', { class: 't' }), h('i', { class: 't' }));
  }
  _chips(ls, l) {
    const openN = (x) => (x.id === l.id && this._items ? this._items.filter((i) => i.status === 'needs_action').length : x.open);
    return h('div', { class: 'chips', role: 'tablist' }, ls.map((x) => {
      const n = openN(x);
      return h('button', { class: `ch${x.id === l.id ? ' on' : ''}`, role: 'tab', 'aria-selected': String(x.id === l.id), title: x.name, onclick: () => this._select(x.id) },
        srcIcon(x.source, x.icon, this._isDark), h('span', { class: 'nm' }, x.name), n != null ? h('em', null, String(n)) : null);
    }));
  }
  _row(i, color) {
    const T = this.T; const disp = this._display();
    const fading = this._fading.has(i.uid);
    const done = i.status === 'completed' || fading;
    // a re-render creates a new row: start its animations where the old ones were (negative delay), never again
    const el = fading ? `-${Date.now() - this._fading.get(i.uid).start}ms` : '0ms';
    const st = { '--hide': `${disp.hide}s`, '--el': el };
    if (color) st['--cc'] = color;
    if (this._panel) {
      // shared design: one control per row (tick off); tap the text to edit it, the edit dialog can also change the category
      const prow = h('div', { class: `lrow it${done ? ' done' : ''}${fading ? ' fading' : ''}`, style: st },
        h('button', { class: 'cbb', role: 'checkbox', 'aria-checked': String(done), title: T.tick, 'aria-label': `${T.tick}: ${i.summary}`, onclick: () => { this._toggle(i); this._flashA11y(i, !done); } },
          disp.checkbox ? h('span', { class: 'cb' }) : h('span', { class: 'dot' })),
        h('button', { class: 'tx txb', title: done ? T.tick : T.rename, onclick: () => { if (done) { this._toggle(i); this._flashA11y(i, false); return; } this._rename = { uid: i.uid, text: i.summary }; this._render(); } }, i.summary));
      if (fading) prow.append(h('span', { class: 'prog' }));
      return prow;
    }
    const row = h('div', { class: `lrow it${done ? ' done' : ''}${fading ? ' fading' : ''}`, role: 'checkbox', 'aria-checked': String(done), tabindex: '0',
      style: st,
      onclick: () => { this._toggle(i); this._flashA11y(i, !done); },
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._toggle(i); this._flashA11y(i, !done); } } },
    disp.checkbox ? h('span', { class: 'cb' }) : h('span', { class: 'dot' }), h('span', { class: 'tx' }, i.summary));
    // card: option item_button (default edit – e.g. fix what a voice assistant misheard)
    const btns = this._cfg.item_button || 'edit';
    if (!done && (btns === 'edit' || btns === 'both')) row.append(h('button', { class: 'ib', title: T.rename, 'aria-label': `${T.rename}: ${i.summary}`, onclick: (e) => { e.stopPropagation(); this._rename = { uid: i.uid, text: i.summary }; this._render(); } }, icon('mdi:pencil-outline')));
    if (!done && (btns === 'move' || btns === 'both')) row.append(h('button', { class: 'ib', title: T.move, 'aria-label': T.move, onclick: (e) => { e.stopPropagation(); this._move = i.summary; this._render(); } }, icon('mdi:swap-horizontal')));
    if (fading) row.append(h('span', { class: 'prog' }));
    return row;
  }
  _flashA11y(i, nowDone) { const live = this.shadowRoot.querySelector('.live'); if (live) live.textContent = fmt(nowDone ? this.T.ticked : this.T.unticked, { i: i.summary }); }
  _cardHead(ic, title, sub, color, acts, solid, src) {
    return h('div', { class: 'chead' }, h('span', { class: `ci${solid ? ' solid' : ''}${src ? ' srcb' : ''}`, style: color ? { '--c': color } : null }, src ? srcIcon(src, ic, this._isDark) : icon(ic)),
      h('div', { class: 'ct' }, h('h3', null, title), sub != null ? h('small', null, sub) : null), acts || null);
  }
  _empty(ic, title, sub, btn) {
    return h('div', { class: 'card empty' }, icon(ic), h('b', null, title), sub ? h('span', null, sub) : null, btn ? h('div', null, btn) : null);
  }

  // ------------------------------------------------------------------ views
  _listsBody() {
    const T = this.T; const cfg = this._cfg; const card = !this._panel; const ls = this._lists(); const l = this._cur();
    if (!ls.length) {
      if (card && cfg.list) return [this._empty('mdi:eye-off-outline', T.nolists, T.listOff)];
      const btn = this._panel && this._admin() ? h('button', { class: 'b p', onclick: () => this._go('settings') }, icon('mdi:cog'), T.toSettings) : null;
      return [this._empty('mdi:format-list-checks', T.nolists, this._admin() ? T.nolistsSub : T.nolistsUser, btn)];
    }
    const disp = this._display();
    const out = [];
    const fadingSet = new Set(this._fading.keys());
    const g = this._items ? groupItems(l, this._items, fadingSet, disp.hide < 0, this._pos) : { pending: [], sections: [], open: [], done: [], openCount: 0 };
    const optBusy = !!(l.busy || (this._pend && this._pend[l.id]));
    const tools = card && cfg.show_tools; // panel: Categories and Optimise live in the ⋮ menu
    const showAdd = !card || cfg.show_add;
    const showSrc = (!card || cfg.show_source) && l.source && l.source.domain;
    const sub = [this._items ? fmt(T.open, { n: g.openCount }) : '', showSrc ? l.source.name : ''].filter(Boolean).join(' · ');
    const head = h('div', { class: 'card' }, this._cardHead(l.icon, l.name, sub, null,
      tools ? h('div', { class: 'acts' },
        h('button', { class: 'b', onclick: () => { this._edit = l.categories.map((c) => ({ ...c, ...(c.color ? {} : { color: '' }) })); this._store = null; this._render(); } }, icon('mdi:shape-outline'), T.cats),
        h('button', { class: 'b', disabled: optBusy, 'aria-busy': optBusy ? 'true' : null, onclick: () => this._optimize(l) }, optBusy ? h('span', { class: 'ld' }) : icon('mdi:auto-fix'), T.optimize)) : null, false, showSrc ? l.source : null));
    if (showAdd) {
      const inp = h('input', { class: 'inp', 'data-key': 'add', placeholder: T.add, 'aria-label': T.add, value: this._draft || '', maxlength: '255', enterkeyhint: 'done',
        oninput: (e) => { this._draft = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') this._add(); } });
      head.append(h('div', { class: 'addr' }, inp, h('button', { class: 'addb', title: T.addb, 'aria-label': T.addb, onclick: () => this._add() }, icon('mdi:plus'))));
    }
    if (tools || showAdd || this._panel) out.push(head);
    if (this._err || !l.available) { out.push(this._empty('mdi:cloud-off-outline', T.unavailable, this._err)); return out; }
    if (!this._items) { out.push(h('div', { class: 'ld' })); return out; }
    const sec = (cat, name, items, pending) => {
      const st = pending ? { icon: 'mdi:timer-sand', color: null } : ST.catStyle(cat);
      const color = pending ? 'var(--warn)' : disp.cc === 'off' ? null : ST.colorValue(st.color, this._isDark);
      const tint = disp.cc === 'card' && !pending;
      const el = h('div', { class: `card${tint ? ' tint' : ''}`, style: color ? { '--cc': color } : null },
        tint ? h('ha-icon', { class: 'wm', icon: ICON(st.icon) }) : null,
        this._cardHead(st.icon, name, String(items.filter((i) => i.status === 'needs_action').length), color, null, tint),
        h('div', { class: 'lgroup' }, items.map((i) => this._row(i, color))));
      return el;
    };
    const cards = [];
    if (g.pending.length) cards.push(sec(null, T.sorting, g.pending, true));
    g.sections.forEach((s) => cards.push(sec(l.categories.find((c) => c.id === s.id), s.name, s.items, false)));
    // masonry: cards stack per column without gaps; the number of columns follows the available width
    const n = columnCount(this._width, card ? cfg.columns : 'auto');
    const rowH = card ? (cfg.compact ? 48 : 60) : 54;
    const heights = [...(g.pending.length ? [g.pending.length] : []), ...g.sections.map((x) => x.items.length)].map((k) => 72 + k * rowH);
    const layout = masonry(heights, Math.min(n, cards.length || 1));
    out.push(cards.length ? h('div', { class: 'mas', style: { '--n': String(layout.length) } }, layout.map((col) => h('div', { class: 'mcol' }, col.map((i) => cards[i]))))
      : this._empty('mdi:check-all', showAdd ? T.emptyAdd : T.empty));
    if (g.done.length && (!card || cfg.show_done)) {
      out.push(h('div', { class: 'card', style: { 'margin-top': 'var(--gap)' } },
        h('div', { class: 'dhead' },
          h('button', { class: 'b ghost', 'aria-expanded': String(!!this._showDone), onclick: () => { this._showDone = !this._showDone; this._render(); } }, icon(this._showDone ? 'mdi:chevron-up' : 'mdi:chevron-down'), `${T.done} (${g.done.length})`),
          h('span', { class: 'sp' }),
          h('button', { class: 'b', disabled: !!this._clearing, onclick: () => this._clearDone(l, g.done) }, this._clearing ? h('span', { class: 'ld' }) : icon('mdi:broom'), T.clear)),
        this._showDone ? h('div', { class: 'lgroup' }, g.done.map((i) => this._row(i, null))) : null));
    }
    return out;
  }

  _seg(label, options, current, onPick, cls) {
    return h('div', { class: `mseg${cls ? ' ' + cls : ''}`, role: 'group', 'aria-label': label }, options.map(([val, lab]) =>
      h('button', { 'aria-pressed': String(current === val), onclick: () => onPick(val) }, lab)));
  }

  _settingsBody() {
    const T = this.T; const s = this._set(); const sync = (this._snap && this._snap.sync) || { state: 'off' };
    const q = (this._q || '').trim().toLowerCase(); const match = (r) => !q || r.name.toLowerCase().includes(q);
    const shown = s.lists.filter((r) => r.mode !== 'off'); const off = s.lists.filter((r) => r.mode === 'off');
    const setMode = (r, m) => this._saveSettings({ ...s, lists: s.lists.map((x) => (x.id === r.id ? { ...x, mode: m } : x)) });
    const row = (r, i, arr) => {
      const meta = [r.open != null ? fmt(T.open, { n: r.open }) : '', r.managed ? T.managed : ''].filter(Boolean).join(' · ');
      const color = r.mode === 'web' ? 'var(--pri)' : r.mode === 'ha' ? 'var(--ok)' : 'var(--sec)';
      const seg = h('div', { class: 'mseg', role: 'group', 'aria-label': r.name }, [['off', T.mOff], ['ha', T.mHa], ['web', T.mWeb]].map(([m, lab]) =>
        h('button', { class: m, 'aria-pressed': String(r.mode === m), onclick: () => setMode(r, m) }, lab)));
      const ord = r.mode === 'off' ? null : h('div', { class: 'ord' },
        h('button', { class: 'ib', title: T.up, 'aria-label': T.up, disabled: i === 0, onclick: () => this._saveSettings({ ...s, lists: moveList(s.lists, r.id, -1) }) }, icon('mdi:arrow-up')),
        h('button', { class: 'ib', title: T.down, 'aria-label': T.down, disabled: i === arr.length - 1, onclick: () => this._saveSettings({ ...s, lists: moveList(s.lists, r.id, 1) }) }, icon('mdi:arrow-down')));
      return h('div', { class: 'lrow' }, h('span', { class: `lic${r.source && r.source.domain ? ' srcb' : ''}`, style: { '--c': color } }, srcIcon(r.source, r.icon, this._isDark)),
        h('div', { class: 'ltx' }, h('b', { title: r.name }, r.name), meta ? h('small', null, meta) : null), h('div', { class: 'lend wide' }, seg), ord);
    };
    const group = (label, arr) => (arr.some(match) ? [h('div', { class: 'sect' }, `${label} (${arr.length})`), h('div', { class: 'lgroup' }, arr.map((r, i) => (match(r) ? row(r, i, arr) : null)))] : null);
    const head = (ic, title, desc) => [this._cardHead(ic, title, null), h('div', { class: 'desc' }, desc)];
    const lrow = (ic, title, desc, control) => h('div', { class: 'lrow' }, h('span', { class: 'lic', style: { '--c': 'var(--pri)' } }, icon(ic)),
      h('div', { class: 'ltx' }, h('b', null, title), desc ? h('small', null, desc) : null), h('div', { class: 'lend wide' }, control));
    const syncC = sync.state === 'ok' ? 'var(--ok)' : sync.state === 'error' ? 'var(--err)' : 'var(--sec)';
    const syncMeta = sync.state === 'off' ? '' : (sync.state === 'error' && sync.last_error ? fmt(T.code, { x: sync.last_error }) + ' · ' : '') + fmt(T.last, { x: ago(sync.last_success, T) });
    const search = s.lists.length > 8 ? h('div', { class: 'addr' }, h('input', { class: 'inp', type: 'search', 'data-key': 'search', placeholder: T.search, 'aria-label': T.search, value: this._q || '',
      oninput: (e) => { this._q = e.target.value; this._render(); } })) : null;
    const themes = [...ST.THEME_KEYS, 'planer'];
    const curTheme = s.theme || 'ha'; const curStyle = s.style || 'standard';
    const tname = (k) => ST.THEME_NAMES[k][this.lang];
    const themeGrid = h('div', { class: 'tgrid', role: 'group', 'aria-label': T.themeDefT }, themes.map((k) => {
      const preview = k === 'planer' ? (this._planer ? this._planer[0] : 'ha') : k;
      return h('button', { class: 'tg', 'aria-pressed': String(curTheme === k), onclick: () => this._saveSettings({ ...s, theme: k }) }, this._mini(preview, curStyle), tname(k));
    }));
    return [
      h('div', { style: { margin: '0 0 12px' } }, h('button', { class: 'b ghost', onclick: () => this._go('lists') }, icon('mdi:arrow-left'), T.back)),
      h('div', { class: 'card' }, head('mdi:format-list-checks', T.sListsT, T.sListsD), search, group(T.shown, shown), group(T.hidden, off),
        h('p', { class: 'hint' }, T.mHint), s.web_ready ? null : h('p', { class: 'note' }, T.webNotReady)),
      h('div', { class: 'card' }, head('mdi:palette', T.sLookT, T.sLookD),
        h('div', { class: 'sect' }, T.themeDefT), h('p', { class: 'hint', style: { margin: '0 2px' } }, T.themeDefD), themeGrid,
        curTheme === 'planer' && !this._planer ? h('p', { class: 'note' }, T.planerMissing) : null,
        h('div', { class: 'lgroup' },
          lrow('mdi:blur', T.style, null, this._seg(T.style, ST.STYLES.map((x) => [x, ST.STYLE_NAMES[x][this.lang]]), curStyle, (v) => this._saveSettings({ ...s, style: v }))),
          lrow('mdi:palette-swatch-variant', T.ccT, T.ccD, this._seg(T.ccT, ST.CC_CHOICES.map((x) => [x, T.cc[x]]), s.category_colors || 'icon', (v) => this._saveSettings({ ...s, category_colors: v }))),
          lrow('mdi:timer-sand', T.hideT, T.hideD, this._seg(T.hideT, ST.HIDE_CHOICES.map((x) => [x, T.hide[x]]), ST.hideAfter(s.hide_done_after), (v) => this._saveSettings({ ...s, hide_done_after: v }), 'n4')))),
      h('div', { class: 'card' }, head('mdi:shape-outline', T.sCatsT, T.sCatsD), h('div', { class: 'lgroup' },
        lrow('mdi:format-list-numbered', T.maxT, T.maxD, this._seg(T.maxT, MAXC.map((n) => [n, String(n)]), s.max_categories, (v) => this._saveSettings({ ...s, max_categories: v }), 'n4')),
        lrow('mdi:cart', T.storeT, T.storeD, this._seg(T.storeT, [[true, T.on], [false, T.offW]], s.store_order !== false, (v) => this._saveSettings({ ...s, store_order: v }), 'n2')))),
      h('div', { class: 'card' }, head('mdi:web', T.sWebT, T.sWebD), h('div', { class: 'lgroup' },
        h('div', { class: 'lrow' }, h('span', { class: 'lic', style: { '--c': syncC } }, icon(sync.state === 'error' ? 'mdi:cloud-alert' : sync.state === 'off' ? 'mdi:cloud-off-outline' : 'mdi:cloud-check-outline')),
          h('div', { class: 'ltx' }, h('b', null, `${T.webState}: ${T.st[sync.state] || sync.state}`), syncMeta ? h('small', null, syncMeta) : null),
          h('div', { class: 'lend' }, h('button', { class: 'b', disabled: sync.state === 'off', onclick: () => this._ws('family_lists/sync_now', {}).catch((e) => this._fail(e)) }, icon('mdi:sync'), T.syncnow))),
        h('div', { class: 'lrow' }, h('span', { class: 'lic', style: { '--c': 'var(--pri)' } }, icon('mdi:key-chain-variant')),
          h('div', { class: 'ltx' }, h('b', null, T.connT), h('small', null, T.connD)),
          h('div', { class: 'lend' }, h('button', { class: 'b', onclick: () => this._nav('/config/integrations/integration/family_lists') }, icon('mdi:open-in-app'), T.openInt))))),
      this._devicesCard(s, head, lrow),
    ];
  }

  _pickerDialog() {
    if (!this._picker || !this._snap) return null;
    const T = this.T; const cur = this._theme(); const prefs = this._snap.user_prefs || {};
    const fixed = !this._panel && this._cfg.theme;
    const close = (e) => { if (e.target === e.currentTarget) { this._picker = false; this._render(); } };
    return h('div', { class: 'ov pick', onclick: close }, h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': T.design },
      h('h3', null, T.design),
      fixed ? null : h('div', { class: 'tgrid' }, ST.THEME_KEYS.map((k) => h('button', { class: 'tg', 'aria-pressed': String(prefs.theme ? cur.theme === k : false), onclick: () => this._pickTheme(k, undefined) },
        this._mini(k, cur.style), ST.THEME_NAMES[k][this.lang]))),
      h('div', { class: 'sect' }, T.style),
      this._seg(T.style, ST.STYLES.map((x) => [x, ST.STYLE_NAMES[x][this.lang]]), cur.style, (v) => this._pickTheme(undefined, v)),
      h('div', { class: 'ea' }, h('button', { class: 'b', onclick: () => { if (this._snap) this._snap.user_prefs = {}; this._ws('family_lists/user_prefs', { theme: null, style: null }).catch((e) => this._fail(e)); this._render(); } }, icon('mdi:restore'), `${T.reset} (${T.designStd})`),
        h('span', { class: 'sp' }), h('button', { class: 'b p', onclick: () => { this._picker = false; this._render(); } }, icon('mdi:check'), 'OK'))));
  }

  _dialog() {
    const T = this.T; const l = this._cur(); if (!l || this._view !== 'lists') return null;
    const close = (e) => { if (e.target === e.currentTarget) { this._move = null; this._edit = null; this._store = null; this._rename = null; this._render(); } };
    const cancel = () => { this._move = null; this._edit = null; this._store = null; this._render(); };
    if (this._rename) {
      const R = this._rename;
      const save = () => {
        const v = (R.text || '').trim().slice(0, 255);
        this._rename = null; this._render();
        if (v && v !== R.orig) this._svc('update_item', { item: R.uid, rename: v });
      };
      if (R.orig == null) R.orig = R.text;
      setTimeout(() => { const el = this.shadowRoot.querySelector('[data-key="rename"]'); if (el && this.shadowRoot.activeElement !== el) { el.focus(); el.select(); } }, 0);
      return h('div', { class: 'ov', onclick: (e) => { if (e.target === e.currentTarget) { this._rename = null; this._render(); } } }, h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true', 'aria-label': T.renameT },
        h('h3', null, T.renameT), h('div', { class: 'sub' }, T.renameD),
        h('input', { class: 'inp', style: { width: '100%', 'margin-top': '8px' }, value: R.text, maxlength: '255', 'data-key': 'rename', enterkeyhint: 'done', 'aria-label': T.renameT,
          oninput: (e) => { R.text = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { this._rename = null; this._render(); } } }),
        h('div', { class: 'ea' }, this._panel && this._cur() && this._cur().categories.length ? h('button', { class: 'b ghost', onclick: () => { this._move = R.orig != null ? R.orig : R.text; this._rename = null; this._render(); } }, icon('mdi:swap-horizontal'), T.moveCat) : null,
          h('span', { class: 'sp' }), h('button', { class: 'b', onclick: () => { this._rename = null; this._render(); } }, T.cancel), h('button', { class: 'b p', onclick: save }, T.save))));
    }
    if (this._move) {
      return h('div', { class: 'ov', onclick: close }, h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true' },
        h('h3', null, T.move), h('div', { class: 'sub' }, this._move),
        h('div', { class: 'opts' }, l.categories.map((c) => { const st = ST.catStyle(c); return h('button', { class: `ch${l.map[this._move] === c.id ? ' on' : ''}`, onclick: () => this._assign(l, c) }, h('span', { class: 'ci', style: { '--c': ST.colorValue(st.color, this._isDark), width: '24px', height: '24px' } }, icon(st.icon)), h('span', { class: 'nm' }, c.name)); })),
        h('div', { class: 'ea' }, h('span', { class: 'sp' }), h('button', { class: 'b', onclick: cancel }, T.cancel))));
    }
    if (this._store) {
      const st = this._store;
      return h('div', { class: 'ov', onclick: close }, h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true' },
        h('h3', null, T.storeBtn), h('div', { class: 'sub' }, l.name),
        h('div', { class: 'cmp' }, h('div', null, h('b', null, T.before), h('ol', null, st.before.map((n) => h('li', null, n)))),
          h('div', null, h('b', null, T.after), h('ol', null, st.after.map((n) => h('li', null, n))))),
        h('label', { class: 'chk' }, h('input', { type: 'checkbox', 'aria-label': T.resetNames, onchange: (e) => { this._store.reset = e.target.checked; this._storeOrder(l, false); } }), T.resetNames),
        h('div', { class: 'ea' }, h('span', { class: 'sp' }), h('button', { class: 'b', onclick: cancel }, T.cancel), h('button', { class: 'b p', onclick: () => this._storeOrder(l, true) }, T.apply))));
    }
    const ed = this._edit; if (!ed) return null;
    const others = ed.filter((c) => c.id !== 'other'); const oth = ed.find((c) => c.id === 'other');
    const reorder = (i, j) => { if (j < 0 || j >= others.length) return; [others[i], others[j]] = [others[j], others[i]]; this._edit = [...others, ...(oth ? [oth] : [])]; this._render(); };
    const nameInput = (c) => h('input', { class: 'inp', value: c.name, maxlength: '40', 'aria-label': T.name, oninput: (e) => { c.name = e.target.value; } });
    const styleBtn = (c) => { const st = ST.catStyle(c); return h('button', { class: 'lic', title: T.iconColor, 'aria-label': T.iconColor, style: { '--c': ST.colorValue(st.color, this._isDark) }, onclick: () => { this._ipick = this._ipick === c ? null : c; this._render(); } }, icon(st.icon)); };
    const picker = (c) => (this._ipick !== c ? null : h('div', { class: 'ipick' },
      h('div', { class: 'igrid', role: 'group', 'aria-label': T.iconColor }, ST.ICON_CHOICES.map((ic) => h('button', { 'aria-pressed': String(ST.catStyle(c).icon === ic), 'aria-label': ic.slice(4), onclick: () => { c.icon = ic; this._render(); } }, icon(ic)))),
      h('div', { class: 'cgrid' }, h('button', { class: 'auto', 'aria-pressed': String(!c.color), onclick: () => { c.color = ''; this._render(); } }, T.autoColor),
        ST.COLOR_KEYS.map((k) => h('button', { 'aria-pressed': String(c.color === k), 'aria-label': k, style: { '--sw': ST.colorValue(k, this._isDark) }, onclick: () => { c.color = k; this._render(); } })))));
    return h('div', { class: 'ov', onclick: close }, h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true' },
      h('h3', null, T.edit), h('div', { class: 'sub' }, `${l.name} · ${fmt(T.limit, { n: ed.length, m: l.max_categories })}`),
      others.map((c, i) => [h('div', { class: 'er' }, styleBtn(c), nameInput(c),
        h('button', { class: 'ib', 'aria-label': T.up, disabled: i === 0, onclick: () => reorder(i, i - 1) }, icon('mdi:arrow-up')),
        h('button', { class: 'ib', 'aria-label': T.down, disabled: i === others.length - 1, onclick: () => reorder(i, i + 1) }, icon('mdi:arrow-down')),
        h('button', { class: 'ib', 'aria-label': T.del, onclick: () => { this._edit = ed.filter((x) => x !== c); this._render(); } }, icon('mdi:delete-outline'))), picker(c)]),
      oth ? [h('div', { class: 'er' }, styleBtn(oth), nameInput(oth), h('span', { class: 'hint', style: { margin: '0' } }, T.other)), picker(oth)] : null,
      h('div', { class: 'ea' },
        ed.length < l.max_categories ? h('button', { class: 'b', onclick: () => { this._edit = [...others, { id: null, name: '', icon: 'mdi:tag-outline', color: '' }, ...(oth ? [oth] : [])]; this._render(); } }, icon('mdi:plus'), T.newcat) : null,
        l.food || l.custom ? h('button', { class: 'b', onclick: () => this._storeOrder(l, false) }, icon('mdi:cart'), T.storeBtn) : null,
        h('span', { class: 'sp' }), h('button', { class: 'b', onclick: cancel }, T.cancel), h('button', { class: 'b p', onclick: () => this._saveCats(l) }, T.save))));
  }

  _render() {
    const root = this.shadowRoot; const T = this.T; const card = !this._panel;
    const active = root.activeElement; const focusKey = active && active.dataset ? active.dataset.key : null;
    const scrollEl = root.querySelector('.scroll'); const scrollTop = scrollEl ? scrollEl.scrollTop : 0;
    if (this._snap) this._applyTheme();
    let body;
    if (this._fatal) body = [this._empty('mdi:alert-circle-outline', T.loadErr, this._fatal)];
    else if (!this._snap) body = [h('div', { class: 'ld' })];
    else if (this._panel && this._view === 'settings' && this._admin()) body = this._settingsBody();
    else body = this._listsBody();

    const style = h('style'); style.textContent = CSS;
    const parts = [style, h('div', { class: 'live', role: 'status', 'aria-live': 'polite', style: { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' } })];
    if (this._panel) {
      const gear = this._admin() && this._view !== 'settings' ? h('button', { class: 'hb', title: T.settings, 'aria-label': T.settings, onclick: () => this._go('settings') }, icon('mdi:cog')) : null;
      const ls = this._lists(); const l = this._cur();
      const chips = this._view === 'lists' && this._snap && ls.length ? this._chips(ls, l) : null;
      parts.push(h('div', { class: 'root' },
        h('div', { class: 'bar' }, h('div', { class: 'menu' }), h('h1', null, this._view === 'settings' && this._admin() ? `${T.title} · ${T.settings}` : T.title), this._syncPill(), this._moreBtn(l), gear),
        this._more ? h('div', { class: 'mback', onclick: () => { this._more = false; this._render(); } }) : null,
        this._more ? this._moreMenu(l) : null,
        h('div', { class: 'page' }, chips, body)));
    } else {
      const ls = this._lists(); const l = this._cur();
      const chips = this._snap && ls.length && this._cfg.show_tabs && !this._cfg.list && ls.length > 1 ? this._chips(ls, l) : null;
      const pill = this._snap ? this._syncPill() : null; const pick = this._pickerBtn(); const pairB = this._pairBtn();
      parts.push(h('div', { class: 'root wrap' }, chips || pill || pick || pairB ? h('div', { class: 'top' }, chips || h('span', { class: 'sp' }), pill, pairB, pick) : null,
        h('div', { class: 'scroll' }, h('div', { class: 'page' }, body))));
    }
    parts.push(this._dialog(), this._pickerDialog(), this._pairDialog());
    if (this._msg) parts.push(h('div', { class: `msg${this._msgErr ? ' e' : ''}`, role: 'status' }, this._msg));
    // keep the height while the content is replaced – otherwise the dashboard jumps to the top
    const keepH = this.offsetHeight; if (keepH) this.style.minHeight = `${keepH}px`;
    root.replaceChildren(...parts.filter(Boolean));
    if (keepH) requestAnimationFrame(() => { this.style.minHeight = ''; });
    if (this._panel) this._header();
    if (card) { const s = root.querySelector('.scroll'); if (s) s.scrollTop = scrollTop; }
    if (focusKey) { const i = root.querySelector(`[data-key="${focusKey}"]`); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) { /* search inputs */ } } }
  }

  _header() {
    if (!this._menu) { this._menu = document.createElement('ha-menu-button'); this._menu.hass = this._hass; this._menu.narrow = this._narrow; }
    const slot = this.shadowRoot.querySelector('.menu');
    if (slot && this._menu.parentNode !== slot) slot.appendChild(this._menu);
  }
}

if (!customElements.get('family-lists-view')) customElements.define('family-lists-view', FamilyListsView);
