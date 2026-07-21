/* ============================================================
   EVspace — Compare (up to 4 vehicles, grouped rows, best cell)
   ============================================================ */
window.Pages = window.Pages || {};
(function () {
  const { el, icon, T, N, moneyStr, brandBadge, head } = window.UI;
  const DB = window.DB, S = window.Store;

  const ROWS = [
    { k:"price",  label:"tco_price",  fmt:v=>moneyStr(v.price), best:"min" },
    { k:"range",  label:"sp_range",   fmt:v=>v.range?v.range+" "+T("km"):"—", best:"max" },
    { k:"soh",    label:"d_soh",      fmt:v=>v.soh+"%", best:"max" },
    { k:"batt",   label:"sp_batt",    fmt:v=>v.batt+" "+T("kwh"), best:"max" },
    { k:"dc",     label:"sp_dc",      fmt:v=>v.dc?v.dc+" kW":"—", best:"max" },
    { k:"t1080",  label:"sp_charge",  fmt:v=>v.t1080?v.t1080+" "+T("min"):"—", best:"min" },
    { k:"connDC", label:"sp_conn",    fmt:v=>v.connDC!=="—"?v.connDC:v.connAC, best:null },
    { k:"power",  label:"sp_power",   fmt:v=>v.power>1?v.power+" hp":"—", best:"max" },
    { k:"accel",  label:"sp_accel",   fmt:v=>v.accel>0?v.accel+"s":"—", best:"min" },
    { k:"v2l",    label:"sp_v2l",     fmt:v=>v.v2l?T("yes"):T("no"), best:null },
    { k:"year",   label:"sl_year",    fmt:v=>v.year, best:"max" },
  ];

  window.Pages.compare = function(container){
    const ids = S.get().compare;
    const vs = ids.map(id=>DB.veh(id)).filter(Boolean);

    if (!vs.length){
      container.appendChild(el("div",{class:"view"},[
        head(T("nav_compare")),
        el("div",{class:"empty"},[ el("div",{class:"ic"},icon("scale",28)),
          el("h3",null, S.get().lang==="ar"?"لا سيارات للمقارنة":"Nothing to compare"),
          el("p",null, S.get().lang==="ar"?"أضف سيارات من السوق.":"Add vehicles from the market."),
          el("a",{class:"btn btn-primary",href:"#/market",style:{marginTop:"12px"}}, T("home_browse")) ])
      ]));
      return;
    }

    // header cards
    const colW = Math.max(150, Math.floor(760/vs.length));
    const headerCells = vs.map(v=> el("th",{style:{minWidth:colW+"px",padding:"8px",verticalAlign:"top"}},[
      el("div",{class:"card",style:{padding:"10px"}},[
        el("div",{class:"row between"},[ brandBadge(v.brand,28),
          el("button",{class:"icon-btn",style:{width:"28px",height:"28px"}, onClick:()=>{ S.toggle("compare",v.id); window.Router.refresh(); }}, icon("x",16)) ]),
        el("a",{href:"#/vehicle/"+v.id, style:{fontWeight:"600",fontSize:"13px",display:"block",marginTop:"6px"}}, window.UI.modelName(v)),
        el("div",{class:"muted",style:{fontSize:"11px"}}, N(DB.city(v.city)))
      ])
    ]));

    const rows = ROWS.map(r=>{
      const vals = vs.map(v=>v[r.k]);
      let bestIdx = -1;
      if (r.best){ let bv = r.best==="min"?Math.min(...vals):Math.max(...vals); bestIdx = vals.indexOf(bv); }
      return el("tr",null,[
        el("td",{style:{padding:"10px 8px",color:"var(--text-muted)",fontSize:"13px",fontWeight:"600",whiteSpace:"nowrap"}}, T(r.label)),
        ...vs.map((v,i)=> el("td",{style:{padding:"10px 8px",textAlign:"center",fontSize:"14px",fontWeight: i===bestIdx?"700":"500",
          background: i===bestIdx?"var(--brand-2-100)":"transparent", color: i===bestIdx?"var(--brand-2-ink)":"var(--text)", borderRadius:"8px"}},[
          r.fmt(v), i===bestIdx?el("span",{style:{marginInlineStart:"4px"}},icon("check",13)):null ]))
      ]);
    });

    const table = el("table",{style:{width:"100%",borderCollapse:"separate",borderSpacing:"0"}},[
      el("thead",null, el("tr",null,[ el("th",null,""), ...headerCells ])),
      el("tbody",null, rows)
    ]);

    container.appendChild(el("div",{class:"view"},[
      head(T("nav_compare"), el("a",{class:"btn btn-outline btn-sm",href:"#/market"},[icon("plus",16),T("compareAdd")])),
      el("div",{style:{overflowX:"auto"}}, table)
    ]));
  };
})();
