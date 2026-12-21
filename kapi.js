/* Kadolio — accès au serveur (Supabase), sans bibliothèque externe.
   KAPI.enabled est faux tant que config.js n'est pas rempli : les pages restent alors en mode démo. */
const KAPI = (()=>{
  const C = window.KADOLIO_CONFIG || {};
  let base = (C.supabaseUrl || "").replace(/\/$/, ""), key = C.supabaseAnonKey || "";
  // Tests en local uniquement : serveur de test indiqué dans ce navigateur
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){
    const dev = localStorage.getItem("kadolio_dev_api");
    if(dev){ base = dev.replace(/\/$/, ""); key = key || "dev"; }
  }
  const enabled = !!(base && key);
  const SKEY = "kadolio_session_v1";
  let session = null;
  try { session = JSON.parse(localStorage.getItem(SKEY) || "null"); } catch(e){}
  const save = s => { session = s; if(s) localStorage.setItem(SKEY, JSON.stringify(s)); else localStorage.removeItem(SKEY); };

  const MSG = {
    connexion_requise: "Merci de vous connecter.",
    organisation_absente: "Votre espace n'est pas encore créé. Reconnectez-vous.",
    animation_introuvable: "Cette animation est introuvable.",
    animation_indisponible: "Cette animation n'est pas disponible.",
    animation_fermee: "Cette animation n'est pas ouverte aujourd'hui.",
    inscription_requise: "Merci de vous identifier avant de jouer.",
    infos_manquantes: "Merci de compléter vos informations.",
    jeu_inconnu: "Ce jeu n'est pas proposé.",
    jeu_mal_configure: "Ce jeu n'est pas encore prêt. Prévenez l'organisateur.",
    trop_rapide: "Doucement ! Réessayez dans un instant.",
    plus_de_partie: "Vous avez utilisé toutes vos parties pour le moment.",
    case_fermee: "Cette case n'est pas celle du jour.",
    concours_ferme: "Le concours n'est pas ouvert aujourd'hui : consultez ses dates.",
    case_deja_ouverte: "Vous avez déjà ouvert la case du jour.",
    code_incorrect: "Ce n'est pas le bon code.",
    partie_invalide: "Cette partie n'est plus valable. Recommencez.",
    stock_epuise: "Tous les lots ont été gagnés : l'animation est terminée.",
    aucun_jeu: "Choisissez au moins un jeu.",
    aucun_lot: "Ajoutez au moins un lot.",
    nom_manquant: "Indiquez le nom de votre établissement.",
    chances_invalides: "Les chances d'un jeu ne font pas 100 %.",
    dates_passees: "La date de fin est déjà passée.",
    paiement_requis: "Choisissez une formule pour publier.",
    suspendre_avant_suppression: "Suspendez l'animation avant de la supprimer.",
    code_inconnu: "Code inconnu pour votre établissement.",
    configuration_trop_lourde: "Vos photos sont trop lourdes. Utilisez des images plus petites.",
    reseau: "Pas de connexion au serveur. Vérifiez votre réseau et réessayez.",
    code_otp: "Code incorrect ou expiré. Vérifiez et réessayez.",
    trop_de_demandes: "Trop de demandes. Patientez une minute puis réessayez.",
    lien_invalide: "Ce lien n'est pas valable. Il doit commencer par https://",
    objet_invalide: "L'objet doit faire entre 3 et 120 caractères.",
    message_invalide: "Le message doit faire entre 10 et 3 000 caractères.",
    limite_campagnes: "Vous avez atteint 4 envois sur 30 jours. Réessayez un peu plus tard.",
    audience_vide: "Aucun contact n'a encore accepté de recevoir vos nouvelles.",
    fidelite_inactive: "La carte de fidélité n'est pas proposée par cet établissement.",
    tampon_recent: "Un tampon vient déjà d'être ajouté sur cette carte. Attendez 30 secondes.",
    carte_incomplete: "La carte n'est pas encore complète.",
    groupe_inconnu: "Ce groupe de clients n'existe pas.",
    canal_inconnu: "Choisissez l'e-mail ou le SMS.",
    sms_inactif: "L'envoi de SMS n'est pas encore ouvert.",
    sms_invalide: "Un SMS fait entre 10 et 140 caractères.",
    scenario_inconnu: "Ce message automatique n'existe pas.",
    montant_invalide: "Indiquez un montant entre 0 et 10 000 €.",
    formule_requise: "Cette fonction n'est pas incluse dans votre formule. Voir l'onglet Formule.",
    validite_avant_fin: "La date limite des gains doit être au plus tôt le dernier jour du jeu.",
    horaires_invalides: "Les horaires d'utilisation des gains ne sont pas valables (l'heure de fin doit suivre l'heure de début).",
    jours_invalides: "Choisissez au moins un jour où les gains sont acceptés.",
    fidelite_complete: "Les cartes de fidélité de cet établissement sont toutes attribuées pour le moment. Revenez bientôt !",
    mode_points: "Cette carte fonctionne en points : indiquez le montant de l'achat.",
    mode_tampons: "Cette carte fonctionne en tampons.",
    palier_manquant: "Ajoutez au moins une récompense avec son nombre de points.",
    palier_inconnu: "Cette récompense n'existe plus. Actualisez la page.",
    points_insuffisants: "Pas assez de points pour cette récompense.",
    email_invalide: "Saisissez une adresse e-mail valide.",
    sondage_inactif: "Ce questionnaire n'est pas disponible pour le moment.",
    sondage_deja_fait: "Merci, vous avez déjà répondu cette semaine !",
    logo_invalide: "Ce logo n'a pas pu être enregistré : choisissez une image PNG ou JPG plus légère.",
    note_invalide: "Choisissez une note de 0 à 10.",
    vitrine_inactive: "Cette page n'est pas encore publiée."
  };
  function fail(code, detail){ const e = new Error(MSG[code] || detail || "Une erreur est survenue. Réessayez."); e.code = code; return e; }

  async function http(path, opt, auth){
    let r;
    const headers = Object.assign({"apikey": key, "Content-Type": "application/json"}, opt.headers || {});
    // Nouvelles clés Supabase (sb_publishable_…) : pas de jeton « Bearer » sans session connectée
    if(auth !== false && !(auth === key && key.startsWith("sb_"))) headers.Authorization = "Bearer " + (auth || key);
    try { r = await fetch(base + path, Object.assign({}, opt, {headers})); }
    catch(e){ throw fail("reseau"); }
    const txt = await r.text(); let body = null;
    try { body = txt ? JSON.parse(txt) : null; } catch(e){ body = txt; }
    if(!r.ok){
      const m = body && (body.message || body.msg || body.error_description || body.error) || "";
      if(r.status === 429) throw fail("trop_de_demandes");
      const code = String(m).split(":")[0].trim();
      const e = fail(MSG[code] ? code : "", m); e.status = r.status; e.raw = body; throw e;
    }
    return body;
  }
  function decode(t){ try { return JSON.parse(atob(t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))); } catch(e){ return {}; } }
  function fromAuth(b){
    if(!b || !b.access_token) throw fail("", "Connexion impossible.");
    const c = decode(b.access_token);
    save({access_token: b.access_token, refresh_token: b.refresh_token,
      expires_at: b.expires_at || (Math.floor(Date.now()/1000) + (+b.expires_in || 3600)),
      user: {id: c.sub, email: c.email || (b.user && b.user.email) || "", anonymous: !!c.is_anonymous,
        name: (b.user && b.user.user_metadata && (b.user.user_metadata.full_name || b.user.user_metadata.name)) || ""}});
    return session.user;
  }
  async function token(){
    if(!session) return null;
    if(session.expires_at - 60 > Date.now()/1000) return session.access_token;
    try { fromAuth(await http("/auth/v1/token?grant_type=refresh_token", {method:"POST", body: JSON.stringify({refresh_token: session.refresh_token})}, false)); }
    catch(e){ if(e.code === "reseau") throw e; save(null); return null; }
    return session.access_token;
  }
  // Retour d'une connexion Google ou d'un lien magique : jetons dans l'adresse (#access_token=…)
  (function fromUrl(){
    if(!enabled || !location.hash.includes("access_token=")) return;
    const h = new URLSearchParams(location.hash.slice(1));
    try { fromAuth({access_token: h.get("access_token"), refresh_token: h.get("refresh_token"), expires_in: h.get("expires_in"), expires_at: +h.get("expires_at") || 0}); } catch(e){}
    history.replaceState(null, "", location.pathname + location.search);
  })();
  // Parrainage : un lien ?parrain=<code> est retenu 90 jours dans ce navigateur, puis transmis à la création du compte
  const RKEY = "kadolio_parrain";
  (function keepReferral(){
    const c = (new URLSearchParams(location.search).get("parrain") || "").trim().toLowerCase();
    if(/^[a-z0-9]{4,12}$/.test(c)) try { localStorage.setItem(RKEY, JSON.stringify({c, t: Date.now()})); } catch(e){}
  })();
  function referral(){
    try { const r = JSON.parse(localStorage.getItem(RKEY) || "null"); if(r && Date.now() - r.t < 90 * 864e5) return r.c; } catch(e){}
    return "";
  }

  return {
    enabled,
    site: C.siteUrl || location.origin + location.pathname.replace(/[^/]*$/, ""),
    google: !!C.googleLogin,
    stripe: C.stripe || {},
    wallet: C.wallet || {},
    ai: C.ai || {},
    async fn(name, args){   // Edge Function (ex. wallet-pass), avec la session du visiteur
      const t = await token();
      return http("/functions/v1/" + name, {method: "POST", body: JSON.stringify(args || {})}, t || key);
    },
    contact: C.contact || "",
    message: code => MSG[code],
    user: () => session && session.user,
    referral,
    async rpc(fn, args){
      const t = await token();
      if(fn === "ensure_org" && !(args && args.p_parrain) && referral()) args = Object.assign({}, args, {p_parrain: referral()});
      return http("/rest/v1/rpc/" + fn, {method: "POST", body: JSON.stringify(args || {})}, t || key);
    },
    // Code à 6 chiffres (et lien) envoyé par e-mail
    async sendCode(email, redirect){
      await http("/auth/v1/otp" + (redirect ? "?redirect_to=" + encodeURIComponent(redirect) : ""), {method: "POST",
        body: JSON.stringify({email, create_user: true})}, false);
    },
    async verifyCode(email, code){
      try { return fromAuth(await http("/auth/v1/verify", {method: "POST", body: JSON.stringify({type: "email", email, token: String(code).trim()})}, false)); }
      catch(e){ if(e.code === "reseau" || e.code === "trop_de_demandes") throw e; throw fail("code_otp"); }
    },
    async anonymous(){
      if(session && session.user) return session.user;
      return fromAuth(await http("/auth/v1/signup", {method: "POST", body: JSON.stringify({data: {}})}, false));
    },
    googleUrl(redirect){ return base + "/auth/v1/authorize?provider=google&redirect_to=" + encodeURIComponent(redirect || location.href); },
    async signOut(){
      const t = session && session.access_token;
      save(null);
      if(t){ try { await http("/auth/v1/logout", {method: "POST"}, t); } catch(e){} }
    }
  };
})();
