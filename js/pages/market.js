/* ============================================================
   EVspace — Marketplace (category strip + filter panel)
   ============================================================ */
window.Pages = window.Pages || {};
(function () {
  const { el, icon, T, N, vehicleCard, head, catIcon } = window.UI;
  const DB = window.DB, S = window.Store;

  const DEF = { q:"", cat:"", city:"", maxPrice:900000, minRange:0, minSoh:0, cond:"", connector:"", verified:false, v2l:false, sort:"featured" };
  const f = Object.assign({}, DEF);

  function filtered(){
    let list = DB.VEHICLES.filter(v=>{
      if (f.cat && v.cat!==f.cat) return false;
      if (f.q){ const s=(N(v.model)+" "+v.brand+" "+N(DB.brand(v.brand))).toLowerCase(); if(!s.includes(f.q.toLowerCase())) return false; }
      if (f.city && v.city!==f.city) return false;
      if (v.price > f.maxPrice) return false;
      if (v.range < f.minRange) return false;
      if (v.soh < f.minSoh) return false;
      if (f.cond && v.cond!==f.cond) return false;
      if (f.connector && v.connAC!==f.connector && v.connDC!==f.connector) return false;
      if (f.v2l && !v.v2l) return false;
      if (f.verified){ const se=DB.seller(v.sellerId); if(!(se&&se.verified)) return false; }
      return true;
    });
    const score=v=>(v.featured?1000:0)+v.range+v.soh-v.price/8000;
    const cmp={ featured:(a,b)=>score(b)-score(a), priceA:(a,b)=>a.price-b.price, priceD:(a,b)=>b.price-a.price, range:(a,b)=>b.range-a.range, soh:(a,b)=>b.soh-a.soh, new:(a,b)=>b.year-a.year }[f.sort];
    return list.sort(cmp);
  }
  function activeCount(){ let n=0; ["city","cond","connector"].forEach(k=>{if(f[k])n++;}); if(f.maxPrice<DEF.maxPrice)n++; if(f.minRange>0)n++; if(f.minSoh>0)n++; if(f.v2l)n++; if(f.verified)n++; if(f.q)n++; return n; }

  /* ---- filter panel (no category here) ---- */
  function panel(onChange){
    const p = el("aside",{class:"filter-panel"});
    function rebuildCount(){ const b=p.querySelector(".fp-count"); if(b){ const n=activeCount(); b.textContent=n?`${n} ${T("activeFilters")}`:""; b.style.display=n?"":"none"; } }
    function apply(){ rebuildCount(); onChange(); }
    const grp=(title,node)=> el("div",{class:"fp-group"},[ el("div",{class:"fp-label"},title), node ]);

    const search=el("input",{class:"input",placeholder:T("mk_searchModel"),value:f.q,list:"brandSuggest",autocomplete:"off",onInput:e=>{f.q=e.target.value; debounce(apply);}});
    const citySel=el("select",{class:"select",onChange:e=>{f.city=e.target.value; apply();}},
      [el("option",{value:"",selected:!f.city},T("mk_anyCity"))].concat(DB.CITIES.map(c=>el("option",{value:c.id,selected:f.city===c.id},N(c)))));
    const condSeg=seg([["",T("all")],["new",T("cond_new")],["used",T("cond_used")]], f.cond, v=>{f.cond=v; apply();});
    const connSel=el("select",{class:"select",onChange:e=>{f.connector=e.target.value; apply();}},
      [["",T("all")],["Type 2","Type 2"],["CCS2","CCS2"],["GB/T","GB/T"],["MCS","MCS"]].map(([v,t])=>el("option",{value:v,selected:f.connector===v},t)));
    const priceR=slider(T("mk_price"),50000,900000,10000,f.maxPrice,v=>{f.maxPrice=v;},window.UI.moneyStr,apply);
    const rangeR=slider(T("mk_minRange"),0,800,20,f.minRange,v=>{f.minRange=v;},v=>v+" "+T("km"),apply);
    const sohR=slider(T("mk_minSoh"),80,100,1,f.minSoh,v=>{f.minSoh=v;},v=>v+"%",apply);
    const v2lT=toggle("V2L",f.v2l,v=>{f.v2l=v; apply();});
    const verT=toggle(T("mk_verified"),f.verified,v=>{f.verified=v; apply();});

    p.append(
      el("div",{class:"fp-head"},[
        el("div",null,[ el("b",null,T("refine")), el("span",{class:"fp-count muted",style:{display:"block",fontSize:"11px",fontWeight:"600"}}) ]),
        el("button",{class:"fp-clear",onClick:()=>{ Object.assign(f,DEF,{sort:f.sort,cat:f.cat}); onChange(true); }}, T("clearAll"))
      ]),
      grp(T("search"), search),
      grp(T("mk_city"), citySel),
      grp(T("mk_condition"), condSeg),
      grp(T("mk_connector"), connSel),
      priceR, rangeR, sohR,
      el("div",{class:"fp-group"},[ v2lT, verT ]),
    );
    rebuildCount();
    return p;
  }

  function slider(label,min,max,step,val,onSet,fmt,apply){ const out=el("span",{class:"badge badge-accent"},fmt(val));
    return el("div",{class:"fp-group"},[ el("div",{class:"row between"},[el("div",{class:"fp-label"},label),out]),
      el("input",{class:"range",type:"range",min,max,step,value:val,onInput:e=>{onSet(+e.target.value);out.textContent=fmt(+e.target.value); debounce(apply);}}) ]); }
  function seg(opts,val,onCh){ const s=el("div",{class:"seg",style:{width:"100%"}});
    opts.forEach(([v,t])=>s.append(el("button",{class:"seg-b "+(val===v?"active":""),style:{flex:"1"},onClick:(e)=>{ s.querySelectorAll("button").forEach(b=>b.classList.remove("active")); e.target.classList.add("active"); onCh(v); }},t))); return s; }
  function toggle(label,val,onSet){ const sw=el("span",{class:"switch "+(val?"on":"")});
    return el("div",{class:"row between",style:{padding:"9px 0"},onClick:()=>{val=!val;onSet(val);sw.classList.toggle("on");}},[el("div",{class:"fp-label",style:{margin:0}},label),sw]); }
  let tmr=null; function debounce(fn){ clearTimeout(tmr); tmr=setTimeout(fn,200); }

  function sortSelect(onChange){
    const opts=[["featured","sort_best"],["priceA","sort_priceA"],["priceD","sort_priceD"],["range","sort_range"],["soh","sort_soh"],["new","sort_new"]];
    return el("label",{class:"row",style:{gap:"6px",fontSize:"13px"}},[ T("sort_label"),
      el("select",{class:"select",style:{width:"auto",height:"38px"},onChange:e=>{f.sort=e.target.value; onChange();}}, opts.map(([v,k])=>el("option",{value:v,selected:f.sort===v},T(k)))) ]);
  }

  window.Pages.market = function(container, catParam){
    if (catParam!==undefined && catParam!==null) f.cat = catParam;
    const myConn = S.myConnector();
    const view = el("div",{class:"view"});

    const results = el("section",{class:"results"});
    const countEl = el("span",{class:"muted"});
    const cmpBar = el("div");
    const catStrip = el("div",{class:"chip-scroll cat-strip"});

    function buildCatStrip(){
      window.UI.clear(catStrip);
      [{id:"",name:T("all"),icon:"grid"}].concat(DB.CATS.map(c=>({id:c.id,name:N(c),icon:catIcon(c.id)}))).forEach(c=>{
        catStrip.append(el("button",{class:"chip "+(f.cat===c.id?"active":""),onClick:()=>{ f.cat=c.id; buildCatStrip(); renderResults(); }},[icon(c.icon,15),c.name]));
      });
    }
    function renderResults(){
      const list = filtered();
      countEl.textContent = `${list.length} ${T("results")}`;
      window.UI.clear(results);
      results.append(list.length
        ? el("div",{class:"grid g3"}, list.map(vehicleCard))
        : el("div",{class:"empty"},[ el("div",{class:"ic"},icon("market",28)), el("h3",null,T("noResults")), el("p",null,T("tryReset")) ]));
      window.UI.clear(cmpBar);
      if (S.get().compare.length) cmpBar.append(el("a",{class:"card pad hoverable",href:"#/compare",style:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"14px"}},[
        el("div",{class:"row",style:{gap:"8px"}},[icon("scale",20),el("b",null,`${S.get().compare.length} ${T("nav_compare")}`)]),
        el("span",{class:"btn btn-accent btn-sm"},T("compareGo"))
      ]));
    }
    function onChange(full){ if(full){ window.Router.refresh(); return; } renderResults(); }

    const fp = panel(onChange);
    const mobileBtn = el("button",{class:"btn btn-outline filters-mobile-btn",onClick:()=>{ view.querySelector(".market-layout").classList.toggle("show-filters"); }},[icon("filter",16),T("refine")]);

    // brand + model suggestions
    const suggestions = Array.from(new Set([].concat(
      DB.BRANDS.map(b=>N(b)), DB.BRANDS.map(b=>b.id), DB.VEHICLES.map(v=>N(v.model))
    )));
    const datalist = el("datalist",{id:"brandSuggest"}, suggestions.map(s=>el("option",{value:s})));

    view.append(
      head(T("mk_title")),
      catStrip,
      el("div",{class:"row between",style:{margin:"12px 0"}},[ mobileBtn, sortSelect(onChange) ]),
      datalist
    );
    if (myConn) view.append(el("div",{class:"badge badge-accent",style:{marginBottom:"12px"}},[icon("bolt",13),(S.get().lang==="ar"?"مطابقة موصّل ":"Matched to ")+myConn]));
    view.append(el("div",{class:"market-layout"},[ fp, el("div",null,[ el("div",{class:"row between",style:{marginBottom:"12px"}},[countEl]), cmpBar, results ]) ]));

    container.appendChild(view);
    buildCatStrip();
    renderResults();
  };
})();
