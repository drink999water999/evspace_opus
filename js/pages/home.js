/* ============================================================
   EVspace — Home dashboard (senior polish)
   ============================================================ */
window.Pages = window.Pages || {};
(function () {
  const { el, icon, T, N, vehicleCard, head, brandLogo, catIcon } = window.UI;
  const DB = window.DB, S = window.Store;

  const QUICK = [
    { ic:"bolt",   t:"nav_charging", d:"ch_public",  href:"#/charging" },
    { ic:"spark",  t:"t_finder",     d:"t_finderD",  href:"#/tools/finder" },
    { ic:"map",    t:"t_range",      d:"t_rangeD",   href:"#/tools/range" },
    { ic:"scale",  t:"t_tco",        d:"t_tcoD",     href:"#/tools/tco" },
    { ic:"wrench", t:"nav_services", d:"sv_homeCharger", href:"#/services" },
    { ic:"battery",t:"t_lab",        d:"t_labD",     href:"#/tools/lab" },
    { ic:"people", t:"nav_community",d:"cm_testdrive", href:"#/community" },
    { ic:"sell",   t:"nav_sell",     d:"sl_title",   href:"#/sell" },
  ];

  window.Pages.home = function(container){
    const featured = DB.VEHICLES.filter(v=>v.featured).slice(0,6);
    const myVeh = S.myVehicle();
    const view = el("div",{class:"view"});

    /* ---- hero ---- */
    view.append(el("div",{class:"hero",style:{marginBottom:"22px"}},[
      el("div",{class:"bg"}, el("img",{src:DB.IMG.showroom.src, alt:""})),
      el("div",{class:"scrim"}),
      el("div",{class:"inner"},[
        el("div",{class:"eyebrow",style:{color:"var(--brand-2)"}}, "EVspace · "+(S.get().lang==="ar"?"السعودية":"Saudi Arabia")),
        el("h1",null, T("tagline")),
        el("p",{class:"sub"}, T("home_hero_sub")),
        el("div",{class:"row",style:{gap:"10px",marginTop:"18px"}},[
          el("a",{class:"btn btn-accent btn-lg",href:"#/market"},[icon("market",18),T("home_browse")]),
          el("a",{class:"btn btn-outline btn-lg",style:{borderColor:"rgba(255,255,255,.55)",color:"#fff"},href:"#/tools/finder"},[icon("spark",18),T("home_findCar")])
        ]),
        el("div",{class:"kpi-row",style:{marginTop:"24px"}},[
          kpi(DB.VEHICLES.length, T("kpi_listings")),
          kpi("+"+DB.STATIONS.length, T("kpi_stations")),
          kpi(DB.CITIES.length, T("kpi_cities")),
        ])
      ])
    ]));

    /* ---- compatibility strip ---- */
    view.append(!myVeh
      ? el("a",{class:"card pad hoverable compat-strip",href:"#/account"},[
          el("span",{class:"compat-ic"}, icon("bolt",22)),
          el("div",null,[ el("b",null,T("home_setVeh")), el("div",{class:"muted",style:{fontSize:"13px"}},T("home_setVehD")) ]),
          el("span",{class:"compat-arrow"}, icon("chevron",20))
        ])
      : el("div",{class:"card pad compat-strip"},[
          window.UI.brandBadge(myVeh.brand,40),
          el("div",null,[ el("b",null,window.UI.modelName(myVeh)), el("div",{class:"muted",style:{fontSize:"13px"}}, (S.get().lang==="ar"?"موصّلك: ":"Your connector: ")+myVeh.connAC) ]),
          el("a",{class:"btn btn-outline btn-sm",href:"#/tools/lab",style:{marginInlineStart:"auto"}}, T("t_lab"))
        ]));

    /* ---- categories (big tiles) ---- */
    view.append(head(T("home_categories")));
    view.append(el("div",{class:"cat-grid"}, DB.CATS.map(c=>{
      const sample = DB.VEHICLES.find(v=>v.cat===c.id && v.img && v.img.src);
      const bg = el("div",{class:"cat-bg"});
      if (sample){ const img=el("img",{src:sample.img.src,loading:"lazy"}); img.addEventListener("error",()=>img.remove()); bg.appendChild(img); }
      const count = DB.VEHICLES.filter(v=>v.cat===c.id).length;
      return el("a",{class:"cat-tile", href:"#/market/"+c.id},[
        bg, el("div",{class:"cat-scrim"}),
        el("div",{class:"cat-lbl"},[
          el("span",{class:"cat-ic"}, icon(catIcon(c.id),22)),
          el("span",null,[ el("b",null,N(c)), el("small",null, `${count} ${S.get().lang==="ar"?"عرض":"listings"}`) ])
        ])
      ]);
    })));

    /* ---- brands (bigger) ---- */
    view.append(head(T("home_brands")));
    view.append(el("div",{class:"brand-strip",style:{marginBottom:"24px"}},
      DB.BRANDS.filter(b=>b.logo).map(b=> el("a",{class:"brand-pill",href:"#/market"}, brandLogo(b.id,30)))));

    /* ---- quick actions (aligned grid) ---- */
    view.append(head(T("home_quick")));
    view.append(el("div",{class:"quick-grid"}, QUICK.map(q=>
      el("a",{class:"tile",href:q.href},[
        el("span",{class:"ic"},icon(q.ic,22)),
        el("span",{class:"t"},T(q.t)),
        el("span",{class:"d"},T(q.d))
      ]))));

    /* ---- suggested cars ---- */
    view.append(head(T("home_featured"), el("a",{class:"btn btn-ghost btn-sm",href:"#/market"}, T("viewAll"))));
    view.append(el("div",{class:"grid g3",style:{marginBottom:"24px"}}, featured.map(vehicleCard)));

    /* ---- stories ---- */
    view.append(head(T("home_stories")));
    view.append(el("div",{class:"grid g3"}, DB.STORIES.map(s=>
      el("a",{class:"card pad hoverable",href:"#/community"},[
        el("div",{class:"row between",style:{marginBottom:"8px"}},[ el("span",{class:"eyebrow"}, N(s.who)), el("span",{class:"badge badge-neutral"},"♥ "+s.likes) ]),
        el("p",{style:{fontSize:"14.5px"}}, N(s.text))
      ]))));

    container.appendChild(view);
  };

  function kpi(n,l){ return el("div",{class:"kpi"},[ el("div",{class:"n", dir:"ltr"}, n), el("div",{class:"l"}, l) ]); }
})();
