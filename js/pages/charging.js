/* ============================================================
   EVspace — Charging: unified map (public + P2P) with filter,
   Google Maps links, booking, and host earnings info
   ============================================================ */
window.Pages = window.Pages || {};
(function () {
  const { el, icon, T, N, moneyStr, stars, head } = window.UI;
  const DB = window.DB, S = window.Store;

  let filter = "all";                 // all | public | private
  let stationsCache = null;
  const ST5=(s)=>({ok:["badge-success","ch_status_available"],busy:["badge-warn","ch_status_busy"],off:["badge-danger","ch_status_offline"]})[s]||["badge-success","ch_status_available"];
  const gmaps=(lat,lng)=>`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  function haversine(la1,lo1,la2,lo2){ const R=6371,dLa=(la2-la1)*Math.PI/180,dLo=(lo2-lo1)*Math.PI/180; const a=Math.sin(dLa/2)**2+Math.cos(la1*Math.PI/180)*Math.cos(la2*Math.PI/180)*Math.sin(dLo/2)**2; return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a)); }
  const hostIncome=h=>Math.round(h.sessions*h.power*0.35*h.priceKwh + h.sessions*3); // rough monthly-ish

  /* ---- map ---- */
  function drawMap(box){
    if(!window.L){ box.style.display="none"; return; }
    const stations=stationsCache||DB.STATIONS;
    try{ box.innerHTML=""; box._leaflet_id=null;
      const map=L.map(box,{scrollWheelZoom:false}).setView([24.6,45.8],5);
      L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",{attribution:"© OSM, © CARTO",maxZoom:18}).addTo(map);
      if(filter!=="private") stations.forEach(s=>{ const color=s.status==="ok"?"#1E9E6A":s.status==="busy"?"#C77700":"#D64545";
        L.circleMarker([s.lat,s.lng],{radius:9,color:"#fff",weight:2,fillColor:color,fillOpacity:1}).addTo(map)
          .bindPopup(`<b>${N(s.name)}</b><br>${s.op} · ${s.power} kW · ${s.tariff} ${T("perKwh")}<br><a href="${gmaps(s.lat,s.lng)}" target="_blank" rel="noopener" style="color:#026E73;font-weight:700">${T("ch_openMaps")} ↗</a>`); });
      if(filter!=="public") DB.HOSTS.forEach(h=>{
        L.circleMarker([h.lat,h.lng],{radius:9,color:"#fff",weight:2,fillColor:"#08DE95",fillOpacity:1}).addTo(map)
          .bindPopup(`<b>🏠 ${N(h.name)}</b><br>${N(h.district)} · ${h.power} kW<br>${h.priceKwh} ${T("perKwh")} · ★ ${h.rating}<br><a href="${gmaps(h.lat,h.lng)}" target="_blank" rel="noopener" style="color:#026E73;font-weight:700">${T("ch_openMaps")} ↗</a>`); });
      setTimeout(()=>map.invalidateSize(),80);
    }catch(e){ box.style.display="none"; }
  }

  /* ---- public station card ---- */
  function stationCard(st){ const c=DB.city(st.city); const [cls,key]=ST5(st.status);
    return el("div",{class:"card pad",style:{marginBottom:"10px"}},[
      el("div",{class:"row between"},[ el("div",null,[el("b",null,N(st.name)),el("div",{class:"muted",style:{fontSize:"12px"}},`${st.op} · ${N(c)} · ${st.power} kW`)]), el("span",{class:"badge "+cls},T(key)) ]),
      el("div",{class:"wrap-gap",style:{margin:"8px 0"}},[ ...st.conns.map(cn=>el("span",{class:"badge badge-neutral"},cn)), el("span",{class:"badge badge-accent"},`${st.tariff} ${T("perKwh")}`), el("span",{class:"badge badge-neutral"},"🕒 "+st.hours) ]),
      el("div",{class:"muted",style:{fontSize:"12px",marginBottom:"8px"}}, "📍 "+N(st.amen)),
      el("div",{class:"row between"},[ el("span",{class:"muted",style:{fontSize:"11px"}},`${T("ch_verifiedOn")}: ${st.verified}`),
        el("a",{class:"btn btn-outline btn-sm",target:"_blank",rel:"noopener",href:gmaps(st.lat,st.lng)},[icon("location",15),T("ch_directions")]) ])
    ]);
  }

  /* ---- P2P host card (rich) ---- */
  function hostCard(h){ const c=DB.city(h.city); const myCity=DB.city(S.get().defaultCity);
    const dist=myCity?Math.round(haversine(myCity.lat,myCity.lng,h.lat,h.lng)):null;
    const freeSlots=h.slots.filter((_,i)=>!h.busy.includes(i)).length;
    return el("div",{class:"card pad",style:{marginBottom:"10px"}},[
      el("div",{class:"row between"},[
        el("div",{class:"row",style:{gap:"11px"}},[ el("span",{class:"host-ic"},icon("home2",22)), el("div",null,[ el("b",null,N(h.name)), el("div",{class:"muted",style:{fontSize:"12px"}}, `${N(h.district)} · ${N(c)}${dist!=null?" · "+dist+" "+T("km")+" "+T("ch_distFrom"):""}`) ])]),
        el("span",{class:"badge badge-accent"}, h.power+" kW")
      ]),
      // stats grid
      el("div",{class:"host-stats"},[
        hs(T("ch_tariff"), `${h.priceKwh} ${T("perKwh")}`),
        hs(T("sp_conn"), h.conn),
        hs(T("ch_uses"), h.sessions),
        hs(T("ready_title"), `${freeSlots} ${T("ch_available")}`),
      ]),
      el("div",{class:"row between",style:{marginTop:"10px"}},[
        el("div",{class:"row",style:{gap:"6px"}},[ stars(h.rating), el("span",{class:"muted",style:{fontSize:"12px"}}, h.rating) ]),
        el("a",{class:"btn btn-outline btn-sm",target:"_blank",rel:"noopener",href:gmaps(h.lat,h.lng)},[icon("location",14),T("ch_openMaps")])
      ]),
      el("div",{class:"badge badge-neutral",style:{margin:"8px 0",fontSize:"11px"}},[icon("shield",12),T("ch_privacy")]),
      el("button",{class:"btn btn-accent btn-block",onClick:()=>bookSlot(h)},[icon("clock",16),T("ch_bookSlot")])
    ]);
  }
  function hs(k,v){ return el("div",{class:"host-stat"},[ el("small",null,k), el("b",null,String(v)) ]); }

  function bookSlot(h){ let chosen=null;
    const grid=el("div",{class:"wrap-gap",style:{marginBottom:"12px"}});
    h.slots.forEach((s,i)=>{ const busy=h.busy.includes(i);
      const b=el("button",{class:"chip",disabled:busy,style:busy?{opacity:".4"}:{},onClick:()=>{ if(busy)return; grid.querySelectorAll(".chip").forEach(x=>x.classList.remove("active")); b.classList.add("active"); chosen=s; }},[icon("clock",14),s,busy?" ✕":""]); grid.append(b); });
    const m=window.UI.modal(T("ch_bookSlot"), el("div",null,[
      el("p",{class:"muted",style:{marginBottom:"10px"}}, `${N(h.name)} · ${h.power} kW · ${h.priceKwh} ${T("perKwh")}`),
      el("label",{style:{fontSize:"13px",fontWeight:"600"}}, S.get().lang==="ar"?"اختر فترة":"Choose a slot"), grid,
      el("div",{class:"badge badge-neutral",style:{marginBottom:"12px"}},[icon("shield",13),T("ch_privacy")]),
      el("button",{class:"btn btn-accent btn-block",onClick:async(e)=>{ if(!chosen){window.UI.toast(S.get().lang==="ar"?"اختر فترة":"Pick a slot","err");return;} e.target.disabled=true;e.target.textContent=T("loading"); await S.api.book("charging",h.id,chosen,{host:N(h.name)}); m.close(); window.UI.toast(T("booked")+" · "+chosen,"ok"); }},T("confirm"))
    ]));
  }

  /* ---- host onboarding earnings ---- */
  function hostOnboard(){ const st={kw:11,hours:4,price:0.6};
    const out=el("div",{class:"card pad",style:{color:"#fff",marginBottom:"14px",background:"var(--brand-grad)"}});
    function calc(){ const est=Math.round(st.kw*st.hours*30*st.price*0.6);
      window.UI.clear(out).append(
        el("h4",{style:{color:"#fff"}},T("ch_becomeHost")),
        el("p",{style:{color:"rgba(255,255,255,.85)",fontSize:"13px",margin:"4px 0 12px"}},T("ch_hostEarn")),
        sl(S.get().lang==="ar"?"قدرة الشاحن":"Charger power",7,22,1,st.kw,v=>st.kw=v,x=>x+" kW"),
        sl(S.get().lang==="ar"?"ساعات/يوم":"Hours/day",1,10,1,st.hours,v=>st.hours=v,x=>x+"h"),
        sl(T("ch_tariff"),0.4,1.0,0.05,st.price,v=>st.price=v,x=>x+" "+T("perKwh")),
        el("div",{class:"kpi",style:{marginTop:"8px",textAlign:"start"}},[ el("div",{class:"l"},T("ch_earnPotential")), el("div",{class:"n",dir:"ltr"}, moneyStr(est)+" "+T("ch_perMonth")) ]),
        el("button",{class:"btn btn-accent btn-block",style:{marginTop:"12px"},onClick:()=>window.UI.toast(S.get().lang==="ar"?"تم استلام طلب الاستضافة (محاكاة)":"Host request received (simulated)","ok")},T("ch_host"))
      ); }
    function sl(l,mn,mx,s,val,set,fmt){ const o=el("span",{class:"badge",style:{background:"rgba(255,255,255,.2)",color:"#fff"}},fmt(val));
      return el("div",{class:"field"},[el("div",{class:"row between"},[el("label",{style:{color:"#fff"}},l),o]), el("input",{class:"range",type:"range",min:mn,max:mx,step:s,value:val,onInput:e=>{set(+e.target.value);o.textContent=fmt(+e.target.value);calc();}})]); }
    calc(); return out;
  }

  window.Pages.charging=function(container){
    const stations=stationsCache||DB.STATIONS;
    const view=el("div",{class:"view"},[ head(T("ch_title")) ]);

    // filter segmented
    const segEl=el("div",{class:"seg",style:{marginBottom:"12px"}},[
      segBtn("all","ch_filterAll"), segBtn("public","ch_filterPublic"), segBtn("private","ch_filterPrivate")
    ]);
    function segBtn(val,key){ return el("button",{class:filter===val?"active":"",onClick:()=>{filter=val;window.Router.refresh();}}, T(key)); }
    view.append(segEl);

    // legend + refresh
    view.append(el("div",{class:"row between",style:{marginBottom:"10px",flexWrap:"wrap",gap:"8px"}},[
      el("div",{class:"wrap-gap"},[ legend("#1E9E6A",T("ch_filterPublic")), legend("#08DE95",T("ch_filterPrivate")) ]),
      el("button",{class:"chip",onClick:async(e)=>{e.target.textContent=T("loading");stationsCache=await S.api.refreshStations();window.Router.refresh();}},[icon("spark",15),S.get().lang==="ar"?"تحديث الحالة":"Refresh"])
    ]));

    // map
    const mapBox=el("div",{class:"map-box"}); view.append(mapBox);
    view.append(el("div",{class:"muted",style:{fontSize:"12px",margin:"8px 0 16px",textAlign:"center"}}, S.get().lang==="ar"?"انقر على أي علامة لفتح الموقع في خرائط Google أو للحجز":"Tap any marker to open in Google Maps or book"));

    // lists
    if(filter!=="private"){ view.append(head(T("ch_public"))); stations.forEach(s=>view.append(stationCard(s))); }
    if(filter!=="public"){ view.append(el("div",{style:{marginTop:filter==="private"?"0":"18px"}}, head(T("ch_p2p"))), hostOnboard()); DB.HOSTS.forEach(h=>view.append(hostCard(h))); }

    container.appendChild(view);
    setTimeout(()=>drawMap(mapBox),60);
  };
  function legend(color,label){ return el("span",{class:"row",style:{gap:"5px",fontSize:"12px",color:"var(--text-muted)"}},[ el("span",{style:{width:"11px",height:"11px",borderRadius:"50%",background:color,border:"2px solid #fff",boxShadow:"0 0 0 1px var(--border)",display:"inline-block"}}), label ]); }
})();
