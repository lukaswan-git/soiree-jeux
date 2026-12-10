// Interface de Wajin Uno : table, pioche et défausse, main, choix de couleur, annonce « Uno » et scores.
// Les règles sont appliquées par le serveur (server/games/uno.js) ; ici, on affiche et on envoie les choix.
window.UnoUI = ctx => {
  const { esc, av } = ctx;
  const S = () => ctx.state();

  // ---------- Les cartes ----------
  const COL = { r: ["#E5484D", "Rouge"], y: ["#F0B000", "Jaune"], g: ["#1FA36A", "Vert"], b: ["#2F6FE0", "Bleu"], w: ["#1F1B24", "Joker"] };
  const NAME = { skip: "Passe", rev: "Inversion", d2: "+2", wild: "Joker", d4: "+4", rd4: "+4", d6: "+6", d10: "+10", shield: "Shield" };
  const info = id => { const [c, v, k] = String(id).split("-"); return { c, v, whirl: !!k && k.endsWith("s"), swap: !!k && k.includes("x") }; };
  // Tourbillon (version Wizz) : spirale dessinée dans un rond blanc.
  const whirlIcon = (x, y, r, col) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#fff" stroke="${col}" stroke-width="${r * .14}"/><path d="M0,0 C${r * .3},${-r * .25} ${r * .35},${r * .3} 0,${r * .32} C${-r * .55},${r * .35} ${-r * .55},${-r * .45} 0,${-r * .5} C${r * .7},${-r * .55} ${r * .75},${r * .55} ${r * .05},${r * .68}" fill="none" stroke="${col}" stroke-width="${r * .16}" stroke-linecap="round"/></g>`;
  // 7 échange : deux flèches opposées dans un rond blanc, en haut à droite.
  const swapIcon = (x, y, r, col) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#fff" stroke="${col}" stroke-width="${r * .14}"/><g fill="none" stroke="${col}" stroke-width="${r * .15}" stroke-linecap="round" stroke-linejoin="round"><path d="M${-r * .55},${-r * .2} L${r * .5},${-r * .2} M${r * .2},${-r * .5} L${r * .52},${-r * .2} L${r * .2},${r * .08}"/><path d="M${r * .55},${r * .28} L${-r * .5},${r * .28} M${-r * .2},${-r * .02} L${-r * .52},${r * .28} L${-r * .2},${r * .58}"/></g></g>`;
  const cardName = id => { const { c, v, whirl, swap } = info(id); return c === "w" ? (v === "wild" ? "Joker" : "Joker " + NAME[v]) : `${/^\d$/.test(v) ? v : NAME[v]}${swap ? " échange" : ""} ${COL[c][1].toLowerCase()}${whirl ? " à tourbillon" : ""}`; };
  let uid = 0;
  // Grand symbole de la carte (chiffre, +2, passe, inversion), dessiné en deux tons comme les cartes de Wajin King.
  function sym(v, fill) {
    const F = 'font-family="Archivo Black,Anton,Impact,sans-serif" text-anchor="middle"';
    if (/^\d$/.test(v)) return `<text x="128" y="318" font-size="300" ${F} fill="${fill}">${v}</text>`;
    if (v === "d2") return `<text x="122" y="268" font-size="150" letter-spacing="-8" ${F} fill="${fill}">+2</text>`;
    if (v === "skip") return `<g fill="none" stroke="${fill}" stroke-width="30"><circle cx="120" cy="196" r="70"/><path d="M71,147 L169,245" stroke-linecap="round"/></g>`;
    if (v === "rev") return `<g fill="none" stroke="${fill}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"><path d="M64,176 C70,128 112,108 152,120 L178,130"/><path d="M160,100 L182,132 L146,148"/><path d="M176,216 C170,264 128,284 88,272 L62,262"/><path d="M80,292 L58,260 L94,244"/></g>`;
    return "";
  }
  // Joker : quatre quarts de disque aux couleurs du jeu, en rosace.
  const rosace = (cx, cy, r) => {
    const q = [["r", -90, 0], ["b", 0, 90], ["g", 90, 180], ["y", 180, 270]];
    const pt = a => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
    return q.map(([c, a, b]) => { const [x1, y1] = pt(a), [x2, y2] = pt(b); return `<path d="M${cx},${cy} L${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 0 1 ${x2.toFixed(1)},${y2.toFixed(1)} Z" fill="${COL[c][0]}"/>`; }).join("") + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#fff" stroke-width="6"/>`;
  };
  function cardSVG(id, w, chosen) {
    const { c, v, whirl, swap } = info(id), k = "un" + (++uid), small = w >= 60;
    const lbl = /^\d$/.test(v) ? v : v === "skip" ? "⊘" : v === "rev" ? "⇄" : NAME[v] && v !== "wild" ? NAME[v] : "★";
    const corner = v === "shield" ? `<path transform="translate(${small ? 14 : 12} ${small ? 14 : 10}) scale(${small ? .3 : .45}) translate(-56 -92)" d="M120,92 L184,116 C184,190 160,232 120,254 C80,232 56,190 56,116 Z" fill="#fff"/>` : `<text x="18" y="${small ? 44 : 60}" font-size="${small ? 34 : 54}" fill="#fff" font-family="Archivo Black,Anton,Impact,sans-serif">${lbl}</text>`;
    if (c === "w") {
      const ring = chosen ? `<rect x="6" y="6" width="228" height="348" rx="22" fill="none" stroke="${COL[chosen][0]}" stroke-width="12"/>` : "";
      // Shield : un bouclier aux quatre couleurs du jeu.
      const big = v === "wild" ? rosace(120, 186, 88) : v === "shield" ? `<defs><clipPath id="${k}s"><path d="M120,92 L184,116 C184,190 160,232 120,254 C80,232 56,190 56,116 Z"/></clipPath></defs><g clip-path="url(#${k}s)">${rosace(120, 172, 110).replace(/<circle[^>]*\/>$/, "")}</g><path d="M120,92 L184,116 C184,190 160,232 120,254 C80,232 56,190 56,116 Z" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round"/><path d="M120,112 L120,236 M76,160 L164,160" stroke="#fff" stroke-width="6" opacity=".55"/><text x="120" y="312" font-size="50" text-anchor="middle" fill="#fff" font-family="Archivo Black,Anton,Impact,sans-serif">SHIELD</text>` : v === "rd4" ? `${rosace(120, 168, 62)}<g fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"><path d="M48,150 A76,76 0 0 1 176,104"/><path d="M160,86 L180,106 L154,116"/><path d="M192,186 A76,76 0 0 1 64,232"/><path d="M80,250 L60,230 L86,220"/></g><text x="120" y="324" font-size="92" text-anchor="middle" fill="#fff" font-family="Archivo Black,Anton,Impact,sans-serif">+4</text>` : `${rosace(120, 176, 74)}<text x="120" y="318" font-size="${v === "d10" ? 84 : 96}" text-anchor="middle" fill="#fff" font-family="Archivo Black,Anton,Impact,sans-serif">${NAME[v]}</text>`;
      return `<svg class="unsvg" viewBox="0 0 240 360" aria-hidden="true"><rect width="240" height="360" fill="${COL.w[0]}"/>${big}${small ? corner : ""}
        ${small ? `<text x="224" y="344" text-anchor="end" font-size="13" font-weight="800" letter-spacing="2.4" fill="#fff" opacity=".8" font-family="Plus Jakarta Sans,sans-serif">${v === "wild" ? "JOKER" : v === "rd4" ? "SENS +4" : "JOKER " + NAME[v]}</text>` : ""}${ring}</svg>`;
    }
    const col = COL[c][0], yl = 236, yr = 150;
    return `<svg class="unsvg" viewBox="0 0 240 360" aria-hidden="true"><defs><clipPath id="${k}o"><polygon points="0,0 240,0 240,${yr} 0,${yl}"/></clipPath><clipPath id="${k}w"><polygon points="0,${yl} 240,${yr} 240,360 0,360"/></clipPath></defs>
      <rect width="240" height="360" fill="#fff"/><polygon points="0,0 240,0 240,${yr} 0,${yl}" fill="${col}"/>
      <g clip-path="url(#${k}o)">${sym(v, "#fff")}</g><g clip-path="url(#${k}w)">${sym(v, col)}</g>${small ? corner : ""}${whirl ? whirlIcon(200, 44, 26, col) : ""}${swap ? swapIcon(whirl ? 200 : 200, whirl ? 104 : 44, 26, col) : ""}
      ${small ? `<text x="224" y="344" text-anchor="end" font-size="13" font-weight="800" letter-spacing="2.4" fill="${col}" font-family="Plus Jakarta Sans,sans-serif">${(/^\d$/.test(v) ? (swap ? "Échange · " : "") + COL[c][1] : NAME[v] + " · " + COL[c][1]).toUpperCase()}</text>` : ""}</svg>`;
  }
  const cardHTML = (id, o = {}) => `<div class="uncard ${o.cls || ""}" style="--w:${o.w || 96}px" role="img" aria-label="${esc(cardName(id))}">${cardSVG(id, o.w || 96, o.chosen)}</div>`;
  const back = (w, st = "") => `<div class="uncard unback" ${st ? "data-f " : ""}style="--w:${w}px${st}" aria-hidden="true"><svg class="unsvg" viewBox="0 0 240 360"><rect width="240" height="360" fill="#1F1B24"/><rect x="16" y="16" width="208" height="328" rx="18" fill="none" stroke="#F0B000" stroke-width="5" opacity=".9"/>
    <g transform="rotate(-28 120 180)"><text x="120" y="168" text-anchor="middle" font-size="44" fill="#fff" font-family="Archivo Black,Anton,Impact,sans-serif">WAJIN</text><text x="120" y="232" text-anchor="middle" font-size="68" fill="#F0B000" font-family="Archivo Black,Anton,Impact,sans-serif">UNO</text></g></svg></div>`;

  // ---------- État local ----------
  let keepSel = []; // cartes choisies à garder (case « tout poser sauf 2 »)
  let peekSeen = null, peekT = 0; // jeu regardé (case de la roue) : fenêtre fermée par le joueur ou à la fin du temps
  let pick = null; // carte en attente d'un choix : { card, need: "color" | "target" }
  // Main en éventail (ordi) : elle s'ouvre quand la souris touche une carte et reste ouverte tant que la souris
  // est dans la zone de la main. Gardé ici pour que la mise à jour de l'écran ne la referme pas.
  let handOpen = false, handT = 0, wasMine = false;
  // Carte choisie (levée) : celle que la souris survole, ou celle choisie avec la molette. Un clic sur la main joue celle-ci.
  let selCard = null, lastXY = "";
  const handEl = () => document.querySelector(".unot .unhand");
  function setSel(c) {
    selCard = c;
    const H = handEl(); if (!H) return;
    H.querySelectorAll(".hc").forEach(b => b.classList.toggle("cur", b.dataset.card === c));
  }
  const setOpen = on => { clearTimeout(handT); if (!on) setSel(null); if (handOpen === on) return; handOpen = on; const H = handEl(); if (H) H.classList.toggle("open", on); };
  // La carte suit la souris seulement quand la souris bouge vraiment (pas quand une carte se lève sous elle).
  document.addEventListener("mousemove", e => {
    const k = e.clientX + "," + e.clientY; if (k === lastXY) return; lastXY = k;
    const b = e.target.closest && e.target.closest(".unot .unhand .hc");
    if (b && b.dataset.card !== selCard) setSel(b.dataset.card);
  });
  // Molette sur la main : la carte choisie passe à la voisine (vers le bas = vers la droite).
  document.addEventListener("wheel", e => {
    const H = e.target.closest && e.target.closest(".unot .unhand"); if (!H || narrow()) return;
    e.preventDefault();
    const cards = [...H.querySelectorAll(".hc")].map(b => b.dataset.card); if (!cards.length) return;
    setOpen(true);
    const d = (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) > 0 ? 1 : -1, i = cards.indexOf(selCard);
    setSel(cards[i < 0 ? (d > 0 ? 0 : cards.length - 1) : Math.max(0, Math.min(cards.length - 1, i + d))]);
  }, { passive: false });
  document.addEventListener("mouseover", e => {
    const t = e.target.closest ? e.target : null; if (!t) return;
    if (t.closest(".unot .unhand .hc")) { if (!selCard) setSel(t.closest(".hc").dataset.card); return setOpen(true); }
    if (t.closest(".unot .unhand")) { clearTimeout(handT); return; }
    if (handOpen && !wasMine) { clearTimeout(handT); handT = setTimeout(() => setOpen(false), 120); }
  });
  document.documentElement.addEventListener("mouseleave", () => { if (handOpen && !wasMine) setOpen(false); });

  // ---------- Salon ----------
  const OPTS = [["stack", "Cumul des +2 et +4", "On peut renvoyer un +2 sur un +2, et un +4 sur un +2 ou un +4 : le suivant pioche le total."],
    ["challenge", "Contester un +4", "Si le +4 était un bluff (le poseur avait la couleur), c'est lui qui pioche 4. Sinon, le contestataire pioche 6."],
    ["sevenZero", "Règle du 0", "Un 0 fait tourner toutes les mains. (Le 7 échange, toujours dans le paquet, fait échanger ta main avec le joueur de ton choix.)"],
    ["drawUntil", "Pioche jusqu'à jouer", "Quand tu ne peux pas jouer, tu pioches jusqu'à tomber sur une carte jouable."],
    ["show", "Version Show : +6 et +10", "Ajoute 4 jokers +6, 2 jokers +10 et un +2 de plus par couleur. Un +10 posé sur des + cumulés les annule : le suivant pioche 10 cartes seulement. Règle de pitié : à 25 cartes, tu es éliminé de la manche."],
    ["wizz", "Version Wizz : tourbillons et roue", "16 cartes numérotées au hasard portent un tourbillon : le joueur suivant doit tourner la roue (malus ou bonus) avant de jouer. Règle de pitié : à 30 cartes, tu es éliminé de la manche."]];
  function lobby(s) {
    const onN = s.players.filter(p => p.on).length;
    const rows = OPTS.map(([k, n, d]) => s.isHost
      ? `<label class="wopt"><span class="grow"><b>${n}</b><span class="small mut">${d}</span></span><input type="checkbox" class="tgl" data-unopt="${k}" ${s.unoOpt[k] ? "checked" : ""}></label>`
      : `<div class="wopt"><span class="grow"><b>${n}</b><span class="small mut">${d}</span></span><span class="badge">${s.unoOpt[k] ? "Activée" : "Désactivée"}</span></div>`).join("");
    return ctx.lobbyTop(s, "Wajin Uno") +
      `<div class="opts"><b>Règles maison</b><span class="small mut" style="margin-top:-6px">${s.isHost ? "Coche les règles à utiliser pour cette partie." : "Choisies par l'hôte."} 7 manches, le total de points le plus haut gagne.</span>${rows}</div>` +
      (s.isHost ? `<button class="btn" data-act="ostart" ${onN < 2 ? "disabled" : ""}>Lancer la partie</button>${onN < 2 ? '<p class="small mut">Il faut au moins 2 joueurs.</p>' : ""}` : `<p class="note">En attente que l'hôte lance la partie…</p>`);
  }

  // ---------- Table ----------
  const nameOf = (s, id) => id === s.me ? "Toi" : ((s.game.players.find(p => p.pid === id) || {}).name || "?");
  function scorePills(s) {
    return [...s.game.players].sort((a, b) => b.score - a.score).map(p => `<span class="spill">${esc(p.pid === s.me ? "Toi" : p.name)} <b>${p.score}</b></span>`).join("");
  }
  // ---------- Table : la roulette au centre, les joueurs autour ----------
  // La roue a une case par joueur, placée en face de lui. La flèche du centre tourne jusqu'à la case
  // du joueur qui doit jouer, dans le sens du jeu. Le disque central prend la couleur demandée.
  const narrow = () => matchMedia("(max-width:820px)").matches;
  // Tailles calées sur la hauteur de l'écran : tout grandit sur un grand écran.
  // Place laissée au joueur du haut, au-dessus de la roue (ordi).
  const topLim = () => Math.round(SZ().fan * 1.78 * .72);
  const SZ = () => { const h = innerHeight; return { fan: Math.round(Math.min(108, Math.max(52, h * .1))), hand: Math.round(Math.min(150, Math.max(88, h * .15))) }; };
  const seatOf = () => narrow() ? { rx: .4, ry: .47 } : { rx: .43, ry: .44 };
  const WC = ["#E5484D", "#2F6FE0", "#F0B000", "#1FA36A"];
  // Rotation d'une carte de la défausse : les cartes s'empilent en tournant, en boucle.
  const pileRot = n => Math.round(30 * Math.sin(n * 1.3));
  function seatAngle(s, pid) {
    const g = s.game, ids = g.players.map(p => p.pid), n = ids.length;
    const me = ids.includes(s.me) ? ids.indexOf(s.me) : 0;
    const k = ((ids.indexOf(pid) - me) % n + n) % n;
    return 90 + k * 360 / n; // 90° = en bas, puis on tourne dans le sens horaire de l'écran
  }
  const pt = (r, a) => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)];
  // Version Wizz : la première case des effets est en haut, les autres suivent dans le sens horaire.
  const FX0 = -90;
  let duelT = 0; const resEnd = {};
  let fxOn = null, fxLock = 0, spinEnd = 0; // spinEnd : fin du tour de roue (les fenêtres de la case tirée attendent l'arrêt)
  function fxIcon(k, x, y, sc = 1) {
    const T = (t, fs) => `<text x="${x.toFixed(1)}" y="${(y + .5).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="${fs * sc}" fill="#fff" font-family="Archivo Black,Anton,Impact,sans-serif" pointer-events="none">${t}</text>`;
    const g = inner => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sc})" pointer-events="none">${inner}</g>`;
    if (k === "d2") return T("+2", 9);
    if (k === "d6") return T("+6", 9);
    if (k === "d10") return T("+10", 7.5);
    if (k === "race") return `<g pointer-events="none" font-family="Archivo Black,Anton,Impact,sans-serif" text-anchor="middle" fill="#fff"><text x="${x.toFixed(1)}" y="${(y - 1.6 * sc).toFixed(1)}" font-size="${5.4 * sc}">UNO</text><text x="${x.toFixed(1)}" y="${(y + 4.4 * sc).toFixed(1)}" font-size="${5.4 * sc}">WIZZ</text></g>`;
    // Pioche jusqu'à une couleur : une carte de cette couleur avec un point d'interrogation.
    if (k === "untilb" || k === "untilr") return g(`<rect x="-4.6" y="-6.4" width="9.2" height="12.8" rx="1.8" fill="${k === "untilb" ? "#2F6FE0" : "#E5484D"}" stroke="#fff" stroke-width="1.3"/>`) + T("?", 7);
    // Pose tout sauf 2 : deux cartes gardées et une flèche vers le bas.
    if (k === "dump2") return g(`<rect x="-6" y="-5.5" width="6.4" height="9" rx="1.2" fill="#fff" transform="rotate(-12 -3 -1)"/><rect x="-0.4" y="-5.5" width="6.4" height="9" rx="1.2" fill="#fff" transform="rotate(12 3 -1)"/>`) + T("2", 6.2).replace('fill="#fff"', 'fill="#211C27"');
    // Même chiffre : trois cartes « 7 ».
    if (k === "same") return g(`${[-4.2, 0, 4.2].map((x, i) => `<g transform="translate(${x} ${i === 1 ? -1 : 0.5}) rotate(${(i - 1) * 12})"><rect x="-2.9" y="-4.2" width="5.8" height="8.4" rx="1" fill="#fff"/><text y="2.4" text-anchor="middle" font-size="6" fill="#211C27" font-family="Archivo Black,Anton,Impact,sans-serif">7</text></g>`).join("")}`);
    // Regarder un jeu : un œil.
    if (k === "peek") return g(`<path d="M-6.5,0 C-3.5,-5 3.5,-5 6.5,0 C3.5,5 -3.5,5 -6.5,0 Z" fill="#fff"/><circle r="2.6" fill="#211C27"/><circle cx=".9" cy="-.9" r=".8" fill="#fff"/>`);
    // Toutes les mains tournent : trois flèches en rond.
    if (k === "rot") return g(`<g fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round">${[0, 120, 240].map(a => `<path transform="rotate(${a})" d="M-4.6,-2.2 A5,5 0 0 1 2.2,-4.6"/><path transform="rotate(${a})" d="M0.6,-6.2 L2.4,-4.6 L0.4,-3"/>`).join("")}</g>`);
    if (k === "d4") return T("+4", 9);
    if (k === "skip") return g(`<circle r="5.4" fill="none" stroke="#fff" stroke-width="2"/><path d="M-3.8,-3.8 L3.8,3.8" stroke="#fff" stroke-width="2"/>`);
    if (k === "rev") return g(`<path d="M-5,-1.5 C-4,-5 2,-6 4.5,-2.5 M2,-4 L4.8,-2.2 L5.6,-5.4 M5,1.5 C4,5 -2,6 -4.5,2.5 M-2,4 L-4.8,2.2 L-5.6,5.4" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`);
    if (k === "color") return g(`<path d="M0,0 L0,-6 A6,6 0 0 1 6,0 Z" fill="#E5484D"/><path d="M0,0 L6,0 A6,6 0 0 1 0,6 Z" fill="#2F6FE0"/><path d="M0,0 L0,6 A6,6 0 0 1 -6,0 Z" fill="#1FA36A"/><path d="M0,0 L-6,0 A6,6 0 0 1 0,-6 Z" fill="#F0B000"/><circle r="6" fill="none" stroke="#fff" stroke-width="1.4"/>`);
    return g(`<path d="M0,-6 L1.8,-1.9 L6,-1.9 L2.6,0.8 L3.8,5 L0,2.5 L-3.8,5 L-2.6,0.8 L-6,-1.9 L-1.8,-1.9 Z" fill="#FFD44D" stroke="#fff" stroke-width=".8" stroke-linejoin="round"/>`);
  }
  function wedge(a0, a1, r0, r1) {
    const [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0), big = a1 - a0 > 180 ? 1 : 0, f = v => v.toFixed(2);
    return `M${f(x0)},${f(y0)} A${r1},${r1} 0 ${big} 1 ${f(x1)},${f(y1)} L${f(x2)},${f(y2)} A${r0},${r0} 0 ${big} 0 ${f(x3)},${f(y3)} Z`;
  }
  // Néon : l'angle ne fait que croître dans le sens du jeu, pour que la lueur glisse toujours vers le joueur suivant.
  let neonA = null, neonKey = "";
  function neonAngle(s) {
    const g = s.game, t = seatAngle(s, g.turn) + 90, k = g.id + ":" + g.round;
    if (neonA == null || neonKey !== k) { neonA = t; neonKey = k; return neonA; }
    let d = ((t - neonA) % 360 + 360) % 360; if (g.dir < 0 && d) d -= 360;
    if (d > 180 && g.dir > 0 && g.players.length === 2) d -= 360;
    neonA += d; return neonA;
  }
  function table(s) {
    const g = s.game, n = g.players.length, mine = g.turn === s.me && g.phase === "play", canDraw = mine && !g.drawn, sp = 360 / n;
    // Les cases de la roue, une par joueur. Version Wizz : les joueurs passent sur une bande extérieure fine,
    // et une bande intérieure porte les malus et bonus, chacun résumé par un symbole.
    // La roue ne montre plus qui joue : en version Wizz elle porte les malus et bonus, sinon quatre cases aux couleurs du jeu.
    const wz = !!g.wheel, r0 = 96, disc = 64;
    const wedges = wz ? g.wheel.map((w, i) => {
      const a = FX0 + i * 360 / g.wheel.length, h = 180 / g.wheel.length, [ix, iy] = pt(80, a), on = fxOn && fxOn.seg === i && fxOn.until > Date.now();
      return `<path d="${wedge(a - h + .8, a + h - .8, disc + 1, r0 - 2)}" fill="${w.bad ? (i % 2 ? "#B4232A" : "#D93A42") : (i % 2 ? "#1C8C5C" : "#2A63CC")}" class="unfx ${on ? "on" : ""}" data-fx="${i}"><title>${esc(w.t)}</title></path>${fxIcon(w.k, ix, iy, 1.5)}`;
    }).join("") : WC.map((c, i) => `<path d="${wedge(-135 + i * 90 + .8, -45 + i * 90 - .8, 66, 96)}" fill="${c}" class="unwedge on"/>`).join("");
    const wav = "";
    const chev = Array.from({ length: 24 }, (_, i) => `<i class="unchev" style="--i:${i}"></i>`).join("");
    const wheel = `<div class="unwheel" id="unwheel"><svg viewBox="-100 -100 200 200" aria-hidden="true">
        <circle r="99" fill="#fff"/><circle r="97" fill="#211C27"/>${wedges}
        <circle r="${disc}" fill="var(--col)" class="undiscbg"/><circle r="${disc}" fill="url(#unshine)"/><defs><radialGradient id="unshine" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
        <circle r="${disc}" fill="none" stroke="#fff" stroke-width="2.5"/>
        <g id="unarrow" class="unarrow" ${wz ? "" : 'style="display:none"'}><path d="M-34,-5 L46,-5 L46,-11 L64,0 L46,11 L46,5 L-34,5 L-40,11 L-46,11 L-40,0 L-46,-11 L-40,-11 Z" fill="#E5484D" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><circle r="6" fill="#fff"/><circle r="3" fill="#211C27"/></g></svg>
        <div class="unchevs">${chev}</div>${wav}<div class="unneon" aria-hidden="true"></div><div class="unneonhi" id="unneonhi" aria-hidden="true" style="--na:${neonAngle(s)}deg"></div></div>`;
    // Ordi : nouvelle table vue en perspective (prototype).
    if (!narrow()) return tableP(s, wheel);
    // Les joueurs autour de la roue (sauf moi : ma main est en dessous).
    const seats = g.players.filter(p => p.pid !== s.me).map(p => {
      const SEAT = seatOf(), ang = seatAngle(s, p.pid), a = ang * Math.PI / 180, x = 50 + SEAT.rx * 100 * Math.cos(a), y = (narrow() ? 47 : 50) + SEAT.ry * 100 * Math.sin(a);
      const turn = g.phase === "play" && g.turn === p.pid;
      const catchBtn = g.vuln === p.pid && g.inGame ? `<button class="btn sm uncatch" data-act="uncatch" data-id="${esc(p.pid)}">Contre-Uno !</button>` : "";
      // Éventail de dos de cartes tourné vers le centre ; sa boîte suit la rotation pour ne pas chevaucher le nom.
      // À plus de 4 joueurs, les paquets des adversaires rapetissent pour laisser la roue à sa taille.
      const many = g.players.length > 4, k = Math.min(p.cards, narrow() ? 8 : many ? 7 : 12), rot = narrow() ? 0 : ang - 90, FW = narrow() ? 26 : Math.round(SZ().fan * (many ? Math.max(.45, 2.6 / (g.players.length - 1)) : 1)), fw = k ? FW + (k - 1) * (FW * .28) : 0, fh = FW * 1.5;
      // Éventail (ordi) : un peu plus large et plus haut qu'une rangée droite, à cause de la rotation des cartes.
      const th = Math.max(0, k - 1) / 2 * 4 * Math.PI / 180, fwx = narrow() ? fw : fw + 3 * fh * Math.sin(th) + FW * .2, fhx = narrow() ? fh : fh + Math.max(0, k - 1) ** 2 * FW * .004 + FW * .12;
      const side = Math.abs(Math.sin(rot * Math.PI / 180)), bw = fwx * (1 - side) + fhx * side, bh = fhx * (1 - side) + fwx * side;
      // Ordi : les dos de cartes s'ouvrent en éventail (chaque carte tourne autour d'un point sous la main).
      const fanned = !narrow(), mid = (k - 1) / 2, fanCard = i => back(FW, fanned ? `;--fi:${(i - mid).toFixed(2)};--fy:${(((i - mid) ** 2) * FW * .008).toFixed(1)}px` : "");
      const fan = `<div class="unfanbox" style="width:${bw.toFixed(0)}px;height:${bh.toFixed(0)}px"><div class="unfan" style="--ov:${(-FW * .72).toFixed(1)}px;transform:translate(-50%,-50%) rotate(${rot.toFixed(1)}deg)">${Array.from({ length: k }, (_, i) => fanCard(i)).join("")}</div>${p.cards > k ? `<span class="unmore">+${p.cards - k}</span>` : ""}</div>`;
      // Ordi : à la place du paquet, le grand avatar du joueur (plus petit à plus de 4 joueurs), qui s'allume quand c'est son tour.
      if (!narrow()) {
        // De 1 à 20 cartes : de 80 % à 200 % de la taille de base. Le joueur du haut reste sous la roue (taille plafonnée).
        const top = Math.sin(a) < -.75, base = innerHeight * (many ? .085 : .1);
        let AV = avSize(base, p.cards);
        const rings = av => dotRings(p.out ? 0 : p.cards, av);
        let R0 = rings(AV);
        // Le joueur du haut doit tenir au-dessus de la roue : on réduit son avatar si besoin.
        const lim = topLim();
        while (top && AV + 2 * R0.ext > lim && AV > 28) { AV -= 4; R0 = rings(AV); }
        // À plus de 4 joueurs, deux voisins chargés ne doivent pas se chevaucher : diamètre total plafonné.
        while (many && AV + 2 * R0.ext > innerHeight * .18 && AV > 28) { AV -= 4; R0 = rings(AV); }
        const dots = R0.dots, ext = R0.ext;
        return `<div class="unseat unseatav ${top ? "ontop" : ""} ${turn ? "turn" : ""} ${p.on ? "" : "off"} ${p.out ? "out" : ""}" data-seat="${esc(p.pid)}" data-ang="${ang}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%">
          <div class="unav" style="--av:${AV}px;--ext:${ext}px">${ctx.av(p.av, AV)}${dots.join("")}</div>
          <div class="unwho glass"><span><b>${esc(p.name)}</b><small>${p.out ? "<b>Éliminé</b>" : `<b class="unn">${p.cards}</b> carte${p.cards > 1 ? "s" : ""}`}${p.called && p.cards === 1 && !(g.duel && g.duel.pid === p.pid) ? ' · <b class="unocall">UNO !</b>' : ""}</small></span></div>${catchBtn}</div>`;
      }
      return `<div class="unseat ${turn ? "turn" : ""} ${p.on ? "" : "off"}" data-seat="${esc(p.pid)}" data-ang="${ang}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%">${fan}
        <div class="unwho glass"><span><b>${esc(p.name)}</b><small>${p.out ? "<b>Éliminé</b>" : `${p.cards} carte${p.cards > 1 ? "s" : ""}`}${p.called && p.cards === 1 && !(g.duel && g.duel.pid === p.pid) ? ' · <b class="unocall">UNO !</b>' : ""}</small></span></div>${catchBtn}</div>`;
    }).join("");
    const base = g.pile - g.under.length - 1;
    const stackCards = g.under.map((c, i) => `<div class="unpc" style="transform:rotate(${pileRot(base + i)}deg)">${cardHTML(c, { w: 96 })}</div>`).join("")
      + `<div class="unpc untop" id="untop" style="--r:${pileRot(g.pile - 1)}deg">${cardHTML(g.top, { w: 96, chosen: info(g.top).c === "w" ? g.color : null })}</div>`;
    // La pioche est posée des deux côtés de la roue (les deux piochent dans le même paquet).
    const pileOf = side => `<button class="unpile ${side}" data-act="undraw" data-side="${side}" ${canDraw ? "" : "disabled"} aria-label="Piocher"><span class="undeck">${back(84)}${back(84)}${back(84)}</span><span class="small">${g.stack > 0 && mine ? `Piocher ${g.stack}` : canDraw ? "Piocher" : "Pioche"} · ${g.deck}</span></button>`;
    const pile = narrow() ? pileOf("l") : pileOf("l") + pileOf("r");
    return `<div class="untable ${g.dir < 0 ? "ccw" : ""}" id="untable" style="--col:${COL[g.color][0]}">${infoPanel(s)}${wheel}
      <div class="uncards"><div class="undisc" id="undisc">${stackCards}</div>${narrow() ? pile : ""}</div>${narrow() ? "" : pile}${seats}</div>`;
  }
  // ---------- Table en perspective (ordi) ----------
  // Un sol de table vu de biais (lueur de la couleur demandée, grosses flèches courbes du sens du jeu),
  // la défausse et la pioche au centre, et les adversaires autour avec leur main en éventail (dos de cartes).
  function arrowPath(a0, a1, rIn, rOut) {
    const P = (r, a) => pt(r, a).map(v => v.toFixed(2)).join(","), mid = (rIn + rOut) / 2, w = rOut - rIn, big = Math.abs(a1 - a0) > 180 ? 1 : 0;
    return `M${P(rOut, a0)} A${rOut},${rOut} 0 ${big} 1 ${P(rOut, a1)} L${P(rOut + w * .75, a1)} L${P(mid, a1 + 16)} L${P(rIn - w * .75, a1)} L${P(rIn, a1)} A${rIn},${rIn} 0 ${big} 0 ${P(rIn, a0)} Z`;
  }
  function floorSVG() {
    const facets = Array.from({ length: 16 }, (_, i) => { const a = i * 22.5, [x1, y1] = pt(98, a), [x2, y2] = pt(98, a + 11.25); return `<path d="M0,0 L${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)} Z"/>`; }).join("");
    const arrow = (a0, a1, i) => `<path d="${arrowPath(a0, a1, 63, 75)}" fill="url(#unarg${i})"/>`;
    const grad = (i, a0, a1) => { const [x0, y0] = pt(70, a0), [x1, y1] = pt(70, a1); return `<linearGradient id="unarg${i}" gradientUnits="userSpaceOnUse" x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff"/></linearGradient>`; };
    return `<svg viewBox="-100 -100 200 200" aria-hidden="true"><defs>
      <radialGradient id="unglow"><stop offset="0" style="stop-color:var(--col)" stop-opacity=".95"/><stop offset=".45" style="stop-color:var(--col)" stop-opacity=".45"/><stop offset="1" style="stop-color:var(--col)" stop-opacity="0"/></radialGradient>
      <radialGradient id="unglow2"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      ${grad(0, 125, 235)}${grad(1, 305, 415)}</defs>
      <circle r="99" fill="url(#unglow)" class="unfglow"/><circle r="60" fill="url(#unglow2)"/>
      <g fill="#fff" opacity=".07">${facets}</g>
      <circle r="96" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/><circle r="91" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".8" stroke-dasharray="2 3"/>
      <g class="unarrows">${arrow(125, 235, 0)}${arrow(305, 415, 1)}</g></svg>`;
  }
  // Place d'un adversaire sur la table : réparti en arc de la gauche à la droite en passant par le haut, dans l'ordre du jeu.
  function seatPhi(s, pid) {
    const ids = s.game.players.map(p => p.pid), n = ids.length, me = ids.includes(s.me) ? ids.indexOf(s.me) : -1;
    const k = me < 0 ? ids.indexOf(pid) : ((ids.indexOf(pid) - me) % n + n) % n - 1, m = me < 0 ? n : n - 1;
    return 150 + (k + .5) / m * 240;
  }
  function seatP(s, p) {
    const g = s.game, many = g.players.length > 4, ang = seatAngle(s, p.pid), phi = seatPhi(s, p.pid), a = phi * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
    const side = c < -.35 ? "l" : c > .35 ? "r" : "t", turn = g.phase === "play" && g.turn === p.pid;
    // Plus le joueur est loin (haut de la table), plus sa main est petite.
    const FW = Math.round(innerHeight * (many ? .078 : .098) * (1 + .28 * sn)), k = Math.min(p.cards, many ? 9 : 12), mid = (k - 1) / 2;
    const fan = Array.from({ length: k }, (_, i) => back(FW, `;--fi:${(i - mid).toFixed(2)};--fy:${(((i - mid) ** 2) * FW * .006).toFixed(1)}px`)).join("");
    // Avatar : il grossit avec le nombre de cartes, avec un petit rond par carte (plus petit qu'avant : l'éventail montre déjà la main).
    let AV = avSize(innerHeight * (many ? .05 : .058), p.cards), R = dotRings(p.out ? 0 : p.cards, AV);
    while (AV + 2 * R.ext > innerHeight * (many ? .13 : .16) && AV > 24) { AV -= 3; R = dotRings(p.out ? 0 : p.cards, AV); }
    const catchBtn = g.vuln === p.pid && g.inGame ? `<button class="btn sm uncatch" data-act="uncatch" data-id="${esc(p.pid)}">Contre-Uno !</button>` : "";
    return `<div class="unseat unseatp ${side} ${turn ? "turn" : ""} ${p.on ? "" : "off"} ${p.out ? "out" : ""}" data-seat="${esc(p.pid)}" data-ang="${ang}" data-phi="${phi}" style="--fw:${FW}px">
      <div class="untag"><div class="unav" style="--av:${AV}px;--ext:${R.ext}px">${ctx.av(p.av, AV)}${R.dots.join("")}</div>
        <div class="untagl"><b>${esc(p.name)}</b><span>${p.out ? "Éliminé" : `<b class="unn">${p.cards}</b> carte${p.cards > 1 ? "s" : ""}`}${p.called && p.cards === 1 && !(g.duel && g.duel.pid === p.pid) ? ' · <b class="unocall">UNO !</b>' : ""}</span></div></div>
      <div class="unfanp"><div class="unfan" style="--ov:${(-FW * (k > 8 ? .78 : .7)).toFixed(1)}px">${fan}</div>${p.cards > k ? `<span class="unmore">+${p.cards - k}</span>` : ""}</div>${catchBtn}</div>`;
  }
  // Version Wizz (ordi) : roue en relief posée de biais sur la table. C'est le plateau qui tourne,
  // la case tirée s'arrête devant le repère, au bord le plus proche de nous.
  // Un contour de couleur différente pour chaque case (cases sombres).
  const WCOL = ["#7CC7FF", "#F6D36B", "#FF8FB1", "#8BE3A8", "#FF9F6B", "#C9A2FF", "#6EE7E0", "#FF6B7A", "#E8E4D8"];
  function wheel3D(s) {
    const g = s.game, n = g.wheel.length, disc = 34, r0 = 95.5;
    const wedges = g.wheel.map((w, i) => {
      const a = FX0 + i * 360 / n, h = 180 / n, [ix, iy] = pt(66, a), on = fxOn && fxOn.seg === i && fxOn.until > Date.now();
      const d = wedge(a - h, a + h, disc, r0);
      // Contour à l'intérieur de la case (trait découpé par la case elle-même) : les cases s'emboîtent sans jour.
      return `<clipPath id="unwc${i}"><path d="${d}"/></clipPath><path d="${d}" clip-path="url(#unwc${i})" stroke-width="6" stroke-linejoin="round" style="--wst:${WCOL[i % WCOL.length]}" class="unfx unfx3 ${i % 2 ? "alt" : ""} ${on ? "on" : ""}" data-fx="${i}"><title>${esc(w.t)}</title></path><g transform="rotate(${(a - 90).toFixed(1)} ${ix.toFixed(1)} ${iy.toFixed(1)})">${fxIcon(w.k, ix, iy, 2.1)}</g>`;
    }).join("");
    const lines = g.wheel.map((w, i) => { const a = FX0 + (i + .5) * 360 / n, [x0, y0] = pt(disc, a), [x1, y1] = pt(r0, a); return `<path d="M${x0.toFixed(1)},${y0.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)}" stroke="#14111A" stroke-width="1.6"/>`; }).join("");
    const lights = Array.from({ length: 24 }, (_, i) => { const [x, y] = pt(97, i * 15); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.1" class="unwl" style="--i:${i % 2}"/>`; }).join("");
    const face = `<svg viewBox="-100 -100 200 200" aria-hidden="true"><defs><radialGradient id="unwshine" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
      <circle r="100" fill="#E9B42F"/><circle r="95.5" fill="#211C27"/>
      <g id="unwrot" class="unwrot">${wedges}${lines}</g>
      <circle r="${disc}" fill="#16131B" stroke="#F6D36B" stroke-width="2.4"/><circle r="${disc - 6}" fill="none" stroke="#F6D36B" stroke-opacity=".35" stroke-width="1"/><circle r="100" fill="url(#unwshine)" pointer-events="none"/>${lights}
      <path d="M0,79 L-9,101 L9,101 Z" fill="#fff" stroke="#211C27" stroke-width="2" stroke-linejoin="round"/></svg>`;
    const rims = Array.from({ length: 12 }, (_, i) => `<i class="unwrim" style="--z:${(-2 - i * 1.7).toFixed(1)}px"></i>`).join("");
    const hub = Array.from({ length: 5 }, (_, i) => `<i class="unwhub" style="--z:${(2 + i * 2.4).toFixed(1)}px"></i>`).join("");
    return `<div class="unwheel unw3" id="unwheel"><div class="unwshadow"></div><div class="unw3d">${rims}<div class="unwface">${face}</div>${hub}</div></div>`;
  }
  function tableP(s, wheel) {
    if (s.game.wheel) wheel = wheel3D(s);
    const g = s.game, mine = g.turn === s.me && g.phase === "play", canDraw = mine && !g.drawn;
    const seats = g.players.filter(p => p.pid !== s.me).map(p => seatP(s, p)).join("");
    const base = g.pile - g.under.length - 1;
    const stackCards = g.under.map((c, i) => `<div class="unpc" style="transform:rotate(${pileRot(base + i)}deg) translate(${(Math.sin(base + i) * 9).toFixed(1)}px,${(Math.cos((base + i) * 1.7) * 6).toFixed(1)}px)">${cardHTML(c, { w: 96 })}</div>`).join("")
      + `<div class="unpc untop" id="untop" style="--r:${pileRot(g.pile - 1)}deg">${cardHTML(g.top, { w: 96, chosen: info(g.top).c === "w" ? g.color : null })}</div>`;
    const spinning = !!g.wheel && (g.mustSpin || fxLock > Date.now());
    const pile = `<button class="unpile l" data-act="undraw" data-side="l" ${canDraw ? "" : "disabled"} aria-label="Piocher"><span class="undeck">${back(84)}${back(84)}${back(84)}</span><span class="small">${g.stack > 0 && mine ? `Piocher ${g.stack}` : canDraw ? "Piocher" : "Pioche"} · ${g.deck}</span></button>`;
    return `<div class="untable persp ${g.dir < 0 ? "ccw" : ""} ${spinning ? "spin" : ""} ${g.wheel ? "wz" : ""}" id="untable" style="--col:${COL[g.color][0]}">${infoPanel(s)}
      <div class="unfloor" id="unfloor">${floorSVG()}</div>${wheel}
      <div class="uncards"><div class="undisc" id="undisc">${stackCards}</div></div>${pile}${seats}</div>`;
  }
  function infoPanel(s) {
    const g = s.game;
    const dirIcon = `<span class="undir ${g.dir < 0 ? "ccw" : ""}" title="Sens du jeu" aria-label="Sens : ${g.dir > 0 ? "horaire" : "anti-horaire"}"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
    return `<div class="uninfo glass"><div class="row"><span class="uncol" style="--c:${COL[g.color][0]}"><i></i>${COL[g.color][1]}</span>${dirIcon}${g.stack > 0 ? `<span class="badge unstack">+${g.stack} à piocher</span>` : ""}</div>
      <div class="unlog">${g.log.slice(-3).map((l, i, a) => `<p class="${i === a.length - 1 ? "" : "old"}">${esc(l)}</p>`).join("") || '<p class="old">La manche commence.</p>'}</div></div>`;
  }

  // ---------- Animations : roulette, pioche, carte jouée ----------
  let ptrAng = null, ptrKey = "", prev = null, raf = 0;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function placePtr(a) {
    const P = document.getElementById("unarrow");
    if (P) P.setAttribute("transform", `rotate(${a.toFixed(2)})`);
    // Roue en relief : c'est le plateau qui tourne, la case visée vient devant le repère (en bas).
    const Q = document.getElementById("unwrot");
    if (Q) Q.setAttribute("transform", `rotate(${(90 - a).toFixed(2)})`);
  }
  // Petites flèches sur le bord blanc de la roue : elles défilent dans le sens du jeu.
  function layoutChevs() {
    const T = document.getElementById("untable"); if (!T) return;
    T.querySelectorAll(".unchev").forEach((el, i) => {
      const a = i * 15 + 7.5, [x, y] = pt(narrow() ? 49.4 : 54.6, a); // ordi : en dehors du néon, bien visibles
      el.style.left = (50 + x) + "%"; el.style.top = (50 + y) + "%";
      el.style.transform = `rotate(${a + 90 + (T.classList.contains("ccw") ? 180 : 0)}deg)`;
    });
  }
  function spinTo(target, dir, full) {
    cancelAnimationFrame(raf);
    if (ptrAng == null) { ptrAng = target; return placePtr(target); }
    let d = ((target - ptrAng) % 360 + 360) % 360;   // distance dans le sens horaire
    if (dir < 0) d = d ? d - 360 : 0;
    if (full && !d) d = 360 * dir;
    const from = ptrAng, t0 = performance.now(), dur = 450 + Math.abs(d) * 1.6;
    const step = now => { const t = Math.min(1, (now - t0) / dur); ptrAng = from + d * ease(t); placePtr(ptrAng); if (t < 1) raf = requestAnimationFrame(step); else ptrAng = ((target % 360) + 360) % 360; };
    raf = requestAnimationFrame(step);
  }
  const rectOf = el => el && el.getBoundingClientRect();
  function fly(html, from, to, delay, rot) {
    if (!from || !to || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = document.createElement("div");
    el.className = "unfly"; el.innerHTML = html; document.body.appendChild(el);
    const fx = from.left + from.width / 2, fy = from.top + from.height / 2, tx = to.left + to.width / 2, ty = to.top + to.height / 2;
    const a = el.animate([
      { transform: `translate(${fx}px,${fy}px) translate(-50%,-50%) rotate(0deg) scale(1)`, opacity: 1 },
      { transform: `translate(${(fx + tx) / 2}px,${Math.min(fy, ty) - 60}px) translate(-50%,-50%) rotate(${rot / 2}deg) scale(1.15)`, opacity: 1, offset: .5 },
      { transform: `translate(${tx}px,${ty}px) translate(-50%,-50%) rotate(${rot}deg) scale(.9)`, opacity: .9 }
    ], { duration: 520, delay, easing: "cubic-bezier(.3,.7,.3,1)", fill: "both" });
    a.onfinish = () => el.remove();
  }
  // La table occupe tout l'écran sous l'en-tête ; la main tient sur une ligne en se chevauchant si besoin.
  function fit() {
    // Les joueurs sont posés sur une ellipse qui épouse les bords de la table, sans jamais en sortir.
    const T = document.getElementById("untable");
    if (T && T.closest(".unot") && T.classList.contains("persp")) fitP(T);
    else if (T && T.closest(".unot") && !narrow()) {
      // La roue prend toute la place libre : sous le joueur du haut, jusqu'à mordre sur la main.
      // Place réservée en haut toujours la même (celle d'un joueur en face à 2 joueurs) : la roue garde sa taille quel que soit le nombre de joueurs.
      const W0 = T.clientWidth, H0 = T.clientHeight, topH = Math.round(SZ().fan * 1.78) + 12;
      // La roue est ensuite remontée (le joueur du haut a un peu moins de place) : même taille, mieux centrée.
      const R = Math.max(120, Math.min(W0 * .26, (H0 - topH - 10) / 2)), cy = topLim() + 12 + R;
      const wh = document.getElementById("unwheel"), cards = T.querySelector(".uncards");
      if (wh) { wh.style.width = 2 * R + "px"; wh.style.top = cy + "px"; }
      // Fenêtre de choix : posée sur le haut de la roue, pour laisser voir la carte du dessus.
      const UO = T.closest(".unot"); if (UO) UO.style.setProperty("--wtop", (cy - R) + "px");
      if (cards) { cards.style.top = cy + "px"; cards.style.setProperty("--cs", (R * 2 * .26).toFixed(0) + "px"); }
      T.style.setProperty("--ps", (R * 2 * .16).toFixed(0) + "px");
      T.querySelectorAll(".unpile").forEach(b => { const w = b.offsetWidth; b.style.top = cy + "px"; b.style.left = (W0 / 2 + (b.dataset.side === "r" ? 1 : -1) * (R + 26 + w / 2)) + "px"; });
    }
    if (T && T.closest(".unot") && narrow()) {
      // Téléphone : la roue se loge entre le joueur du haut (et ceux du bas) au lieu de passer dessous.
      const W0 = T.clientWidth, H0 = T.clientHeight;
      const info = T.querySelector(".uninfo");
      let topH = info ? info.offsetHeight + 6 : 0, botH = 0;
      T.querySelectorAll(".unseat").forEach(el => { const sn = Math.sin(+el.dataset.ang * Math.PI / 180); if (sn < -.6) topH = Math.max(topH, el.offsetHeight + 4); else if (sn > .6) botH = Math.max(botH, el.offsetHeight + 4); });
      const avail = H0 - topH - botH, R = Math.max(64, Math.min(W0 * .37, avail / 2)), cy = topH + avail / 2;
      const wh = document.getElementById("unwheel"), cards = T.querySelector(".uncards");
      if (wh) { wh.style.width = 2 * R + "px"; wh.style.top = cy + "px"; }
      if (cards) cards.style.top = cy + "px";
    }
    if (T && T.closest(".unot") && !T.classList.contains("persp")) {
      const W = T.clientWidth, H = T.clientHeight;
      T.querySelectorAll(".unseat").forEach(el => {
        const a = +el.dataset.ang * Math.PI / 180, w = el.offsetWidth / 2 + 4, h = el.offsetHeight / 2 + 4;
        // Ordi : les joueurs du bas restent au-dessus de la barre d'action et du compteur de cartes.
        const x = W / 2 + (W / 2 - w) * Math.cos(a), y = Math.min(H / 2 + (H / 2 - h) * Math.sin(a), narrow() ? Infinity : H - h - 40);
        el.style.left = x + "px"; el.style.top = y + "px";
      });
    }
    // La barre d'action s'aligne sur le bouton Musique (bord gauche de l'écran).
    // Position mesurée sans les transformations : pendant le glissement d'arrivée de l'écran, getBoundingClientRect
    // renvoyait une position décalée et la barre d'action partait hors de l'écran sur ordinateur.
    const U = document.querySelector(".unot"); if (U) { let x = 0; for (let e = U; e; e = e.offsetParent) x += e.offsetLeft; U.style.setProperty("--unox", x + "px"); }
    const top = document.querySelector(".top");
    if (top) document.documentElement.style.setProperty("--toph", top.offsetHeight + "px");
    const H = document.querySelector(".unhand");
    if (H && !narrow()) {
      // Éventail : serré au repos, il s'ouvre en grand quand la souris passe sur les cartes.
      const n = H.children.length, w = handW(n), W = H.clientWidth;
      H.style.setProperty("--sc", Math.min(w * .42, W * .42 / Math.max(1, n)).toFixed(1) + "px");
      // Ouverte, la main reste entre la barre d'action (à gauche) et le compteur de cartes (à droite).
      H.style.setProperty("--so", Math.min(w * .8, (W - 500 - w) / Math.max(1, n - 1)).toFixed(1) + "px");
    } else if (H && H.children.length > 1) {
      const n = H.children.length, cw = H.children[0].offsetWidth, gaps = narrow() ? 0 : H.querySelectorAll(".catgap").length * 6, W = H.clientWidth - 8, gap = narrow() ? 4 : 8;
      let ov = Math.min(gap, (W - gaps - n * cw) / (n - 1));
      H.style.setProperty("--ov", ov.toFixed(1) + "px");
      const hr = H.getBoundingClientRect(), fr = H.children[0].getBoundingClientRect(), lr = H.children[n - 1].getBoundingClientRect(), over = (lr.right - fr.left) - (hr.width - 8);
      if (over > 0) { ov -= over / (n - 1); H.style.setProperty("--ov", ov.toFixed(1) + "px"); }
    }
  }
  // Table en perspective : le sol au centre, un peu au-dessus du milieu (la main déborde en bas), les adversaires sur une ellipse autour.
  function fitP(T) {
    const W = T.clientWidth, H = T.clientHeight, cx = W / 2, cy = H * .54;
    const D = Math.min(W * .6, H * 1.35), F = document.getElementById("unfloor");
    if (F) { F.style.width = D + "px"; F.style.height = D + "px"; F.style.top = cy + "px"; }
    const cards = T.querySelector(".uncards"), cs = Math.round(Math.min(H * .2, 150));
    if (cards) { cards.style.top = (cy - cs * .1) + "px"; cards.style.setProperty("--cs", cs + "px"); }
    T.style.setProperty("--ps", Math.round(cs * .82) + "px");
    const P = T.querySelector(".unpile"); if (P) { P.style.top = (cy - cs * .05) + "px"; P.style.left = (cx - cs * 1.4) + "px"; }
    const wh = document.getElementById("unwheel"), R = Math.min(H * .43, W * .24), wy = cy - H * .05;
    if (wh) { wh.style.width = 2 * R + "px"; wh.style.top = wy + "px"; }
    // Fenêtre de choix au-dessus du centre ; en version Wizz, au-dessus de la roue pour la laisser voir.
    const UO = T.closest(".unot"); if (UO) UO.style.setProperty("--wtop", Math.max(10, wh ? wy - R * .7 - 180 : cy - cs * 1.4) + "px");
    T.querySelectorAll(".unseatp").forEach(el => {
      const a = +el.dataset.phi * Math.PI / 180, w = el.offsetWidth / 2 + 10 + (Math.abs(Math.cos(a)) > .5 ? parseFloat(el.style.getPropertyValue("--fw")) * .35 : 0), h = el.offsetHeight / 2 + 6, c = Math.cos(a), sn = Math.sin(a);
      // Les côtés restent dans la table, le joueur du haut colle au bord haut.
      const x = cx + (W / 2 - w) * c, y = Math.min(h + (cy - h) * (1 + sn) - H * .04, H - h - 150);
      el.style.left = x + "px"; el.style.top = y + "px";
    });
  }
  // Version Wizz : la flèche fait plusieurs tours et s'arrête sur la case tirée, qui s'allume ; puis elle revient au joueur.
  let spinSeen = null;
  function spinFx(g) {
    const n = g.wheel.length, seg = g.spin.seg, target = FX0 + seg * 360 / n;
    cancelAnimationFrame(raf);
    const from = ptrAng == null ? target : ptrAng, d = 3 * 360 + (((target - from) % 360) + 360) % 360, t0 = performance.now(), dur = 2600;
    fxLock = Date.now() + dur + 1800; spinEnd = Date.now() + dur; setTimeout(() => ctx.paint(), dur + 60); fxOn = null; const TT = document.getElementById("untable"); if (TT) TT.classList.add("spin");
    const step = now => {
      const t = Math.min(1, (now - t0) / dur); ptrAng = from + d * (1 - Math.pow(1 - t, 3)); placePtr(ptrAng);
      if (t < 1) raf = requestAnimationFrame(step);
      else { ptrAng = ((target % 360) + 360) % 360; fxOn = { seg, until: Date.now() + 1800 }; const el = document.querySelector(`.unfx[data-fx="${seg}"]`); if (el) el.classList.add("on"); }
    };
    raf = requestAnimationFrame(step);
    setTimeout(() => { fxLock = 0; document.querySelectorAll(".unfx.on").forEach(e => e.classList.remove("on")); const T = document.getElementById("untable"); if (T) T.classList.remove("spin"); ctx.paint(); }, dur + 1850);
  }
  function after() {
    const s = S(), g = s && s.game;
    if (g && g.wheel && g.spin && g.phase === "play") { if (spinSeen !== null && g.spin.n !== spinSeen) spinFx(g); spinSeen = g.spin.n; }
    else if (g && g.phase !== "lobby") spinSeen = g.spin ? g.spin.n : 0;
    fit(); requestAnimationFrame(fit); layoutChevs();
    // Ordi : à mon tour, la main se lève toute seule (comme si la souris était dessus) et reste levée jusqu'à la fin du tour.
    // Elle reste baissée tant que la roue Wizz est à l'écran (elle cacherait le repère).
    const myTurn = !!(g && g.phase === "play" && g.turn === s.me && g.inGame && !narrow() && !g.ending && !g.mustSpin && !g.spinWait && !g.race && !g.pickPeek && !g.pickKeep && !g.pickNum && fxLock < Date.now() && !(g.spin && spinSeen !== null && g.spin.n !== spinSeen));
    if (myTurn && !wasMine) setOpen(true);
    else if (!myTurn && wasMine && !(handEl() && handEl().matches(":hover"))) setOpen(false);
    wasMine = myTurn;
    if (g && g.peek && peekSeen !== g.peek.n) { clearTimeout(peekT); const n = g.peek.n; peekT = setTimeout(() => { if (peekSeen !== n) { peekSeen = n; ctx.paint(); } }, g.peek.left); }
    if (!g || g.phase !== "play") { prev = null; ptrAng = null; return; }
    const key = g.id + ":" + g.round;
    const target = seatAngle(s, g.turn);
    // La roulette tourne jusqu'au joueur suivant, dans le sens du jeu.
    const turnKey = key + ":" + g.turn + ":" + g.pile + ":" + g.deck;
    if (ptrKey !== key) { ptrAng = null; ptrKey = key; }
    // La flèche ne bouge que pour la roue Wizz ; elle reste sur la dernière case tirée.
    placePtr(ptrAng == null ? FX0 : ptrAng);
    // Pioche et carte jouée : petites cartes qui volent entre la table et les joueurs.
    if (prev && prev.key === key) {
      const piles = [...document.querySelectorAll(".unpile")], pileFor = r => { if (!r || piles.length < 2) return rectOf(piles[0]); const cx = r.left + r.width / 2, a = rectOf(piles[0]), b = rectOf(piles[1]); return Math.abs(a.left - cx) < Math.abs(b.left - cx) ? a : b; };
      const discEl = rectOf(document.getElementById("undisc"));
      const seatEl = pid => pid === s.me ? rectOf(document.querySelector(".unhand")) || rectOf(document.querySelector(`[data-seat="${pid}"]`)) : rectOf(document.querySelector(`[data-seat="${CSS.escape(pid)}"] .unfan`) || document.querySelector(`[data-seat="${CSS.escape(pid)}"]`));
      let played = null;
      if (g.pile > prev.pile) played = g.players.find(p => (prev.counts[p.pid] || 0) > p.cards);
      if (played) {
        fly(cardHTML(g.top, { w: narrow() ? 62 : 96 }), seatEl(played.pid), discEl, 0, pileRot(g.pile - 1));
        const top = document.getElementById("untop"); if (top && top.animate) top.animate([{ opacity: 0 }, { opacity: 0, offset: .95 }, { opacity: 1 }], { duration: 540 });
      }
      g.players.forEach(p => {
        const was = prev.counts[p.pid] || 0, gain = p.cards - was + (played && played.pid === p.pid ? 1 : 0);
        if (gain > 0 && g.deck < prev.deck) for (let i = 0; i < Math.min(gain, 6); i++) fly(back(narrow() ? 40 : 60), pileFor(seatEl(p.pid)), seatEl(p.pid), 120 * i + (played ? 300 : 0), p.pid === s.me ? 0 : seatAngle(s, p.pid) - 90);
      });
    }
    prev = { key, turn: g.turn, pile: g.pile, deck: g.deck, counts: Object.fromEntries(g.players.map(p => [p.pid, p.cards])) };
  }
  window.addEventListener("resize", () => { fit(); layoutChevs(); if (ptrAng != null) placePtr(ptrAng); });

  function action(s) {
    const g = s.game, timer = ctx.timerHTML(), mine = g.turn === s.me && g.phase === "play";
    const me = g.players.find(p => p.pid === s.me) || {};
    const unoBtn = g.inGame && g.hand && g.hand.length === 1 && !me.called ? `<button class="btn unobtn" data-act="uncall">UNO !</button>` : "";
    if (pick && pick.need === "color") return `<div class="stackc unpop"><b>Quelle couleur pour ton ${/d4/.test(info(pick.card).v) ? "+4" : "Joker"} ?</b><div class="row">${["r", "y", "g", "b"].map(c => `<button class="uncolb" style="--c:${COL[c][0]}" data-act="uncolor" data-c="${c}">${COL[c][1]}</button>`).join("")}<button class="linkbtn" data-act="unpickno">Annuler</button></div></div>`;
    if (pick && pick.need === "target") return `<div class="stackc unpop"><b>7 échange : avec qui échanges-tu ta main ?</b><div class="row">${g.players.filter(p => p.pid !== s.me && !p.out).map(p => `<button class="btn ghost" data-act="untarget" data-id="${esc(p.pid)}">${esc(p.name)} (${p.cards})</button>`).join("")}<button class="btn" data-act="untarget" data-id="keep">Garder mon jeu</button><button class="linkbtn" data-act="unpickno">Annuler</button></div></div>`;
    // Uno Wizz : tout le monde appuie, le dernier pioche 4.
    // Pause de fin de manche : on regarde la dernière carte posée avant les scores.
    if (g.ending) return `<div class="row"><b>${g.ending === s.me ? "Tu as posé ta dernière carte !" : esc(nameOf(s, g.ending)) + " a posé sa dernière carte !"}</b></div>`;
    if (g.spinWait) return `<div class="row">${timer}<b>La roue tourne…</b></div>`;
    if ((g.race || g.pickPeek || g.pickKeep || g.pickNum) && (spinEnd > Date.now() || (g.spin && spinSeen !== null && g.spin.n !== spinSeen))) return `<div class="row">${timer}<b>La roue tourne…</b></div>`;
    if (g.race && g.inGame && !me.out) {
      const done = g.race.pressed.includes(s.me);
      return `<div class="stackc unpop unrace"><b>UNO WIZZ !</b><span class="small mut">Le dernier à appuyer pioche 4 cartes.</span><div class="row">${done ? `<b>C'est bon, tu as appuyé !</b>` : `<button class="btn unobtn unracebtn" data-act="unrace">UNO !</button>`}</div></div>`;
    }
    // Tout poser sauf 2 : je choisis les 2 cartes que je garde.
    if (g.pickKeep === s.me) {
      const sel = keepSel.filter(c => (g.hand || []).includes(c));
      return `<div class="stackc unpop unkeep"><b>Choisis les 2 cartes que tu gardes</b><span class="small mut">Toutes les autres sont posées.</span><div class="unpeekcards">${(g.hand || []).map(c => `<button class="unkeepc ${sel.includes(c) ? "on" : ""}" data-act="unkeepc" data-card="${esc(c)}" aria-pressed="${sel.includes(c)}">${cardHTML(c, { w: 64 })}</button>`).join("")}</div><div class="row">${timer}<button class="btn" data-act="unkeepok" ${sel.length === 2 ? "" : "disabled"}>Garder ces 2 cartes</button></div></div>`;
    }
    // Même chiffre : je choisis le chiffre ; chaque bouton montre combien de cartes partent.
    if (g.pickNum === s.me) {
      const cnt = {}; (g.hand || []).forEach(c => { const v = info(c).v; if (/^\d$/.test(v)) cnt[v] = (cnt[v] || 0) + 1; });
      return `<div class="stackc unpop"><b>Quel chiffre poses-tu ?</b><span class="small mut">Toutes tes cartes de ce chiffre sont posées.</span><div class="row">${timer}${Object.keys(cnt).sort().map(v => `<button class="btn ghost unnumb" data-act="unnum" data-n="${v}"><b>${v}</b> <span class="small">× ${cnt[v]}</span></button>`).join("")}</div></div>`;
    }
    if (g.pickNum) return `<div class="row">${timer}<b>${esc(nameOf(s, g.pickNum))} choisit le chiffre à poser…</b></div>`;
    if (g.pickKeep) return `<div class="row">${timer}<b>${esc(nameOf(s, g.pickKeep))} choisit les 2 cartes qu'il garde…</b></div>`;
    if (g.pickPeek === s.me) return `<div class="stackc unpop"><b>De quel joueur veux-tu voir le jeu ?</b><div class="row">${g.players.filter(p => p.pid !== s.me && !p.out).map(p => `<button class="btn ghost" data-act="unpeek" data-id="${esc(p.pid)}">${esc(p.name)} (${p.cards})</button>`).join("")}</div></div>`;
    if (g.peek && peekSeen !== g.peek.n) return `<div class="stackc unpop free unpeekv"><b>Le jeu de ${esc(g.peek.name)}</b><div class="unpeekcards">${g.peek.hand.map(c => cardHTML(c, { w: 64 })).join("")}</div><div class="row"><button class="btn ghost" data-act="unpeekclose">Fermer</button></div></div>`;
    if (g.mustSpin === s.me) return `<div class="stackc unpop"><b>Tourbillon !</b><div class="row">${timer}<button class="btn unspinbtn" data-act="unspin">Tourner la roue</button></div></div>`;
    if (g.pickColor === s.me) return `<div class="stackc unpop"><b>La roue te laisse choisir la couleur :</b><div class="row">${["r", "y", "g", "b"].map(c => `<button class="uncolb" style="--c:${COL[c][0]}" data-act="unpickcol" data-c="${c}">${COL[c][1]}</button>`).join("")}</div></div>`;
    if (g.mustSpin) return `<div class="row">${timer}<b>${esc(nameOf(s, g.mustSpin))} doit tourner la roue…</b></div>`;
    if (g.pickPeek) return `<div class="row">${timer}<b>${esc(nameOf(s, g.pickPeek))} choisit quel jeu regarder…</b></div>`;
    if (!mine) return `<div class="row">${timer}<b>${g.inGame ? (g.auto ? esc(nameOf(s, g.turn)) + " pioche…" : "Au tour de " + esc(nameOf(s, g.turn))) : "Tu regardes la partie"}</b>${unoBtn}</div>`;
    let msg = "À toi de jouer", btns = "";
    // Aucune carte jouable : le serveur pioche tout seul dans un instant.
    if (g.auto) return `<div class="row">${timer}<b>${g.stack > 0 ? `Tu pioches ${g.stack} cartes…` : "Rien à jouer : tu pioches…"}</b>${unoBtn}</div>`;
    if (g.stack > 0) {
      msg = `+${g.stack} pour toi`;
      btns = `<button class="btn" data-act="undraw">Piocher ${g.stack}</button>${g.canChallenge ? `<button class="btn ghost" data-act="unchal">Contester le +4</button>` : ""}`;
    } else if (g.drawn) { msg = "Joue la carte piochée ou passe"; btns = `<button class="btn ghost" data-act="unpass">Passer</button>`; }
    else if (!g.playable.length) { msg = "À toi de jouer"; btns = `<button class="btn" data-act="undraw">Piocher</button>`; }
    // Un vrai choix (renvoyer ou piocher, contester, jouer la carte piochée ou passer) : fenêtre au centre, la main reste cliquable.
    if (g.stack > 0 || g.drawn) return `<div class="stackc unpop free"><b>${msg}</b>${g.stack > 0 && g.playable.length ? '<span class="small mut">ou renvoie avec une carte de ta main</span>' : g.drawn ? '<span class="small mut">clique la carte piochée (★) dans ta main pour la jouer</span>' : ""}<div class="row">${timer}${btns}${unoBtn}</div></div>`;
    return `<div class="row">${timer}<b>${msg}</b>${btns}${unoBtn}</div>`;
  }
  // Sur téléphone, la dernière action s'affiche au-dessus de la barre d'action.
  const logLine = g => narrow() && g.log.length ? `<p class="unlogm">${esc(g.log[g.log.length - 1])}</p>` : "";
  // Grosse main (ordi) : au-delà de 12 cartes, les cartes rapetissent et l'éventail s'aplatit pour tout garder à l'écran.
  const handW = n => Math.round(SZ().hand * Math.min(1, Math.sqrt(12 / Math.max(1, n))));
  function hand(s) {
    const g = s.game;
    if (!g.inGame) return "";
    const mine = g.turn === s.me && g.phase === "play";
    const rank = c => { const { c: k, v } = info(c); return "rygbw".indexOf(k) * 100 + (/^\d$/.test(v) ? +v : { skip: 10, rev: 11, d2: 12, wild: 13, shield: 14, d4: 15, rd4: 15.5, d6: 16, d10: 17 }[v]); };
    const sorted = [...g.hand].sort((a, b) => rank(a) - rank(b));
    const mid = (sorted.length - 1) / 2;
    return `<div class="hand unhand ${handOpen && !narrow() ? "open" : ""}" style="--cw:${narrow() ? 62 : handW(g.hand.length)}px;--kr:${Math.min(1, 5.5 / Math.max(1, (g.hand.length - 1) / 2)).toFixed(3)};--ka:${Math.min(1, (4 / Math.max(1, (g.hand.length - 1) / 2)) ** 2).toFixed(3)}">${sorted.map((c, i) => {
      const can = mine && g.playable.includes(c), gap = i > 0 && info(sorted[i - 1]).c !== info(c).c ? "catgap" : "", k = i - mid;
      return `<button style="--i:${k};--i2:${(k * k).toFixed(2)};z-index:${i + 1}" class="hc ${c === selCard ? "cur" : ""} ${mine && !can ? "dim" : ""} ${can ? "can" : ""} ${g.drawn === c ? "new" : ""} ${pick && pick.card === c ? "sel" : ""} ${gap}" data-act="unplay" data-card="${esc(c)}" ${mine && !can ? 'aria-disabled="true"' : ""} aria-label="${esc(cardName(c))}">${cardHTML(c, { w: narrow() ? 62 : handW(g.hand.length) })}</button>`;
    }).join("")}</div>`;
  }
  function roundEnd(s) {
    const g = s.game, R = g.roundRes || {}, end = g.phase === "end";
    const rows = [...g.players].sort((a, b) => b.score - a.score).map((p, i) => {
      const r = R[p.pid] || {};
      return `<tr class="${p.pid === g.winner ? "ok" : ""}"><td>${end ? `<b>${i + 1}</b>` : ""}</td><td class="pn">${av(p.av, 30)}<b>${esc(p.pid === s.me ? "Toi" : p.name)}</b></td><td>${r.left || 0} (${r.cardPts || 0} pts)</td><td class="${r.pts ? "pos" : ""}"><b>${r.pts ? "+" + r.pts : "—"}</b></td><td><b>${p.score}</b></td></tr>`;
    }).join("");
    const top = [...g.players].sort((a, b) => b.score - a.score)[0];
    const btns = s.isHost ? (end ? `<button class="btn" data-act="ostart">Nouvelle partie</button><button class="btn ghost" data-act="olobby">Retour au salon</button>` : `<button class="btn" data-act="unnext">Manche suivante</button>`) : `<span class="mut">${end ? "En attente de l'hôte…" : "La manche suivante démarre bientôt…"}</span>`;
    return `<div class="rend pop"><h2>${end ? `${esc(top.pid === s.me ? "Tu gagnes" : top.name + " gagne")} la partie&nbsp;!` : `${g.winner === s.me ? "Tu remportes" : esc(nameOf(s, g.winner)) + " remporte"} la manche ${g.round}&nbsp;!`}</h2>
      <p class="mut">Le gagnant de la manche marque les points des cartes restées dans les autres mains : chiffre = sa valeur, Passe / Inversion / +2 = 20, Joker et +4 = 50.</p>
      <div class="scroll"><table class="rtable"><thead><tr><th></th><th>Joueur</th><th>Cartes restantes</th><th>Manche</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="row" style="margin-top:14px">${end ? "" : ctx.timerHTML()}${btns}</div></div>`;
  }
  // Un petit rond par carte restante, sur un ou plusieurs anneaux autour d'un avatar de taille av.
  // (Retirés à la demande de Lukas le 2026-12-09 : plus de petits ronds autour des avatars.)
  function dotRings(cards, av) {
    return { dots: [], ext: 0 };
    const D = 7, GAP = 4, out = []; let ring = 0, left = cards;
    while (left > 0 && ring < 4) {
      const r = av / 2 + 8 + ring * (D + GAP), cap = Math.max(6, Math.floor(2 * Math.PI * r / (D + GAP))), m = Math.min(left, cap);
      for (let j = 0; j < m; j++) { const t = (-90 + j * 360 / cap) * Math.PI / 180; out.push(`<i class="undot" style="left:${(av / 2 + r * Math.cos(t)).toFixed(1)}px;top:${(av / 2 + r * Math.sin(t)).toFixed(1)}px"></i>`); }
      left -= m; ring++;
    }
    return { dots: out, ext: ring ? 8 + ring * (D + GAP) : 0 };
  }
  // Taille d'un avatar : de 80 % (1 carte) à 200 % (20 cartes) de la taille de base.
  const avSize = (base, cards) => Math.round(base * (.8 + 1.2 * Math.min(20, Math.max(1, cards) - 1) / 19));
  function game(s) {
    const g = s.game;
    if (g.phase === "lobby") return lobby(s);
    const head = `<div class="wkhead"><div class="row"><span class="wkt-title">WAJIN UNO</span><span class="badge">Manche ${g.round} / ${g.rounds}</span><span class="badge">Partie ${esc(s.code)}</span></div><div class="row spills"><span class="small mut" style="font-weight:800;letter-spacing:2px">SCORES</span>${scorePills(s)}</div></div>`;
    if (g.phase === "roundEnd" || g.phase === "end") return head + roundEnd(s);
    const count = g.inGame && g.hand ? `<div class="unmycount glass" aria-live="polite"><b>${g.hand.length}</b> carte${g.hand.length > 1 ? "s" : ""} en main</div>` : "";
    // Ordi : mon avatar, avec le même visuel que les adversaires (taille selon mes cartes + un rond par carte).
    const meP = g.players.find(p => p.pid === s.me);
    let mine = count;
    if (count && meP && !narrow()) {
      let AV = avSize(innerHeight * .085, g.hand.length), R = dotRings(g.hand.length, AV);
      // Il doit tenir dans le coin, sous le joueur du bas à droite.
      while (AV + 2 * R.ext > innerHeight * (g.players.length > 4 ? .17 : .24) && AV > 28) { AV -= 4; R = dotRings(g.hand.length, AV); }
      mine = `<div class="unmyav ${g.players.length > 4 ? "row" : ""} ${g.phase === "play" && g.turn === s.me ? "turn" : ""}"><div class="unav" style="--av:${AV}px;--ext:${R.ext}px">${ctx.av(meP.av, AV)}${R.dots.join("")}</div>${count}</div>`;
    }
    // Choix de couleur (joker, roue) et cible du 7 : fenêtre au centre de la table (ordi), à la place de la barre d'action.
    const act = action(s), pop = !narrow() && act.includes("unpop");
    // Bulle Uno : un joueur n'a plus qu'une carte, chacun choisit un chiffre (lui en secret, les autres pour le contrer).
    let duel = "";
    if (g.duel) {
      const D = g.duel, it = D.pid === s.me, mine = D.mine;
      const title = it ? "Plus qu'une carte ! Choisis ton chiffre en secret" : `${esc(D.name)} n'a plus qu'une carte !`;
      const sub = it ? "Si quelqu'un choisit le même, Contre-Uno : tu pioches 2." : g.inGame ? `Trouve son chiffre pour lui faire piocher 2 cartes.` : "Les joueurs cherchent son chiffre…";
      const nums = Array.from({ length: D.n }, (_, i) => i + 1).map(n => `<button class="unduelnb ${mine === n ? "on" : ""}" data-act="unduel" data-n="${n}" ${mine || !g.inGame ? "disabled" : ""}>${n}</button>`).join("");
      const who = g.players.filter(p => !p.out).map(p => `<span class="${D.picked.includes(p.pid) ? "ok" : ""}">${esc(p.pid === s.me ? "Toi" : p.name)}</span>`).join("");
      duel = `<div class="unduel ${it ? "it" : ""}" data-k="${D.k}"><div class="unduelbar" style="--t:${D.left}ms;--p:${(D.left / D.total).toFixed(3)}"></div><b>${title}</b><span class="small">${sub}</span><div class="unduelnums">${nums}</div><div class="unduelwho">${who}</div></div>`;
    } else if (g.duelRes && (resEnd[g.duelRes.k] = resEnd[g.duelRes.k] || Date.now() + g.duelRes.left) > Date.now()) {
      const R = g.duelRes, it = R.pid === s.me;
      const t = !R.num ? `${it ? "Tu n'as" : esc(R.name) + " n'a"} pas choisi de chiffre : +2 cartes !` : R.hit.length ? `Contre-Uno ! ${esc(R.hit.join(" et "))} ${R.hit.length > 1 ? "ont" : "a"} trouvé le ${R.num} : ${it ? "tu pioches" : esc(R.name) + " pioche"} 2 cartes !` : `Uno réussi ! ${it ? "Ton" : "Le"} chiffre${it ? "" : " de " + esc(R.name)} était le ${R.num}, personne ne l'a trouvé.`;
      duel = `<div class="unduel res ${R.caught ? "caught" : "safe"}"><b>${t}</b></div>`;
      clearTimeout(duelT); duelT = setTimeout(() => ctx.paint(), Math.max(0, resEnd[R.k] - Date.now()) + 50);
    }
    const quick = duel;
    return head + `<div class="wkt unot">${table(s)}${pop ? `<div class="unpopwrap ${act.includes("unpop free") ? "free" : ""}">${act}</div>` : `<div class="actbar">${act}</div>`}${quick}${mine}<div class="unmine">${hand(s)}</div></div>`;
  }

  // ---------- Clics ----------
  function click(act, b) {
    const s = S(), g = s && s.game;
    if (act === "unplay") {
      // Ordi : on joue la carte levée (survolée ou choisie à la molette), même si le clic tombe sur sa voisine.
      const c = handOpen && selCard && g && (g.hand || []).includes(selCard) && !narrow() ? selCard : b.dataset.card;
      if (!g || g.phase !== "play" || g.turn !== s.me || !g.playable.includes(c)) return true;
      const { c: col, v } = info(c);
      if (col === "w") { pick = { card: c, need: "color" }; ctx.paint(); return true; }
      if (info(c).swap && g.hand.length > 1 && g.players.filter(p => !p.out).length > 1) { pick = { card: c, need: "target" }; ctx.paint(); return true; }
      pick = null; ctx.send("uno:play", { card: c }); return true;
    }
    if (act === "uncolor") { if (pick) ctx.send("uno:play", { card: pick.card, color: b.dataset.c }); pick = null; return true; }
    if (act === "untarget") { if (pick) ctx.send("uno:play", { card: pick.card, target: b.dataset.id }); pick = null; return true; }
    if (act === "unpickno") { pick = null; ctx.paint(); return true; }
    if (act === "undraw") { pick = null; ctx.send("uno:draw"); return true; }
    if (act === "unpass") { ctx.send("uno:pass"); return true; }
    if (act === "unchal") { ctx.send("uno:challenge"); return true; }
    if (act === "uncall") { ctx.send("uno:call"); return true; }
    if (act === "unduel") { ctx.send("uno:duel", +b.dataset.n); return true; }
    if (act === "uncatch") { ctx.send("uno:catch", b.dataset.id); return true; }
    if (act === "unnext") { ctx.send("uno:next"); return true; }
    if (act === "unspin") { ctx.send("uno:spin"); return true; }
    if (act === "unpeek") { ctx.send("uno:peek", b.dataset.id); return true; }
    if (act === "unnum") { ctx.send("uno:num", b.dataset.n); return true; }
    if (act === "unkeepc") { const c = b.dataset.card; keepSel = keepSel.includes(c) ? keepSel.filter(x => x !== c) : [...keepSel, c].slice(-2); ctx.paint(); return true; }
    if (act === "unkeepok") { if (keepSel.length === 2) ctx.send("uno:keep", keepSel); keepSel = []; return true; }
    if (act === "unrace") { ctx.send("uno:race"); return true; }
    if (act === "unpeekclose") { if (g && g.peek) peekSeen = g.peek.n; ctx.paint(); return true; }
    if (act === "unpickcol") { ctx.send("uno:color", b.dataset.c); return true; }
    return false;
  }
  document.addEventListener("change", e => { const k = e.target.dataset && e.target.dataset.unopt; if (k) ctx.send("uno:opt", { key: k, on: e.target.checked }); });
  function onState(s) {
    const g = s.game;
    if (!g || g.phase !== "play" || g.turn !== s.me || (pick && !(g.hand || []).includes(pick.card))) pick = null;
  }
  return { game, click, onState, after, cardHTML, back };
};
