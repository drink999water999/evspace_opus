/* ============================================================
   EVspace — bootstrap: apply prefs, wire top bar, first route
   ============================================================ */
(function () {
  const S = window.Store, I = window.I18N, UI = window.UI;
  const html = document.documentElement;

  function applyPrefs(){
    const st = S.get();
    const brand = window.EV_BRAND || st.brand;   // locked per HTML variant when EV_BRAND set
    if (window.EV_BRAND && st.brand !== window.EV_BRAND) S.set({ brand: window.EV_BRAND });
    I.setLang(st.lang);
    html.lang = st.lang;
    html.dir = st.lang === "ar" ? "rtl" : "ltr";
    html.dataset.theme = st.theme;
    html.dataset.brand = brand;
    const ll = document.getElementById("langLabel"); if (ll) ll.textContent = st.lang==="ar" ? "EN" : "ع";
    const tt = document.getElementById("themeToggle"); if (tt) tt.textContent = st.theme==="dark" ? "☀️" : "🌙";
    // logo image (swaps for dark theme)
    const bimg = document.getElementById("brandImg");
    if (bimg && window.EV_LOGO){ bimg.src = st.theme==="dark" && window.EV_LOGO_DARK ? window.EV_LOGO_DARK : window.EV_LOGO; }
    const bm = document.getElementById("brandMark");
    if (bm && !window.EV_LOGO) bm.innerHTML = brandMarkSVG(brand);
  }

  function brandMarkSVG(brand){
    if (brand==="car"){
      return `<svg width="30" height="20" viewBox="0 0 60 34"><path d="M4 22 C14 8, 30 6, 40 13 C46 17, 50 19, 56 19" stroke="#03A6AD" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="47" cy="24" r="4" stroke="#03A6AD" stroke-width="3" fill="none"/><path d="M5 24 H26 M9 20 H28" stroke="#212224" stroke-width="3" stroke-linecap="round"/></svg>`;
    }
    return `<svg width="26" height="24" viewBox="0 0 48 44"><ellipse cx="24" cy="22" rx="18" ry="15" stroke="#08DE95" stroke-width="3" fill="none" stroke-dasharray="72 22" transform="rotate(-20 24 22)"/><circle cx="39" cy="9" r="3.4" fill="#08DE95"/><path d="M15 15 H30 L18 31 H33" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 15 L28 31 L33 15" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  function wireTopBar(){
    const lt=document.getElementById("langToggle");
    if(lt) lt.addEventListener("click", ()=>{ const cur=S.get().lang; S.set({lang:cur==="ar"?"en":"ar"}); applyPrefs(); window.Router.refresh(); });
    const tt=document.getElementById("themeToggle");
    if(tt) tt.addEventListener("click", ()=>{ const cur=S.get().theme; S.set({theme:cur==="dark"?"light":"dark"}); applyPrefs(); });
    const bt=document.getElementById("brandToggle");   // only present in the non-locked build
    if(bt) bt.addEventListener("click", ()=>{ const cur=S.get().brand; const nx=cur==="orbit"?"car":"orbit"; S.set({brand:nx}); applyPrefs(); window.Router.refresh(); });
  }

  // expose so account page can re-apply after changing prefs
  window.applyPrefs = applyPrefs;

  document.addEventListener("DOMContentLoaded", function(){
    applyPrefs();
    wireTopBar();
    if (!location.hash) location.hash = "#/home";
    window.Router.render();
  });
})();
