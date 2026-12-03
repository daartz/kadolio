/* Kadolio — générateur de QR codes (norme ISO 18004), sans dépendance.
   Mode octet (UTF-8), correction d'erreur M, versions 1 à 10 (jusqu'à 213 octets).
   KQR.matrix(texte, masque?) -> tableau de lignes de booléens (true = module noir)
   KQR.draw(canvas, texte, {px, margin, dark, light}) dessine le code. */
const KQR = (()=>{
  // [codewords totaux, codewords de correction par bloc, [nb blocs, data par bloc]...]
  const M = [null,
    [26,10,[[1,16]]],[44,16,[[1,28]]],[70,26,[[1,44]]],[100,18,[[2,32]]],[134,24,[[2,43]]],
    [172,16,[[4,27]]],[196,18,[[4,31]]],[242,22,[[2,38],[2,39]]],[292,22,[[3,36],[2,37]]],[346,26,[[4,43],[1,44]]]];
  const ALIGN = [null,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
  // Corps de Galois GF(256), polynôme 0x11d
  const EXP = new Array(512), LOG = new Array(256);
  for(let i=0, x=1; i<255; i++){ EXP[i] = x; LOG[x] = i; x <<= 1; if(x & 256) x ^= 0x11d; }
  for(let i=255; i<512; i++) EXP[i] = EXP[i-255];
  const mul = (a,b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
  function rsGen(n){
    let g = [1];
    for(let i=0;i<n;i++){
      const ng = new Array(g.length + 1).fill(0);
      for(let j=0;j<g.length;j++){ ng[j] ^= g[j]; ng[j+1] ^= mul(g[j], EXP[i]); }
      g = ng;
    }
    return g;
  }
  function rsEc(data, n){
    const g = rsGen(n), r = data.concat(new Array(n).fill(0));
    for(let i=0;i<data.length;i++){
      const c = r[i]; if(!c) continue;
      for(let j=0;j<g.length;j++) r[i+j] ^= mul(g[j], c);
    }
    return r.slice(data.length);
  }
  const utf8 = s => Array.from(new TextEncoder().encode(s));
  const dataCap = v => M[v][2].reduce((s,[n,d]) => s + n*d, 0);

  function codewords(bytes, v){
    const bits = [], push = (val, len) => { for(let i=len-1;i>=0;i--) bits.push((val >>> i) & 1); };
    push(4, 4); push(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => push(b, 8));
    const cap = dataCap(v) * 8;
    push(0, Math.min(4, cap - bits.length));
    while(bits.length % 8) bits.push(0);
    const data = [];
    for(let i=0;i<bits.length;i+=8){ let b = 0; for(let j=0;j<8;j++) b = (b << 1) | bits[i+j]; data.push(b); }
    for(let p=0; data.length < dataCap(v); p++) data.push(p % 2 ? 0x11 : 0xEC);
    // Blocs, correction, entrelacement
    const blocks = [], ecs = [], ecn = M[v][1]; let k = 0;
    M[v][2].forEach(([n,d]) => { for(let i=0;i<n;i++){ const b = data.slice(k, k+d); k += d; blocks.push(b); ecs.push(rsEc(b, ecn)); } });
    const out = [], maxd = Math.max(...blocks.map(b => b.length));
    for(let i=0;i<maxd;i++) blocks.forEach(b => { if(i < b.length) out.push(b[i]); });
    for(let i=0;i<ecn;i++) ecs.forEach(e => out.push(e[i]));
    return out;
  }
  function bch(val, poly, len){
    const deg = Math.floor(Math.log2(poly)); let r = val << deg;
    while(Math.floor(Math.log2(r || 1)) >= deg && r){ r ^= poly << (Math.floor(Math.log2(r)) - deg); }
    return (val << deg) | r;
  }
  const MASKS = [
    (r,c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r,c) => c % 3 === 0, (r,c) => (r + c) % 3 === 0,
    (r,c) => (Math.floor(r/2) + Math.floor(c/3)) % 2 === 0, (r,c) => (r*c) % 2 + (r*c) % 3 === 0,
    (r,c) => ((r*c) % 2 + (r*c) % 3) % 2 === 0, (r,c) => ((r + c) % 2 + (r*c) % 3) % 2 === 0];

  function build(cw, v, mask){
    const n = 17 + 4*v, m = [], fn = [];
    for(let i=0;i<n;i++){ m.push(new Array(n).fill(false)); fn.push(new Array(n).fill(false)); }
    const set = (r, c, d) => { m[r][c] = d; fn[r][c] = true; };
    const finder = (r0, c0) => {
      for(let r=-1;r<=7;r++) for(let c=-1;c<=7;c++){
        const rr = r0 + r, cc = c0 + c; if(rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
        const d = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        set(rr, cc, d);
      }
    };
    finder(0, 0); finder(0, n-7); finder(n-7, 0);
    for(let i=8;i<n-8;i++){ set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    const al = ALIGN[v];
    const L = al.length - 1;
    al.forEach((r, i) => al.forEach((c, j) => {
      if((i === 0 && j === 0) || (i === 0 && j === L) || (i === L && j === 0)) return; // coins des repères
      for(let y=-2;y<=2;y++) for(let x=-2;x<=2;x++) set(r+y, c+x, Math.max(Math.abs(y), Math.abs(x)) !== 1);
    }));
    set(n-8, 8, true); // module noir fixe
    // Format (réservé puis écrit)
    const fmt = bch((0 << 3) | mask, 0x537, 5) ^ 0x5412; // M = 00
    const fb = i => ((fmt >>> i) & 1) === 1;
    for(let i=0;i<=5;i++) set(i, 8, fb(i));
    set(7, 8, fb(6)); set(8, 8, fb(7)); set(8, 7, fb(8));
    for(let i=9;i<15;i++) set(8, 14 - i, fb(i));
    for(let i=0;i<8;i++) set(8, n - 1 - i, fb(i));
    for(let i=8;i<15;i++) set(n - 15 + i, 8, fb(i));
    if(v >= 7){
      const vi = bch(v, 0x1F25, 12);
      for(let i=0;i<18;i++){ const d = ((vi >>> i) & 1) === 1, a = Math.floor(i/3), b = n - 11 + i % 3; set(a, b, d); set(b, a, d); }
    }
    // Données en zigzag
    let bit = 0; const total = cw.length * 8;
    for(let right = n - 1; right >= 1; right -= 2){
      if(right === 6) right = 5;
      for(let vert = 0; vert < n; vert++){
        for(let j=0;j<2;j++){
          const c = right - j, up = ((right + 1) & 2) === 0, r = up ? n - 1 - vert : vert;
          if(fn[r][c]) continue;
          let d = false;
          if(bit < total){ d = ((cw[bit >>> 3] >>> (7 - (bit & 7))) & 1) === 1; bit++; }
          if(MASKS[mask](r, c)) d = !d;
          m[r][c] = d;
        }
      }
    }
    return m;
  }
  function penalty(m){
    const n = m.length; let p = 0;
    const lines = [];
    for(let i=0;i<n;i++){ lines.push(m[i]); lines.push(m.map(row => row[i])); }
    lines.forEach(l => {
      let run = 1;
      for(let i=1;i<=n;i++){
        if(i < n && l[i] === l[i-1]) run++;
        else { if(run >= 5) p += run - 2; run = 1; }
      }
      for(let i=0;i+10<n+1;i++){
        const s = l.slice(i, i+11).map(x => x ? 1 : 0).join("");
        if(s === "10111010000" || s === "00001011101") p += 40;
      }
    });
    for(let r=0;r<n-1;r++) for(let c=0;c<n-1;c++){
      const d = m[r][c]; if(d === m[r][c+1] && d === m[r+1][c] && d === m[r+1][c+1]) p += 3;
    }
    const dark = m.reduce((s,row) => s + row.filter(Boolean).length, 0);
    p += Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
    return p;
  }
  function matrix(text, forceMask){
    const bytes = utf8(text);
    let v = 1; while(v <= 10 && dataCap(v) < bytes.length + (v < 10 ? 2 : 3)) v++;
    if(v > 10) throw new Error("Texte trop long pour le QR code");
    const cw = codewords(bytes, v);
    if(forceMask != null) return build(cw, v, forceMask);
    let best = null, bp = Infinity;
    for(let k=0;k<8;k++){ const m = build(cw, v, k), p = penalty(m); if(p < bp){ bp = p; best = m; } }
    return best;
  }
  function draw(canvas, text, o){
    o = o || {};
    const m = matrix(text), margin = o.margin == null ? 4 : o.margin, size = m.length + margin * 2;
    const px = o.px || Math.max(2, Math.floor((o.size || 200) / size));
    canvas.width = canvas.height = size * px;
    const x = canvas.getContext("2d");
    x.fillStyle = o.light || "#fff"; x.fillRect(0, 0, canvas.width, canvas.height);
    x.fillStyle = o.dark || "#000";
    m.forEach((row, r) => row.forEach((d, c) => { if(d) x.fillRect((c + margin) * px, (r + margin) * px, px, px); }));
    return canvas;
  }
  return {matrix, draw, version: t => matrix(t).length};
})();
if(typeof module !== "undefined") module.exports = KQR;
