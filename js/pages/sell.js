/* ============================================================
   EVspace — Sell: 5-step listing wizard + manual moderation
   ============================================================ */
window.Pages = window.Pages || {};
(function () {
  const { el, icon, T, N, moneyStr, brandBadge, head } = window.UI;
  const DB = window.DB, S = window.Store;

  window.Pages.sell = function(container){
    const d = { cat:"car", brand:"Tesla", model:"", year:2023, soh:95, km:20000, price:180000, connector:"Type 2", range:450, photos:0 };
    let step = 0;
    const steps = ["sl_s1","sl_s2","sl_s3","sl_s4","sl_s5"];
    const wrap = el("div");

    function paint(){
      window.UI.clear(wrap);
      wrap.append(
        el("div",{class:"stepper"}, steps.map((_,i)=>el("div",{class:"st "+(i<step?"done":i===step?"cur":"")}))),
        el("div",{class:"muted",style:{fontSize:"12px",marginBottom:"10px"}}, `${T("sl_step")} ${step+1}/5 · ${T(steps[step])}`),
        el("div",{class:"card pad"}, body())
      );
      wrap.append(el("div",{class:"row",style:{gap:"10px",marginTop:"14px"}},[
        step>0?el("button",{class:"btn btn-outline btn-block",onClick:()=>{step--;paint();}},T("back")):null,
        step<4?el("button",{class:"btn btn-primary btn-block",onClick:()=>{step++;paint();}},T("next"))
          :el("button",{class:"btn btn-accent btn-block",onClick:submit},T("sl_publish"))
      ]));
    }

    function body(){
      if (step===0) return el("div",null,[
        field(T("sl_cat"), sel(DB.CATS.map(c=>[c.id,N(c)]), d.cat, v=>d.cat=v)),
        field(T("sl_brand"), sel(DB.BRANDS.map(b=>[b.id,N(b)]), d.brand, v=>d.brand=v)),
        field(T("sl_model"), el("input",{class:"input",value:d.model,placeholder:"Model Y…",onInput:e=>d.model=e.target.value})),
        field(T("sl_year"), sel(years(), d.year, v=>d.year=+v)),
        field(T("mk_connector"), sel([["Type 2","Type 2"],["CCS","CCS"],["GB/T","GB/T"]], d.connector, v=>d.connector=v)),
      ]);
      if (step===1) return el("div",null,[
        slider(T("sl_soh"),80,100,1,d.soh,v=>d.soh=v,x=>x+"%"),
        slider(T("sp_range"),200,660,10,d.range,v=>d.range=v,x=>x+" "+T("km")),
        slider(T("sl_odo"),0,120000,1000,d.km,v=>d.km=v,x=>window.UI.num(x)),
        el("div",{class:"badge badge-neutral",style:{marginTop:"6px"}},[icon("shield",13), T("sl_getVerified")]),
      ]);
      if (step===2) return el("div",null,[
        slider(T("sl_askPrice"),50000,450000,5000,d.price,v=>d.price=v,x=>moneyStr(x)),
        el("div",{class:"muted",style:{fontSize:"13px"}}, S.get().lang==="ar"?"سنعرض مؤشر سعر عادل مقارنة بالسوق.":"We'll show a fair-price indicator vs. the market."),
      ]);
      if (step===3) return el("div",null,[
        el("div",{onClick:()=>{ d.photos=Math.min(8,d.photos+1); paint(); },
          style:{border:"2px dashed var(--border)",borderRadius:"var(--r-md)",padding:"28px",textAlign:"center",cursor:"pointer"}},[
          icon("plus",26), el("div",{style:{marginTop:"6px",fontWeight:"600"}}, T("sl_photos")),
          el("div",{class:"muted",style:{fontSize:"12px"}}, d.photos? `${d.photos} ${S.get().lang==="ar"?"صورة":"photos"}` : (S.get().lang==="ar"?"اضغط للإضافة (محاكاة)":"Tap to add (simulated)"))
        ]),
        d.photos? el("div",{class:"wrap-gap",style:{marginTop:"10px"}}, Array.from({length:d.photos},()=>el("div",{class:"sk",style:{width:"64px",height:"48px"}}))):null
      ]);
      // review
      return el("div",null,[
        el("div",{class:"row",style:{gap:"10px",marginBottom:"10px"}},[ brandBadge(d.brand,36), el("div",null,[ el("b",null, `${N(DB.brand(d.brand))} ${d.model||""}`), el("div",{class:"muted",style:{fontSize:"12px"}}, d.year+" · "+d.connector) ]) ]),
        line(T("d_soh"), d.soh+"%"), line(T("sp_range"), d.range+" "+T("km")), line(T("sl_odo"), window.UI.num(d.km)+" "+T("km")), line(T("sl_askPrice"), moneyStr(d.price)), line(T("sl_photos"), d.photos),
        el("div",{class:"badge badge-warn",style:{marginTop:"12px"}},[icon("shield",13), T("sl_moderation")]),
      ]);
    }

    async function submit(e){
      e.target.disabled=true; e.target.textContent=T("loading");
      await S.api.submitListing({ cat:d.cat, brand:d.brand, model:d.model||"EV", year:d.year, soh:d.soh, price:d.price, connector:d.connector, range:d.range });
      window.UI.clear(wrap).append(el("div",{class:"empty"},[
        el("div",{class:"ic",style:{background:"var(--brand-2-100)",color:"var(--brand-2-ink)"}}, icon("check",30)),
        el("h3",null, T("sl_submitted")),
        el("p",null, T("sl_moderation")),
        el("div",{class:"row",style:{gap:"10px",justifyContent:"center",marginTop:"14px"}},[
          el("a",{class:"btn btn-primary",href:"#/account"}, S.get().lang==="ar"?"عرض نشاطي":"View activity"),
          el("a",{class:"btn btn-accent",href:"#/services"}, T("sl_getVerified"))
        ])
      ]));
    }

    function field(label,node){ return el("div",{class:"field"},[el("label",null,label),node]); }
    function sel(opts,val,onCh){ return el("select",{class:"select",onChange:e=>onCh(e.target.value)}, opts.map(([v,t])=>el("option",{value:v,selected:String(val)===String(v)},t))); }
    function slider(label,min,max,step,val,set,fmt){ const o=el("span",{class:"badge badge-accent"},fmt(val));
      return el("div",{class:"field"},[el("div",{class:"row between"},[el("label",null,label),o]),
        el("input",{class:"range",type:"range",min,max,step,value:val,onInput:e=>{set(+e.target.value);o.textContent=fmt(+e.target.value);}})]); }
    function years(){ const a=[]; for(let y=2025;y>=2016;y--)a.push([y,y]); return a; }
    function line(k,v){ return el("div",{class:"spec-row"},[el("span",{class:"k"},k),el("span",{class:"v"},v)]); }

    paint();
    container.appendChild(el("div",{class:"view"},[ head(T("sl_title")), wrap ]));
  };
})();
