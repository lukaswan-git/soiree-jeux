// Interface de Wajin Tarot : table en perspective, enchères, chien, écart, plis et décompte.
// Les règles sont appliquées par le serveur (server/games/tarot.js) ; ici, on affiche et on envoie les choix.
window.TarotUI = ctx => {
  const { esc, av } = ctx;
  const S = () => ctx.state();

  // ---------- Les cartes (style « Nuit », comme Wajin Uno) ----------
  const INK = "#141216", SANS = 'font-family="Plus Jakarta Sans,sans-serif"', ANTON = 'font-family="Anton,Impact,sans-serif"';
  const TRUMP = "#FFFFFF", GOLD = "#FFD27A";
  const SUIT = { s: ["#5B93FF", "pique", "♠"], h: ["#F2575F", "cœur", "♥"], c: ["#2DBD7E", "trèfle", "♣"], d: ["#F5B916", "carreau", "♦"] };
  const FACE = { 11: ["V", "Valet"], 12: ["C", "Cavalier"], 13: ["D", "Dame"], 14: ["R", "Roi"] };
  const suit = c => c === "ex" ? "ex" : c[0], num = c => c === "ex" ? 0 : +c.slice(1);
  const isTrump = c => suit(c) === "a", isBout = c => c === "ex" || c === "a1" || c === "a21";
  // Atouts : carte blanche, écriture noire. Les couleurs et l'Excuse restent sur fond noir.
  const colOf = c => isTrump(c) ? INK : c === "ex" ? GOLD : SUIT[suit(c)][0];
  function cardName(c) {
    if (c === "ex") return "l'Excuse";
    const n = num(c);
    if (isTrump(c)) return n === 1 ? "le Petit (1 d'atout)" : `${n} d'atout`;
    return `${FACE[n] ? FACE[n][1] : n === 1 ? "As" : n} de ${SUIT[suit(c)][1]}`;
  }
  // Signes des couleurs, centrés sur 0,0.
  const sign = (s, x, y, k, col, w, fill = INK) => {
    const st = `fill="${fill}" stroke="${col}" stroke-width="${w / k}" stroke-linejoin="round"`, stem = `<path d="M0,16 L-14,48 H14 Z" ${st}/>`;
    const body = s === "h" ? `<path d="M0,44 C-64,0 -48,-44 -22,-44 C-8,-44 0,-32 0,-24 C0,-32 8,-44 22,-44 C48,-44 64,0 0,44 Z" ${st}/>`
      : s === "s" ? stem + `<path d="M0,-48 C-60,-4 -50,32 -24,32 C-11,32 -3,25 0,16 C3,25 11,32 24,32 C50,32 60,-4 0,-48 Z" ${st}/>`
      : s === "d" ? `<path d="M0,-50 L37,0 L0,50 L-37,0 Z" ${st}/>`
      : stem + [[0, -24], [-23, 10], [23, 10]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="21" ${st}/>`).join("") + `<g fill="${fill}">${[[0, -24], [-23, 10], [23, 10]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="${21 - w / k / 2}"/>`).join("")}<path d="M-9,-8 H9 L12,14 H-12 Z"/></g>`;
    return `<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`;
  };
  // Dessins au trait : Valet (chapeau à plume), Cavalier (cheval), Dame (diadème), Roi (couronne), Excuse (bonnet du fou).
  const dots = (l, r) => l.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("");
  const ART = {
    11: `<path d="M50,206 C84,188 156,188 190,206 C168,226 72,226 50,206 Z"/><path d="M78,196 C74,150 92,126 124,128 C152,130 164,160 162,196"/><path d="M79,178 C104,168 138,168 162,178"/><path d="M146,168 C150,122 172,92 206,84 C208,122 188,154 146,168 Z M150,162 C166,138 182,114 200,94"/>`,
    12: `<path d="M84,228 C84,196 104,184 106,162 C92,168 78,178 66,178 C54,176 50,162 58,152 C72,138 82,116 104,108 L108,84 L126,104 C164,112 180,158 172,228 Z"/><path d="M126,104 C150,126 158,170 152,228"/><path d="M74,240 H182"/>${dots([[102, 132]], 4)}`,
    13: `<path d="M56,214 C52,182 54,160 60,146 C72,150 82,162 88,176 C92,150 104,128 120,116 C136,128 148,150 152,176 C158,162 168,150 180,146 C186,160 188,182 184,214 C142,200 98,200 56,214 Z"/><path d="M58,230 C98,216 142,216 182,230"/><path d="M120,148 L130,166 L120,184 L110,166 Z"/>${dots([[60, 136], [120, 104], [180, 136]], 7)}`,
    14: `<path d="M62,212 L48,134 L86,164 L120,112 L154,164 L192,134 L178,212 Z"/><path d="M62,230 H178"/><path d="M120,104 V78 M109,89 H131"/><path d="M120,166 L131,182 L120,198 L109,182 Z"/>${dots([[48, 124], [192, 124]], 7)}`,
    ex: `<path d="M76,212 C78,176 70,146 50,146 C38,146 32,156 32,170 C18,132 40,102 72,110 C88,114 98,128 102,146 C102,122 108,104 120,90 C132,104 138,122 138,146 C142,128 152,114 168,110 C200,102 222,132 208,170 C208,156 202,146 190,146 C170,146 162,176 164,212 Z"/><path d="M74,230 H166"/><path d="M102,146 C106,170 106,192 104,212 M138,146 C134,170 134,192 136,212"/>${dots([[32, 181], [120, 79], [208, 181]], 10)}`
  };
  const rays = (n, col) => Array.from({ length: n }, (_, i) => { const a = (i / n * 360 - 90) * Math.PI / 180, p = r => `${(120 + r * Math.cos(a)).toFixed(1)},${(180 + r * Math.sin(a)).toFixed(1)}`; return `<path d="M${p(84)} L${p(99)}" stroke="${col}" stroke-width="5" stroke-linecap="round"/>`; }).join("");
  function cardSVG(c, w) {
    const col = colOf(c), n = num(c), s = suit(c), t = c === "ex" ? "★" : FACE[n] && !isTrump(c) ? FACE[n][0] : n;
    const label = (x, sp = 5) => w >= 74 ? `<text x="120" y="296" text-anchor="middle" font-size="17" font-weight="600" letter-spacing="${sp}" fill="${col}" ${SANS}>${x}</text>` : "";
    const big = (y, fz) => `<text x="120" y="${y}" text-anchor="middle" font-size="${fz}" fill="none" stroke="${col}" stroke-width="3.5" ${ANTON}>${n}</text>`;
    let mid;
    if (c === "ex") mid = `<g fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${ART.ex}</g>${label("EXCUSE")}`;
    else if (s === "a") mid = rays(n, col) + `<text x="120" y="222" text-anchor="middle" font-size="112" fill="none" stroke="${col}" stroke-width="3.5" ${ANTON}>${n}</text>`;
    else if (FACE[n]) mid = `<g fill="none" stroke="${col}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${ART[n]}</g>${label(FACE[n][1].toUpperCase())}`;
    else mid = big(218, 150) + sign(s, 120, 266, .46, col, 3.5);
    // Coin : valeur et couleur bien lisibles, car les cartes de la main se chevauchent.
    const one = `<text x="38" y="58" text-anchor="middle" font-size="${String(t).length > 1 ? 43 : 48}" font-weight="700" fill="${col}" letter-spacing="-2" ${SANS}>${t}</text>` +
      (SUIT[s] ? sign(s, 38, 92, .42, col, 3, col) : s === "a" ? `<path d="M38,76 L43,88 L55,93 L43,98 L38,110 L33,98 L21,93 L33,88 Z" fill="${col}"/>` : "");
    const edge = isBout(c) ? `<rect x="5" y="5" width="230" height="350" rx="22" fill="none" stroke="${s === "a" ? "#E3A72B" : GOLD}" stroke-width="${s === "a" ? 8 : 5}" opacity=".9"/>` : "";
    return `<svg class="unsvg" viewBox="0 0 240 360" aria-hidden="true"><rect width="240" height="360" fill="${s === "a" ? "#fff" : INK}"/>${mid}${one}<g transform="rotate(180 120 180)">${one}</g>${edge}</svg>`;
  }
  const cardHTML = (c, o = {}) => `<div class="wcard wnum tacard ${isTrump(c) ? "atout" : ""} ${o.cls || ""}" style="--w:${o.w || 96}px" role="img" aria-label="${esc(cardName(c))}">${cardSVG(c, o.w || 96)}</div>`;
  // Dos : le « W » en quatre traits, comme Wajin Uno.
  const backSVG = w => `<svg class="unsvg" viewBox="0 0 240 360" aria-hidden="true"><rect width="240" height="360" fill="${INK}"/>${[["M58,126 L86,234", "h"], ["M86,234 L120,148", "d"], ["M120,148 L154,234", "c"], ["M154,234 L182,126", "s"]].map(([d, q]) => `<path d="${d}" stroke="${SUIT[q][0]}" stroke-width="9" stroke-linecap="round"/>`).join("")}${w >= 74 ? `<text x="120" y="290" text-anchor="middle" font-size="15" letter-spacing="4" font-weight="600" fill="#fff" opacity=".85" ${SANS}>WAJIN TAROT</text>` : ""}</svg>`;
  const back = (w, st = "") => `<div class="wback taback" style="--w:${w}px${st}" aria-hidden="true">${backSVG(w)}</div>`;

  // ---------- Textes ----------
  const BID = { petite: ["Petite", "Tu prends le chien. Points × 1."], garde: ["Garde", "Tu prends le chien. Points × 2."], sans: ["Garde sans", "Le chien reste caché, mais compte pour toi. Points × 4."], contre: ["Garde contre", "Le chien reste caché et compte pour la défense. Points × 6."] };
  const ORDER = ["petite", "garde", "sans", "contre"], HF = { 1: "simple", 2: "double", 3: "triple" };
  const sgn = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n), dec = n => String(n).replace(".", ",");
  const nameOf = (s, id) => (s.game.players.find(p => p.pid === id) || {}).name || "?";
  const isTurn = (g, p) => g.turn === p.pid;

  // ---------- État local ----------
  let sel = [], slam = false, openRecap = null, hfOpen = false, hfSeen = "", hfT = 0, whyOn = "", whyT = 0;

  // ---------- Salon ----------
  function lobby(s) {
    const g = s.game, h = s.isHost, n = s.players.filter(p => p.on).length;
    const chip = v => `<button class="thchip ${v === g.opt.count ? "on" : ""}" data-act="tacount" data-v="${v}" aria-pressed="${v === g.opt.count}" ${h ? "" : "disabled"}>${v ? v + " donnes" : "Sans limite"}</button>`;
    const pb = n < 3 ? "Il faut au moins 3 joueurs." : n > 5 ? "5 joueurs maximum." : "";
    return ctx.lobbyTop(s, "Wajin Tarot") + `<div class="opts"><div class="drlopt"><b>Nombre de donnes</b><div class="thchips">${g.counts.map(chip).join("")}</div>
        <span class="small mut">${g.opt.count ? "Après la dernière donne, le plus gros total gagne." : "L'hôte arrête la partie quand il veut, à la fin d'une donne."}</span></div>
      <div class="drlopt"><b>Selon le nombre de joueurs</b><span class="small mut">${n === 5 ? "À 5 : 15 cartes chacun. Le preneur appelle un roi, et son partenaire reste secret jusqu'à ce que ce roi soit joué." : n === 4 ? "À 4 : 18 cartes chacun, le preneur joue seul contre les trois autres." : n === 3 ? "À 3 : 24 cartes chacun, le preneur joue seul contre les deux autres." : "De 3 à 5 joueurs. À 5, le preneur appelle un roi et joue avec un partenaire secret."}</span></div></div>` +
      ctx.lobbyGo(h ? `<button class="btn" data-act="ostart" ${pb ? "disabled" : ""}>Lancer la partie</button>${pb ? `<p class="small mut">${pb}</p>` : ""}` : `<p class="note">En attente que l'hôte lance la partie…</p>`);
  }

  // ---------- Table ----------
  const wide = () => matchMedia("(min-width:821px)").matches;
  const ROLE = { taker: "Preneur", partner: "Avec", def: "Défense" };
  function roleOf(g, pid) {
    if (!g.taker || g.phase === "bid") return null;
    if (pid === g.taker) return "taker";
    return g.partner === pid ? "partner" : g.n < 5 || g.partnerKnown ? "def" : null;
  }
  function pInfo(g, p) {
    if (g.phase === "bid") return p.bid ? (p.bid === "passe" ? "Passe" : `<b class="wkpn">${BID[p.bid][0]}</b>`) : g.turn === p.pid ? (p.pid === S().me ? "à toi" : "réfléchit…") : "attend";
    const r = roleOf(g, p.pid);
    return `${r ? `<em class="tarole ${r}">${ROLE[r]}</em>` : ""}Plis <b class="wkpn">${p.tricks}</b>`;
  }
  function phiOf(s, pid) {
    const ids = s.game.players.map(p => p.pid), n = ids.length, me = s.game.inGame ? ids.indexOf(s.me) : -1;
    if (pid === s.me && me >= 0) return 90;
    const k = me < 0 ? ids.indexOf(pid) : ((ids.indexOf(pid) - me) % n + n) % n - 1, m = me < 0 ? n : n - 1;
    return 150 + (k + .5) / m * 240;
  }
  const wonStack = p => `<div class="wkpwon" data-won="${esc(p.pid)}">${Array.from({ length: Math.min(p.tricks, 6) }, (_, i) => `<i style="--j:${i}"></i>`).join("")}</div>`;
  function seatP(s, p) {
    const g = s.game, phi = phiOf(s, p.pid), a = phi * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a), side = c < -.35 ? "l" : c > .35 ? "r" : "t";
    const FW = Math.round(Math.min(66, innerHeight * .072) * (1 + .28 * sn)), k = Math.min(p.cards, 11), mid = (k - 1) / 2, AV = Math.round(innerHeight * .066);
    const fan = Array.from({ length: k }, (_, i) => back(FW, `;--fi:${(i - mid).toFixed(2)};--fy:${(((i - mid) ** 2) * FW * .006).toFixed(1)}px`)).join("");
    return `<div class="wkpseat ${side} ${isTurn(g, p) ? "turn" : ""} ${p.on ? "" : "off"}" data-seat="${esc(p.pid)}" data-phi="${phi}" style="--fw:${FW}px">
      <div class="wkptag"><div class="wkpav" style="--av:${AV}px">${av(p.av, AV)}</div><div class="wkptagl"><b>${esc(p.name)}</b><span>${pInfo(g, p)}${p.on ? "" : " · absent"}</span></div>${wonStack(p)}</div>
      <div class="wkpfanp"><div class="wkpfan" style="--ov:${(-FW * .76).toFixed(1)}px">${fan}</div></div></div>`;
  }
  function floorSVG() {
    const facets = Array.from({ length: 16 }, (_, i) => { const a = i * 22.5 * Math.PI / 180, b = (i * 22.5 + 11.25) * Math.PI / 180; return `<path d="M0,0 L${(98 * Math.cos(a)).toFixed(1)},${(98 * Math.sin(a)).toFixed(1)} L${(98 * Math.cos(b)).toFixed(1)},${(98 * Math.sin(b)).toFixed(1)} Z"/>`; }).join("");
    return `<svg viewBox="-100 -100 200 200" aria-hidden="true"><defs>
      <radialGradient id="taglow"><stop offset="0" style="stop-color:var(--lc)" stop-opacity=".9"/><stop offset=".45" style="stop-color:var(--lc)" stop-opacity=".4"/><stop offset="1" style="stop-color:var(--lc)" stop-opacity="0"/></radialGradient>
      <radialGradient id="taglow2"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".5" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
      <circle r="99" fill="url(#taglow)" class="wkpfglow"/><circle r="62" fill="url(#taglow2)"/><g fill="#fff" opacity=".07">${facets}</g>
      <circle r="96" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/><circle r="91" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".8" stroke-dasharray="2 3"/><circle r="58" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1"/></svg>`;
  }
  // Pli affiché : celui en cours, sinon le dernier tant qu'il n'a pas rejoint la pile de son gagnant.
  function trickState(s) {
    const g = s.game; let cards = g.trick, win = g.winning, msg = "";
    if (!cards.length && g.lastTrick) {
      const k = g.id + "-" + g.lastTrick.n; cards = g.lastTrick.cards; win = g.lastTrick.winner;
      if (gathered.has(k)) cards = []; else flyKey = k;
      msg = `${g.phase === "reveal" ? "Dernier pli" : "Pli"} pour ${win === s.me ? "toi" : esc(nameOf(s, win))}`;
    } else if (g.phase === "play") msg = g.lead ? (g.lead === "a" ? "Atout demandé" : `Couleur demandée : ${SUIT[g.lead][1]}`) : g.turn === s.me ? "À toi de commencer le pli" : `${esc(nameOf(s, g.turn))} commence le pli`;
    return { cards, win, msg };
  }
  function starHTML(s, T) {
    const g = s.game, { cards, win } = T, N = g.n;
    const CW = Math.round(Math.max(56, Math.min(innerHeight * .2, innerWidth * .56 / (N * 1.1)))), step = CW * 1.1;
    const at = (pid, i, cls, inner, label) => { const a = phiOf(s, pid) * Math.PI / 180; return `<div class="wkpsc ${cls}" data-pid="${esc(pid)}" style="--x:${((i - (N - 1) / 2) * step).toFixed(1)}px;--y:0px;--fx:${(Math.cos(a) * innerWidth * .3).toFixed(0)}px;--fy:${(Math.sin(a) * innerHeight * .3).toFixed(0)}px;z-index:${i + 1}"><div class="wkprot">${inner}</div><span class="wkpname">${label}</span></div>`; };
    const who = pid => esc(pid === s.me ? "Toi" : nameOf(s, pid));
    const out = cards.map((e, i) => at(e.pid, i, e.pid === win ? "win" : "", cardHTML(e.c, { w: CW }), who(e.pid)));
    if (g.phase === "play" && (g.trick.length || !g.lastTrick)) out.push(at(g.turn, g.trick.length, "ghost", `<div class="wkpghost" style="--w:${CW}px"></div>`, g.turn === s.me ? "À toi…" : who(g.turn) + "…"));
    return `<div class="wkpstar" id="tastar" style="--cw:${CW}px">${out.join("")}</div>`;
  }
  const rank = c => c === "ex" ? 999 : ["s", "h", "c", "d", "a"].indexOf(suit(c)) * 100 + num(c);
  function handCards(s) {
    const g = s.game, mine = g.phase === "play" && g.turn === s.me, disc = g.phase === "ecart" && g.need && g.turn === s.me;
    return [...g.hand].sort((a, b) => rank(a) - rank(b)).map(c => {
      const can = mine ? g.playable.includes(c) : disc ? g.canDiscard.includes(c) : false, dim = (mine || disc) && !can;
      const why = !dim ? "" : mine ? g.why : isBout(c) ? "Un bout ne va jamais à l'écart." : num(c) === 14 && !isTrump(c) ? "Un roi ne va jamais à l'écart." : "Un atout va à l'écart seulement si tu n'as pas assez d'autres cartes.";
      return { c, can, dim, why, sel: disc && sel.includes(c), fresh: disc && g.dog && g.dog.includes(c), act: disc ? "tadisc" : "taplay" };
    });
  }
  const handBtn = (x, w, st = "") => `<button ${st ? `style="${st}"` : ""} class="hc ${x.dim ? "dim" : ""} ${x.can ? "can" : ""} ${x.sel ? "sel" : ""} ${x.fresh ? "new" : ""}" data-act="${x.act}" data-card="${esc(x.c)}" ${x.dim ? 'aria-disabled="true"' : ""} aria-label="${esc(cardName(x.c))}">${cardHTML(x.c, { w })}${x.why ? `<div class="wtip small-tip" role="tooltip"><p>${esc(x.why)}</p></div>` : ""}</button>`;
  function handP(s) {
    if (!s.game.inGame) return "";
    const l = handCards(s), n = l.length, mid = (n - 1) / 2, m = Math.max(1, mid);
    const CW = Math.round(Math.min(132, Math.max(92, innerHeight * .15)) * (n > 18 ? .9 : 1));
    return `<div class="wkphand tahand" style="--cw:${CW}px;--rot:${Math.min(2.2, 7 / m).toFixed(3)}deg;--arc:${Math.min(1.4, 20 / (m * m)).toFixed(3)}px">${l.map((x, i) => handBtn(x, CW, `--i:${i - mid};--i2:${((i - mid) ** 2).toFixed(2)};z-index:${i + 1}`)).join("")}</div>`;
  }

  // ---------- Ce que je dois faire ----------
  const row = l => `<div class="tarow">${l}</div>`;
  const hide = `<span class="small mut">Il sera montré à la fin de la donne.</span>`;
  function dogRow(g, w) { return g.dog ? row(g.dog.map(c => cardHTML(c, { w })).join("")) : row(Array.from({ length: g.dogN }, () => back(w)).join("")); }
  function panel(s) {
    const g = s.game, timer = ctx.timerHTML(), me = g.turn === s.me, DW = Math.round(Math.min(92, innerHeight * .105));
    const note = g.notice ? `<p class="tanote">${esc(g.notice)}</p>` : "";
    if (g.phase === "bid") {
      const cur = g.bid ? ORDER.indexOf(g.bid) : -1, top = g.bid ? `Plus haute enchère : <b>${BID[g.bid][0]}</b> (${g.best === s.me ? "toi" : esc(nameOf(s, g.best))})` : "Personne n'a encore pris.";
      return `<div class="bidbox">${note}<div class="row">${timer}<b class="big">${me ? "À toi : tu prends ou tu passes ?" : `${esc(nameOf(s, g.turn))} réfléchit…`}</b></div><span class="small">${top}</span>
        ${me ? `<div class="tabids">${ORDER.map((b, i) => `<button class="tabid" data-act="tabid" data-b="${b}" ${i <= cur ? "disabled" : ""}><b>${BID[b][0]}</b><small>${BID[b][1]}</small></button>`).join("")}</div><button class="btn ghost" data-act="tabid" data-b="passe">Je passe</button>` : ""}</div>`;
    }
    if (g.phase === "call") return `<div class="bidbox"><div class="row">${timer}<b class="big">${me ? "Quelle carte appelles-tu ?" : `${esc(nameOf(s, g.turn))} appelle un roi…`}</b></div>
      ${me ? `${row(g.callable.map(c => `<button class="tacall" data-act="tacall" data-card="${c}" aria-label="Appeler ${esc(cardName(c))}">${cardHTML(c, { w: DW + 8 })}</button>`).join(""))}<span class="small mut">Celui qui a cette carte joue avec toi, en secret. Si elle est chez toi ou dans le chien, tu joues seul.</span>` : ""}</div>`;
    // Écart
    const call = g.called ? `<span class="small">Carte appelée : <b>${esc(cardName(g.called))}</b></span>` : "";
    const sl = `<label class="taslam"><input type="checkbox" class="tgl" data-act="taslam" ${slam ? "checked" : ""}><span><b>J'annonce le chelem</b><small class="mut">Gagner tous les plis : +400, ou −200 si tu rates.</small></span></label>`;
    if (!me) return `<div class="bidbox"><div class="row">${timer}<b class="big">${g.need ? `${esc(nameOf(s, g.turn))} fait son écart…` : `${esc(nameOf(s, g.turn))} joue une ${BID[g.bid][0].toLowerCase()}`}</b></div><span class="small"><b>Le chien</b></span>${dogRow(g, DW)}${g.need ? "" : hide}${call}</div>`;
    if (!g.need) return `<div class="bidbox"><div class="row">${timer}<b class="big">${BID[g.bid][0]} : le chien reste caché</b></div>${dogRow(g, DW * .7)}${sl}<button class="btn" data-act="taecart">Commencer la donne</button></div>`;
    return `<div class="bidbox"><div class="row">${timer}<b class="big">Mets ${g.need} cartes à l'écart</b></div><span class="small">Elles comptent pour toi. Les cartes du chien ont une étoile dans ta main. ${g.maxTrumps ? `Tu peux écarter jusqu'à ${g.maxTrumps} atout${g.maxTrumps > 1 ? "s" : ""}, montré${g.maxTrumps > 1 ? "s" : ""} à tous.` : ""}</span>
      ${row(Array.from({ length: g.need }, (_, i) => sel[i] ? `<button class="tacall" data-act="tadisc" data-card="${sel[i]}" aria-label="Reprendre ${esc(cardName(sel[i]))}">${cardHTML(sel[i], { w: DW * .8 })}</button>` : `<div class="wkpghost taslot" style="--w:${DW * .8}px"></div>`).join(""))}
      ${call}${sl}<button class="btn" data-act="taecart" ${sel.length !== g.need ? "disabled" : ""}>Valider mon écart (${sel.length}/${g.need})</button></div>`;
  }
  function action(s) {
    const g = s.game; if (g.phase !== "play") return "";
    const me = g.turn === s.me, hf = me && g.handful || [];
    return `<div class="row">${ctx.timerHTML()}<b>${whyOn && me ? esc(whyOn) : me ? "À toi de jouer" : "Au tour de " + esc(nameOf(s, g.turn))}</b></div>${hf.length ? `<div class="row tahf">${hf.map(h => `<button class="btn ghost" data-act="tahf" data-n="${h.lvl}">Montrer une poignée ${HF[h.lvl]} (+${h.pts})</button>`).join("")}</div>` : ""}`;
  }
  // Poignées annoncées : ouvertes quelques secondes pour tout le monde, puis à revoir d'un clic.
  const handfulPanel = s => hfOpen && s.game.handfuls.length ? `<div class="tahfp">${s.game.handfuls.map(h => `<div><b>${h.pid === s.me ? `Ta poignée ${HF[h.lvl]}` : `Poignée ${HF[h.lvl]} de ${esc(nameOf(s, h.pid))}`}</b>${row(h.cards.map(c => cardHTML(c, { w: 50 })).join(""))}</div>`).join("")}<button class="linkbtn" data-act="tahfopen">Fermer</button></div>` : "";

  function scorePills(s) {
    return [...s.game.players].sort((a, b) => b.score - a.score).map(p => `<span class="spill ${openRecap === p.pid ? "open" : ""}" tabindex="0" data-act="tarecap" data-id="${esc(p.pid)}">${esc(p.pid === s.me ? "Toi" : p.name)} <b>${p.score}</b>
      <span class="recap"><span class="rh"><b>${esc(p.name)}</b><span>${p.score} pts</span></span><table><thead><tr><th>Donne</th><th>Contrat</th><th>Rôle</th><th>Points</th></tr></thead><tbody>${p.hist.map(h => `<tr><td>${h.round}</td><td>${BID[h.bid][0]}</td><td>${ROLE[h.role]}</td><td class="${h.pts >= 0 ? "pos" : "neg"}">${sgn(h.pts)}</td></tr>`).join("") || '<tr class="mut"><td colspan="4">Première donne en cours</td></tr>'}</tbody></table></span></span>`).join("");
  }
  function head(s) {
    const g = s.game, b = x => `<span class="badge">${x}</span>`, play = g.phase === "play" || g.phase === "reveal";
    return `<div class="wkhead tahead"><div class="row"><span class="wkt-title">WAJIN TAROT</span>${b(g.rounds ? `Donne ${g.round} / ${g.rounds}` : `Donne ${g.round}`)}${play ? b(`Pli ${g.trickNo} / ${g.k}`) : ""}${g.taker ? `<span class="badge tacontract">${BID[g.bid][0]} · ${g.taker === s.me ? "toi" : esc(nameOf(s, g.taker))}${g.called ? ` + ${FACE[num(g.called)][1]} <i style="color:${SUIT[suit(g.called)][0]}">${SUIT[suit(g.called)][2]}</i>` : ""}${g.slam ? " · chelem annoncé" : ""}</span>` : ""}${g.handfuls.length && play ? `<button class="badge tahfb" data-act="tahfopen" aria-expanded="${hfOpen}">Poignée${g.handfuls.length > 1 ? "s" : ""}</button>` : ""}${b("Partie " + esc(s.code))}</div><div class="row spills">${scorePills(s)}</div></div>`;
  }
  // Mon rôle, rappelé à côté de mon nom ; le partenaire secret est le seul à voir le sien.
  function myInfo(g, p) { return g.secret ? `<em class="tarole partner">Avec le preneur (secret)</em>Plis <b class="wkpn">${p.tricks}</b>` : pInfo(g, p); }
  function table(s) {
    const g = s.game, meP = g.players.find(p => p.pid === s.me), T = trickState(s), pre = g.phase === "bid" || g.phase === "call" || g.phase === "ecart";
    const seats = g.players.filter(p => !(g.inGame && p.pid === s.me)).map(p => seatP(s, p)).join(""), AV = Math.round(innerHeight * .085);
    const lc = g.phase === "play" && g.lead ? (g.lead === "a" ? TRUMP : SUIT[g.lead][0]) : GOLD;
    const info = pre || !T.msg ? "" : `<div class="wkpinfo glass">${g.lead && g.phase === "play" ? `<i style="background:${lc}"></i>` : ""}<span>${T.msg}</span></div>`;
    const shown = g.phase === "play" && g.trickNo === 1 && g.shown.length ? `<div class="tahfp tashown"><div><b>Atouts mis à l'écart</b>${row(g.shown.map(c => cardHTML(c, { w: 50 })).join(""))}</div></div>` : "";
    const me = meP && g.inGame ? `<div class="wkpme ${isTurn(g, meP) ? "turn" : ""}"><div class="wkptag">${wonStack(meP)}<div class="wkptagl"><b>Toi</b><span>${myInfo(g, meP)}</span></div><div class="wkpav" style="--av:${AV}px">${av(meP.av, AV)}</div></div></div>` : "";
    return head(s) + `<div class="wkt wkp tat" id="tat" style="--lc:${lc}"><div class="wkpfloor" id="tafloor">${floorSVG()}</div>${info}${pre ? `<div class="wkpbid tapanel">${panel(s)}</div>` : starHTML(s, T)}${seats}
      ${pre ? "" : `<div class="actbar">${action(s)}</div>`}${me}${handP(s)}${handfulPanel(s) || shown}</div>`;
  }
  // Petit écran : version simple, avec les mêmes éléments que Wajin King.
  function small(s) {
    const g = s.game, T = trickState(s), pre = g.phase === "bid" || g.phase === "call" || g.phase === "ecart";
    const seats = g.players.map(p => `<div class="seat ${isTurn(g, p) ? "turn" : ""} ${p.on ? "" : "off"}"><div class="who glass">${av(p.av, 38)}<span><b>${esc(p.pid === s.me ? "Toi" : p.name)}</b><small>${p.pid === s.me ? myInfo(g, p) : pInfo(g, p)}</small></span></div></div>`).join("");
    const mid = pre ? `<div class="trick bidcenter">${panel(s)}</div>` : `<div class="trick"><div class="tmsg">${T.msg}</div><div class="slots">${T.cards.map(e => `<div class="slot">${cardHTML(e.c, { w: 84 })}<span class="tag ${e.pid === T.win ? "win" : ""}">${esc(e.pid === s.me ? "Toi" : nameOf(s, e.pid))}</span></div>`).join("")}</div></div><div class="actbar">${action(s)}</div>`;
    return head(s) + `<div class="wkt"><div class="seats">${seats}</div>${mid}${handfulPanel(s)}<div class="mine"><div class="minehead"><b>Ta main</b></div>${g.inGame ? `<div class="hand">${handCards(s).map(x => handBtn(x, 76)).join("")}</div>` : `<p class="note">Tu regardes la partie.</p>`}</div></div>`;
  }

  // ---------- Fin de donne ----------
  function roundEnd(s) {
    const g = s.game, R = g.res, end = g.phase === "end", tk = g.taker === s.me ? "Tu" : esc(nameOf(s, g.taker)), me2 = g.taker === s.me;
    const sorted = [...g.players].sort((a, b) => b.score - a.score), best = sorted[0], tie = sorted[1].score === best.score;
    const title = end ? (tie ? "Égalité !" : best.pid === s.me ? "Tu gagnes la partie !" : `${esc(best.name)} gagne la partie !`) : `${tk} ${R.ok ? (me2 ? "réussis" : "réussit") : (me2 ? "chutes" : "chute")} ${{ petite: "la petite", garde: "la garde", sans: "la garde sans", contre: "la garde contre" }[g.bid]}`;
    const line = (a, b, v) => `<div><span>${a}${b ? `<small>${b}</small>` : ""}</span><b class="${v >= 0 ? "pos" : "neg"}">${sgn(v)}</b></div>`;
    const calc = [line("Contrat", `(25 + ${R.gap} d'écart) × ${R.mult}`, R.base), R.petit ? line("Petit au bout", `10 × ${R.mult}, pour ${R.petit > 0 ? "l'attaque" : "la défense"}`, R.petit) : "",
      R.handful ? line("Poignée", "pour le camp qui gagne la donne", R.handful) : "", R.slam ? line("Chelem", R.slamBy ? `tous les plis pour ${R.slamBy === "att" ? "l'attaque" : "la défense"}` : "annoncé mais raté", R.slam) : ""].join("");
    const rows = sorted.map((p, i) => `<tr><td>${end ? `<b>${i + 1}</b>` : ""}</td><td class="pn">${av(p.av, 30)}<b>${esc(p.pid === s.me ? "Toi" : p.name)}</b></td><td>${ROLE[roleOf(g, p.pid)] || ""}</td><td class="${R.deltas[p.pid] >= 0 ? "pos" : "neg"}"><b>${sgn(R.deltas[p.pid])}</b></td><td><b>${p.score}</b></td></tr>`).join("");
    const btns = s.isHost ? (end ? `<button class="btn" data-act="ostart">Nouvelle partie</button><button class="btn ghost" data-act="olobby">Retour au salon</button>` : `<button class="btn" data-act="tanext">Donne suivante</button>${g.rounds ? "" : `<button class="btn ghost" data-act="tafinish">Terminer la partie</button>`}`) : `<span class="mut">${end ? "En attente de l'hôte…" : "La donne suivante démarre bientôt…"}</span>`;
    return `<div class="rend pop tarend"><h2>${title}</h2><div class="tagrid"><div class="tacalc"><p><b>${dec(R.pts)} points</b> pour l'attaque avec <b>${R.bouts} bout${R.bouts > 1 ? "s" : ""}</b>. Il en fallait <b>${R.need}</b>.</p>${calc}<div class="tot"><span>${R.V >= 0 ? "Chaque défenseur perd" : "Chaque défenseur gagne"}</span><b>${Math.abs(R.V)}</b></div>
        <div class="tadogs"><div><small>Le chien</small>${row(g.dog.map(c => cardHTML(c, { w: 42 })).join(""))}</div>${g.discard.length ? `<div><small>L'écart</small>${row(g.discard.map(c => cardHTML(c, { w: 42 })).join(""))}</div>` : ""}</div></div>
      <div class="scroll"><table class="rtable"><thead><tr><th></th><th>Joueur</th><th>Rôle</th><th>Donne</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table></div></div>
      <div class="row" style="margin-top:14px">${end ? "" : ctx.timerHTML()}${btns}</div></div>`;
  }

  function game(s) {
    const g = s.game;
    if (g.phase === "lobby") return lobby(s);
    if (g.phase === "roundEnd" || g.phase === "end") return head(s) + roundEnd(s);
    return wide() ? table(s) : small(s);
  }

  // ---------- Clics ----------
  function say(t) { whyOn = t; clearTimeout(whyT); whyT = setTimeout(() => { whyOn = ""; ctx.paint(); }, 2600); ctx.paint(); }
  function click(act, b) {
    if (!/^ta/.test(act || "")) return false;
    const s = S(), g = s && s.kind === "ta" && s.game;
    if (act === "ta" || act === "tacreate" || !g) return false;
    const c = b.dataset.card;
    if (act === "tacount") ctx.send("ta:opt", { count: +b.dataset.v });
    else if (act === "tabid") ctx.send("ta:bid", b.dataset.b);
    else if (act === "tacall") ctx.send("ta:call", c);
    else if (act === "taslam") { slam = !slam; ctx.paint(); }
    else if (act === "tadisc") { if (sel.includes(c)) sel = sel.filter(x => x !== c); else if (g.canDiscard.includes(c) && sel.length < g.need && (!isTrump(c) || sel.filter(isTrump).length < g.maxTrumps)) sel.push(c); ctx.paint(); }
    else if (act === "taecart") ctx.send("ta:ecart", { cards: sel, slam });
    else if (act === "taplay") { if (g.phase === "play" && g.turn === s.me) { if (g.playable.includes(c)) ctx.send("ta:play", c); else say(g.why); } }
    else if (act === "tahf") ctx.send("ta:handful", +b.dataset.n);
    else if (act === "tahfopen") { clearTimeout(hfT); hfOpen = !hfOpen; ctx.paint(); }
    else if (act === "tanext") ctx.send("ta:next");
    else if (act === "tafinish") ctx.send("ta:finish");
    else if (act === "tarecap") { openRecap = openRecap === b.dataset.id ? null : b.dataset.id; ctx.paint(); }
    return true;
  }
  function onState(s) {
    const g = s.game;
    if (g.phase !== "ecart" || g.turn !== s.me) { sel = []; slam = false; }
    if (g.turn !== s.me) whyOn = "";
    const k = g.handfuls && g.handfuls.length ? g.id + "-" + g.deals + "-" + g.handfuls.length : "";
    if (k !== hfSeen) { hfSeen = k; clearTimeout(hfT); hfOpen = !!k; if (k) hfT = setTimeout(() => { hfOpen = false; ctx.paint(); }, 7000); }
    // Le pli suivant commence avant que le pli remporté ait glissé vers son gagnant : il part tout de suite.
    if (curFly && !gathered.has(curFly.k) && document.getElementById("tastar") && (!g.lastTrick || g.id + "-" + g.lastTrick.n !== curFly.k)) fly(curFly.k, curFly.lt);
  }

  // ---------- Après chaque affichage ----------
  function fit() {
    const T = document.getElementById("tat"); if (!T) return;
    const W = T.clientWidth, H = T.clientHeight, cx = W / 2, cy = H * .45;
    T.style.setProperty("--cy", cy + "px");
    document.getElementById("tafloor").style.width = Math.min(W * .58, H * 1.3) + "px";
    T.querySelectorAll(".wkpseat").forEach(el => {
      const a = +el.dataset.phi * Math.PI / 180, w = el.offsetWidth / 2 + 30, h = el.offsetHeight / 2 + 6;
      el.style.left = cx + (W / 2 - w) * Math.cos(a) + "px"; el.style.top = Math.min(h + (cy - h) * (1 + Math.sin(a)) - H * .03, H - h - 190) + "px";
    });
    const Hd = T.querySelector(".tahand");
    if (Hd) { const n = Hd.children.length, w = parseFloat(Hd.style.getPropertyValue("--cw")) || 100; Hd.style.setProperty("--step", Math.min(w * .8, (Hd.clientWidth - 40 - w) / Math.max(1, n - 1)).toFixed(1) + "px"); }
    let x = 0; for (let e = T; e; e = e.offsetParent) x += e.offsetLeft; T.style.setProperty("--unox", x + "px");
  }
  addEventListener("resize", () => { if (document.getElementById("tat")) ctx.paint(); });
  const gathered = new Set(); let flyKey = null, flyDone = null, curFly = null;
  function after() {
    fit();
    const k = flyKey; flyKey = null;
    if (!k || flyDone === k) return;
    flyDone = k; curFly = { k, lt: S().game.lastTrick };
    setTimeout(() => { if (!gathered.has(k)) fly(k, curFly && curFly.k === k ? curFly.lt : null); }, 1500);
  }
  // Les cartes du pli se resserrent au centre puis glissent ensemble jusqu'à la pile du gagnant.
  function fly(k, lt) {
    gathered.add(k);
    const star = document.getElementById("tastar"), els = star && lt ? [...star.querySelectorAll(".wkpsc:not(.ghost)")] : [], tEl = lt && document.querySelector(`[data-won="${CSS.escape(lt.winner)}"]`);
    if (!els.length || !tEl) return ctx.paint();
    const mid = r => [r.left + r.width / 2, r.top + r.height / 2], reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sr = star.getBoundingClientRect(), [tx, ty] = mid(tEl.getBoundingClientRect()), CW = parseFloat(star.style.getPropertyValue("--cw")) || 100, copies = [];
    els.forEach((el, i) => {
      const [cx, cy] = mid(el.querySelector(".wkprot").getBoundingClientRect()), c = document.createElement("div"), j = (i - (els.length - 1) / 2) * 4, b = "translate(-50%,-50%)";
      c.className = "wkpfly"; c.innerHTML = el.querySelector(".wkprot").innerHTML; c.style.left = cx + "px"; c.style.top = cy + "px";
      document.body.appendChild(c); copies.push(c); el.style.visibility = "hidden";
      const g1 = `${b} translate(${sr.left - cx + j}px,${sr.top - cy - i * 2}px) rotate(${j * 1.5}deg) scale(.92)`, g2 = `${b} translate(${tx - cx}px,${ty - cy}px) rotate(${j * 2}deg) scale(${Math.max(.16, 26 / CW)})`;
      c.animate(reduce ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: b }, { transform: g1, offset: .38 }, { transform: g1, offset: .5 }, { transform: g2, opacity: 1, offset: .92 }, { transform: g2, opacity: 0 }], { duration: reduce ? 250 : 1100, delay: reduce ? 0 : i * 45, easing: "cubic-bezier(.55,0,.25,1)", fill: "forwards" });
    });
    setTimeout(() => { copies.forEach(c => c.remove()); ctx.paint(); }, reduce ? 300 : 1150 + els.length * 45);
  }
  return { game, click, onState, after, cardHTML };
};
