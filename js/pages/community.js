/* ============================================================
   EVspace — Community: test drives, Telegram hub, stories
   ============================================================ */
window.Pages = window.Pages || {};
(function () {
  const { el, icon, T, N, moneyStr, stars, brandBadge, head, modelName } = window.UI;
  const DB = window.DB, S = window.Store;

  function testDriveCard(o){
    const v=DB.veh(o.veh);
    return el("div",{class:"card pad",style:{marginBottom:"10px"}},[
      el("div",{class:"row between"},[
        el("div",{class:"row",style:{gap:"10px"}},[ v?brandBadge(v.brand,32):icon("car",22), el("div",null,[ el("b",null,o.car), el("div",{class:"muted",style:{fontSize:"12px"}},`${N(o.name)} · ${N(DB.city(o.city))}`) ])]),
        el("span",{class:"badge badge-success"},[icon("check",13),T("cm_verifiedOwner")])
      ]),
      el("div",{class:"row between",style:{marginTop:"10px"}},[
        el("div",{class:"row",style:{gap:"6px"}},[ stars(o.rating), el("span",{class:"muted",style:{fontSize:"12px"}},`${o.rating} · ${o.sessions} ${S.get().lang==="ar"?"جلسة":"drives"}`) ]),
        el("button",{class:"btn btn-accent btn-sm",onClick:()=>request(o,v)},`${T("cm_requestDrive")} · ${moneyStr(o.fee)}`)
      ])
    ]);
  }
  function request(o,v){
    const slots=["Fri 10:00","Fri 17:00","Sat 11:00","Sat 19:00"]; let chosen=null;
    const grid=el("div",{class:"wrap-gap",style:{marginBottom:"12px"}});
    slots.forEach(s=>{ const b=el("button",{class:"chip",onClick:()=>{grid.querySelectorAll(".chip").forEach(x=>x.classList.remove("active"));b.classList.add("active");chosen=s;}},[icon("clock",14),s]); grid.append(b); });
    const m=window.UI.modal(T("cm_requestDrive"), el("div",null,[
      el("p",{class:"muted",style:{marginBottom:"10px"}},`${o.car} · ${N(o.name)} · ${moneyStr(o.fee)} ${S.get().lang==="ar"?"رمزية":"symbolic"}`),
      el("div",{class:"badge badge-neutral",style:{marginBottom:"10px"}},[icon("shield",13),S.get().lang==="ar"?"يتطلب توثيق الهوية":"Requires identity verification"]),
      grid,
      el("button",{class:"btn btn-accent btn-block",onClick:async(e)=>{ if(!chosen){window.UI.toast(S.get().lang==="ar"?"اختر موعد":"Pick a time","err");return;} e.target.disabled=true;e.target.textContent=T("loading"); await S.api.book("testdrive",o.id,chosen,{veh:o.car}); m.close(); window.UI.toast(T("booked")+" · "+chosen,"ok"); }},T("confirm"))
    ]));
  }
  function storyCard(s){
    return el("div",{class:"card pad",style:{marginBottom:"10px"}},[
      el("div",{class:"row between",style:{marginBottom:"6px"}},[ el("span",{class:"eyebrow"},N(s.who)), el("span",{class:"badge badge-neutral"},"♥ "+s.likes) ]),
      el("p",{style:{fontSize:"14px"}}, N(s.text))
    ]);
  }

  window.Pages.community=function(container){
    container.appendChild(el("div",{class:"view"},[
      head(T("cm_title")),
      el("a",{class:"card pad",href:"https://t.me",target:"_blank",rel:"noopener",style:{display:"flex",alignItems:"center",gap:"12px",marginBottom:"14px",background:"var(--brand-grad)",color:"#fff"}},[
        icon("telegram",26), el("div",null,[ el("b",{style:{color:"#fff"}},T("cm_telegram")), el("div",{style:{fontSize:"12px",color:"rgba(255,255,255,.85)"}},S.get().lang==="ar"?"انضم لآلاف الملّاك":"Join thousands of owners") ]),
        el("span",{style:{marginInlineStart:"auto"}},icon("chevron",20)) ]),
      head(T("cm_testdrive")),
      el("div",null,DB.OWNERS.map(testDriveCard)),
      el("div",{style:{marginTop:"18px"}},head(T("cm_stories"))),
      el("div",null,DB.STORIES.map(storyCard))
    ]));
  };
})();
