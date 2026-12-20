/* Kadolio — réglages de mise en service (valeurs publiques uniquement).
   Tant que supabaseUrl est vide, le site fonctionne en mode démo (tout reste dans le navigateur).
   Voir docs/MISE_EN_SERVICE.md pour remplir ces valeurs. */
window.KADOLIO_CONFIG = {
  supabaseUrl: "https://uiwxuseoiwyihurrudhr.supabase.co",          // ex. "https://abcdefghijkl.supabase.co"
  supabaseAnonKey: "sb_publishable_lwrKvkAOIaI6ZOwQh450Sw_PCsyR_OB",      // clé « anon public » du projet Supabase (elle est faite pour être publique)
  siteUrl: "https://daartz.github.io/kadolio/",  // adresse publique du site, avec le / final
  googleLogin: false,       // true une fois la connexion Google activée dans Supabase
  stripe: {                 // liens de paiement Stripe (Payment Links)
    operation: "",          // 59 € : une opération (un jeu)
    fidelite: "",           // 19 €/mois : fidélité illimitée + invitations aux avis
    commerce: "",           // 39 €/mois : tout (jeux illimités, fidélité, avis, relances)
    organisation: ""        // CSE, mairies, réseaux (sur devis si vide)
  },
  wallet: {                 // cartes de fidélité dans le téléphone (voir docs/MISE_EN_SERVICE.md, section Wallet)
    google: false           // true une fois la fonction wallet-pass déployée avec un compte émetteur Google Wallet
  },
  ai: {                     // proposition de réponse aux avis (fonction review-reply + secret ANTHROPIC_API_KEY)
    reviews: false
  },
  contact: "idris.benbrahim@pay-academy.fr"   // à remplacer par contact@kadolio.fr quand le domaine sera actif
};
