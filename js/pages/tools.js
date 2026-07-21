/* ============================================================
   EVspace — Tools: finder, range map, range lab, TCO, bundle,
   in-car simulator, AR preview
   ============================================================ */
window.Pages = window.Pages || {};
(function () {
  const { el, icon, T, N, money, moneyStr, num, head, vehicleCard, brandBadge, modelName } = window.UI;
  const DB = window.DB, S = window.Store;
  const firstVeh = ()=> S.get().defaultVehicle || "tesla-my";
  const mopts = ()=> DB.VEHICLES.map(x=>[x.id, modelName(x)]);

  const TOOLS = [
    { id:"finder",  ic:"spark",  t:"t_finder",   d:"t_finderD" },
    { id:"range",   ic:"map",    t:"t_range",    d:"t_rangeD" },
    { id:"compare", ic:"scale",  t:"nav_compare",d:"compareD", href:"#/compare" },
    { id:"lab",     ic:"battery",t:"t_lab",      d:"t_labD" },
    { id:"tco",     ic:"scale",  t:"t_tco",      d:"t_tcoD" },
    { id:"bundle",  ic:"tools",  t:"t_bundle",   d:"t_bundleD" },
    { id:"sim",     ic:"car",    t:"t_sim",      d:"t_simD" },
    { id:"ar",      ic:"ar",     t:"t_ar",       d:"t_arD" },
  ];

  function hub(container){
    container.appendChild(el("div",{class:"view"},[ head(T("t_title")),
      el("div",{class:"grid g2"}, TOOLS.map(tl=> el("a",{class:"tile",href:tl.href||("#/tools/"+tl.id)},[
        el("span",{class:"ic"},icon(tl.ic,22)), el("span",{class:"t"},T(tl.t)), el("span",{class:"d"},T(tl.d)) ]))) ]));
  }
  function shell(title,node){ return el("div",{class:"view"},[
    el("div",{class:"row",style:{gap:"8px",marginBottom:"12px"}},[ el("a",{class:"icon-btn",href:"#/tools"},icon("chevron",20)), el("h2",{style:{fontSize:"21px"}},title) ]), node ]); }

  /* 1) finder */
  function finder(container){
    const ans={budget:250000,trip:150,city:S.get().defaultCity,seats:5,priority:"range"};
    let step=0;
    const steps=[
      {key:"finder_q1",render:()=>sliderQ(T("mk_price"),50000,900000,10000,ans.budget,v=>ans.budget=v,x=>moneyStr(x))},
      {key:"finder_q2",render:()=>sliderQ(T("t_range"),50,700,10,ans.trip,v=>ans.trip=v,x=>x+" "+T("km"))},
      {key:"finder_q3",render:()=>selQ(DB.CITIES.map(c=>[c.id,N(c)]),ans.city,v=>ans.city=v)},
      {key:"finder_q4",render:()=>selQ([[1,"1-2"],[5,"5"],[7,"7"]],ans.seats,v=>ans.seats=+v)},
      {key:"finder_q5",render:()=>selQ([["range",T("finder_priority_range")],["price",T("finder_priority_price")],["perf",T("finder_priority_perf")]],ans.priority,v=>ans.priority=v)},
    ];
    const wrap=el("div");
    function paint(){ window.UI.clear(wrap);
      if(step>=steps.length) return results();
      const s=steps[step];
      wrap.append(
        el("div",{class:"stepper"},steps.map((_,i)=>el("div",{class:"st "+(i<step?"done":i===step?"cur":"")}))),
        el("div",{class:"card pad"},[ el("h3",{style:{marginBottom:"14px"}},T(s.key)), s.render(),
          el("div",{class:"row",style:{gap:"10px",marginTop:"16px"}},[
            step>0?el("button",{class:"btn btn-outline btn-block",onClick:()=>{step--;paint();}},T("back")):null,
            el("button",{class:"btn btn-primary btn-block",onClick:()=>{step++;paint();}}, step===steps.length-1?T("finder_result"):T("next")) ]) ]));
    }
    function results(){
      const scored=DB.VEHICLES.filter(v=>v.cat==="car"||v.seats>=Math.min(ans.seats,2)).map(v=>{ let s=0;
        if(v.price<=ans.budget)s+=30; else s-=(v.price-ans.budget)/8000;
        if(v.range>=ans.trip*2)s+=25; else if(v.range>=ans.trip)s+=12;
        if(v.seats>=ans.seats)s+=10;
        if(ans.priority==="range")s+=v.range/12;
        if(ans.priority==="price")s+=(900000-v.price)/24000;
        if(ans.priority==="perf")s+=(v.power/20)+(v.accel>0?(8-v.accel)*4:0);
        if(v.city===ans.city)s+=6;
        return {v,s}; }).sort((a,b)=>b.s-a.s).slice(0,3);
      const max=scored[0].s;
      wrap.append(
        el("div",{class:"row between",style:{marginBottom:"12px"}},[ el("h3",null,T("finder_result")), el("button",{class:"btn btn-outline btn-sm",onClick:()=>{step=0;paint();}},T("reset")) ]),
        el("div",{class:"grid g3"}, scored.map(({v,s})=>{ const pct=Math.max(60,Math.round(s/max*100));
          const card=vehicleCard(v); card.style.position="relative";
          card.insertBefore(el("div",{class:"badge badge-accent",style:{position:"absolute",margin:"8px",zIndex:"3"}},pct+"% "+T("match")),card.firstChild); return card; })));
    }
    paint(); container.appendChild(shell(T("t_finder"),wrap));
  }

  /* 2) range map — full interactive widget (charge %, temp, click-to-route) */
  function svg(n,s){ return `<svg width="${s||18}" height="${s||18}" viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle">${window.UI.ICONS[n]||""}</svg>`; }
  function realRange(v,tempC,style){ let eff=1; eff-=Math.max(0,(tempC-25))*0.007; eff-=Math.max(0,(15-tempC))*0.006; eff+=[0.05,0,-0.12][style]; return Math.max(0.5,eff)*v.range; }
  function distKm(a,b){ return Math.round(haversine(a.lat,a.lng,b.lat,b.lng)*1.25); }

  function buildRangeWidget(host, opts){
    opts=opts||{}; const compact=!!opts.compact;
    const cars=DB.VEHICLES.filter(v=>["car","truck","motorcycle"].includes(v.cat));
    const fixed=(opts.vehicle&&["car","truck","motorcycle"].includes(opts.vehicle.cat))?opts.vehicle:null;
    const st={ vehicle:fixed||DB.veh(firstVeh())||cars[0], origin:null, map:null, layers:[], usable:0, round:0, routeLayers:[], routeReq:0, lastTrip:null };
    if(!["car","truck","motorcycle"].includes(st.vehicle.cat)) st.vehicle=cars[0];
    host.innerHTML=`
    <div class="rw-cols${compact?" compact":""}">
      <div class="rw-controls">
        ${fixed?"":`<div class="field"><label>${T("rm_vehicle")}</label>
          <select class="select" data-r="veh">${cars.map(v=>`<option value="${v.id}" ${v.id===st.vehicle.id?"selected":""}>${modelName(v)} (${v.range} ${T("km")})</option>`).join("")}</select></div>`}
        <div class="field"><label>${T("rm_from")}</label>
          <div style="display:flex;gap:8px">
            <select class="select" data-r="city" style="flex:1">${DB.CITIES.map(c=>`<option value="${c.id}" ${c.id===S.get().defaultCity?"selected":""}>${N(c)}</option>`).join("")}</select>
            <button class="btn btn-primary btn-sm" data-r="loc">${svg("location",15)} ${T("rm_useMyLoc")}</button>
          </div></div>
        <div class="calc-row"><label>${T("rm_charge")} <b data-r="chgV">90%</b></label><input type="range" class="range" data-r="chg" min="30" max="100" step="5" value="90"></div>
        <div class="calc-row"><label>${T("rm_temp")} <b data-r="tmpV">45°C</b></label><input type="range" class="range" data-r="tmp" min="15" max="52" value="45"></div>
        ${compact?"":`<div class="calc-row"><label>${T("rm_reserve")} <b data-r="resV">15%</b></label><input type="range" class="range" data-r="res" min="5" max="30" step="5" value="15"></div>
        <div class="field"><label>${T("rm_style")}</label>
          <select class="select" data-r="style"><option value="0">${T("rm_styleCalm")}</option><option value="1" selected>${T("rm_styleNormal")}</option><option value="2">${T("rm_styleSport")}</option></select></div>`}
        <div class="result-hero" style="padding:20px"><div class="big" data-r="out">—</div><div class="cap">${T("rm_usable")} · ${T("rm_acNote")}</div></div>
        <div class="trip-result" data-r="trip" hidden></div>
        <div class="range-legend">
          <div class="leg-card"><i style="background:rgba(8,222,149,.28);border:2px solid #08DE95"></i><span><b>${T("range_oneway")} — <span data-r="owKm"></span> ${T("km")}</b><small>${T("rm_oneWayD")}</small></span></div>
          <div class="leg-card"><i style="background:rgba(37,99,235,.24);border:2px dashed #2563eb"></i><span><b>${T("range_round")} — <span data-r="rtKm"></span> ${T("km")}</b><small>${T("rm_roundD")}</small></span></div>
          <div class="tip-band light" style="font-size:12px">${svg("location",15)} ${T("rm_clickHint")}</div>
          <div class="tip-band light" style="font-size:12px">${svg("spark",15)} ${T("rm_returnHint")}</div>
        </div>
        <div data-r="cities"></div>
      </div>
      <div class="map-box rw-map clickable-map"><div data-r="map" style="width:100%;height:100%"></div></div>
    </div>`;

    const $=s=>host.querySelector(`[data-r="${s}"]`);
    const cityById=id=>DB.city(id);

    function clearTrip(){ st.routeLayers.forEach(l=>{try{l.remove();}catch(e){}}); st.routeLayers=[]; st.lastTrip=null; st.routeReq++; const b=$("trip"); if(b){b.hidden=true;b.innerHTML="";} }
    function renderTrip(trip){ st.lastTrip=trip; const {lat,lng,distance,geometry,isRoad}=trip;
      const usable=st.usable,round=st.round; const reachable=distance<=usable, roundOk=distance<=round;
      const chg=+$("chg").value, res=$("res")?+$("res").value:15;
      const arrive=Math.max(0,Math.round((chg-res)*(1-distance/usable)+res));
      const color=reachable?"#2563eb":"#cc3a3a";
      if(st.map){ st.routeLayers.forEach(l=>{try{l.remove();}catch(e){}}); st.routeLayers=[];
        const o=[st.origin.lat,st.origin.lng];
        const line=geometry?L.geoJSON(geometry,{style:{color,weight:5,opacity:.9}}).addTo(st.map):L.polyline([o,[lat,lng]],{color,weight:4,dashArray:"8 8",opacity:.85}).addTo(st.map);
        const destMk=L.circleMarker([lat,lng],{radius:9,color:"#fff",weight:3,fillColor:color,fillOpacity:1}).addTo(st.map).bindTooltip(T("rm_dest"),{direction:"top"});
        st.routeLayers.push(line,destMk);
        try{ st.map.fitBounds(line.getBounds(),{padding:[46,46],maxZoom:10}); }catch(e){} }
      const box=$("trip"); if(box){ box.hidden=false; box.className=`trip-result ${reachable?"reachable":"unreachable"}`;
        box.innerHTML=`<div class="tr-top"><b class="tr-km">${distance.toFixed(0)} <small>${T("km")}</small></b>
          <span class="badge ${isRoad?"badge-success":"badge-warn"}">${isRoad?T("rm_roadRoute"):T("rm_geoEst")}</span>
          <button class="tr-clear" data-r="tripClear" title="${T("rm_clearDest")}">✕</button></div>
          <b class="tr-verdict">${reachable?"✓ "+T("rm_destReach"):"⚠ "+T("rm_destNo")}</b>
          <div class="tr-facts"><span>${T("rm_battArrive")}: <b>${reachable?arrive+"%":"—"}</b></span><span>${roundOk?"✓ "+T("rm_roundOk"):"· "+T("rm_roundNo")}</span></div>`;
        box.querySelector('[data-r="tripClear"]').addEventListener("click",clearTrip); }
    }
    function pickDest(lat,lng){ if(!st.origin||!st.usable) return; const req=++st.routeReq;
      const linear=distKm(st.origin,{lat,lng}); const box=$("trip");
      if(box){ box.hidden=false; box.className="trip-result loading"; box.innerHTML=`<div class="tr-top"><b class="tr-verdict">${T("rm_calcRoute")}</b></div><div class="tr-facts"><span>${T("rm_calcRouteD")}</span></div>`; }
      const fallback=()=>{ if(req===st.routeReq) renderTrip({lat,lng,distance:linear,geometry:null,isRoad:false}); };
      if(typeof fetch!=="function"){ fallback(); return; }
      const url=`https://router.project-osrm.org/route/v1/driving/${st.origin.lng},${st.origin.lat};${lng},${lat}?overview=full&geometries=geojson`;
      const ctrl=typeof AbortController!=="undefined"?new AbortController():null;
      const timer=setTimeout(()=>{try{ctrl&&ctrl.abort();}catch(e){}},7000);
      fetch(url,ctrl?{signal:ctrl.signal}:{}).then(r=>{if(!r.ok)throw 0;return r.json();})
        .then(d=>{ clearTimeout(timer); const route=d&&d.routes&&d.routes[0]; if(!route)throw 0; if(req===st.routeReq) renderTrip({lat,lng,distance:route.distance/1000,geometry:route.geometry,isRoad:true}); })
        .catch(()=>{ clearTimeout(timer); fallback(); });
    }
    function calc(){ const v=st.vehicle;
      if(!st.origin){ const c=cityById($("city").value)||DB.city(S.get().defaultCity)||DB.CITIES[0]; st.origin={lat:c.lat,lng:c.lng,label:N(c)}; }
      const chg=+$("chg").value, temp=+$("tmp").value, res=$("res")?+$("res").value:15, style=$("style")?+$("style").value:1;
      $("chgV").textContent=chg+"%"; $("tmpV").textContent=temp+"°C"; if($("resV")) $("resV").textContent=res+"%";
      const usable=Math.round(realRange(v,temp,style)*(chg-res)/100), round=Math.round(usable/2);
      st.usable=usable; st.round=round;
      $("out").innerHTML=`${num(usable)} <small style="font-size:1rem">${T("km")}</small>`;
      $("owKm").textContent=num(usable); $("rtKm").textContent=num(round);
      const rows=DB.CITIES.map(c=>({c,d:distKm(st.origin,c)})).filter(r=>r.d>4).sort((a,b)=>a.d-b.d).slice(0,8);
      $("cities").innerHTML=`<div class="fp-label" style="margin:14px 0 8px">${T("rm_destHint")}</div>${rows.map(({c,d})=>{ const rt=d<=round,ok=d<=usable;
        const tag=rt?`<span class="badge badge-success">${T("range_round")}</span>`:ok?`<span class="badge badge-accent">${T("rm_reach")}</span>`:`<span class="badge badge-danger">${T("rm_noReach")}</span>`;
        return `<div class="spec-row"><span class="k">${N(c)} · ${d} ${T("km")}</span>${tag}</div>`; }).join("")}`;
      if(st.map){ st.layers.forEach(l=>l.remove()); st.layers=[]; const o=[st.origin.lat,st.origin.lng];
        st.layers.push(L.circle(o,{radius:usable/1.25*1000,color:"#0e7a52",weight:2,fillColor:"#10b981",fillOpacity:.13}).addTo(st.map));
        st.layers.push(L.circle(o,{radius:round/1.25*1000,color:"#2563eb",weight:2,dashArray:"7 6",fillColor:"#3b82f6",fillOpacity:.14}).addTo(st.map));
        st.layers.push(L.circleMarker(o,{radius:8,color:"#fff",weight:3,fillColor:"#02142B",fillOpacity:1}).addTo(st.map).bindTooltip(st.origin.label));
        rows.forEach(({c,d})=>{ const col=d<=round?"#2563eb":d<=usable?"#0e7a52":"#98a49b"; st.layers.push(L.circleMarker([c.lat,c.lng],{radius:6,color:"#fff",weight:2,fillColor:col,fillOpacity:1}).bindTooltip(`${N(c)} — ${d} ${T("km")}`).addTo(st.map)); });
        if(!st.lastTrip) st.map.flyTo(o, usable>450?6:usable>250?6.5:7.5, {duration:.6}); }
      if(st.lastTrip) renderTrip(st.lastTrip);
    }

    // events
    if($("veh")) $("veh").addEventListener("change",e=>{ st.vehicle=cars.find(v=>v.id===e.target.value); calc(); });
    $("city").addEventListener("change",e=>{ const c=cityById(e.target.value); st.origin={lat:c.lat,lng:c.lng,label:N(c)}; clearTrip(); calc(); });
    $("loc").addEventListener("click",()=>{ if(!navigator.geolocation){ window.UI.toast(T("rm_locDenied"),"err"); return; } $("loc").disabled=true;
      navigator.geolocation.getCurrentPosition(pos=>{ st.origin={lat:pos.coords.latitude,lng:pos.coords.longitude,label:T("rm_myLoc")}; $("loc").disabled=false; clearTrip(); calc(); window.UI.toast("📍 "+T("rm_myLoc"),"ok"); },
        ()=>{ $("loc").disabled=false; window.UI.toast(T("rm_locDenied"),"err"); },{timeout:8000}); });
    ["chg","tmp","res","style"].forEach(k=>{ const elx=$(k); if(elx) elx.addEventListener(elx.tagName==="SELECT"?"change":"input",calc); });

    setTimeout(()=>{ const mapEl=$("map"); if(!mapEl) return;
      if(!window.L){ mapEl.parentNode.style.display="none"; calc(); return; }
      try{ st.map=L.map(mapEl,{scrollWheelZoom:true}).setView([24.2,45.0],5.5);
        L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",{attribution:"© OSM, © CARTO",maxZoom:18}).addTo(st.map);
        st.map.on("click",e=>pickDest(e.latlng.lat,e.latlng.lng));
        setTimeout(()=>st.map.invalidateSize(),100); setTimeout(()=>st.map.invalidateSize(),400);
      }catch(e){ mapEl.parentNode.style.display="none"; }
      calc();
    },50);
    calc();
  }
  window.RangeWidget = buildRangeWidget;
  function rangeMap(container){ const wrap=el("div"); container.appendChild(shell(T("t_range"),wrap)); buildRangeWidget(wrap,{}); }

  /* 3) range lab */
  function lab(container){
    const st={ev:firstVeh(),temp:42,speed:120,ac:true,load:1,terrain:"flat"};
    const out=el("div",{class:"card pad",style:{marginTop:"12px",textAlign:"center",color:"#fff",background:"var(--brand-grad)"}});
    const wrap=el("div");
    function calc(){ const v=DB.veh(st.ev); let eff=1;
      eff-=Math.max(0,(st.temp-25))*0.006; eff-=Math.max(0,(st.speed-90))*0.0035;
      if(st.ac)eff-=st.temp>38?0.09:0.05; eff-=(st.load-1)*0.04; if(st.terrain==="hilly")eff-=0.08;
      eff=Math.max(0.55,eff); const km=Math.round(v.range*eff);
      window.UI.clear(out).append(
        el("div",{style:{fontSize:"12px",color:"rgba(255,255,255,.85)"}},T("lab_result")),
        el("div",{style:{fontFamily:"var(--font-display)",fontSize:"40px",fontWeight:"700"}},km+" "+T("km")),
        el("div",{style:{fontSize:"12px",color:"rgba(255,255,255,.8)"}},`${Math.round(eff*100)}% ${S.get().lang==="ar"?"من المدى المعلن":"of rated"} · ${modelName(v)}`));
    }
    const acSw=el("span",{class:"switch on"});
    wrap.append(
      selRow(S.get().lang==="ar"?"المركبة":"Vehicle",mopts(),st.ev,id=>{st.ev=id;calc();}),
      el("div",{class:"card pad"},[
        sl(T("lab_temp"),20,50,1,st.temp,x=>st.temp=x,x=>x+"°C",calc),
        sl(T("lab_speed"),60,160,5,st.speed,x=>st.speed=x,x=>x+" "+T("km")+"/h",calc),
        el("div",{class:"row between",style:{padding:"6px 0"},onClick:()=>{st.ac=!st.ac;acSw.classList.toggle("on");calc();}},[el("label",null,T("lab_ac")),acSw]),
        sl(T("lab_load"),1,5,1,st.load,x=>st.load=x,x=>x+" 👤",calc),
        el("div",{class:"field"},[el("label",null,T("lab_terrain")),
          el("div",{class:"seg"},[ el("button",{class:"active",onClick:(e)=>{st.terrain="flat";segset(e);calc();}},T("terrain_flat")),
            el("button",{onClick:(e)=>{st.terrain="hilly";segset(e);calc();}},T("terrain_hilly")) ])])
      ]), out);
    calc(); container.appendChild(shell(T("t_lab"),wrap));
  }

  /* 4) TCO */
  function tco(container){
    const st={price:199000,years:5,km:20000,elec:0.32};
    const out=el("div",{class:"card pad",style:{marginTop:"12px"}}); const wrap=el("div");
    function calc(){ const energy=(16/100)*st.km*st.elec*st.years,maint=st.years*950,resale=st.price*Math.pow(0.85,st.years);
      const ev=st.price+energy+maint-resale; const petrol=st.price*0.9+st.km*st.years*0.095*2.18+st.years*2800-st.price*0.9*Math.pow(0.80,st.years); const save=petrol-ev;
      window.UI.clear(out).append(
        bar(S.get().lang==="ar"?"كهربائية":"Electric",ev,Math.max(ev,petrol),"var(--brand-2)"),
        bar(S.get().lang==="ar"?"بنزين مكافئ":"Petrol",petrol,Math.max(ev,petrol),"var(--text-muted)"),
        el("hr",{class:"hr"}), rw(T("tco_energy"),moneyStr(energy)),rw(T("tco_maint"),moneyStr(maint)),rw(T("tco_resale"),"− "+moneyStr(resale)),
        el("div",{class:"row between",style:{marginTop:"8px"}},[el("b",null,T("tco_total")),money(ev)]),
        el("div",{class:"badge badge-success",style:{marginTop:"10px",fontSize:"14px",padding:"6px 12px"}},T("tco_save")+": "+moneyStr(Math.max(0,save))));
    }
    function bar(l,val,max,c){ return el("div",{style:{marginBottom:"10px"}},[ el("div",{class:"row between",style:{fontSize:"13px",marginBottom:"4px"}},[el("span",null,l),el("b",null,moneyStr(val))]), el("div",{class:"meter"},el("span",{style:{width:(val/max*100)+"%",background:c}})) ]); }
    function rw(k,v){ return el("div",{class:"row between",style:{fontSize:"13px",color:"var(--text-muted)"}},[el("span",null,k),el("span",null,v)]); }
    wrap.append(el("div",{class:"card pad"},[
      sl(T("tco_price"),50000,900000,5000,st.price,x=>st.price=x,x=>moneyStr(x),calc),
      sl(T("tco_years"),1,8,1,st.years,x=>st.years=x,x=>x,calc),
      sl(T("tco_km"),5000,60000,1000,st.km,x=>st.km=x,x=>num(x),calc),
      sl(T("tco_elec"),0.18,0.5,0.01,st.elec,x=>st.elec=x,x=>x+" "+T("perKwh"),calc),
    ]),out); calc(); container.appendChild(shell(T("t_tco"),wrap));
  }

  /* 5) bundle */
  function bundle(container){
    const st={veh:"byd-sealion7",charger:"wb-pulsar11",install:true,tyres:false};
    const out=el("div",{class:"card pad",style:{marginTop:"12px"}}); const wrap=el("div");
    function calc(){ const v=DB.veh(st.veh),ch=DB.PRODUCTS.find(p=>p.id===st.charger);
      let total=v.price+ch.price; if(st.install)total+=DB.TECHS[0].price; if(st.tyres)total+=2900;
      const save=Math.round(total*0.03);
      window.UI.clear(out).append( rw(modelName(v),moneyStr(v.price)), rw(N(ch.name),moneyStr(ch.price)),
        st.install?rw(T("sv_bookInstall"),moneyStr(DB.TECHS[0].price)):null, st.tyres?rw("EV Tyres",moneyStr(2900)):null,
        el("hr",{class:"hr"}), el("div",{class:"row between"},[el("b",null,S.get().lang==="ar"?"الإجمالي":"Total"),money(total-save)]),
        el("div",{class:"badge badge-success",style:{marginTop:"8px"}},(S.get().lang==="ar"?"خصم الحزمة ":"Bundle discount ")+moneyStr(save)),
        el("button",{class:"btn btn-accent btn-block",style:{marginTop:"12px"},onClick:()=>window.UI.toast(S.get().lang==="ar"?"أضيفت الحزمة (محاكاة)":"Bundle added (simulated)","ok")},S.get().lang==="ar"?"أضف الحزمة":"Add bundle"));
    }
    function rw(k,v){ return v?el("div",{class:"row between",style:{fontSize:"14px",padding:"4px 0"}},[el("span",null,k),el("b",null,v)]):null; }
    const tSw=el("span",{class:"switch"}),iSw=el("span",{class:"switch on"});
    wrap.append(el("div",{class:"card pad"},[
      selRow(S.get().lang==="ar"?"المركبة":"Vehicle",DB.VEHICLES.filter(v=>v.cat==="car").map(x=>[x.id,modelName(x)]),st.veh,v=>{st.veh=v;calc();}),
      selRow(S.get().lang==="ar"?"الشاحن":"Charger",DB.PRODUCTS.filter(p=>p.cat==="charger"&&p.power>=7).map(p=>[p.id,N(p.name)]),st.charger,v=>{st.charger=v;calc();}),
      el("div",{class:"row between",style:{padding:"6px 0"},onClick:()=>{st.install=!st.install;iSw.classList.toggle("on");calc();}},[el("label",null,T("sv_bookInstall")),iSw]),
      el("div",{class:"row between",style:{padding:"6px 0"},onClick:()=>{st.tyres=!st.tyres;tSw.classList.toggle("on");calc();}},[el("label",null,S.get().lang==="ar"?"إطارات EV":"EV tyres"),tSw]),
    ]),out); calc(); container.appendChild(shell(T("t_bundle"),wrap));
  }

  /* 6) in-car simulator */
  function sim(container){
    let vid=firstVeh(), soc=72, climate=22, drive="D";
    const screen=el("div",{style:{background:"#05070d",borderRadius:"18px",padding:"18px",color:"#fff",boxShadow:"var(--sh-lg)"}});
    function paint(){ const v=DB.veh(vid);
      window.UI.clear(screen).append(
        el("div",{class:"row between",style:{marginBottom:"14px"}},[ el("div",{class:"row",style:{gap:"8px"}},[brandBadge(v.brand,26),el("b",null,modelName(v))]),
          el("span",{style:{fontFamily:"var(--font-mono)",fontSize:"13px",opacity:.8}},new Date().toLocaleTimeString(S.get().lang==="ar"?"ar-SA":"en-US",{hour:"2-digit",minute:"2-digit"})) ]),
        el("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"12px"}},[
          el("div",{style:{background:"#0e1524",borderRadius:"14px",padding:"16px"}},[ el("div",{style:{fontSize:"12px",opacity:.7}},S.get().lang==="ar"?"البطارية":"Battery"),
            el("div",{style:{fontSize:"34px",fontWeight:"700",fontFamily:"var(--font-display)",color:"#08DE95"}},soc+"%"),
            el("div",{class:"meter",style:{marginTop:"6px"}},el("span",{style:{width:soc+"%"}})),
            el("div",{style:{fontSize:"12px",opacity:.7,marginTop:"6px"}},Math.round(v.range*soc/100)+" "+T("km")) ]),
          el("div",{style:{background:"#0e1524",borderRadius:"14px",padding:"16px"}},[ el("div",{style:{fontSize:"12px",opacity:.7}},S.get().lang==="ar"?"المناخ":"Climate"),
            el("div",{style:{fontSize:"34px",fontWeight:"700",fontFamily:"var(--font-display)"}},climate+"°"),
            el("div",{class:"row",style:{gap:"8px",marginTop:"6px"}},[ b("−",()=>{climate=Math.max(16,climate-1);paint();}), b("+",()=>{climate=Math.min(30,climate+1);paint();}) ]) ])
        ]),
        el("div",{class:"seg",style:{marginTop:"14px",width:"100%",justifyContent:"center",background:"#0e1524"}}, ["P","R","N","D"].map(g=>el("button",{class:drive===g?"active":"",style:{color:drive===g?"#02142B":"#8894a3",flex:"1"},onClick:()=>{drive=g;paint();}},g))),
        el("div",{class:"row",style:{gap:"8px",marginTop:"14px"}},[ b(S.get().lang==="ar"?"شحن −":"Charge −",()=>{soc=Math.max(0,soc-5);paint();},1), b(S.get().lang==="ar"?"شحن +":"Charge +",()=>{soc=Math.min(100,soc+5);paint();},1) ]));
    }
    function b(l,fn,block){ return el("button",{class:"btn btn-sm",style:{background:"#182135",color:"#fff",flex:block?"1":"none"},onClick:fn},l); }
    paint();
    container.appendChild(shell(T("t_sim"), el("div",null,[
      selRow(S.get().lang==="ar"?"المركبة":"Vehicle",DB.VEHICLES.filter(v=>v.cat==="car").map(x=>[x.id,modelName(x)]),vid,id=>{vid=id;paint();}),
      screen, el("div",{class:"badge badge-neutral",style:{marginTop:"12px"}},[icon("car",13),T("simulated")]) ])));
  }

  /* 7) AR preview */
  function ar(container){
    const vid=firstVeh(); const v=DB.veh(vid);
    const stage=el("div",{class:"media",style:{height:"260px",borderRadius:"var(--r-lg)"}});
    let angle=0;
    function spin(){ window.UI.clear(stage).append(el("div",{style:{position:"absolute",inset:"0",transform:`perspective(600px) rotateY(${angle}deg)`,transition:"transform .3s"}}, window.UI.media(v,{h:260,noCredit:true}))); }
    spin();
    container.appendChild(shell(T("t_ar"), el("div",null,[
      el("div",{class:"badge badge-warn",style:{marginBottom:"12px"}},[icon("ar",13),T("ar_soon")]),
      selRow(S.get().lang==="ar"?"المركبة":"Vehicle",mopts(),vid,id=>{const nv=DB.veh(id);window.UI.clear(stage).append(window.UI.media(nv,{h:260}));}),
      stage,
      el("div",{class:"row",style:{gap:"10px",marginTop:"12px",justifyContent:"center"}},[
        el("button",{class:"btn btn-outline",onClick:()=>{angle-=30;spin();}},[icon("chevron",18)]),
        el("button",{class:"btn btn-accent",onClick:()=>window.UI.toast(S.get().lang==="ar"?"سيتم فتح الكاميرا في النسخة النهائية":"Camera opens in the final build","ok")},[icon("ar",18),"AR"]),
        el("button",{class:"btn btn-outline",onClick:()=>{angle+=30;spin();}},[icon("chevron",18)]),
      ])
    ])));
  }

  /* shared */
  function sliderQ(l,mn,mx,s,val,set,fmt){ const o=el("span",{class:"badge badge-accent"},fmt(val));
    return el("div",{class:"field"},[el("div",{class:"row between"},[el("label",null,l),o]),el("input",{class:"range",type:"range",min:mn,max:mx,step:s,value:val,onInput:e=>{set(+e.target.value);o.textContent=fmt(+e.target.value);}})]); }
  function sl(l,mn,mx,s,val,set,fmt,cb){ const o=el("span",{class:"badge badge-neutral"},fmt(val));
    return el("div",{class:"field"},[el("div",{class:"row between"},[el("label",null,l),o]),el("input",{class:"range",type:"range",min:mn,max:mx,step:s,value:val,onInput:e=>{set(+e.target.value);o.textContent=fmt(+e.target.value);cb&&cb();}})]); }
  function selQ(opts,val,set){ const box=el("div",{class:"wrap-gap"});
    opts.forEach(([v,t])=>{ const b=el("button",{class:"chip "+(String(val)===String(v)?"active":""),onClick:()=>{set(v);box.querySelectorAll(".chip").forEach(x=>x.classList.remove("active"));b.classList.add("active");}},t); box.append(b); }); return box; }
  function selRow(l,opts,val,onCh){ return el("div",{class:"field"},[el("label",null,l),el("select",{class:"select",onChange:e=>onCh(e.target.value)},opts.map(([v,t])=>el("option",{value:v,selected:String(val)===String(v)},t)))]); }
  function segset(e){ const p=e.target.parentNode; p.querySelectorAll("button").forEach(b=>b.classList.remove("active")); e.target.classList.add("active"); }
  function haversine(la1,lo1,la2,lo2){ const R=6371,dLa=(la2-la1)*Math.PI/180,dLo=(lo2-lo1)*Math.PI/180; const a=Math.sin(dLa/2)**2+Math.cos(la1*Math.PI/180)*Math.cos(la2*Math.PI/180)*Math.sin(dLo/2)**2; return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a)); }

  window.Pages.tools=function(container,param){ const map={finder,range:rangeMap,lab,tco,bundle,sim,ar}; (param&&map[param])?map[param](container):hub(container); };
})();
