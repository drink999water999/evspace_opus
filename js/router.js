/* ============================================================
   EVspace — hash router + navigation chrome
   ============================================================ */
window.Router = (function () {
  const { el, icon, T } = window.UI;
  const view = () => document.getElementById("view");

  const NAV = [
    { route:"home",     icon:"home",   key:"nav_home" },
    { route:"market",   icon:"market", key:"nav_market" },
    { route:"charging", icon:"bolt",   key:"nav_charging" },
    { route:"tools",    icon:"tools",  key:"nav_tools" },
    { route:"account",  icon:"user",   key:"nav_account" },
  ];

  function parse(){
    const h = (location.hash || "#/home").slice(2);
    const parts = h.split("/").filter(Boolean);
    return { name: parts[0] || "home", param: parts[1] || null };
  }

  let current = null;
  function render(){
    const { name, param } = parse();
    current = { name, param };
    const container = window.UI.clear(view());
    const map = {
      home:      ()=>window.Pages.home(container),
      market:    ()=>window.Pages.market(container, param),
      vehicle:   ()=>window.Pages.detail(container, param),
      compare:   ()=>window.Pages.compare(container),
      charging:  ()=>window.Pages.charging(container),
      tools:     ()=>window.Pages.tools(container, param),
      services:  ()=>window.Pages.services(container),
      community: ()=>window.Pages.community(container),
      account:   ()=>window.Pages.account(container),
      sell:      ()=>window.Pages.sell(container),
    };
    (map[name] || map.home)();
    window.scrollTo(0,0);
    paintNav(name);
    document.title = "EVspace — " + T("nav_"+ (["home","market","charging","tools","account"].includes(name)?name:"home"));
  }

  function paintNav(active){
    const isOn = item => (item.route===active) || (active==="vehicle" && item.route==="market");
    // bottom nav (mobile)
    const nav = window.UI.clear(document.getElementById("bottomNav"));
    NAV.forEach(item=> nav.appendChild(el("a",{ href:"#/"+item.route, class: isOn(item)?"active":"" },[
      icon(item.icon,22), el("span",null,T(item.key)) ])));
    // top nav (desktop)
    const top = document.getElementById("topNav");
    if (top){ window.UI.clear(top);
      NAV.forEach(item=> top.appendChild(el("a",{ href:"#/"+item.route, class: isOn(item)?"active":"" },[
        icon(item.icon,18), el("span",null,T(item.key)) ]))); }
  }

  function refresh(){ render(); }
  function go(route){ location.hash = "#/"+route; }

  window.addEventListener("hashchange", render);
  return { render, refresh, go, parse, get current(){ return current; } };
})();
