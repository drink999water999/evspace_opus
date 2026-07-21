/* ============================================================
   EVspace — Services: home-charger match, inspection, care plan
   ============================================================ */
window.Pages = window.Pages || {};
(function () {
  const { el, icon, T, N, moneyStr, stars, head, photo } = window.UI;
  const DB = window.DB, S = window.Store;

  function homeChargerFlow(){
    const st={prop:"villa",tech:DB.TECHS[0].id};
    const rec={ villa:{id:"autel-22",note:{ar:"يوصى بشاحن ٢٢ كيلوواط للفيلا",en:"22kW recommended for villas"}},
                apt:{id:"wb-pulsar11",note:{ar:"١١ كيلوواط أنسب للشقق",en:"11kW suits apartments"}} };
    const out=el("div");
    function paint(){ const p=DB.PRODUCTS.find(x=>x.id===rec[st.prop].id),tech=DB.TECHS.find(i=>i.id===st.tech);
      window.UI.clear(out).append(
        el("div",{class:"field"},[el("label",null,T("sv_property")),
          el("div",{class:"seg"},[ el("button",{class:st.prop==="villa"?"active":"",onClick:(e)=>{st.prop="villa";seg(e);paint();}},T("prop_villa")),
            el("button",{class:st.prop==="apt"?"active":"",onClick:(e)=>{st.prop="apt";seg(e);paint();}},T("prop_apt")) ])]),
        el("div",{class:"card pad",style:{margin:"10px 0",borderInlineStart:"4px solid var(--brand-2)"}},[
          el("div",{class:"row between"},[el("b",null,N(p.name)),el("span",{class:"price"},moneyStr(p.price))]),
          el("div",{class:"muted",style:{fontSize:"12px",marginTop:"4px"}},N(rec[st.prop].note)) ]),
        el("div",{class:"field"},[el("label",null,T("sv_installer")),
          el("select",{class:"select",onChange:e=>{st.tech=e.target.value;paint();}},DB.TECHS.map(i=>el("option",{value:i.id,selected:i.id===st.tech},`${N(i.name)} · ${N(DB.city(i.city))} · ${moneyStr(i.price)}`)))]),
        el("div",{class:"row between"},[ stars(tech.rating), el("span",{class:"muted",style:{fontSize:"12px"}},`${tech.jobs} ${S.get().lang==="ar"?"عملية":"jobs"}`) ]),
        el("button",{class:"btn btn-accent btn-block",style:{marginTop:"12px"},onClick:async(e)=>{ e.target.disabled=true;e.target.textContent=T("loading"); await S.api.book("installation",tech.id,"TBD",{charger:N(p.name)}); window.UI.toast(T("booked"),"ok"); e.target.disabled=false;e.target.textContent=T("sv_bookInstall"); }},T("sv_bookInstall"))
      );
    }
    paint();
    return el("div",{class:"card",style:{marginBottom:"14px",overflow:"hidden"}},[ photo(DB.IMG.charger,150),
      el("div",{class:"card-body"},[ el("h4",{class:"row",style:{gap:"6px",marginBottom:"12px"}},[icon("home2",18),T("sv_homeCharger")]), out ]) ]);
  }

  function inspectionCard(){
    const st={city:S.get().defaultCity};
    return el("div",{class:"card",style:{marginBottom:"14px",overflow:"hidden"}},[ photo(DB.IMG.inspect,150),
      el("div",{class:"card-body"},[
        el("h4",{class:"row",style:{gap:"6px",marginBottom:"8px"}},[icon("shield",18),T("sv_inspection")]),
        el("p",{class:"muted",style:{fontSize:"13px",marginBottom:"10px"}},S.get().lang==="ar"?"فحص مستقل معتمد يصدر شهادة صحة البطارية (SoH).":"Independent certified inspection issues a battery-health (SoH) certificate."),
        el("select",{class:"select",style:{marginBottom:"10px"},onChange:e=>st.city=e.target.value},DB.CITIES.map(c=>el("option",{value:c.id,selected:c.id===st.city},N(c)))),
        el("button",{class:"btn btn-primary btn-block",onClick:async(e)=>{ e.target.disabled=true;e.target.textContent=T("loading"); await S.api.book("inspection",st.city,"TBD"); window.UI.toast(T("booked"),"ok"); e.target.disabled=false;e.target.textContent=T("book"); }},T("book"))
      ]) ]);
  }

  function carePlan(){
    const plans=[ {name:{ar:"أساسي",en:"Basic"},price:99,feat:{ar:"فحص دوري + دعم",en:"Periodic check + support"}},
      {name:{ar:"بلس",en:"Plus"},price:199,feat:{ar:"تغطية بطارية + مساعدة طريق",en:"Battery cover + roadside"}},
      {name:{ar:"شامل",en:"Total"},price:349,feat:{ar:"كل شيء + سيارة بديلة",en:"Everything + courtesy car"}} ];
    return el("div",{class:"card pad"},[ el("h4",{class:"row",style:{gap:"6px",marginBottom:"12px"}},[icon("spark",18),T("sv_care")]),
      el("div",{class:"grid g3"},plans.map((p,i)=>el("div",{class:"card pad",style:{textAlign:"center",border:i===1?"2px solid var(--brand-2)":"1px solid var(--border)"}},[
        i===1?el("span",{class:"badge badge-accent",style:{marginBottom:"6px"}},S.get().lang==="ar"?"الأكثر شعبية":"Popular"):null,
        el("b",null,N(p.name)), el("div",{class:"price",style:{fontSize:"22px",margin:"6px 0"}},moneyStr(p.price)+"/"+(S.get().lang==="ar"?"شهر":"mo")),
        el("div",{class:"muted",style:{fontSize:"12px",minHeight:"32px"}},N(p.feat)),
        el("button",{class:"btn btn-sm "+(i===1?"btn-accent":"btn-outline")+" btn-block",style:{marginTop:"8px"},onClick:()=>window.UI.toast(S.get().lang==="ar"?"تم الاشتراك (محاكاة)":"Subscribed (simulated)","ok")},T("submit")) ]))) ]);
  }
  function seg(e){ const p=e.target.parentNode; p.querySelectorAll("button").forEach(b=>b.classList.remove("active")); e.target.classList.add("active"); }

  window.Pages.services=function(container){ container.appendChild(el("div",{class:"view"},[ head(T("sv_title")), homeChargerFlow(), inspectionCard(), carePlan() ])); };
})();
