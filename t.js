/* Funnel tracking for the website. Writes to the same `events` table as the app
   (supabase/006_events.sql) and shares the app's anonymous id ("sps:anon"), so one
   person can be followed from a video link, through the Stack Score, into the app
   and to a purchase. Fire-and-forget: it never blocks or breaks a page. */
(function () {
  var URL_ = "https://ejcditarwgsqasecuqmx.supabase.co/rest/v1/events";
  var KEY = "sb_publishable_7-MLNhS_mB4odxRMlNo4CA_99Dn50vk"; // publishable (public) key, same as the app
  var sent = {};
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function anon() {
    var id = store("sps:anon");
    if (!id) { id = Math.random().toString(36).slice(2) + Date.now().toString(36); store("sps:anon", id); }
    return id;
  }
  function src() {
    var v = "";
    try { var q = new URLSearchParams(location.search); v = q.get("src") || q.get("utm_source") || ""; } catch (e) {}
    var prev = store("sps_src") || "", generic = /^(email|stack-score|channel|share|apply-not-ready|direct)$/i;
    if (v && generic.test(v) && prev && !generic.test(prev)) v = prev; // a video source beats email / internal links
    if (v) store("sps_src", v.slice(0, 80)); else v = prev;
    return (v || "direct").slice(0, 80);
  }
  // Boon's own devices: open any page once with ?internal=1 and that browser stops being
  // counted (?internal=0 turns counting back on). Keeps test clicks out of the funnel numbers.
  var internal = (function () {
    try {
      var f = new URLSearchParams(location.search).get("internal");
      if (f === "1") localStorage.setItem("sps:internal", "1");
      if (f === "0") localStorage.removeItem("sps:internal");
      return localStorage.getItem("sps:internal") === "1";
    } catch (e) { return false; }
  })();
  /* A/B tests. spsAB("ss_hero", ["a","b"]) gives this visitor one version for good (50/50),
     and every event they send carries it in props.ab, so each step can be compared by version. */
  function abAll() {
    try { var o = JSON.parse(store("sps:ab") || "{}"), k, out = []; for (k in o) out.push(k + ":" + o[k]); return out.join(","); } catch (e) { return ""; }
  }
  window.spsAB = function (test, versions) {
    try {
      var o = JSON.parse(store("sps:ab") || "{}");
      var forced = new URLSearchParams(location.search).get("ab_" + test); // preview a version: ?ab_ss_hero=b
      if (forced && versions.indexOf(forced) >= 0) o[test] = forced;
      if (!o[test] || versions.indexOf(o[test]) < 0) o[test] = versions[Math.floor(Math.random() * versions.length)];
      store("sps:ab", JSON.stringify(o));
      return o[test];
    } catch (e) { return versions[0]; }
  };
  window.spsTrack = function (name, props, once) {
    try {
      props = props || {};
      props.src = props.src || src();
      props.page = location.pathname.replace(/\.html$/, "") || "/";
      var ab = abAll(); if (ab) props.ab = ab; // which test versions this person sees, e.g. "ss_hero:b"
      var key = name + JSON.stringify(props);
      if (once && sent[key]) return; sent[key] = 1;
      if (internal || /\b(localhost|127\.0\.0\.1)\b/.test(location.hostname)) return; // don't count tests
      fetch(URL_, {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", apikey: KEY, Authorization: "Bearer " + KEY, Prefer: "return=minimal" },
        body: JSON.stringify({ anon_id: anon(), name: String(name).slice(0, 40), props: props, platform: "web" })
      }).catch(function () {});
    } catch (e) {}
  };
})();
