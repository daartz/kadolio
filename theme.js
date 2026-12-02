/* Kadolio — motifs et décorations d'événements, partagés par l'assistant et la page joueur.
   Un motif est une liste de jetons : des emojis (🎄, ❄️…) ou des formes dessinées
   ("boule:#c62828" = boule de Noël, "oeuf:#8bc34a" = œuf de Pâques décoré). */
const KTheme = (()=>{
  const cache = {};
  const EMOJI_FONT = "'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif";
  function shade(hex, k){
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if(!m) return hex;
    const n = parseInt(m[1], 16), f = v => Math.max(0, Math.min(255, Math.round(v + (k < 0 ? v : 255 - v) * k)));
    return "rgb(" + f(n >> 16) + "," + f((n >> 8) & 255) + "," + f(n & 255) + ")";
  }
  /* Dessine un jeton à l'origine du contexte ; s = taille de référence */
  function drawToken(x, t, s){
    const [k, col] = String(t).split(":");
    if(k === "boule" && col){
      const r = s * 0.34;
      const g = x.createRadialGradient(-r*.35, -r*.1, r*.08, 0, r*.2, r);
      g.addColorStop(0, "#fff"); g.addColorStop(.22, col); g.addColorStop(1, shade(col, -.45));
      x.fillStyle = g; x.beginPath(); x.arc(0, r*.2, r, 0, 7); x.fill();
      x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = Math.max(1, s*.03);
      x.beginPath(); x.ellipse(0, r*.2, r*.98, r*.32, 0, 0, Math.PI); x.stroke();
      x.fillStyle = "#c9a227"; x.fillRect(-r*.3, -r*.98, r*.6, r*.36);
      x.strokeStyle = "#c9a227"; x.lineWidth = Math.max(1, s*.035); x.beginPath(); x.arc(0, -r*1.18, r*.2, 0, 7); x.stroke();
      return true;
    }
    if(k === "oeuf" && col){
      const rx = s*.26, ry = s*.35;
      x.save(); x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.fillStyle = col; x.fill(); x.clip();
      x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = s*.055;
      [-.12, .14].forEach(dy=>{ x.beginPath(); for(let i=-4;i<=4;i++){ x.lineTo(i*rx/3, dy*s + (i%2 ? s*.05 : -s*.05)); } x.stroke(); });
      x.fillStyle = "rgba(255,255,255,.85)"; [[-.12,-.24],[.1,-.27],[0,.31]].forEach(([dx,dy])=>{ x.beginPath(); x.arc(dx*s, dy*s, s*.035, 0, 7); x.fill(); });
      x.restore(); return true;
    }
    x.font = Math.round(s*.72) + "px " + EMOJI_FONT; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(k, 0, s*.04); return true;
  }
  /* Tuile de motif répétable (data URL) */
  function motif(tokens, o){
    o = o || {};
    if(!tokens || !tokens.length) return "";
    const size = o.size || 120, alpha = o.alpha == null ? 1 : o.alpha, key = tokens.join(",") + "|" + size + "|" + alpha;
    if(cache[key]) return cache[key];
    const c = document.createElement("canvas"); c.width = c.height = size;
    const x = c.getContext("2d"); x.globalAlpha = alpha;
    const P = [[.24,.24,-14],[.74,.3,11],[.28,.76,7],[.76,.78,-9]];
    P.forEach((p,i)=>{ x.save(); x.translate(p[0]*size, p[1]*size); x.rotate(p[2]*Math.PI/180); drawToken(x, tokens[i % tokens.length], size*.3); x.restore(); });
    return cache[key] = c.toDataURL();
  }
  /* Décorations qui tombent doucement (neige, cœurs, pétales…) */
  function fall(el, tokens, n, h){
    if(!el || !tokens || !tokens.length) return;
    const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    for(let i=0;i<n;i++){
      const s = document.createElement("span"); s.className = still ? "kfall kstill" : "kfall"; s.setAttribute("aria-hidden","true");
      if(still) s.style.top = (Math.random()*92) + "%";
      s.textContent = tokens[i % tokens.length];
      s.style.left = (Math.random()*100) + "%"; s.style.fontSize = (11 + Math.random()*15) + "px";
      s.style.animationDuration = (7 + Math.random()*8) + "s"; s.style.animationDelay = (-Math.random()*14) + "s";
      s.style.setProperty("--h", h || "110vh"); s.style.setProperty("--dx", (Math.random()*70 - 35) + "px");
      s.style.opacity = (.5 + Math.random()*.45).toFixed(2);
      el.appendChild(s);
    }
  }
  const st = document.createElement("style");
  st.textContent = ".kfall{position:absolute;top:-30px;pointer-events:none;animation:kdrift linear infinite;will-change:transform;z-index:1}" +
    ".kfall.kstill{animation:none}" +
    "@keyframes kdrift{to{transform:translate(var(--dx),var(--h)) rotate(280deg)}}" +
    ".kfall-layer{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:30}";
  document.head.appendChild(st);
  return {motif, fall, drawToken, shade};
})();
