/* ============================================================
   EVspace — State store + mock backend
   Persists to localStorage. Async methods simulate a real API
   (latency + promises) so screens behave production-like.
   Backend-dependent flows (OTP auth, listings moderation,
   bookings, offers, alerts) are simulated end-to-end here.
   ============================================================ */
window.Store = (function () {
  const KEY = "evspace.v1";
  const defaults = {
    lang: "ar", theme: "light", brand: "orbit",
    user: null,                 // { phone, name }
    defaultVehicle: null,       // vehicle id
    defaultCity: "riyadh",
    saved: [],                  // vehicle ids
    compare: [],                // vehicle ids (max 4)
    priceAlerts: [],            // vehicle ids
    alerts: { priceDrops:true, newListings:false, charging:false },
    listings: [],               // user-submitted listings (pending/approved)
    bookings: [],               // charging + test-drive + inspection + install bookings
    offers: [],                 // offers sent to sellers
  };

  let state = load();

  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) return Object.assign({}, defaults, JSON.parse(raw)); }
    catch (e) {}
    return JSON.parse(JSON.stringify(defaults));
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  const subs = [];
  function subscribe(fn){ subs.push(fn); }
  function emit(){ subs.forEach(f=>{ try{f(state);}catch(e){} }); }

  function get(){ return state; }
  function set(patch){ Object.assign(state, patch); persist(); emit(); }

  /* ---- collections ---- */
  function toggle(list, id, max){
    const arr = state[list].slice();
    const i = arr.indexOf(id);
    if (i>=0) arr.splice(i,1);
    else { if (max && arr.length>=max) return { ok:false, reason:"max" }; arr.push(id); }
    set({ [list]: arr });
    return { ok:true, added: i<0 };
  }
  const isSaved   = id => state.saved.includes(id);
  const inCompare = id => state.compare.includes(id);
  const hasAlert  = id => state.priceAlerts.includes(id);

  /* ---- fake latency helper ---- */
  const wait = (ms) => new Promise(r=>setTimeout(r, ms));

  /* ============ MOCK BACKEND (async) ============ */
  const api = {
    /* Auth — OTP simulated (code 0000) */
    async sendOtp(phone){ await wait(700); return { ok:true, sent:true }; },
    async verifyOtp(phone, code){
      await wait(700);
      if (String(code).trim() === "0000"){
        const user = { phone, name: "" };
        set({ user }); return { ok:true, user };
      }
      return { ok:false, error:"invalid_code" };
    },
    signOut(){ set({ user:null }); },

    /* Listings — created via Sell wizard, "manually reviewed" */
    async submitListing(listing){
      await wait(900);
      const rec = Object.assign({ id:"L"+Date.now(), status:"pending", created:Date.now() }, listing);
      set({ listings: state.listings.concat(rec) });
      // simulate moderation approving after a short delay
      setTimeout(()=>{
        const arr = state.listings.map(l=> l.id===rec.id ? Object.assign({}, l, {status:"approved"}) : l);
        set({ listings: arr });
      }, 6000);
      return { ok:true, listing:rec };
    },

    /* Offers */
    async sendOffer(vehId, amount, note){
      await wait(700);
      const rec = { id:"O"+Date.now(), vehId, amount, note, status:"sent", created:Date.now() };
      set({ offers: state.offers.concat(rec) });
      return { ok:true, offer:rec };
    },

    /* Bookings (charging slot / test drive / inspection / installation) */
    async book(kind, ref, slot, extra){
      await wait(800);
      const rec = Object.assign({ id:"B"+Date.now(), kind, ref, slot, status:"confirmed", created:Date.now() }, extra||{});
      set({ bookings: state.bookings.concat(rec) });
      return { ok:true, booking:rec };
    },

    /* Live station status — simulated refresh (jitter status) */
    async refreshStations(){
      await wait(500);
      return window.DB.STATIONS.map(s=>{
        if (s.status==="off") return s;
        return Object.assign({}, s, { status: Math.random()<0.4 ? "busy" : "ok" });
      });
    },
  };

  /* ---- derived helpers ---- */
  function myVehicle(){ return state.defaultVehicle ? window.DB.veh(state.defaultVehicle) : null; }
  function myConnector(){ const v = myVehicle(); return v ? v.connAC : null; }

  return { get, set, subscribe, toggle, isSaved, inCompare, hasAlert, api, myVehicle, myConnector,
    defaults };
})();
