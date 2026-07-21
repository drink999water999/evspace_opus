/* ============================================================
   EVspace — Vehicle detail (full depth: passport, AI predictor,
   embedded range map, readiness, TCO, reviews, seller)
   ============================================================ */
window.Pages = window.Pages || {};
(function () {
  const DB = window.DB, S = window.Store, I = window.I18N;
  const T = I.t, N = I.name;
  const money = window.UI.moneyStr, num = window.UI.num, mn = window.UI.modelName;
  const ic = (n,s)=>`<svg width="${s||20}" height="${s||20}" viewBox="0 0 24 24" style="display:inline-block;vertical-align:middle">${window.UI.ICONS[n]||""}</svg>`;
  const bigEVcats = ["car","truck","motorcycle"];
  const accent = ()=> getComputedStyle(document.documentElement).getPropertyValue("--brand-2").trim() || "#08DE95";

  const realRange = v => v.range ? Math.round(v.range*0.83) : 0;
  function finMonthly(price){ const p=price*0.8, r=0.05/12, n=60; return Math.round(p*r/(1-Math.pow(1+r,-n))); }
  function gradOf(v){ const m=v.mono||["#02142B","#0A2445"]; return `linear-gradient(135deg,${m[0]},${m[1]})`; }
  function imgHTML(imgObj, v, h){ const grad=gradOf(v);
    return `<div class="media" style="height:${h}px;background:${grad}">${imgObj&&imgObj.src?`<img src="${imgObj.src}" alt="${mn(v)}" loading="lazy" onerror="this.style.display='none'">`:""}</div>`; }

  function degradationModel(v, cityId, u){
    const c = DB.city(cityId)||DB.city(v.city);
    const kmYear = Math.round(u.kmDay*u.daysWeek*52);
    const cyclesYr = v.range ? kmYear/(v.range) : 0;
    const heatMul = 1 + Math.max(0,(c.summer-38))*0.045;
    const fastPen = 1 + (u.fastPct/100)*0.35;
    const parkAdd = [0,0.10,0.22][u.parkSun]||0;
    const calendar = 0.9;
    let annual = (calendar + cyclesYr*0.55) * heatMul * fastPen * (1+parkAdd);
    annual = Math.max(0.6, Math.min(3.6, annual));
    annual = Math.round(annual*10)/10;
    const pts=[]; let soh=v.soh;
    for(let y=0;y<=8;y++){ pts.push(Math.round(soh*10)/10); soh -= annual*(1 - y*0.03); }
    let to70=8; for(let y=0;y<=8;y++){ if(pts[y]<=70){ to70=y; break; } if(y===8) to70="8+"; }
    return { pts, annual, kmYear, y3:pts[3], y5:pts[5], to70 };
  }

  /* ---- SVG SoH projection chart ---- */
  function sohChartSVG(m){
    const W=560,H=250,x0=44,x1=540,y0=22,y1=200;
    const lo=Math.min(68,Math.floor(Math.min(...m.pts)/5)*5-2), hi=100;
    const X=yr=>x0+(x1-x0)*yr/8, Y=s=>y1-(y1-y0)*(s-lo)/(hi-lo);
    const line=m.pts.map((p,i)=>`${i?"L":"M"}${X(i).toFixed(1)},${Y(p).toFixed(1)}`).join(" ");
    const area=`${line} L${x1},${y1} L${x0},${y1} Z`;
    const A=accent();
    const grid=[100,90,80,70].filter(g=>g>=lo).map(g=>`<line x1="${x0}" y1="${Y(g)}" x2="${x1}" y2="${Y(g)}" stroke="rgba(255,255,255,.10)"/><text x="${x0-8}" y="${Y(g)+4}" fill="#9fb8c8" font-size="11" text-anchor="end">${g}%</text>`).join("");
    const thresh=70>=lo?`<line x1="${x0}" y1="${Y(70)}" x2="${x1}" y2="${Y(70)}" stroke="#f37070" stroke-width="1.6" stroke-dasharray="6 5" opacity=".8"/><text x="${x1}" y="${Y(70)-7}" fill="#f37070" font-size="10.5" text-anchor="end">${T("bt_threshold")}</text>`:"";
    const dots=m.pts.map((p,i)=>{ const key=i===3||i===5; return `<circle cx="${X(i)}" cy="${Y(p)}" r="${key?6:3.2}" fill="${key?A:"#7ea88f"}" stroke="${key?"#04243f":"none"}" stroke-width="${key?2.5:0}"/>${key?`<rect x="${X(i)-26}" y="${Y(p)-34}" width="52" height="21" rx="10" fill="${A}22" stroke="${A}66"/><text x="${X(i)}" y="${Y(p)-19}" fill="${A}" font-size="12.5" font-weight="700" text-anchor="middle">${p}%</text>`:""}`; }).join("");
    const xl=m.pts.map((_,i)=>`<text x="${X(i)}" y="${y1+22}" fill="#9fb8c8" font-size="11" text-anchor="middle">${i===0?T("bt_chartNow"):i}</text>`).join("");
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;direction:ltr"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${A}" stop-opacity=".30"/><stop offset="1" stop-color="${A}" stop-opacity=".02"/></linearGradient></defs>${grid}${thresh}<path d="${area}" fill="url(#sg)"/><path d="${line}" fill="none" stroke="${A}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${dots}${xl}<text x="${(x0+x1)/2}" y="${H-4}" fill="#6c8a99" font-size="10.5" text-anchor="middle">${T("bt_year")} →</text></svg>`;
  }

  window.Pages.detail = function(container, id){
    const v = DB.veh(id);
    if(!v){ container.appendChild(window.UI.el("div",{class:"view"},[window.UI.el("div",{class:"empty"},"404")])); return; }
    const seller=DB.seller(v.sellerId), bigEV=bigEVcats.includes(v.cat), lang=S.get().lang;
    const summer=realRange(v);
    const gallery=[v.img, DB.IMG.desert, DB.IMG.battery, DB.IMG.charger].filter(x=>x&&x.src);

    const secs=[["overview",T("sec_overview")],["specs",T("sec_specs")],bigEV&&["battery",T("sec_battery")],bigEV&&["tools",T("sec_tools")],["reviews",T("sec_reviews")],["seller",T("sec_seller")]].filter(Boolean);

    const view=window.UI.el("div",{class:"view"});
    view.innerHTML = `
    <div class="crumbs"><a href="#/home">${T("nav_home")}</a> › <a href="#/market">${T("vd_back")}</a> › <span>${mn(v)}</span></div>
    <div class="detail-grid">
      <div>
        <div class="gal-main" id="galMain">${imgHTML(gallery[0]||v.img,v,340)}
          <div class="badges-tl">${v.cond==="new"?`<span class="badge badge-glass">${T("cond_new")}</span>`:""}${v.inspected?`<span class="badge badge-success">${ic("shield",12)} ${T("inspected")}</span>`:""}${v.v2l?`<span class="badge badge-glass">V2L</span>`:""}</div>
          <span class="badge badge-glass cat-chip">${ic(window.UI.catIcon(v.cat),13)} ${N(DB.cat(v.cat))}</span>
        </div>
        <div class="gal-thumbs" id="galThumbs">${gallery.map((g,i)=>`<div class="media ${i===0?"active":""}" data-gi="${i}" style="background:${gradOf(v)}"><img src="${g.src}" loading="lazy" onerror="this.style.display='none'"></div>`).join("")}</div>
        <div class="spec-tiles" style="margin-top:18px">
          ${bigEV?`<div class="spec-tile hero-spec"><div class="si">${ic("spark",18)}</div><div><small>${T("vd_summerRange")}</small><b>≈ ${num(summer)} ${T("km")}</b></div></div>`:""}
          ${v.range?`<div class="spec-tile"><div class="si">${ic("map",18)}</div><div><small>${T("sp_range")} (${v.rangeStd})</small><b>${num(v.range)} ${T("km")}</b></div></div>`:""}
          <div class="spec-tile"><div class="si">${ic("battery",18)}</div><div><small>${T("sp_batt")}</small><b>${v.batt} ${T("kwh")}</b></div></div>
          ${v.t1080?`<div class="spec-tile"><div class="si">${ic("bolt",18)}</div><div><small>${T("sp_charge")}</small><b>${v.t1080} ${T("min")}</b></div></div>`:""}
        </div>
        ${bigEV?`<div class="tip-band light" style="margin-top:12px">${ic("spark",16)} <span>${T("vd_summerNote")}</span></div>`:""}
      </div>
      <aside class="dpanel">
        <div class="card pad">
          <h2 style="font-size:22px">${mn(v)}</h2>
          <div class="muted" style="font-size:13px;margin-top:2px">${v.year} · ${N(DB.city(v.city))} · ${v.cond==="new"?T("cond_new"):num(v.odo)+" "+T("km")}</div>
          <div class="dprice"><b>${num(v.price)}</b><span>${T("sar")} · ${T("vd_inclVat")}</span></div>
          ${bigEV?`<div class="dfin">${T("vd_estFin")}: <b>${money(finMonthly(v.price))}${T("perMonth")}</b> <span style="opacity:.7">· ${T("vd_finNote")}</span></div>`:""}
          ${v.cond==="used"&&bigEV?`<div style="margin:16px 0 4px"><div class="soh"><span style="font-size:12px;color:var(--text-muted);font-weight:700">${T("d_soh")}</span><div class="soh-track"><div class="soh-fill ${v.soh>=90?"ok":v.soh>=80?"mid":"low"}" style="width:${v.soh}%"></div></div><span class="soh-val">${v.soh}%</span></div></div>`:""}
          <div class="dactions">
            <button class="btn btn-accent full" id="btnOffer">${T("vd_actOffer")}</button>
            <button class="btn btn-outline" id="btnMsg">${T("vd_actMsg")}</button>
            <button class="btn btn-outline" id="btnTest">${T("vd_actTest")}</button>
            <button class="btn btn-outline" id="btnSave">${ic("heart",16)} <span>${S.isSaved(v.id)?T("vd_actSaved"):T("vd_actSave")}</span></button>
            <button class="btn btn-outline" id="btnShare">${T("vd_actShare")}</button>
            <button class="btn btn-ghost full" id="btnAlert">${S.hasAlert(v.id)?T("vd_alertOn"):"🔔 "+T("vd_alertBtn")}</button>
          </div>
          <div class="row between" style="margin-top:12px">
            <button class="chip ${S.inCompare(v.id)?"active":""}" id="btnCmp">${ic("scale",15)} ${S.inCompare(v.id)?T("compareGo"):T("compareAdd")}</button>
          </div>
        </div>
        <div class="card pad" style="display:flex;align-items:center;gap:13px">
          <div style="width:46px;height:46px;border-radius:12px;background:var(--brand-2-100);color:var(--brand-2-ink);display:grid;place-items:center">${ic(seller.type==="dealer"?"car":"user",22)}</div>
          <div style="flex:1"><b style="font-size:14px">${N(seller.name)}</b><div class="muted" style="font-size:12px">${seller.verified?T("verified")+" · ":""}${T("from")} ${seller.since}</div></div>
          <span class="badge badge-neutral">${ic("star",13)} ${seller.rating}</span>
        </div>
      </aside>
    </div>

    <div class="sec-nav"><div class="in" id="secNav">${secs.map(([id2,lb],i)=>`<a data-sec="${id2}" class="${i===0?"on":""}">${lb}</a>`).join("")}</div></div>

    <section class="vsection" id="sec-overview"><h2><span class="hico">${ic("spark",18)}</span>${T("sec_overview")}</h2>
      <div class="spec-tiles">${overviewTiles(v,summer,bigEV)}</div></section>

    <section class="vsection" id="sec-specs"><h2><span class="hico">${ic("settings",18)}</span>${T("sec_specs")}</h2>
      <div class="grid g2" style="align-items:start">${specSheets(v,bigEV)}</div></section>

    ${bigEV?`<section class="vsection" id="sec-battery"><h2><span class="hico">${ic("battery",18)}</span>${T("sec_battery")}</h2><div id="battBody"></div></section>
    <section class="vsection" id="sec-tools"><h2><span class="hico">${ic("map",18)}</span>${T("sec_tools")}</h2><div id="toolsBody"></div></section>`:""}

    <section class="vsection" id="sec-reviews"><h2><span class="hico">${ic("people",18)}</span>${T("sec_reviews")}</h2><div id="revBody"></div></section>
    <section class="vsection" id="sec-seller"><h2><span class="hico">${ic("shield",18)}</span>${T("sec_seller")}</h2><div id="sellerBody"></div></section>

    <section style="padding-top:22px"><div class="section-head"><h2>${T("d_similar")}</h2></div><div class="grid g3" id="simGrid"></div></section>
    `;
    container.appendChild(view);

    // reviews + seller
    view.querySelector("#revBody").innerHTML = reviewsHTML(v);
    view.querySelector("#sellerBody").innerHTML = sellerHTML(v);
    view.querySelector("#sellerMsg") && view.querySelector("#sellerMsg").addEventListener("click",()=>window.UI.toast(lang==="ar"?"سيتواصل معك البائع (محاكاة)":"Seller will contact you (simulated)","ok"));
    // similar
    const sim = DB.VEHICLES.filter(x=>x.id!==v.id && x.cat===v.cat).slice(0,3);
    const simGrid = view.querySelector("#simGrid");
    sim.forEach(x=> simGrid.appendChild(window.UI.vehicleCard(x)));

    // battery + tools
    if(bigEV){ view.querySelector("#battBody").innerHTML = batteryHTML(v); mountBattery(view,v);
      view.querySelector("#toolsBody").innerHTML = toolsHTML(v); mountTools(view,v); }

    // gallery swap
    const galMain=view.querySelector("#galMain"), galImg=()=>galMain.querySelector(".media");
    view.querySelectorAll("[data-gi]").forEach(th=> th.addEventListener("click",()=>{
      view.querySelectorAll("[data-gi]").forEach(x=>x.classList.remove("active")); th.classList.add("active");
      const g=gallery[+th.dataset.gi]; galMain.querySelector("img")?.remove();
      galMain.insertAdjacentHTML("afterbegin", `<div class="media" style="height:340px;background:${gradOf(v)}"><img src="${g.src}" onerror="this.style.display='none'"></div>`);
      // keep only newest media + badges: remove older media
      const medias=galMain.querySelectorAll(".media"); for(let i=1;i<medias.length;i++) medias[i].remove();
    }));

    // section nav scrollspy
    const navLinks=[...view.querySelectorAll("[data-sec]")];
    navLinks.forEach(a=>a.addEventListener("click",()=>{ document.getElementById("sec-"+a.dataset.sec)?.scrollIntoView({behavior:"smooth",block:"start"}); }));
    const secEls=secs.map(([id2])=>document.getElementById("sec-"+id2)).filter(Boolean);
    if(window.IntersectionObserver){ const ob=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting) navLinks.forEach(a=>a.classList.toggle("on","sec-"+a.dataset.sec===e.target.id)); }),{rootMargin:"-25% 0px -60% 0px"}); secEls.forEach(s=>ob.observe(s)); }

    // actions
    view.querySelector("#btnSave").addEventListener("click",e=>{ S.toggle("saved",v.id); e.currentTarget.querySelector("span").textContent=S.isSaved(v.id)?T("vd_actSaved"):T("vd_actSave"); window.UI.toast(S.isSaved(v.id)?T("saved"):T("remove"),"ok"); });
    view.querySelector("#btnShare").addEventListener("click",()=>{ try{navigator.clipboard&&navigator.clipboard.writeText(location.href);}catch(e){} window.UI.toast(T("copied"),"ok"); });
    view.querySelector("#btnAlert").addEventListener("click",e=>{ S.toggle("priceAlerts",v.id); e.currentTarget.innerHTML=S.hasAlert(v.id)?T("vd_alertOn"):"🔔 "+T("vd_alertBtn"); window.UI.toast(S.hasAlert(v.id)?T("alertOn"):T("remove"),"ok"); });
    view.querySelector("#btnMsg").addEventListener("click",()=>window.UI.toast(lang==="ar"?"سيتواصل معك البائع (محاكاة)":"Seller will contact you (simulated)","ok"));
    view.querySelector("#btnTest").addEventListener("click",()=>{ location.hash="#/community"; });
    view.querySelector("#btnCmp").addEventListener("click",e=>{ const r=S.toggle("compare",v.id,4); if(!r.ok){window.UI.toast("Max 4","err");return;} e.currentTarget.classList.toggle("active",S.inCompare(v.id)); e.currentTarget.innerHTML=`${ic("scale",15)} ${S.inCompare(v.id)?T("compareGo"):T("compareAdd")}`; });
    view.querySelector("#btnOffer").addEventListener("click",()=>offerModal(v));

    window.scrollTo(0,0);
  };

  function overviewTiles(v,summer,bigEV){
    const tiles=[ bigEV&&["spark",T("vd_summerRange"),`≈ ${num(summer)} ${T("km")}`,true],
      v.range&&["map",`${T("sp_range")} (${v.rangeStd})`,`${num(v.range)} ${T("km")}`],
      ["battery",T("sp_batt"),`${v.batt} ${T("kwh")}`],
      v.cond==="used"&&["shield",T("d_soh"),`${v.soh}%`],
      v.dc&&["bolt",T("vd_dc"),`${v.dc} kW`],
      v.t1080&&["clock",T("sp_charge"),`${v.t1080} ${T("min")}`],
      ["settings",T("sp_drive"),v.drive],
      ["people",T("sp_seats"),String(v.seats)] ].filter(Boolean);
    return tiles.map(([i,k,val,hero])=>`<div class="spec-tile ${hero?"hero-spec":""}"><div class="si">${ic(i,18)}</div><div><small>${k}</small><b>${val}</b></div></div>`).join("");
  }
  function specSheets(v,bigEV){
    const sheet=(i,title,rows)=>`<div class="card sheet"><div class="sheet-head"><span class="si">${ic(i,18)}</span>${title}</div><div class="sheet-body">${rows.filter(Boolean).map(([k,val,hl])=>`<div class="sheet-row ${hl?"hl":""}"><span>${k}</span><b>${val}</b></div>`).join("")}</div></div>`;
    return [
      sheet("battery",T("grp_battery"),[ [T("sp_batt"),`${v.batt} ${T("kwh")}`], v.cond==="used"&&[T("d_soh"),`${v.soh}%`,true], v.dc&&[T("vd_dc"),`${v.dc} kW · ${v.connDC}`], v.ac&&[T("sp_ac"),`${v.ac} kW · ${v.connAC}`], v.t1080&&[T("sp_charge"),`${v.t1080} ${T("min")}`], v.cat!=="truck"&&[T("sp_v2l"),v.v2l?"✓ "+T("yes"):T("no")] ]),
      sheet("map",T("grp_perf"),[ v.range&&[`${T("sp_range")} (${v.rangeStd})`,`${num(v.range)} ${T("km")}`], bigEV&&[T("vd_summerRange"),`≈ ${num(realRange(v))} ${T("km")}`,true], v.power>1&&[T("sp_power"),`${v.power} hp`], v.accel>0&&[T("sp_accel"),`${v.accel} s`], [T("sp_drive"),v.drive], [T("sp_seats"),String(v.seats)] ]),
      sheet("clock",T("grp_general"),[ [T("vd_year"),String(v.year)], v.cond==="used"&&[T("sp_odo"),`${num(v.odo)} ${T("km")}`], [T("vd_city"),N(DB.city(v.city))], [T("sp_source"),N(v.source)] ]),
      sheet("shield",T("grp_own"),[ [T("sp_warranty"),N(v.warranty)], [T("inspected"),v.inspected?"✓ "+T("yes"):T("no")], [T("verified"),v.verified?"✓ "+T("yes"):T("no")] ]),
    ].join("");
  }

  /* battery passport + predictor */
  function certRingSVG(pct){ const r=48,c=2*Math.PI*r; return `<div class="cert-ring"><svg width="120" height="120" viewBox="0 0 120 120"><circle cx="60" cy="60" r="${r}" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="10"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="${accent()}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-pct/100)}" transform="rotate(-90 60 60)"/></svg><div class="val"><b>${pct}%</b><small>${T("d_soh")}</small></div></div>`; }
  function batteryHTML(v){
    const isNew=!v.inspected;
    const facts=isNew?[[T("sp_warranty"),N(v.warranty)],[T("vd_year"),`${v.year} · ${T("cond_new")}`],[T("vd_connector"),`${v.connAC} / ${v.connDC}`],[T("sp_source"),N(v.source)]]
      :[[T("bp_by"),`${T("bp_center")} — ${N(DB.city(v.city))}`],[T("bp_date"),"2026-06-14"],[T("bp_method"),T("bp_methodVal")],[T("vd_connector"),`${v.connAC} / ${v.connDC}`]];
    return `<div class="panel-dark cert-card">
      <div class="cert-head"><div class="cert-title"><span class="ci">${ic("shield",22)}</span><span><b>${T("bp_title")}</b><small>${mn(v)} · ${v.year}</small></span></div>${v.verified?`<span class="pill-lime">${ic("check",12)} ${T("verified")}</span>`:""}</div>
      <div class="ring-wrap">${certRingSVG(v.soh)}<div style="flex:1;min-width:200px"><b style="color:#fff;display:block;margin-bottom:8px">${isNew?T("bp_newCar"):T("bp_excellent")}</b><div class="soh" style="margin-bottom:10px"><div class="soh-track"><div class="soh-fill ok" style="width:${v.soh}%"></div></div><span class="soh-val" style="color:${accent()}">${v.soh}%</span></div><p class="muted" style="font-size:13px;margin:0">${N(v.warranty)}</p></div></div>
      <div class="cert-facts">${facts.map(([k,val])=>`<div class="cert-fact"><small>${k}</small><b>${val}</b></div>`).join("")}</div>
      ${isNew?`<div class="tip-band">${ic("spark",16)} <span>${T("bp_newNote")}</span></div>`:`<button class="btn btn-accent" id="dlCert" style="margin-top:14px">${T("bp_download")}</button>`}
    </div>
    <div class="bt-grid" style="margin-top:20px">
      <div class="card pad" style="display:flex;flex-direction:column;gap:14px">
        <div><b style="font-size:16px;display:flex;align-items:center;gap:9px">${ic("trend",20)} ${T("bt_title")}</b><p class="muted" style="font-size:13px;margin:6px 0 0">${T("bt_sub")}</p></div>
        <div class="field" style="margin:0"><label>${T("bt_climate")}</label><select class="select" id="btCity">${DB.CITIES.map(c=>`<option value="${c.id}" ${c.id===v.city?"selected":""}>${N(c)}${["riyadh","makkah","dammam","madinah","hofuf"].includes(c.id)?T("bt_highHeat"):""}</option>`).join("")}</select></div>
        <div><label style="font-size:13px;font-weight:700;display:block;margin-bottom:9px">${T("bt_usage")}</label><div style="display:flex;flex-direction:column;gap:9px">
          ${[["heavy","bolt",110,7,35],["mid","clock",38,4,20],["light","spark",15,2,10]].map(([k,i,km,d,f])=>`<button class="preset ${k==="mid"?"sel":""}" data-preset="${k}" data-km="${km}" data-days="${d}" data-fast="${f}"><span style="flex:1"><b>${T("bt_"+k)}</b><small>${T("bt_"+k+"D")}</small></span><span class="pi">${ic(i,18)}</span></button>`).join("")}
        </div></div>
        <div class="calc-row"><label>${T("bt_kmDay")} <b id="btKmV">38 ${T("km")}</b></label><input type="range" class="range" id="btKm" min="5" max="200" value="38"></div>
        <div class="calc-row"><label>${T("bt_daysWeek")} <b id="btDaysV">4/7</b></label><input type="range" class="range" id="btDays" min="1" max="7" value="4"></div>
        <div class="calc-row"><label>${T("bt_fastPct")} <b id="btFastV">20%</b></label><input type="range" class="range" id="btFast" min="0" max="100" step="5" value="20"></div>
        <div class="field" style="margin:0"><label>${T("bt_parking")}</label><select class="select" id="btPark"><option value="0">${T("bt_shade")}</option><option value="1" selected>${T("bt_mixed")}</option><option value="2">${T("bt_sun")}</option></select></div>
      </div>
      <div class="panel-dark" id="btResult"></div>
    </div>`;
  }
  function mountBattery(view,v){
    view.querySelector("#dlCert")&&view.querySelector("#dlCert").addEventListener("click",()=>window.UI.toast(T("comingSoon")+" ("+T("simulated")+")","ok"));
    const $=id=>view.querySelector("#"+id);
    const presets=[...view.querySelectorAll("[data-preset]")];
    presets.forEach(p=>p.addEventListener("click",()=>{ $("btKm").value=p.dataset.km; $("btDays").value=p.dataset.days; $("btFast").value=p.dataset.fast; render(); }));
    function render(){
      const km=+$("btKm").value,days=+$("btDays").value,fast=+$("btFast").value,park=+$("btPark").value,city=$("btCity").value;
      $("btKmV").textContent=`${km} ${T("km")}`; $("btDaysV").textContent=`${days}/7`; $("btFastV").textContent=`${fast}%`;
      presets.forEach(p=>p.classList.toggle("sel",+p.dataset.km===km&&+p.dataset.days===days));
      const m=degradationModel(v,city,{kmDay:km,daysWeek:days,fastPct:fast,parkSun:park});
      const heavy=m.annual>=1.6;
      $("btResult").innerHTML=`
        <span class="pill-lime">${heavy?"⚠ "+T("bt_kickerWarn"):ic("check",12)+" "+T("bt_kicker")}</span>
        <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px;margin-top:12px">
          <div><div class="stat-big">${m.y5}%</div><div class="muted" style="font-size:13px">${T("bt_y5")}</div></div>
          <div class="bt-res-chips"><span class="pill-dark">${num(m.kmYear)} ${T("bt_kmYear")}</span><span class="pill-dark">${T("bt_annual")} <b style="color:${accent()}"> ${m.annual}% </b>${T("bt_annualUnit")}</span><span class="pill-dark">≈ ${m.to70} ${T("bt_to70")}</span></div>
        </div>
        <div class="bt-chart"><small class="bt-chart-title">${ic("trend",14)} ${T("bt_chartTitle")}</small>${sohChartSVG(m)}</div>
        <div class="pred-stats">${[[T("bt_now"),v.soh,null],[T("bt_y3"),m.y3,m.y3-v.soh],[T("bt_y5"),m.y5,m.y5-v.soh]].map(([lb,val,d])=>`<div class="pred-stat"><small>${lb}</small><b>${val}%</b>${d==null?"":`<span style="font-size:12px;color:rgba(255,255,255,.6)">${d.toFixed(1)}%</span>`}<div class="bar"><i style="width:${val}%"></i></div></div>`).join("")}</div>
        <p class="muted" style="font-size:12px;margin:12px 0 0">${T("bt_note")}</p>`;
    }
    ["btKm","btDays","btFast"].forEach(id=>$(id).addEventListener("input",render));
    ["btPark","btCity"].forEach(id=>$(id).addEventListener("change",render));
    render();
  }

  /* decision tools: range map + readiness + tco */
  function toolsHTML(v){
    return `<div class="grid" style="gap:20px">
      <div class="card pad"><b style="font-size:16px;display:flex;align-items:center;gap:9px">${ic("map",20)} ${T("t_range")}</b><p class="muted" style="font-size:13px;margin:6px 0 14px">${T("t_rangeD")}</p>
        <div id="dRangeHost"></div>
      </div>
      <div class="grid g2" style="align-items:start">
        <div class="card pad"><b style="font-size:15px;display:flex;align-items:center;gap:9px">${ic("location",18)} ${T("ready_title")}</b><p class="muted" style="font-size:13px;margin:6px 0 12px">${T("ready_desc")}</p>
          <div class="field" style="max-width:260px"><select class="select" id="readyCity">${DB.CITIES.map(c=>`<option value="${c.id}" ${c.id===S.get().defaultCity?"selected":""}>${N(c)}</option>`).join("")}</select></div>
          <div id="readyOut"></div></div>
        <div class="card pad"><b style="font-size:15px;display:flex;align-items:center;gap:9px">${ic("scale",18)} ${T("tco_title")}</b>
          <div class="calc-row"><label>${T("tco_kmY")} <b id="tKmV">20,000</b></label><input type="range" class="range" id="tKm" min="5000" max="60000" step="1000" value="20000"></div>
          <div class="calc-row"><label>${T("tco_halalah")} <b id="tElV">30</b></label><input type="range" class="range" id="tEl" min="18" max="70" value="30"></div>
          <div class="calc-row"><label>${T("tco_fuel")} <b id="tFuV">2.33</b></label><input type="range" class="range" id="tFu" min="1.5" max="4" step="0.01" value="2.33"></div>
          <div class="result-hero" style="margin-top:12px;padding:18px"><div class="big" id="tSave">—</div><div class="cap">${T("tco_annual")} · <span id="tSave5"></span> ${T("tco_5yr")}</div></div>
        </div>
      </div>
      <div class="panel-dark" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">
        <div style="width:50px;height:50px;border-radius:14px;background:rgba(255,255,255,.12);color:${accent()};display:grid;place-items:center">${ic("car",24)}</div>
        <div style="flex:1;min-width:200px"><b style="color:#fff">${T("sim_title")}</b><div class="muted" style="font-size:13px">${T("sim_desc")}</div></div>
        <a class="btn btn-accent" href="#/tools/sim">${T("sim_btn")}</a>
      </div>
    </div>`;
  }
  function mountTools(view,v){
    // shared interactive range widget (compact, fixed to this vehicle)
    if (window.RangeWidget) window.RangeWidget(view.querySelector("#dRangeHost"), { vehicle:v, compact:true });

    // readiness
    function readyRender(){ const c=DB.city(view.querySelector("#readyCity").value)||DB.city(S.get().defaultCity)||DB.city(v.city);
      const score=Math.min(10,Math.round((Math.min(c.chargers,34)/34*6+Math.min(c.service,9)/9*4)*10)/10);
      const verdict=score>=7.5?T("ready_good"):score>=5?T("ready_mid"):T("ready_low");
      const col=score>=7.5?"var(--success)":score>=5?"var(--warning)":"var(--danger)";
      const circ=2*Math.PI*44;
      view.querySelector("#readyOut").innerHTML=`<div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">
        <div style="position:relative;width:104px;height:104px;flex:none;display:grid;place-items:center"><svg width="104" height="104" viewBox="0 0 104 104"><circle cx="52" cy="52" r="44" fill="none" stroke="var(--surface-2)" stroke-width="10"/><circle cx="52" cy="52" r="44" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${circ*(1-score/10)}" transform="rotate(-90 52 52)"/></svg><div style="position:absolute;text-align:center"><b style="color:${col};font-size:24px;font-family:var(--font-display)">${score}</b><small style="color:var(--text-muted);display:block">/10</small></div></div>
        <div style="flex:1;min-width:170px"><b style="display:block;margin-bottom:8px">${verdict}</b><div class="wrap-gap"><span class="badge badge-neutral">${ic("bolt",13)} ${c.chargers} ${T("ready_chargers")}</span><span class="badge badge-neutral">${ic("wrench",13)} ${c.service} ${T("ready_service")}</span></div></div></div>`;
    }
    view.querySelector("#readyCity").addEventListener("change",readyRender); readyRender();

    // tco
    const eff=v.range? v.batt/v.range*100 : 16;
    function tco(){ const km=+view.querySelector("#tKm").value,hal=+view.querySelector("#tEl").value,fuel=+view.querySelector("#tFu").value;
      view.querySelector("#tKmV").textContent=num(km); view.querySelector("#tElV").textContent=hal; view.querySelector("#tFuV").textContent=fuel.toFixed(2);
      const evCost=km/100*eff*(hal/100); const iceCost=km/12*fuel; const save=Math.max(0,iceCost-evCost);
      view.querySelector("#tSave").textContent=money(save); view.querySelector("#tSave5").textContent=money(save*5); }
    ["tKm","tEl","tFu"].forEach(id=>view.querySelector("#"+id).addEventListener("input",tco)); tco();
  }

  function reviewsHTML(v){
    const revs=DB.reviews(v.id);
    if(!revs.length) return `<div class="card pad muted">${ic("people",16)} ${S.get().lang==="ar"?"لا توجد تجارب ملّاك لهذا الطراز بعد.":"No owner reviews for this model yet."}</div>`;
    return `<div class="grid g2">${revs.map(r=>`<div class="review"><div class="review-head"><b>${N(r.name)}</b><span class="stars">${"★".repeat(r.stars)}${"☆".repeat(5-r.stars)}</span></div>
      <div class="rev-facts"><span class="badge badge-neutral">${T("rev_owned")}: ${N(r.owned)}</span><span class="badge badge-neutral">${T("rev_driven")}: ${r.driven} ${T("km")}</span><span class="badge badge-neutral">☀ ${N(r.summer)}</span><span class="badge badge-neutral">🔌 ${N(r.charging)}</span></div>
      <p style="font-size:14px">${N(r.text)}</p></div>`).join("")}</div>`;
  }
  function sellerHTML(v){
    const s=DB.seller(v.sellerId);
    return `<div class="card pad" style="max-width:560px">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px"><div style="width:56px;height:56px;border-radius:14px;background:var(--brand-2-100);color:var(--brand-2-ink);display:grid;place-items:center">${ic(s.type==="dealer"?"car":"user",24)}</div>
        <div><b style="font-size:17px">${N(s.name)}</b><div class="muted" style="font-size:13px">${s.type==="dealer"?T("dealer"):T("private")}${s.verified?" · "+T("verified"):""}</div></div></div>
      <div class="spec-tiles">
        <div class="spec-tile"><div class="si">${ic("clock",18)}</div><div><small>${T("from")}</small><b>${s.since}</b></div></div>
        <div class="spec-tile"><div class="si">${ic("star",18)}</div><div><small>${T("rev_owned")}</small><b>★ ${s.rating}</b></div></div>
        <div class="spec-tile"><div class="si">${ic("car",18)}</div><div><small>${T("listings")}</small><b>${s.listings}</b></div></div>
        <div class="spec-tile"><div class="si">${ic("bolt",18)}</div><div><small>${T("resp_time")}</small><b style="font-size:13px">${T("resp_val")}</b></div></div>
      </div>
      <button class="btn btn-outline btn-block" style="margin-top:14px" id="sellerMsg">${T("vd_actMsg")}</button></div>`;
  }

  function offerModal(v){
    let amount=Math.round(v.price*0.95);
    const el=window.UI.el;
    const m=window.UI.modal(T("vd_actOffer"), el("div",null,[
      el("p",{class:"muted",style:{marginBottom:"10px"}}, `${mn(v)} — ${money(v.price)}`),
      el("div",{class:"field"},[el("label",null,T("vd_actOffer")),el("input",{class:"input",type:"number",value:amount,step:"500",onInput:e=>amount=+e.target.value})]),
      el("button",{class:"btn btn-accent btn-block",onClick:async(e)=>{ e.target.disabled=true;e.target.textContent=T("loading"); await S.api.sendOffer(v.id,amount,""); m.close(); window.UI.toast(T("d_offerSent"),"ok"); }},T("submit"))
    ]));
  }
})();
