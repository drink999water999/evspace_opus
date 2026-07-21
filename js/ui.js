/* ============================================================
   EVspace — UI kit: DOM helpers, icons, media, cards
   ============================================================ */
window.UI = (function () {
  const T = window.I18N.t, N = window.I18N.name;

  /* ---- DOM builder ---- */
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "class") node.className = v;
      else if (k === "html") node.innerHTML = v;
      else if (k === "text") node.textContent = v;
      else if (k === "style" && typeof v === "object") Object.assign(node.style, v);
      else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === "dataset") Object.assign(node.dataset, v);
      else node.setAttribute(k, v);
    }
    (Array.isArray(children) ? children : [children]).forEach(c => {
      if (c == null || c === false) return;
      node.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
    });
    return node;
  }
  const frag = (kids) => { const f = document.createDocumentFragment(); (kids||[]).forEach(k=>k&&f.appendChild(k)); return f; };
  const clear = (n) => { while (n.firstChild) n.removeChild(n.firstChild); return n; };

  /* ---- formatting ---- */
  const nf = () => new Intl.NumberFormat(window.I18N.get()==="ar"?"ar-SA":"en-US");
  function money(n){ return el("span", { class:"price" }, [ el("span",{class:"cur"},T("sar")), " ", nf().format(Math.round(n)) ]); }
  function moneyStr(n){ return `${T("sar")} ${nf().format(Math.round(n))}`; }
  function num(n){ return nf().format(n); }

  /* ---- icons ---- */
  const P = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ICONS = {
    home:P("M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"),
    market:P("M4 7h16l-1 12H5L4 7zM9 7V5a3 3 0 016 0v2"),
    bolt:`<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/>`,
    tools:P("M14 6a4 4 0 01-5 5l-6 6 3 3 6-6a4 4 0 015-5l-2 2-2-2 2-2z"),
    user:P("M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0"),
    heart:P("M12 21s-7-4.5-9.5-9C1 9 2.5 5 6 5c2 0 3.2 1.3 4 2.3C10.8 6.3 12 5 14 5c3.5 0 5 4 3.5 7C19 16.5 12 21 12 21z"),
    scale:P("M12 3v18M5 8l7-3 7 3M5 8l-2 6a3 3 0 006 0L7 8M19 8l-2 6a3 3 0 006 0l-2-6"),
    map:P("M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"),
    filter:P("M4 5h16l-6 8v6l-4-2v-4L4 5z"),
    check:P("M4 12l5 5L20 6"),
    x:P("M6 6l12 12M18 6L6 18"),
    chevron:P("M9 6l6 6-6 6"),
    star:`<path d="M12 3l2.6 5.6L20 9.3l-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.4-.7L12 3z" fill="currentColor"/>`,
    plus:P("M12 5v14M5 12h14"),
    car:P("M3 13l2-5a3 3 0 013-2h8a3 3 0 013 2l2 5M5 13h14v4H5v-4zM7 17v2M17 17v2M7 13h.01M17 13h.01"),
    truck:P("M3 7h11v8H3zM14 10h4l3 3v2h-7M6.5 17a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17.5 17a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"),
    moto:P("M5 17a3 3 0 100-6 3 3 0 000 6zM19 17a3 3 0 100-6 3 3 0 000 6zM8 14h6l3-4h-3l-2-2H7M5 14l3-4"),
    scooter:P("M6 18a2 2 0 100-4 2 2 0 000 4zM18 18a2 2 0 100-4 2 2 0 000 4zM8 16h8M16 16l2-9h2M8 16l4-9h4"),
    bike:P("M6 18a3 3 0 100-6 3 3 0 000 6zM18 18a3 3 0 100-6 3 3 0 000 6zM6 15l4-6h5l3 6M9 9l1-3h3"),
    shield:P("M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM9 12l2 2 4-4"),
    battery:P("M4 8h14v8H4V8zM18 11h2v2h-2M7 11v2M10 11v2"),
    home2:P("M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9z"),
    wrench:P("M14 6a4 4 0 01-5 5l-6 6 3 3 6-6a4 4 0 015-5l-2 2-2-2 2-2z"),
    people:P("M9 11a3 3 0 100-6 3 3 0 000 6zM2 20a7 7 0 0114 0M17 11a3 3 0 100-6M15 20a7 7 0 016 0"),
    sell:P("M20 12l-8 8-9-9V4h7l10 8zM7.5 7.5h.01"),
    location:P("M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11zM12 10a2 2 0 100-4 2 2 0 000 4z"),
    clock:P("M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2"),
    telegram:`<path d="M21 4L3 11l5 2 2 6 3-4 5 4 3-15z" fill="currentColor"/>`,
    spark:P("M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"),
    settings:P("M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 13a7.5 7.5 0 000-2l2-1.5-2-3.4-2.3 1a7 7 0 00-1.7-1L14.5 3h-4l-.4 2.6a7 7 0 00-1.7 1l-2.3-1-2 3.4L4.6 11a7.5 7.5 0 000 2l-2 1.6 2 3.4 2.3-1a7 7 0 001.7 1l.4 2.6h4l.4-2.6a7 7 0 001.7-1l2.3 1 2-3.4z"),
    plug:P("M9 3v6M15 3v6M7 9h10v3a5 5 0 01-10 0V9zM12 17v4"),
    ar:P("M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zM12 12l8-4.5M12 12v9M12 12L4 7.5"),
    grid:P("M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"),
    trend:P("M3 17l6-6 4 4 8-8M15 7h6v6"),
  };
  function icon(name, size){ const s=size||22; return el("span",{class:"ic-wrap",style:{display:"inline-flex"},html:`<svg width="${s}" height="${s}" viewBox="0 0 24 24" style="display:block">${ICONS[name]||""}</svg>`}); }

  /* ---- vehicle photo media with graceful fallback ---- */
  function shapeFor(cat){
    const wheel='fill="rgba(255,255,255,.14)"';
    switch(cat){
      case "truck": return `
        <rect x="52" y="66" width="118" height="54" rx="4"/>
        <path d="M170 120 V88 H206 L230 110 V120"/>
        <path d="M170 88 H206"/>
        <path d="M46 120 H236"/>
        <circle cx="92" cy="130" r="15" ${wheel}/><circle cx="206" cy="130" r="15" ${wheel}/>`;
      case "motorcycle": return `
        <circle cx="86" cy="118" r="27" ${wheel}/><circle cx="232" cy="118" r="27" ${wheel}/>
        <path d="M86 118 L150 92 H198 L232 118"/>
        <path d="M150 92 L138 78 H120"/>
        <path d="M150 92 L168 78 H196"/>
        <path d="M198 92 L210 78"/>`;
      case "scooter": return `
        <circle cx="78" cy="130" r="17" ${wheel}/><circle cx="240" cy="130" r="17" ${wheel}/>
        <path d="M78 130 H240"/>
        <path d="M240 130 V62"/>
        <path d="M226 62 H256"/>`;
      case "bike": return `
        <circle cx="94" cy="122" r="30" ${wheel}/><circle cx="226" cy="122" r="30" ${wheel}/>
        <path d="M94 122 L150 122 L126 82 H172 Z"/>
        <path d="M150 122 L172 82"/>
        <path d="M172 82 L200 122"/>
        <path d="M118 82 H138"/>`;
      default: return `
        <path d="M46 116 C78 78, 120 70, 150 84 C172 94, 196 98, 232 98 C260 98, 280 106, 288 120"/>
        <path d="M52 120 H286"/>
        <circle cx="108" cy="128" r="15" ${wheel}/><circle cx="236" cy="128" r="15" ${wheel}/>`;
    }
  }
  function monoArt(v){
    const [c1,c2] = (v && v.mono) || ["#02142B","#0A2445"];
    const id = v?v.id:'x';
    return `<svg viewBox="0 0 320 180" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
      <rect width="320" height="180" fill="url(#g${id})"/>
      <g stroke="rgba(255,255,255,.92)" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".94">
        ${shapeFor(v?v.cat:'car')}
      </g></svg>`;
  }
  function media(v, opts){
    const h = (opts && opts.h) || 210;
    const box = el("div",{class:"media",style:{height:h+"px"}});
    const fb = el("div",{class:"fallback",html:monoArt(v)});
    box.appendChild(fb);
    const src = v && v.img && v.img.src;
    if (src){
      const img = el("img",{ src, alt: modelName(v), loading:"lazy" });
      img.addEventListener("load", ()=>{ fb.style.display="none"; });
      img.addEventListener("error", ()=>{ img.remove(); });
      box.appendChild(img);
      if (v.img.credit && !(opts&&opts.noCredit)) box.appendChild(el("span",{class:"credit"}, v.img.credit));
    }
    return box;
  }
  function photo(imgObj, h){
    const box = el("div",{class:"media",style:{height:(h||160)+"px",background:"var(--surface-2)"}});
    if (imgObj && imgObj.src){ const img=el("img",{src:imgObj.src,loading:"lazy"}); img.addEventListener("error",()=>img.remove()); box.appendChild(img); }
    return box;
  }

  function modelName(v){ return typeof v.model==="string" ? v.model : N(v.model); }

  /* ---- brand logo (image → initials fallback) ---- */
  function brandLogo(brandId, h){
    const b = window.DB.brand(brandId);
    if (b && b.logo){
      const img = el("img",{class:"brand-logo-img", src:b.logo, alt:brandId, style:{height:(h||18)+"px"}});
      const wrap = el("span",{style:{display:"inline-flex",alignItems:"center"}});
      img.addEventListener("error", ()=>{ wrap.replaceChildren(brandBadge(brandId, (h||18)+10)); });
      wrap.appendChild(img); return wrap;
    }
    return brandBadge(brandId, (h||18)+10);
  }
  function brandBadge(brandId, size){
    const b = window.DB.brand(brandId); const s = size||30;
    return el("span",{ style:{ width:s+"px",height:s+"px",borderRadius:"8px",background:(b&&b.color)||"#334", color:"#fff", display:"grid", placeItems:"center", fontWeight:"700", fontSize:(s*0.34)+"px", fontFamily:"var(--font-display)", flex:"none" } }, brandId.slice(0,2).toUpperCase());
  }

  /* ---- rating stars ---- */
  function stars(r){
    const full = Math.round(r);
    return el("span",{class:"row",style:{gap:"1px"}},
      [1,2,3,4,5].map(i=> el("span",{html:`<svg width="13" height="13" viewBox="0 0 24 24">${ICONS.star}</svg>`, style:{color:i<=full?"#F5A524":"var(--border)"}})));
  }

  /* ---- connector compatibility ---- */
  function connectorFits(productCompat, myConn){
    if (!myConn) return null;
    if (!productCompat) return true;
    if (productCompat.includes(myConn)) return true;
    if (productCompat.includes("GB/T") && myConn==="Type 2") return true;
    return false;
  }

  /* ---- toast / modal ---- */
  function toast(msg, kind){
    const root = document.getElementById("toasts");
    const tEl = el("div",{class:"toast "+(kind||"")}, msg);
    root.appendChild(tEl);
    setTimeout(()=>{ tEl.style.opacity="0"; tEl.style.transition="opacity .3s"; setTimeout(()=>tEl.remove(),320); }, 2400);
  }
  function modal(title, contentNode){
    const root = document.getElementById("modalRoot");
    const close = ()=> overlay.remove();
    const sheet = el("div",{class:"sheet"},[
      el("div",{class:"sheet-head"},[ el("h3",{style:{fontSize:"19px"}}, title), el("button",{class:"icon-btn", onClick:close}, icon("x",20)) ]),
      contentNode
    ]);
    const overlay = el("div",{class:"overlay", onClick:(e)=>{ if(e.target===overlay) close(); }}, sheet);
    root.appendChild(overlay);
    return { close, sheet };
  }
  function head(title, right){ return el("div",{class:"section-head"},[ el("h2",null,title), right||null ]); }
  function stat(k,v){ return el("div",{class:"stat"},[ el("span",{class:"k"},k), el("span",{class:"v"},v) ]); }
  function catIcon(cat){ return ({car:"car",truck:"truck",motorcycle:"moto",scooter:"scooter",bike:"bike"})[cat]||"car"; }

  /* ---- vehicle card (marketplace/home) ---- */
  function vehicleCard(v){
    const seller = window.DB.seller(v.sellerId);
    const city = window.DB.city(v.city);
    const saved = window.Store.isSaved(v.id);
    const inC = window.Store.inCompare(v.id);
    const cat = window.DB.cat(v.cat);

    const m = media(v);
    m.appendChild(el("span",{class:"badge badge-glass cat-chip"},[ icon(catIcon(v.cat),13), N(cat) ]));
    m.appendChild(el("button",{class:"fav "+(saved?"on":""), title:T("save"), onClick:(e)=>{ e.preventDefault(); e.stopPropagation(); window.Store.toggle("saved",v.id); UI.toast(saved?T("remove"):T("saved"),"ok"); rerouteRefresh(); }}, icon("heart",18)));
    const tl = el("div",{class:"badges-tl"});
    if (v.cond==="new") tl.appendChild(el("span",{class:"badge badge-glass"},T("cond_new")));
    if (v.inspected) tl.appendChild(el("span",{class:"badge badge-success"},[icon("shield",12),T("inspected")]));
    if (v.v2l) tl.appendChild(el("span",{class:"badge badge-glass"},"V2L"));
    m.appendChild(tl);

    return el("a",{class:"card hoverable", href:"#/vehicle/"+v.id},[
      m,
      el("div",{class:"card-body"},[
        el("div",{class:"row between",style:{alignItems:"flex-start"}},[
          el("div",null,[
            el("div",{class:"card-title"}, modelName(v)),
            el("div",{class:"muted",style:{fontSize:"12px",marginTop:"2px"}}, `${N(window.DB.brand(v.brand))} · ${v.year} · ${N(city)}`)
          ]),
          seller && seller.verified ? el("span",{class:"badge badge-accent"},[icon("check",12),T("verified")]) : null
        ]),
        el("div",{class:"qstats"},[
          stat(T("sp_range"), v.range?`${v.range} ${T("km")}`:"—"),
          stat(T("d_soh"), v.soh+"%"),
          stat(T("sp_conn"), v.connDC!=="—"?v.connDC:v.connAC),
        ]),
        el("div",{class:"row between"},[
          money(v.price),
          el("button",{class:"btn btn-sm "+(inC?"btn-accent":"btn-outline"), onClick:(e)=>{
            e.preventDefault(); e.stopPropagation();
            const r = window.Store.toggle("compare",v.id,4);
            if(!r.ok){ UI.toast(window.I18N.get()==="ar"?"الحد ٤ مركبات":"Max 4","err"); return; }
            UI.toast(r.added?T("compareAdd"):T("remove"),"ok"); rerouteRefresh();
          }},[ icon("scale",15), inC?T("compareGo"):T("compareAdd") ])
        ])
      ])
    ]);
  }

  function rerouteRefresh(){ if (window.Router) window.Router.refresh(); }

  return { el, frag, clear, money, moneyStr, num, icon, ICONS, media, photo, monoArt, modelName,
    brandLogo, brandBadge, stars, connectorFits, toast, modal, head, stat, catIcon, vehicleCard, rerouteRefresh, T, N };
})();
