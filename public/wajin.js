// Interface de Wajin King (affichage de la table, de la main, des paris, des pouvoirs et des scores).
// Les règles sont appliquées par le serveur (server/games/wajin.js) ; ici, on affiche et on envoie les choix.
window.WajinUI = ctx => {
  const { esc, av } = ctx;
  const S = () => ctx.state();

  // ---------- Les cartes ----------
  const SUITS = { v: ["#2E8B57", "#E6F5EA", "Mojito"], j: ["#E8A600", "#FFF6DA", "Bière"], p: ["#8E1E3C", "#FDEBEF", "Vin"], n: ["#211C27", "#ECEAF0", "Cola"] };
  const SPEC = {
    fuite: ["#8A817C", "#F7F4F2", "Fuite"], pirate: ["#B4381A", "#FFE6DC", "Pirate"], tigresse: ["#B4381A", "#FFE6DC", "Tigresse"],
    king: ["#9A6B00", "#FFF1C7", "Wajin King"], sirene: ["#0E7C86", "#DDF6F6", "Sirène"], kraken: ["#3B1F5C", "#ECE2F7", "Kraken"],
    baleine: ["#2F5D8A", "#E6F0FA", "Baleine blanche"], raie: ["#2E6B66", "#E1F3F1", "Raie"], butin: ["#8C6A00", "#FFF4CC", "Butin"]
  };
  const PIR = { nav: "La Navigatrice", bandit: "Le Bandit", parieur: "Le Parieur", voyante: "La Voyante", geant: "Le Géant" };
  const ICON = {
    v: '<path d="M12 3c4 0 7 3 7 7 0 3-2 5-4 6l1 5h-3l-1-4c-4 0-7-3-7-7s3-7 7-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="14" cy="8" r="1.4" fill="currentColor"/>',
    j: '<rect x="4" y="10" width="16" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 10c0-4 3-6 8-6s8 2 8 6" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="10.5" y="11" width="3" height="4" rx="1" fill="currentColor"/>',
    p: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="1.4"/><path d="M11 10l2 2m0-2l-2 2" stroke="currentColor" stroke-width="1.6"/>',
    n: '<circle cx="12" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9.8" cy="9.5" r="1.4" fill="currentColor"/><circle cx="14.2" cy="9.5" r="1.4" fill="currentColor"/><path d="M5 20l14-4M5 16l14 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    fuite: '<path d="M6 21V3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M6 4h11l-2.5 4L17 12H6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    pirate: '<path d="M4 20L18 6M20 20L6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M16 4l4 4M8 4L4 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    tigresse: '<path d="M5 8l2-4 3 3h4l3-3 2 4v5c0 4-3 7-7 7s-7-3-7-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 12h.01M15 12h.01" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M10 16l2 1 2-1" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    king: '<path d="M3 18l2-11 4.5 5L12 5l2.5 7L19 7l2 11z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M4 21h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    sirene: '<path d="M12 3c2 3 2 7 0 10-1 2-1 4 1 6l3 2H8l3-2c2-2 1-4 0-6-2-3-2-7 1-10z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    kraken: '<circle cx="12" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 12c-2 3-4 5-4 8M10 13c-1 3-1 5 0 8M14 13c1 3 1 5 0 8M17 12c2 3 4 5 4 8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    baleine: '<path d="M3 13c0-4 4-6 9-6 4 0 7 2 8 5l2-3v7l-2-2c-1 3-4 5-8 5-5 0-9-2-9-6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="8" cy="12" r="1.1" fill="currentColor"/>',
    raie: '<path d="M12 4l9 7-9 6-9-6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 17c0 2 1 3 3 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="10" cy="10" r=".9" fill="currentColor"/><circle cx="14" cy="10" r=".9" fill="currentColor"/>',
    butin: '<circle cx="9" cy="14" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="15" cy="10" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15 8v4M9 12v4" stroke="currentColor" stroke-width="1.6"/>'
  };
  function kindOf(id) {
    if (/^[vjpn]\d+$/.test(id)) return { k: id[0], n: +id.slice(1), num: true };
    if (id.startsWith("fuite")) return { k: "fuite" };
    if (id.startsWith("pir-")) return { k: "pirate", power: id.slice(4) };
    if (id.startsWith("sirene")) return { k: "sirene" };
    if (id.startsWith("butin")) return { k: "butin" };
    return { k: id };
  }
  const icon = (k, size, col) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" style="color:${col}">${ICON[k]}</svg>`;
  const cardName = (id, as) => {
    const c = kindOf(id);
    if (c.num) return `${c.n} ${SUITS[c.k][2]}`;
    if (c.k === "pirate") return PIR[c.power] || "Pirate";
    if (c.k === "tigresse") return as ? `Tigresse (${as === "pirate" ? "Pirate" : "Fuite"})` : "Tigresse";
    return SPEC[c.k][2];
  };
  // Cartes numérotées : grand chiffre coupé, deux tons (couleur de la famille + blanc).
  const FR = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze"];
  let uid = 0;
  function numSVG(n, col, w, suit) {
    const id = "wk" + (++uid), W = 240, H = 360, yl = 238, yr = 150;
    const zo = `0,0 ${W},0 ${W},${yr} 0,${yl}`, zw = `0,${yl} ${W},${yr} ${W},${H} 0,${H}`;
    const two = String(n).length > 1, fs = two ? 270 : 470, x = two ? 146 : (n === 1 ? 150 : 172), y = two ? 345 : 388, ls = two ? -30 : 0;
    const big = col2 => `<text x="${x}" y="${y}" font-size="${fs}" letter-spacing="${ls}" text-anchor="middle" fill="${col2}" font-family="Archivo Black,Anton,Impact,sans-serif">${n}</text>`;
    const small = w >= 70;
    const ladder = small && !two ? [-2, -1, 0, 1, 2].map((d, i) => { const k = n + d; if (k < 1 || k > 15) return ""; return `<text x="16" y="${296 + i * 13}" font-size="${d ? 10 : 12}" font-weight="${d ? 500 : 800}" opacity="${d ? (Math.abs(d) > 1 ? .45 : .7) : 1}">${FR[k]}</text>`; }).join("") : "";
    return `<svg class="wnumsvg" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><clipPath id="${id}o"><polygon points="${zo}"/></clipPath><clipPath id="${id}w"><polygon points="${zw}"/></clipPath></defs>
      <rect width="${W}" height="${H}" fill="#fff"/><polygon points="${zo}" fill="${col}"/>
      ${two ? cross(id, String(n), col) : `<g clip-path="url(#${id}o)">${big("#fff")}</g><g clip-path="url(#${id}w)">${big(col)}</g>`}
      <text x="16" y="${small ? 40 : 62}" font-size="${small ? 30 : 56}" fill="#fff" font-family="Archivo Black,Anton,Impact,sans-serif">${n}</text>
      ${small ? `<text transform="${two ? "translate(222 24) rotate(90)" : "translate(28 206) rotate(-90)"}" font-size="11" font-weight="800" letter-spacing="2.2" fill="#fff" font-family="Plus Jakarta Sans,sans-serif">${FR[n].toUpperCase()}</text>
      <g fill="${col}" font-family="Plus Jakarta Sans,sans-serif">${ladder}</g>` : ""}</svg>`;
  }

  // Famille Bière : une chope penchée (on trinque) qui se remplit avec la valeur, 1 = vide, 14 = mousse qui déborde.
  const BFR = ["", "UN", "DEUX", "TROIS", "QUATRE", "CINQ", "SIX", "SEPT", "HUIT", "NEUF", "DIX", "ONZE", "DOUZE", "TREIZE", "QUATORZE", "QUINZE"];
  function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function beerSVG(n, w) {
    const u = "bz" + (++uid), INK = "#1C1410", GLS = "#BFD3CF", ORD = "#EE8608", ORL = "#FFC94D", FOAMS = "#EADFC0", BG = "#FFF7E2", Y = "#F2B705";
    const R = seeded(n * 29), U = (a, b) => a + (b - a) * R(), F = v => v.toFixed(1);
    const nv = Math.min(n, 14), f = (nv - 1) / 13, lvl = 256 - (256 - 112) * f, tilt = -13;
    const BODY = "M56,96 C54,88 166,86 166,96 C171,160 173,226 168,258 C178,268 181,294 168,304 C138,316 84,316 56,304 C43,294 46,268 56,258 C51,226 51,160 56,96 Z";
    const INNER = "M66,104 C100,98 136,98 156,104 C159,166 159,222 156,248 C146,258 78,258 68,248 C64,222 64,166 66,104 Z";
    const HO = "M166,116 C206,104 230,124 229,164 C228,214 222,250 196,262 C184,268 174,264 168,258";
    const HI = "M168,234 C176,238 184,238 190,234 C202,226 206,200 206,168 C206,142 192,132 168,140";
    const lumpy = P => { let d = `M${F(P[0][0])},${F(P[0][1])}`; for (let i = 1; i < P.length; i++) { const [x1, y1] = P[i - 1], [x2, y2] = P[i], L = Math.hypot(x2 - x1, y2 - y1), r = L * U(.5, .95); d += ` A${F(r)},${F(r * U(.75, 1.1))} ${Math.round(U(-25, 25))} 0 1 ${F(x2)},${F(y2)}`; } return d; };
    let beer = "", foamIn = "", foamOut = "";
    if (f > 0) beer = `<rect x="0" y="60" width="240" height="300" fill="url(#br${u})"/><path d="M132,60 C150,120 152,214 146,252 L240,252 V60 Z" fill="${ORD}" opacity=".5"/><path d="M86,110 C82,170 84,226 92,246" fill="none" stroke="${ORL}" stroke-width="14" stroke-linecap="round" opacity=".9"/>`;
    if (f > 0 && nv < 12) {
      const h = 7 + 12 * f, edge = []; let x = 20;
      while (x < 230) { edge.push([x, lvl - h + U(-4.5, 4.5) + 3 * Math.sin(x / 23 + n)]); x += U(9, 24); }
      edge.push([232, lvl - h]);
      const top = lumpy(edge); let bot = ""; for (let xx = 232; xx > 10; xx -= 18) bot += ` L${xx},${F(lvl + 4 + U(-2.5, 3.5))}`;
      foamIn = `<path d="${top} L232,${F(lvl + 4)}${bot} Z" fill="url(#fm${u})"/><path d="M20,${F(lvl + 3)} C80,${F(lvl + 6)} 150,${F(lvl)} 232,${F(lvl + 4)}" fill="none" stroke="${FOAMS}" stroke-width="4"/><path d="${top}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>`;
    }
    if (nv >= 12) {
      const e = nv - 12, base = [[60, 150 + 24 * e], [46, 132 + 12 * e], [42, 108], [56, 88 - 5 * e], [82, 74 - 7 * e], [110, 70 - 8 * e], [138, 74 - 7 * e], [160, 86 - 5 * e], [172, 104]], edge = [];
      for (let i = 1; i < base.length; i++) { const [x1, y1] = base[i - 1], [x2, y2] = base[i]; for (const t of (R() < .6 ? [0, .45] : [0])) edge.push([x1 + (x2 - x1) * t + U(-3, 3), y1 + (y2 - y1) * t + U(-5, 4)]); }
      edge.push(base[base.length - 1]);
      const top = lumpy(edge);
      foamOut = `<path d="${top} L160,114 L66,114 L62,${150 + 24 * e} Z" fill="url(#fm${u})"/><path d="M70,${100 - 4 * e} q20,-12 40,-4 M120,${92 - 6 * e} q18,-8 30,2 M50,${122 + 6 * e} q6,10 4,22" fill="none" stroke="${FOAMS}" stroke-width="4" stroke-linecap="round"/><path d="${top}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>`;
    }
    const small = w >= 70, AB = 'font-family="Archivo Black,Anton,Impact,sans-serif"';
    return `<svg class="wnumsvg" viewBox="0 0 240 360" aria-hidden="true" font-family="Plus Jakarta Sans,sans-serif"><defs><clipPath id="c${u}"><path d="${INNER}"/></clipPath><clipPath id="lq${u}"><rect x="-200" y="${F(lvl)}" width="700" height="500" transform="rotate(${-tilt} 120 300)"/></clipPath>
      <linearGradient id="gl${u}" x1="0" x2="1"><stop offset="0" stop-color="#C8D9D6"/><stop offset=".22" stop-color="#F4FAF9"/><stop offset=".6" stop-color="#DCE9E6"/><stop offset="1" stop-color="#AFC4C0"/></linearGradient>
      <linearGradient id="br${u}" x1="0" x2="1"><stop offset="0" stop-color="#F59A12"/><stop offset=".3" stop-color="#FFC23A"/><stop offset=".65" stop-color="#F7A21A"/><stop offset="1" stop-color="#D9700A"/></linearGradient>
      <linearGradient id="fm${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF6"/><stop offset="1" stop-color="#EFE3C2"/></linearGradient></defs>
      <rect width="240" height="360" fill="${BG}"/><ellipse cx="128" cy="318" rx="72" ry="9" fill="#C9A15A" opacity=".35"/>
      <g transform="translate(22,4) rotate(${tilt} 120 300)">
      <path d="${HO} L168,234 ${HI.slice(1).replace("M", "L")} Z" fill="url(#gl${u})"/>
      <path d="${HO}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="${HI}" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M216,150 C218,190 214,222 202,240" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
      <path d="${BODY}" fill="url(#gl${u})"/><path d="M60,262 C80,272 150,272 164,262 C170,280 168,296 160,300 C130,308 92,308 64,300 C56,292 56,276 60,262 Z" fill="${GLS}" opacity=".7"/>
      <g clip-path="url(#c${u})"><path d="${INNER}" fill="#F4F9F8"/><g clip-path="url(#lq${u})">${beer}</g><g transform="rotate(${-tilt} 120 300)">${foamIn}</g></g>
      <path d="${INNER}" fill="none" stroke="${INK}" stroke-width="2.5" stroke-dasharray="40 8 60 10" opacity=".55"/>
      <path d="M60,262 C80,272 150,272 164,262" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="${BODY}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M74,116 C70,160 70,214 76,240" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/><path d="M150,114 C152,130 152,146 151,160" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
      ${foamOut}</g>
      <path d="M0,0 H240 V${small ? 44 : 64} C170,${small ? 40 : 60} 80,${small ? 52 : 72} 0,${small ? 44 : 64} Z" fill="${Y}"/>
      <text x="16" y="${small ? 31 : 50}" ${AB} font-size="${small ? 26 : 46}" fill="#fff">${n}</text>
      ${small ? `<text x="224" y="26" text-anchor="end" font-weight="800" font-size="10" letter-spacing="2.4" fill="#fff">${BFR[n] || ""}</text>
      <text x="18" y="350" ${AB} font-size="34" fill="${ORD}">${n}</text><text x="224" y="346" text-anchor="end" font-weight="800" font-size="9" letter-spacing="2" fill="${INK}" opacity=".55">BIÈRE</text>` : ""}</svg>`;
  }

  // Famille Vin : une bouteille verse dans un verre à pied, 1 = vide, 14 = plein.
  function wineSVG(n, w) {
    const u = "vz" + (++uid), INK = "#1C1410", BG = "#FFF3F1", BAND = "#8E1E3C", NUM = "#A3214A", W1 = "#6E0F2C", W2 = "#B0284F", W3 = "#D9506F", F = v => v.toFixed(1);
    const BOWL = "M74,146 C70,176 56,202 60,224 C65,252 90,264 110,264 C130,264 155,252 160,224 C164,202 150,176 146,146";
    const nv = Math.min(n, 14), f = (nv - 1) / 13, lvl = 262 - 100 * f, pour = nv < 14;
    const hw = 36 + (1 - Math.abs((lvl - 212) / 56)) * 14, ry = 4 + hw * .09;
    const wine = nv > 1 ? `<rect x="40" y="${F(lvl)}" width="140" height="120" fill="url(#wn${u})"/><path d="M92,${F(lvl + 10)} C84,${F(lvl + 30)} 82,244 96,256" fill="none" stroke="${W3}" stroke-width="7" stroke-linecap="round" opacity="${262 - lvl > 30 ? .6 : 0}"/><ellipse cx="110" cy="${F(lvl)}" rx="${F(hw)}" ry="${F(ry)}" fill="${W2}"/><ellipse cx="110" cy="${F(lvl)}" rx="${F(hw)}" ry="${F(ry)}" fill="none" stroke="${INK}" stroke-width="2" opacity=".55"/>` : "";
    const ang = pour ? -124 : -112, [mx, my] = pour ? [142, 116] : [160, 100], hit = nv > 1 ? lvl : 258;
    let stream = "";
    if (pour) {
      const a = ang * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), x0 = mx + dx * 3, y0 = my + dy * 3, vx = dx * 2.5, vy = dy * 2.5;
      const T = -vy + Math.sqrt(vy * vy + 2 * (hit - y0)), pts = [];
      for (let i = 0; i <= 24; i++) { const t = T * i / 24; pts.push([x0 + vx * t, y0 + vy * t + t * t / 2]); }
      const L = [], Rr = [];
      pts.forEach(([x, y], i) => { const [x2, y2] = pts[Math.min(i + 1, 24)], [x1, y1] = pts[Math.max(i - 1, 0)], m = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / m, ny = (x2 - x1) / m, wd = 3.4 - 1.3 * i / 24; L.push([x + nx * wd, y + ny * wd]); Rr.push([x - nx * wd, y - ny * wd]); });
      const poly = "M" + L.concat(Rr.reverse()).map(([x, y]) => `${F(x)},${F(y)}`).join(" L") + " Z";
      const hl = "M" + pts.slice(1, 14).map(([x, y], k) => `${F(x + (L[k + 1][0] - x) * .45)},${F(y + (L[k + 1][1] - y) * .45)}`).join(" L");
      stream = `<path d="${poly}" fill="${W1}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="${hl}" fill="none" stroke="${W3}" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>`;
      if (nv > 1) stream += `<ellipse cx="${F(pts[24][0])}" cy="${F(hit + 1)}" rx="10" ry="2.6" fill="none" stroke="${W3}" stroke-width="2"/>`;
    }
    const bottle = `<g transform="translate(${mx} ${my}) rotate(${ang})"><path d="M-11,-2 H11 V10 H-11 Z" fill="#3E5A3A" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M-9,10 C-9,40 -9,56 -12,66 C-20,82 -34,92 -34,116 V340 H34 V116 C34,92 20,82 12,66 C9,56 9,40 9,10 Z" fill="url(#bt${u})" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M-34,150 H34 V230 H-34 Z" fill="#FFF3E6" stroke="${INK}" stroke-width="2.6"/><path d="M-34,164 H34 M-34,216 H34" stroke="${BAND}" stroke-width="5"/>
      <path d="M-4,18 C-4,40 -5,56 -9,68 M-22,104 C-26,112 -26,124 -26,140" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"/></g>`;
    const small = w >= 70, AB = 'font-family="Archivo Black,Anton,Impact,sans-serif"';
    return `<svg class="wnumsvg" viewBox="0 0 240 360" aria-hidden="true" font-family="Plus Jakarta Sans,sans-serif"><defs><clipPath id="c${u}"><path d="${BOWL} Z"/></clipPath>
      <linearGradient id="gl${u}" x1="0" x2="1"><stop offset="0" stop-color="#D3E1DF"/><stop offset=".25" stop-color="#F7FBFA"/><stop offset=".65" stop-color="#E4EEEC"/><stop offset="1" stop-color="#B9CCC8"/></linearGradient>
      <linearGradient id="wn${u}" x1="0" x2="1"><stop offset="0" stop-color="${W1}"/><stop offset=".35" stop-color="${W2}"/><stop offset=".7" stop-color="#8E1E3C"/><stop offset="1" stop-color="#5A0A22"/></linearGradient>
      <linearGradient id="bt${u}" x1="0" x2="1"><stop offset="0" stop-color="#2A4528"/><stop offset=".35" stop-color="#4F7349"/><stop offset="1" stop-color="#1E321C"/></linearGradient></defs>
      <rect width="240" height="360" fill="${BG}"/><ellipse cx="112" cy="337" rx="62" ry="7" fill="#B5707F" opacity=".25"/>
      <g transform="translate(0,-14)">${bottle}</g>
      <path d="M66,328 C66,320 154,320 154,328 C154,338 66,338 66,328 Z" fill="url(#gl${u})" stroke="${INK}" stroke-width="3"/>
      <path d="M104,248 C106,276 106,306 100,324 H120 C114,306 114,276 116,248 Z" fill="url(#gl${u})" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      <g transform="translate(0,-14)"><path d="${BOWL} Z" fill="url(#gl${u})" opacity=".85"/><g clip-path="url(#c${u})">${wine}</g>${stream}
      <path d="${BOWL}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="110" cy="146" rx="36" ry="4" fill="none" stroke="${INK}" stroke-width="2" opacity=".75"/>
      <path d="M76,168 C70,190 66,212 72,236" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"/><path d="M146,176 C150,190 151,200 150,210" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".8"/></g>
      <path d="M0,0 H240 V${small ? 44 : 64} C170,${small ? 40 : 60} 80,${small ? 52 : 72} 0,${small ? 44 : 64} Z" fill="${BAND}"/>
      <text x="16" y="${small ? 31 : 50}" ${AB} font-size="${small ? 26 : 46}" fill="#fff">${n}</text>
      ${small ? `<text x="224" y="26" text-anchor="end" font-weight="800" font-size="10" letter-spacing="2.4" fill="#fff">${BFR[n] || ""}</text>
      <text x="18" y="350" ${AB} font-size="34" fill="${NUM}">${n}</text><text x="224" y="346" text-anchor="end" font-weight="800" font-size="9" letter-spacing="2" fill="${INK}" opacity=".55">VIN</text>` : ""}</svg>`;
  }

  // Famille Mojito : un grand verre avec paille et rondelle de citron vert, 1 = vide, 14 = plein (deux feuilles de menthe au plus).
  function mojitoSVG(n, w) {
    const u = "mz" + (++uid), INK = "#1C1410", BG = "#F1FAF2", BAND = "#2E8B57", NUM = "#23804B", G2 = "#B8E68A", G3 = "#4FA742", F = v => v.toFixed(1);
    const GL = "M60,96 C59,160 64,240 70,292 C72,306 148,306 150,292 C156,240 161,160 160,96", INNER = "M66,102 C66,160 70,236 75,286 C90,292 130,292 145,286 C150,236 154,160 154,102 Z";
    const nv = Math.min(n, 14), lvl = 284 - 166 * (nv - 1) / 13, h = 44 - 9 * (lvl - 102) / 184;
    const leaf = (x, y, r, sc) => `<g transform="translate(${x} ${F(y)}) rotate(${r}) scale(${sc})"><path d="M0,0 C8,-10 26,-10 34,0 C26,10 8,10 0,0 Z" fill="${G3}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M3,0 C12,-1 22,-1 31,0" fill="none" stroke="#2E7A2E" stroke-width="1.6" stroke-linecap="round"/></g>`;
    let drink = "", surf = "", top = "";
    if (nv > 1) {
      drink = `<rect x="40" y="${F(lvl)}" width="140" height="220" fill="url(#dk${u})"/><path d="M80,${F(lvl + 12)} C78,${F((lvl + 280) / 2)} 80,262 84,278" fill="none" stroke="#E4F7C8" stroke-width="8" stroke-linecap="round" opacity="${284 - lvl > 30 ? .7 : 0}"/>`;
      surf = `<ellipse cx="110" cy="${F(lvl)}" rx="${F(h)}" ry="5" fill="${G2}"/><ellipse cx="110" cy="${F(lvl)}" rx="${F(h)}" ry="5" fill="none" stroke="${INK}" stroke-width="2" opacity=".5"/>`;
      if (nv >= 4) top += leaf(80, lvl, -12, 1);
      if (nv >= 8) top += leaf(140, lvl + 2, 192, .95);
    }
    const straw = (x0, y0) => `<path d="M${x0},${y0} L92,52" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M${x0},${y0} L92,52" stroke="#F4FFF0" stroke-width="6" stroke-linecap="round"/><path d="M${x0},${y0} L92,52" stroke="${BAND}" stroke-width="6" stroke-dasharray="7 7"/>`;
    const rays = [22.5, 67.5, 157.5, 202.5, 247.5, 292.5, 337.5].map(a => `<path d="M0,0 L${F(17 * Math.cos(a * Math.PI / 180))},${F(17 * Math.sin(a * Math.PI / 180))}" stroke="#F7FCE0" stroke-width="2.2" stroke-linecap="round"/>`).join("");
    const lime = `<g transform="translate(160 100)"><circle r="24" fill="#4E9E2A" stroke="${INK}" stroke-width="2.8"/><circle r="20" fill="#F2FBD2"/><circle r="17.5" fill="#C9E77A"/>${rays}<circle r="3" fill="#F7FCE0"/><path d="M0,2 V24" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/><path d="M-14,-12 A18,18 0 0 1 4,-18" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".8"/></g>`;
    const small = w >= 70, AB = 'font-family="Archivo Black,Anton,Impact,sans-serif"';
    return `<svg class="wnumsvg" viewBox="0 0 240 360" aria-hidden="true" font-family="Plus Jakarta Sans,sans-serif"><defs><clipPath id="l${u}"><circle cx="160" cy="100" r="25.5"/></clipPath><clipPath id="o${u}"><path d="${GL} Z"/></clipPath><clipPath id="c${u}"><path d="${INNER}"/></clipPath>
      <linearGradient id="gl${u}" x1="0" x2="1"><stop offset="0" stop-color="#D3E1DF"/><stop offset=".25" stop-color="#F7FBFA"/><stop offset=".65" stop-color="#E4EEEC"/><stop offset="1" stop-color="#B9CCC8"/></linearGradient>
      <linearGradient id="dk${u}" x1="0" x2="1"><stop offset="0" stop-color="#8CD06A"/><stop offset=".35" stop-color="#C6EC9C"/><stop offset=".7" stop-color="#9ED67A"/><stop offset="1" stop-color="#5FAE48"/></linearGradient></defs>
      <rect width="240" height="360" fill="${BG}"/><ellipse cx="112" cy="322" rx="62" ry="8" fill="#6FA77F" opacity=".25"/>
      <g transform="translate(0,10)"><path d="${GL} Z" fill="url(#gl${u})"/>
      <path d="M72,290 C90,298 130,298 148,290 C148,302 146,308 140,310 C120,314 100,314 80,310 C74,308 72,302 72,290 Z" fill="#C3D6D2"/>
      <g clip-path="url(#c${u})"><path d="${INNER}" fill="#F6FBFA"/>${drink}${straw(128, 282)}</g>${straw(F(128 + (116 - 282) / (52 - 282) * (92 - 128)), 116)}
      <g clip-path="url(#c${u})">${surf}</g>${top}
      <path d="${INNER}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-dasharray="40 8 60 10" opacity=".45"/><path d="${GL} Z" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M72,290 C90,298 130,298 148,290" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="110" cy="96" rx="50" ry="5" fill="none" stroke="${INK}" stroke-width="2" opacity=".75"/>
      <path d="M72,116 C71,170 74,230 79,270" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"/><path d="M150,118 C151,134 151,148 150,160" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>
      ${lime}<g clip-path="url(#o${u})"><g clip-path="url(#l${u})"><rect x="120" y="96" width="70" height="40" fill="#E6F0EE" opacity=".62"/></g></g>
      <path d="M160,96 C160.2,106 160.4,116 160.5,125" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/><path d="M134,100.6 C145,100.2 154,99 160,96" fill="none" stroke="${INK}" stroke-width="2" opacity=".75"/></g>
      <path d="M0,0 H240 V${small ? 44 : 64} C170,${small ? 40 : 60} 80,${small ? 52 : 72} 0,${small ? 44 : 64} Z" fill="${BAND}"/>
      <text x="16" y="${small ? 31 : 50}" ${AB} font-size="${small ? 26 : 46}" fill="#fff">${n}</text>
      ${small ? `<text x="224" y="26" text-anchor="end" font-weight="800" font-size="10" letter-spacing="2.4" fill="#fff">${BFR[n] || ""}</text>
      <text x="18" y="350" ${AB} font-size="34" fill="${NUM}">${n}</text><text x="224" y="346" text-anchor="end" font-weight="800" font-size="9" letter-spacing="2" fill="${INK}" opacity=".55">MOJITO</text>` : ""}</svg>`;
  }

  // Atout Cola : une bouteille droite qui se remplit, 1 = vide, 14 = plein jusqu'au goulot (le niveau saute l'étiquette).
  function colaSVG(n, w) {
    const u = "kz" + (++uid), INK = "#1C1410", BG = "#F3F1F4", BAND = "#211C27", C3 = "#8A4A22", F = v => v.toFixed(1);
    const OUT = "M104,66 C104,96 104,118 100,134 C90,152 78,162 78,186 V296 C78,316 154,316 154,296 V186 C154,162 142,152 132,134 C128,118 128,96 128,66 Z";
    const INN = "M108,72 C108,100 108,120 104,138 C94,156 84,166 84,188 V294 C84,308 148,308 148,294 V188 C148,166 138,156 128,138 C124,120 124,100 124,72 Z";
    const nv = Math.min(n, 14), f = (nv - 1) / 13, R = seeded(nv * 7);
    let lvl = 304 - 170 * f; if (lvl < 258) lvl -= 52;
    let cola = "";
    if (nv > 1) {
      const h = lvl < 132 ? 8 : lvl < 188 ? 8 + (lvl - 132) / 56 * 24 : 32, fz = 3 + 3 * f, xs = [];
      for (let i = 0; i < 8; i++) xs.push(116 - h - 4 + i * (2 * h + 8) / 7);
      let top = `M${F(xs[0])},${F(lvl)}`; for (let i = 1; i < 8; i++) top += ` Q${F(xs[i] - (xs[1] - xs[0]) / 2)},${F(lvl - fz - R() * 3)} ${F(xs[i])},${F(lvl + R() * 2 - 1)}`;
      cola = `<rect x="60" y="${F(lvl)}" width="120" height="260" fill="url(#cl${u})"/><path d="${top} L${F(xs[7])},${F(lvl + fz + 1)} L${F(xs[0])},${F(lvl + fz + 1)} Z" fill="#E3C79E" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M94,${F(Math.max(lvl + 14, 196))} V290" stroke="${C3}" stroke-width="7" stroke-linecap="round" opacity="${304 - lvl > 40 ? .75 : 0}"/>`;
    }
    const small = w >= 70, AB = 'font-family="Archivo Black,Anton,Impact,sans-serif"';
    return `<svg class="wnumsvg" viewBox="0 0 240 360" aria-hidden="true" font-family="Plus Jakarta Sans,sans-serif"><defs><clipPath id="c${u}"><path d="${INN}"/></clipPath>
      <linearGradient id="gl${u}" x1="0" x2="1"><stop offset="0" stop-color="#C9D8D5"/><stop offset=".25" stop-color="#F5FAF9"/><stop offset=".65" stop-color="#DDE9E6"/><stop offset="1" stop-color="#AFC3BF"/></linearGradient>
      <linearGradient id="cl${u}" x1="0" x2="1"><stop offset="0" stop-color="#2A120A"/><stop offset=".35" stop-color="#5A2A14"/><stop offset=".7" stop-color="#3A1A0C"/><stop offset="1" stop-color="#1A0905"/></linearGradient></defs>
      <rect width="240" height="360" fill="${BG}"/><ellipse cx="118" cy="322" rx="56" ry="7" fill="#8A8290" opacity=".28"/>
      <path d="${OUT}" fill="url(#gl${u})"/><g clip-path="url(#c${u})"><path d="${INN}" fill="#F6FAF9"/>${cola}</g>
      <path d="${INN}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-dasharray="40 8 60 10" opacity=".4"/><path d="${OUT}" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M101,60 H131 C133,60 134,62 134,64 V70 C134,72 133,73 131,73 H101 C99,73 98,72 98,70 V64 C98,62 99,60 101,60 Z" fill="#E9EEED" stroke="${INK}" stroke-width="2.8"/>
      <path d="M78,206 H154 V256 H78 Z" fill="${BAND}" stroke="${INK}" stroke-width="2.6"/><path d="M78,212 H154 M78,250 H154" stroke="#fff" stroke-width="1.6" opacity=".7"/>
      <g transform="translate(84.2 215.4) scale(1.3)" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15,6 C10,1 1,6 2,14 C3,22 12,23 17,17"/><path d="M23,12 C19,12 18,19 22,20 C26,21 28,13 23,12 M27,16 C29,18 31,17 33,14"/><path d="M33,14 C36,10 38,3 35,2 C32,1 31,8 31,13 C31,18 33,21 37,19"/><path d="M44,13 C41,10 37,14 38,18 C39,21 43,19 44,15 M44,13 C44,17 44,20 48,19"/></g>
      <path d="M90,196 V202 M90,262 C88,276 89,288 92,296 M112,80 C112,100 112,116 108,132" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/><path d="M144,170 C147,178 148,186 148,194" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".8"/>
      <path d="M0,0 H240 V${small ? 44 : 64} C170,${small ? 40 : 60} 80,${small ? 52 : 72} 0,${small ? 44 : 64} Z" fill="${BAND}"/>
      <text x="16" y="${small ? 31 : 50}" ${AB} font-size="${small ? 26 : 46}" fill="#fff">${n}</text>
      ${small ? `<text x="224" y="26" text-anchor="end" font-weight="800" font-size="10" letter-spacing="2.4" fill="#fff">${BFR[n] || ""}</text>
      <text x="18" y="350" ${AB} font-size="34" fill="${BAND}">${n}</text><text x="224" y="346" text-anchor="end" font-weight="800" font-size="9" letter-spacing="2" fill="${INK}" opacity=".55">COLA · ATOUT</text>` : ""}</svg>`;
  }
  // 10 à 14 : les deux chiffres se chevauchent, leur croisement s'inverse.
  function cross(id, n, col) {
    const F = 'font-family="Archivo Black,Anton,Impact,sans-serif" font-size="300" text-anchor="middle"';
    const t1 = `x="110" y="250" ${F}`, t2 = `x="170" y="352" ${F}`;
    const zone = (base, ink) => `<text ${t1} fill="${ink}">${n[0]}</text><text ${t2} fill="${ink}">${n[1]}</text><g clip-path="url(#${id}d)"><text ${t2} fill="${base}">${n[1]}</text></g>`;
    return `<defs><clipPath id="${id}d"><text ${t1}>${n[0]}</text></clipPath></defs><g clip-path="url(#${id}o)">${zone(col, "#fff")}</g><g clip-path="url(#${id}w)">${zone("#fff", col)}</g>`;
  }
  // Cartes à portrait (Wajin King, Tigresse, pirates) : trait blanc dans la zone colorée, coloré dans la zone blanche.
  function portraitSVG(P, id, as) {
    // Deux sortes : un portrait au trait (P.d) ou une grosse forme pleine (P.shape), comme les chiffres.
    const g = P.shape ? c => `<g fill="${c}" stroke="${c}">${P.shape}</g>` : c => {
      const [tx, ty, sc] = P.tr, sw = i => ((i < P.main ? 1.5 : 1.1) / sc).toFixed(2);
      return `<g transform="translate(${tx} ${ty}) scale(${sc})" fill="none" stroke="${c}" stroke-linecap="round" stroke-linejoin="round">${P.d.map((d, i) => `<path d="${d}" stroke-width="${sw(i)}"/>`).join("")}</g>`;
    };
    const col = P.col, sub = as ? `JOUÉE EN ${as === "pirate" ? "PIRATE" : "FUITE"}` : P.sub;
    const tag = !P.tag ? "" : P.tagpos === "left" ? `<text x="16" y="28" font-size="10" font-weight="800" letter-spacing="2.5" fill="#fff">${P.tag}</text>` : `<text transform="translate(226 22) rotate(90)" font-size="10" font-weight="800" letter-spacing="2.5" fill="#fff">${P.tag}</text>`;
    const AB = 'font-family="Archivo Black,Anton,Impact,sans-serif" text-anchor="end"';
    const names = P.after
      ? `<text x="224" y="310" ${AB} font-size="${P.fs}" fill="${col}">${P.big}</text><text x="224" y="331" ${AB} font-size="17" fill="${col}">${P.after}</text>`
      : `${P.top ? `<text x="224" y="300" ${AB} font-size="17" fill="${col}">${P.top}</text>` : ""}<text x="224" y="334" ${AB} font-size="${P.fs}" fill="${col}">${P.big}</text>`;
    return `<svg class="wnumsvg" viewBox="0 0 240 360" aria-hidden="true" font-family="Plus Jakarta Sans,sans-serif"><defs><clipPath id="${id}o"><polygon points="0,0 240,0 240,150 0,238"/></clipPath><clipPath id="${id}w"><polygon points="0,238 240,150 240,${P.shape ? 280 : 276} 0,${P.shape ? 280 : 276}"/></clipPath></defs>
      <rect width="240" height="360" fill="#fff"/><polygon points="0,0 240,0 240,150 0,238" fill="${col}"/>
      <g clip-path="url(#${id}o)">${g("#fff")}</g><g clip-path="url(#${id}w)">${g(col)}</g>${tag}${names}
      <text x="224" y="349" text-anchor="end" font-size="7.5" font-weight="800" letter-spacing="1.4" fill="${col}" opacity=".75">${sub}</text></svg>`;
  }
  function cardHTML(id, o = {}) {
    const c = kindOf(id), w = o.w || 96;
    const PK = c.k === "pirate" ? c.power : c.k === "sirene" ? id : c.k, P = PK && window.WK_PORTRAITS && window.WK_PORTRAITS[PK];
    if (P) return `<div class="wcard wnum ${o.cls || ""}" style="--w:${w}px;--c:${P.col}" role="img" aria-label="${esc(cardName(id))}">${portraitSVG(P, "wk" + (++uid), c.k === "tigresse" && o.as)}</div>`;
    if (c.num) { const [col, , name] = SUITS[c.k], n = o.v || c.n;
      return `<div class="wcard wnum ${o.cls || ""}" style="--w:${w}px;--c:${col}" role="img" aria-label="${n} ${esc(name)}">${c.k === "j" ? beerSVG(n, w) : c.k === "p" ? wineSVG(n, w) : c.k === "v" ? mojitoSVG(n, w) : c.k === "n" ? colaSVG(n, w) : numSVG(n, col, w, name)}</div>`; }
    const [col, bg, name] = c.num ? SUITS[c.k] : SPEC[c.k];
    const label = c.num ? name : (c.k === "pirate" ? PIR[c.power] : c.k === "tigresse" && o.as ? `Tigresse · ${o.as === "pirate" ? "Pirate" : "Fuite"}` : name);
    const n = o.v || c.n;
    const corner = c.num ? `<span class="cn" style="color:${col}">${n}</span>` : icon(c.k, Math.round(w * .18), col);
    const mid = c.num ? `<span class="cbig" style="color:${col}">${n}</span>${icon(c.k, Math.round(w * .26), col)}` : icon(c.k, Math.round(w * .46), col);
    return `<div class="wcard ${o.cls || ""}" style="--w:${w}px;--c:${col};background:${bg}"><div class="ctop">${corner}</div><div class="cmid">${mid}</div><div class="cfoot" style="color:${col}">${esc(label)}</div></div>`;
  }
  const back = w => `<div class="wback" style="--w:${w}px"><span>WK</span></div>`;

  // ---------- Infobulles des cartes spéciales ----------
  const TIPS = {
    fuite: ["Perd toujours. Si tout le monde joue une Fuite, c'est le premier joueur qui gagne le pli.", "—", "Toutes les autres cartes", ""],
    pirate: ["Bat toutes les cartes numérotées, atout compris, et les Sirènes. Si plusieurs Pirates sont joués, le premier posé l'emporte.", "Chiffres · Sirènes · Fuites", "Wajin King", "+20 par Sirène capturée."],
    tigresse: ["Au moment de la poser, tu choisis : Pirate ou Fuite. Jouée en Pirate, elle n'a pas de pouvoir.", "En Pirate : chiffres, Sirènes", "En Pirate : Wajin King · En Fuite : tout", ""],
    king: ["Bat les Pirates et toutes les cartes numérotées.", "Chiffres · Pirates · Fuites", "Sirènes", "+30 par Pirate capturé."],
    sirene: ["Bat toutes les cartes numérotées, atout compris. Si plusieurs Sirènes sont jouées, la première posée l'emporte.", "Chiffres · Wajin King · Fuites", "Pirates · Tigresse (Pirate)", "+40 si elle capture le Wajin King. Si un Pirate, le Wajin King et une Sirène sont dans le même pli, c'est la Sirène qui gagne."],
    kraken: ["Le pli est détruit : personne ne le gagne. Celui qui l'aurait gagné commence le pli suivant.", "—", "—", "Si une Baleine ou une Raie a été posée avant lui, c'est elle qui compte."],
    baleine: ["Toutes les cartes spéciales deviennent des Fuites. Le plus gros chiffre gagne, quelle que soit sa couleur.", "Le plus gros chiffre", "—", "Sans aucun chiffre dans le pli, il est défaussé et tu commences le suivant."],
    raie: ["Toutes les cartes spéciales deviennent des Fuites. Le plus petit chiffre gagne, quelle que soit sa couleur.", "Le plus petit chiffre", "—", "Sans aucun chiffre dans le pli, il est défaussé et tu commences le suivant."],
    butin: ["Compte comme une Fuite. Tu t'allies avec le joueur qui remporte le pli.", "—", "Toutes les autres cartes", "Si vous réussissez tous les deux votre pari : +20 chacun."]
  };
  const POWERS = { nav: "Pouvoir : choisit qui commence le pli suivant.", bandit: "Pouvoir : pioche 2 cartes, puis en défausse 2.", parieur: "Pouvoir : mise 0, 10 ou 20 points sur son pari.", voyante: "Pouvoir : regarde les cartes non distribuées.", geant: "Pouvoir : en fin de manche, peut changer son pari de 1." };
  function tipHTML(id) {
    const c = kindOf(id);
    if (c.num) return c.k === "n" ? `<div class="wtip small-tip"><b>Cola · atout</b><p>Bat toutes les cartes numérotées des autres couleurs.</p></div>` : "";
    const t = TIPS[c.k]; if (!t) return "";
    const [col, bg] = SPEC[c.k];
    return `<div class="wtip" role="tooltip"><div class="th"><span class="ti" style="background:${bg};border-color:${col}">${icon(c.k, 22, col)}</span><b>${esc(cardName(id))}</b></div>
      <p>${t[0]}</p>${c.k === "pirate" ? `<p class="pw">${POWERS[c.power]}</p>` : ""}
      <div class="tg"><div class="win"><b>Gagne contre</b><br>${t[1]}</div><div class="lose"><b>Perd contre</b><br>${t[2]}</div></div>${t[3] ? `<p class="tb">${t[3]}</p>` : ""}</div>`;
  }

  // ---------- État local de l'interface ----------
  let bidSel = null, tig = null, banditSel = [], openRecap = null;

  // ---------- Salon ----------
  function lobby(s) {
    const g = s.game, onN = s.players.filter(p => p.on).length;
    const EXT = [["kraken", "Kraken", "Le pli est détruit"], ["baleine", "Baleine blanche", "Le plus gros chiffre gagne"], ["raie", "Raie", "Le plus petit chiffre gagne"], ["butin", "Butin (×2)", "Alliance : +20 chacun si les deux paris sont réussis"]];
    const asRow = s.isHost ? `<label class="wopt"><span class="wmini">${cardHTML("n1", { w: 34 })}</span><span class="grow"><b>Variante As</b><span class="small mut">Le 1 de chaque couleur vaut 1 ou 15, au choix au moment de le jouer</span></span><input type="checkbox" class="tgl" data-wkopt="as" ${s.wkOpt.as ? "checked" : ""}></label>`
      : `<div class="wopt"><span class="wmini">${cardHTML("n1", { w: 34 })}</span><span class="grow"><b>Variante As</b><span class="small mut">Le 1 vaut 1 ou 15 au choix</span></span><span class="badge">${s.wkOpt.as ? "Activée" : "Désactivée"}</span></div>`;
    const opts = EXT.map(([k, n, d]) => s.isHost
      ? `<label class="wopt"><span class="wmini">${cardHTML(k === "butin" ? "butin1" : k, { w: 34 })}</span><span class="grow"><b>${n}</b><span class="small mut">${d}</span></span><input type="checkbox" class="tgl" data-wkopt="${k}" ${s.wkOpt[k] ? "checked" : ""}></label>`
      : `<div class="wopt"><span class="wmini">${cardHTML(k === "butin" ? "butin1" : k, { w: 34 })}</span><span class="grow"><b>${n}</b><span class="small mut">${d}</span></span><span class="badge">${s.wkOpt[k] ? "Activée" : "Désactivée"}</span></div>`).join("");
    return ctx.lobbyTop(s, "Wajin King") +
      `<div class="opts"><b>Extensions</b><span class="small mut" style="margin-top:-6px">Les cartes de base et les pouvoirs des pirates sont toujours en jeu.</span>${opts}<b style="margin-top:6px">Variante</b>${asRow}</div>` +
      (s.isHost ? `<button class="btn" data-act="ostart" ${onN < 2 ? "disabled" : ""}>Lancer la partie</button>${onN < 2 ? '<p class="small mut">Il faut au moins 2 joueurs.</p>' : ""}` : `<p class="note">En attente que l'hôte lance la partie…</p>`);
  }

  // ---------- Table ----------
  const nameOf = (s, id) => (s.game.players.find(p => p.pid === id) || {}).name || "?";
  function scorePills(s) {
    const ps = [...s.game.players].sort((a, b) => b.score - a.score);
    return ps.map(p => {
      const rows = p.hist.map(h => `<tr><td>${h.round}</td><td>${h.bid}</td><td>${h.tricks}</td><td>${h.bonus ? (h.bonus > 0 ? "+" : "") + h.bonus : "—"}</td><td class="${h.pts >= 0 ? "pos" : "neg"}">${h.pts > 0 ? "+" : ""}${h.pts}</td></tr>`).join("");
      const cur = s.game.phase !== "end" && s.game.phase !== "roundEnd" ? `<tr class="mut"><td>${s.game.round}</td><td>${p.bid == null ? "?" : p.bid}</td><td>${p.tricks}</td><td colspan="2">en cours…</td></tr>` : "";
      return `<span class="spill ${openRecap === p.pid ? "open" : ""}" tabindex="0" data-act="recap" data-id="${esc(p.pid)}">${esc(p.pid === s.me ? "Toi" : p.name)} <b>${p.score}</b>
        <span class="recap"><span class="rh"><b>${esc(p.name)}</b><span>${p.score} pts</span></span><table><thead><tr><th>Manche</th><th>Pari</th><th>Plis</th><th>Bonus</th><th>Points</th></tr></thead><tbody>${rows || ""}${cur}</tbody></table></span></span>`;
    }).join("");
  }
  function seats(s) {
    const g = s.game;
    return g.players.map(p => {
      const turn = (g.phase === "play" && g.turn === p.pid) || (g.phase === "bid" && !p.hasBid) || (g.phase === "power" && g.pending && g.pending.pid === p.pid);
      const info = g.phase === "bid" ? (p.hasBid ? "a parié" : "parie…") : `Pari ${p.bid} · Plis ${p.tricks}`;
      return `<div class="seat ${turn ? "turn" : ""} ${p.on ? "" : "off"}"><div class="backs">${Array.from({ length: Math.min(p.cards, 6) }, () => back(30)).join("")}</div>
        <div class="who glass">${av(p.av, 38)}<span><b>${esc(p.pid === s.me ? "Toi" : p.name)}</b><small>${info}</small></span></div></div>`;
    }).join("");
  }
  function trickState(s, wideMode) {
    const g = s.game, MODE = { kraken: "Le Kraken a détruit le pli : personne ne le gagne.", baleine: "Pli défaussé : aucun chiffre pour la Baleine.", raie: "Pli défaussé : aucun chiffre pour la Raie." };
    let cards = g.trick, win = g.winning, msg = "";
    const leadName = { v: "Mojito", j: "Bière", p: "Vin", n: "Cola (atout)" };
    const reveal = g.phase === "reveal", done = g.phase === "power" || g.phase === "geant" || reveal ? g.trickNo : g.trickNo - 1, lkey = `${g.id}-${g.round}-${done}`;
    let pile = Math.max(0, done);
    if (!cards.length && g.lastTrick) {
      cards = g.lastTrick.cards; win = g.lastTrick.winner;
      if (reveal && !wideMode) pile = Math.max(0, done - 1);   // dernier pli : il reste sur la table jusqu'au tableau des scores
      else if (gathered.has(lkey)) cards = []; else { pile = Math.max(0, done - 1); flyKey = lkey; }
      msg = reveal || (g.phase === "geant" && done >= g.k) ? (g.lastTrick.destroyed ? (MODE[g.lastTrick.mode] || "Pli défaussé.") : `Dernier pli · ${win === s.me ? "tu le remportes" : esc(nameOf(s, win)) + " le remporte"}`) + (reveal ? " · scores dans un instant…" : "")
        : g.lastTrick.destroyed ? MODE[g.lastTrick.mode] || "Pli défaussé." : `Pli terminé · ${g.leader === s.me ? "tu commences le suivant" : esc(nameOf(s, g.leader)) + " commence le suivant"}`;
    } else if (g.phase === "play") msg = g.lead ? `Couleur demandée : ${leadName[g.lead]}` : (cards.length ? "Pas de couleur imposée" : `${g.turn === s.me ? "À toi de commencer le pli" : esc(nameOf(s, g.turn)) + " commence le pli"}`);
    return { cards, win, msg, pile };
  }
  function trickArea(s) {
    const g = s.game, { cards, win, msg, pile } = trickState(s, false);
    const slots = cards.map(e => `<div class="slot"><div class="hc tslot" tabindex="0" aria-label="${esc(cardName(e.c))}">${cardHTML(e.c, { w: 116, as: e.as, v: e.v })}${tipHTML(e.c)}</div><span class="tag ${e.pid === win ? "win" : ""}">${esc(e.pid === s.me ? "Toi" : nameOf(s, e.pid))}</span></div>`).join("");
    const waiting = g.phase === "play" && g.trick.length ? `<div class="slot"><div class="wempty">${esc(g.turn === s.me ? "À toi…" : nameOf(s, g.turn) + "…")}</div><span class="tag">&nbsp;</span></div>` : "";
    const pileHTML = `<div class="wkpile ${pile ? "" : "empty"}" id="wkpile" aria-label="Défausse : ${pile} pli${pile > 1 ? "s" : ""}"><div class="pstack">${Array.from({ length: Math.min(pile, 4) }, (_, i) => `<div style="transform:translate(${i * 2}px,${-i * 2}px) rotate(${(i % 2 ? 3 : -4) + i}deg)">${back(46)}</div>`).join("")}</div><small>Défausse${pile ? ` · ${pile}` : ""}</small></div>`;
    return `<div class="trick"><div class="tmsg">${msg}</div><div class="slots">${slots}${waiting}</div>${pileHTML}</div>`;
  }
  // ---------- Table en perspective (ordi) ----------
  // Comme Wajin Uno : un sol de table vu de biais, les adversaires en arc autour avec leur main en éventail (dos de cartes),
  // ma main en éventail en bas. Les cartes du pli sont posées en étoile au centre, chacune tournée vers le joueur qui l'a jouée ;
  // le pli remporté glisse ensuite d'un bloc jusqu'au gagnant.
  const wide = () => matchMedia("(min-width:821px)").matches;
  const LEADCOL = { v: "#2E8B57", j: "#E8A600", p: "#A3214A", n: "#211C27" }, GLOWCOL = { ...LEADCOL, n: "#8A6FB0" };
  // Place d'un joueur : moi en bas (90°), les autres répartis en arc de la gauche à la droite en passant par le haut, dans l'ordre du jeu.
  function phiOf(s, pid) {
    const ids = s.game.players.map(p => p.pid), n = ids.length, me = s.game.inGame ? ids.indexOf(s.me) : -1;
    if (pid === s.me && me >= 0) return 90;
    const k = me < 0 ? ids.indexOf(pid) : ((ids.indexOf(pid) - me) % n + n) % n - 1, m = me < 0 ? n : n - 1;
    return 150 + (k + .5) / m * 240;
  }
  const isTurn = (g, p) => (g.phase === "play" && g.turn === p.pid) || (g.phase === "bid" && !p.hasBid) || (g.phase === "power" && g.pending && g.pending.pid === p.pid) || (g.phase === "geant" && g.geant && g.geant.queue.includes(p.pid) && !g.geant.done.includes(p.pid));
  const wonStack = p => `<div class="wkpwon" data-won="${esc(p.pid)}">${Array.from({ length: Math.min(p.tricks, 6) }, (_, i) => `<i style="--j:${i}"></i>`).join("")}</div>`;
  const pInfo = (g, p) => g.phase === "bid" ? (p.hasBid ? "a parié" : "parie…") : `Pari <b class="wkpn">${p.bid}</b> · Plis <b class="wkpn">${p.tricks}</b>`;
  function seatP(s, p) {
    const g = s.game, many = g.players.length > 5, phi = phiOf(s, p.pid), a = phi * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
    const side = c < -.35 ? "l" : c > .35 ? "r" : "t";
    // Plus le joueur est loin (haut de la table), plus sa main est petite.
    const FW = Math.round(innerHeight * (many ? .062 : .078) * (1 + .28 * sn)), k = Math.min(p.cards, 10), mid = (k - 1) / 2, AV = Math.round(innerHeight * (many ? .056 : .066));
    const fan = Array.from({ length: k }, (_, i) => `<div class="wback" style="--w:${FW}px;--fi:${(i - mid).toFixed(2)};--fy:${(((i - mid) ** 2) * FW * .006).toFixed(1)}px"><span>WK</span></div>`).join("");
    return `<div class="wkpseat ${side} ${isTurn(g, p) ? "turn" : ""} ${p.on ? "" : "off"}" data-seat="${esc(p.pid)}" data-phi="${phi}" style="--fw:${FW}px">
      <div class="wkptag"><div class="wkpav" style="--av:${AV}px">${av(p.av, AV)}</div><div class="wkptagl"><b>${esc(p.name)}</b><span>${pInfo(g, p)}</span></div>${wonStack(p)}</div>
      <div class="wkpfanp"><div class="wkpfan" style="--ov:${(-FW * (k > 7 ? .74 : .66)).toFixed(1)}px">${fan}</div></div></div>`;
  }
  function floorSVG() {
    const facets = Array.from({ length: 16 }, (_, i) => { const a = i * 22.5 * Math.PI / 180, b = (i * 22.5 + 11.25) * Math.PI / 180; return `<path d="M0,0 L${(98 * Math.cos(a)).toFixed(1)},${(98 * Math.sin(a)).toFixed(1)} L${(98 * Math.cos(b)).toFixed(1)},${(98 * Math.sin(b)).toFixed(1)} Z"/>`; }).join("");
    return `<svg viewBox="-100 -100 200 200" aria-hidden="true"><defs>
      <radialGradient id="wkpglow"><stop offset="0" style="stop-color:var(--lc)" stop-opacity=".9"/><stop offset=".45" style="stop-color:var(--lc)" stop-opacity=".4"/><stop offset="1" style="stop-color:var(--lc)" stop-opacity="0"/></radialGradient>
      <radialGradient id="wkpglow2"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".5" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
      <circle r="99" fill="url(#wkpglow)" class="wkpfglow"/><circle r="62" fill="url(#wkpglow2)"/>
      <g fill="#fff" opacity=".07">${facets}</g>
      <circle r="96" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/><circle r="91" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".8" stroke-dasharray="2 3"/>
      <circle r="58" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1"/></svg>`;
  }
  // Taille des cartes du pli et rayon de l'étoile, calés sur la hauteur de l'écran.
  const starCW = () => Math.round(Math.max(60, Math.min(innerHeight * .125, 120)));
  // Disposition de l'étoile : on écarte les cartes jusqu'à ce qu'aucune n'en chevauche une autre (test des rectangles tournés),
  // puis on réduit le tout si l'étoile ne tient pas sur la table. Calculé pour toutes les places, pour rester stable pendant le pli.
  const starCache = {};
  function starLayout(phis) {
    const key = phis.join(",") + "|" + innerWidth + "x" + innerHeight;
    if (starCache[key]) return starCache[key];
    const rect = (x, y, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a), w = .5 + .025, h = .75 + .025; return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => [x + u * c - v * sn, y + u * sn + v * c]); };
    const sep = (A, B) => { for (const P of [A, B]) for (let i = 0; i < 4; i++) { const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % 4], nx = y1 - y2, ny = x2 - x1; const pa = A.map(([x, y]) => x * nx + y * ny), pb = B.map(([x, y]) => x * nx + y * ny); if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return true; } return false; };
    // Unité = largeur d'une carte ; les cartes sont droites face à l'écran, sur une ellipse plus large que haute (table vue de biais).
    // Pour chaque largeur d'ellipse, on cherche le plus petit écartement sans chevauchement, puis la plus grande carte qui tient :
    // on garde la largeur qui donne les plus grandes cartes (juste un petit espace entre elles).
    const availY = (innerHeight - 110) * .32, availX = innerWidth * .28;
    let best = null;
    for (let st = 1.2; st <= 2.81; st += .1) {
      let k = .5, R = [];
      for (; k < 6; k += .02) {
        R = phis.map(phi => { const a = phi * Math.PI / 180; return rect(Math.cos(a) * k * st, Math.sin(a) * k, phi - 90); });
        let ok = true; for (let i = 0; i < R.length && ok; i++) for (let j = i + 1; j < R.length; j++) if (!sep(R[i], R[j])) { ok = false; break; }
        if (ok) break;
      }
      const ext = R.flat(), hy = Math.max(...ext.map(p => Math.abs(p[1]))), hx = Math.max(...ext.map(p => Math.abs(p[0])));
      const cw = Math.min(innerHeight * .22, availY / hy, availX / hx);
      if (!best || cw > best.cw + .5) best = { cw, k, st };
    }
    const CW = Math.round(Math.max(48, best.cw));
    return (starCache[key] = { CW, kx: best.k * best.st * CW, ky: best.k * CW });
  }
  function starHTML(s) {
    const g = s.game, { cards, win } = trickState(s, true);
    const { CW, kx, ky } = starLayout(g.players.map(p => phiOf(s, p.pid)));
    const at = (pid, i, cls, inner, tip) => {
      const phi = phiOf(s, pid), a = phi * Math.PI / 180, x = Math.cos(a) * kx, y = Math.sin(a) * ky;
      return `<div class="wkpsc ${cls}" data-pid="${esc(pid)}" style="--x:${x.toFixed(1)}px;--y:${y.toFixed(1)}px;--r:${(phi - 90).toFixed(1)}deg;z-index:${i + 1}"><div class="wkprot">${inner}</div>${tip || ""}</div>`;
    };
    const out = cards.map((e, i) => at(e.pid, i, e.pid === win ? "win" : "", cardHTML(e.c, { w: CW, as: e.as, v: e.v }), tipHTML(e.c)));
    // Place vide à l'endroit du joueur qui doit jouer.
    if (g.phase === "play" && g.turn && (g.trick.length || !g.lastTrick)) out.push(at(g.turn, 20, "ghost", `<div class="wkpghost" style="--w:${CW}px"></div>`, `<span class="wkpgname">${esc(g.turn === s.me ? "À toi" : nameOf(s, g.turn))}</span>`));
    return `<div class="wkpstar" id="wkpstar" style="--cw:${CW}px">${out.join("")}</div>`;
  }
  let handOpen = false;
  function handP(s) {
    const g = s.game;
    if (!g.inGame) return "";
    const mine = g.phase === "play" && g.turn === s.me, bandit = g.phase === "power" && g.pending && g.pending.pid === s.me && g.pending.type === "bandit";
    const rank = c => { const k = kindOf(c); if (k.num) return "vjpn".indexOf(k.k) * 100 + k.n; return 1000 + Math.max(0, ["fuite", "pirate", "tigresse", "sirene", "king", "kraken", "baleine", "raie", "butin"].indexOf(k.k)) * 10; };
    const sorted = [...g.hand].sort((a, b) => rank(a) - rank(b)), n = sorted.length, mid = (n - 1) / 2;
    const CW = Math.round(Math.min(150, Math.max(88, innerHeight * .15)) * Math.min(1, Math.sqrt(10 / Math.max(1, n))));
    return `<div class="wkphand ${handOpen ? "open" : ""}" style="--cw:${CW}px;--kr:${Math.min(1, 5 / Math.max(1, mid)).toFixed(3)};--ka:${Math.min(1, (4 / Math.max(1, mid)) ** 2).toFixed(3)}">${sorted.map((c, i) => {
      const can = mine && g.playable.includes(c), sel = bandit && banditSel.includes(c), drawn = bandit && g.pending.drawn.includes(c), k = i - mid;
      const cls = [(mine && !can) ? "dim" : "", can ? "can" : "", sel ? "sel" : "", drawn ? "new" : ""].join(" ");
      return `<button style="--i:${k};--i2:${(k * k).toFixed(2)};z-index:${i + 1}" class="hc ${cls}" data-act="${bandit ? "wkdisc" : "wkplay"}" data-card="${esc(c)}" ${(mine && !can) ? 'aria-disabled="true"' : ""} aria-label="${esc(cardName(c))}">${cardHTML(c, { w: CW })}${tipHTML(c)}</button>`;
    }).join("")}</div>`;
  }
  function tableP(s, head) {
    const g = s.game, meP = g.players.find(p => p.pid === s.me), { msg } = trickState(s, true);
    const seats = g.players.filter(p => !(g.inGame && p.pid === s.me)).map(p => seatP(s, p)).join("");
    const lc = g.phase === "play" && g.lead ? GLOWCOL[g.lead] : "#FFD27A";
    const info = g.phase === "bid" ? "" : msg ? `<div class="wkpinfo glass">${g.lead && g.phase === "play" ? `<i style="background:${LEADCOL[g.lead]}"></i>` : ""}<span>${msg}</span></div>` : "";
    const center = g.phase === "bid" ? `<div class="wkpbid">${action(s)}</div>` : starHTML(s);
    const AV = Math.round(innerHeight * .085);
    const me = meP && g.inGame ? `<div class="wkpme ${isTurn(g, meP) ? "turn" : ""}"><div class="wkptag">${wonStack(meP)}<div class="wkptagl"><b>Toi</b><span>${pInfo(g, meP)}</span></div><div class="wkpav" style="--av:${AV}px">${av(meP.av, AV)}</div></div></div>` : "";
    return head + `<div class="wkt wkp" id="wkp" style="--lc:${lc}"><div class="wkpfloor" id="wkpfloor">${floorSVG()}</div>${info}${center}${seats}
      ${g.phase === "bid" ? "" : `<div class="actbar">${action(s)}</div>`}${me}${handP(s)}</div>`;
  }
  // Ordi : place les joueurs sur une ellipse qui épouse les bords de la table, et règle l'écart des cartes de la main.
  function fitP() {
    const T = document.getElementById("wkp"); if (!T) return;
    const W = T.clientWidth, H = T.clientHeight, cx = W / 2, cy = H * .47;
    T.style.setProperty("--cy", cy + "px");
    const F = document.getElementById("wkpfloor"); if (F) F.style.width = Math.min(W * .58, H * 1.3) + "px";
    T.querySelectorAll(".wkpseat").forEach(el => {
      const a = +el.dataset.phi * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
      const w = el.offsetWidth / 2 + 10, h = el.offsetHeight / 2 + 6;
      const x = cx + (W / 2 - w) * c, y = Math.min(h + (cy - h) * (1 + sn) - H * .03, H - h - 170);
      el.style.left = x + "px"; el.style.top = y + "px";
    });
    const Hd = T.querySelector(".wkphand");
    if (Hd) {
      const n = Hd.children.length, w = parseFloat(Hd.style.getPropertyValue("--cw")) || 100, WW = Hd.clientWidth;
      Hd.style.setProperty("--sc", Math.min(w * .42, WW * .4 / Math.max(1, n)).toFixed(1) + "px");
      Hd.style.setProperty("--so", Math.min(w * .82, (WW - 780 - w) / Math.max(1, n - 1)).toFixed(1) + "px");
    }
    // La barre d'action s'aligne sur le bord gauche de l'écran, comme dans Wajin Uno.
    let x = 0; for (let e = T; e; e = e.offsetParent) x += e.offsetLeft; T.style.setProperty("--unox", x + "px");
  }
  // La main s'ouvre en grand tant que la souris est sur ses cartes (zone fixe : pas d'ouverture-fermeture en boucle).
  document.addEventListener("mousemove", e => {
    const Hd = document.querySelector(".wkphand"); if (!Hd || !Hd.children.length) return;
    let l = 1e9, r = -1e9, t = 1e9;
    for (const c of Hd.children) { const b = c.getBoundingClientRect(); l = Math.min(l, b.left); r = Math.max(r, b.right); t = Math.min(t, b.top); }
    const inside = e.clientX > l - 24 && e.clientX < r + 24 && e.clientY > t - 16;
    if (inside !== handOpen) { handOpen = inside; Hd.classList.toggle("open", inside); }
  });
  function hand(s) {
    const g = s.game;
    if (!g.inGame) return `<p class="note">Tu regardes la partie.</p>`;
    const mine = g.phase === "play" && g.turn === s.me, bandit = g.phase === "power" && g.pending && g.pending.pid === s.me && g.pending.type === "bandit";
    // Main triée par catégorie : couleurs (mojito, bière, vin, cola) dans l'ordre, puis les cartes spéciales.
    const rank = c => { const k = kindOf(c); if (k.num) return "vjpn".indexOf(k.k) * 100 + k.n; return 1000 + Math.max(0, ["fuite", "pirate", "tigresse", "sirene", "king", "kraken", "baleine", "raie", "butin"].indexOf(k.k)) * 10; };
    const cat = c => { const k = kindOf(c); return k.num ? k.k : "spec"; };
    const sorted = [...g.hand].sort((a, b) => rank(a) - rank(b));
    return `<div class="hand">${sorted.map((c, i) => {
      const can = mine && g.playable.includes(c), sel = bandit && banditSel.includes(c), drawn = bandit && g.pending.drawn.includes(c);
      const cls = [(mine && !can) ? "dim" : "", can ? "can" : "", sel ? "sel" : "", drawn ? "new" : ""].join(" ");
      const gap = i > 0 && cat(sorted[i - 1]) !== cat(c) ? "catgap" : "";
      return `<button class="hc ${cls} ${gap}" data-act="${bandit ? "wkdisc" : "wkplay"}" data-card="${esc(c)}" ${(mine && !can) ? 'aria-disabled="true"' : ""} aria-label="${esc(cardName(c))}">${cardHTML(c, { w: 104 })}${tipHTML(c)}</button>`;
    }).join("")}</div>`;
  }
  function action(s) {
    const g = s.game, timer = ctx.timerHTML(), P = g.pending;
    if (g.phase === "bid") {
      if (!g.inGame) return `<div class="row">${timer}<b>Les joueurs parient…</b></div>`;
      if (g.myBid != null) return `<div class="row">${timer}<span><b>Ton pari : ${g.myBid}</b><br><span class="small mut">En attente des autres joueurs…</span></span></div>`;
      const sel = bidSel == null ? null : bidSel;
      return `<div class="bidbox"><div class="row" style="justify-content:space-between">${timer}<b class="big">Combien de plis vas-tu remporter ?</b></div>
        <div class="bids">${Array.from({ length: g.k + 1 }, (_, i) => `<button class="bidb ${sel === i ? "on" : ""}" data-act="wkbidsel" data-n="${i}">${i}</button>`).join("")}</div>
        <button class="btn" data-act="wkbid" ${sel == null ? "disabled" : ""}>Valider mon pari</button><span class="small mut">Les paris sont révélés en même temps.</span></div>`;
    }
    if (g.phase === "play") {
      if (tig && tig !== "tigresse") return `<div class="tigbox"><b>Ton As : il vaut combien ?</b><div class="row"><button class="tigb esc" data-act="wktig" data-as="1">Vaut 1</button><button class="tigb pir" data-act="wktig" data-as="15">Vaut 15</button><button class="linkbtn" data-act="wktigno">Annuler</button></div></div>`;
      if (tig) return `<div class="tigbox"><b>Jouer la Tigresse comme…</b><div class="row"><button class="tigb pir" data-act="wktig" data-as="pirate">${icon("pirate", 20, "#B4381A")} Pirate</button><button class="tigb esc" data-act="wktig" data-as="fuite">${icon("fuite", 20, "#5E5652")} Fuite</button><button class="linkbtn" data-act="wktigno">Annuler</button></div></div>`;
      return `<div class="row">${timer}<b>${g.turn === s.me ? "À toi de jouer : choisis une carte" : "Au tour de " + esc(nameOf(s, g.turn))}</b>${g.turn === s.me ? '<span class="small mut">Survole une carte spéciale pour voir son effet.</span>' : ""}</div>`;
    }
    if (g.phase === "power") {
      if (P.pid !== s.me) return `<div class="row">${timer}<b>${esc(nameOf(s, P.pid))} utilise le pouvoir ${{ nav: "de la Navigatrice", bandit: "du Bandit", parieur: "du Parieur", voyante: "de la Voyante" }[P.type]}…</b></div>`;
      if (P.type === "nav") return `<div class="stackc"><div class="row">${timer}<b>La Navigatrice : qui commence le prochain pli ?</b></div><div class="row">${g.players.map(p => `<button class="btn ghost" data-act="wknav" data-id="${esc(p.pid)}">${esc(p.pid === s.me ? "Moi" : p.name)}</button>`).join("")}</div></div>`;
      if (P.type === "bandit") return `<div class="stackc"><div class="row">${timer}<b>Le Bandit : tu as pioché ${P.k} carte${P.k > 1 ? "s" : ""} (marquées d'une étoile). Choisis-en ${P.k} à défausser dans ta main.</b></div><button class="btn" data-act="wkbandit" ${banditSel.length !== P.k ? "disabled" : ""}>Défausser (${banditSel.length}/${P.k})</button></div>`;
      if (P.type === "parieur") return `<div class="stackc"><div class="row">${timer}<b>Le Parieur : combien mises-tu sur ton pari ?</b></div><div class="row">${[0, 10, 20].map(b => `<button class="btn ghost" data-act="wkbet" data-n="${b}">${b} points</button>`).join("")}</div><span class="small mut">Gagnés si ton pari est réussi en fin de manche, perdus sinon.</span></div>`;
      if (P.type === "voyante") return `<div class="stackc"><div class="row">${timer}<b>La Voyante : voici les cartes non distribuées (${P.cards.length})</b></div><div class="mini">${P.cards.map(c => cardHTML(c, { w: 52 })).join("") || '<span class="mut">Aucune.</span>'}</div><button class="btn" data-act="wkseen">Continuer</button></div>`;
    }
    if (g.phase === "geant") {
      if (!g.geant.mine) return `<div class="row">${timer}<b>Le Géant ajuste son pari…</b></div>`;
      const b = g.myBid;
      return `<div class="stackc"><div class="row">${timer}<b>Le Géant : ton pari était ${b}. Tu peux le changer de 1.</b></div><div class="row">${[-1, 0, 1].map(d => `<button class="btn ${d ? "ghost" : ""}" data-act="wkgeant" data-n="${d}" ${b + d < 0 || b + d > g.k ? "disabled" : ""}>${d === 0 ? "Garder " + b : (d > 0 ? "+1 → " : "−1 → ") + (b + d)}</button>`).join("")}</div></div>`;
    }
    return "";
  }
  function roundEnd(s) {
    const g = s.game, R = g.roundRes, end = g.phase === "end";
    const rows = [...g.players].sort((a, b) => b.score - a.score).map((p, i) => {
      const r = R[p.pid] || {};
      const det = [r.bonus ? `bonus +${r.bonus}` : "", r.extra ? `mise ${r.extra > 0 ? "+" : ""}${r.extra}` : "", r.loot ? `butin +${r.loot}` : "", r.adj ? `Géant ${r.adj > 0 ? "+" : ""}${r.adj}` : ""].filter(Boolean).join(" · ");
      return `<tr class="${r.ok ? "ok" : "ko"}"><td>${end ? `<b>${i + 1}</b>` : ""}</td><td class="pn">${av(p.av, 30)}<b>${esc(p.pid === s.me ? "Toi" : p.name)}</b></td><td>${r.bid + (r.adj || 0)}</td><td>${r.tricks}</td><td class="${r.pts >= 0 ? "pos" : "neg"}"><b>${r.pts > 0 ? "+" : ""}${r.pts}</b>${det ? `<br><small>${det}</small>` : ""}</td><td><b>${p.score}</b></td></tr>`;
    }).join("");
    const top = end ? [...g.players].sort((a, b) => b.score - a.score)[0] : null;
    const btns = s.isHost ? (end ? `<button class="btn" data-act="ostart">Nouvelle partie</button><button class="btn ghost" data-act="olobby">Retour au salon</button>` : `<button class="btn" data-act="wknext">Manche suivante</button>`) : `<span class="mut">${end ? "En attente de l'hôte…" : "La manche suivante démarre bientôt…"}</span>`;
    return `<div class="rend pop"><h2>${end ? `${esc(top.pid === s.me ? "Tu gagnes" : top.name + " gagne")} la partie&nbsp;!` : `Fin de la manche ${g.round}`}</h2>
      <div class="scroll"><table class="rtable"><thead><tr><th></th><th>Joueur</th><th>Pari</th><th>Plis</th><th>Manche</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="row" style="margin-top:14px">${end ? "" : ctx.timerHTML()}${btns}</div></div>`;
  }
  function game(s) {
    const g = s.game;
    if (g.phase === "lobby") return lobby(s);
    const head = `<div class="wkhead"><div class="row"><span class="wkt-title">WAJIN KING</span><span class="badge">Manche ${g.round} / ${g.rounds}</span>${g.phase === "play" || g.phase === "power" || g.phase === "reveal" ? `<span class="badge">Pli ${g.trickNo} / ${g.k}</span>` : ""}<span class="badge">Partie ${esc(s.code)}</span></div><div class="row spills"><span class="small mut" style="font-weight:800;letter-spacing:2px">SCORES</span>${scorePills(s)}</div></div>`;
    if (g.phase === "roundEnd" || g.phase === "end") return head + roundEnd(s);
    if (wide()) return tableP(s, head);
    // Pendant les paris, la zone des paris prend la place du pli au centre de la table ; sinon la barre d'action est juste au-dessus de la main.
    const center = g.phase === "bid" ? `<div class="trick bidcenter">${action(s)}</div>` : trickArea(s) + `<div class="actbar">${action(s)}</div>`;
    return head + `<div class="wkt"><div class="seats">${seats(s)}</div>${center}<div class="mine"><div class="minehead"><b>Ta main</b>${g.inGame && g.phase !== "bid" ? `<span class="small mut">Ton pari : ${g.myBid} · tes plis : ${(g.players.find(p => p.pid === s.me) || {}).tricks}</span>` : ""}</div>${hand(s)}</div></div>`;
  }

  // ---------- Clics ----------
  function click(act, b) {
    const s = S(), g = s && s.game;
    if (act === "wkbidsel") { bidSel = +b.dataset.n; ctx.paint(); return true; }
    if (act === "wkbid") { if (bidSel != null) ctx.send("wk:bid", bidSel); return true; }
    if (act === "wkplay") {
      const c = b.dataset.card;
      if (!g || g.phase !== "play" || g.turn !== s.me || !g.playable.includes(c)) return true;
      if (c === "tigresse" || (g.opts.as && /^[vjpn]1$/.test(c))) { tig = c; ctx.paint(); return true; }
      ctx.send("wk:play", { card: c }); return true;
    }
    if (act === "wktig") { ctx.send("wk:play", { card: tig, as: b.dataset.as }); tig = null; return true; }
    if (act === "wktigno") { tig = null; ctx.paint(); return true; }
    if (act === "wknav") { ctx.send("wk:power", { leader: b.dataset.id }); return true; }
    if (act === "wkdisc") { const c = b.dataset.card, P = g.pending; if (banditSel.includes(c)) banditSel = banditSel.filter(x => x !== c); else if (banditSel.length < P.k) banditSel.push(c); ctx.paint(); return true; }
    if (act === "wkbandit") { ctx.send("wk:power", { discard: banditSel }); banditSel = []; return true; }
    if (act === "wkbet") { ctx.send("wk:power", { bet: +b.dataset.n }); return true; }
    if (act === "wkseen") { ctx.send("wk:power", {}); return true; }
    if (act === "wkgeant") { ctx.send("wk:geant", +b.dataset.n); return true; }
    if (act === "wknext") { ctx.send("wk:next"); return true; }
    if (act === "recap") { openRecap = openRecap === b.dataset.id ? null : b.dataset.id; ctx.paint(); return true; }
    return false;
  }
  // Nouvel état reçu du serveur : on remet à zéro les choix qui n'ont plus lieu d'être.
  function onState(s) {
    const g = s.game;
    if (!g || g.phase !== "bid" || g.myBid != null) bidSel = null;
    if (!g || g.phase !== "play" || g.turn !== s.me) tig = null;
    if (!g || g.phase !== "power" || !g.pending || g.pending.type !== "bandit") banditSel = [];
    if (g) maybeDuel(s);
  }

  // Duel spécial (Sirène / Pirate / Wajin King / Kraken) : courte animation chez tous les joueurs, puis les cartes vont à la défausse.
  const duelSeen = new Set(); let duelWait = null;
  function maybeDuel(s) {
    const g = s.game, lt = g.lastTrick, d = lt && lt.duel;
    if (!d || !window.WKDuel) return;
    const key = g.id + "-" + lt.n;
    if (duelSeen.has(key)) return;
    duelSeen.add(key);
    if (g.total - g.left > 2500) return;            // pli fini depuis un moment (reconnexion) : pas d'animation
    const who = pid => pid === s.me ? "Tu" : esc(nameOf(s, pid));
    const nm = e => e.c === "tigresse" ? "la Tigresse" : cardName(e.c);
    const many = d.lose && d.lose.length > 1;
    const title = {
      "sirene-roi": "La Sirène envoûte le Wajin King",
      "pirate-sirene": `${nm(d.win)} capture ${many ? "les Sirènes" : "la Sirène"}`,
      "roi-pirate": `Le Wajin King balaie ${many ? "les Pirates" : d.lose && nm(d.lose[0])}`,
      kraken: "Le Kraken engloutit le pli"
    }[d.type];
    const sub = d.type === "kraken"
      ? `Personne ne gagne ce pli · ${lt.leader === s.me ? "tu commences" : esc(nameOf(s, lt.leader)) + " commence"} le suivant`
      : `${who(d.win.pid)} remporte${d.win.pid === s.me ? "s" : ""} le pli · bonus +${d.pts}`;
    duelWait = new Promise(r => setTimeout(r, 450))
      .then(() => window.WKDuel.play({ ...d, cards: lt.cards, title: esc(title.toUpperCase()), sub, cardHTML }))
      .then(() => { duelWait = null; });
  }
  // Appui long sur une carte (téléphone) : affiche l'infobulle au lieu de jouer.
  let lpTimer = 0, lpFired = false;
  document.addEventListener("touchstart", e => {
    const hc = e.target.closest(".hc"); if (!hc) return;
    lpFired = false; clearTimeout(lpTimer);
    lpTimer = setTimeout(() => { lpFired = true; document.querySelectorAll(".hc.tipopen").forEach(x => x.classList.remove("tipopen")); hc.classList.add("tipopen"); }, 450);
  }, { passive: true });
  document.addEventListener("touchend", () => clearTimeout(lpTimer), { passive: true });
  document.addEventListener("touchmove", () => clearTimeout(lpTimer), { passive: true });
  document.addEventListener("click", e => {
    if (lpFired && e.target.closest(".hc")) { e.stopPropagation(); e.preventDefault(); lpFired = false; }
    else if (!e.target.closest(".hc")) document.querySelectorAll(".hc.tipopen").forEach(x => x.classList.remove("tipopen"));
  }, true);
  document.addEventListener("change", e => {
    const k = e.target.dataset && e.target.dataset.wkopt;
    if (k) ctx.send("wk:opt", { key: k, on: e.target.checked });
  });

  // Fin de pli : après un court instant, les cartes du pli rejoignent la défausse.
  const gathered = new Set(); let flyKey = null, flyDone = null;
  function after() {
    fitP();
    const k = flyKey; flyKey = null;
    if (!k || flyDone === k) return;
    flyDone = k;
    Promise.all([new Promise(r => setTimeout(r, 1500)), duelWait]).then(() => {
      if (document.getElementById("wkpstar")) return flyToWinner(k);
      const pileEl = document.getElementById("wkpile"), slots = document.querySelectorAll(".trick .slot");
      if (!pileEl || !slots.length) { gathered.add(k); ctx.paint(); return; }
      const pr = pileEl.getBoundingClientRect(), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let n = 0;
      slots.forEach((el, i) => {
        const r = el.getBoundingClientRect(), dx = pr.left + pr.width / 2 - (r.left + r.width / 2), dy = pr.top + pr.height / 2 - (r.top + r.height / 2);
        const a = el.animate(reduce ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(.4) rotate(${i % 2 ? 8 : -8}deg)`, opacity: .35 }], { duration: reduce ? 200 : 560, delay: i * 70, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" });
        n++; a.onfinish = () => { if (--n === 0 && !gathered.has(k)) { gathered.add(k); ctx.paint(); } };
      });
      setTimeout(() => { if (!gathered.has(k)) { gathered.add(k); ctx.paint(); } }, 1200);
    });
  }
  // Ordi : les cartes du pli se resserrent au centre puis glissent ensemble jusqu'au gagnant (sa pile de plis).
  // Pli détruit (Kraken, Baleine ou Raie sans chiffre) : les cartes s'enfoncent dans la table.
  function flyToWinner(k) {
    const done = () => { if (!gathered.has(k)) { gathered.add(k); ctx.paint(); } };
    const s = S(), lt = s && s.game && s.game.lastTrick, star = document.getElementById("wkpstar");
    const els = star ? [...star.querySelectorAll(".wkpsc:not(.ghost)")] : [];
    if (!lt || !els.length) return done();
    const sr = star.getBoundingClientRect(), gx = sr.left + sr.width / 2, gy = sr.top + sr.height / 2;
    const tEl = !lt.destroyed && document.querySelector(`[data-won="${CSS.escape(lt.winner)}"]`), tr = tEl && tEl.getBoundingClientRect();
    const tx = tr ? tr.left + tr.width / 2 : gx, ty = tr ? tr.top + tr.height / 2 : gy;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, CW = parseFloat(star.style.getPropertyValue("--cw")) || starCW(), endS = tr ? Math.max(.16, 26 / CW) : .2;
    let n = els.length;
    els.forEach((el, i) => {
      const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, rot = el.style.getPropertyValue("--r") || "0deg";
      const c = document.createElement("div");
      c.className = "wkpfly"; c.innerHTML = el.querySelector(".wkprot").innerHTML;
      c.style.left = cx + "px"; c.style.top = cy + "px";
      document.body.appendChild(c); el.style.visibility = "hidden";
      gathered.add(k);   // les vraies cartes quittent la table : seules leurs copies volent
      const j = (i - (els.length - 1) / 2) * 4, base = "translate(-50%,-50%)";
      const kf = reduce ? [{ opacity: 1 }, { opacity: 0 }] : [
        { transform: `${base} rotate(${rot})` },
        { transform: `${base} translate(${gx - cx + j}px,${gy - cy - i * 2}px) rotate(${j * 1.5}deg) scale(.92)`, offset: .38 },
        { transform: `${base} translate(${gx - cx + j}px,${gy - cy - i * 2}px) rotate(${j * 1.5}deg) scale(.92)`, offset: .5 },
        { transform: `${base} translate(${tx - cx}px,${ty - cy}px) rotate(${tr ? j * 2 : 40}deg) scale(${endS})`, opacity: 1, offset: .92 },
        { transform: `${base} translate(${tx - cx}px,${ty - cy}px) rotate(${tr ? j * 2 : 40}deg) scale(${endS})`, opacity: 0 }];
      const a = c.animate(kf, { duration: reduce ? 250 : 1250, delay: reduce ? 0 : i * 45, easing: "cubic-bezier(.55,0,.25,1)", fill: "forwards" });
      a.onfinish = () => {
        c.remove();
        if (--n === 0) {
          const w = document.querySelector(`[data-won="${CSS.escape(lt.winner || "")}"]`), tag = w && w.closest(".wkptag");
          if (tag && !reduce) tag.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)", filter: "drop-shadow(0 0 14px #FFD682)" }, { transform: "scale(1)" }], { duration: 520, easing: "ease-out" });
          ctx.paint();
        }
      };
    });
    setTimeout(() => { document.querySelectorAll(".wkpfly").forEach(e => e.remove()); ctx.paint(); }, 2600);
  }
  return { game, click, onState, cardHTML, after };
};
