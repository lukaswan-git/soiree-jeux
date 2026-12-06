// Interface de Wajin Uno : table, pioche et défausse, main, choix de couleur, annonce « Uno » et scores.
// Les règles sont appliquées par le serveur (server/games/uno.js) ; ici, on affiche et on envoie les choix.
window.UnoUI = ctx => {
  const { esc, av } = ctx;
  const S = () => ctx.state();

  // ---------- Les cartes ----------
  const COL = { r: ["#E5484D", "Rouge"], y: ["#F0B000", "Jaune"], g: ["#1FA36A", "Vert"], b: ["#2F6FE0", "Bleu"], w: ["#1F1B24", "Joker"] };
  const NAME = { skip: "Passe", rev: "Inversion", d2: "+2", wild: "Joker", d4: "+4" };
  const info = id => { const [c, v] = String(id).split("-"); return { c, v }; };
  const cardName = id => { const { c, v } = info(id); return c === "w" ? NAME[v] : `${/^\d$/.test(v) ? v : NAME[v]} ${COL[c][1].toLowerCase()}`; };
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
    const { c, v } = info(id), k = "un" + (++uid), small = w >= 60;
    const lbl = /^\d$/.test(v) ? v : v === "skip" ? "⊘" : v === "rev" ? "⇄" : v === "d2" ? "+2" : v === "d4" ? "+4" : "★";
    const corner = `<text x="18" y="${small ? 44 : 60}" font-size="${small ? 34 : 54}" fill="#fff" font-family="Archivo Black,Anton,Impact,sans-serif">${lbl}</text>`;
    if (c === "w") {
      const ring = chosen ? `<rect x="6" y="6" width="228" height="348" rx="22" fill="none" stroke="${COL[chosen][0]}" stroke-width="12"/>` : "";
      const big = v === "d4" ? `${rosace(120, 176, 74)}<text x="120" y="318" font-size="96" text-anchor="middle" fill="#fff" font-family="Archivo Black,Anton,Impact,sans-serif">+4</text>` : rosace(120, 186, 88);
      return `<svg class="unsvg" viewBox="0 0 240 360" aria-hidden="true"><rect width="240" height="360" fill="${COL.w[0]}"/>${big}${small ? corner : ""}
        ${small ? `<text x="224" y="344" text-anchor="end" font-size="13" font-weight="800" letter-spacing="2.4" fill="#fff" opacity=".8" font-family="Plus Jakarta Sans,sans-serif">${v === "d4" ? "JOKER +4" : "JOKER"}</text>` : ""}${ring}</svg>`;
    }
    const col = COL[c][0], yl = 236, yr = 150;
    return `<svg class="unsvg" viewBox="0 0 240 360" aria-hidden="true"><defs><clipPath id="${k}o"><polygon points="0,0 240,0 240,${yr} 0,${yl}"/></clipPath><clipPath id="${k}w"><polygon points="0,${yl} 240,${yr} 240,360 0,360"/></clipPath></defs>
      <rect width="240" height="360" fill="#fff"/><polygon points="0,0 240,0 240,${yr} 0,${yl}" fill="${col}"/>
      <g clip-path="url(#${k}o)">${sym(v, "#fff")}</g><g clip-path="url(#${k}w)">${sym(v, col)}</g>${small ? corner : ""}
      ${small ? `<text x="224" y="344" text-anchor="end" font-size="13" font-weight="800" letter-spacing="2.4" fill="${col}" font-family="Plus Jakarta Sans,sans-serif">${(/^\d$/.test(v) ? COL[c][1] : NAME[v] + " · " + COL[c][1]).toUpperCase()}</text>` : ""}</svg>`;
  }
  const cardHTML = (id, o = {}) => `<div class="uncard ${o.cls || ""}" style="--w:${o.w || 96}px" role="img" aria-label="${esc(cardName(id))}">${cardSVG(id, o.w || 96, o.chosen)}</div>`;
  const back = w => `<div class="uncard unback" style="--w:${w}px" aria-hidden="true"><svg class="unsvg" viewBox="0 0 240 360"><rect width="240" height="360" fill="#1F1B24"/><rect x="16" y="16" width="208" height="328" rx="18" fill="none" stroke="#F0B000" stroke-width="5" opacity=".9"/>
    <g transform="rotate(-28 120 180)"><text x="120" y="168" text-anchor="middle" font-size="44" fill="#fff" font-family="Archivo Black,Anton,Impact,sans-serif">WAJIN</text><text x="120" y="232" text-anchor="middle" font-size="68" fill="#F0B000" font-family="Archivo Black,Anton,Impact,sans-serif">UNO</text></g></svg></div>`;

  // ---------- État local ----------
  let pick = null; // carte en attente d'un choix : { card, need: "color" | "target" }

  // ---------- Salon ----------
  const OPTS = [["stack", "Cumul des +2 et +4", "On peut renvoyer un +2 sur un +2, et un +4 sur un +2 ou un +4 : le suivant pioche le total."],
    ["challenge", "Contester un +4", "Si le +4 était un bluff (le poseur avait la couleur), c'est lui qui pioche 4. Sinon, le contestataire pioche 6."],
    ["sevenZero", "Règle du 7 et du 0", "Un 7 fait échanger ta main avec le joueur de ton choix, un 0 fait tourner toutes les mains."],
    ["drawUntil", "Pioche jusqu'à jouer", "Quand tu ne peux pas jouer, tu pioches jusqu'à tomber sur une carte jouable."]];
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
  function seats(s) {
    const g = s.game;
    return `<div class="seats">${g.players.map(p => {
      const turn = g.phase === "play" && g.turn === p.pid;
      const catchBtn = g.vuln === p.pid && p.pid !== s.me && g.inGame ? `<button class="btn sm uncatch" data-act="uncatch" data-id="${esc(p.pid)}">Contre-Uno !</button>` : "";
      return `<div class="seat ${turn ? "turn" : ""} ${p.on ? "" : "off"}"><div class="backs">${Array.from({ length: Math.min(p.cards, 7) }, () => back(26)).join("")}</div>
        <div class="who glass">${av(p.av, 38)}<span><b>${esc(p.pid === s.me ? "Toi" : p.name)}</b><small>${p.cards} carte${p.cards > 1 ? "s" : ""}${p.called && p.cards === 1 ? ' · <b class="unocall">UNO !</b>' : ""}</small></span></div>${catchBtn}</div>`;
    }).join("")}</div>`;
  }
  function center(s) {
    const g = s.game, mine = g.turn === s.me && g.phase === "play";
    const canDraw = mine && !g.drawn;
    const pile = `<button class="unpile" data-act="undraw" ${canDraw ? "" : "disabled"} aria-label="Piocher">${back(92)}<span class="small">${g.stack > 0 && mine ? `Piocher ${g.stack}` : canDraw ? "Piocher" : "Pioche"} · ${g.deck}</span></button>`;
    const under = g.under.map((c, i) => `<div class="ununder" style="transform:rotate(${[-9, 6, -3][i % 3]}deg) translate(${[-6, 5, -2][i % 3]}px,${[3, -2, 1][i % 3]}px)">${cardHTML(c, { w: 112 })}</div>`).join("");
    const dirIcon = `<span class="undir ${g.dir < 0 ? "ccw" : ""}" title="Sens du jeu" aria-label="Sens : ${g.dir > 0 ? "horaire" : "anti-horaire"}"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
    const colTag = `<span class="uncol" style="--c:${COL[g.color][0]}"><i></i>${COL[g.color][1]}</span>`;
    return `<div class="uncenter"><div class="unpiles">${pile}<div class="undisc">${under}<div class="untop" id="untop">${cardHTML(g.top, { w: 112, chosen: info(g.top).c === "w" ? g.color : null })}</div></div></div>
      <div class="uninfo">${colTag}${dirIcon}${g.stack > 0 ? `<span class="badge unstack">+${g.stack} à piocher</span>` : ""}</div>
      <div class="unlog">${g.log.slice(-3).map((l, i, a) => `<p class="${i === a.length - 1 ? "" : "old"}">${esc(l)}</p>`).join("")}</div></div>`;
  }
  function action(s) {
    const g = s.game, timer = ctx.timerHTML(), mine = g.turn === s.me && g.phase === "play";
    const me = g.players.find(p => p.pid === s.me) || {};
    const unoBtn = g.inGame && g.hand && (g.hand.length === 1 ? !me.called : g.hand.length === 2 && mine && !me.called) ? `<button class="btn unobtn" data-act="uncall">UNO !</button>` : "";
    if (pick && pick.need === "color") return `<div class="stackc"><b>Quelle couleur pour ton ${info(pick.card).v === "d4" ? "+4" : "Joker"} ?</b><div class="row">${["r", "y", "g", "b"].map(c => `<button class="uncolb" style="--c:${COL[c][0]}" data-act="uncolor" data-c="${c}">${COL[c][1]}</button>`).join("")}<button class="linkbtn" data-act="unpickno">Annuler</button></div></div>`;
    if (pick && pick.need === "target") return `<div class="stackc"><b>Le 7 : avec qui échanges-tu ta main ?</b><div class="row">${g.players.filter(p => p.pid !== s.me).map(p => `<button class="btn ghost" data-act="untarget" data-id="${esc(p.pid)}">${esc(p.name)} (${p.cards})</button>`).join("")}<button class="linkbtn" data-act="unpickno">Annuler</button></div></div>`;
    if (!mine) return `<div class="row">${timer}<b>${g.inGame ? "Au tour de " + esc(nameOf(s, g.turn)) : "Tu regardes la partie"}</b>${unoBtn}</div>`;
    let msg = "À toi de jouer : pose une carte de la même couleur ou du même symbole, ou pioche.", btns = "";
    if (g.stack > 0) {
      msg = g.opts.stack ? `Tu dois piocher ${g.stack} cartes, ou renvoyer avec un ${g.stackType === "d2" ? "+2 ou un +4" : "+4"}.` : `Tu as reçu un +4.`;
      btns = `<button class="btn" data-act="undraw">Piocher ${g.stack}</button>${g.canChallenge ? `<button class="btn ghost" data-act="unchal">Contester le +4</button>` : ""}`;
    } else if (g.drawn) { msg = "Tu peux jouer la carte piochée, ou passer."; btns = `<button class="btn ghost" data-act="unpass">Passer</button>`; }
    else if (!g.playable.length) { msg = "Aucune carte ne se pose : pioche."; btns = `<button class="btn" data-act="undraw">Piocher</button>`; }
    return `<div class="row">${timer}<b>${msg}</b>${btns}${unoBtn}</div>`;
  }
  function hand(s) {
    const g = s.game;
    if (!g.inGame) return "";
    const mine = g.turn === s.me && g.phase === "play";
    const rank = c => { const { c: k, v } = info(c); return "rygbw".indexOf(k) * 100 + (/^\d$/.test(v) ? +v : { skip: 10, rev: 11, d2: 12, wild: 13, d4: 14 }[v]); };
    const sorted = [...g.hand].sort((a, b) => rank(a) - rank(b));
    return `<div class="hand unhand">${sorted.map((c, i) => {
      const can = mine && g.playable.includes(c), gap = i > 0 && info(sorted[i - 1]).c !== info(c).c ? "catgap" : "";
      return `<button class="hc ${mine && !can ? "dim" : ""} ${can ? "can" : ""} ${g.drawn === c ? "new" : ""} ${pick && pick.card === c ? "sel" : ""} ${gap}" data-act="unplay" data-card="${esc(c)}" ${mine && !can ? 'aria-disabled="true"' : ""} aria-label="${esc(cardName(c))}">${cardHTML(c, { w: 92 })}</button>`;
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
  function game(s) {
    const g = s.game;
    if (g.phase === "lobby") return lobby(s);
    const head = `<div class="wkhead"><div class="row"><span class="wkt-title">WAJIN UNO</span><span class="badge">Manche ${g.round} / ${g.rounds}</span><span class="badge">Partie ${esc(s.code)}</span></div><div class="row spills"><span class="small mut" style="font-weight:800;letter-spacing:2px">SCORES</span>${scorePills(s)}</div></div>`;
    if (g.phase === "roundEnd" || g.phase === "end") return head + roundEnd(s);
    return head + `<div class="wkt unot">${seats(s)}${center(s)}<div class="actbar">${action(s)}</div><div class="mine"><div class="minehead"><b>Ta main</b>${g.inGame ? `<span class="small mut">${g.hand.length} carte${g.hand.length > 1 ? "s" : ""}</span>` : ""}</div>${hand(s)}</div></div>`;
  }

  // ---------- Clics ----------
  function click(act, b) {
    const s = S(), g = s && s.game;
    if (act === "unplay") {
      const c = b.dataset.card;
      if (!g || g.phase !== "play" || g.turn !== s.me || !g.playable.includes(c)) return true;
      const { c: col, v } = info(c);
      if (col === "w") { pick = { card: c, need: "color" }; ctx.paint(); return true; }
      if (v === "7" && g.opts.sevenZero) { pick = { card: c, need: "target" }; ctx.paint(); return true; }
      pick = null; ctx.send("uno:play", { card: c }); return true;
    }
    if (act === "uncolor") { if (pick) ctx.send("uno:play", { card: pick.card, color: b.dataset.c }); pick = null; return true; }
    if (act === "untarget") { if (pick) ctx.send("uno:play", { card: pick.card, target: b.dataset.id }); pick = null; return true; }
    if (act === "unpickno") { pick = null; ctx.paint(); return true; }
    if (act === "undraw") { pick = null; ctx.send("uno:draw"); return true; }
    if (act === "unpass") { ctx.send("uno:pass"); return true; }
    if (act === "unchal") { ctx.send("uno:challenge"); return true; }
    if (act === "uncall") { ctx.send("uno:call"); return true; }
    if (act === "uncatch") { ctx.send("uno:catch", b.dataset.id); return true; }
    if (act === "unnext") { ctx.send("uno:next"); return true; }
    return false;
  }
  document.addEventListener("change", e => { const k = e.target.dataset && e.target.dataset.unopt; if (k) ctx.send("uno:opt", { key: k, on: e.target.checked }); });
  function onState(s) {
    const g = s.game;
    if (!g || g.phase !== "play" || g.turn !== s.me || (pick && !(g.hand || []).includes(pick.card))) pick = null;
  }
  return { game, click, onState, cardHTML, back };
};
