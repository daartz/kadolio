/* Kadolio — durée et conditions d'utilisation des gains, réglées par le commerçant.
   Réglages (config lots) : validity (jours), validMode ('jours' | 'date'), validUntil (AAAA-MM-JJ),
   validFrom (délai en jours), validDays ([1..7], 1 = lundi), validHours ({from, to} en HH:MM),
   et pour chaque lot items[].validity (durée propre au lot).
   Les mêmes règles sont appliquées par le serveur (supabase/schema.sql : _make_voucher, _voucher_status). */
const KVAL = (()=>{
  const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const addDays = (s, n) => { const d = new Date(s + "T12:00"); d.setDate(d.getDate() + n); return iso(d); };
  const fmt = s => s ? new Date(s + "T12:00").toLocaleDateString("fr-FR", {day: "numeric", month: "long", year: "numeric"}) : "";
  const h = t => String(t || "").replace(/^0(\d)/, "$1").replace(":00", " h").replace(":", " h ");
  const daysText = ds => {
    if(!Array.isArray(ds) || !ds.length || ds.length >= 7) return "";
    const s = [...ds].map(Number).sort((a, b) => a - b);
    const contiguous = s.length > 2 && s.every((d, i) => !i || d === s[i - 1] + 1);
    return contiguous ? "du " + DAYS[s[0] - 1] + " au " + DAYS[s[s.length - 1] - 1] : "le " + s.map(d => DAYS[d - 1]).join(", ").replace(/, ([^,]*)$/, " et $1");
  };
  const hoursText = hr => hr && hr.from && hr.to ? "de " + h(hr.from) + " à " + h(hr.to) : "";
  const rulesOf = L => {
    const r = {};
    if(Array.isArray(L.validDays) && L.validDays.length && L.validDays.length < 7) r.days = L.validDays.map(Number);
    if(L.validHours && /^\d\d:\d\d$/.test(L.validHours.from || "") && /^\d\d:\d\d$/.test(L.validHours.to || "")) r.hours = {from: L.validHours.from, to: L.validHours.to};
    return r;
  };
  // Gain créé dans la démo (le serveur fait le même calcul en vrai)
  function make(L, lot, today){
    const item = (L.items || []).find(x => x.name === lot) || {};
    const days = Math.max(1, +item.validity || +L.validity || 30);
    const from = addDays(today, Math.max(0, +L.validFrom || 0));
    const exp = L.validMode === "date" && L.validUntil ? (L.validUntil < from ? from : L.validUntil) : addDays(from, days);
    return {from, exp, rules: rulesOf(L)};
  }
  // Phrase lisible pour le commerçant (assistant, règlement)
  function summary(L){
    const from = +L.validFrom || 0;
    let t = L.validMode === "date" && L.validUntil ? "Gains valables jusqu'au " + fmt(L.validUntil) : "Gains valables " + (Math.max(1, +L.validity || 30)) + " jours";
    if(L.validMode !== "date" && (L.items || []).some(x => x.name && +x.validity)) t += " (ou la durée propre à chaque lot)";
    if(from === 1) t += ", à partir du lendemain du gain"; else if(from > 1) t += ", à partir de " + from + " jours après le gain";
    const r = rulesOf(L), d = daysText(r.days), hr = hoursText(r.hours);
    if(d || hr) t += ", utilisables " + [d, hr].filter(Boolean).join(" ");
    return t + ".";
  }
  // Conditions d'un gain précis, pour le joueur et la caisse. v = {from, exp, rules}
  function voucherText(v){
    const parts = [];
    if(v.from && v.from > iso(new Date())) parts.push("à partir du " + fmt(v.from));
    parts.push("jusqu'au " + fmt(v.exp));
    const r = v.rules || {}, d = daysText(r.days), hr = hoursText(r.hours);
    if(d) parts.push(d); if(hr) parts.push(hr);
    return "Valable " + parts.join(", ");
  }
  return {make, summary, voucherText, rulesOf, DAYS};
})();
