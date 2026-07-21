/* ============================================================
   EVspace — Account: OTP sign-in, default vehicle/city, saved,
   alerts, preferences (lang/theme/brand)
   ============================================================ */
window.Pages = window.Pages || {};
(function () {
  const { el, icon, T, N, brandBadge, head } = window.UI;
  const DB = window.DB, S = window.Store;

  function signInCard(){
    let phone = "", stage = "phone";
    const box = el("div",{class:"card pad",style:{marginBottom:"14px"}});
    function paint(){
      window.UI.clear(box).append(el("h4",{style:{marginBottom:"12px"}}, T("ac_signin")));
      if (stage==="phone"){
        box.append(
          el("div",{class:"field"},[ el("label",null,T("ac_phone")),
            el("input",{class:"input",type:"tel",placeholder:"05xxxxxxxx",value:phone,onInput:e=>phone=e.target.value}) ]),
          el("button",{class:"btn btn-primary btn-block",onClick:async(e)=>{
            if(phone.length<9){window.UI.toast(S.get().lang==="ar"?"رقم غير صحيح":"Invalid number","err");return;}
            e.target.disabled=true;e.target.textContent=T("loading");
            await S.api.sendOtp(phone); stage="otp"; paint();
          }}, T("ac_sendOtp"))
        );
      } else {
        let code="";
        box.append(
          el("div",{class:"field"},[ el("label",null,T("ac_otp")),
            el("input",{class:"input",type:"text",inputmode:"numeric",placeholder:"0000",onInput:e=>code=e.target.value}),
            el("div",{class:"help"}, T("ac_otpHint")) ]),
          el("button",{class:"btn btn-accent btn-block",onClick:async(e)=>{
            e.target.disabled=true;e.target.textContent=T("loading");
            const r=await S.api.verifyOtp(phone,code);
            if(r.ok){ window.UI.toast(T("ac_signedIn"),"ok"); window.Router.refresh(); }
            else { window.UI.toast(S.get().lang==="ar"?"رمز خاطئ":"Wrong code","err"); e.target.disabled=false; e.target.textContent=T("ac_verify"); }
          }}, T("ac_verify"))
        );
      }
    }
    paint();
    return box;
  }

  function prefsCard(){
    const st = S.get();
    const langSeg = seg([["ar","العربية"],["en","English"]], st.lang, v=>{ S.set({lang:v}); window.applyPrefs(); window.Router.refresh(); });
    const themeSeg = seg([["light","☀︎"],["dark","🌙"]], st.theme, v=>{ S.set({theme:v}); window.applyPrefs(); });
    const brandSeg = seg([["orbit",S.get().lang==="ar"?"المدار":"Orbit"],["car",S.get().lang==="ar"?"السيارة":"Car"]], st.brand, v=>{ S.set({brand:v}); window.applyPrefs(); window.Router.refresh(); });
    const rows=[ row(T("ac_lang"), langSeg), row(T("ac_theme"), themeSeg) ];
    if(!window.EV_BRAND) rows.push(row(T("ac_brand"), brandSeg));  // brand locked per HTML variant
    return el("div",{class:"card pad",style:{marginBottom:"14px"}},[
      el("h4",{class:"row",style:{gap:"6px",marginBottom:"12px"}},[icon("settings",18),T("ac_prefs")]),
      ...rows
    ]);
  }
  function row(k,node){ return el("div",{class:"row between",style:{padding:"8px 0",borderBottom:"1px solid var(--border)"}},[ el("span",{style:{fontWeight:"600",fontSize:"14px"}},k), node ]); }
  function seg(opts,val,onCh){ const s=el("div",{class:"seg"});
    opts.forEach(([v,t])=>s.append(el("button",{class:val===v?"active":"",onClick:(e)=>{ s.querySelectorAll("button").forEach(b=>b.classList.remove("active")); e.target.classList.add("active"); onCh(v); }},t))); return s; }

  function defaultsCard(){
    const st = S.get();
    return el("div",{class:"card pad",style:{marginBottom:"14px"}},[
      el("h4",{style:{marginBottom:"12px"}}, S.get().lang==="ar"?"سيارتي ومدينتي":"My vehicle & city"),
      el("div",{class:"field"},[ el("label",null,T("ac_myVehicle")),
        el("select",{class:"select",onChange:e=>{ S.set({defaultVehicle:e.target.value||null}); window.Router.refresh(); }},
          [el("option",{value:"",selected:!st.defaultVehicle}, T("ac_none"))].concat(DB.VEHICLES.map(v=>el("option",{value:v.id,selected:st.defaultVehicle===v.id},`${window.UI.modelName(v)} (${v.connAC})`)))) ]),
      st.defaultVehicle?el("div",{class:"badge badge-accent",style:{marginBottom:"10px"}},[icon("bolt",13), (S.get().lang==="ar"?"الموصّل: ":"Connector: ")+S.myConnector()]):null,
      el("div",{class:"field",style:{marginBottom:"0"}},[ el("label",null,T("ac_myCity")),
        el("select",{class:"select",onChange:e=>{ S.set({defaultCity:e.target.value}); window.Router.refresh(); }},
          DB.CITIES.map(c=>el("option",{value:c.id,selected:st.defaultCity===c.id},N(c)))) ])
    ]);
  }

  function alertsCard(){
    const st = S.get();
    const mk=(key,label)=>{ const sw=el("span",{class:"switch "+(st.alerts[key]?"on":"")});
      return el("div",{class:"row between",style:{padding:"8px 0"},onClick:()=>{ const a=Object.assign({},S.get().alerts); a[key]=!a[key]; S.set({alerts:a}); sw.classList.toggle("on"); }},[ el("span",{style:{fontWeight:"600",fontSize:"14px"}},label), sw ]); };
    return el("div",{class:"card pad",style:{marginBottom:"14px"}},[
      el("h4",{style:{marginBottom:"8px"}}, T("ac_alerts")),
      mk("priceDrops",T("alert_priceDrops")), mk("newListings",T("alert_newListings")), mk("charging",T("alert_charging"))
    ]);
  }

  function savedCard(){
    const st = S.get();
    const saved = st.saved.map(id=>DB.veh(id)).filter(Boolean);
    return el("div",{class:"card pad",style:{marginBottom:"14px"}},[
      el("h4",{style:{marginBottom:"10px"}}, `${T("ac_saved")} (${saved.length})`),
      saved.length ? el("div",{class:"grid g3"}, saved.map(window.UI.vehicleCard))
        : el("div",{class:"muted"}, T("ac_none"))
    ]);
  }

  function activityCard(){
    const st = S.get();
    if (!st.bookings.length && !st.offers.length && !st.listings.length) return null;
    const item=(txt,badge)=>el("div",{class:"spec-row"},[el("span",{class:"k"},txt),badge]);
    return el("div",{class:"card pad",style:{marginBottom:"14px"}},[
      el("h4",{style:{marginBottom:"8px"}}, S.get().lang==="ar"?"نشاطي":"My activity"),
      ...st.listings.map(l=>item(`${l.brand} ${l.model}`, el("span",{class:"badge "+(l.status==="approved"?"badge-success":"badge-warn")}, l.status==="approved"?(S.get().lang==="ar"?"منشور":"Live"):(S.get().lang==="ar"?"قيد المراجعة":"Pending")))),
      ...st.offers.map(o=>{ const v=DB.veh(o.vehId); return item(`${S.get().lang==="ar"?"عرض":"Offer"}: ${v?v.model:o.vehId}`, el("span",{class:"badge badge-accent"}, window.UI.moneyStr(o.amount))); }),
      ...st.bookings.map(b=>item(`${b.kind} · ${b.slot||""}`, el("span",{class:"badge badge-success"}, T("booked"))))
    ]);
  }

  window.Pages.account = function(container){
    const st = S.get();
    const view = el("div",{class:"view"},[ head(T("ac_title")) ]);

    if (st.user){
      view.append(
        el("div",{class:"card pad",style:{marginBottom:"14px",display:"flex",alignItems:"center",gap:"12px"}},[
          el("div",{style:{width:"46px",height:"46px",borderRadius:"50%",background:"var(--brand-grad)",display:"grid",placeItems:"center",color:"#fff"}}, icon("user",22)),
          el("div",null,[ el("b",null, st.user.phone), el("div",{class:"muted",style:{fontSize:"12px"}}, T("ac_signedIn")) ]),
          el("button",{class:"btn btn-outline btn-sm",style:{marginInlineStart:"auto"},onClick:()=>{ S.api.signOut(); window.Router.refresh(); }}, T("ac_signout"))
        ]),
        defaultsCard(), savedCard(), activityCard(), alertsCard(), prefsCard()
      );
    } else {
      view.append(signInCard(), defaultsCard(), savedCard(), prefsCard());
    }
    container.appendChild(view);
  };
})();
